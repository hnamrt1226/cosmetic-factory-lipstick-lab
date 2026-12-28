// Orders. The colour code is drawn at random from the range around a shade; then a recipe is worked out for it, so every code can be matched.
// Every order has a colour code. Only what the client says is stored as a wish, and only that is scored.
import{CLIENTS}from'../data/clients.js';
import{CORE,PURE,PIGMENTS,EFFECTS,ING,gramOf,doseOf,gramsIn}from'../data/ingredients.js';
import{SHADES,ODD,LINES,LINES_T,TEX}from'../data/words.js';
import{analyse,validate,formsFor,newFormula,total,pour}from'./formula.js';
import{rng,hexToLab,labToLin,linToHex,deltaE,clamp}from'./color.js';
for(const n of[...SHADES,...ODD])n.lab=hexToLab(n.hex);
/** How often each colour family is asked for, in percent: of the everyday shades, and of the unusual ones. */
export const FAMILY={hồng:24,đỏ:22,nâu:16,cam:15,tím:11,nude:9,vàng:3},ODDS={green:13,teal:9,blue:12,tím:14,vàng:12,cam:10,mono:13,nâu:7,đỏ:6,hồng:12};
for(const n of SHADES){const w=n.vi.split(' ')[0];n.fam=w==='dâu'||w==='mận'?'tím':w;}
for(const n of ODD){const w=n.vi.split(' ')[0],h=(Math.atan2(n.lab[2],n.lab[1])*180/Math.PI+360)%360;n.fam=w==='xanh'?h<168?'green':h<238?'teal':'blue':['đen','xám','trắng'].includes(w)?'mono':w;}
const FAM={};for(const n of[...SHADES,...ODD])FAM[n.en]=n.fam;
/** Within a family, shades that crowd together come up less often each. */
for(const S of[SHADES,ODD])for(const n of S)n.p=(n.w||1)/Math.pow(S.reduce((t,q)=>q.fam===n.fam?t+(q.w||1)*Math.exp(-((deltaE(q.lab,n.lab)/20)**2)):t,0),.45);
/** Family weights for the next order. One that fell behind its share lately catches up, so the shares hold although neighbours have to differ. */
function families(hist,odd){const Q=odd?ODDS:FAMILY,sum=Object.values(Q).reduce((a,b)=>a+b),past=hist.filter(h=>(h.type==='odd')===odd&&FAM[h.shade]),out={};for(const k in Q){const q=Q[k]/sum;out[k]=q*Math.exp(clamp((q*past.length-past.filter(h=>FAM[h.shade]===k).length)*1.1,-4,4));}return out;}
/** How different an order has to look from the ones before it: a lot from the last three, clearly from the last eight. */
export const APART=[[3,24],[8,12]];
const clash=(lab,past,k=1)=>APART.some(([n,d])=>past.slice(-n).some(h=>h.lab&&deltaE(h.lab,lab)<d*k));
/** Colours like those just ordered become unlikely, and the longer ago the less so. */
const shy=(lab,past)=>past.slice(-10).reverse().reduce((t,h,i)=>h.lab?t*(1-.97*Math.exp(-((deltaE(h.lab,lab)/30)**2))*(1-i/11)):t,1);
export const STYLES={full:['Tô kín môi','Full lips'],gradient:['Lòng môi đậm','Gradient lips'],ombre:['Ombre Hàn Quốc','Korean ombré'],blurred:['Viền mờ','Blurred lips'],overlined:['Tô lấn viền','Overlined lips'],glossy:['Bóng giữa môi','Glossy center']};
export const TYPES={color:['Chọn màu','A colour'],both:['Màu và chất son','Colour and texture'],odd:['Yêu cầu đặc biệt','Unusual request'],custom:['Trộn son mang đến','Mix my lipsticks']};
/** How often each kind of request comes in, in percent. Every one has a colour code; three in ten (both) also name a texture. */
export const CLASS={color:60,both:30,odd:10};
/** Any request may also ask for sparkle or pearl, this often, in percent. The kind and its tint are random. */
export const SPARKLE=15;
/** Conditions: test runs on the finished formula. margin keeps the hidden recipe safely inside. */
export const CONDS={
noglit:{vi:'không có nhũ',en:'no glitter',ok:(f,a)=>a.props.shimmer<8&&a.props.metal<12},noorange:{vi:'không ánh cam',en:'no orange tone',ok:(f,a)=>{const h=Math.atan2(a.bulkLab[2],a.bulkLab[1])*180/Math.PI;return!(h>38&&h<85);}},
notmatte:{vi:'đừng quá lì',en:'not too matte',ok:(f,a)=>a.props.gloss>=26},notgloss:{vi:'đừng quá bóng',en:'not too shiny',ok:(f,a)=>a.props.gloss<=72},
nowhite:{vi:'không dùng màu trắng',en:'no white pigment',ok:f=>!(f.parts.white>1e-6||f.parts.c_white>1e-6)},noblack:{vi:'không dùng màu đen',en:'no black pigment',ok:f=>!(f.parts.black>1e-6||f.parts.c_black>1e-6)},
cover:{vi:'phải che được môi thâm',en:'must cover dark lips',ok:(f,a)=>a.props.coverage>=62},sheer:{vi:'vẫn thấy môi thật bên dưới',en:'my own lips must show through',ok:(f,a)=>a.props.coverage<=58},
nothick:{vi:'đừng đặc quá',en:'not too thick',ok:(f,a)=>a.props.visc<=64},few:{vi:'tối đa 3 màu gốc',en:'at most 3 pigments',ok:f=>[...PIGMENTS,...PURE].filter(p=>f.parts[p.id]>1e-6).length<=3},last:{vi:'phải lưu màu',en:'must stain',ok:(f,a)=>a.props.stain>=42},nooil:{vi:'không dùng nền dầu',en:'no oil base',ok:f=>!(f.parts.oil>1e-6)}};
const wpick=(r,ent)=>{let s=0;for(const e of ent)s+=e[1];let x=r()*s;for(const e of ent)if((x-=e[1])<=0)return e[0];return ent.at(-1)[0];};
const pick=(r,a)=>a[Math.floor(r()*a.length)];
/** A visitor picked at random, skipping the people who came by lately. */
export function makeClient(r,avoid=[]){return JSON.parse(JSON.stringify(pick(r,CLIENTS.filter(c=>!avoid.includes(c.id)))));}
/** Plays back a list of bench moves: ['add', id] puts one tap down (2 g of base or 0.5 g of colour), ['half'] keeps one half, ['mix', steps] pours in a second heap. Returns parts. */
export function replay(steps){const p={};for(const[k,x]of steps){if(k==='add')p[x]=(p[x]||0)+gramOf(x)*doseOf(x);else if(k==='half')for(const i in p)p[i]/=2;else{const q=replay(x);for(const i in q)p[i]=(p[i]||0)+q[i];}}return p;}
export const taps=steps=>steps.reduce((n,[k,x])=>n+(k==='mix'?taps(x):1),0);
const PIG=PURE.map(p=>p.id);
/** A colour drawn at random from the range around a shade: any lightness, strength and hue in it, so codes practically never repeat. */
export function draw(r,s,wide=1){for(let k=0;;k++){const q=k>60?0:wide,[L,a,b]=s.lab,C=Math.hypot(a,b),u=()=>(r()*2-1)*q,l=L+u()*5,c=Math.max(0,C*(1+u()*.14)+u()*2),h=Math.atan2(b,a)+u()*7*Math.PI/180,want=[l,c*Math.cos(h),c*Math.sin(h)],hex=linToHex(labToLin(want)),lab=hexToLab(hex);if(q&&deltaE(lab,want)>.8)continue;return{hex,lab};}}
/** Bench moves that end at a wanted colour. Amounts are counted in eighths of a tap; anything counted that way can be reached with whole taps and halvings.
 *  Coarse amounts are tried first, so most colours need few moves. Returns {f, steps, e}: the mix, the moves, and how far it still is from the wanted colour. */
export function cook(r,lab,base,near=1.2){const K=[...base.filter((b,i)=>base.indexOf(b)===i),...PIG],B=K.length-PIG.length,at=n=>{const parts={};K.forEach((k,i)=>{if(n[i])parts[k]=(parts[k]||0)+n[i]/8*gramOf(k)*doseOf(k);});return{form:'liquid',parts};},err=n=>deltaE(analyse(at(n)).bulkLab,lab);let best=null;
  for(let go=0;go<3&&(!best||best.e>near);go++){let n=K.map((_,i)=>i<B?8:0);n[B+Math.floor(r()*PIG.length)]=8;let e=err(n);
    for(const u of[8,4,2,1]){for(let k=0;k<16&&e>near;k++){let b=null;const tint=n.slice(B).reduce((a,c)=>a+c,0),see=q=>{const z=err(q);if(z<e-.03&&(!b||z<b[1]))b=[q,z];};
        for(let i=B;i<K.length;i++)for(const d of[u,-u]){if(d>0?tint>=64:n[i]<u||tint<=u)continue;const q=[...n];q[i]+=d;see(q);}
        if(!b)for(let i=B;i<K.length;i++)if(n[i]>=u)for(let j=B;j<K.length;j++){if(i===j)continue;const q=[...n];q[i]-=u;q[j]+=u;see(q);}
        if(!b)break;[n,e]=b;}if(e<=near)break;}
    if(!best||e<best.e)best={n,e};}
  // eighths, then quarters, then halves, then whole taps, halving in between
  let n=best.n,low=3;while(low&&n.every(v=>v%(1<<(4-low))===0))low--;const steps=[];for(let bit=low;bit>=0;bit--){const w=1<<(3-bit);K.forEach((k,i)=>{const c=bit?n[i]/w&1:n[i]>>3;for(let j=0;j<c;j++)steps.push(['add',k]);});if(bit&&steps.length)steps.push(['half']);}
  return{f:at(n),steps,e:best.e};}
const cap=s=>s[0].toUpperCase()+s.slice(1);
export function makeOrder(seed,hist=[],opts={}){const r=rng(seed),recent=hist.slice(-30),type=opts.type||wpick(r,Object.entries(CLASS)),odd=type==='odd',near3=odd?.9:1,share=families(hist.slice(-60),odd),glow=type!=='custom'&&r()<SPARKLE/100;let best=null;
  const fresh=(k,v,n)=>!recent.slice(-n).some(h=>h[k]===v);
  for(let tries=0;tries<60;tries++){const list=odd?ODD:SHADES,free=list.filter(s=>fresh('shade',s.en,odd?20:14)),fam=wpick(r,Object.entries(share)),kin=a=>a.filter(s=>s.fam===fam),pool=kin(free).length?kin(free):kin(list),ent=pool.map(s=>[s,s.p*shy(s.lab,recent)+1e-6]);
    // looking for a colour unlike the last ones costs next to nothing before a recipe is worked out, so look around within the family first
    let shade,want;for(let k=0;k<12;k++){shade=wpick(r,ent);want=draw(r,shade,odd?.8:1);if(!clash(want.lab,recent,near3*1.06))break;}
    // texture: only some people care, and they name it
    const tex=type==='both'?wpick(r,TEX.map(t=>[t,fresh('tex',t[1],3)?t[3]:.3])):null,base=tex?tex[2]:[pick(r,CORE)];
    if(type!=='custom'&&tries<44&&clash(want.lab,recent,near3))continue;const made=cook(r,want.lab,base);let{f,steps}=made,given=null;
    // very deep or neon shades cannot be hit exactly: the nearest mix still wears the name, and its own colour becomes the wish
    if(made.e>4.7)continue;
    const glit=glow||!!(odd&&shade.glit);if(glit){const id=pick(r,EFFECTS).id;for(let i=0;i<2;i++)steps.push(['add',id]);f=newFormula('liquid',replay(steps));}
    if(type==='custom'){const more=()=>cook(r,draw(r,wpick(r,SHADES.map(s=>[s,s.w]))).lab,[pick(r,CORE)]).f,other=more(),third=more(),all=[f,other,third].map(q=>({...q,form:formsFor(q)[0]||'liquid'}));f=newFormula('liquid');for(const q of all.slice(0,2))pour(f,q,(1+Math.floor(r()*3))*total(q)/gramsIn(q.parts));steps=null;
      given=all.map((q,i)=>({id:'given'+i,given:true,f:q})).sort(()=>r()-.5);given.forEach((g,i)=>g.name='#'+(i+1));}
    const fit=formsFor(f);if(!fit.length)continue;f.form=fit.includes('liquid')?'liquid':fit[0];
    const a=analyse(f),p=a.props;
    // the wish is the colour the sample recipe really gives, so a full match is always within reach
    want={hex:a.bulkHex,lab:a.bulkLab};const lab=want.lab,near=odd?shade:SHADES.reduce((q,s)=>deltaE(s.lab,lab)<deltaE(q.lab,lab)?s:q);if(tries<54&&clash(lab,recent,(tries<44?1:.7)*near3))continue;
    const o={id:'O'+seed.toString(36),seed,type,cls:odd?'odd':type==='both'?'both':type==='custom'?'custom':'color',form:null,recipe:f,...(steps?{steps}:{}),conds:[],style:'full',color:{hex:want.hex,lab,free:0,rnd:1,show:'hex',name:[near.vi,near.en]}};
    if(tex)o.tex={keys:['gloss','visc'],free:13,props:{gloss:Math.round(p.gloss*10)/10,visc:Math.round(p.visc*10)/10}};
    if(glit){const g=EFFECTS.find(g=>f.parts[g.id]);o.effect={shimmer:Math.round(p.shimmer),metal:Math.round(p.metal),rgb:a.glitter,free:16,name:[g.vi.toLowerCase(),g.en.toLowerCase()]};}
    // words: one line, no riddles; the code stands next to it
    const lines=tex?LINES_T:LINES,li=lines.map((_,i)=>i).filter(i=>fresh('line',(tex?'t':'c')+i,tex?3:7)),i=pick(r,li.length?li:[0]),say=e=>type==='custom'?(e?'Mix these lipsticks of mine into this colour, please.':'Trộn mấy cây son này thành màu này giúp mình nhé.'):odd?shade.say[e]:lines[i][e].replace('{c}',e?near.en:near.vi).replace('{C}',cap(e?near.en:near.vi)).replace('{t}',tex?tex[e]:'');
    if(given){o.given=given;o.color.name=['màu mới','new shade'];}o.say={vi:say(0),en:say(1)};if(glow&&!shade.glit){o.say.vi+=` Thêm ${o.effect.name[0]} nhé.`;o.say.en+=` With ${o.effect.name[1]}, please.`;}o.client=makeClient(r,recent.slice(-10).map(h=>h.base));o.level={color:1,both:2,odd:3,custom:4}[type]||1;
    o.hist={lab,shade:near.en,type,tex:tex?.[1],line:(tex?'t':'c')+i,base:o.client.base,name:o.client.name};best=o;break;}
  return best||makeOrder((seed*48271+11)%2147483647,hist.slice(-3),opts);}
export const freshSeed=()=>{const a=new Uint32Array(1);globalThis.crypto.getRandomValues(a);return a[0]%2147483646+1;};
