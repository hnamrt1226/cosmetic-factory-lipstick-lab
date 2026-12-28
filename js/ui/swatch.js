// Swatch studio beside the plate: what the client wants, what was just tested, and how far apart they are.
// A tested sample is a frozen copy of the formula. Mixing on never changes it, and only its formula is scored.
import{G,save,lastClient,texName,mark}from'./game.js';import{h,L,icon,btn,seg,sheet,toast,loop}from'./dom.js';
import{Paper,quickStroke,swatchPic,swipePaint,plainPaint,bodyPaint,flatLin}from'../render/swatch.js';import{FaceView,wearing}from'./face-view.js';import{limbSurface}from'../render/limb.js';
import{analyse,total}from'../core/formula.js';import{hexToLin,labToLin,linToLab,linToHex,deltaE,clamp}from'../core/color.js';import{live,similarity,colorHints,labOf,inspect}from'../core/scoring.js';import{STYLES}from'../core/orders.js';import{SKIN_TYPES}from'../data/clients.js';import{sfx,buzz}from'../audio/sfx.js';import{bars}from'./screens-main.js';
const norm=f=>{const t=total(f)||1,parts={};for(const k in f.parts)if(f.parts[k]/t>1e-5)parts[k]=f.parts[k]/t;return{form:f.form||'liquid',parts,...(f.override?{override:f.override}:{})};};
export const differs=(a,b)=>{const x=analyse(a),y=analyse(b);return deltaE(x.bulkLab,y.bulkLab)>.3||['gloss','coverage','visc','shimmer','metal'].some(k=>Math.abs(x.props[k]-y.props[k])>2.5);};
const memo=new WeakMap();
/** Colour, texture and overall for one formula, or null when the client keeps the wish secret. */
export function marks(o,tgt,f){if(memo.has(f)&&memo.get(f).o===(o||tgt))return memo.get(f).r;let r=null;const a=analyse(f);if(tgt){const p=similarity(a.bulkLab,labOf(tgt));r={color:p,all:p,hints:colorHints(a.bulkLab,labOf(tgt))};}
  else if(o&&!o.hidden){const q=live(o,f),v=x=>x==null?null:x*100;r={color:v(q.S.color),tex:v(q.S.texture),all:q.pct,mult:q.mult,hints:q.hints};}memo.set(f,{o:o||tgt,r});return r;}
const DEBUG=/[?&]debug\b/.test(location.search);
/** What may be shown of the wish: never more than the client gave away. */
function wish(o,tgt){if(tgt){const l=labToLin(labOf(tgt)).map(v=>clamp(v));return{p:[plainPaint(l)],lin:l,hex:tgt.hex,as:f=>({...bodyPaint(f,l),fx:null})};}if(!o)return null;if(o.hidden)return{ask:L('Khách giữ bí mật','The client keeps it secret')};
  const c=o.color,a=analyse(o.recipe),fx=o.effect?{fx:a.fx.fx,tones:a.fx.tones,gc:a.fx.gc}:{};if(!c)return o.tex||o.effect?{p:[o.tex?bodyPaint(o.recipe):plainPaint(hexToLin('#C79A90'),fx)],note:L('Chỉ xem chất, màu tùy bạn','Texture only, any colour')}:null;
  if(c.show==='words')return{ask:L('Khách chỉ tả bằng lời','Described in words only')};if(c.hexes)return{p:c.hexes.map(x=>plainPaint(hexToLin(x))),note:L(c.name)};const lin=c.lab?labToLin(c.lab).map(v=>clamp(v)):hexToLin(c.hex);
  // only a colour was asked for: it is laid down with the body of your own sample, so nothing but the colour can differ
  return{p:[o.tex?{...bodyPaint(o.recipe,lin),...fx}:plainPaint(lin,fx)],lin,hex:c.hex,as:o.tex?null:f=>({...bodyPaint(f,lin),fx:null,...fx})};}
const LET=['A','B','C'];
export function studio(o,tgt,io){const s=G.s,w=wish(o,tgt);let tab=o?.applied?'lips':'paper',split=false,div=.5,brush=null,style=o?.style||'full',skin=G.skinTone??1,act=s.samples.find(x=>x.k===G.actK)||s.samples.at(-1)||null,sv=null,rows=0,open=false,dead=false,stale=false,told=false;
  const log=G.paper||(G.paper=[]);
  const cvA=h('div.zc'),cvB=h('div.zc',{role:'img','aria-label':L('Giấy thử son của bạn','Your test paper')}),ask=h('p.zh',L('Lấy son từ bảng và quẹt thử tại đây','Pick up lipstick from the plate and swipe it here')),cap=h('span.zl');
  const zA=h('div.szone.za',h('span.zl',L('Khách muốn','Wanted')),cvA),zB=h('div.szone.zb',cap,cvB,ask),zC=h('div.szone.zs',{hidden:true}),zO=h('div.szone.zo',{hidden:true}),card=h('div.card',w?zA:null,zB,zC,zO),flat=h('div.flat'),marksEl=h('div.marks'),barsEl=h('div.stbars'),tip=h('p.st-tip',{role:'status'}),line=h('button.st-line',{type:'button',onclick:()=>{sfx.click();act?detail():quick();}}),hist=h('div.hist'),under=h('div.st-under');
  const dbg=h('pre.dbg',{hidden:true});
  let A=null,B=null,stroke=null,q=[];const dpr=Math.min(2,Math.max(1.5,devicePixelRatio||1)),size=e=>[Math.max(40,e.clientWidth),Math.max(24,e.clientHeight)],geo=(a,b)=>Math.min(b*.36,a*.12);
  // ---- drawing ----
  /** On a low card the stroke sits under its label. */
  const lie=(a,b)=>b<100?{R:Math.min(geo(a,b),b*.3),y:b*.62}:{R:geo(a,b)};
  let shownAs=null;
  function drawA(){if(!w||!cvA.clientWidth)return;const[a,b]=size(cvA);if(w.ask){cvA.replaceChildren(h('div.sec',h('b','?'),h('span',w.ask)));return;}A=new Paper(a,b,dpr);const n=w.p.length;const like=w.as&&act;shownAs=like?act.f:null;(like?[w.as(act.f)]:w.p).forEach((p,i)=>quickStroke(A,p,n>1?{y:b*(i+.5)/n,R:b/n*.4}:lie(a,b)));A.render();cvA.replaceChildren(A.cv,...(w.note?[h('small.zn',w.note)]:[]));}
  const paintSmp=x=>swipePaint(x.f,x.streaks);
  /** Each stroke on the card keeps the mixture as it was when it was swiped. */
  const seen=x=>({smp:x,p:paintSmp(x)});
  function replay(){if(!cvB.clientWidth)return;const[a,b]=size(cvB);B=new Paper(a,b,dpr);for(const l of log){const p=l.p||(l.p=paintSmp(l.smp));if(l.quick)quickStroke(B,p,lie(a,b));else{B.start(p,l.R,a*1.1,l.seed);for(const[x,y]of l.pts)B.to(x*a,y*b);B.dot();}}B.render();cvB.replaceChildren(B.cv);ask.hidden=!!log.length;}
  function drawC(){if(zC.hidden||!zC.clientWidth)return;const[a,b]=size(zC),like=f=>o?.tex?{g:analyse(f).props.gloss/100}:{},P=(l,k)=>{const z=new Paper(a,b,dpr);quickStroke(z,plainPaint([...l],k),{R:Math.min(b*.38,a*.17)});return z.render();},l=P(w.lin,o?like(o.recipe):{}),r=act&&P(analyse(act.f).bulk,like(act.f)),line=h('i.div',{style:{left:div*100+'%'}});
    if(r)l.style.clipPath=`inset(0 ${100-div*100}% 0 0)`;zC.replaceChildren(...(r?[r]:[]),l,...(r?[line,h('span.zl',L('Khách muốn','Wanted')),h('span.zl.rt',L('Của bạn','Yours'))]:[h('p.zh',L('Quẹt một mẫu để ghép đôi','Swipe a sample to compare'))]));
    zC.onpointerdown=e=>{if(!r)return;try{zC.setPointerCapture(e.pointerId);}catch{}const mv=e=>{const q=zC.getBoundingClientRect();div=clamp((e.clientX-q.left)/q.width,.06,.94);l.style.clipPath=`inset(0 ${100-div*100}% 0 0)`;line.style.left=div*100+'%';};mv(e);zC.onpointermove=mv;zC.onpointerup=zC.onpointercancel=()=>{zC.onpointermove=null;};};}
  function drawO(){if(zO.hidden)return;if(tab==='lips'){sv?.destroy();sv=null;const f=act?.f,box=zO.clientWidth,H=Math.max(90,zO.clientHeight),two=o?.applied&&w?.p,ww=two?box/2-4:box,pic=(p,t)=>{const c=wearing(lastClient(),p,Math.round(ww*1.5),Math.round(H*1.5),'lips',{style});c.className='pic';return h('figure',c,h('figcaption',t));};zO.replaceChildren(...(two?[pic({f:o.recipe},L('Khách muốn','Wanted'))]:[]),pic(f&&{f},f?L('Của bạn','Yours'):L('Môi khách','Client lips')));}
    else if(!sv){zO.replaceChildren();const host=h('div.facev');zO.append(host);const S=G.skinS?.t===skin?G.skinS.S:limbSurface('arm',SKIN_TYPES[skin][3],1);G.skinS={t:skin,S};sv=new FaceView(host,{surface:S,uw:520,uh:360,need:()=>toast(L('Chưa có son để thử','Nothing to test yet'))});sv.pad={t:0,b:0};sv.tool='finger';sv.k=1.5;sv.S.assist=false;sv.opt={...sv.opt,hard:.35,amount:2.4};sv.view('close',true);
      host.addEventListener('pointerdown',()=>{const x=take();if(x)sv.setProduct({f:x.f,streaks:x.streaks});},{capture:true});}}
  function skinRow(x){sv.setProduct({f:x.f,streaks:x.streaks});const S=sv.S,p=sv.paint;if(rows>2){S.clear();rows=0;}S.startStroke('finger');const y=112+rows++*62;let a=[120,y];for(let i=1;i<=14;i++){const b=[120+i*19,y+Math.sin(i*.4)*4];S.stroke(...a,...b,'finger',{size:1.7,press:.8,amount:2.2,hard:.6},{...p,app:{...p.app,creep:0}});a=b;}sv.redraw=true;}
  // ---- samples ----
  /** Freezes what the brush holds, or the heap in use when the brush is clean. */
  function take(){const c=brush||io.cur();if(!c){toast(L('Trên đĩa chưa có son','The plate is empty'));return null;}const f=norm(c.f),st=c.streaks||null;let x=[...s.samples].reverse().find(z=>!differs(z.f,f));
    // the same recipe may have been stirred since: the sample always takes over how even the plate is now
    if(x&&!x.pin){x.f=f;x.g=c.g||x.g;x.streaks=st;delete x.cv;}else if(x&&!x.streaks!==!st)x=null;
    if(!x){x={f,streaks:st,pin:false,g:c.g||0};if(s.samples.length>2){const i=s.samples.findIndex(z=>!z.pin);if(i<0){toast(L('Cả 3 mẫu đều đã ghim, bỏ ghim một mẫu để lưu mẫu mới','All 3 samples are pinned; unpin one to keep new ones'));x.k='';}else s.samples.splice(i,1);}if(x.k===undefined){x.k=LET.find(k=>!s.samples.some(z=>z.k===k));s.samples.push(x);}}
    act=x;G.actK=x.k;stale=false;save();return x;}
  function quick(x){x=x||take();if(!x)return;act=x;G.actK=x.k;if(tab==='skin'&&sv)skinRow(x);else{log.length=0;log.push({...seen(x),quick:true});if(tab==='paper'&&!split)replay();}sfx.rub('cream',.5);setTimeout(()=>sfx.quiet(),220);buzz(6);all();}
  function all(){if(split)drawC();if(tab==='lips')drawO();info();}
  function info(){const a=act&&analyse(act.f),m=act&&marks(o,tgt,act.f);if(w?.as&&!zA.hidden&&(act?.f||null)!==shownAs)drawA();debug();const row=(t,v,big)=>v==null?null:h('div.mrk',{cls:big?'big':''},h('span',t),h('b',mark(v)));
    cap.textContent=act?L('Của bạn','Yours')+(act.k?' ('+act.k+')':''):L('Của bạn','Yours');
    flat.replaceChildren(...(w?.hex?[h('i',{style:{background:w.hex},title:L('Khách muốn','Wanted')})]:[]),h('i',{cls:act?'':'none',style:act?{background:a.bulkHex}:{},title:L('Của bạn','Yours')}));
    el.classList.toggle('stale',stale);
    // one line for upright screens; the full picture opens on a tap
    {const bit=(t,v,c)=>v==null?null:h('span',{cls:c},t+' ',h('b',mark(v)));const l=m?[bit(L('Màu','Colour'),m.color,'c'),bit(L('Chất','Texture'),m.tex,'t'),bit(L('Tổng','Overall'),m.all,'a')].filter(Boolean):[];line.replaceChildren(...(l.length?l:[h('span',!act?(o||tgt?L('Quẹt thử để chấm điểm','Swipe to see the match'):L('Quẹt thử để xem màu','Swipe to see the colour')):o?.hidden?L('Khách chỉ chấm khi nhận son','Scored only at hand-over'):texName(act.f))]));}
    const several=m&&(m.color!=null&&m.tex!=null||m.mult<1);marksEl.replaceChildren(...(m?[row(L('Màu sắc','Colour'),m.color),row(L('Chất son','Texture'),m.tex),several?row(L('Tổng thể','Overall'),m.all,true):null].filter(Boolean):[h('span.meta',!act?(o||tgt?L('Quẹt thử để chấm điểm','Swipe to see the match'):L('Quẹt thử để xem màu','Swipe to see the colour')):o?.hidden?L('Khách chỉ chấm khi nhận son','Scored only at hand-over'):texName(act.f))]));
    barsEl.replaceChildren(...(!o||o.tex&&!o.hidden?[bars(a?.props,o?.tex||null,{cls:'mini',only:true})]:[]));
    const hs=(m?.hints||[]).slice(0,2).map(x=>L(x));tip.textContent=!act?'':stale?L('Son trên đĩa đã khác mẫu này, quẹt lại để so','The plate has changed since this sample'):!s.hints?texName(act.f):hs.length?hs.join('. '):m&&m.all>=95?L('Rất khớp với yêu cầu','A great match'):texName(act.f);tip.classList.toggle('stale',stale);el.classList.toggle('need',!!io.cur()&&(!act||stale));
    hist.replaceChildren(...LET.map(k=>{const x=s.samples.find(z=>z.k===k);if(!x)return h('span.hs.empty',k);const mm=marks(o,tgt,x.f),b=h('button.hs',{type:'button',cls:x===act?'on':'','aria-label':L('Mẫu ','Sample ')+k,onclick:()=>{sfx.click();if(x===act)menu(x);else{brush=null;stale=false;quick(x);changed();}}},x.cv||(x.cv=swatchPic(paintSmp(x),62,24)),h('span',k+(mm?' '+Math.floor(mm.all+1e-6)+'%':'')),x.pin?icon('heart',12):null);return b;}));}
  /** ?debug in the address: the numbers behind the marks. film = the swipe itself, as drawn, before light. */
  function debug(){if(!DEBUG)return;const q=act&&inspect(o,tgt,act.f);if(!q){dbg.hidden=true;return;}const n=(v,k=3)=>v.toFixed(k),lab=l=>l.map(v=>n(v,2)).join(' '),wp=w?.as?w.as(act.f):w?.p?.[0],F=p=>{const l=flatLin(p);return linToHex(l)+'  '+lab(linToLab(l));},sp=swipePaint(act.f),row=(t,x)=>t.padEnd(10)+x;dbg.hidden=false;
    dbg.textContent=[row('want',q.want.hex+'  '+lab(q.want.lab)),row('mine',q.mine.hex+'  '+lab(q.mine.lab)),row('dE2000',n(q.de,4)),row('dL dC dh',[q.L,q.C,q.h].map(v=>(v>0?'+':'')+n(v,2)).join('  ')),row('colour',n(q.color,4)),row('texture',q.texture==null?'-':n(q.texture,4)),row('total',n(q.total,4)),...(wp?[row('film w',F(wp)),row('film m',F(sp)),row('film dE',n(deltaE(linToLab(flatLin(wp)),linToLab(flatLin(sp))),4))]:[]),row('mix',act.streaks?'uneven, ends dE '+n(deltaE(...act.streaks.map(s=>analyse(s).bulkLab)),2):'even')].join('\n');}
  /** Everything about the sample on the card. */
  function detail(){const a=analyse(act.f),m=marks(o,tgt,act.f),r=(t,v)=>v==null?null:h('div.pt',h('span',t),h('span.tr',h('i.fillb',{style:{width:v+'%'}})),h('b',mark(v)));sheet(L('So với yêu cầu','Compared with the wish'),[h('div.cmp2',w?.hex?h('figure',h('i.chip',{style:{background:w.hex,width:'118px',height:'54px'}}),h('figcaption',L('Khách muốn','Wanted'))):null,h('figure',h('i.chip',{style:{background:a.bulkHex,width:'118px',height:'54px'}}),h('figcaption',L('Của bạn','Yours')))),
    m?h('div.parts',r(L('Màu sắc','Colour'),m.color),r(L('Chất son','Texture'),m.tex),r(L('Tổng thể','Overall'),m.all)):null,stale?h('p.meta',L('Son trên đĩa đã khác mẫu này, quẹt lại để so','The plate has changed since this sample')):null,s.hints&&m?.hints?.length?h('ul.hints',m.hints.slice(0,3).map(x=>h('li',L(x)))):null,!o||!o.hidden?[h('h3',texName(act.f)),bars(a.props,o?.tex||null,{all:true})]:null]);}
  // canvases must never reach the save file
  const menu=x=>io.menu(x,{pin:()=>{x.pin=!x.pin;save();info();},del:()=>{const i=s.samples.indexOf(x);if(i>=0)s.samples.splice(i,1);if(act===x)act=null;for(let j=log.length-1;j>=0;j--)if(log[j].smp===x)log.splice(j,1);save();replay();all();},back:()=>io.restore(x)});
  function wipe(){sfx.wipe();if(tab==='skin'&&sv){sv.clear();rows=0;}else{log.length=0;replay();}}
  // ---- free strokes ----
  const at=(x,y)=>{const r=cvB.getBoundingClientRect();return[(x-r.left)*B.w/r.width,(y-r.top)*B.h/r.height];},inside=(x,y)=>{const r=cvB.getBoundingClientRect();return!zB.hidden&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;};
  function begin(x,y){if(!B)replay();const smp=take();if(!smp||!B)return false;if(log.length>30)log.splice(0,1);const p=at(x,y),R=clamp(B.h*.17,8,19);stroke={...seen(smp),R,seed:Math.random()*50,pts:[]};B.start(stroke.p,R,B.w*1.1,stroke.seed);q=[p];ask.hidden=true;info();buzz(5);return true;}
  const add=(x,y)=>q.push(at(x,y));
  function flush(){if(!stroke||!q.length)return;let l=stroke.pts.at(-1);for(const p of q){const z=[p[0]/B.w,p[1]/B.h];if(l&&Math.hypot((z[0]-l[0])*B.w,(z[1]-l[1])*B.h)<1.2)continue;l=z;stroke.pts.push(z);B.to(...p);}q=[];}
  function end(){if(!stroke)return;flush();B.dot();B.render();log.push(stroke);stroke=null;sfx.quiet();}
  cvB.style.touchAction='none';cvB.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();try{cvB.setPointerCapture(e.pointerId);}catch{}begin(e.clientX,e.clientY);});cvB.addEventListener('pointermove',e=>{if(!stroke)return;for(const z of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])add(z.clientX,z.clientY);sfx.rub('lip',.5);});for(const k of['pointerup','pointercancel'])cvB.addEventListener(k,end);
  const stop=loop(()=>{if(stroke&&q.length){flush();B.render();}});
  // ---- frame ----
  const bSplit=h('button.sb',{type:'button',onclick:()=>{sfx.click();split=!split;lay();}},icon('split',19),h('span',L('Ghép đôi','Side by side'))),bWipe=h('button.sb',{type:'button',onclick:wipe},icon('wipe',19),h('span',L('Lau giấy','Wipe'))),bQ=h('button.sb.go',{type:'button',onclick:()=>{brush=null;changed();quick();}},icon('brush',19),h('span',L('Quẹt nhanh','Quick swipe'))),bOpen=h('button.sb.exp',{type:'button','aria-label':L('Mở rộng bàn thử','Open the swatch studio'),onclick:()=>{sfx.click();open=!open;el.classList.toggle('open',open);bOpen.classList.toggle('on',open);bOpen.lastChild.textContent=open?L('Về bàn trộn','Back to the plate'):L('Phóng to','Expand');bOpen.setAttribute('aria-label',open?L('Về bàn trộn','Back to the plate'):L('Mở rộng bàn thử','Open the swatch studio'));if(!open&&tab!=='paper'){tab='paper';tabs.set('paper');}lay();}},icon('zoom',19),h('span',L('Phóng to','Expand')));
  const tabs=seg([['paper',L('Giấy','Paper')],['skin',L('Da','Skin')],['lips',L('Môi','Lips')]],tab,k=>{tab=k;split=false;lay();},'st-tabs');
  const el=h('section.swst',{'aria-label':L('Bàn thử son','Swatch studio')},tabs,card,under,h('div.st-act',bQ,bWipe,w?.lin?bSplit:null,bOpen),h('div.st-sc',flat,marksEl),line,barsEl,tip,hist,DEBUG?dbg:null);
  function lay(){const pap=tab==='paper';zA.hidden=!pap||split;zB.hidden=!pap||split;zC.hidden=!pap||!split;zO.hidden=pap;bSplit.classList.toggle('on',split);bSplit.hidden=!pap;bWipe.hidden=tab==='lips';if(tab!=='skin'){sv?.destroy();sv=null;}
    under.replaceChildren(...(tab==='skin'?[h('div.tones',SKIN_TYPES.map((t,i)=>h('button.tone',{type:'button','aria-label':L(t[1],t[2]),title:L(t[1],t[2]),cls:i===skin?'on':'',style:{background:t[3]},onclick:()=>{sfx.click();skin=G.skinTone=i;sv?.destroy();sv=null;rows=0;lay();for(const x of s.samples)skinRow(x);}})))]:tab==='lips'?[seg([['full',L('Full môi','Full')],['gradient',L('Lòng môi','Inner')],['ombre','Ombre']],['full','gradient','ombre'].includes(style)?style:null,k=>{style=k;drawO();}),btn(L('Tự tay tô','Paint it on'),()=>act||io.cur()?io.trial(act?.f||io.cur().f):toast(L('Trên đĩa chưa có son','The plate is empty')),{cls:'sm'})]:[]));
    requestAnimationFrame(()=>{if(dead)return;drawA();if(pap&&!split&&(!B||B.w!==size(cvB)[0]||B.h!==size(cvB)[1]))replay();drawC();drawO();});info();}
  let rt;const ro=new ResizeObserver(()=>{clearTimeout(rt);rt=setTimeout(()=>{if(!dead){if(stroke)end();lay();}},90);});ro.observe(card);
  const changed=()=>io.brush?.(brush);
  zA.addEventListener('click',()=>{if(!open&&getComputedStyle(bOpen).display!=='none')bOpen.click();});
  if(!log.length&&act)log.push({smp:act,quick:true});lay();
  return{el,quick:()=>quick(),close(){if(open)bOpen.click();},get brush(){return brush;},get sample(){return act;},
    /** The brush has touched the plate at one spot. */
    load(f){const t=norm(f);brush={f:t,streaks:null,g:0};changed();},
    /** Carrying the brush from the plate to the paper in one movement. */
    drag(e){const i=inside(e.clientX,e.clientY);if(i&&!stroke)begin(e.clientX,e.clientY);else if(stroke){if(i)add(e.clientX,e.clientY);else end();}},drop(){if(stroke)end();},
    plate(){const c=io.cur();if(brush){brush=null;changed();}{const was=stale;stale=!!(c&&act&&differs(c.f,act.f));if(stale&&!was&&!told&&s.hints){told=true;if(matchMedia('(max-aspect-ratio:21/20)').matches)toast(L('Màu trên đĩa đã đổi, quẹt lại để so','The plate has changed, swipe again to compare'));}}info();},
    destroy(){dead=true;stop();ro.disconnect();clearTimeout(rt);sv?.destroy();}};}
