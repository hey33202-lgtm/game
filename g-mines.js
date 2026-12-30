/* 踩地雷：競速（各踩各的）與合作（同一張圖、共用生命）。地圖保證不用猜。 */
const MS=[{n:'簡單',w:9,h:9,m:10},{n:'普通',w:12,h:15,m:27},{n:'困難',w:15,h:20,m:54}];
const nbs=(M,i)=>{const x=i%M.w,y=i/M.w|0,o=[];for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if((a||b)&&x+a>=0&&x+a<M.w&&y+b>=0&&y+b<M.h)o.push(i+a+b*M.w);return o};
function layMines(M,seed){
  const N=M.w*M.h,nb=Array.from({length:N},(_,i)=>nbs(M,i)),r=rng(seed*31+M.w),st=(M.h>>1)*M.w+(M.w>>1);let mine,num;
  for(let t=0;t<600;t++){mine=Array(N).fill(false);const safe=new Set([st,...nb[st]]);shuf(Array.from({length:N},(_,i)=>i).filter(i=>!safe.has(i)),r).slice(0,M.m).forEach(i=>mine[i]=true);
    num=nb.map(a=>a.reduce((s,j)=>s+mine[j],0));if(solvable(N,nb,mine,num,st))break}
  return{mine,num,nb,st}}
function solvable(N,nb,mine,num,st){
  const o=Array(N).fill(0),q=[st];let left=N-mine.filter(Boolean).length;const open=()=>{while(q.length){const i=q.pop();if(o[i])continue;o[i]=1;left--;if(!num[i])q.push(...nb[i])}};open();
  for(let go=true;go&&left;){go=false;const C=[];
    for(let i=0;i<N;i++)if(o[i]===1&&num[i]){const u=[];let k=num[i];for(const j of nb[i]){if(!o[j])u.push(j);else if(o[j]===2)k--}if(!u.length)continue;if(!k){q.push(...u);go=true}else if(k===u.length){u.forEach(j=>o[j]=2);go=true}else C.push([new Set(u),k,i])}
    open();if(go)continue;
    for(const[a,ka,i]of C)for(const[b,kb,j]of C){if(a===b||Math.abs(i-j)>200||a.size>=b.size)continue;let sub=true;for(const x of a)if(!b.has(x)){sub=false;break}if(!sub)continue;const d=[...b].filter(x=>!a.has(x)),k=kb-ka;if(!k){q.push(...d);go=true}else if(k===d.length){d.forEach(x=>o[x]=2);go=true}if(go)break}
    open()}
  return!left}
{
document.head.append(h('style',{},`
#mf{display:grid;gap:1px;background:var(--line);border:2px solid var(--mute);border-radius:4px;margin:auto;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#mf button{all:unset;box-sizing:border-box;display:grid;place-items:center;aspect-ratio:1;background:var(--sel);font:800 calc(var(--c)*.62)/1 var(--num);cursor:pointer;position:relative;overflow:hidden}
#mf .o{background:var(--paper);cursor:default}#mf .x{background:var(--badbg);color:var(--bad)}#mf .f{color:var(--bad)}#mf svg{width:62%;fill:currentColor}
#mf button::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 3px var(--u,transparent)}#mf button:focus-visible{outline:3px solid var(--acc);outline-offset:-3px}
#mf .n1{color:light-dark(#3a62a0,#8db4ea)}#mf .n2{color:light-dark(#3f7a48,#8ccb95)}#mf .n3{color:light-dark(#a8483f,#e39a92)}#mf .n4{color:light-dark(#5a478f,#b9a5ea)}#mf .n5{color:light-dark(#8a5a1f,#dcae72)}#mf .n6{color:light-dark(#2f7777,#84cbcb)}#mf .n7,#mf .n8{color:var(--ink)}`));
const FLAG='<svg viewBox="0 0 20 20"><path d="M6 2h2v16H6zM8 3l9 4-9 4z"/></svg>',BOMB='<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6"/><path d="M9 1h2v18H9zM1 9h18v2H1z"/></svg>';
const make=co=>({
  id:co?'mines-co':'mines',name:co?'合作踩地雷':'踩地雷競速',co,race:!co,min:1,max:12,late:true,opts:MS.map(m=>m.n),def:co?1:0,
  icon:'<circle cx="16" cy="17" r="7"/><path d="M16 5v5M16 24v4M4 17h5M23 17h5M8 9l3 3M24 9l-3 3M8 25l3-3M24 25l-3-3"/>',
  desc:co?'一起清同一張圖，全隊共用 3 條命。':'同一張地圖，看誰先清完。踩到一次加 15 秒。',tip:co?'全隊共用 3 條命，小心踩。':'踩到地雷加 15 秒，可以繼續。',
  rules:'數字代表周圍 8 格有幾顆地雷，把沒有地雷的格子全部打開就完成。每張圖都能靠推理解開，不用猜。\n\n點一下打開；按右鍵、長按，或切到「插旗」再點可以插旗。旗子數夠了，點數字會打開周圍剩下的格子。\n\n'+(co?'全隊共用 3 條命，框線顏色是隊友剛點的位置。':'踩到地雷加 15 秒，可以繼續玩。'),
  init(R){const M=MS[R.opt];return{M,...layMines(M,R.seed),b:{},n:{},hit:{}}},
  bd(R,id){const S=R.S,k=co?'all':id;if(!S.b[k]){const B=S.b[k]={o:Array(S.num.length).fill(0),ok:0,err:0};this.open(S,B,S.st);B.base=B.ok}return S.b[k]},
  open(S,B,i){const q=[i];let n=0;while(q.length){const j=q.pop();if(B.o[j]===1||B.o[j]===3||S.mine[j])continue;B.o[j]=1;B.ok++;n++;if(!S.num[j])q.push(...S.nb[j])}return n},
  on(R,e){const S=R.S,i=e.i;if(e.k==='quit'&&!co)return raceQuit(R,e);if(S.fin?.[e.by]||!R.ps.some(p=>p.id===e.by)||!(i>=0&&i<S.num.length))return;const B=this.bd(R,e.by);
    if(e.k==='fl'){if(B.o[i]===0||B.o[i]===2)B.o[i]=e.v===1?2:0;return}
    if(e.k!=='op')return;let T=[];if(B.o[i]===0)T=[i];else if(B.o[i]===1&&S.num[i]&&S.nb[i].filter(j=>B.o[j]>1).length===S.num[i])T=S.nb[i].filter(j=>!B.o[j]);
    for(const j of T)if(S.mine[j]){B.o[j]=3;B.err++;S.hit[e.by]=(S.hit[e.by]||0)+1}else S.n[e.by]=(S.n[e.by]||0)+this.open(S,B,j);
    if(co&&B.err>=3)S.over={lose:1,ms:e.t-R.t0};else if(B.ok===S.num.length-S.M.m){if(co)S.over={ms:e.t-R.t0};else raceDone(R,e,B.err*15000)}},
  prog(R,id){const B=this.bd(R,id);return(B.ok-B.base)/(R.S.num.length-R.S.M.m-B.base)},pen(R,id){return co?0:this.bd(R,id).err*15000},
  strip(R,id){return co?{note:(R.S.n[id]||0)+' 格'}:raceStrip(R,id,x=>this.prog(R,x))},
  result(R){const S=R.S;if(!co){const rows=raceRows(R,x=>this.prog(R,x),x=>{const e=this.bd(R,x).err;return e?`含罰 ${e*15} 秒`:'沒踩到地雷'});return{title:raceTitle(R,rows),rows}}
    return{title:S.over.lose?'三條命用完了':'全部清完！'+fmt(S.over.ms||0),note:S.over.lose?`完成了 ${Math.round(this.prog(R)*100)}%，再試一次吧。`:`剩下 ${3-this.bd(R).err} 條命。`,rows:[...R.ps].sort((a,b)=>(S.n[b.id]||0)-(S.n[a.id]||0)).map(p=>({id:p.id,big:(S.n[p.id]||0)+' 格',sub:S.hit[p.id]?`踩到 ${S.hit[p.id]} 次`:''}))}},
  mount(R,el){const G=this,M=R.S.M,L=R.L;L.flag??=false;L.sel??=R.S.st;let lp=0,done=false;
    G.f=h('div',{id:'mf',role:'group','aria-label':'踩地雷盤面'},R.S.num.map((_,i)=>h('button',{'data-i':i,tabindex:-1})));const at=e=>{const b=e.target.closest('button');return b?+b.dataset.i:-1};
    G.f.oncontextmenu=e=>{e.preventDefault();const i=at(e);if(i>=0&&!done)G.flag(R,i)};
    G.f.onpointerdown=e=>{done=false;clearTimeout(lp);if(e.pointerType==='mouse')return;const i=at(e);lp=setTimeout(()=>{done=true;G.flag(R,i);navigator.vibrate?.(20)},380)};G.f.onpointerup=G.f.onpointercancel=G.f.onpointermove=e=>{if(e.type!=='pointermove'||Math.abs(e.movementX)+Math.abs(e.movementY)>8)clearTimeout(lp)};
    G.f.onclick=e=>{const i=at(e);if(i<0||done){done=false;return}L.sel=i;L.flag&&!(G.bd(R,meId).o[i]===1)?G.flag(R,i):G.dig(R,i)};
    G.fb=h('button',{onClick(){L.flag=!L.flag;redraw()}},'插旗');G.st=h('span',{class:'mute',style:'display:grid;place-items:center'});el.append(G.f,h('div',{class:'tools',style:'max-width:420px;margin:10px auto 0'},G.fb,G.st))},
  dig(R,i){if(!canPlay()||R.S.fin?.[meId])return;const B=this.bd(R,meId),e=B.err;if(B.o[i]>1)return;if(co)setP({cur:i});act({k:'op',i},!co);if(!co&&B.err>e)say('踩到地雷，加 15 秒。');else say('')},
  flag(R,i){if(!canPlay()||R.S.fin?.[meId])return;const B=this.bd(R,meId);if(B.o[i]===0||B.o[i]===2)act({k:'fl',i,v:B.o[i]?0:1},!co)},
  draw(R){const S=R.S,M=S.M,B=this.bd(R,inGame()?meId:R.ps[0]?.id),F=this.f,W=F.parentElement.clientWidth,av=innerHeight-(co?180:150+R.ps.length*28),c=Math.max(20,Math.min(46,(W-4)/M.w-1,av/M.h-1));F.style.setProperty('--c',c+'px');F.style.gridTemplateColumns=`repeat(${M.w},${c}px)`;F.style.width=M.w*(c+1)+3+'px';
    const cur={};if(co)for(const p of pres)if(p.on&&p.id!==meId&&p.d.cur>=0)cur[p.d.cur]=colOf(p.id);const end=S.over||S.fin?.[meId];
    [...F.children].forEach((b,i)=>{const o=B.o[i],m=end&&S.mine[i]&&o!==3,k=o===1?'o'+(S.num[i]?' n'+S.num[i]:''):o===2||m&&!S.over?.lose?'f':o===3||m?'x':'',t=o===1?S.num[i]||'':o===2||m&&!S.over?.lose?FLAG:o===3||m?BOMB:'';
      if(b._k!==k+t){b._k=k+t;b.className=k;b.innerHTML=t}b.style.setProperty('--u',cur[i]||'transparent');b.tabIndex=i===R.L.sel?0:-1;b.setAttribute('aria-label',`第 ${(i/M.w|0)+1} 列第 ${i%M.w+1} 行，`+(o===1?S.num[i]||'空白':o===2?'旗子':o===3?'地雷':'未打開'))});
    this.fb.setAttribute('aria-pressed',String(R.L.flag));this.st.textContent=`剩 ${M.m-B.o.filter(x=>x>1).length} 顆`+(co?`　${3-Math.min(3,B.err)} 條命`:'')},
  key(R,e){const M=R.S.M,L=R.L,m={ArrowUp:-M.w,ArrowDown:M.w,ArrowLeft:-1,ArrowRight:1}[e.key];if(m){e.preventDefault();const n=L.sel+m;if(n>=0&&n<M.w*M.h&&(Math.abs(m)>1||(n/M.w|0)===(L.sel/M.w|0)))L.sel=n;this.f.children[L.sel].focus({preventScroll:true});redraw()}else if(e.key.toLowerCase()==='f')this.flag(R,L.sel)}
});
GAMES.push(make(false),make(true));
}
