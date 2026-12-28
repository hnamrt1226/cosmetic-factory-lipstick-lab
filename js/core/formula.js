// One structured formula → every property and every colour. No presets, no rounding to a named finish.
// f = {form, parts:{ingredientId: mass}}  (mass in "phần"; 1 drop = 0.1)
import{ING,BASES,PAIRS}from'../data/ingredients.js';
import{FORM,LIMITS}from'../data/products.js';
import{optics,mix,filmLin,toBands,coatCover}from'./mixing.js';
import{fxOf}from'../render/glitter.js';
import{clamp,linToLab,linToHex,hexToLin}from'./color.js';
export const FILM=.2,BULK=5,DROP=.1,CUP_MAX=40;
export const newFormula=(form='liquid',parts={})=>({form,parts:{...parts}});
export const clone=f=>JSON.parse(JSON.stringify(f));
const R6=v=>Math.round(v*1e6)/1e6;
export const total=f=>{let s=0;for(const k in f.parts)s+=f.parts[k];return s;};
export const add=(f,id,g)=>{f.parts[id]=R6((f.parts[id]||0)+g);return f;};
/** Removing stirred mixture scales every part equally, so colour cannot change. */
export const scale=(f,k)=>{for(const i in f.parts)f.parts[i]*=k;return f;};
export function split(f){const a=clone(f),b=clone(f);scale(a,.5);scale(b,.5);return[a,b];}
/** Pour `mass` of formula src into dst, carrying all of its ingredients. */
export function pour(dst,src,mass){const t=total(src);if(!t)return dst;for(const k in src.parts)dst.parts[k]=(dst.parts[k]||0)+src.parts[k]*mass/t;return dst;}
export const fracs=f=>{const t=total(f)||1,o={};for(const k in f.parts)if(f.parts[k]>1e-9)o[k]=f.parts[k]/t;return o;};
const sumKind=(r,k)=>{let s=0;for(const i in r)if(ING[i].kind===k)s+=r[i];return s;};
/** Dry pigment in a mixture: a tray colour is a paste that carries only a little of it. */
const pigLoad=r=>{let s=0;for(const i in r)if(ING[i].kind==='pigment')s+=r[i]*(ING[i].load??1);return s;};
export const pigFrac=f=>pigLoad(fracs(f));
/** Base proportions among bases only: [[id, fraction]...] sorted. */
export function baseShare(f){const b=BASES.filter(x=>f.parts[x.id]>1e-6).map(x=>[x.id,f.parts[x.id]]),t=b.reduce((a,x)=>a+x[1],0)||1;return b.map(([i,v])=>[i,v/t]).sort((a,b)=>b[1]-a[1]);}
const Y=v=>.2126*v[0]+.7152*v[1]+.0722*v[2];
const memo=new Map();
export function analyse(f){
  const r=fracs(f),key=Object.keys(r).sort().map(k=>k+r[k].toFixed(7)).join('|')+JSON.stringify(f.override||0);
  if(memo.has(key))return memo.get(key);
  const ids=Object.keys(r).sort(),m=mix(ids.map(id=>{const i=ING[id],o=optics(i.hex,i.s,i.dark??1);return{K:o.K,s:o.s,f:r[id]};}));
  // flakes lie in the film as things of their own (drawn and scored apart), so the colour is worked out from everything else
  const body=ids.filter(id=>ING[id].kind!=='glitter'),bw=body.reduce((t,id)=>t+r[id],0),mc=body.length&&body.length<ids.length?mix(body.map(id=>{const i=ING[id],o=optics(i.hex,i.s,i.dark??1);return{K:o.K,s:o.s,f:r[id]/bw};})):m;
  const share=baseShare(f),w=Object.fromEntries(share),p={gloss:0,visc:0,soft:0,blur:0,stain:0,spread:0,milk:0,firm:0},look={elastic:0,foam:0,grain:0,creep:0};let coat=0;
  for(const[id,v]of share){const b=ING[id];for(const k in p)p[k]+=b.p[k]*v;for(const k in look)look[k]+=b.look[k]*v;coat+=b.coat*v;}
  for(const[a,b,fx]of PAIRS)if(w[a]&&w[b]){const q=4*w[a]*w[b];for(const k in fx)if(k in p)p[k]+=fx[k]*q;else look[k]+=fx[k]*q;}
  const pig=pigLoad(r);
  // pigment is a fine powder: it dulls, thickens and stains
  p.gloss-=pig*55;p.visc+=pig*38;p.stain+=pig*70*(1-p.stain/100);p.spread-=pig*30;p.blur+=pig*20;p.firm+=pig*20;look.grain+=pig*.5;
  let shimmer=0,metal=0,gl=[0,0,0],gw=0,size=0,multi=0;
  for(const id in r){const i=ING[id],v=r[id];if(i.kind==='helper')for(const k in i.fx)p[k]+=i.fx[k]*v;
    if(i.kind==='glitter'){shimmer+=i.fx.shimmer*v;metal+=i.fx.metal*v;gw+=v;size+=i.size*v;if(i.multi)multi+=v;for(let c=0;c<3;c++)gl[c]+=i.rgb[c]*v;}}
  if(r.blurp)look.grain+=r.blurp*1.5;
  const dull=1-clamp((40-p.gloss)/100)*.6; // matte mixtures bury flakes
  p.shimmer=100*(1-Math.exp(-shimmer*dull/60));p.metal=100*(1-Math.exp(-metal*dull/70));
  for(const k in p)p[k]=clamp(p[k],0,100);for(const k in look)look[k]=clamp(look[k]);
  coat=(coat||.7)*FILM;
  const W=filmLin(m,coat,[.8,.8,.8]),K=filmLin(m,coat,[.03,.03,.03]),raw=clamp(100*(1-(Y(W)-Y(K))/.77),0,100);
  p.coverage=raw;Object.assign(p,f.override||{});
  // The reference colour: worked out here once, bases included, and used by every screen. Nothing downstream adds base, white or tint again.
  const bulk=filmLin(mc,BULK,[.86,.84,.84]),bands=toBands(bulk,coatCover(p.coverage));
  const o={props:p,look,fx:fxOf(r,dull),coat,m,bulk,bulkHex:linToHex(bulk),bulkLab:linToLab(bulk),bands,pig,share,
    glitter:gw?gl.map(v=>v/gw):[1,1,1],size:gw?size/gw:.4,multi:gw?multi/gw:0,app:profile(p,look)};
  if(memo.size>600)memo.clear();memo.set(key,o);return o;}
/** Application behaviour is a continuous function of the mixed properties. */
function profile(p,l){const s=k=>p[k]/100;return{
  flow:.3+.22*s('visc')+.05*s('spread'),max:1.8+1.1*(1-s('coverage')),edge:clamp(.18+.75*s('blur')+.35*(1-s('visc'))*.6),creep:l.creep*(1-s('visc')*.6),
  smudge:clamp(.2+.75*s('spread')),hold:clamp(.02+.95*s('stain')),dry:2+26*s('gloss')**2*(1-s('stain')*.8),grain:clamp(l.grain*.8*(1-s('gloss')))};}
/** The reference colour of a formula in linear light: the plate, the paper, the jar, the lips and the score all start from it. */
export const refLin=f=>analyse(f).bulk;
// ---- compatibility: ok / cond / no ----
export function compat(form,id){const F=FORM[form],s=F.bases[id]||'ok';return{s,vi:s==='no'?F.noVi:s==='cond'?F.condVi:'',en:s==='no'?F.noEn:s==='cond'?F.condEn:''};}
export function validate(f){const issues=[],r=fracs(f),t=total(f);
  if(t<.05||!baseShare(f).length)return{ok:false,issues:[{vi:'Cốc còn trống. Thêm ít nhất một chất nền.',en:'The cup is empty. Add a lip base.'}]};
  const a=analyse(f),F=FORM[f.form];
  for(const id in r)if(F.bases[id]==='no'&&r[id]>.002)issues.push({vi:F.noVi+'.',en:F.noEn+'.',p:id});
  for(const q of F.rules)if(a.props[q.p]<q.r[0]||a.props[q.p]>q.r[1])issues.push(q);
  if(a.pig>LIMITS.pig)issues.push({vi:'Quá nhiều pigment, son sẽ khô nứt. Thêm chất nền.',en:'Too much pigment, it will crack. Add base.'});
  if(sumKind(r,'glitter')>LIMITS.glitter)issues.push({vi:'Quá nhiều nhũ, son sẽ sạn. Thêm chất nền.',en:'Too much glitter, it will feel gritty. Add base.'});
  return{ok:!issues.length,issues};}
export const formsFor=f=>['solid','liquid','pot'].filter(form=>validate({...f,form}).ok);
/** Name for bases outside the everyday six. */
export function mixName(f){const s=baseShare(f).filter(x=>x[1]>=.08).slice(0,3);if(!s.length)return'Lip Mix';
  const fx=analyse(f).props,pre=fx.shimmer>30?'Sparkling ':fx.metal>35?'Metallic ':'';
  return pre+[...s.slice(1).sort((a,b)=>b[1]-a[1]).map(x=>ING[x[0]].adj),ING[s[0][0]].noun].join(' ');}
export{hexToLin};
