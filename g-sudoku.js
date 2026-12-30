/* 數獨：競速（各解各的）與合作（同一個盤面） */
const DIFF=[{n:'入門',N:6,br:2,bc:3,clue:18},{n:'簡單',N:9,br:3,bc:3,clue:42},{n:'普通',N:9,br:3,bc:3,clue:34},{n:'困難',N:9,br:3,bc:3,clue:28}];
function solver(D){
  const{N,br,bc}=D,full=(1<<N)-1,box=i=>Math.floor(Math.floor(i/N)/br)*(N/bc)+Math.floor(i%N/bc);
  const B=Array.from({length:N*N},(_,i)=>box(i));
  return(g,limit,order)=>{
    const R=Array(N).fill(0),C=Array(N).fill(0),X=Array(N).fill(0);let found=0,out=null;
    g=g.slice();g.forEach((v,i)=>{if(v){const b=1<<v-1;R[i/N|0]|=b;C[i%N]|=b;X[B[i]]|=b}});
    const go=()=>{
      let at=-1,best=99,m=0;
      for(let i=0;i<N*N;i++)if(!g[i]){const f=full&~(R[i/N|0]|C[i%N]|X[B[i]]);let k=0;for(let t=f;t;t&=t-1)k++;if(k<best){best=k;at=i;m=f;if(k<2)break}}
      if(at<0){found++;out=out||g.slice();return found>=limit}
      const r=at/N|0,c=at%N,x=B[at];
      for(const v of order){const b=1<<v-1;if(m&b){g[at]=v;R[r]|=b;C[c]|=b;X[x]|=b;if(go())return true;g[at]=0;R[r]^=b;C[c]^=b;X[x]^=b}}
      return false};
    go();return{found,out}}}
function makePuzzle(d,seed){
  const D=DIFF[d],N=D.N,r=rng(seed*10+d),solve=solver(D),ord=shuf(Array.from({length:N},(_,i)=>i+1),r);
  const g=Array(N*N).fill(0);shuf(ord.slice(),r).forEach((v,i)=>g[i]=v);
  const sol=solve(g,1,ord).out,p=sol.slice();let left=N*N;
  for(const i of shuf(Array.from({length:N*N},(_,i)=>i),r)){
    if(left<=D.clue)break;const j=N*N-1-i;if(!p[i])continue;
    const a=p[i],b=p[j];p[i]=p[j]=0;const k=i===j?1:2;
    if(left-k<D.clue-1||solve(p,2,ord).found!==1){p[i]=a;p[j]=b}else left-=k}
  return{puz:p,sol}}

{
document.head.append(h('style',{},`
#sg{display:grid;width:min(100%,max(300px,100dvh - var(--h,250px)));margin:auto;aspect-ratio:1;background:var(--line);border:2px solid var(--mute);border-radius:4px;gap:1px;touch-action:manipulation}
#sg button{all:unset;box-sizing:border-box;position:relative;background:var(--paper);display:grid;place-items:center;font:500 clamp(22px,5.4vw,36px)/1 var(--num);color:var(--acc);cursor:pointer;min-width:0;min-height:0;overflow:hidden}
#sg .six{font-size:clamp(30px,8vw,50px)}#sg button.giv{color:var(--ink);font-weight:800}#sg button.rel{background:var(--rel)}#sg button.same{background:var(--same)}#sg button.sel{background:var(--sel)}
#sg button.bad{color:var(--bad);background:var(--badbg);text-decoration:underline}#sg button.bad.sel{box-shadow:inset 0 0 0 2px var(--bad)}#sg button.rb{border-right:2px solid var(--mute)}#sg button.bb{border-bottom:2px solid var(--mute)}
#sg i{position:absolute;inset:2px;display:grid;grid-template-columns:repeat(3,1fr);font:500 clamp(10px,2.4vw,14px)/1 var(--num);color:var(--mute);place-items:center}
#sg u{position:absolute;inset:0;border:3px solid;pointer-events:none}#sg s{position:absolute;right:0;top:0;border:5px solid transparent;pointer-events:none}`));
const boxOf=(D,i)=>Math.floor((i/D.N|0)/D.br)*(D.N/D.bc)+Math.floor(i%D.N/D.bc);
const sees=(D,a,b)=>(a/D.N|0)===(b/D.N|0)||a%D.N===b%D.N||boxOf(D,a)===boxOf(D,b);
const make=co=>({
  id:co?'sudoku-co':'sudoku',name:co?'合作數獨':'數獨競速',co,race:!co,min:1,max:12,late:true,opts:DIFF.map(d=>d.n),def:1,
  icon:'<path d="M5 5h22v22H5zM12.3 5v22M19.6 5v22M5 12.3h22M5 19.6h22"/>',
  desc:co?'大家填同一個盤面，看得到彼此的位置。':'同一題，看誰先填滿。填錯一次加 10 秒。',
  tip:co?'一起填滿盤面，填對的格子就固定。':'填錯一次加 10 秒。',
  rules:'每一列、每一行、每一宮的數字都不能重複。\n\n'+(co?'大家共用一個盤面和筆記，框線顏色是隊友正在看的格子，角落的顏色代表誰填的。':'每個人解同一題，總時間最短的人贏。填錯一次加 10 秒。')+'\n\n電腦可以用方向鍵和數字鍵，按 N 切換筆記。',
  init(R){const D=DIFF[R.opt],p=makePuzzle(R.opt,R.seed);return{D,...p,blank:p.puz.filter(v=>!v).length,b:{},n:{},bad:{}}},
  bd(R,id){const S=R.S,k=co?'all':id;return S.b[k]||={val:S.puz.slice(),no:S.puz.map(()=>0),who:{},err:0,ok:0,un:[]}},
  on(R,e){const S=R.S,D=S.D,B=this.bd(R,e.by),i=e.i;
    if(e.k==='quit'&&!co)return raceQuit(R,e);
    if(S.fin?.[e.by]||!R.ps.some(p=>p.id===e.by))return;
    if(e.k==='un'){while(B.un.length){const[j,v,n]=B.un.pop();if(B.val[j]===S.sol[j])continue;B.val[j]=v;B.no[j]=n;break}return}
    if(!(i>=0&&i<D.N*D.N)||B.val[i]===S.sol[i])return;const v=e.v|0;
    if(!co)B.un.push([i,B.val[i],B.no[i]]);
    if(e.k==='no'){if(v<1||v>D.N)return;B.val[i]=0;B.no[i]^=1<<v-1}
    else if(e.k==='er'){B.val[i]=0;B.no[i]=0}
    else if(e.k==='set'&&v>=1&&v<=D.N){
      if(B.val[i]===v){B.val[i]=0;return}B.val[i]=v;
      if(v!==S.sol[i]){B.err++;S.bad[e.by]=(S.bad[e.by]||0)+1;return}
      B.ok++;B.who[i]=e.by;S.n[e.by]=(S.n[e.by]||0)+1;B.no[i]=0;for(let k=0;k<B.no.length;k++)if(sees(D,k,i))B.no[k]&=~(1<<v-1);
      if(B.ok===S.blank){if(co)S.over={ms:(e.t)-R.t0};else raceDone(R,e,B.err*10000)}}},
  prog(R,id){return this.bd(R,id).ok/R.S.blank},pen(R,id){return co?0:this.bd(R,id).err*10000},
  strip(R,id){return co?{note:(R.S.n[id]||0)+' 格',prog:0}:raceStrip(R,id,x=>this.prog(R,x))},
  result(R){const S=R.S;if(!co){const rows=raceRows(R,x=>this.prog(R,x),x=>{const e=this.bd(R,x).err;return e?`含罰 ${e*10} 秒`:'零失誤'});return{title:raceTitle(R,rows),rows}}
    return{title:'一起完成了！'+fmt(S.over.ms||0),note:`共填錯 ${this.bd(R).err} 次。`,rows:[...R.ps].sort((a,b)=>(S.n[b.id]||0)-(S.n[a.id]||0)).map(p=>({id:p.id,big:(S.n[p.id]||0)+' 格',sub:S.bad[p.id]?`填錯 ${S.bad[p.id]} 次`:''}))}},
  mount(R,el){const G=this,D=R.S.D,N=D.N,L=R.L;L.sel??=R.S.puz.indexOf(0);L.note??=false;
    G.g=h('div',{id:'sg',role:'group','aria-label':'數獨盤面',style:`grid-template:repeat(${N},minmax(0,1fr))/repeat(${N},minmax(0,1fr));--h:${co?200:170+R.ps.length*28}px`},R.S.puz.map((_,i)=>h('button',{'data-i':i,onClick(){L.sel=i;if(co)setP({cur:i});redraw()}})));
    G.p=h('div',{class:'pad',style:'--n:'+N},Array.from({length:N},(_,i)=>h('button',{onClick:()=>G.put(R,i+1)},String(i+1),h('small'))));
    G.nb=h('button',{onClick(){L.note=!L.note;redraw()}},'筆記');G.ub=co?null:h('button',{onClick:()=>canPlay()&&act({k:'un'},1)},'復原');G.eb=h('button',{onClick:()=>G.era(R)},'清除');
    el.append(h('div',{class:'side'},G.g,h('div',{},G.p,h('div',{class:'tools'},G.nb,G.ub,G.eb))))},
  put(R,v){const L=R.L,B=this.bd(R,meId),S=R.S;if(!canPlay()||S.fin?.[meId]||v>S.D.N)return;if(B.val[L.sel]===S.sol[L.sel])return say('這格已經填好了。');
    if(!L.note&&v!==S.sol[L.sel]&&B.val[L.sel]!==v)say(co?'不對，再想想。':'不對，加 10 秒。');else say('');act({k:L.note?'no':'set',i:L.sel,v},!co)},
  era(R){const L=R.L,B=this.bd(R,meId);if(canPlay()&&B.val[L.sel]!==R.S.sol[L.sel]&&(B.val[L.sel]||B.no[L.sel]))act({k:'er',i:L.sel},!co)},
  draw(R){const S=R.S,D=S.D,N=D.N,L=R.L,B=this.bd(R,inGame()?meId:R.ps[0]?.id),sv=B.val[L.sel],left=Array(N+1).fill(N);B.val.forEach((v,i)=>{if(v&&v===S.sol[i])left[v]--});
    const cur={};if(co)for(const p of pres)if(p.on&&p.id!==meId&&p.d.cur>=0)cur[p.d.cur]=colOf(p.id);
    [...this.g.children].forEach((c,i)=>{const v=B.val[i],r=i/N|0,k=i%N,bad=v&&v!==S.sol[i];
      c.className=[N===6?'six':'',S.puz[i]?'giv':'',bad?'bad':'',i===L.sel?'sel':sv&&v===sv?'same':sees(D,i,L.sel)?'rel':'',k<N-1&&(k+1)%D.bc===0?'rb':'',r<N-1&&(r+1)%D.br===0?'bb':''].join(' ');
      const w=co&&B.who[i]?colOf(B.who[i]):'',s=(v?String(v):B.no[i]?'<i>'+Array.from({length:N},(_,x)=>`<span>${B.no[i]>>x&1?x+1:''}</span>`).join('')+'</i>':'')+(cur[i]?`<u style="color:${cur[i]}"></u>`:'')+(w?`<s style="border-top-color:${w};border-right-color:${w}"></s>`:'');
      if(c._h!==s){c.innerHTML=s;c._h=s}c.tabIndex=i===L.sel?0:-1;c.setAttribute('aria-label',`第 ${r+1} 列第 ${k+1} 行，${v||'空格'}${bad?'，錯誤':''}`)});
    [...this.p.children].forEach((b,i)=>{b.disabled=!left[i+1];b.lastChild.textContent=left[i+1]?'剩 '+left[i+1]:'完成'});this.nb.setAttribute('aria-pressed',String(L.note));if(this.ub)this.ub.disabled=!B.un.length},
  key(R,e){const N=R.S.D.N,L=R.L;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();return!co&&canPlay()&&act({k:'un'},1)}if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(/^[1-9]$/.test(e.key))return this.put(R,+e.key);if(['Backspace','Delete','0'].includes(e.key)){e.preventDefault();return this.era(R)}if(e.key.toLowerCase()==='n'){L.note=!L.note;return redraw()}
    const m={ArrowUp:-N,ArrowDown:N,ArrowLeft:-1,ArrowRight:1}[e.key];if(m){e.preventDefault();const r=L.sel/N|0,c=L.sel%N;L.sel=Math.abs(m)===1?r*N+(c+m+N)%N:(L.sel+m+N*N)%(N*N);if(co)setP({cur:L.sel});redraw();this.g.children[L.sel].focus({preventScroll:true})}}
});
GAMES.push(make(false),make(true));
}
