// Client portraits: the original pictures, their lip masks, and a paintable lip layer that sits on top.
// Canvas layers, bottom to top: backdrop → untouched photo → lipstick film (cut by the mask) → room light → cursor.
import{MX,MY}from'../core/lips.js';import{Surface,vnoise}from'./surface.js';import{clamp,lerp,smooth}from'../core/color.js';import{blur,catchLight}from'./gloss.js';
/** The part of every face that can carry paint: all 30 mouths with a little room around them. */
export const ZONE={x:302,y:574,w:196,h:140},UNIT=1.46; // face units per photo pixel
/** Furthest the paint may ever fade out past the lip outline, in photo pixels. */
export const REACH=2.6;
const DIR='assets/lipstudio/',REV='?r=2',/* raise when a portrait changes, so no browser shows an old one with a new outline */pack={},imgs={},wait={};
const pic=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('image '+src));i.src=DIR+src+REV;});
export async function loadPack(){const r=await fetch(DIR+'customers.json',{cache:'no-cache'});if(!r.ok)throw new Error('customers.json');for(const c of await r.json())pack[c.id]=c;}
export const ready=id=>!!imgs[id];
/** Loads one client's portrait, once. The lip mask is worked out from that client's own lipPath, so it is sharp at any zoom. */
export function ensure(id){if(imgs[id])return Promise.resolve();return wait[id]||(wait[id]=(async()=>{const c=pack[id];if(!c)throw new Error('client '+id);const face=await pic(c.face);imgs[id]={face};})().finally(()=>delete wait[id]));}
/** Reads lipPath (one closed outline, corner to corner) and the mouth line into curves over x, in photo pixels. */
export function lipCurves(d,mouth){const read=d=>{let p=[],cur=[0,0];const t=d.match(/[MCQZ]|-?[\d.]+/g);for(let i=0;i<t.length;){const k=t[i++],n={M:2,C:6,Q:4,Z:0}[k],a=t.slice(i,i+n).map(Number);i+=n;if(k==='M'){p=[a];cur=a;continue;}if(k==='Z')continue;
    const s=cur;for(let j=1;j<=24;j++){const u=j/24,v=1-u;p.push([0,1].map(c=>k==='C'?v*v*v*s[c]+3*v*v*u*a[c]+3*v*u*u*a[2+c]+u*u*u*a[4+c]:v*v*s[c]+2*v*u*a[c]+u*u*a[2+c]));}cur=a.slice(-2);}return p;};
  const line=read(d),mid=read(mouth).reverse();let m=0;line.forEach((e,i)=>{if(e[0]>line[m][0]+1e-6)m=i;});const top=line.slice(0,m+1),bot=line.slice(m).reverse();
  const at=q=>x=>{if(x<=q[0][0])return q[0][1];for(let i=1;i<q.length;i++)if(q[i][0]>=x){const[a,b]=[q[i-1],q[i]];return lerp(a[1],b[1],(x-a[0])/Math.max(1e-6,b[0]-a[0]));}return q.at(-1)[1];};
  return{line,x0:top[0][0],x1:top.at(-1)[0],y:top[0][1],top:at(top),mid:at(mid),bot:at(bot)};}
/** Where the photo sits in face units, so that every mouth lands on the same spot. */
export function place(c){const L=c._L||(c._L=lipCurves(c.lipPath,c.mouth));return{x:MX-(L.x0+L.x1)/2*UNIT,y:MY-L.y*UNIT,w:c.width*UNIT,h:c.height*UNIT,L};}
const lin=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});
/** Distance of every pixel from the outside of the lips, in pixels (exact, both lips as one shape: the gap between them is not an edge). */
export function inside(mask,W,H){const n=W*H,g=new Float64Array(n),big=1e9;let top=H,bot=0;for(let i=0;i<W;i++){let a=-1,b=-1;for(let j=0;j<H;j++)if(mask[j*W+i]>.5){if(a<0)a=j;b=j;}if(a>=0){top=Math.min(top,a);bot=Math.max(bot,b);}for(let j=0;j<H;j++)g[j*W+i]=a>=0&&j>=a&&j<=b?big:0;}
  const run=(len,at)=>{const f=new Float64Array(len),v=new Int32Array(len),z=new Float64Array(len+1);for(let q=0;q<len;q++)f[q]=g[at(q)];let k=0;v[0]=0;z[0]=-Infinity;z[1]=Infinity;for(let q=1;q<len;q++){let s;for(;;){const p=v[k];s=(f[q]+q*q-f[p]-p*p)/(2*q-2*p);if(s<=z[k]&&k>0)k--;else break;}k++;v[k]=q;z[k]=s;z[k+1]=Infinity;}k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;g[at(q)]=(q-v[k])**2+f[v[k]];}};
  for(let i=0;i<W;i++)run(H,j=>j*W+i);for(let j=0;j<H;j++)run(W,i=>j*W+i);return{d:Float32Array.from(g,Math.sqrt),h:Math.max(1,bot-top+1)};}
/** Splits the real lips into natural colour, light, wrinkles and shine, so a film can go between them.
    px: photo pixels over ZONE at `scale`; colour × light + shine = the original pixel. */
export function photoField(c,px,scale){const W=Math.round(ZONE.w*scale),H=Math.round(ZONE.h*scale),n=W*H,F=()=>new Float32Array(n),P=place(c),L=P.L,hw=(L.x1-L.x0)/2*UNIT;
  const g={W,H,scale,x0:ZONE.x,y0:ZONE.y,alb:new Float32Array(n*3),light:new Float32Array(n*3),spec:F(),nx:F(),ny:F(),wr:F(),wx:F(),rim:F(),out:F().fill(99),mask:F(),near:new Uint8Array(n),clip:true,block:F(),alpha:F().fill(1),U:F(),V:F(),E:F().fill(-9),part:new Uint8Array(n),lips:true},Y=F(),z=F();
  for(let i=0;i<n;i++){Y[i]=.2126*lin[px[i*4]]+.7152*lin[px[i*4+1]]+.0722*lin[px[i*4+2]];}
  // the one and only lip mask: 0 on and inside the outline, outside it the exact distance in photo pixels
  const core=F(),k=scale*UNIT,ox=(P.x-ZONE.x)*scale,oy=(P.y-ZONE.y)*scale,R=Math.ceil(REACH*k)+1,q=L.line.map(p=>[p[0]*k+ox-.5,p[1]*k+oy-.5]);
  for(let i=0;i<q.length;i++){const[ax,ay]=q[i],[bx,by]=q[(i+1)%q.length],dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1e-9;for(let y=Math.max(0,Math.floor(Math.min(ay,by)-R));y<=Math.min(H-1,Math.max(ay,by)+R);y++)for(let x=Math.max(0,Math.floor(Math.min(ax,bx)-R));x<=Math.min(W-1,Math.max(ax,bx)+R);x++){const u=clamp(((x-ax)*dx+(y-ay)*dy)/l),e=Math.hypot(x-ax-u*dx,y-ay-u*dy)/k;if(e<g.out[y*W+x])g.out[y*W+x]=e;}}
  for(let i=0;i<W;i++){const x=(i+.5-ox)/k;if(x<L.x0||x>L.x1)continue;const a=L.top(x)*k+oy-.5,b=L.bot(x)*k+oy-.5;for(let j=Math.max(0,Math.ceil(a));j<=Math.min(H-1,b);j++){g.out[j*W+i]=0;core[j*W+i]=1;}}
  for(let i=0;i<n;i++)g.mask[i]=g.out[i]<REACH?1:0;
  for(let i=0;i<W;i++){const x=ZONE.x+(i+.5)/scale,qx=(x-P.x)/UNIT,u=(x-MX)/hw,a=Math.abs(u);if(a>1.1)continue;const t=P.y+L.top(qx)*UNIT,m=P.y+L.mid(qx)*UNIT,b=P.y+L.bot(qx)*UNIT,env=Math.pow(Math.max(0,1-a*a),.55);
    for(let j=0;j<H;j++){const k=j*W+i,y=ZONE.y+(j+.5)/scale,up=y<m;g.U[k]=u;const d=up?y-t:b-y;g.E[k]=Math.min(d*.85,(1-a)*hw*.9);const v=g.V[k]=clamp(d/Math.max(.5,up?m-t:b-m));g.near[k]=up?1:2;if(!core[k])continue;g.part[k]=up?1:2;
      z[k]=up?(m-t)*.46*Math.sin(Math.PI*Math.pow(v,.78)*.86)*env:(b-m)*.5*Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(v,.88)*.9)),.9)*env;}}
  // the build of this mouth, in photo pixels: how thick each lip is for its width, where the peaks of the bow sit, how full the sides are
  const cx=(L.x0+L.x1)/2,half=(L.x1-L.x0)/2,at=u=>cx+u*half,tall=x=>L.bot(x)-L.top(x);let pk=0;for(const s of[-1,1]){let b=1e9,w=0;for(let u=.04;u<.6;u+=.02){const y=L.top(at(s*u));if(y<b-.02){b=y;w=u;}}pk+=w/2;}
  g.build={up:(L.mid(at(-pk))-L.top(at(-pk))+L.mid(at(pk))-L.top(at(pk)))/2/half,lo:(L.bot(cx)-L.mid(cx))/half,peak:pk,side:(tall(at(-.5))+tall(at(.5)))/2/tall(cx),size:tall(cx)};
  // the soft rim follows the lip itself: narrow where the lip is thin (corners, thin mouths), wider along a full one
  g.soft=new Float32Array(W);for(let i=0;i<W;i++){const x=clamp((i+.5-ox)/k,L.x0,L.x1);g.soft[i]=clamp(.55+.45*tall(x)/38,.55,1.25);}
  const own=(L.y*7.3+half*3.1+g.build.lo*50)%60,deep=Math.pow(clamp(g.build.size/39,.6,1.8),-.3);
  // for the Gradient look only: depth inside the outline in lip heights
  {const{d,h}=inside(core,W,H);for(let i=0;i<W;i++){const x=ZONE.x+(i+.5)/scale,a=Math.abs((x-MX)/hw),m=(P.y+L.mid((x-P.x)/UNIT)*UNIT-ZONE.y)*scale,up=1-.22*Math.exp(-(((a-.2)/.12)**2)),co=1+.5*smooth(.55,.95,a);
    for(let j=0;j<H;j++){const k=j*W+i;if(d[k]<=0)continue;const w=lerp(up,1.15,smooth(m-h*.08,m+h*.08,j))*co;g.rim[k]=Math.max(0,d[k]-.5)/(h*w)*(1+(vnoise(i/scale*.16+own,j/scale*.16)-.5)*.34+(vnoise(i/scale*.7+own,j/scale*.12+50)-.5)*.2)*deep;}}}
  const r=Math.round(6.5*scale),b0=blur(Y,core,W,H,r),B=F(),hi=F();
  for(let i=0;i<n;i++){if(g.mask[i]<=0)continue;hi[i]=Math.min(Math.max(0,Y[i]-b0[i]*1.12)*.85,.9*Math.min(lin[px[i*4]],lin[px[i*4+1]],lin[px[i*4+2]]));B[i]=Y[i]-hi[i];}
  const b=blur(B,core,W,H,r),v=[];for(let i=0;i<n;i+=5)if(core[i])v.push(b[i]);v.sort((p,q)=>p-q);const ref=v[Math.floor(v.length*.72)]||.2;
  // Two natural colours: when the upper lip is far darker than shade alone explains, the rest is pigment. A film hides pigment, so it must not count as shadow.
  let tone=1,even=0,calm=1;{const s=[0,0,0],m=[0,0,0];let q=0,q2=0,n2=0;for(let i=0;i<n;i++){const p=g.part[i];if(!p||Math.abs(g.U[i])>.7||g.V[i]<.2||g.V[i]>.8)continue;s[p]+=Math.sqrt(Math.max(1e-4,b[i]));m[p]++;const e=B[i]/Math.max(1e-4,b[i])-1;q+=e;q2+=e*e;n2++;}
    const r=s[1]/(m[1]||1)/(s[2]/(m[2]||1)||1),sd=Math.sqrt(Math.max(0,q2/(n2||1)-(q/(n2||1))**2));even=1-smooth(.695,.72,r);tone=1+even*((.83/r)**2-1);calm=clamp(.115/Math.max(.02,sd),.5,1);g.build.two=r;g.build.lines=sd;}
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(g.mask[k]<=0)continue;let s=Math.max(.02,b[k]/ref);if(even>0){if(g.near[k]===1)s*=lerp(1,tone,smooth(1,.72,g.V[k]));s=lerp(s,Math.pow(s,.6),even);}const det=B[k]/Math.max(1e-4,b[k]),li=Math.max(.02,Math.sqrt(s)*det),x=ZONE.x+i/scale,y=ZONE.y+j/scale;g.spec[k]=hi[k];
    for(let q=0;q<3;q++){const c0=Math.max(.0015,lin[px[k*4+q]]-hi[k]);g.alb[k*3+q]=clamp(c0/li,0,.96);g.light[k*3+q]=c0/g.alb[k*3+q];}
    g.wr[k]=clamp((det-1)*2.4*calm,-.6,.6)+(vnoise(g.U[k]*hw*.9+(g.part[k]===2?40:0),g.V[k]*1.8)-.5)*.35;
    const gx=clamp((z[k+1]-z[k-1])*.5*scale,-2.4,2.4),gy=clamp((z[k+W]-z[k-W])*.5*scale,-2.4,2.4),il=1/Math.sqrt((gx*gx+gy*gy)*.72+1);g.nx[k]=-gx*.85*il;g.ny[k]=-gy*.85*il;}
  // shape and shadow only: the light is levelled so that its average over the lips is one. A film then shows its own colour, not a darker one.
  {let s=0,m=0;for(let k=0;k<n;k++)if(core[k]&&g.alb[k*3+1]>0){s+=g.light[k*3+1];m++;}const q=m?s/m:1;for(let k=0;k<n;k++)if(g.mask[k]>0)for(let c=0;c<3;c++){const v=Math.min(.96,g.alb[k*3+c]*q),l=g.alb[k*3+c]*g.light[k*3+c];g.alb[k*3+c]=v;g.light[k*3+c]=v>0?l/v:0;}}
  // the lip surface simply carries on through the soft fringe, so the shine never breaks along the outline
  {const ok=core.slice(),get=[g.nx,g.ny,g.wr];for(let k=W;k<n-W;k++)if(core[k]&&!(core[k-1]&&core[k+1]&&core[k-W]&&core[k+W]))ok[k]=0;
    for(let t=0;t<R+3;t++){const add=[];for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(ok[k]||g.mask[k]<=0)continue;let c=0;const s=[0,0,0];for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const q=k+b*W+a;if(ok[q]){c++;for(let z=0;z<3;z++)s[z]+=get[z][q];}}if(c)add.push(k,s[0]/c,s[1]/c,s[2]/c);}
      if(!add.length)break;for(let q=0;q<add.length;q+=4){const k=add[q];ok[k]=1;g.nx[k]=add[q+1];g.ny[k]=add[q+2];g.wr[k]=add[q+3];}}}
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(g.mask[k]>0)g.wx[k]=clamp((g.wr[k-1]-g.wr[k+1])*scale*.55,-.5,.5);}
  return catchLight(g,B);}
/** How finely the lips are painted. Decided once per device by a short calculation: slower phones get slightly fewer dots, so the brush keeps up. */
let fine=0;export function detail(){if(fine)return fine;const K='lipstick-lab-detail';try{fine=+localStorage.getItem(K)||0;}catch{}if(fine)return fine;let s=0;const run=()=>{const t=performance.now();for(let i=0;i<6e4;i++)s+=vnoise(i*.13,i*.07);return performance.now()-t;};run();run();const t=Math.min(run(),run(),run());fine=s&&t>9?2.1:t>5?2.5:3;try{localStorage.setItem(K,fine);}catch{}return fine;}
// The maps of a mouth take long to work out and never change, so the last ones are kept; a helper thread prepares the next client's while the player is mixing.
const fields=new Map(),keep=(k,g)=>{fields.delete(k);fields.set(k,g);while(fields.size>2)fields.delete(fields.keys().next().value);return g;};let busy='';
export function warm(id){const s=detail(),k=id+'@'+s;if(fields.has(k)||busy||!imgs[id]||typeof Worker==='undefined')return;try{const w=new Worker(new URL('./field-worker.js',import.meta.url),{type:'module'}),c=pack[id],end=()=>{busy='';w.terminate();},px=pixels(c,s);busy=k;w.onmessage=e=>{end();if(!fields.has(k))keep(k,e.data);};w.onerror=end;w.postMessage({c:{lipPath:c.lipPath,mouth:c.mouth,width:c.width,height:c.height},px,s},[px.buffer]);}catch{busy='';}}
const pixels=(k,scale)=>{const m=imgs[k.id],P=place(k),W=Math.round(ZONE.w*scale),H=Math.round(ZONE.h*scale),get=i=>{const v=document.createElement('canvas');v.width=W;v.height=H;const x=v.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(i,(P.x-ZONE.x)*scale,(P.y-ZONE.y)*scale,P.w*scale,P.h*scale);return x.getImageData(0,0,W,H).data;};return get(m.face);};
/** An empty lipstick layer for one client. */
export function lipSurface(c,scale=detail()){const k=pack[c.id],q=c.id+'@'+scale,g=fields.get(q)||photoField(k,pixels(k,scale),scale);if(scale===fine)keep(q,g);return new Surface(g);}
export const portrait=c=>({...place(pack[c.id]),img:imgs[c.id].face});
/** Camera that fills w×h with the photo, as close as possible to looking at height y. */
export function cover(P,w,h,y=500){const z=Math.max(w/P.w,h/P.h),hw=w/2/z,hh=h/2/z;return{x:clamp(MX,P.x+hw,P.x+P.w-hw),y:clamp(y,P.y+hh,P.y+P.h-hh),z};}
/** Photo, then the lipstick layer, through one shared camera {x,y,z}. The photo itself is never altered. */
export function drawFace(ctx,P,lipCv,cam,w,h,card){const z=cam.z,X=w/2-cam.x*z,Y=h/2-cam.y*z,r=[X+P.x*z,Y+P.y*z,P.w*z,P.h*z];ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(card){ctx.beginPath();ctx.roundRect(...r,18*z);ctx.save();ctx.shadowColor='rgba(120,60,80,.26)';ctx.shadowBlur=30;ctx.shadowOffsetY=10;ctx.fillStyle='#FBE8DC';ctx.fill();ctx.restore();ctx.clip();}
  ctx.drawImage(P.img,...r);if(lipCv)ctx.drawImage(lipCv,X+ZONE.x*z,Y+ZONE.y*z,ZONE.w*z,ZONE.h*z);ctx.restore();}
