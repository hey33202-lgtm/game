/* 接龍競速 */
/* ---- 接龍規則：牌 0–51，花色 = 牌/13（♠♥♣♦），點數 = 牌%13（0 是 A） ---- */
const suit=c=>c/13|0,rank=c=>c%13,isRed=c=>suit(c)%2;
function deal(seed){const a=shuf(Array.from({length:52},(_,i)=>i),rng(seed*7+3)),t=[];
  for(let i=0;i<7;i++){const x=a.splice(0,i+1);t.push({d:x.slice(0,i),u:x.slice(i)})}return{s:a,w:[],f:[0,0,0,0],t}}
const fitsF=(K,c)=>K.f[suit(c)]===rank(c);
const fitsT=(K,c,i)=>{const u=K.t[i].u;return u.length?isRed(u[u.length-1])!==isRed(c)&&rank(u[u.length-1])===rank(c)+1:rank(c)===12};
function drawK(K,n){if(!K.s.length){if(!K.w.length)return false;K.s=K.w.reverse();K.w=[]}else for(let k=0;k<n&&K.s.length;k++)K.w.push(K.s.pop());return true}
/* 來源：{p:'w'}、{p:'f',i}、{p:'t',i,j}；目的：'f' 或直行 0–6 */
function moveK(K,a,to){
  const cs=a.p==='w'?K.w.slice(-1):a.p==='f'?(K.f[a.i]?[a.i*13+K.f[a.i]-1]:[]):K.t[a.i].u.slice(a.j),c=cs[0];
  if(c===undefined||a.p==='t'&&a.i===to||a.p==='f'&&to==='f'||(to==='f'?cs.length>1||!fitsF(K,c):!fitsT(K,c,to)))return false;
  if(a.p==='w')K.w.pop();else if(a.p==='f')K.f[a.i]--;else{const t=K.t[a.i];t.u.length=a.j;if(!t.u.length&&t.d.length)t.u.push(t.d.pop())}
  if(to==='f')K.f[suit(c)]++;else K.t[to].u.push(...cs);return true}
const doneK=K=>K.f[0]+K.f[1]+K.f[2]+K.f[3];
const WIN=["231121112111121121111112112211114221221112123111214131113121112522141111132211341222211211112141221111112311414113121111121111411124131231111221211212321311111111122442112111211115111211113112321211311111111211221221111211111214111213121211241212111123111112112211122112111231112131241112161112116121211112111121121113141111131123291211311211321111113111121211111123311321114212232211131122222112111111131124213141112111311211211212111413112114221113111131152111112125222111131213111221112211212221131111111311313212211342222131111161131115111112112221112112211141123211121131411111211322131231111231", "231143211211111111111111211111212222111111234141121311131211125314211122213313141121121111211211112111111524111111131311133512222132131112331211831141123221122112111111113321231322512123155522112411124214115211231111121141211111211221111111131211311114116212161112224121311111121211121171121131124135113221122331111131111212211433111221112412232111114313121221411211214211322121111131121122111342132112422114111112115311212221431163121111421221121422411111141731131322421112141611411111421111111112213123114163112112111111111113132111111121211135241121136211111111132121211132132112322122321311122412"].map(s=>{let v=0;const o=[];for(const c of s){const d=parseInt(c,36);if(d)o.push(v+=d);else v+=35}return o});
const SU=['♠','♥','♣','♦'],SN=['黑桃','紅心','梅花','方塊'],RK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
{
document.head.append(h('style',{},`
#felt{position:relative;max-width:700px;margin:auto;user-select:none;-webkit-user-select:none}
.cd,.slot,#stk{all:unset;box-sizing:border-box;position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w)*1.4);border-radius:calc(var(--w)*.09)}
.slot{border:1px solid var(--line);display:grid;place-items:center;color:var(--line);font-size:calc(var(--w)*.45)}#stk{border:1px dashed var(--line);display:grid;place-items:center;color:var(--mute);font-size:calc(var(--w)*.4);cursor:pointer}#stk:disabled{opacity:.5;cursor:default}
.cd{background:var(--paper);border:1px solid var(--line);color:var(--ink);transition:transform .16s;-webkit-tap-highlight-color:transparent}
.cd b{position:absolute;left:8%;top:4%;font:500 calc(var(--w)*.3)/.95 var(--num);text-align:center}.cd em{position:absolute;right:9%;bottom:3%;font:normal calc(var(--w)*.46)/1 var(--num)}
.cd.red{color:var(--bad)}.cd.live{cursor:pointer;touch-action:none}.cd.drag{transition:none;box-shadow:0 4px 12px #0003}.cd.dn{background:var(--sel);box-shadow:inset 0 0 0 calc(var(--w)*.05) var(--paper)}.cd.dn>*{visibility:hidden}
.cd:focus-visible,#stk:focus-visible{outline:3px solid var(--acc);outline-offset:-1px}`));
const face=c=>[h('b',{},RK[rank(c)],h('br'),SU[suit(c)]+'\uFE0E'),h('em',{},SU[suit(c)]+'\uFE0E')];
let geo={},drag=null;
GAMES.push({id:'solitaire',name:'接龍競速',race:true,min:1,max:12,late:true,opts:['翻一張','翻三張'],
  icon:'<rect x="5" y="8" width="13" height="18" rx="2"/><path d="M12 8V7q0-2 2-2h10q2 0 2 2v14q0 2-2 2h-6M11.5 14l3 3.5-3 3.5-3-3.5z"/>',
  desc:'同一副牌，看誰先把 52 張收完。每副都保證解得開。',tip:'點一下牌會自動移到能放的位置，也可以用拖的。',
  rules:'把牌依花色從 A 到 K 收到上方四格。下方各疊要紅黑相間、由大到小；空位只能放 K。\n\n大家拿到同一副牌，最快收完的人贏。可以一直復原，也可以按「重來」把同一副牌重新開始，時間會繼續算。\n\n電腦按 D 翻牌，Ctrl+Z 復原。',
  init(R){return{b:{}}},n:R=>R.opt?3:1,
  bd(R,id){const a=WIN[R.opt?1:0];return R.S.b[id]||={K:deal(a[R.seed%a.length]),hi:[],mv:0}},
  on(R,e){if(e.k==='quit')return raceQuit(R,e);if(R.S.fin?.[e.by]||!R.ps.some(p=>p.id===e.by))return;const B=this.bd(R,e.by),s=JSON.stringify(B.K);
    if(e.k==='un'){if(B.hi.length){B.K=JSON.parse(B.hi.pop());B.mv++}return}
    if(e.k==='re'){if(B.hi.length){B.K=JSON.parse(B.hi[0]);B.hi=[]}return}
    const ok=e.k==='d'?drawK(B.K,this.n(R)):e.k==='m'?moveK(B.K,e.a,e.to):e.k==='auto'?this.canAuto(R,B.K)&&this.auto(B.K):false;
    if(!ok)return;B.hi.push(s);if(B.hi.length>300)B.hi.splice(1,1);B.mv++;if(doneK(B.K)===52)raceDone(R,e,0)},
  canAuto(R,K){return K.t.every(p=>!p.d.length)&&(this.n(R)===1||!K.s.length&&K.w.length<2)},
  auto(K){K.s=[];K.w=[];K.t=K.t.map(()=>({d:[],u:[]}));K.f=[13,13,13,13];return true},
  prog(R,id){return doneK(this.bd(R,id).K)/52},strip(R,id){return raceStrip(R,id,x=>this.prog(R,x))},
  result(R){const rows=raceRows(R,x=>this.prog(R,x),x=>this.bd(R,x).mv+' 步');return{title:raceTitle(R,rows),rows}},
  mount(R,el){const G=this;const F=G.F=h('div',{id:'felt',role:'group','aria-label':'接龍牌桌'},G.stk=h('button',{id:'stk','aria-label':'重新翻牌',onClick:()=>G.go(R,{k:'d'})},'↻'),SU.map((s,i)=>h('div',{class:'slot','data-f':i},s+'\uFE0E')),[0,1,2,3,4,5,6].map(i=>h('div',{class:'slot','data-t':i})),Array.from({length:52},(_,c)=>h('button',{class:'cd'+(isRed(c)?' red':''),'data-c':c},face(c))));
    G.ub=h('button',{onClick:()=>G.go(R,{k:'un'})},'復原');G.rb=h('button',{onClick:()=>G.go(R,{k:'re'})},'重來');G.ab=h('button',{class:'go',onClick:()=>G.go(R,{k:'auto'})},'自動收牌');
    el.append(F,h('div',{class:'tools',style:'max-width:700px;margin:10px auto 0'},G.ub,G.rb,G.ab));drag=null;
    F.onpointerdown=e=>{const b=e.target.closest('.cd.live');if(!b||!canPlay()||R.S.fin?.[meId]||e.button||drag)return;const c=+b.dataset.c,K=G.bd(R,meId).K,a=G.loc(K,c);if(!a)return;const cs=a.p==='t'?K.t[a.i].u.slice(a.j):[c];
      drag={id:e.pointerId,c,a,x:e.clientX,y:e.clientY,on:false,els:a.p==='s'?[]:cs.map(k=>F.querySelector(`[data-c="${k}"]`))};drag.from=drag.els.map(x=>x.style.transform.match(/-?[\d.]+(?=px)/g).map(Number));F.setPointerCapture(e.pointerId)};
    F.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.on&&Math.hypot(dx,dy)<7)return;drag.on=true;drag.els.forEach((x,i)=>{x.classList.add('drag');x.style.zIndex=100+i;x.style.transform=`translate(${drag.from[i][0]+dx}px,${drag.from[i][1]+dy}px)`})};
    const end=(e,ok)=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;d.els.forEach(x=>x.classList.remove('drag'));if(!ok)return redraw();if(!d.on||!d.els.length)return G.tap(R,d.c);
      const cx=d.from[0][0]+e.clientX-d.x+geo.w/2,cy=d.from[0][1]+e.clientY-d.y+geo.h/2,i=Math.max(0,Math.min(6,Math.floor(cx/(geo.w+geo.gap))));if(!G.go(R,{k:'m',a:d.a,to:cy<geo.Y&&i<4?'f':i}))redraw()};
    F.onpointerup=e=>end(e,true);F.onpointercancel=e=>end(e,false);F.onclick=e=>{const b=e.target.closest('.cd.live');if(b&&!e.detail)G.tap(R,+b.dataset.c)}},
  go(R,e){if(!canPlay()||R.S.fin?.[meId])return false;const B=this.bd(R,meId),m=B.mv,l=B.hi.length;act(e,1);say('');return B.mv!==m||B.hi.length!==l},
  loc(K,c){if(K.s.includes(c))return{p:'s'};if(K.w[K.w.length-1]===c)return{p:'w'};if(K.f[suit(c)]===rank(c)+1)return{p:'f',i:suit(c)};for(let i=0;i<7;i++){const j=K.t[i].u.indexOf(c);if(j>=0)return{p:'t',i,j}}return null},
  tap(R,c){if(!canPlay()||R.S.fin?.[meId])return;const K=this.bd(R,meId).K,a=this.loc(K,c);if(!a||a.p==='f')return;if(a.p==='s')return this.go(R,{k:'d'});
    const last=a.p==='w'||a.j===K.t[a.i].u.length-1;if(last&&fitsF(K,c))return this.go(R,{k:'m',a,to:'f'});
    const bare=a.p==='t'&&!a.j&&!K.t[a.i].d.length,to=[0,1,2,3,4,5,6].filter(i=>!(a.p==='t'&&a.i===i)&&fitsT(K,c,i)&&!(bare&&!K.t[i].u.length));
    if(to.length)this.go(R,{k:'m',a,to:to[0]});else say('這張牌目前沒有地方可以放。')},
  draw(R){const B=this.bd(R,inGame()?meId:R.ps[0]?.id),K=B.K,F=this.F,W=F.clientWidth;if(!W||drag?.on)return;
    const gap=W<480?4:10,w=(W-gap*6)/7,ht=w*1.4,X=i=>i*(w+gap),Y=ht+gap*2,avail=Math.max(ht*2.9,innerHeight-F.getBoundingClientRect().top-scrollY-Y-100);geo={w,h:ht,gap,Y};let H=ht;F.style.setProperty('--w',w+'px');
    const at=(c,x,y,z,up,live,lab)=>{const e=F.querySelector(`[data-c="${c}"]`);e.style.transform=`translate(${x}px,${y}px)`;e.style.zIndex=z;e.classList.toggle('dn',!up);e.classList.toggle('live',!!live);e.tabIndex=live?0:-1;e.setAttribute('aria-label',up?SN[suit(c)]+' '+RK[rank(c)]+(lab?'，'+lab:''):lab||'蓋著的牌')};
    K.s.forEach((c,i)=>at(c,X(6),0,i,false,i===K.s.length-1,'牌堆，剩 '+K.s.length+' 張'));const fan=R.opt?Math.min(3,K.w.length):1,fx=Math.min(w*.36,(w+gap)/2);
    K.w.forEach((c,i)=>{const k=Math.max(0,i-(K.w.length-fan));at(c,X(5)-(fan-1-k)*fx,0,i,true,i===K.w.length-1,'翻出的牌')});K.f.forEach((n,s)=>{for(let r=0;r<n;r++)at(s*13+r,X(s),0,r,true,r===n-1,'已收')});
    K.t.forEach((p,i)=>{let dd=ht*.13,du=ht*.34;const need=p.d.length*dd+(p.u.length-1)*du+ht;if(need>avail){const k=Math.max(.45,(avail-ht)/(need-ht));dd*=k;du*=k}let y=Y,z=0;p.d.forEach(c=>{at(c,X(i),y,z++,false);y+=dd});p.u.forEach(c=>{at(c,X(i),y,z++,true,true,`第 ${i+1} 疊`);y+=du});if(p.u.length)H=Math.max(H,y-du-Y+ht)});
    this.stk.style.transform=`translate(${X(6)}px,0)`;this.stk.disabled=!K.w.length;F.querySelectorAll('.slot').forEach(e=>e.style.transform=e.dataset.f?`translate(${X(+e.dataset.f)}px,0)`:`translate(${X(+e.dataset.t)}px,${Y}px)`);F.style.height=Y+H+4+'px';
    this.ub.disabled=this.rb.disabled=!B.hi.length||!!R.S.fin?.[meId];this.ab.hidden=!this.canAuto(R,K)||doneK(K)===52},
  key(R,e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();this.go(R,{k:'un'})}else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==='d'){e.preventDefault();this.go(R,{k:'d'})}}
});
}
