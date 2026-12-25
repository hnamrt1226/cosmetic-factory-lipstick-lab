// Procedural orders. A valid hidden recipe comes first, so every exact target is reachable.
// Only what the customer actually asks for is stored as a requirement, and only that is scored.
import{CLIENTS}from'../data/clients.js';
import{CORE,PURE,PIGMENTS,EFFECTS,ING,gramOf,doseOf,gramsIn}from'../data/ingredients.js';
import{texture}from'./textures.js';
import{FORM}from'../data/products.js';
import{NAMES,THINGS,THEMES,FEEL,OCC,VOICES}from'../data/words.js';
import{analyse,validate,add,newFormula,total,pour,pigFrac,fracs}from'./formula.js';
import{rng,hexToLab,deltaE,clamp,linToHex}from'./color.js';
for(const l of[NAMES,THINGS])for(const n of l)n.lab=hexToLab(n.hex);
for(const t of THEMES)t.labs=t.hex.map(hexToLab);
export const STYLES={full:['Tô kín môi','Full lips'],gradient:['Lòng môi đậm','Gradient lips'],ombre:['Ombre Hàn Quốc','Korean ombré'],blurred:['Viền mờ','Blurred lips'],overlined:['Tô lấn viền','Overlined lips'],glossy:['Bóng giữa môi','Glossy center']};
export const TYPES={hex:['Mã màu chính xác','Exact colour'],visual:['Mẫu màu','Colour sample'],words:['Tả bằng lời','Described'],texture:['Chỉ cần chất son','Texture only'],both:['Màu và chất son','Colour and texture'],photo:['Giống trong ảnh','Like the picture'],color:['Chỉ cần màu','Colour only'],full:['Yêu cầu đầy đủ','Full spec'],inspired:['Lấy cảm hứng','Inspired by'],custom:['Trộn son mang đến','Mix my lipsticks'],recreate:['Tái tạo son cũ','Recreate'],applied:['Đúng màu trên môi','Colour on lips'],creative:['Tự do sáng tạo','Creative freedom'],cond:['Có điều kiện','With conditions']};
/** How often each kind of request comes in, in percent. Most clients want one or two things. */
export const CLASS={color:30,texture:15,both:35,cond:15,hard:5};
const SHOW=[['hex',3],['visual',3],['words',2.5],['inspired',2.5],['photo',2]],HARD=[['full',3],['recreate',2],['applied',2],['custom',2]];
const CLASS_OF={hex:'color',visual:'color',words:'color',inspired:'color',photo:'color',creative:'color',color:'color',texture:'texture',both:'both',cond:'cond',full:'hard',recreate:'hard',applied:'hard',custom:'hard'};
/** Colour families: how often they come up, and which tray colours lead there. The family of an order is always read from the finished colour, never assumed. */
export const FAM={
nude:[10,{white:5,brown:4,red:2,yellow:2}],pink:[9,{red:4,white:5,magenta:4,yellow:1}],coral:[7,{red:5,yellow:3,white:4}],orange:[8,{red:4,yellow:6,white:1,brown:1}],red:[9,{red:8,magenta:2,brown:1,yellow:1,black:1}],
berry:[7,{magenta:6,red:3,black:2,blue:1,brown:2}],brown:[10,{brown:7,red:2,yellow:2,white:2,black:1,green:1}],yellow:[5,{yellow:7,white:3,red:1,brown:1}],green:[6,{green:5,yellow:4,cyan:3,white:3,black:1,brown:1}],
teal:[5,{cyan:6,green:3,blue:2,white:3,black:1}],blue:[7,{blue:7,cyan:4,white:4,black:1,magenta:1}],purple:[8,{magenta:5,blue:5,white:4,black:1}],smoke:[7,{white:4,black:3,brown:2,red:2,blue:2,green:2,magenta:2}],
pastel:[7,{white:9,red:1,magenta:1,yellow:1,blue:1,cyan:1,green:1}],grey:[5,{white:5,black:5,blue:.4,brown:.4}],black:[4,{black:8,blue:2,brown:1,magenta:1,green:1}],white:[2,{white:9,yellow:.3,magenta:.3,cyan:.3}]};
/** Which family a finished colour belongs to. */
export function familyOf([L,a,b]){const C=Math.hypot(a,b),h=(Math.atan2(b,a)*180/Math.PI+360)%360;
  if(L<17||C<9&&L<27)return'black';if(C<7)return L>87?'white':'grey';if(L>80&&C<30&&!(h>45&&h<100&&C>12))return'pastel';
  if(h>=33&&h<100&&C<36&&L>=58)return C<11?'smoke':'nude';if(C<21&&L>=27)return h>=25&&h<85&&L<58&&C>12?'brown':'smoke';
  if(h>=335||h<16)return L>=56?'pink':'berry';if(h<45)return L<47&&C<46?(h<24?'berry':'brown'):L<=59?'red':h<30?'pink':'coral';
  if(h<78)return L<56&&C<56?'brown':'orange';if(h<108)return L<58?'brown':'yellow';if(h<168)return'green';if(h<240)return'teal';if(h<297)return'blue';return'purple';}
const wpick=(r,ent)=>{let s=0;for(const e of ent)s+=e[1];let x=r()*s;for(const e of ent)if((x-=e[1])<=0)return e[0];return ent.at(-1)[0];};
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const R2=v=>Math.round(v*100)/100;
export function randomTexture(r,form,k){k=k||wpick(r,[[1,38],[2,47],[3,15]]);
  const av=CORE.map(b=>[b,FORM[form].bases[b]==='ok'?3:1]),parts={};let left=10;
  for(let i=0;i<k;i++){let id;do id=wpick(r,av);while(parts[id]);const v=i===k-1?left:Math.max(.5,Math.round(left*(.3+r()*.45)*2)/2);if(v<=0)break;parts[id]=v;left=R2(left-v);}
  return parts;}
export const nameOf=(lab,list=NAMES)=>list.map(n=>[deltaE(lab,n.lab),n]).sort((a,b)=>a[0]-b[0])[0];
export function describe(lab){const[d,n]=nameOf(lab),q=[],e=[];
  if(d>2.5){const dl=lab[0]-n.lab[0],dc=Math.hypot(lab[1],lab[2])-Math.hypot(n.lab[1],n.lab[2]),wa=(lab[2]-n.lab[2])-(lab[1]-n.lab[1])*.35;
    if(Math.abs(dl)>4){q.push(dl>0?'sáng hơn một chút':'đậm hơn một chút');e.push(dl>0?'slightly lighter':'slightly deeper');}
    if(Math.abs(dc)>7){q.push(dc>0?'tươi hơn':'trầm hơn');e.push(dc>0?'fresher':'more muted');}
    else if(Math.abs(wa)>5){q.push(wa>0?'hơi ngả ấm':'hơi ngả lạnh');e.push(wa>0?'leaning warm':'leaning cool');}}
  return{vi:'màu '+n.vi+(q.length?', '+q.join(', '):''),en:n.en+(e.length?', '+e.join(', '):''),name:n};}
/** Conditions: test runs on the finished formula. margin keeps the hidden recipe safely inside. */
export const CONDS={
noglit:{vi:'không có nhũ',en:'no glitter',ok:(f,a)=>a.props.shimmer<8&&a.props.metal<12},noorange:{vi:'không ánh cam',en:'no orange tone',ok:(f,a)=>{const h=Math.atan2(a.bulkLab[2],a.bulkLab[1])*180/Math.PI;return!(h>38&&h<85);}},
notmatte:{vi:'đừng quá lì',en:'not too matte',ok:(f,a)=>a.props.gloss>=26},notgloss:{vi:'đừng quá bóng',en:'not too shiny',ok:(f,a)=>a.props.gloss<=72},
nowhite:{vi:'không dùng màu trắng',en:'no white pigment',ok:f=>!(f.parts.white>1e-6||f.parts.c_white>1e-6)},noblack:{vi:'không dùng màu đen',en:'no black pigment',ok:f=>!(f.parts.black>1e-6||f.parts.c_black>1e-6)},
cover:{vi:'phải che được môi thâm',en:'must cover dark lips',ok:(f,a)=>a.props.coverage>=62},sheer:{vi:'vẫn thấy môi thật bên dưới',en:'my own lips must show through',ok:(f,a)=>a.props.coverage<=58},
nothick:{vi:'đừng đặc quá',en:'not too thick',ok:(f,a)=>a.props.visc<=64},few:{vi:'tối đa 3 màu gốc',en:'at most 3 pigments',ok:f=>[...PIGMENTS,...PURE].filter(p=>f.parts[p.id]>1e-6).length<=3},last:{vi:'phải lưu màu',en:'must stain',ok:(f,a)=>a.props.stain>=42},nooil:{vi:'không dùng nền dầu',en:'no oil base',ok:f=>!(f.parts.oil>1e-6)}};
export const TEXKEYS=['gloss','coverage','visc'];
const feel=(r,k,v)=>{const b=FEEL[k].find(x=>v<x[0]),i=Math.floor(r()*b[1].length);return[b[1][i],b[2][Math.min(i,b[2].length-1)]];};
/** A visitor picked at random, skipping the people who came by lately. */
export function makeClient(r,avoid=[]){return JSON.parse(JSON.stringify(pick(r,CLIENTS.filter(c=>!avoid.includes(c.id)))));}
/** Plays back a list of bench moves: ['add', id] puts one tap down (2 g of base or 0.5 g of colour), ['half'] keeps one half, ['mix', steps] pours in a second heap. Returns parts. */
export function replay(steps){const p={};for(const[k,x]of steps){if(k==='add')p[x]=(p[x]||0)+gramOf(x)*doseOf(x);else if(k==='half')for(const i in p)p[i]/=2;else{const q=replay(x);for(const i in q)p[i]=(p[i]||0)+q[i];}}return p;}
export const taps=steps=>steps.reduce((n,[k,x])=>n+(k==='mix'?taps(x):1),0);
/** One imaginary session at the bench. The customer's colour is whatever comes out, so it can always be made again. */
function session(r,form,fam,o={}){const lead=Object.entries(FAM[fam][1]).map(([k,w])=>['c_'+k,w]),tone=(n,l=lead)=>{const s=[];for(let i=0;i<n;i++){const id=wpick(r,l);for(let g=1+Math.floor(r()*r()*6);g>0;g--)s.push(['add',id]);}return s;},
    base=n=>{const t=randomTexture(r,form,Math.min(n,wpick(r,[[1,38],[2,47],[3,15]]))),l=Object.entries(t),s=l.map(([k])=>['add',k]);while(s.length<n)s.push(['add',wpick(r,l)]);return s;};
  const s=[...base(1+Math.floor(r()*r()*3)),...tone(1+Math.floor(r()*3.4))];
  if(r()<.4){s.push(['half']);if(r()<.25)s.push(['half']);s.push(...tone(1));if(r()<.35)s.push(...base(1));if(r()<.2)s.push(['half'],...tone(1));}
  if(r()<.1){const m=[...base(1),...tone(1)];if(r()<.5)m.push(['half']);s.push(['mix',m]);}
  if(o.glit){const id=pick(r,EFFECTS).id;for(let i=1+Math.floor(r()*3);i>0;i--)s.push(['add',id]);}
  return s;}
function recipe(r,form,fam,o={}){for(let n=0;n<260;n++){const steps=session(r,form,fam,o);if(taps(steps)>14)continue;const f=newFormula(form,replay(steps)),g=gramsIn(f.parts);if(g<1||g>10)continue;
    const a=analyse(f);if(familyOf(a.bulkLab)!==fam||a.props.coverage<8||!validate(f).ok)continue;return{f,steps};}return null;}
function voice(r,v,occ,cl,tx,xs,L,e){const g=k=>pick(r,v[k+(e?'e':'')]),out=[];const cap=s=>s[0].toUpperCase()+s.slice(1);
  if(cl)out.push(g('c').replace('{C}',cap(cl)).replace('{c}',cl));if(tx)out.push(g('t').replace('{t}',tx));return out;}
export function makeOrder(seed,hist=[],opts={}){
  const r=rng(seed),recent=hist.slice(-30),cls=opts.type?CLASS_OF[opts.type]:wpick(r,Object.entries(CLASS));let best=null;
  for(let tries=0;tries<80;tries++){
    const cnt=(k,v,n)=>recent.slice(-n).filter(h=>h[k]===v).length,shy=l=>wpick(r,l.map(([k,w])=>[k,w*Math.pow(.4,cnt('type',k,5)+cnt('show',k,3))]));
    const type=opts.type||(cls==='color'?shy([...SHOW,['creative',1]]):cls==='hard'?shy(HARD):cls);
    const fam=wpick(r,Object.entries(FAM).map(([k,v])=>[k,v[0]*Math.pow(.45,cnt('fam',k,9))]));
    const form=wpick(r,[['solid',34],['liquid',44],['pot',22]].map(([k,w])=>[k,w*Math.pow(.6,cnt('form',k,3))]));
    // one extra wish for "special" clients: a rule, a sparkle, a product form or a way of wearing it
    const extra=type==='cond'?wpick(r,[['rule',5],['effect',2.5],['form',2],['style',2]]):type==='full'&&r()<.4?'effect':null,glit=extra==='effect';
    const made=recipe(r,form,fam,{glit});if(!made)continue;let{f,steps}=made,given=null;
    if(type==='custom'){const n=2+Math.floor(r()*3),all=[];for(let i=0;i<n;i++){const q=recipe(r,form,i?wpick(r,Object.entries(FAM).map(([k,v])=>[k,v[0]])):fam);if(q)all.push(q.f);}
      if(all.length<2)continue;const use=2+(all.length>2&&r()<.3?1:0);f=newFormula(form);for(let i=0;i<use;i++)pour(f,all[i],(1+Math.floor(r()*4))*total(all[i])/gramsIn(all[i].parts));if(!validate(f).ok)continue;steps=null;
      given=all.map((q,i)=>({id:'given'+i,given:true,name:'#'+(i+1),f:q})).sort(()=>r()-.5);given.forEach((g,i)=>g.name='#'+(i+1));}
    const a=analyse(f),lab=a.bulkLab,p=a.props,texk=a.share.slice(0,2).map(x=>x[0]).sort().join('+');
    if(recent.slice(-6).some(h=>deltaE(h.lab,lab)<9)||recent.some(h=>h.texk===texk&&deltaE(h.lab,lab)<14)||cnt('texk',texk,5)>0&&tries<50)continue;
    const o={id:'O'+seed.toString(36),seed,type,cls,fam:familyOf(lab),form:null,recipe:f,...(steps?{steps}:{}),conds:[],style:'full'};
    const hasC=cls!=='texture',hasT=cls==='texture'||cls==='both'||['full','recreate'].includes(type)||type==='cond'&&r()<.3;
    // ---- colour: always shown in one clear way ----
    let cv,ce;const d=describe(lab),show=cls==='color'&&type!=='color'?type:type==='both'||type==='cond'?shy(SHOW):type==='full'?'hex':'visual';
    if(hasC&&show==='inspired'){const[dd,t]=nameOf(lab,THINGS);if(dd>8.5)continue;o.color={hex:t.hex,lab:t.lab,free:10,show:'thing',name:[t.vi,t.en]};cv='màu giống '+t.vi;ce='the colour of '+t.en;}
    else if(show==='creative'){const T=THEMES.filter(t=>t.labs.some(l=>deltaE(l,lab)<13)&&!recent.slice(-10).some(h=>h.theme===t.en));if(!T.length)continue;const t=pick(r,T);
      o.theme=t.en;o.color={labs:t.labs,hexes:t.hex,free:14,show:'theme',name:[t.vi,t.en]};cv='gì đó hợp với chủ đề "'+t.vi+'"';ce='something that fits "'+t.en+'"';}
    else if(hasC){if(show==='words'&&nameOf(lab)[0]>14)continue;
      o.color={hex:a.bulkHex,lab,free:show==='words'?6.5:0,show:show==='words'?'words':show==='hex'?'hex':show==='photo'?'photo':'swatch',name:[d.name.vi,d.name.en]};
      if(show==='hex'){cv='màu '+a.bulkHex;ce='colour '+a.bulkHex;}
      else if(show==='words'){cv=d.vi;ce=d.en;}
      else if(show==='photo'){o.model=pick(r,CLIENTS).id;cv='màu son giống trong ảnh này';ce='the lip colour in this picture';}
      else if(type==='recreate'){cv='y hệt cây son cũ này';ce='the same as this old one';}
      else if(type==='applied'){o.applied=true;cv='màu tô lên môi giống đúng mẫu này, còn trong lọ thế nào cũng được';ce='a shade that matches this sample once it is on my lips';}
      else if(type==='custom'){cv=`một màu mới trộn từ ${given.length} cây mình mang theo, giống mẫu này`;ce=`a new shade mixed from my ${given.length} lipsticks, like this sample`;}
      else{cv=d.vi+' như mẫu này';ce=d.en+', like this sample';}}
    // ---- texture: a feeling or a name; exact shares only for the rare hard order ----
    let tv,te;
    if(hasT){const tx=texture(f),mode=type==='full'?'ratio':type==='recreate'?'same':wpick(r,[['name',3],['feel',5]]);let keys,free=13;
      if(mode==='ratio'){const sh=a.share,ps=sh.map(x=>Math.round(x[1]*100));ps[0]+=100-ps.reduce((x,y)=>x+y,0);tv=sh.length>1?sh.map((x,i)=>ps[i]+'% '+ING[x[0]].vi).join(', '):'thuần '+ING[sh[0][0]].vi;te=sh.length>1?sh.map((x,i)=>ps[i]+'% '+ING[x[0]].en).join(', '):'pure '+ING[sh[0][0]].en;keys=[...TEXKEYS];free=8;o.ratio=1;}
      else if(mode==='same'){keys=[...TEXKEYS];free=9;tv='giống cây cũ';te='like the old one';}
      else if(mode==='name'){const n=tx.near;tv='kiểu '+n.vi.toLowerCase();te=n.en.toLowerCase()+' style';keys=['gloss','visc'];o.texname=n.id;}
      else{keys=['gloss'];if(r()<.55)keys.push(cls==='texture'||r()<.5?'visc':'coverage');const w=keys.map(k=>feel(r,k,p[k]));tv=w.map(x=>x[0]).join(', ');te=w.map(x=>x[1]).join(', ');}
      o.tex={keys,free,props:Object.fromEntries(keys.map(k=>[k,Math.round(p[k]*10)/10])),...(mode==='ratio'?{ratio:a.share}:{})};}
    if(glit){if(p.shimmer<16&&p.metal<18)continue;const gs=EFFECTS.filter(g=>f.parts[g.id]);o.effect={shimmer:Math.round(p.shimmer),metal:Math.round(p.metal),rgb:a.glitter,free:16,name:[gs.map(g=>g.vi.toLowerCase()).join(', '),gs.map(g=>g.en.toLowerCase()).join(', ')]};}
    if(extra==='rule'){const ok=Object.keys(CONDS).filter(k=>!['nooil','last'].includes(k)&&CONDS[k].ok(f,a));if(!ok.length)continue;ok.sort(()=>r()-.5);let c=ok.slice(0,r()<.3?2:1);if(c.includes('cover')&&c.includes('sheer'))c=c.slice(0,1);o.conds=c;}
    if(extra==='form'||type==='full')o.form=form;if(extra==='style')o.style=pick(r,['gradient','blurred','ombre','glossy']);
    if(given)o.given=given;
    // ---- words ----
    const vs=VOICES.filter(v=>!recent.slice(-3).some(h=>h.voice===v.id)),v=pick(r,vs),pi=(k,list)=>{const used=recent.slice(-14).map(h=>h[k]),q=list.map((_,i)=>i).filter(i=>!used.includes(i));return pick(r,q.length?q:list.map((_,i)=>i));};
    const oi=pi('occ',OCC),op=Math.floor(r()*v.vi.length),en=Math.floor(r()*v.end.length),useOcc=r()<.3,bye=r()<.4;
    const say=(e)=>{const cl=e?ce:cv,tx=e?te:tv,b=voice(r,v,null,cl,tx,null,null,e).map(z=>cl?z:z.replace(/^(Và|Mà|And) (.)/,(m,w,c)=>c.toUpperCase())),s=[];
      s.push(useOcc?OCC[oi][e?1:0]:(e?v.en:v.vi)[op]);
      if(cls==='texture')b.push(e?'Any colour you like.':'Màu gì cũng được.');if(cls==='color'&&r()<.6)b.push(e?'Any texture is fine.':'Chất gì cũng được.');
      if(o.effect)b.push(e?`With ${o.effect.name[1]}.`:`Thêm ${o.effect.name[0]} nữa nha.`);
      if(o.form)b.push(e?`As a ${FORM[o.form].en.toLowerCase()}.`:`Làm dạng ${FORM[o.form].vi.toLowerCase()} nhé.`);
      if(o.conds.length)b.push((e?'One thing: ':'Nhớ là ')+o.conds.map(c=>CONDS[c][e?'en':'vi']).join(', ')+'.');
      if(o.style!=='full')b.push(e?`Apply it as ${STYLES[o.style][1].toLowerCase()}.`:`Tô kiểu ${STYLES[o.style][0].toLowerCase()} giúp mình.`);
      s.push(...b);const z=(e?v.ene:v.end)[en];if(z&&bye)s.push(z);return s.join(' ');};
    o.voice=v.id;o.say={vi:say(0),en:say(1)};o.client=makeClient(r,[...recent.slice(-10).map(h=>h.base),o.model]);
    o.level={color:1,texture:1,both:2,cond:3,hard:4}[cls]+(show==='hex'&&cls!=='hard'||type==='applied'||type==='full'?1:0);
    o.hist={lab,fam:o.fam,form,texk,type,show,voice:v.id,occ:useOcc?oi:-1,theme:o.theme,base:o.client.base,name:o.client.name};
    best=o;break;}
  return best||makeOrder((seed*48271+11)%2147483647,hist.slice(-6),opts);}
export const freshSeed=()=>{const a=new Uint32Array(1);globalThis.crypto.getRandomValues(a);return a[0]%2147483646+1;};
