// Deterministic scoring: colour counts 70 %, texture 30 %. How the lipstick was put on is never judged. Only requested criteria count,
// and the remaining weights are rescaled so 100% is always reachable.
import{deltaE,hexToLab,linToHex,clamp}from'./color.js';import{drift}from'./solve.js';
import{analyse}from'./formula.js';
import{CONDS}from'./orders.js';
/** Expert mode halves every texture tolerance. Colour is judged the same for everybody. */
export const RULES={expert:false};
/** The exact colour of a target; older saves only kept its code. */
export const labOf=t=>t.lab||hexToLab(t.hex);
/** CIEDE2000 distance → share of the colour marks, straight lines between these points. Nothing is forgiven beyond the first one. */
export const SCALE=[[0,1],[.3,1],[1,.98],[2,.95],[3,.92],[5,.85],[10,.7],[20,.45],[40,0]];
export const colorScore=d=>{for(let i=1;i<SCALE.length;i++){const[a,p]=SCALE[i-1],[b,q]=SCALE[i];if(d<=b)return p+(q-p)*Math.max(0,d-a)/(b-a);}return 0;};
/** Exact marks out of 100, not rounded. */
export const similarity=(a,b)=>100*colorScore(deltaE(a,b));
/** For the screen: one decimal, always rounded down, so 100 is only ever shown for a real 100. */
export const shown=v=>Math.floor(v*10+1e-6)/10;
/** Marks for a measured property that is `d` away: full marks need a real match, a small miss costs little, beyond `free` it costs more. */
const near=(d,free,span)=>{const a=free*.25;return clamp(1-.03*clamp((d-a)/(free-a))-Math.max(0,d-free)/span);};
export function colorHints(me,t){const h=[],dL=me[0]-t[0],C=l=>Math.hypot(l[1],l[2]),dC=C(me)-C(t),d=deltaE(me,t);if(d<=SCALE[1][0])return h;const big=d>2;
  let dh=(Math.atan2(me[2],me[1])-Math.atan2(t[2],t[1]))*180/Math.PI;if(dh>180)dh-=360;if(dh<-180)dh+=360;const arc=dh*Math.PI/180*Math.sqrt(C(me)*C(t));
  const warm=Math.cos(Math.atan2(t[2],t[1])-.6)>0,h0=[];
  if(Math.abs(dL)>(big?1.2:.4))h0.push([Math.abs(dL),dL<0?['Màu hơi tối','A bit too dark']:['Màu hơi sáng','A bit too light']]);
  if(Math.abs(dC)>(big?2:.7))h0.push([Math.abs(dC)*.6,dC>0?['Màu quá rực','Too vivid']:['Màu hơi xỉn','A bit dull']]);
  if(Math.abs(dh)>65&&C(me)>12&&C(t)>12)h0.push([999,['Khác hẳn tông màu khách muốn','A different colour family altogether']]);else if(Math.abs(arc)>(big?1.5:.5))h0.push([Math.abs(arc)*.8,warm?(arc<0?['Hơi quá hồng, thiếu sắc ấm','Too pink, needs warmth']:['Hơi quá cam, thiếu sắc hồng','Too orange, needs pink']):(arc<0?['Hơi lệch về xanh','Leaning too green or blue']:['Hơi lệch về tím đỏ','Leaning too purple'])]);
  return h0.sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]);}
const TH={gloss:[['Chưa đủ bóng','Not shiny enough'],['Quá bóng','Too shiny']],coverage:[['Quá trong, cần che phủ hơn','Too sheer'],['Quá đục, cần trong hơn','Too opaque']],visc:[['Chất son hơi lỏng','A bit thin'],['Chất son hơi đặc','A bit thick']],blur:[['Chưa đủ mịn','Not blurred enough'],['Viền quá mờ, cần sắc nét hơn','Too blurred']],stain:[['Lưu màu chưa đủ','Does not stain enough'],['Bám màu quá nhiều','Stains too much']]};
export function textureScore(p,tex){const h=[],by={};if(!tex)return{s:1,h,by};let s=0;
  for(const k of tex.keys){const free=tex.range?0:tex.free*(RULES.expert?.5:1);let e;if(tex.range){const[a,b]=tex.range[k];e=p[k]<a?p[k]-a:p[k]>b?p[k]-b:0;}else e=p[k]-tex.props[k];
    const v=tex.range?clamp(1-Math.abs(e)/42):near(Math.abs(e),free,42);by[k]=v;s+=v;if(v<.985)h.push([Math.abs(e),TH[k][e<0?0:1]]);}
  return{s:Math.pow(s/tex.keys.length,1.35),h:h.sort((a,b)=>b[0]-a[0]).map(x=>x[1]),by};}
/** Live evaluation used on the bench and at the end. Colour is the pigment alone: no light, shadow or flakes in it. Those belong to the texture. */
export function evaluate(o,f){
  const a=analyse(f),hints=[],W={},S={};
  if(o.color){W.color=70;let d;
    if(o.color.labs){d=Math.min(...o.color.labs.map(l=>deltaE(a.bulkLab,l)));S.color=colorScore(d);if(d>SCALE[1][0])hints.push(['Màu chưa hợp với chủ đề lắm','The colour does not quite fit the theme']);}
    else{d=deltaE(a.bulkLab,o.color.lab);S.color=colorScore(d);hints.push(...colorHints(a.bulkLab,o.color.lab));}
    S.de=d;}
  const extra=!o.effect&&a.props.shimmer+a.props.metal;
  if(o.tex||o.effect||extra>.5){W.texture=30;const t=textureScore(a.props,o.tex);let s=t.s;hints.push(...t.h);
    if(o.effect){const e=o.effect,z=(k)=>near(Math.abs(a.props[k]-e[k]),e.free,45),c=near(Math.hypot(...a.glitter.map((v,i)=>v-e.rgb[i])),.22,.8),q=a.props.shimmer+a.props.metal<4?0:(z('shimmer')*.45+z('metal')*.3+c*.25);
      if(q<.97)hints.push(q<.15?['Thiếu nhũ khách yêu cầu','The sparkle is missing']:a.props.shimmer+a.props.metal<e.shimmer+e.metal?['Nhũ còn ít hoặc chưa đúng loại','Not enough sparkle, or the wrong kind']:['Nhũ hơi nhiều hoặc chưa đúng loại','Too much sparkle, or the wrong kind']);
      s=o.tex?s*.7+q*.3:q;}
    else if(extra>.5){s*=1-clamp(.1+extra/120);hints.push(['Khách không yêu cầu nhũ','No sparkle was asked for']);}
    S.texture=s;}
  let mult=1;for(const c of o.conds||[])if(!CONDS[c].ok(f,a)){mult*=.85;hints.push(['Chưa đúng điều kiện: '+CONDS[c].vi,'Condition missed: '+CONDS[c].en]);}
  if(o.form&&f.form!==o.form){mult*=.85;hints.push(['Sai dạng sản phẩm khách cần','Wrong product form']);}
  return{S,W,mult,hints,a};}
/** What the bench shows while mixing: only what this client asked for, before any painting. */
export function live(o,f){const e=evaluate(o,{...f,form:o.form||f.form});let t=0,w=0;for(const k in e.W){t+=e.W[k]*e.S[k];w+=e.W[k];}return{pct:100*(w?t/w:1)*e.mult,hints:e.hints,S:e.S,mult:e.mult};}
export function score(o,f){const e=evaluate(o,f);
  const tw=Object.values(e.W).reduce((a,b)=>a+b,0)||1;let t=0;for(const k in e.W)t+=e.S[k]*e.W[k];t=Object.keys(e.W).length?t/tw:1;
  const pct=100*t*e.mult,stars=pct>=95?5:pct>=85?4:pct>=70?3:pct>=50?2:1;
  return{pct,stars,parts:e.S,weights:Object.fromEntries(Object.entries(e.W).map(([k,v])=>[k,v/tw])),de:e.S.de,mult:e.mult,hints:e.hints,xp:Math.round(15+t*50+o.level*8)};}
/** Everything behind the marks, for the debug panel: both colours, how far apart they are and in which way, and the exact marks. */
export function inspect(o,tgt,f){const a=analyse(f),lab=tgt?labOf(tgt):o?.color?.lab;if(!lab)return null;const q=tgt?null:live(o,f),D=drift(a.bulkLab,lab);
  return{want:{hex:tgt?.hex||o.color.hex,lab},mine:{hex:linToHex(a.bulk),lab:a.bulkLab},...D,color:tgt?similarity(a.bulkLab,lab):100*q.S.color,texture:q?.S.texture==null?null:100*q.S.texture,total:tgt?similarity(a.bulkLab,lab):q.pct};}
