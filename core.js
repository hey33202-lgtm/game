/* 遊戲室核心：連線、事件重播、大廳、結算。各遊戲放在 g-*.js，用 GAMES.push 登記。
   每款遊戲：init(R) 建立狀態、on(R,e) 處理事件（所有人依同樣順序執行）、mount/draw 負責畫面。 */
const $=i=>document.getElementById(i),GAMES=[];
function h(t,p,...c){const e=document.createElement(t);for(const k in p||{}){const v=p[k];if(k==='class')e.className=v;else if(k.startsWith('on'))e[k.toLowerCase()]=v;else if(k==='style')e.style.cssText=v;else if(v===true)e.setAttribute(k,'');else if(v!==false&&v!=null)e.setAttribute(k,v)}e.append(...c.flat(3).filter(x=>x!=null&&x!==false));return e}
const COL=['#3f5a70','#8a6a34','#557452','#7b5873','#98574a','#3b7575','#6a6a6a','#706e35','#4d5d99','#8c4d6b','#47704f','#7d5a3a'];
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch{return null}};
const sess=(k,v)=>{try{if(v===undefined)return JSON.parse(sessionStorage.getItem(k));if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,JSON.stringify(v))}catch{return null}};
const fmt=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return(t^t>>>14)>>>0}}
function shuf(a,r){for(let i=a.length-1;i>0;i--){const j=r()%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const hex=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>b.toString(16).padStart(2,'0')).join('');
const key=sess('gr.key')||hex(16);sess('gr.key',key);

let code='',meId='',name='',off=null,es=null,online=false,R=null,view='home';
let pres=[],mine={},cnt=0,queue=[],busy=false,pBusy=false,pDirty=false,seed0=0;
const now=()=>Date.now()+(off||0);
const pOf=id=>pres.find(p=>p.id===id),isOn=id=>!!pOf(id)?.on;
const nameOf=id=>(pOf(id)?.d.n||R?.ps.find(p=>p.id===id)?.n||'玩家')+'';
const idx=id=>{const i=R&&view==='game'?R.ps.findIndex(p=>p.id===id):pres.findIndex(p=>p.id===id);return i<0?11:i};
const colOf=id=>COL[idx(id)%12];
const dot=id=>h('span',{class:'dot',style:'background:'+colOf(id)},String(idx(id)+1));
const inGame=()=>!!R&&R.ps.some(p=>p.id===meId);
const t0Of=id=>R.tj[id]||R.t0;
const canPlay=()=>!!R&&!R.S.over&&inGame()&&now()>=t0Of(meId);
const say=t=>{$('say').textContent=t};

/* ---- 送出 ---- */
async function post(path,body){return fetch(`${path}?room=${code}&key=${key}`,{method:'POST',body:JSON.stringify(body),keepalive:path==='/leave'})}
function act(ev,local){if(!R)return;const e={...ev,c:++cnt,at:Math.round(now())};queue.push(e);if(local){R.loc.add(e.c);apply({...e,by:meId,t:e.at});redraw()}flush()}
async function flush(){if(busy||!queue.length||!R)return;busy=true;const ep=R.ep,b=queue.slice(0,40);let ok=false;
  try{const r=await post('/act',{ep,ev:b});ok=r.ok||r.status===400||r.status===507;if(r.status===409)queue=[]}catch{}
  if(ok)queue=queue.filter(x=>!b.includes(x));busy=false;if(queue.length)setTimeout(flush,ok?0:700)}
let pT=0;function setP(o){Object.assign(mine,o);if(!pT)pT=setTimeout(()=>{pT=0;sendP()},70)}
async function sendP(){if(!code||!es)return;if(pBusy){pDirty=true;return}pBusy=true;try{await post('/p',{n:name,...mine})}catch{}pBusy=false;if(pDirty){pDirty=false;sendP()}}

/* ---- 接收 ---- */
function connect(){es?.close();es=new EventSource(`/ev?room=${code}&key=${key}`);
  es.addEventListener('me',e=>{meId=e.data;online=true;sendP();flush();redraw();lobby()});
  es.addEventListener('full',()=>{goHome('這個房間滿了（最多 12 人）。')});
  es.onmessage=e=>{const m=JSON.parse(e.data),d=m.now-Date.now();off=off===null?d:Math.max(off,d);if(m.p){pres=m.p}take(m);if(m.p){view==='room'?lobby():redraw()}};
  es.onerror=()=>{online=false;view==='room'?lobby():redraw();if(es&&es.readyState===2){const s=es;setTimeout(()=>{if(es===s&&code)connect()},1500)}}}
let take=function(m){
  if(m.i===0&&m.ev.length){
    const same=R&&R.ep===m.ep,old=R;if(!same)queue=[];
    const mineIn=new Set(m.ev.filter(e=>e.by===meId).map(e=>e.c));
    R=null;m.ev.forEach((e,i)=>{if(!i)begin(e,m.ep,same?old:null);else apply(e)});
    cnt=Math.max(cnt*(same?1:0),0,...m.ev.filter(e=>e.by===meId&&e.c).map(e=>e.c));
    queue=queue.filter(e=>!mineIn.has(e.c));for(const e of queue)if(old?.loc.has(e.c)){R.loc.add(e.c);apply({...e,by:meId,t:e.at})}
    if(!same){R.S.over?lobby():enterGame()}else redraw();
  }else if(m.i===0&&!m.ev.length){if(R){R=null;if(view==='game'){show('room');$('rmsg').textContent='主機重新啟動過，請再開一局。'}lobby()}}
  else if(m.ev.length&&R){for(const e of m.ev){if(e.by===meId&&R.loc.has(e.c))continue;apply(e)}redraw()}
  if(R&&!inGame()&&R.G.late&&!R.S.over&&!R.asked&&meId&&view==='game'){R.asked=true;act({k:'join',n:name})}};
function begin(e,ep,old){const G=GAMES.find(g=>g.id===e.game)||GAMES[0];
  R={ep,G,opt:e.opt|0,seed:e.seed>>>0,t0:e.t+3500,ps:(e.ps||[]).slice(0,G.max).map(p=>({id:String(p.id),n:String(p.n||'玩家').slice(0,8)})),tj:{},gone:{},loc:new Set,L:old?.L||{},asked:false};R.S=G.init(R)}
function apply(e){if(!R)return;
  if(e.k==='gone')R.gone[e.by]=true;if(e.k==='back')delete R.gone[e.by];
  if(e.k==='join'){if(R.G.late&&!R.S.over&&R.ps.length<R.G.max&&!R.ps.some(p=>p.id===e.by)){R.ps.push({id:e.by,n:String(e.n||'玩家').slice(0,8)});R.tj[e.by]=e.t+3500}}
  if(R.S.over)return;
  if(e.k==='end'&&R.ps.some(p=>p.id===e.by)){R.S.over={end:e.by};return}
  try{R.G.on(R,e)}catch(x){console.error(x)}
  if(R.G.race)raceOver(R)}

/* ---- 競速類共用：完成、放棄、名次 ---- */
function raceOver(R){const S=R.S;S.fin||={};if(R.ps.length&&R.ps.every(p=>S.fin[p.id]||R.gone[p.id]))S.over={race:1}}
const raceDone=(R,e,pen)=>{(R.S.fin||={})[e.by]={ms:(e.at||e.t)-t0Of(e.by)+pen}};
const raceQuit=(R,e)=>{(R.S.fin||={})[e.by]={quit:1}};
function raceRows(R,prog,err){const w=p=>{const f=R.S.fin?.[p.id];return f&&!f.quit?0:1};
  return[...R.ps].sort((a,b)=>w(a)-w(b)||(w(a)?prog(b.id)-prog(a.id):R.S.fin[a.id].ms-R.S.fin[b.id].ms)).map(p=>{const f=R.S.fin?.[p.id];return{id:p.id,big:f&&!f.quit?fmt(f.ms):Math.round(prog(p.id)*100)+'%',sub:f?f.quit?'已放棄':err(p.id):R.gone[p.id]?'已離線':'進行中'}})}
const raceTitle=(R,rows)=>{const k=rows.findIndex(r=>r.id===meId)+1,f=R.S.fin?.[meId];if(!f||f.quit)return'比賽結束';return R.ps.length===1?'完成！':`你是第 ${k} 名`+(R.S.over?'':'（暫時）')};
const raceStrip=(R,id,prog)=>{const f=R.S.fin?.[id];return{prog:prog(id),note:f?f.quit?'放棄':fmt(f.ms):Math.round(prog(id)*100)+'%'}};

/* ---- 畫面 ---- */
function show(v){view=v;for(const k of['home','room','game'])$(k).hidden=k!==v;if(v!=='game')$('cd').hidden=true;scrollTo(0,0)}
function enterGame(){for(const d of['dlg','help'])if($(d).open)$(d).close();show('game');for(const k of Object.keys(mine))delete mine[k];sendP();$('stage').replaceChildren();$('strip').replaceChildren();say(R.G.tip||'');shown=0;armed=0;
  $('info').textContent=R.G.name+(R.G.opts?.length>1?' '+R.G.opts[R.opt]:'')+'　房號 '+code;$('quit').textContent=R.G.race?'放棄':'結束';R.G.mount(R,$('stage'));redraw()}
let rq=0,shown=0,armed=0;
function redraw(){if(!rq)rq=requestAnimationFrame(()=>{rq=0;if(R&&view==='game')paint()})}
function paint(){R.G.draw(R);strip();
  $('quit').hidden=!!R.S.over||!inGame()||!!R.S.fin?.[meId];
  if(!online)say('連線中斷，正在重新連線…');else if($('say').textContent.startsWith('連線中斷'))say('');
  const my=R.S.over||R.S.fin?.[meId];if(my){podium();if(shown!==R.ep){shown=R.ep;$('dlg').showModal()}}}
function strip(){const s=$('strip');s.className=R.G.race?'':'chips';
  R.ps.forEach((p,i)=>{let l=s.children[i];if(!l){l=h('li',{},h('span',{class:'nm'}),h('span',{class:'ln'},dot(p.id)),h('span',{class:'nt'}));if(!R.G.race)l.prepend(dot(p.id));s.append(l)}
    const v=R.G.strip(R,p.id)||{};l.querySelector('.nm').textContent=nameOf(p.id)+(p.id===meId?'（你）':'');l.querySelector('.nt').textContent=isOn(p.id)?v.note??'':'離線';l.style.setProperty('--p',Math.round((v.prog||0)*100)+'%');l.className=(v.turn?'turn':'')+(isOn(p.id)?'':' off')})}
function podium(){const o=R.G.result(R),end=R.S.over?.end;$('dt').textContent=end?`${nameOf(end)} 結束了這局`:o.title;$('dn').textContent=o.note||(!R.S.over?'其他人還在玩，名次會自動更新。':'');
  $('rank').replaceChildren(...o.rows.map((r,i)=>h('li',{},h('b',{},String(r.rk||i+1)),dot(r.id),h('span',{},nameOf(r.id)),h('span',{class:'t'},r.big,r.sub?h('small',{},r.sub):null))));$('again').disabled=$('start').disabled=!canStart()}
const canStart=()=>!R||!!R.S.over||!R.ps.some(p=>isOn(p.id)&&!R.S.fin?.[p.id])||R.S.fin?.[meId]&&now()-doneAt()>60000;
let doneT=0,doneEp=0;const doneAt=()=>{if(doneEp!==R.ep){doneEp=R.ep;doneT=now()}return doneT};

/* ---- 大廳 ---- */
let pick=store('gr.pick')||'mines-co',optOf=store('gr.opt')||{};
const G_=()=>GAMES.find(g=>g.id===pick)||GAMES[0],optI=G=>Math.min(optOf[G.id]??G.def??0,(G.opts?.length||1)-1);
function lobby(){if(view!=='room')return;const G=G_(),on=pres.filter(p=>p.on);
  $('no').textContent=code;$('who').replaceChildren(...on.map(p=>h('li',{},dot(p.id),(p.d.n||'玩家')+(p.id===meId?'（你）':''))));
  if(!online)$('rmsg').textContent='連線中…';else if(/連線中/.test($('rmsg').textContent)||!$('rmsg').textContent)$('rmsg').textContent=on.length<2?'把網址傳給朋友，或自己先玩。':'';else if(on.length>1&&/傳給朋友/.test($('rmsg').textContent))$('rmsg').textContent='';
  for(const[el,co]of[['gv',0],['gc',1]]){const f=document.activeElement?.dataset?.g;$(el).replaceChildren(...GAMES.filter(g=>!!g.co===!!co).map(g=>{const v=on.filter(p=>p.id!==meId&&p.d.pk===g.id).map(p=>p.d.n);
    const b=h('button',{'data-g':g.id,'aria-pressed':String(g.id===pick),onClick(){pick=g.id;store('gr.pick',pick);setP({pk:pick});lobby()}},h('span',{style:'display:contents'}),h('span',{},g.name),h('small',{class:'mute'},g.min>1?`${g.min}–${g.max} 人`:'1 人以上'),v.length?h('em',{class:'mute'},v.join('、')+' 想玩'):null);b.firstChild.innerHTML=`<svg viewBox="0 0 32 32" aria-hidden="true">${g.icon}</svg>`;return b}));if(f)$(el).querySelector(`[data-g="${f}"]`)?.focus({preventScroll:true})}
  $('gn').textContent=G.name;$('gd').textContent=G.desc;$('opts').replaceChildren(...(G.opts?.length>1?G.opts:[]).map((o,i)=>h('button',{'aria-pressed':String(i===optI(G)),onClick(){optOf[G.id]=i;store('gr.opt',optOf);lobby()}},o)));
  const active=R&&!R.S.over&&R.ps.some(p=>isOn(p.id)&&!R.S.fin?.[p.id]);$('backg').hidden=!active;$('start').disabled=!online||on.length<G.min||!canStart();$('start').textContent=on.length<G.min?`至少要 ${G.min} 個人`:active&&$('start').disabled?'有一局還在進行':'開始'}
async function start(G,opt){const on=pres.filter(p=>p.on);if(on.length<G.min)return;$('start').disabled=$('again').disabled=true;
  const ps=on.map(p=>({id:p.id,n:p.d.n||'玩家'}));if(on.length>G.max){const i=ps.findIndex(p=>p.id===meId);ps.unshift(...ps.splice(i,1))}
  try{const r=await post('/act',{ep:R?R.ep:epoch,ev:[{k:'start',game:G.id,opt,seed:crypto.getRandomValues(new Uint32Array(1))[0]%1e6,ps:ps.slice(0,G.max)}]});if(!r.ok&&r.status!==409)throw 0}catch{$('rmsg').textContent='沒有送出，請再按一次。'}
  setTimeout(lobby,800)}
let epoch=0;const take0=take;take=m=>{epoch=m.ep;take0(m)};
function enter(c){code=c;online=false;R=null;pres=[];off=null;queue=[];cnt=0;mine={pk:pick};sess('gr.room',c);history.replaceState(null,'','#'+c);show('room');$('rmsg').textContent='連線中…';
  const u=location.origin+'/#'+c,q=qrcode(0,'M');q.addData(u);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:4,margin:8,scalable:true});connect();lobby()}
function goHome(t){if(code)post('/leave',{}).catch(()=>{});es?.close();es=null;code='';R=null;sess('gr.room',null);history.replaceState(null,'',location.pathname);$('msg').textContent=t||'';show('home')}
async function join(c){if(!/^\d{4}$/.test(c))return $('msg').textContent='房號是 4 位數字。';$('msg').textContent='正在加入…';
  try{const r=await(await fetch('/has?room='+c)).json();if(!r)return $('msg').textContent='找不到這個房間，請確認房號，或自己開一間。';enter(c)}catch{$('msg').textContent='連不上主機，請稍後再試。'}}

function boot(){
  name=store('gr.name')||'玩家'+(10+Math.floor(Math.random()*90));$('nick').value=name;
  $('nick').oninput=e=>{name=e.target.value.trim().slice(0,8)||'玩家';store('gr.name',name)};
  $('mk').onclick=async()=>{$('msg').textContent='正在開房間…';try{enter(await(await fetch('/new')).json())}catch{$('msg').textContent='連不上主機，請稍後再試。'}};
  $('join').onclick=()=>join($('code').value.trim());$('code').onkeydown=e=>{if(e.key==='Enter')$('join').click()};
  $('copy').onclick=async e=>{const u=location.origin+'/#'+code;try{await navigator.clipboard.writeText(u);e.target.textContent='已複製'}catch{e.target.textContent=u}setTimeout(()=>$('copy').textContent='複製邀請網址',2500)};
  $('leave').onclick=()=>goHome();$('start').onclick=()=>start(G_(),optI(G_()));$('backg').onclick=enterGame;
  $('again').onclick=()=>start(R.G,R.opt);$('toroom').onclick=()=>{$('dlg').close();show('room');setP({pk:pick});lobby()};$('look').onclick=()=>$('dlg').close();
  $('quit').onclick=e=>{if(now()-armed>3000){armed=now();e.target.textContent='再按一次確定';setTimeout(()=>{if(R)$('quit').textContent=R.G.race?'放棄':'結束'},3000);return}armed=0;R.G.race?canPlay()&&act({k:'quit'},1):act({k:'end'})};
  $('rule').onclick=()=>{$('ht').textContent=R.G.name;$('hp').textContent=R.G.rules;$('help').showModal()};$('hx').onclick=()=>$('help').close();
  addEventListener('keydown',e=>{if(view==='game'&&R&&!document.querySelector('dialog[open]')&&!/^(INPUT|TEXTAREA)$/.test(e.target.tagName))R.G.key?.(R,e)});
  addEventListener('resize',redraw);addEventListener('pointerup',()=>{},true);
  let dl=0;setInterval(()=>{if(code&&online&&Date.now()-(boot.p||0)>15000){boot.p=Date.now();sendP()}
    if(view==='room')return void(R&&!R.S.over&&lobby.t!==(lobby.t=canStart())&&lobby());if(!R||view!=='game')return;
    const w=t0Of(meId)-now();if(w<=0&&R.L._go!==true){R.L._go=true;redraw()}$('cd').hidden=!(w>0&&!R.S.over);if(w>0)$('cd').replaceChildren(String(Math.min(3,Math.ceil(w/1000))),h('small',{},R.G.name+'\n'+(R.G.tip||'')));
    $('clock').textContent=R.G.clock?R.G.clock(R):fmt((R.S.fin?.[meId]?.ms??((R.S.over?R.oT||=now():now())-t0Of(meId)+(R.G.pen?.(R,meId)||0))));
    if(R.G.tick)R.G.tick(R);
    const d=!R.S.over&&R.G.deadline?.(R);if(d&&now()>d.t+150&&dl!==d.n+'/'+R.ep){dl=d.n+'/'+R.ep;setTimeout(()=>{const x=R&&!R.S.over&&R.G.deadline?.(R);if(x&&x.n===d.n)act({k:'tick',n:d.n});setTimeout(()=>dl=0,2500)},Math.random()*500)}
    if(R.S.fin?.[meId]&&!R.S.over&&$('dlg').open)podium()},200);
  const hs=location.hash.slice(1),last=sess('gr.room');
  if(/^\d{4}$/.test(hs)){if(last===hs)enter(hs);else{$('code').value=hs;$('msg').textContent=`房號 ${hs} 已填好，輸入名字後按「加入」。`;$('nick').focus();$('nick').select()}}
  else if(last)enter(last)}
