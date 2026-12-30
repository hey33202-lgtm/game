/* 你畫我猜（合作計分） */
{
const WD={動物:'大象 長頸鹿 企鵝 無尾熊 兔子 烏龜 章魚 蝴蝶 蜜蜂 貓頭鷹 鯊魚 刺蝟 孔雀 螃蟹 鱷魚 駱駝 松鼠 蝸牛 河馬 海豚 老虎 熊貓 公雞 青蛙 蜘蛛 袋鼠 斑馬 獅子 猴子 老鼠',食物:'珍珠奶茶 小籠包 臭豆腐 鳳梨 西瓜 漢堡 披薩 冰淇淋 壽司 火鍋 粽子 月餅 湯圓 薯條 荷包蛋 甜甜圈 香蕉 草莓 生日蛋糕 爆米花 熱狗 拉麵 玉米 葡萄 棒棒糖 刈包 飯糰 蚵仔煎 紅蘿蔔 辣椒',物品:'雨傘 眼鏡 剪刀 牙刷 鑰匙 時鐘 電風扇 冰箱 洗衣機 吹風機 書包 望遠鏡 放大鏡 蠟燭 檯燈 沙發 梳子 口罩 手錶 帳篷 吉他 鋼琴 相機 遙控器 馬桶 垃圾桶 拖鞋 雨衣 枕頭 行李箱',地點:'金字塔 摩天輪 燈塔 城堡 游泳池 便利商店 夜市 火車站 圖書館 動物園 沙漠 火山 瀑布 電影院 醫院 溫泉 籃球場 海邊 機場 台北101',交通:'腳踏車 機車 直升機 潛水艇 火箭 熱氣球 高鐵 消防車 救護車 計程車 帆船 公車 挖土機 降落傘 纜車 滑板',動作:'釣魚 跳繩 游泳 打噴嚏 睡覺 刷牙 溜冰 放風箏 盪鞦韆 舉重 拔河 爬山 衝浪 打棒球 自拍 洗澡 哭泣 打呵欠 跑步 唱歌',人物:'醫生 廚師 警察 太空人 海盜 忍者 魔術師 小丑 公主 聖誕老人 外星人 殭屍 消防員 機器人 吸血鬼 雪人 嬰兒 農夫 畫家 新娘',自然:'彩虹 閃電 雪花 月亮 太陽 颱風 仙人掌 向日葵 蘑菇 竹子 流星 地震 樹葉 雲 椰子樹 玫瑰'};
const ALL=Object.entries(WD).flatMap(([c,s])=>s.split(' ').map(w=>({c,w}))),CS=['#26282a','#b5493d','#d08a3a','#d9be4a','#5c9254','#4a7fae','#7a5a9e','#8a5a3a','#f0b8a8','#ffffff'],PICK=12000,DRAW=80000,SHOW=6000;
document.head.append(h('style',{},`#dw{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:12px;max-width:980px;margin:auto}#dw canvas{display:block;width:100%;background:#fff;border:1px solid var(--line);border-radius:8px;touch-action:none}#dw .hd{display:flex;gap:10px;align-items:center;justify-content:center;min-height:40px;font-size:20px;font-weight:700;letter-spacing:.06em}
#dw .cv{position:relative}#dw .ov{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:10px;text-align:center;background:color-mix(in srgb,var(--paper) 92%,transparent);border-radius:8px;padding:12px}
.pal{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin-top:6px}.pal button{min-height:38px;padding:0 10px}.pal .c{width:34px;min-height:34px;padding:0;border-radius:50%;border:2px solid var(--line)}.pal .c[aria-pressed=true]{outline:3px solid var(--acc);outline-offset:1px}
#chat{height:min(44dvh,380px);overflow-y:auto;background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:15px}#chat .ok{color:var(--acc);font-weight:700}#chat li{overflow-wrap:anywhere}
@media(max-width:700px){#dw{grid-template-columns:minmax(0,1fr);gap:8px}#chat{height:128px}}`));
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'').replace(/臺/g,'台');
GAMES.push({id:'draw',name:'你畫我猜',co:true,min:2,max:12,late:true,opts:['每人畫 1 次','每人畫 2 次','每人畫 3 次'],def:1,
  icon:'<path d="M6 26l2-7L21 6q2-2 4 0l1 1q2 2 0 4L13 24zM18 9l5 5M5 28h22"/>',
  desc:'輪流畫圖給大家猜，全隊一起累積分數。',tip:'輪到你畫時，先從三個題目選一個。',
  rules:'輪流當畫家，從三個題目選一個來畫，其他人打字猜。有人猜中全隊就得分，越快猜中分數越高（最高 20 分），然後換下一位。\n\n每題 80 秒，時間過一半會提示一個字。畫家不能寫字，也不能在聊天裡講答案。',
  init(R){const S={n:0,pt:0,g:{},dn:{},lg:[],w:shuf(ALL.map((_,i)=>i),rng(R.seed*3+9)),k:0,done:0,tn:{}};S.who=R.ps[0].id;this.turn(R,S,R.t0,S.who);return S},
  turn(R,S,t,id){S.n++;S.ph='pick';S.who=id;S.t=t;S.op=[0,1,2].map(()=>S.w[S.k++%S.w.length]);S.st=[];S.ans=-1;S.hit=null},
  next(R,S,t){S.done++;S.tn[S.who]=(S.tn[S.who]||0)+1;const c=R.ps.filter(p=>!R.gone[p.id]&&(S.tn[p.id]||0)<R.opt+1);if(!c.length||R.ps.filter(p=>!R.gone[p.id]).length<2){S.over={};return}const m=Math.min(...c.map(p=>S.tn[p.id]||0)),i0=R.ps.findIndex(p=>p.id===S.who);
    for(let k=1;k<=R.ps.length;k++){const p=R.ps[(i0+k)%R.ps.length];if(c.includes(p)&&(S.tn[p.id]||0)===m)return this.turn(R,S,t,p.id)}},
  begin(S,w,t){S.ans=w;S.ph='draw';S.t=t},
  on(R,e){const S=R.S;if(!R.ps.some(p=>p.id===e.by))return;const dr=e.by===S.who;
    if(e.k==='pick'&&dr&&S.ph==='pick'&&e.n===S.n&&S.op[e.w]!==undefined)return this.begin(S,S.op[e.w],e.t);
    if(e.k==='tick'&&e.n===S.n+S.ph&&e.t>=this.deadline(R).t-50){if(S.ph==='pick')return this.begin(S,S.op[0],e.t);if(S.ph==='draw'){S.ph='show';S.t=e.t;S.lg.push({x:`沒有人猜到，答案是「${ALL[S.ans].w}」`});return}return this.next(R,S,e.t)}
    if(S.ph==='draw'&&dr&&e.n===S.n){if(e.k==='s'&&Array.isArray(e.p)&&S.st.length<3000){const l=S.st[S.st.length-1];if(l&&l.id===e.s)l.p.push(...e.p.map(Number));else S.st.push({id:e.s,c:CS[e.q|0]||CS[0],w:Math.max(2,Math.min(60,+e.w||6)),p:e.p.map(Number)});return}if(e.k==='clr'){S.st=[];return}if(e.k==='und'){S.st.pop();return}}
    if(e.k==='say'){const x=String(e.x||'').slice(0,30);if(!x)return;if(S.ph==='draw'&&!dr&&norm(x)===norm(ALL[S.ans].w)){const g=Math.max(8,Math.min(20,Math.ceil(8+12*(1-(e.t-S.t)/DRAW))));S.pt+=g;S.g[e.by]=(S.g[e.by]||0)+1;S.dn[S.who]=(S.dn[S.who]||0)+1;S.hit=e.by;S.lg.push({id:e.by,ok:1,x:`猜中「${ALL[S.ans].w}」，全隊 +${g} 分`});S.ph='show';S.t=e.t}
      else if(!(dr&&S.ph==='draw'&&norm(x).includes(norm(ALL[S.ans].w))))S.lg.push({id:e.by,x});if(S.lg.length>200)S.lg.shift()}},
  deadline(R){const S=R.S,g=R.gone[S.who]&&S.ph!=='show';return{n:S.n+S.ph,t:S.t+(g?1500:S.ph==='pick'?PICK:S.ph==='draw'?DRAW:SHOW)}},
  clock(R){return R.S.over?'':Math.max(0,Math.ceil((this.deadline(R).t-now())/1000))+' 秒'},
  strip(R,id){return{note:(R.S.g[id]||0)+' 中',turn:R.S.who===id}},
  result(R){const S=R.S,s=id=>(S.g[id]||0)+(S.dn[id]||0);return{title:`全隊 ${S.pt} 分`,note:`${S.done} 題猜中 ${Object.values(S.g).reduce((a,b)=>a+b,0)} 題。`,rows:[...R.ps].sort((a,b)=>s(b.id)-s(a.id)).map(p=>({id:p.id,big:`猜中 ${S.g[p.id]||0}`,sub:`畫的被猜中 ${S.dn[p.id]||0} 次`}))}},
  mount(R,el){const G=this,L=R.L;L.c??=0;L.w??=6;G.c=h('canvas',{width:1000,height:700,role:'img','aria-label':'畫布'});G.hd=h('div',{class:'hd'});G.ov=h('div',{class:'ov',hidden:true});
    G.pal=h('div',{class:'pal'},CS.map((c,i)=>h('button',{class:'c',style:'background:'+c,'aria-label':i===9?'橡皮擦（白色）':'顏色 '+(i+1),onClick(){L.c=i;redraw()}})),[[6,'細'],[14,'中'],[36,'粗']].map(([w,t])=>h('button',{'data-w':w,onClick(){L.w=w;redraw()}},t)),h('button',{onClick:()=>G.mine(R)&&act({k:'und',n:R.S.n},1)},'復原'),h('button',{onClick:()=>G.mine(R)&&act({k:'clr',n:R.S.n},1)},'全清'));
    G.chat=h('ul',{id:'chat','aria-live':'polite','aria-label':'猜題紀錄'});G.in=h('input',{id:'guess',maxlength:30,autocomplete:'off',enterkeyhint:'send','aria-label':'輸入答案'});const send=()=>{const x=G.in.value.trim();if(x&&inGame()&&!R.S.over){act({k:'say',x});G.in.value=''}G.in.focus()};G.in.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)send()};
    el.append(h('div',{id:'dw'},h('div',{},G.hd,h('div',{class:'cv'},G.c,G.ov),G.pal),h('div',{},G.chat,h('div',{class:'row',style:'flex-wrap:nowrap;margin-top:6px'},G.in,h('button',{class:'go',onClick:send},'送出')))));G._o=G._l=G._s='';
    let s=null;const at=e=>{const b=G.c.getBoundingClientRect();return[Math.round((e.clientX-b.left)*1000/b.width),Math.round((e.clientY-b.top)*700/b.height)]},fl=()=>{if(s?.b.length){act({k:'s',n:s.n,s:s.id,q:s.c,w:s.w,p:s.b},1);s.b=[]}};
    G.c.onpointerdown=e=>{if(!G.mine(R)||s||e.button)return;e.preventDefault();G.c.setPointerCapture(e.pointerId);s={pid:e.pointerId,id:hex(3),n:R.S.n,c:L.c,w:L.w,b:at(e),t:setInterval(fl,70)};fl()};
    G.c.onpointermove=e=>{if(!s||e.pointerId!==s.pid)return;for(const q of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const p=at(q),l=s.l||[-99,-99];if(Math.hypot(p[0]-l[0],p[1]-l[1])<4)continue;s.l=p;s.b.push(...p)}};
    G.c.onpointerup=G.c.onpointercancel=e=>{if(!s||e.pointerId!==s.pid)return;clearInterval(s.t);fl();s=null}},
  mine(R){return canPlay()&&R.S.ph==='draw'&&R.S.who===meId},
  tick(R){if(R.S.ph==='draw')redraw()},
  draw(R){const S=R.S,L=R.L,me=S.who===meId,a=S.ans>=0?ALL[S.ans]:null,half=S.ph==='draw'&&now()-S.t>DRAW/2;
    this.hd.textContent=S.ph==='pick'?`${nameOf(S.who)} 正在選題目`:S.ph==='show'?a.w:me?`請畫：${a.w}`:`${a.c}：`+[...a.w].map((c,i)=>half&&a.w.length>1&&i===S.n%a.w.length?c:'＿').join(' ')+`（${[...a.w].length} 字）`;
    const sg=S.n+'/'+S.st.length+'/'+(S.st[S.st.length-1]?.p.length||0);if(this._s!==sg){this._s=sg;const x=this.c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1000,700);x.lineCap=x.lineJoin='round';for(const s of S.st){x.strokeStyle=x.fillStyle=s.c;x.lineWidth=s.w;const p=s.p;x.beginPath();x.moveTo(p[0],p[1]);if(p.length<4)x.lineTo(p[0]+.1,p[1]);for(let i=2;i<p.length-2;i+=2)x.quadraticCurveTo(p[i],p[i+1],(p[i]+p[i+2])/2,(p[i+1]+p[i+3])/2);if(p.length>=4)x.lineTo(p[p.length-2],p[p.length-1]);x.stroke()}}
    const o=S.n+S.ph+!!S.over+canPlay();if(this._o!==o){this._o=o;this.ov.hidden=S.ph!=='pick'||!!S.over;this.ov.replaceChildren(...(S.ph!=='pick'?[]:me?[h('b',{},'選一個題目來畫'),h('div',{class:'row',style:'justify-content:center'},S.op.map((w,i)=>h('button',{class:'go',onClick:()=>canPlay()&&act({k:'pick',n:S.n,w:i})},ALL[w].w)))]:[h('b',{},`${nameOf(S.who)} 正在選題目`)]));if(S.ph==='pick'&&me)navigator.vibrate?.(30)}
    this.pal.style.visibility=me&&S.ph==='draw'?'':'hidden';this.pal.style.display=me||innerWidth>700?'':'none';[...this.pal.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i<10?i===L.c:b.dataset.w?+b.dataset.w===L.w:false)));
    const lk=S.lg.length+'/'+S.n+(S.lg[S.lg.length-1]?.x||'');if(this._l!==lk){this._l=lk;this.chat.replaceChildren(...S.lg.slice(-60).map(m=>h('li',{class:m.ok?'ok':m.id?'':'mute'},m.id?nameOf(m.id)+(m.ok?' ':'：'):'',m.x)));this.chat.scrollTop=1e6}
    this.in.disabled=me&&S.ph==='draw';this.in.placeholder=me&&S.ph==='draw'?'你正在畫':'輸入答案或聊天';say(`全隊 ${S.pt} 分　第 ${S.done+1} 題`)}
});
}
