// Deterministic scoring: colour 45, texture 45, application 10. Only requested criteria count,
// and the remaining weights are rescaled so 100% is always reachable.
import{deltaE,clamp}from'./color.js';
import{analyse}from'./formula.js';
import{CONDS}from'./orders.js';
/** Expert mode halves every tolerance. Normal play forgives what an eye can hardly see. */
export const RULES={expert:false};
export const colorScore=(d,free=0)=>{d=Math.max(0,d-(RULES.expert?Math.max(free/2,.4):Math.max(free,1.6)));return Math.pow(clamp(1-d/24),1.3);};
export const similarity=(a,b)=>Math.round(colorScore(deltaE(a,b))*1000)/10;
export function colorHints(me,t){const h=[],dL=me[0]-t[0],C=l=>Math.hypot(l[1],l[2]),dC=C(me)-C(t),d=deltaE(me,t);if(d<(RULES.expert?.4:1.6))return h;
  let dh=(Math.atan2(me[2],me[1])-Math.atan2(t[2],t[1]))*180/Math.PI;if(dh>180)dh-=360;if(dh<-180)dh+=360;const arc=dh*Math.PI/180*Math.sqrt(C(me)*C(t));
  const warm=Math.cos(Math.atan2(t[2],t[1])-.6)>0,h0=[];
  if(Math.abs(dL)>1.2)h0.push([Math.abs(dL),dL<0?['Màu hơi tối','A bit too dark']:['Màu hơi sáng','A bit too light']]);
  if(Math.abs(dC)>2)h0.push([Math.abs(dC)*.6,dC>0?['Màu quá rực','Too vivid']:['Màu hơi xỉn','A bit dull']]);
  if(Math.abs(dh)>65&&C(me)>12&&C(t)>12)h0.push([999,['Khác hẳn tông màu khách muốn','A different colour family altogether']]);else if(Math.abs(arc)>1.5)h0.push([Math.abs(arc)*.8,warm?(arc<0?['Hơi quá hồng, thiếu sắc ấm','Too pink, needs warmth']:['Hơi quá cam, thiếu sắc hồng','Too orange, needs pink']):(arc<0?['Hơi lệch về xanh','Leaning too green or blue']:['Hơi lệch về tím đỏ','Leaning too purple'])]);
  return h0.sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]);}
const TH={gloss:[['Chưa đủ bóng','Not shiny enough'],['Quá bóng','Too shiny']],coverage:[['Quá trong, cần che phủ hơn','Too sheer'],['Quá đục, cần trong hơn','Too opaque']],visc:[['Chất son hơi lỏng','A bit thin'],['Chất son hơi đặc','A bit thick']],blur:[['Chưa đủ mịn','Not blurred enough'],['Viền quá mờ, cần sắc nét hơn','Too blurred']],stain:[['Lưu màu chưa đủ','Does not stain enough'],['Bám màu quá nhiều','Stains too much']]};
export function textureScore(p,tex){const h=[],by={};if(!tex)return{s:1,h,by};let s=0;
  for(const k of tex.keys){let e;if(tex.range){const[a,b]=tex.range[k];e=p[k]<a?p[k]-a:p[k]>b?p[k]-b:0;}else{const d=p[k]-tex.props[k];e=Math.sign(d)*Math.max(0,Math.abs(d)-tex.free*(RULES.expert?.5:1));}
    const v=clamp(1-Math.abs(e)/42);by[k]=v;s+=v;if(v<.985)h.push([Math.abs(e),TH[k][e<0?0:1]]);}
  return{s:Math.pow(s/tex.keys.length,1.35),h:h.sort((a,b)=>b[0]-a[0]).map(x=>x[1]),by};}
/** Live evaluation used on the bench and at the end. applied = measured lip data, if any. */
export function evaluate(o,f,applied){
  const a=analyse(f),hints=[],W={},S={};
  if(o.color){W.color=45;let d;
    if(o.applied){d=applied?.colorDE!=null?Math.max(0,applied.colorDE-1.2):deltaE(a.bulkLab,o.color.lab);S.color=colorScore(d);if(S.color<.985)hints.push(...colorHints(applied?.meanLab||a.bulkLab,applied?.targetLab||o.color.lab));}
    else if(o.color.labs){d=Math.min(...o.color.labs.map(l=>deltaE(a.bulkLab,l)));S.color=colorScore(d,o.color.free);if(S.color<.985)hints.push(['Màu chưa hợp với chủ đề lắm','The colour does not quite fit the theme']);}
    else{d=deltaE(a.bulkLab,o.color.lab);S.color=colorScore(d,o.color.free);if(S.color<.985)hints.push(...colorHints(a.bulkLab,o.color.lab));}
    S.de=d;}
  if(o.tex||o.effect){W.texture=45;const t=textureScore(a.props,o.tex);let s=t.s;hints.push(...t.h);
    if(o.effect){const e=o.effect,z=(k)=>clamp(1-Math.max(0,Math.abs(a.props[k]-e[k])-e.free)/45),c=clamp(1-Math.max(0,Math.hypot(...a.glitter.map((v,i)=>v-e.rgb[i]))-.22)/.8),q=a.props.shimmer+a.props.metal<4?0:(z('shimmer')*.45+z('metal')*.3+c*.25);
      if(q<.97)hints.push(q<.15?['Thiếu nhũ khách yêu cầu','The sparkle is missing']:a.props.shimmer+a.props.metal<e.shimmer+e.metal?['Nhũ còn ít hoặc chưa đúng loại','Not enough sparkle, or the wrong kind']:['Nhũ hơi nhiều hoặc chưa đúng loại','Too much sparkle, or the wrong kind']);
      s=o.tex?s*.7+q*.3:q;}
    S.texture=s;}
  let mult=1;for(const c of o.conds||[])if(!CONDS[c].ok(f,a)){mult*=.85;hints.push(['Chưa đúng điều kiện: '+CONDS[c].vi,'Condition missed: '+CONDS[c].en]);}
  if(o.form&&f.form!==o.form){mult*=.85;hints.push(['Sai dạng sản phẩm khách cần','Wrong product form']);}
  return{S,W,mult,hints,a};}
/** What the bench shows while mixing: only what this client asked for, before any painting. */
export function live(o,f,applied){const e=evaluate(o,{...f,form:o.form||f.form},applied);let t=0,w=0;for(const k in e.W){t+=e.W[k]*e.S[k];w+=e.W[k];}return{pct:Math.round((w?t/w:1)*e.mult*1000)/10,hints:e.hints,S:e.S,mult:e.mult};}
export function applyScore(o,p){const h=[],cov=clamp((p.cover-.25)/.62),sty=clamp((p.style-.45)/.38),sm=clamp(1-Math.max(0,p.smear-.015)/.18),ev=clamp((p.even-.35)/.35);
  if(cov<.97)h.push(p.upper<p.lower-.08?['Môi trên chưa được tô hết','The upper lip is not fully covered']:p.lower<p.upper-.08?['Môi dưới chưa được tô hết','The lower lip is not fully covered']:['Còn vùng môi chưa có son','Some of the lip is bare']);
  if(sm<.98)h.push(p.corners>.4?['Vùng khóe môi bị lem','Smudged at the corners']:['Son lem ra ngoài viền môi','Lipstick outside the lip line']);
  if(sty<.97)h.push(['ombre','gradient','blurred'].includes(o.style)?['Màu chuyển chưa đủ mềm','The fade is not soft enough']:['Chưa giống kiểu tô khách muốn','Not quite the requested lip style']);
  if(ev<.95&&sty>=.97)h.push(['Lớp son chưa đều','The layer is a little patchy']);
  return{s:cov*.4+sty*.3+sm*.2+ev*.1,h};}
export function score(o,f,applied){const e=evaluate(o,f,applied),ap=applyScore(o,applied);e.W.apply=10;e.S.apply=ap.s;
  const tw=Object.values(e.W).reduce((a,b)=>a+b,0);let t=0;for(const k in e.W)t+=e.S[k]*e.W[k]/tw;
  const pct=Math.round(t*e.mult*1000)/10,stars=pct>=95?5:pct>=85?4:pct>=70?3:pct>=50?2:1;
  return{pct,stars,parts:e.S,weights:Object.fromEntries(Object.entries(e.W).map(([k,v])=>[k,v/tw])),de:e.S.de,mult:e.mult,hints:[...e.hints,...ap.h],xp:Math.round(15+t*50+o.level*8)};}
