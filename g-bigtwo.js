/* 大老二（台灣玩法） */
const b2v=c=>((rank(c)+11)%13)*4+[3,2,0,1][suit(c)];
const b2sort=a=>[...a].sort((x,y)=>b2v(x)-b2v(y));
function b2type(cs){const a=b2sort(cs),n=a.length,v=a.map(b2v),r=v.map(x=>x>>2);if(new Set(a).size!==n)return null;
  if(n===1)return{t:'單張',p:v[0],z:0};if(n===2)return r[0]===r[1]?{t:'對子',p:v[1],z:0}:null;if(n!==5)return null;
  const N=a.map(c=>rank(c)+1).sort((x,y)=>x-y),fl=new Set(a.map(suit)).size===1;let st=0,top=0;
  if(N.every((x,i)=>!i||x===N[i-1]+1)){st=N[0]===1?1:N[0]===2?20:N[0];top=N[0]===1?5:N[0]===2?2:N[4]}else if(N.join()==='1,10,11,12,13'){st=10;top=1}
  if(st){const c=a.find(c=>rank(c)+1===top);return{t:fl?'同花順':'順子',p:st*4+(b2v(c)&3),z:fl?2:0}}
  const m={};r.forEach(x=>m[x]=(m[x]||0)+1);const e=Object.entries(m).sort((x,y)=>y[1]-x[1]);
  if(e[0][1]===4)return{t:'鐵支',p:+e[0][0],z:1};if(e[0][1]===3&&e[1][1]===2)return{t:'葫蘆',p:+e[0][0],z:0};return null}
const b2beats=(a,b)=>a.z!==b.z?a.z>b.z:a.t===b.t&&a.p>b.p;
function b2combos(H){const a=b2sort(H),o=a.map(c=>[c]);for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(rank(a[i])===rank(a[j]))o.push([a[i],a[j]]);
  const n=a.length;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++)for(let l=k+1;l<n;l++)for(let m=l+1;m<n;m++){const c=[a[i],a[j],a[k],a[l],a[m]];if(b2type(c))o.push(c)}return o}
{
document.head.append(h('style',{},`
#b2{max-width:820px;margin:auto;display:grid;gap:10px}#b2 .tb{min-height:190px;display:grid;place-content:center;justify-items:center;gap:8px;background:var(--soft);border-radius:10px;padding:10px;text-align:center}
.pc{all:unset;box-sizing:border-box;position:relative;display:inline-block;width:var(--w,58px);height:calc(var(--w,58px)*1.4);background:var(--paper);border:1px solid var(--mute);border-radius:6px;flex:none}
.pc b{position:absolute;left:6%;top:4%;font:500 calc(var(--w,58px)*.34)/.95 var(--num);text-align:center}.pc em{position:absolute;right:8%;bottom:3%;font:normal calc(var(--w,58px)*.42)/1 var(--num)}.pc.red{color:var(--bad)}
#hand{display:flex;justify-content:center;padding-top:16px;user-select:none;-webkit-user-select:none}#hand .pc{cursor:pointer;margin-left:var(--m);transition:transform .12s;touch-action:manipulation}#hand .pc:first-child{margin-left:0}#hand .pc[aria-pressed=true]{background:var(--paper);color:var(--ink);transform:translateY(-14px);border-color:var(--acc);box-shadow:0 0 0 2px var(--acc)}#hand .pc.red[aria-pressed=true]{color:var(--bad)}#hand .pc:focus-visible{outline:3px solid var(--acc)}
#b2 .pl{display:flex;gap:4px;justify-content:center}#b2 .lg{font-size:14px;color:var(--mute)}`));
const cardEl=(c,p)=>h(p?'button':'span',{class:'pc'+(isRed(c)?' red':''),'data-c':c,'aria-label':SN[suit(c)]+RK[rank(c)],...p},h('b',{},RK[rank(c)],h('br'),SU[suit(c)]+'\uFE0E'),h('em',{},SU[suit(c)]+'\uFE0E'));
const TURN=40000;
GAMES.push({id:'bigtwo',name:'大老二',min:2,max:4,opts:['1 局','3 局','5 局'],def:1,
  icon:'<rect x="4" y="9" width="11" height="17" rx="2" transform="rotate(-10 9 17)"/><rect x="16" y="8" width="11" height="17" rx="2" transform="rotate(10 21 16)"/><path d="M20 13q2-2.500 3.500 0t-3.200 6h3.700"/>'.replace(/\.500/g,'.5'),
  desc:'撲克牌大老二，先出完手牌的人贏。',tip:'拿到最小牌的人先出，2 最大。',
  rules:'拿到最小牌（通常是梅花 3）的人先出，第一手必須包含那張牌。之後輪流出同類型、更大的牌，或按「過」。過了就要等這一輪結束。其他人都過，最後出牌的人可以自由出牌。\n\n點數：3 最小，2 最大。花色：黑桃 > 紅心 > 方塊 > 梅花。\n牌型：單張、對子、順子、葫蘆、鐵支、同花順。鐵支可以壓任何牌型，同花順可以壓全部（含鐵支）。\n順子：2-3-4-5-6 最大，10-J-Q-K-A 其次，A-2-3-4-5 最小；J-Q-K-A-2 不算。\n\n計分：每局結束時，剩一張牌扣 1 分，剩 10 張以上加倍，贏家拿走全部扣分。每回合 40 秒，時間到會自動過或出最小的牌。\n\n三人玩每人 17 張，多的一張給拿到最小牌的人；兩人玩每人 13 張。',
  init(R){const S={rd:0,tot:[1,3,5][R.opt],sc:{},n:0};R.ps.forEach(p=>S.sc[p.id]=0);this.deal(R,S,R.t0);return S},
  deal(R,S,t){const n=R.ps.length,d=shuf(Array.from({length:52},(_,i)=>i),rng(R.seed*17+S.rd)),k=n===3?17:13;S.h={};R.ps.forEach((p,i)=>S.h[p.id]=d.slice(i*k,i*k+k));
    const low=()=>R.ps.reduce((m,p)=>S.h[p.id].reduce((q,c)=>b2v(c)<b2v(q.c)?{c,id:p.id}:q,m),{c:1,id:null});let l=low();if(n===3){S.h[l.id].push(d[51]);l=low()}
    S.low=l.c;S.turn=l.id;S.last=null;S.ps={};S.log=[];S.t=t;S.n++;S.win=null;S.gain=null},
  next(R,S,t){const ids=R.ps.map(p=>p.id);let i=ids.indexOf(S.turn);for(let k=0;k<ids.length;k++){i=(i+1)%ids.length;if(!S.ps[ids[i]])break}S.turn=ids[i];S.t=t;S.n++;if(S.last&&S.last.by===S.turn){S.last=null;S.ps={};S.log=[]}},
  valid(S,id,cs){const H=S.h[id];if(!cs.length||!cs.every(c=>H.includes(c)))return null;const t=b2type(cs);if(!t)return null;if(S.low!==null&&!cs.includes(S.low))return null;return!S.last||b2beats(t,S.last.ty)?t:null},
  play(R,S,id,cs,ty,t){S.h[id]=S.h[id].filter(c=>!cs.includes(c));S.low=null;S.last={by:id,cs:b2sort(cs),ty};S.log.push({id,x:ty.t});
    if(!S.h[id].length){S.win=id;S.gain={};let s=0;for(const p of R.ps)if(p.id!==id){const n=S.h[p.id].length,q=n>=10?n*2:n;S.gain[p.id]=-q;S.sc[p.id]-=q;s+=q}S.gain[id]=s;S.sc[id]+=s;S.rd++;S.t=t;S.n++;if(S.rd>=S.tot)S.over={};return}this.next(R,S,t)},
  on(R,e){const S=R.S;
    if(S.win){if(e.k==='tick'&&e.n===S.n&&e.t>=S.t+9000||e.k==='nx'&&e.n===S.n&&e.t>=S.t+1500)this.deal(R,S,e.t+500);return}
    if(e.t<S.t-600)return;const id=S.turn;
    if(e.k==='play'&&e.by===id&&Array.isArray(e.cs)){const cs=e.cs.map(Number),ty=this.valid(S,id,cs);if(ty)this.play(R,S,id,cs,ty,e.t)}
    else if(e.k==='pass'&&e.by===id&&S.last){S.ps[id]=1;S.log.push({id,x:'過'});this.next(R,S,e.t)}
    else if(e.k==='tick'&&e.n===S.n&&e.t>=this.deadline(R).t-50){if(S.last){S.ps[id]=1;S.log.push({id,x:'過'});this.next(R,S,e.t)}else{const c=b2sort(S.h[id])[0];this.play(R,S,id,[c],b2type([c]),e.t)}}},
  deadline(R){const S=R.S;return{n:S.n,t:S.t+(S.win?9000:R.gone[S.turn]?2500:TURN)}},
  clock(R){const S=R.S;return S.over?'':S.win?'':Math.max(0,Math.min(TURN/1000,Math.ceil((this.deadline(R).t-now())/1000)))+' 秒'},
  strip(R,id){const S=R.S;return{note:`${S.h[id].length} 張　${S.sc[id]>0?'+':''}${S.sc[id]} 分`,turn:!S.win&&S.turn===id}},
  result(R){const S=R.S,o=[...R.ps].sort((a,b)=>S.sc[b.id]-S.sc[a.id]);return{title:S.sc[o[0].id]===0?'比賽結束':o[0].id===meId?'你是第 1 名':`${nameOf(o[0].id)} 獲勝`,rows:o.map(p=>({id:p.id,big:(S.sc[p.id]>0?'+':'')+S.sc[p.id]+' 分',sub:S.gain?.[p.id]!==undefined?`最後一局 ${S.gain[p.id]>0?'+':''}${S.gain[p.id]}`:''}))}},
  mount(R,el){const G=this;R.L.pk??=[];R.L.by??=0;G.tb=h('div',{class:'tb'});G.ha=h('div',{id:'hand',role:'group','aria-label':'你的手牌'});
    G.go=h('button',{class:'go',onClick:()=>G.send(R)},'出牌');G.pa=h('button',{onClick:()=>{if(G.my(R)&&R.S.last){R.L.pk=[];act({k:'pass'})}}},'過');G.hi=h('button',{onClick:()=>G.hint(R)},'提示');G.so=h('button',{onClick(){R.L.by^=1;redraw()}},'依花色排');
    el.append(h('div',{id:'b2'},G.tb,G.ha,h('div',{class:'tools',style:'margin:0'},G.go,G.pa,G.hi,G.so)));G._h=G._t=''},
  my(R){return canPlay()&&!R.S.win&&R.S.turn===meId},
  send(R){if(!this.my(R))return;const cs=R.L.pk;if(!this.valid(R.S,meId,cs)){const t=b2type(cs);return say(!cs.length?'先點選要出的牌。':!t?'這幾張不成牌型。':R.S.low!==null&&!cs.includes(R.S.low)?`第一手要包含${SN[suit(R.S.low)]} ${RK[rank(R.S.low)]}。`:'要出同類型、更大的牌。')}say('');act({k:'play',cs});R.L.pk=[]},
  hint(R){if(!this.my(R))return;const S=R.S,o=b2combos(S.h[meId]).filter(c=>this.valid(S,meId,c)).map(c=>({c,t:b2type(c)})).sort((a,b)=>a.t.z-b.t.z||(S.last?0:b.c.length-a.c.length)||a.t.p-b.t.p);if(!o.length)return say('沒有能出的牌，按「過」。');const L=R.L;L.hi=L.hn===S.n?(L.hi+1)%o.length:0;L.hn=S.n;L.pk=o[L.hi].c;say(`${o[L.hi].t.t}，再按一次換別的。`);redraw()},
  key(R,e){if(e.key==='Enter'&&e.target.tagName!=='BUTTON')this.send(R)},
  draw(R){const S=R.S,L=R.L,H=S.h[meId],my=this.my(R);
    const T=JSON.stringify([S.last?.cs,S.turn,S.win,S.log.length,S.rd,!!S.over,L.nx===S.n]);
    if(this._t!==T){this._t=T;const W=innerWidth<600?46:58;
      this.tb.replaceChildren(...(S.win?[h('h2',{},`${nameOf(S.win)} 先出完了`),h('p',{},R.ps.map(p=>`${nameOf(p.id)} ${S.gain[p.id]>0?'+':''}${S.gain[p.id]}`).join('　')),S.over?'':h('button',{class:'go',disabled:L.nx===S.n,onClick(){L.nx=S.n;act({k:'nx',n:S.n});redraw()}},'下一局')]:
        [h('span',{class:'lg'},`第 ${S.rd+1} / ${S.tot} 局`),h('div',{class:'pl',style:`--w:${W}px`},(S.last?.cs||[]).map(c=>cardEl(c))),h('b',{},S.last?`${nameOf(S.last.by)}：${S.last.ty.t}`:S.turn===meId?S.low!==null?`輪到你先出，要包含${SN[suit(S.low)]} ${RK[rank(S.low)]}`:'輪到你，自由出牌':`等 ${nameOf(S.turn)} 出牌`),h('span',{class:'lg'},S.log.slice(-4).map(x=>nameOf(x.id)+' '+x.x).join('　'))]))}
    if(my&&this.was!==S.n){this.was=S.n;say('輪到你了。');navigator.vibrate?.(30)}else if(!my&&$('say').textContent==='輪到你了。')say('');
    if(!H){this.ha.replaceChildren(h('p',{class:'mute'},'這局人滿了，先觀戰。'))}else{L.pk=L.pk.filter(c=>H.includes(c));const a=L.by?[...H].sort((x,y)=>(b2v(x)&3)-(b2v(y)&3)||b2v(x)-b2v(y)):b2sort(H),k=a.join()+innerWidth;
      if(this._h!==k){this._h=k;const w=Math.min(64,Math.max(44,this.ha.clientWidth/8)),n=a.length,av=this.ha.clientWidth-4,m=n>1?Math.min(4,(av-w)/(n-1)-w):0;this.ha.style.setProperty('--w',w+'px');this.ha.style.setProperty('--m',m+'px');
        this.ha.replaceChildren(...a.map(c=>cardEl(c,{type:'button',onClick(){L.pk=L.pk.includes(c)?L.pk.filter(x=>x!==c):[...L.pk,c];redraw()}})))}
      for(const b of this.ha.children)b.setAttribute('aria-pressed',String(L.pk.includes(+b.dataset.c)))}
    this.go.disabled=!my||!L.pk.length;this.pa.disabled=!my||!S.last;this.hi.disabled=!my;this.so.textContent=L.by?'依大小排':'依花色排'}
});
}
