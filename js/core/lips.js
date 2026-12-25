// Lip geometry: every client has her own contour, cupid bow, corners and mouth opening.
import{clamp,smooth}from'./color.js';
export const MX=400,MY=656;
export class LipGeo{
  constructor(l){this.l=l;}
  /** all curves in face units, y down, u = -1..1 */
  curves(u){const l=this.l,a=Math.min(1,Math.abs(u)),lift=-(l.curve+7)*Math.pow(a,2.3)*1.4;
    let up;if(a<l.p)up=1-l.bow*(1+Math.cos(Math.PI*a/l.p))/2;else{const t=(a-l.p)/(1-l.p);up=Math.pow(Math.max(0,Math.cos(t*Math.PI/2)),1.12)*(1-.10*Math.sin(t*Math.PI));}
    const lo=Math.pow(Math.max(0,1-Math.pow(a,2.15)),.95),mid=2.6*Math.exp(-((a/.17)**2))+1.2*Math.exp(-(((a-.45)/.25)**2))+lift,g=l.gap*Math.max(0,1-(a/.74)**2);
    return{top:lift-l.up*up,mt:mid-g*.55,mb:mid+g,bot:lift+l.lo*lo};}
  /** → {part:1 upper,2 lower,3 opening,0 skin; u,v; m: soft mask; e: signed distance to the lip edge (inside +)} */
  at(x,y,o={}){const dx=x-MX,dy=y-MY,u=dx/this.l.hw,a=Math.abs(u),c=this.curves(clamp(u,-1,1));const s=(this._s||(this._s=this.slopes()));const i=Math.min(99,Math.floor(a*100));
    let e;if(a>=1){const cy=c.top;e=-Math.hypot((a-1)*this.l.hw,dy-cy);o.part=0;o.v=0;}
    else if(dy<(c.mt+c.mb)/2){const d=(dy-c.top)*s[0][i];e=Math.min(d,(1-a)*this.l.hw*.9);o.part=d>0?(dy>c.mt?3:1):0;o.v=clamp((dy-c.top)/Math.max(.5,c.mt-c.top));}
    else{const d=(c.bot-dy)*s[1][i];e=Math.min(d,(1-a)*this.l.hw*.9);o.part=d>0?(dy<c.mb?3:2):0;o.v=clamp((c.bot-dy)/Math.max(.5,c.bot-c.mb));}
    o.u=u;o.e=e;o.mid=dy<(c.mt+c.mb)/2?c.mt-dy:dy-c.mb;o.gapw=c.mb-c.mt;return o;}
  slopes(){const r=[[],[]];for(let i=0;i<100;i++){const u=i/100,A=this.curves(u),B=this.curves(Math.min(1,u+.01)),k=.01*this.l.hw;r[0].push(1/Math.hypot(1,(B.top-A.top)/k));r[1].push(1/Math.hypot(1,(B.bot-A.bot)/k));}return r;}
  path(ctx,off=0){const N=40,p=[];for(let i=0;i<=N;i++){const u=i/N*2-1,c=this.curves(u);p.push([MX+u*(this.l.hw+off),MY+c.top-off*(1-u*u)]);}for(let i=N;i>=0;i--){const u=i/N*2-1,c=this.curves(u);p.push([MX+u*(this.l.hw+off),MY+c.bot+off*(1-u*u)]);}ctx.beginPath();p.forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));ctx.closePath();}
}
/** Target thickness (0..1) of each lip style at a lip coordinate. d = distance outside the lip line. */
export function styleAt(style,o){const a=Math.abs(o.u),v=o.v,inn=v*(1-smooth(.55,1.02,a)*.75);
  if(o.part===3)return 0;if(o.part===0){if(style==='overlined')return clamp(1-(-o.e)/3.2)*.95;if(style==='blurred')return clamp(1-(-o.e)/4)*.35;return 0;}
  switch(style){case'inner':return smooth(.22,.8,inn);case'gradient':return .16+.84*smooth(.18,.85,inn);case'ombre':return .30+.70*smooth(.25,.80,inn);case'blurred':return .25+.75*smooth(0,.42,Math.min(v*1.1,(1-a)*2.6));case'glossy':return .62+.38*smooth(.75,.2,a)*smooth(.1,.55,v);default:return smooth(-.02,.06,Math.min(v,(1-a)*2));}}
