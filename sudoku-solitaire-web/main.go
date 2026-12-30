package main

import (
	"crypto/sha256"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"sort"
	"sync"
	"time"
)

//go:embed page.html
var page []byte

const maxPeers = 200

type peer struct {
	ID       string          `json:"peer"`
	Presence json.RawMessage `json:"presence"`
	seen     time.Time
	conns    int
	code     string
}

var (
	mu    sync.Mutex
	peers = map[string]*peer{}
	subs  = map[chan struct{}]bool{}
)

// 呼叫前必須先鎖定 mu
func notify() {
	for c := range subs {
		select {
		case c <- struct{}{}:
		default:
		}
	}
}

// 只送出同一個房間的玩家
func snapshot(me *peer) []byte {
	mu.Lock()
	defer mu.Unlock()
	l := make([]*peer, 0, len(peers))
	for _, p := range peers {
		if p == me || me.code != "" && p.code == me.code {
			l = append(l, p)
		}
	}
	sort.Slice(l, func(i, j int) bool { return l[i].ID < l[j].ID })
	b, _ := json.Marshal(l)
	return b
}

func keyOf(r *http.Request) (string, bool) {
	k := r.URL.Query().Get("key")
	if len(k) != 32 {
		return "", false
	}
	h := sha256.Sum256([]byte(k))
	return hex.EncodeToString(h[:8]), true
}

func events(w http.ResponseWriter, r *http.Request) {
	id, ok := keyOf(r)
	f, can := w.(http.Flusher)
	if !ok || !can {
		http.Error(w, "bad request", 400)
		return
	}
	ch := make(chan struct{}, 1)
	mu.Lock()
	p := peers[id]
	if p == nil {
		if len(peers) >= maxPeers {
			mu.Unlock()
			http.Error(w, "full", 503)
			return
		}
		p = &peer{ID: id, Presence: json.RawMessage("{}")}
		peers[id] = p
	}
	p.conns++
	p.seen = time.Now()
	subs[ch] = true
	notify()
	mu.Unlock()
	defer func() {
		mu.Lock()
		delete(subs, ch)
		p.conns--
		p.seen = time.Now()
		mu.Unlock()
	}()
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("X-Accel-Buffering", "no")
	w.Header().Set("Cache-Control", "no-store")
	fmt.Fprintf(w, "retry: 1000\nevent: me\ndata: %s\n\n", id)
	f.Flush()
	ping := time.NewTicker(10 * time.Second)
	defer ping.Stop()
	for {
		var err error
		select {
		case <-r.Context().Done():
			return
		case <-ping.C:
			_, err = io.WriteString(w, ": ping\n\n")
		case <-ch:
			_, err = fmt.Fprintf(w, "data: %s\n\n", snapshot(p))
		}
		if err != nil {
			return
		}
		f.Flush()
	}
}

func post(w http.ResponseWriter, r *http.Request) {
	id, ok := keyOf(r)
	b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 4096))
	var m map[string]any
	if !ok || r.Method != "POST" || err != nil || json.Unmarshal(b, &m) != nil || m == nil {
		http.Error(w, "bad request", 400)
		return
	}
	c, _ := json.Marshal(m)
	mu.Lock()
	defer mu.Unlock()
	p := peers[id]
	if p == nil {
		http.Error(w, "gone", 410)
		return
	}
	p.seen = time.Now()
	if string(p.Presence) != string(c) {
		p.Presence = c
		p.code, _ = m["code"].(string)
		notify()
	}
	w.WriteHeader(204)
}

// 斷線 4 秒，或 75 秒沒有回報，就視為離線
func sweep() {
	for range time.Tick(time.Second) {
		mu.Lock()
		n := len(peers)
		for id, p := range peers {
			d := time.Since(p.seen)
			if p.conns <= 0 && d > 4*time.Second || d > 75*time.Second {
				delete(peers, id)
			}
		}
		if len(peers) != n {
			notify()
		}
		mu.Unlock()
	}
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "10000"
	}
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Write(page)
	})
	mux.HandleFunc("/info", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		scheme := r.Header.Get("X-Forwarded-Proto")
		if scheme != "https" {
			scheme = "http"
		}
		json.NewEncoder(w).Encode([]string{scheme + "://" + r.Host})
	})
	mux.HandleFunc("/ev", events)
	mux.HandleFunc("/p", post)
	go sweep()
	s := &http.Server{Addr: ":" + port, Handler: mux, ReadHeaderTimeout: 10 * time.Second}
	fmt.Println("listening on", port)
	fmt.Println(s.ListenAndServe())
	os.Exit(1)
}
