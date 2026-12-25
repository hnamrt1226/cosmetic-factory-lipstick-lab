// Client portraits: the original pictures, their lip masks, and a paintable lip layer that sits on top.
// Canvas layers, bottom to top: backdrop → untouched photo → lipstick film (cut by the mask) → room light → cursor.
import{MX,MY}from'../core/lips.js';import{Surface,vnoise}from'./surface.js';import{clamp,lerp,smooth}from'../core/color.js';
export const ZONE={x:282,y:574,w:236,h:172},UNIT=1.46; // face units per photo pixel
const DIR='assets/lipstudio/',pack={},imgs={},wait={};
const pic=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('image '+src));i.src=DIR+src;});
export async function loadPack(){const r=await fetch(DIR+'customers.json');if(!r.ok)throw new Error('customers.json');for(const c of await r.json())pack[c.id]=c;}
export const ready=id=>!!imgs[id];
/** Loads one client's portrait and mask, once. */
export function ensure(id){if(imgs[id])return Promise.resolve();return wait[id]||(wait[id]=(async()=>{const c=pack[id];if(!c)throw new Error('client '+id);const[face,mask]=await Promise.all([pic(c.face),pic(c.mask)]);imgs[id]={face,mask};})().finally(()=>delete wait[id]));}
/** Reads lipPath into three curves over x: upper edge, mouth line, lower edge (photo pixels). */
export function lipCurves(d){const subs=[];let p=null,cur=[0,0];const t=d.match(/[MCQZ]|-?[\d.]+/g);
  for(let i=0;i<t.length;){const k=t[i++],n={M:2,C:6,Q:4,Z:0}[k],a=t.slice(i,i+n).map(Number);i+=n;if(k==='M'){p=[a];subs.push(p);cur=a;continue;}if(k==='Z')continue;
    const s=cur;for(let j=1;j<=24;j++){const u=j/24,v=1-u;p.push([0,1].map(c=>k==='C'?v*v*v*s[c]+3*v*v*u*a[c]+3*v*u*u*a[2+c]+u*u*u*a[4+c]:v*v*s[c]+2*v*u*a[c]+u*u*a[2+c]));}cur=a.slice(-2);}
  const cut=q=>{let m=0;q.forEach((e,i)=>{if(e[0]>q[m][0]+1e-6)m=i;});return[q.slice(0,m+1),q.slice(m).reverse()];};const[top,mid]=cut(subs[0]),[bot]=cut(subs[1]);
  const at=q=>x=>{if(x<=q[0][0])return q[0][1];for(let i=1;i<q.length;i++)if(q[i][0]>=x){const[a,b]=[q[i-1],q[i]];return lerp(a[1],b[1],(x-a[0])/Math.max(1e-6,b[0]-a[0]));}return q.at(-1)[1];};
  return{x0:top[0][0],x1:top.at(-1)[0],y:top[0][1],top:at(top),mid:at(mid),bot:at(bot)};}
/** Where the photo sits in face units, so that every mouth lands on the same spot. */
export function place(c){const L=c._L||(c._L=lipCurves(c.lipPath));return{x:MX-(L.x0+L.x1)/2*UNIT,y:MY-L.y*UNIT,w:c.width*UNIT,h:c.height*UNIT,L};}
const lin=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});
function blur(a,w,W,H,r){const o=new Float32Array(a.length),n=new Float32Array(a.length),t=new Float32Array(a.length),u=new Float32Array(a.length);
  for(let j=0;j<H;j++){let s=0,k=0;for(let i=-r;i<W;i++){const A=j*W+i+r,B=j*W+i-r-1;if(i+r<W){s+=a[A]*w[A];k+=w[A];}if(i-r-1>=0){s-=a[B]*w[B];k-=w[B];}if(i>=0){t[j*W+i]=s;u[j*W+i]=k;}}}
  for(let i=0;i<W;i++){let s=0,k=0;for(let j=-r;j<H;j++){const A=(j+r)*W+i,B=(j-r-1)*W+i;if(j+r<H){s+=t[A];k+=u[A];}if(j-r-1>=0){s-=t[B];k-=u[B];}if(j>=0){o[j*W+i]=s;n[j*W+i]=k;}}}
  for(let i=0;i<o.length;i++)o[i]=n[i]>1e-3?o[i]/n[i]:0;return o;}
/** Distance of every pixel from the outside of the lips, in pixels (exact, both lips as one shape: the gap between them is not an edge). */
export function inside(mask,W,H){const n=W*H,g=new Float64Array(n),big=1e9;let top=H,bot=0;for(let i=0;i<W;i++){let a=-1,b=-1;for(let j=0;j<H;j++)if(mask[j*W+i]>.5){if(a<0)a=j;b=j;}if(a>=0){top=Math.min(top,a);bot=Math.max(bot,b);}for(let j=0;j<H;j++)g[j*W+i]=a>=0&&j>=a&&j<=b?big:0;}
  const run=(len,at)=>{const f=new Float64Array(len),v=new Int32Array(len),z=new Float64Array(len+1);for(let q=0;q<len;q++)f[q]=g[at(q)];let k=0;v[0]=0;z[0]=-Infinity;z[1]=Infinity;for(let q=1;q<len;q++){let s;for(;;){const p=v[k];s=(f[q]+q*q-f[p]-p*p)/(2*q-2*p);if(s<=z[k]&&k>0)k--;else break;}k++;v[k]=q;z[k]=s;z[k+1]=Infinity;}k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;g[at(q)]=(q-v[k])**2+f[v[k]];}};
  for(let i=0;i<W;i++)run(H,j=>j*W+i);for(let j=0;j<H;j++)run(W,i=>j*W+i);return{d:Float32Array.from(g,Math.sqrt),h:Math.max(1,bot-top+1)};}
/** Splits the real lips into natural colour, light, wrinkles and shine, so a film can go between them.
    px: photo pixels over ZONE at `scale`; mk: mask alpha at the same size. colour × light + shine = the original pixel. */
export function photoField(c,px,mk,scale){const W=Math.round(ZONE.w*scale),H=Math.round(ZONE.h*scale),n=W*H,F=()=>new Float32Array(n),P=place(c),L=P.L,hw=(L.x1-L.x0)/2*UNIT;
  const g={W,H,scale,x0:ZONE.x,y0:ZONE.y,alb:new Float32Array(n*3),light:new Float32Array(n*3),spec:F(),nx:F(),ny:F(),wr:F(),wx:F(),rim:F(),mask:F(),clip:F(),block:F(),alpha:F().fill(1),U:F(),V:F(),E:F().fill(-9),part:new Uint8Array(n),lips:true},Y=F(),z=F();
  for(let i=0;i<n;i++){const a=mk[i*4+3]/255;g.clip[i]=smooth(.04,.72,a);g.mask[i]=smooth(.02,.5,a);Y[i]=.2126*lin[px[i*4]]+.7152*lin[px[i*4+1]]+.0722*lin[px[i*4+2]];}
  for(let i=0;i<W;i++){const x=ZONE.x+(i+.5)/scale,qx=(x-P.x)/UNIT,u=(x-MX)/hw,a=Math.abs(u);if(a>1.1)continue;const t=P.y+L.top(qx)*UNIT,m=P.y+L.mid(qx)*UNIT,b=P.y+L.bot(qx)*UNIT,env=Math.pow(Math.max(0,1-a*a),.55);
    for(let j=0;j<H;j++){const k=j*W+i,y=ZONE.y+(j+.5)/scale,up=y<m;g.U[k]=u;const d=up?y-t:b-y;g.E[k]=Math.min(d*.85,(1-a)*hw*.9);const v=g.V[k]=clamp(d/Math.max(.5,up?m-t:b-m));if(g.mask[k]<.5||a>=1)continue;g.part[k]=up?1:2;
      z[k]=up?(m-t)*.46*Math.sin(Math.PI*Math.pow(v,.78)*.86)*env:(b-m)*.5*Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(v,.88)*.9)),.9)*env;}}
  // soft rim: distance to the outline in lip heights, stretched where the edge should fade more (corners, lower lip) and less at the two peaks
  {const{d,h}=inside(g.clip,W,H);for(let i=0;i<W;i++){const x=ZONE.x+(i+.5)/scale,a=Math.abs((x-MX)/hw),m=(P.y+L.mid((x-P.x)/UNIT)*UNIT-ZONE.y)*scale,up=1-.22*Math.exp(-(((a-.2)/.12)**2)),co=1+.5*smooth(.55,.95,a);
    for(let j=0;j<H;j++){const k=j*W+i;if(d[k]<=0)continue;const w=lerp(up,1.15,smooth(m-h*.08,m+h*.08,j))*co;g.rim[k]=Math.max(0,d[k]-.5)/(h*w)*(1+(vnoise(i/scale*.16,j/scale*.16)-.5)*.34+(vnoise(i/scale*.7,j/scale*.12+50)-.5)*.2);}}}
  const r=Math.round(6.5*scale),b0=blur(Y,g.mask,W,H,r),B=F(),hi=F();
  for(let i=0;i<n;i++){if(g.mask[i]<=0)continue;hi[i]=Math.max(0,Y[i]-b0[i]*1.12)*.85;B[i]=Y[i]-hi[i];}
  const b=blur(B,g.mask,W,H,r),v=[];for(let i=0;i<n;i+=5)if(g.mask[i]>.9)v.push(b[i]);v.sort((p,q)=>p-q);const ref=v[Math.floor(v.length*.72)]||.2;
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(g.mask[k]<=0)continue;const s=Math.max(.02,b[k]/ref),det=B[k]/Math.max(1e-4,b[k]),li=Math.max(.02,Math.sqrt(s)*det),x=ZONE.x+i/scale,y=ZONE.y+j/scale;g.spec[k]=hi[k];
    for(let q=0;q<3;q++){const c0=Math.max(.0015,lin[px[k*4+q]]-hi[k]);g.alb[k*3+q]=clamp(c0/li,0,.96);g.light[k*3+q]=c0/g.alb[k*3+q];}
    g.wr[k]=clamp((det-1)*2.4,-.6,.6)+(vnoise(g.U[k]*hw*.9+(g.part[k]===2?40:0),g.V[k]*1.8)-.5)*.35;
    const gx=clamp((z[k+1]-z[k-1])*.5*scale,-2.4,2.4),gy=clamp((z[k+W]-z[k-W])*.5*scale,-2.4,2.4),il=1/Math.sqrt((gx*gx+gy*gy)*.72+1);g.nx[k]=-gx*.85*il;g.ny[k]=-gy*.85*il;}
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(g.mask[k]>0)g.wx[k]=clamp((g.wr[k-1]-g.wr[k+1])*scale*.55,-.5,.5);}
  return g;}
/** An empty lipstick layer for one client. */
export function lipSurface(c,scale=2.5){const k=pack[c.id],m=imgs[c.id],P=place(k),W=Math.round(ZONE.w*scale),H=Math.round(ZONE.h*scale),get=i=>{const v=document.createElement('canvas');v.width=W;v.height=H;const x=v.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(i,(P.x-ZONE.x)*scale,(P.y-ZONE.y)*scale,P.w*scale,P.h*scale);return x.getImageData(0,0,W,H).data;};
  return new Surface(photoField(k,get(m.face),get(m.mask),scale));}
export const portrait=c=>({...place(pack[c.id]),img:imgs[c.id].face});
/** Camera that fills w×h with the photo, as close as possible to looking at height y. */
export function cover(P,w,h,y=500){const z=Math.max(w/P.w,h/P.h),hw=w/2/z,hh=h/2/z;return{x:clamp(MX,P.x+hw,P.x+P.w-hw),y:clamp(y,P.y+hh,P.y+P.h-hh),z};}
/** Photo, then the lipstick layer, through one shared camera {x,y,z}. The photo itself is never altered. */
export function drawFace(ctx,P,lipCv,cam,w,h,card){const z=cam.z,X=w/2-cam.x*z,Y=h/2-cam.y*z,r=[X+P.x*z,Y+P.y*z,P.w*z,P.h*z];ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(card){ctx.beginPath();ctx.roundRect(...r,18*z);ctx.save();ctx.shadowColor='rgba(120,60,80,.26)';ctx.shadowBlur=30;ctx.shadowOffsetY=10;ctx.fillStyle='#FBE8DC';ctx.fill();ctx.restore();ctx.clip();}
  ctx.drawImage(P.img,...r);if(lipCv)ctx.drawImage(lipCv,X+ZONE.x*z,Y+ZONE.y*z,ZONE.w*z,ZONE.h*z);ctx.restore();}
