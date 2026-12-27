// Colour maths: sRGB, XYZ, Lab, HSL, CIEDE2000. No DOM.
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const toLin=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
export const toGam=c=>c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055;
export function hexToRgb(h){h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}
export const rgbToHex=r=>'#'+r.map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,'0')).join('').toUpperCase();
export const hexToLin=h=>hexToRgb(h).map(v=>toLin(v/255));
export const linToRgb=l=>l.map(v=>toGam(clamp(v))*255);
export const linToHex=l=>rgbToHex(linToRgb(l));
export function linToXyz([r,g,b]){return[.4124564*r+.3575761*g+.1804375*b,.2126729*r+.7151522*g+.072175*b,.0193339*r+.119192*g+.9503041*b];}
export function xyzToLin([x,y,z]){return[3.2404542*x-1.5371385*y-.4985314*z,-.969266*x+1.8760108*y+.041556*z,.0556434*x-.2040259*y+1.0572252*z];}
const WX=.9504700,WZ=1.0888300,f=t=>t>.008856452?Math.cbrt(t):7.787037*t+16/116;
export function linToLab(l){const[x,y,z]=linToXyz(l),a=f(x/WX),b=f(y),c=f(z/WZ);return[116*b-16,500*(a-b),200*(b-c)];}
export function labToLin([L,a,b]){const y=(L+16)/116,g=t=>t>6/29?t*t*t:3*(6/29)**2*(t-4/29);return xyzToLin([WX*g(y+a/500),g(y),WZ*g(y-b/200)]);}
export const hexToLab=h=>linToLab(hexToLin(h));
export function rgbToHsl([r,g,b]){r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2;let h=0;
  if(d){h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;h*=60;}
  return[Math.round(h),Math.round(d?d/(1-Math.abs(2*l-1))*100:0),Math.round(l*100)];}
export function deltaE(A,B){
  const[L1,a1,b1]=A,[L2,a2,b2]=B,R=Math.PI/180,C1=Math.hypot(a1,b1),C2=Math.hypot(a2,b2),Cm=(C1+C2)/2,
  c7=Cm**7,G=.5*(1-Math.sqrt(c7/(c7+25**7))),A1=a1*(1+G),A2=a2*(1+G),D1=Math.hypot(A1,b1),D2=Math.hypot(A2,b2);
  const h=(x,y)=>x===0&&y===0?0:(Math.atan2(y,x)/R+360)%360,h1=h(A1,b1),h2=h(A2,b2);
  const dL=L2-L1,dC=D2-D1;let dh=0;
  if(D1*D2){dh=h2-h1;if(dh>180)dh-=360;else if(dh<-180)dh+=360;}
  const dH=2*Math.sqrt(D1*D2)*Math.sin(dh*R/2),Lm=(L1+L2)/2,Dm=(D1+D2)/2;
  let hm=h1+h2;if(D1*D2){if(Math.abs(h1-h2)>180)hm+=hm<360?360:-360;hm/=2;}
  const T=1-.17*Math.cos((hm-30)*R)+.24*Math.cos(2*hm*R)+.32*Math.cos((3*hm+6)*R)-.2*Math.cos((4*hm-63)*R),
  d7=Dm**7,Rc=2*Math.sqrt(d7/(d7+25**7)),Sl=1+.015*(Lm-50)**2/Math.sqrt(20+(Lm-50)**2),Sc=1+.045*Dm,Sh=1+.015*Dm*T,
  Rt=-Math.sin(2*30*Math.exp(-(((hm-275)/25)**2))*R)*Rc;
  return Math.sqrt((dL/Sl)**2+(dC/Sc)**2+(dH/Sh)**2+Rt*(dC/Sc)*(dH/Sh));}
/** Seeded PRNG (mulberry32): the same seed always gives the same sequence. */
export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
