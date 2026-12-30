/* 方塊對戰：每人在自己的裝置上即時模擬，攻擊與淘汰透過主機排序。 */
{
document.head.append(h('style',{},`
#bk{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;justify-content:center;max-width:620px;margin:auto}#bk canvas{display:block;border-radius:4px}#bk .mid{touch-action:none}
#bk .inf{display:grid;gap:8px;align-content:start}#bk .inf>div>span{font-size:13px;color:var(--mute)}#ops{display:flex;flex-wrap:wrap;gap:8px}#ops figure{margin:0;font-size:13px;color:var(--mute);max-width:84px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#ops .dead{opacity:.35}
#btns{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;max-width:620px;margin:8px auto 0;touch-action:none;user-select:none;-webkit-user-select:none}#btns button{padding:0;min-height:58px;font-size:22px;touch-action:none}#btns small{display:block;font-size:13px;font-weight:400}
@media(min-width:700px) and (pointer:fine){#btns{display:none}}@media(max-width:700px){#bk{gap:8px}}`));
const W=10,H=20,PC=[[[0,1],[1,1],[2,1],[3,1]],[[0,0],[0,1],[1,1],[2,1]],[[2,0],[0,1],[1,1],[2,1]],[[1,0],[2,0],[1,1],[2,1]],[[1,0],[2,0],[0,1],[1,1]],[[1,0],[0,1],[1,1],[2,1]],[[0,0],[1,0],[1,1],[2,1]]],SZ=[4,3,3,0,3,3,3];
const PCOL=['#5b93a6','#5f78b0','#c08a4e','#c4a950','#6d9b68','#8f6fa3','#b5655a','#8b8e90'];
const rot=(c,s)=>s?c.map(([x,y])=>[s-1-y,x]):c;
class Sim{
  constructor(R,seed){this.b=Array(W*H).fill(0);this.bag=[];this.r=rng(seed*13+5);this.nx=[];this.hold=-1;this.ln=0;this.used=0;this.pc=0;this.t=0;this.fill();this.spawn()}
  fill(){while(this.nx.length<4){if(!this.bag.length)this.bag=shuf([0,1,2,3,4,5,6],this.r);this.nx.push(this.bag.pop())}}
  spawn(k){if(k===undefined){k=this.nx.shift();this.fill();this.held=false}this.k=k;this.c=PC[k];this.x=3;this.y=k===0?-1:0;this.g=0;this.lk=0;this.mv=0;if(this.hit(this.x,this.y,this.c)){this.y--;if(this.hit(this.x,this.y,this.c))this.dead=true}}
  hit(x,y,c){return c.some(([a,b])=>x+a<0||x+a>=W||y+b>=H||y+b>=0&&this.b[(y+b)*W+x+a])}
  move(d){if(!this.hit(this.x+d,this.y,this.c)){this.x+=d;this.touch();return true}}
  touch(){if(this.mv++<15)this.lk=0}
  turn(d){let c=this.c;for(let i=0;i<(d>0?1:3);i++)c=rot(c,SZ[this.k]);for(const[a,b]of[[0,0],[-1,0],[1,0],[0,-1],[-1,-1],[1,-1],[-2,0],[2,0],[0,-2]])if(!this.hit(this.x+a,this.y+b,c)){this.c=c;this.x+=a;this.y+=b;this.touch();return}}
  swap(){if(this.held)return;const k=this.hold;this.hold=this.k;k<0?this.spawn():this.spawn(k);this.held=true}
  ghost(){let y=this.y;while(!this.hit(this.x,y+1,this.c))y++;return y}
  drop(inc){this.y=this.ghost();return this.lock(inc)}
  lock(inc){for(const[a,b]of this.c){if(this.y+b<0){this.dead=true;continue}this.b[(this.y+b)*W+this.x+a]=this.k+1}
    let n=0;for(let y=H-1;y>=0;y--)if(this.b.slice(y*W,y*W+W).every(Boolean)){this.b.splice(y*W,W);this.b.unshift(...Array(W).fill(0));n++;y++}
    this.ln+=n;this.pc++;let atk=[0,0,1,2,4][n];let pend=inc-this.used;
    const can=Math.min(atk,pend);this.used+=can;atk-=can;pend-=can;
    if(!n&&pend>0){const k=Math.min(pend,6),hole=this.r2??=rng(this.pc*77+3);const x=hole()%W;this.used+=k;if(this.b.slice(0,k*W).some(Boolean))this.dead=true;this.b.splice(0,k*W);for(let i=0;i<k;i++)this.b.push(...Array.from({length:W},(_,j)=>j===x?0:8))}
    if(!this.dead)this.spawn();return atk}
  step(dt,soft,inc){this.t+=dt;const lv=Math.min(14,(this.t/25000|0)+(this.ln/12|0)),sp=soft?35:Math.max(70,900*Math.pow(.82,lv));let atk=0;
    if(this.hit(this.x,this.y+1,this.c)){this.lk+=dt;if(this.lk>500)atk=this.lock(inc)}else{this.g+=dt;while(this.g>=sp){this.g-=sp;if(this.hit(this.x,this.y+1,this.c)){this.g=0;break}this.y++;this.lk=0}}return atk}
}
const REV=d=>{const s=Object.create(Sim.prototype);Object.assign(s,d);s.r=rng(d.pc*131+7);delete s.r2;return s};
GAMES.push({id:'blocks',name:'方塊對戰',min:1,max:8,
  icon:'<path d="M5 20h7v7H5zM12 20h7v7h-7zM19 20h7v7h-7zM12 13h7v7h-7zM16 3v6M13 6l3 3 3-3"/>',
  desc:'消行會把灰色方塊推給對手，活到最後的人贏。一個人玩就比消行數。',tip:'一次消越多行，送給對手的方塊越多。',
  rules:'把落下的方塊排滿一整行就會消掉，疊到頂就出局。\n\n一次消 2、3、4 行，會送 1、2、4 行灰色方塊給對手，三人以上會輪流送給不同的人。自己有待處理的灰色方塊時，消行會先抵銷。活到最後的人贏。\n\n電腦：←→ 移動、↑ 旋轉、Z 反向旋轉、↓ 加速、空白鍵直接落下、C 保留。手機用下方按鈕。',
  init(R){return{inc:{},sent:{},out:[],ln:{},tg:0}},
  on(R,e){const S=R.S,ids=R.ps.map(p=>p.id);if(!ids.includes(e.by))return;const dead=id=>S.out.includes(id);
    if(e.k==='atk'&&!dead(e.by)){const n=Math.max(0,Math.min(4,e.n|0)),T=ids.filter(i=>i!==e.by&&!dead(i));S.sent[e.by]=(S.sent[e.by]||0)+n;if(T.length){const t=T[S.tg++%T.length];S.inc[t]=(S.inc[t]||0)+n}}
    if((e.k==='dead'||e.k==='gone')&&!dead(e.by)){S.out.push(e.by);if(e.ln>=0)S.ln[e.by]=Math.min(9999,e.ln|0);const al=ids.filter(i=>!dead(i));if(al.length<=(ids.length>1?1:0))S.over={win:al[0]}}},
  strip(R,id){const p=pOf(id)?.d||{},d=R.S.out.includes(id);return{note:d?'出局':(id===meId?R.L.s?.ln||0:p.l||0)+' 行'}},
  clock(R){const s=R.L.s;return s&&!R.S.over?fmt(Math.max(0,now()-R.t0)):''},
  result(R){const S=R.S,o=[...(S.over.win?[S.over.win]:[]),...[...S.out].reverse()],ln=i=>S.ln[i]??(i===meId?R.L.s?.ln:pOf(i)?.d.l)??0;return{title:R.ps.length===1?`消了 ${ln(meId)} 行`:o[0]===meId?'你是最後的贏家':`${nameOf(o[0])} 獲勝`,rows:o.map(i=>({id:i,big:ln(i)+' 行',sub:R.ps.length>1?`送出 ${S.sent[i]||0} 行`:''}))}},
  mount(R,el){const G=this,L=R.L,sv=sess('gr.bk');if(!L.s&&inGame())L.s=sv&&sv.ep===R.ep?REV(sv.s):new Sim(R,R.seed);G.last=0;G.keys={};
    G.cv=h('canvas',{'aria-label':'你的盤面',role:'img'});G.nc=h('canvas');G.hc=h('canvas');G.op=h('div',{id:'ops'});
    el.append(h('div',{id:'bk'},h('div',{class:'mid'},G.cv),h('div',{class:'inf'},h('div',{},h('span',{},'接下來'),G.nc),h('div',{},h('span',{},'保留'),G.hc),G.op)),
      h('div',{id:'btns'},[['←','左','l'],['→','右','r'],['↻','旋轉','u'],['↓','加速','d'],['⤓','落下','s'],['⇄','保留','c']].map(([t,n,k])=>h('button',{'aria-label':n,onPointerdown(e){e.preventDefault();G.press(R,k)},onPointerup:()=>G.keys[k]=0,onPointercancel:()=>G.keys[k]=0,onPointerleave:()=>G.keys[k]=0},t,h('small',{},n)))));
    cancelAnimationFrame(G.raf);clearInterval(G.iv);const loop=()=>{if(window.R_()!==R||view!=='game')return;G.run(R);G.raf=requestAnimationFrame(loop)};G.raf=requestAnimationFrame(loop);G.iv=setInterval(()=>{if(window.R_()!==R)return clearInterval(G.iv);if(document.hidden||view!=='game')G.run(R)},400);
    if(!G.ku){G.ku=true;addEventListener('keyup',e=>{const k=G.map[e.code];if(k)G.keys[k]=0});addEventListener('blur',()=>G.keys={})}},
  map:{ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',KeyX:'u',KeyZ:'z',ArrowDown:'d',Space:'s',KeyC:'c',ShiftLeft:'c'},
  key(R,e){const k=this.map[e.code];if(!k||e.ctrlKey||e.metaKey)return;e.preventDefault();if(!e.repeat)this.press(R,k)},
  live(R){return canPlay()&&R.L.s&&!R.L.s.dead&&!R.S.out.includes(meId)},
  press(R,k){if(!this.live(R))return;const s=R.L.s;this.keys[k]=performance.now();if(k==='l')s.move(-1);if(k==='r')s.move(1);if(k==='u')s.turn(1);if(k==='z')s.turn(-1);if(k==='c')s.swap();if(k==='s'){this.sent(R,s.drop(R.S.inc[meId]||0))}this.aft(R)},
  sent(R,n){if(n>0&&R.ps.length>1)act({k:'atk',n})},
  aft(R){const s=R.L.s;if(s.dead&&!R.L.dd){R.L.dd=true;act({k:'dead',ln:s.ln});say('你出局了，看看其他人的戰況。')}
    if(this.pc!==s.pc+'/'+R.ep||s.dead){this.pc=s.pc+'/'+R.ep;setP({b:s.b.map(v=>v.toString(36)).join(''),l:s.ln});sess('gr.bk',{ep:R.ep,s:{...s,r:0,r2:undefined}})}},
  run(R){const t=performance.now();if(!this.live(R)){this.last=0;return this.paint(R)}let dt=this.last?Math.min(60000,t-this.last):0;this.last=t;const s=R.L.s,K=this.keys;
    for(const[k,d]of[['l',-1],['r',1]])if(K[k]&&t-K[k]>170){K[k]=t-170+38;s.move(d)}
    while(dt>0&&!s.dead){const q=Math.min(16,dt);dt-=q;this.sent(R,s.step(q,!!K.d,R.S.inc[meId]||0))}this.aft(R);this.paint(R)},
  cell(x,c,X,Y,z,a){x.globalAlpha=a??1;x.fillStyle=PCOL[c-1];x.fillRect(X+.5,Y+.5,z-1,z-1);x.globalAlpha=1},
  size(c,w,ht){const d=devicePixelRatio||1;if(c.width!==Math.round(w*d)||c.height!==Math.round(ht*d)){c.width=Math.round(w*d);c.height=Math.round(ht*d);c.style.width=w+'px';c.style.height=ht+'px'}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,ht);return x},
  paint(R){const s=R.L.s,m=matchMedia('(max-width:700px),(pointer:coarse)').matches,z=Math.floor(Math.max(13,Math.min(34,(innerHeight-(m?210:120))/H,(this.cv.closest('#bk').clientWidth-(m?96:190))/W))),cs=getComputedStyle(document.body);this.z=z;
    const x=this.size(this.cv,W*z,H*z),pa=getComputedStyle(this.cv.closest('#bk')).getPropertyValue('color');x.fillStyle=pa;x.globalAlpha=.06;x.fillRect(0,0,W*z,H*z);x.globalAlpha=.07;for(let i=1;i<W;i++)x.fillRect(i*z,0,1,H*z);x.globalAlpha=1;if(!s)return;
    s.b.forEach((v,i)=>{if(v)this.cell(x,v,i%W*z,(i/W|0)*z,z,s.dead?.4:1)});
    if(!s.dead){const g=s.ghost();for(const[a,b]of s.c){if(g+b>=0)this.cell(x,s.k+1,(s.x+a)*z,(g+b)*z,z,.25)}for(const[a,b]of s.c)if(s.y+b>=0)this.cell(x,s.k+1,(s.x+a)*z,(s.y+b)*z,z)}
    const pend=Math.min(H,(R.S.inc[meId]||0)-s.used);if(pend>0){x.fillStyle='#b5493d';x.fillRect(0,(H-pend)*z,4,pend*z)}
    const q=m?12:17,n=this.size(this.nc,q*4.2,q*8.2),pv=(x,k,oy)=>PC[k].forEach(([a,b])=>this.cell(x,k+1,a*q,(b+oy)*q,q));s.nx.slice(0,3).forEach((k,i)=>pv(n,k,i*2.7+(k?0:-.5)));const o=this.size(this.hc,q*4.2,q*2.4);if(s.hold>=0)pv(o,s.hold,s.hold?0:-.5)},
  draw(R){const ot=R.ps.filter(p=>p.id!==meId);if(!inGame()&&!R.L.s)say('這局已經開始，先觀戰，下一局再加入。');
    if(this.op.children.length!==ot.length||this.opEp!==R.ep){this.opEp=R.ep;this.op.replaceChildren(...ot.map(()=>h('figure',{},h('canvas'),h('figcaption'))))}
    const m=innerWidth<700,z=ot.length>3?m?4:6:m?5:8;ot.forEach((p,i)=>{const f=this.op.children[i],b=pOf(p.id)?.d.b||'',x=this.size(f.firstChild,W*z,H*z);x.fillStyle='#8883';x.fillRect(0,0,W*z,H*z);for(let j=0;j<b.length&&j<200;j++){const v=parseInt(b[j],36);if(v>0&&v<9)this.cell(x,v,j%W*z,(j/W|0)*z,z)}f.lastChild.textContent=nameOf(p.id);f.className=R.S.out.includes(p.id)?'dead':''})}
});
window.R_=()=>R;
}
