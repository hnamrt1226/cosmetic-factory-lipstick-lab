// Procedural orders. A valid hidden recipe comes first, so every exact target is reachable.
// Only what the customer actually asks for is stored as a requirement, and only that is scored.
import{CLIENTS,CLIENT}from'../data/clients.js';
import{BASES,PIGMENTS,GLITTERS,ING}from'../data/ingredients.js';
import{FORM}from'../data/products.js';
import{NAMES,THINGS,THEMES,FEEL,OCC,VOICES,PEOPLE}from'../data/words.js';
import{analyse,validate,add,newFormula,total,pour,pigFrac,fracs}from'./formula.js';
import{rng,hexToLab,deltaE,clamp,linToHex,hexToRgb,rgbToHex}from'./color.js';
for(const l of[NAMES,THINGS])for(const n of l)n.lab=hexToLab(n.hex);
for(const t of THEMES)t.labs=t.hex.map(hexToLab);
export const STYLES={full:['Tô kín môi','Full lips'],gradient:['Lòng môi đậm','Gradient lips'],ombre:['Ombre Hàn Quốc','Korean ombré'],blurred:['Viền mờ','Blurred lips'],overlined:['Tô lấn viền','Overlined lips'],glossy:['Bóng giữa môi','Glossy center']};
export const TYPES={hex:['Mã màu chính xác','Exact colour'],visual:['Mẫu màu','Colour sample'],words:['Tả bằng lời','Described'],texture:['Chỉ cần chất son','Texture only'],color:['Chỉ cần màu','Colour only'],full:['Yêu cầu đầy đủ','Full spec'],inspired:['Lấy cảm hứng','Inspired by'],custom:['Trộn son mang đến','Mix my lipsticks'],recreate:['Tái tạo son cũ','Recreate'],applied:['Đúng màu trên môi','Colour on lips'],creative:['Tự do sáng tạo','Creative freedom'],cond:['Có điều kiện','With conditions']};
const WEIGHT={hex:10,visual:10,words:9,texture:8,color:8,full:9,inspired:10,custom:8,recreate:8,applied:9,creative:6,cond:9};
// colour families: weight, main pigments, modifiers. First eight = lipstick territory (76%).
export const FAM={
nude:[11,['beige','nude','peach'],['pink','brown','white','dusty','rose','ochre']],pink:[14,['pink','rose','dusty','neon'],['white','peach','magenta','red','brown','violet']],
coral:[9,['coral','peach'],['pink','red','orange','white','rose']],orange:[7,['orange','coral','terracotta'],['yellow','red','peach','brown','ochre']],
red:[13,['red','deepred','crimson'],['brown','orange','rose','carmine','black','white']],berry:[9,['magenta','burgundy','carmine','crimson'],['rose','violet','black','mauve','blue']],
brown:[7,['brown','chocolate','terracotta'],['red','ochre','nude','black','dusty']],mauve:[6,['mauve','violet','dusty'],['rose','white','brown','magenta','beige']],
lavender:[3,['violet'],['white','pink','blue']],black:[3,['black'],['violet','blue','burgundy','chocolate']],grey:[2.5,['black','white'],['blue','mauve','beige']],white:[2,['white'],['pink','beige','blue']],
blue:[3.5,['blue','cyan'],['white','violet','black','green']],green:[3,['green'],['yellow','white','cyan','black','ochre']],yellow:[2.5,['yellow','ochre'],['white','orange','peach']],teal:[2,['cyan','green'],['white','blue']],neonmix:[2.5,['neon','orange','yellow'],['white','magenta','coral']]};
export const LIPFAMS=['nude','pink','coral','orange','red','berry','brown','mauve'];
const wpick=(r,ent)=>{let s=0;for(const e of ent)s+=e[1];let x=r()*s;for(const e of ent)if((x-=e[1])<=0)return e[0];return ent.at(-1)[0];};
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const R2=v=>Math.round(v*100)/100;
export function randomTexture(r,form,k){k=k||wpick(r,[[1,34],[2,40],[3,20],[4,6]]);
  const av=BASES.filter(b=>FORM[form].bases[b.id]!=='no').map(b=>[b.id,FORM[form].bases[b.id]==='ok'?3:1]),parts={};let left=10;
  for(let i=0;i<k;i++){let id;do id=wpick(r,av);while(parts[id]);const v=i===k-1?left:Math.max(.5,Math.round(left*(.3+r()*.45)*2)/2);if(v<=0)break;parts[id]=v;left=R2(left-v);}
  return parts;}
export function randomPigments(r,fam){const[,main,mod]=FAM[fam],o={},load=Math.exp(Math.log(.22)+r()*(Math.log(1.7)-Math.log(.22)));
  const m=pick(r,main);o[m]=1;if(r()<.35||fam==='grey'){const q=pick(r,main);if(q!==m)o[q]=fam==='grey'?(q==='white'?1+r()*2:.3+r()*.4):.3+r()*.7;}
  if(fam==='lavender')o.white=.6+r()*1.6;
  for(let i=Math.floor(r()*3.4);i>0;i--){const q=pick(r,mod);if(!o[q])o[q]=['black','blue','violet','cyan','green'].includes(q)?.04+r()*.18:.12+r()*.65;}
  let s=0;for(const i in o)s+=o[i];for(const i in o)o[i]=Math.max(.01,R2(o[i]/s*load));return o;}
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
nowhite:{vi:'không dùng pigment trắng',en:'no white pigment',ok:f=>!(f.parts.white>1e-6)},noblack:{vi:'không dùng pigment đen',en:'no black pigment',ok:f=>!(f.parts.black>1e-6)},
cover:{vi:'phải che được môi thâm',en:'must cover dark lips',ok:(f,a)=>a.props.coverage>=62},sheer:{vi:'vẫn thấy môi thật bên dưới',en:'my own lips must show through',ok:(f,a)=>a.props.coverage<=58},
nothick:{vi:'đừng đặc quá',en:'not too thick',ok:(f,a)=>a.props.visc<=64},few:{vi:'tối đa 3 loại pigment',en:'at most 3 pigments',ok:f=>PIGMENTS.filter(p=>f.parts[p.id]>1e-6).length<=3},last:{vi:'phải lưu màu',en:'must stain',ok:(f,a)=>a.props.stain>=42},nooil:{vi:'không dùng nền dầu',en:'no oil base',ok:f=>!(f.parts.oil>1e-6)}};
export const TEXKEYS=['gloss','coverage','visc','blur','stain'];
const feel=(r,k,v)=>{const b=FEEL[k].find(x=>v<x[0]),i=Math.floor(r()*b[1].length);return[b[1][i],b[2][Math.min(i,b[2].length-1)]];};
const HAIRS=[['#4A2F2A','#9A6B58'],['#23202A','#6A6480'],['#2C1D1B','#7A4C3C'],['#7B4F3A','#C89272'],['#C79A9A','#F2D2CE'],['#B98A5A','#F0D09E'],['#5B3B38','#A87A70'],['#8A4A3A','#D08A6A'],['#3A3038','#8A6E80'],['#A8A0AE','#E8E2EC']];
/** Appearance varies around 12 hand-tuned faces, so every visitor is a different person. */
export function makeClient(r,baseId,name,avoid=[]){const b=CLIENT[baseId]||pick(r,CLIENTS.filter(c=>!avoid.includes(c.id))),c=JSON.parse(JSON.stringify(b)),j=(v,a)=>v*(1+(r()-.5)*a);
  c.base=b.id;c.name=name||pick(r,PEOPLE.filter(p=>!avoid.includes(p)));
  if(r()<.6){const deep=['amara','priya'].includes(b.id),h=pick(r,deep?HAIRS.slice(0,3):HAIRS);c.hair.c=h[0];c.hair.hi=h[1];}
  const l=c.lips;l.hw=clamp(j(l.hw,.1),52,73);l.up=clamp(j(l.up,.25),12,27);l.lo=clamp(j(l.lo,.2),18,33);l.bow=clamp(j(l.bow,.4),.15,.45);
  if(r()<.5){const g=hexToRgb(c.lip[0]),t=pick(r,[[1.05,.97,1],[.92,.86,1.06],[1,.94,.9],[.86,.84,.9],[1.04,1.06,1.06]]);c.lip[0]=rgbToHex(g.map((v,i)=>Math.min(250,v*t[i])));c.lip[1]=clamp(c.lip[1]+(r()-.4)*.4,0,.75);}
  c.top=pick(r,['#F3C6D2','#F6EDE4','#E9DDEB','#D7D9E6','#E8D9C7','#F4E2C4','#C9D3DF','#E6A9B6','#D9E3DA']);c.id=b.id+'-'+Math.floor(r()*1e9).toString(36);return c;}
function recipe(r,form,fam,opts={}){for(let n=0;n<60;n++){const f=newFormula(form,randomTexture(r,form,opts.k));if(!opts.nocolor){const p=randomPigments(r,fam);for(const k in p)add(f,k,p[k]);}
    if(opts.glit){add(f,pick(r,GLITTERS).id,R2(.15+r()*.7));if(r()<.35)add(f,pick(r,GLITTERS).id,R2(.15+r()*.5));}
    if(!validate(f).ok)continue;if(!opts.nocolor&&analyse(f).props.coverage<8)continue;return f;}return null;}
function voice(r,v,occ,cl,tx,xs,L,e){const g=k=>pick(r,v[k+(e?'e':'')]),out=[];const cap=s=>s[0].toUpperCase()+s.slice(1);
  if(cl)out.push(g('c').replace('{C}',cap(cl)).replace('{c}',cl));if(tx)out.push(g('t').replace('{t}',tx));return out;}
export function makeOrder(seed,hist=[],opts={}){
  const r=rng(seed),recent=hist.slice(-30);let best=null;
  for(let tries=0;tries<80;tries++){
    const cnt=(k,v,n)=>recent.slice(-n).filter(h=>h[k]===v).length;
    const type=opts.type||wpick(r,Object.entries(WEIGHT).map(([k,w])=>[k,w*Math.pow(.25,cnt('type',k,6))]));
    const fam=wpick(r,Object.entries(FAM).map(([k,v])=>[k,v[0]*(LIPFAMS.includes(k)?1:.62)*Math.pow(LIPFAMS.includes(k)?.66:.4,cnt('fam',k,LIPFAMS.includes(k)?6:12))]));
    const form=wpick(r,[['solid',34],['liquid',44],['pot',22]].map(([k,w])=>[k,w*Math.pow(.6,cnt('form',k,3))]));
    const glit=(type==='full'&&r()<.4)||(type==='texture'&&r()<.2)||(r()<.07&&!['custom','words'].includes(type));
    let f=recipe(r,form,fam,{glit:glit&&type!=='creative'}),given=null;if(!f)continue;
    if(type==='custom'){const n=2+Math.floor(r()*4),all=[];for(let i=0;i<n;i++){const q=recipe(r,form,i?wpick(r,Object.entries(FAM).slice(0,10).map(([k,v])=>[k,v[0]])):fam);if(q)all.push(q);}
      if(all.length<2)continue;const use=2+(all.length>2&&r()<.4?1:0);f=newFormula(form);for(let i=0;i<use;i++)pour(f,all[i],1+Math.floor(r()*6));if(!validate(f).ok)continue;
      given=all.map((q,i)=>({id:'given'+i,given:true,name:'#'+(i+1),f:q})).sort(()=>r()-.5);given.forEach((g,i)=>g.name='#'+(i+1));}
    const a=analyse(f),lab=a.bulkLab,p=a.props,texk=a.share.slice(0,2).map(x=>x[0]).sort().join('+');
    if(recent.slice(-6).some(h=>deltaE(h.lab,lab)<9)||recent.some(h=>h.texk===texk&&deltaE(h.lab,lab)<14)||cnt('texk',texk,8)>0&&tries<50)continue;
    const o={id:'O'+seed.toString(36),seed,type,fam,form:null,recipe:f,conds:[],style:'full'};
    const hasC=!['texture','creative'].includes(type),hasT=['texture','full','custom','recreate'].includes(type)||(['hex','visual','words','inspired','applied','cond'].includes(type)&&r()<.55);
    let cv,ce;const d=describe(lab);
    if(type==='inspired'){const[dd,t]=nameOf(lab,THINGS);if(dd>8.5)continue;o.color={hex:t.hex,lab:t.lab,free:10,show:'thing',name:[t.vi,t.en]};cv='màu lấy cảm hứng từ '+t.vi;ce='a shade inspired by '+t.en;}
    else if(type==='creative'){const T=THEMES.filter(t=>t.labs.some(l=>deltaE(l,lab)<13)&&Object.entries(t.r).every(([k,[x,y]])=>p[k]>=x&&p[k]<=y)&&!recent.slice(-10).some(h=>h.theme===t.en));if(!T.length)continue;const t=pick(r,T);
      o.theme=t.en;o.color={labs:t.labs,hexes:t.hex,free:14,show:'theme',name:[t.vi,t.en]};if(Object.keys(t.r).length)o.tex={range:t.r,keys:Object.keys(t.r)};cv='gì đó hợp với chủ đề "'+t.vi+'"';ce='something that fits "'+t.en+'"';}
    else if(hasC){if(type==='words'&&nameOf(lab)[0]>14)continue;
      o.color={hex:a.bulkHex,lab,free:type==='words'?6.5:0,show:type==='words'?'words':type==='hex'?'hex':type==='full'&&r()<.6?'hex':'swatch',name:[d.name.vi,d.name.en]};
      if(type==='hex'){cv='chính xác màu '+a.bulkHex;ce='exactly '+a.bulkHex;}
      else if(type==='words'){cv=d.vi;ce=d.en;}
      else if(type==='recreate'){cv='y hệt cây son cũ này, '+d.vi;ce='the same as this old one, '+d.en;}
      else if(type==='applied'){o.applied=true;cv='màu tô lên môi giống đúng mẫu này, còn trong lọ thế nào cũng được';ce='a shade that matches this sample once it is on my lips';}
      else if(type==='custom'){cv=`một màu mới trộn từ ${given.length} cây mình mang theo, giống mẫu này`;ce=`a new shade mixed from my ${given.length} lipsticks, like this sample`;}
      else{cv=r()<.5?'đúng màu trong mẫu này':d.vi+' như mẫu này';ce=r()<.5?'this exact sample':d.en+', like this sample';}}
    let tv,te;
    if(hasT&&!o.tex){const sh=a.share,mode=wpick(r,[['ratio',type==='texture'||type==='full'?4:1.5],['between',sh.length>1&&sh[1][1]>.25?3:0],['feel',5]]);
      if(mode==='ratio'&&!glit&&sh.length<5){let ps=sh.map(x=>Math.round(x[1]*100));ps[0]+=100-ps.reduce((x,y)=>x+y,0);tv=sh.length>1?sh.map((x,i)=>ps[i]+'% '+ING[x[0]].vi).join(', '):'thuần '+ING[sh[0][0]].vi;te=sh.length>1?sh.map((x,i)=>ps[i]+'% '+ING[x[0]].en).join(', '):'pure '+ING[sh[0][0]].en;o.tex={keys:[...TEXKEYS],free:5,ratio:sh};}
      else if(mode==='between'){tv=`nằm giữa ${ING[sh[0][0]].vi.toLowerCase()} và ${ING[sh[1][0]].vi.toLowerCase()}`;te=`somewhere between ${ING[sh[0][0]].en.toLowerCase()} and ${ING[sh[1][0]].en.toLowerCase()}`;o.tex={keys:['gloss','visc','blur'],free:9};}
      else if(p.gloss>45&&p.gloss<82&&p.stain>52&&r()<.7){tv='lúc mới đánh thì bóng, sau đó để lại một lớp màu lưu trên môi';te='shiny at first, then leaving a lasting stain';o.tex={keys:['gloss','stain'],free:12};}
      else{const ks=['gloss',...[...(type==='texture'?[]:['coverage']),'visc','blur','stain'].sort(()=>r()-.5).slice(0,1+Math.floor(r()*2))],w=ks.map(k=>feel(r,k,p[k]));tv=w.map(x=>x[0]).join(', ');te=w.map(x=>x[1]).join(', ');o.tex={keys:ks,free:12};}
      if(type==='full')o.tex.keys=[...new Set([...o.tex.keys,'gloss','coverage'])];
      o.tex.props=Object.fromEntries(o.tex.keys.map(k=>[k,Math.round(p[k]*10)/10]));}
    // pigment load and base both shape coverage, so a texture-only client never pins coverage exactly
    if(type==='texture'&&o.tex.props){o.tex.keys=o.tex.keys.filter(k=>k!=='coverage');delete o.tex.props.coverage;}
    if(glit&&(p.shimmer>16||p.metal>18)&&(o.tex||type==='color')){const gs=GLITTERS.filter(g=>f.parts[g.id]);o.effect={shimmer:Math.round(p.shimmer),metal:Math.round(p.metal),rgb:a.glitter,free:14,name:[gs.map(g=>g.vi.toLowerCase()).join(', '),gs.map(g=>g.en.toLowerCase()).join(', ')]};}
    if(type==='cond'||r()<.12){const ok=Object.keys(CONDS).filter(k=>CONDS[k].ok(f,a)&&!(k==='noglit'&&o.effect)&&!(o.applied&&['noorange'].includes(k))&&!(type==='creative'));ok.sort(()=>r()-.5);
      let c=ok.slice(0,type==='cond'?1+Math.floor(r()*2.6):1);if(c.includes('cover')&&c.includes('sheer'))c=c.slice(0,1);o.conds=c;if(type==='cond'&&!c.length)continue;}
    if(['solid','liquid','pot'].includes(form)&&(type==='full'||type==='custom'||type==='recreate'||r()<.35))o.form=form;
    if(!['texture'].includes(type)&&!o.applied&&r()<.13)o.style=pick(r,['gradient','blurred','ombre','glossy']);
    if(given)o.given=given;
    // ---- words ----
    const vs=VOICES.filter(v=>!recent.slice(-3).some(h=>h.voice===v.id)),v=pick(r,vs),pi=(k,list)=>{const used=recent.slice(-14).map(h=>h[k]),q=list.map((_,i)=>i).filter(i=>!used.includes(i));return pick(r,q.length?q:list.map((_,i)=>i));};
    const oi=pi('occ',OCC),op=Math.floor(r()*v.vi.length),en=Math.floor(r()*v.end.length),useOcc=r()<.62;
    const say=(e)=>{const cl=e?ce:cv,tx=e?te:tv,b=voice(r,v,null,cl,tx,null,null,e),s=[];
      s.push((e?v.en:v.vi)[op]);if(useOcc)s.push(OCC[oi][e?1:0]);
      if(type==='texture')b.push(e?'Any colour you like.':'Màu thì tùy bạn.');if(type==='color')b.push(e?'Any texture is fine.':'Chất son thì sao cũng được.');
      if(o.effect)b.push(e?`With ${o.effect.name[1]} sparkle.`:`Thêm nhũ: ${o.effect.name[0]}.`);
      if(o.form)b.push(e?`As a ${FORM[o.form].en.toLowerCase()}.`:`Làm dạng ${FORM[o.form].vi.toLowerCase()} nhé.`);
      if(o.conds.length)b.push((e?'One thing: ':'Nhớ là ')+o.conds.map(c=>CONDS[c][e?'en':'vi']).join(', ')+'.');
      if(o.style!=='full')b.push(e?`Apply it as ${STYLES[o.style][1].toLowerCase()}.`:`Tô kiểu ${STYLES[o.style][0].toLowerCase()} giúp mình.`);
      s.push(...b);const z=(e?v.ene:v.end)[en];if(z)s.push(z);return s.join(' ');};
    o.voice=v.id;o.say={vi:say(0),en:say(1)};o.client=makeClient(r,null,null,recent.slice(-7).flatMap(h=>[h.base,h.name]));
    o.level=clamp(Math.round((o.color?.free===0?1.4:.6)+(o.tex?(o.tex.free<=5?1.2:.7):0)+Object.keys(f.parts).length*.28+o.conds.length*.4+(o.applied?1:0)+(o.effect?.5:0)),1,5);
    o.hist={lab,fam,form,texk,type,voice:v.id,occ:useOcc?oi:-1,theme:o.theme,base:o.client.base,name:o.client.name};
    best=o;break;}
  return best||makeOrder((seed*48271+11)%2147483647,hist.slice(-6),opts);}
export const freshSeed=()=>{const a=new Uint32Array(1);globalThis.crypto.getRandomValues(a);return a[0]%2147483646+1;};
