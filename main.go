// 遊戲室主機：替每個房間保存一份「有順序的事件紀錄」，所有人依同樣順序重播，畫面就會一致。
package main

import (
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"math/rand"
	"net/http"
	"os"
	"regexp"
	"strconv"
	"sync"
	"time"
)

//go:embed index.html *.js *.woff2
var files embed.FS

const (
	maxRooms   = 300
	maxPlayers = 12
	maxLog     = 6 << 20
	goneAfter  = 15 * time.Second
	roomLife   = 15 * time.Minute
)

type player struct {
	id       string
	presence json.RawMessage
	conns    int
	seen     time.Time
	gone     bool
	last     int64
}

type room struct {
	mu      sync.Mutex
	players map[string]*player
	order   []string
	log     []json.RawMessage
	size    int
	epoch   int64
	pver    int
	subs    map[chan struct{}]bool
	used    time.Time
}

var (
	mu     sync.Mutex
	rooms  = map[string]*room{}
	codeRe = regexp.MustCompile(`^\d{4}$`)
)

func ms() int64 { return time.Now().UnixMilli() }

func (r *room) notify() {
	for c := range r.subs {
		select {
		case c <- struct{}{}:
		default:
		}
	}
}

func (r *room) add(by string, m map[string]any) {
	m["by"], m["t"] = by, ms()
	b, _ := json.Marshal(m)
	r.log = append(r.log, b)
	r.size += len(b)
	r.notify()
}

func getRoom(code string, make_ bool) *room {
	mu.Lock()
	defer mu.Unlock()
	r := rooms[code]
	if r == nil && make_ && codeRe.MatchString(code) && len(rooms) < maxRooms {
		r = &room{players: map[string]*player{}, subs: map[chan struct{}]bool{}, epoch: ms(), used: time.Now()}
		rooms[code] = r
	}
	return r
}

func newRoom(w http.ResponseWriter, _ *http.Request) {
	for i := 0; i < 50; i++ {
		c := strconv.Itoa(1000 + rand.Intn(9000))
		if getRoom(c, false) == nil {
			if getRoom(c, true) != nil {
				writeJSON(w, c)
				return
			}
		}
	}
	http.Error(w, "full", 503)
}

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(v)
}

func who(q *http.Request) (string, string, bool) {
	k, c := q.URL.Query().Get("key"), q.URL.Query().Get("room")
	h := sha256.Sum256([]byte(k))
	return c, hex.EncodeToString(h[:6]), len(k) == 32 && codeRe.MatchString(c)
}

type message struct {
	Ep  int64             `json:"ep"`
	I   int               `json:"i"`
	Ev  []json.RawMessage `json:"ev"`
	P   []any             `json:"p,omitempty"`
	Now int64             `json:"now"`
}

func events(w http.ResponseWriter, q *http.Request) {
	code, id, ok := who(q)
	f, can := w.(http.Flusher)
	if !ok || !can {
		http.Error(w, "bad request", 400)
		return
	}
	r := getRoom(code, true)
	if r == nil {
		http.Error(w, "full", 503)
		return
	}
	ch := make(chan struct{}, 1)
	r.mu.Lock()
	p := r.players[id]
	if p == nil {
		if len(r.players) >= maxPlayers {
			r.mu.Unlock()
			w.Header().Set("Content-Type", "text/event-stream")
			fmt.Fprint(w, "event: full\ndata: 1\n\n")
			return
		}
		p = &player{id: id, presence: json.RawMessage("{}")}
		r.players[id] = p
		r.order = append(r.order, id)
	}
	p.conns++
	p.seen = time.Now()
	if p.gone {
		p.gone = false
		r.add(id, map[string]any{"k": "back"})
	}
	r.pver++
	r.subs[ch] = true
	r.notify()
	r.mu.Unlock()
	defer func() {
		r.mu.Lock()
		delete(r.subs, ch)
		p.conns--
		p.seen = time.Now()
		r.used = time.Now()
		r.pver++
		r.notify()
		r.mu.Unlock()
	}()
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Accel-Buffering", "no")
	fmt.Fprintf(w, "retry: 1000\nevent: me\ndata: %s\n\n", id)
	ping := time.NewTicker(10 * time.Second)
	defer ping.Stop()
	epoch, sent, pver := int64(-1), 0, -1
	for {
		r.mu.Lock()
		m := message{Ep: r.epoch, Now: ms()}
		if r.epoch != epoch {
			epoch, sent = r.epoch, 0
		}
		m.I = sent
		m.Ev = r.log[sent:len(r.log):len(r.log)]
		sent = len(r.log)
		if pver != r.pver {
			pver = r.pver
			for _, k := range r.order {
				x := r.players[k]
				m.P = append(m.P, map[string]any{"id": k, "on": x.conns > 0, "d": x.presence})
			}
		}
		r.mu.Unlock()
		if m.Ev == nil {
			m.Ev = []json.RawMessage{}
		}
		b, _ := json.Marshal(m)
		if _, err := fmt.Fprintf(w, "data: %s\n\n", b); err != nil {
			return
		}
		f.Flush()
		time.Sleep(30 * time.Millisecond) // 合併短時間內的更新
		select {
		case <-q.Context().Done():
			return
		case <-ping.C:
		case <-ch:
		}
	}
}

func act(w http.ResponseWriter, q *http.Request) {
	code, id, ok := who(q)
	b, err := io.ReadAll(http.MaxBytesReader(w, q.Body, 1<<16))
	var in struct {
		Ep int64            `json:"ep"`
		Ev []map[string]any `json:"ev"`
	}
	if !ok || q.Method != "POST" || err != nil || json.Unmarshal(b, &in) != nil {
		http.Error(w, "bad request", 400)
		return
	}
	r := getRoom(code, false)
	if r == nil {
		http.Error(w, "gone", 410)
		return
	}
	r.mu.Lock()
	defer r.mu.Unlock()
	p := r.players[id]
	if p == nil {
		http.Error(w, "gone", 410)
		return
	}
	p.seen = time.Now()
	for _, m := range in.Ev {
		if in.Ep != r.epoch {
			http.Error(w, "stale", 409)
			return
		}
		switch k, _ := m["k"].(string); k {
		case "", "gone", "back":
			continue
		case "start":
			r.epoch = max(ms(), r.epoch+1)
			r.log, r.size = nil, 0
			for _, x := range r.players {
				x.last, x.gone = 0, false
			}
			r.add(id, m)
			w.WriteHeader(204)
			return
		}
		c, _ := m["c"].(float64)
		if int64(c) <= p.last {
			continue // 重送的事件
		}
		if r.size > maxLog || len(r.log) == 0 {
			http.Error(w, "full", 507)
			return
		}
		p.last = int64(c)
		r.add(id, m)
	}
	w.WriteHeader(204)
}

func presence(w http.ResponseWriter, q *http.Request) {
	code, id, ok := who(q)
	b, err := io.ReadAll(http.MaxBytesReader(w, q.Body, 4096))
	var m map[string]any
	if !ok || q.Method != "POST" || err != nil || json.Unmarshal(b, &m) != nil || m == nil {
		http.Error(w, "bad request", 400)
		return
	}
	r := getRoom(code, false)
	if r == nil {
		http.Error(w, "gone", 410)
		return
	}
	r.mu.Lock()
	defer r.mu.Unlock()
	p := r.players[id]
	if p == nil {
		http.Error(w, "gone", 410)
		return
	}
	p.seen = time.Now()
	if c, _ := json.Marshal(m); string(c) != string(p.presence) {
		p.presence = c
		r.pver++
		r.notify()
	}
	w.WriteHeader(204)
}

func leave(w http.ResponseWriter, q *http.Request) {
	code, id, _ := who(q)
	if r := getRoom(code, false); r != nil {
		r.mu.Lock()
		if p := r.players[id]; p != nil {
			p.seen = time.Now().Add(-time.Hour)
		}
		r.mu.Unlock()
	}
	w.WriteHeader(204)
}

func sweep() {
	for range time.Tick(time.Second) {
		mu.Lock()
		all := make(map[string]*room, len(rooms))
		for c, r := range rooms {
			all[c] = r
		}
		mu.Unlock()
		for c, r := range all {
			r.mu.Lock()
			live := 0
			for id, p := range r.players {
				if p.conns > 0 {
					live++
					continue
				}
				if d := time.Since(p.seen); d > goneAfter {
					if !p.gone && len(r.log) > 0 {
						p.gone = true
						r.add(id, map[string]any{"k": "gone"})
					}
					if len(r.log) == 0 || d > roomLife || d > 50*time.Minute {
						delete(r.players, id)
						for i, k := range r.order {
							if k == id {
								r.order = append(r.order[:i:i], r.order[i+1:]...)
								break
							}
						}
						r.pver++
						r.notify()
					}
				}
			}
			dead := live == 0 && time.Since(r.used) > roomLife
			r.mu.Unlock()
			if dead {
				mu.Lock()
				delete(rooms, c)
				mu.Unlock()
			}
		}
	}
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "10000"
	}
	static := http.FileServer(http.FS(files))
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, q *http.Request) {
		w.Header().Set("Cache-Control", "no-cache")
		static.ServeHTTP(w, q)
	})
	mux.HandleFunc("/new", newRoom)
	mux.HandleFunc("/has", func(w http.ResponseWriter, q *http.Request) {
		writeJSON(w, getRoom(q.URL.Query().Get("room"), false) != nil)
	})
	mux.HandleFunc("/ev", events)
	mux.HandleFunc("/act", act)
	mux.HandleFunc("/p", presence)
	mux.HandleFunc("/leave", leave)
	go sweep()
	s := &http.Server{Addr: ":" + port, Handler: mux, ReadHeaderTimeout: 10 * time.Second}
	fmt.Println("listening on", port)
	fmt.Println(s.ListenAndServe())
	os.Exit(1)
}
