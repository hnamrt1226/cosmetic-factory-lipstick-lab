// Paintable surface: skin, lips or card with a per-pixel film of real mixed cosmetics.
// A film stores how strongly it hides (S), the absorption of its colour (K = S × k/s of the reference colour) and its thickness.
// Its colour is always the reference colour of the formula; the bare lip only shows through by the share the film leaves open.
import{over}from'../core/mixing.js';
import{clamp,lerp,smooth,toGam,linToLab,deltaE}from'../core/color.js';
import{analyse,baseShare}from'../core/formula.js';
import{styleAt}from'../core/lips.js';import{shine}from'./gloss.js';
/** Planes: absorption rgb, hiding, thickness, gloss, wetness, stain (hiding that stays after a light wipe), edge width, powder, juice (gel depth), smoothing, sheerness; from SH on only used once something sparkles. */
export const CH=19,BASE=13,K=0,S=3,M=4,G=5,WT=6,ST=7,FE=8,VL=9,JU=10,SM=11,TR=12,SH=13,MT=14,GC=15,SZ=18;
const GAM=Uint8ClampedArray.from({length:4097},(_,i)=>Math.round(255*toGam(i/4096))),g8=v=>GAM[v<=0?0:v>=1?4096:v*4096+.5|0];
export const LIGHTS={day:{vi:'Ánh sáng ngày',en:'Daylight',t:[1,1,1],s:1,o:null},warm:{vi:'Đèn vàng',en:'Warm light',t:[1.06,.93,.76],s:.9},cool:{vi:'Đèn trắng lạnh',en:'Cool light',t:[.92,.98,1.08],s:1.05},sunset:{vi:'Hoàng hôn',en:'Sunset',t:[1.12,.82,.66],s:1.1},flash:{vi:'Đèn flash',en:'Camera flash',t:[1.13,1.12,1.12],s:1.9}};
export const TOOLS={ // r in face units
bullet:{r:10,hard:.5,flow:1.05,streak:.14,flat:.72},brush:{r:6.5,hard:.62,flow:.75,streak:.5},doe:{r:8.5,hard:.4,flow:1.1,streak:.08},finger:{r:12,hard:.12,flow:.5,streak:.15,smudge:.35},
blend:{r:14,smudge:.8,blur:.5},swab:{r:5.5,erase:.42},pad:{r:17,erase:.8},liner:{r:2.5,hard:.8,flow:.85,streak:.2}};
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
export function vnoise(x,y){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,a=f*f*(3-2*f),b=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b);}
/** How the rim of the lips looks: full cover up to the outline, then a short fade outward (in photo pixels). Only Gradient fades inward.
    It is shared by every mouth on screen: style, and a softness of 0–1 (.5 = as designed). */
export const EDGE={style:'natural',soft:.5};
export const EDGES={defined:['Rõ','Defined',.35],natural:['Tự nhiên','Natural',1],soft:['Tán mờ','Soft blur',1.7],gradient:['Loang','Gradient',0]};
const RIM={matte:.065,creamy:.08,gloss:.065,jelly:.095,water:.14,milky:.085};
/** Width of the soft rim as a share of the height of the mouth. Blends by ratio; blurring textures (velvet, mousse) spread more. */
export const featherOf=f=>{let s=0,t=0;for(const[k,w]of baseShare(f)){s+=(RIM[k]??.08)*w;t+=w;}return(t?s/t:.08)+.0022*Math.max(0,analyse(f).props.blur-45);};
/** What each base brings to the look of the film: powder flattens light and fills fine lines, juice is clear and lets light through.
    A mixture gets exactly its proportions: 70% gloss and 30% matte is 70% of one and 30% of the other. */
const POWDER={matte:1,mud:1,velvet:.95,mousse:.85,satin:.4,creamy:.3,butter:.35,milky:.3,balm:.1},JUICE={jelly:1,gel:.85,water:.3,oil:.5,gloss:.55,milky:.2,balm:.35},
/** How far the film levels the lip lines, and how much of the lip shows through a coat. */
LEVEL={matte:.55,velvet:.9,mousse:.9,mud:.7,creamy:.6,satin:.65,butter:.7,milky:.92,water:.15,gel:.7,jelly:1,gloss:.85,oil:.8,balm:.6},SHEER={water:.75,gloss:1,oil:1,balm:.5,gel:.3,jelly:0,milky:.1};
export function feelOf(f){const o=[0,0,0,0];for(const[k,w]of baseShare(f))[POWDER,JUICE,LEVEL,SHEER].forEach((T,i)=>o[i]+=(T[k]||0)*w);return o;}
/** One coat of a formula, as film constants. */
export function paintOf(f){const a=analyse(f),p=a.props,[vl,ju,sm,tr]=feelOf(f);return{vl,ju,sm,tr,K:a.bands.K,S:a.bands.S,g:p.gloss/100,sh:p.shimmer/100,mt:p.metal/100,gc:a.glitter,sz:a.size,multi:a.multi,app:a.app,cov:p.coverage/100,fe:featherOf(f)};}
const TILE=40;
/** Distance between two touches of a tool, as a share of its radius. */
export const GAP=T=>T.blur?.5:T.erase?.3:.26;
export class Surface{
  /** geo: {W,H,scale,x0,y0, alb,light(3), spec,nx,ny,wr,mask,block,alpha,U,V,part,E, lips:bool} */
  constructor(geo){Object.assign(this,geo);const n=this.n=this.W*this.H;this.f=Array.from({length:CH},()=>new Float32Array(n));this.img=typeof ImageData!=='undefined'?new ImageData(this.W,this.H):{data:new Uint8ClampedArray(n*4)};
    if(typeof document!=='undefined'){this.cv=document.createElement('canvas');this.cv.width=this.W;this.cv.height=this.H;this.cx=this.cv.getContext('2d');}
    this.dirty=[0,0,this.W-1,this.H-1];this.undoS=[];this.redoS=[];this.assist=true;this.guide=null; // clip: transparent layer over a photo, cut once by its own lip outline; guide: optional thickness map while painting
    this.L=[-.34,-.52];this.lit=LIGHTS.day;this.tilt=0;this.nc=BASE;}
  /** Glitter costs six more planes, so they only join in when a formula has some. */
  use(p){if(this.nc<CH&&p&&[p,...(p.streaks||[])].some(q=>q.sh>.004||q.mt>.004))this.nc=CH;}
  get fl(){return this._fl||(this.makeFlakes(),this._fl);}
  makeFlakes(){const n=this.n,W=this.W;this._fl=[2.1,5.2].map((c,s)=>{const b=new Uint8Array(n),t=new Uint8Array(n),p=new Uint8Array(n);for(let j=0;j<this.H;j++)for(let i=0;i<W;i++){const cx=Math.floor(i/c),cy=Math.floor(j/c),ox=(cx+.5+(hash(cx+s*91,cy)-.5)*.5)*c,oy=(cy+.5+(hash(cx,cy+s*57)-.5)*.5)*c,r=c*(s?.26+.24*hash(cx+5,cy+9):.34),d=Math.max(Math.abs(i+.5-ox)*.9+Math.abs(j+.5-oy)*.4,Math.abs(j+.5-oy)),k=j*W+i;b[k]=255*clamp((r-d)/.8+.5);t[k]=255*hash(cx+17,cy+s*3+31);p[k]=255*hash(cx+3,cy+77);}return{b,t,p};});}
  mark(x0,y0,x1,y1){x0=clamp(x0|0,0,this.W-1);y0=clamp(y0|0,0,this.H-1);x1=clamp(Math.ceil(x1),0,this.W-1);y1=clamp(Math.ceil(y1),0,this.H-1);const d=this.dirty;this.dirty=d?[Math.min(d[0],x0),Math.min(d[1],y0),Math.max(d[2],x1),Math.max(d[3],y1)]:[x0,y0,x1,y1];this.rect=this.rect?[Math.min(this.rect[0],x0),Math.min(this.rect[1],y0),Math.max(this.rect[2],x1),Math.max(this.rect[3],y1)]:[x0,y0,x1,y1];}
  // ---- undo ----
  begin(){this.act=new Map();this.undoS.push(this.act);this.redoS=[];this.rect=null;let s=0;for(let i=this.undoS.length-1;i>=0;i--){s+=this.undoS[i].size*TILE*TILE*4*this.nc;if(s>6.5e7||this.undoS.length-i>50){this.undoS.splice(0,i+1);break;}}}
  grab(tx,ty){const x=tx*TILE,y=ty*TILE,w=Math.min(TILE,this.W-x),h=Math.min(TILE,this.H-y);return{tx,ty,d:this.f.slice(0,this.nc).map(a=>{const o=new Float32Array(w*h);for(let j=0;j<h;j++)o.set(a.subarray((y+j)*this.W+x,(y+j)*this.W+x+w),j*w);return o;})};}
  touch(x0,y0,x1,y1){if(!this.act)return;const C=Math.ceil(this.W/TILE);for(let ty=Math.max(0,Math.floor(y0/TILE));ty<=Math.min(this.H-1,y1)/TILE;ty++)for(let tx=Math.max(0,Math.floor(x0/TILE));tx<=Math.min(this.W-1,x1)/TILE;tx++){const k=ty*C+tx;if(!this.act.has(k))this.act.set(k,this.grab(tx,ty));}}
  swap(a){const o=new Map();for(const[k,t]of a){o.set(k,this.grab(t.tx,t.ty));const x=t.tx*TILE,y=t.ty*TILE,w=Math.min(TILE,this.W-x),h=Math.min(TILE,this.H-y);this.f.forEach((a,c)=>{const s=t.d[c];for(let j=0;j<h;j++){const q=(y+j)*this.W+x;if(s)a.set(s.subarray(j*w,j*w+w),q);else if(c<this.nc)a.fill(0,q,q+w);}});this.mark(x,y,x+w,y+h);}this.act=null;this.wetR=null;this.damp=true;return o;}
  undo(){const a=this.undoS.pop();if(!a)return false;this.redoS.push(this.swap(a));return true;}
  redo(){const a=this.redoS.pop();if(!a)return false;this.undoS.push(this.swap(a));return true;}
  clear(rec=true){if(rec){this.begin();this.touch(0,0,this.W,this.H);}for(const a of this.f)a.fill(0);this.mark(0,0,this.W,this.H);}
  get empty(){const m=this.f[M];for(let i=0;i<m.length;i+=3)if(m[i]>.02)return false;return true;}
  // ---- brush engine (x,y in face units) ----
  deposit(i,dm,p){const f=this.f;f[0][i]+=p.K[0]*dm;f[1][i]+=p.K[1]*dm;f[2][i]+=p.K[2]*dm;f[S][i]+=p.S*dm;f[ST][i]+=p.S*p.app.hold*.42*dm;f[M][i]+=dm;f[G][i]+=p.g*dm;f[WT][i]+=dm;f[FE][i]+=(p.fe??.08)*dm;f[VL][i]+=(p.vl||0)*dm;f[JU][i]+=(p.ju||0)*dm;f[SM][i]+=(p.sm||0)*dm;f[TR][i]+=(p.tr||0)*dm;
    if(this.nc>BASE){const s=p.sh*dm;f[SH][i]+=s;f[MT][i]+=p.mt*dm;f[SZ][i]+=p.sz*s;f[GC][i]+=p.gc[0]*s;f[GC+1][i]+=p.gc[1]*s;f[GC+2][i]+=p.gc[2]*s;}}
  stroke(x0,y0,x1,y1,tool,o,paint){const T=TOOLS[tool],r=T.r*(o.size??1)*(1+(paint&&!T.erase&&!T.blur?paint.app.creep*.25:0)),L=Math.hypot(x1-x0,y1-y0),sp=Math.max(.35,r*GAP(T)),n=Math.max(1,Math.ceil(L/sp));const s=this.scale,R=r*s+3;if(!T.erase)this.use(paint);
    this.touch((Math.min(x0,x1)-this.x0)*s-R-4,(Math.min(y0,y1)-this.y0)*s-R-4,(Math.max(x0,x1)-this.x0)*s+R+4,(Math.max(y0,y1)-this.y0)*s+R+4);this.dir=L>.01?[(x1-x0)/L,(y1-y0)/L]:this.dir||[1,0];
    for(let i=1;i<=n;i++){const t=i/n,x=lerp(x0,x1,t),y=lerp(y0,y1,t);this.run=(this.run||0)+L/n;this.dab(x,y,r,T,o,paint,[(x1-x0)/n,(y1-y0)/n]);}
    this.wet=performance?.now?.()||0;if(paint&&!T.erase){this.creep=paint.app.creep;this.damp=true;}}
  startStroke(tool){this.begin();this.run=0;this.seed=Math.random()*99;}
  dab(x,y,r,T,o,p,d){
    const s=this.scale,cx=(x-this.x0)*s,cy=(y-this.y0)*s,R=r*s,W=this.W,f=this.f,x0=Math.max(0,Math.floor(cx-R)),x1=Math.min(W-1,Math.ceil(cx+R)),y0=Math.max(0,Math.floor(cy-R)),y1=Math.min(this.H-1,Math.ceil(cy+R));if(x1<x0||y1<y0)return;
    const press=o.press??.6,amt=o.amount??1,[ux,uy]=this.dir,hard=clamp((o.hard??T.hard??.4)*(p?1.25-p.app.edge*.75:1),.03,.95),load=p?clamp(1.15-this.run/(T===TOOLS.doe?420:300),.3,1):1;
    if(T.erase){for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const q=Math.hypot(i-cx,j-cy)/R;if(q>=1)continue;const k=j*W+i,e=clamp(T.erase*(.35+press)*clamp((1-q)*2.2)),st=e*(T.erase>.6?.9:.28),a=1-e;const S0=f[S][k];if(S0<=0)continue;let s1=f[ST][k]*(1-st);const s2=Math.max(S0*a,s1),z=s2<.012?0:s2/S0;if(!z)s1=0;f[ST][k]=s1;for(let c=0;c<=S;c++)f[c][k]*=z;const y=f[M][k]*a<.012||!z?0:a;for(let c=M;c<this.nc;c++)if(c!==ST)f[c][k]*=y;}this.mark(x0,y0,x1,y1);return;}
    if(T.smudge){const w=x1-x0+1,h=y1-y0+1,dx=d[0]*s,dy=d[1]*s,n=w*h,A=this.sm?.n>=n?this.sm:(this.sm={n,t:new Float32Array(n),at:new Int32Array(n),from:new Int32Array(n),fx:new Float32Array(n),fy:new Float32Array(n),w:new Float32Array(n),b:new Float32Array(n)}),{t:tmp,at,from,fx,fy}=A,wt=A.w,wb=A.b,str=1-Math.pow(1-Math.min(.95,T.smudge*(o.blend??.7)*(.5+press*.8)),T.blur?1.67:1),B=Math.max(1,Math.round(R*.16)),bl=(T.blur||0)*(o.blend??.7)*.8,asst=this.assist,mask=this.mask,block=this.block,fm=f[S];let c=0,any=false;
      // where each pixel takes its paint from is the same for every plane, so it is worked out once
      for(let j=0;j<h;j++){const sy=clamp(j-dy,0,h-1.01),b0=sy|0;for(let i=0;i<w;i++){const X=x0+i,Y=y0+j,q2=((X-cx)**2+(Y-cy)**2)/(R*R),k=Y*W+X;if(fm[k]>0)any=true;if(q2>=1||block[k]>.5)continue;const g=(1-q2)*(asst?mask[k]:1);if(g<=0)continue;const sx=clamp(i-dx,0,w-1.01),a0=sx|0;at[c]=k;from[c]=b0*w+a0;fx[c]=sx-a0;fy[c]=sy-b0;wt[c]=clamp(str*g);wb[c]=i>=B&&j>=B&&i<w-B&&j<h-B?clamp(bl*g):0;c++;}}
      if(any)for(let ch=0;ch<this.nc;ch++){if(ch===WT)continue;const a=f[ch],ks=ch===ST?.5:1;for(let j=0;j<h;j++){const r0=(y0+j)*W+x0;tmp.set(a.subarray(r0,r0+w),j*w);}
        for(let i=0;i<c;i++){const k=at[i],z=from[i],u=fx[i],v=fy[i],cur=a[k];let nv=(tmp[z]*(1-u)+tmp[z+1]*u)*(1-v)+(tmp[z+w]*(1-u)+tmp[z+w+1]*u)*v;nv=cur+(nv-cur)*wt[i]*ks;
          if(wb[i]>0){const e=(k/W|0)-y0,q=e*w+k-(y0+e)*W-x0;let sm=0,nn=0;if(!asst||mask[k-B]>=.2){sm+=tmp[q-B];nn++;}if(!asst||mask[k+B]>=.2){sm+=tmp[q+B];nn++;}if(!asst||mask[k-B*W]>=.2){sm+=tmp[q-B*w];nn++;}if(!asst||mask[k+B*W]>=.2){sm+=tmp[q+B*w];nn++;}if(nn)nv+=(sm/nn-nv)*wb[i]*ks;}
          a[k]=nv;}}
      if(!T.flow){if(any)this.mark(x0,y0,x1,y1);return;}}
    if(!p)return;const gd=this.guide,base=T.flow*p.app.flow*amt*(.35+press*1.1)*load*.36*GAP(T)/.2,max=p.app.max;const fl=T.flat||1;
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const k=j*W+i;if(this.block[k]>.5||this.alpha[k]<.5)continue;let dx=i-cx,dy=j-cy;const al=dx*ux+dy*uy,pe=-dx*uy+dy*ux,q=Math.sqrt((al/fl)**2+pe*pe)/R;if(q>=1)continue;
      let w=clamp((1-q)/(1-hard+.04));w=w*w*(3-2*w);if(this.assist)w*=this.mask[k];if(w<=.002)continue;
      const st=T.streak*(.35+p.app.grain);if(st>.045){const nn=vnoise(pe*.55+this.seed*7,al*.03+this.run*.05);w*=1-st*nn*.9;}
      if(p.app.grain>.05)w*=1-p.app.grain*.22*clamp(.5-this.wr[k]*1.2+(hash(i,j)-.5)*.6);
      const cap=gd?Math.min(max,gd[k]*1.02):max;if(cap<.01)continue;const room=1-f[M][k]/cap;if(room<=0)continue;let dm=base*w*room;if(p.streaks){const z=smooth(.35,.65,vnoise(i*.05/s*2.4+pe*.02,j*.16/s*2.4+7));this.deposit(k,dm*(1-z),p.streaks[0]);this.deposit(k,dm*z,p.streaks[1]);}else this.deposit(k,dm,p);}
    this.mark(x0,y0,x1,y1);}
  /** Liquids creep outward for a moment after the stroke. Returns true while something is still changing. */
  tick(dt=16){if(!this.wetR&&this.rect&&this.creep>.12&&this.act){this.wetR=this.rect;this.wetN=Math.round(2+this.creep*3);this.touch(this.rect[0]-4,this.rect[1]-4,this.rect[2]+4,this.rect[3]+4);this.rect=null;}
    let busy=false;if(this.wetR){const[x0,y0,x1,y1]=this.wetR,W=this.W,k=Math.min(.24,this.creep*.3),X0=Math.max(1,x0-2),Y0=Math.max(1,y0-2),X1=Math.min(W-2,x1+2),Y1=Math.min(this.H-2,y1+2);const b=this.block,m=this.mask,as=this.assist,ok=i=>b[i]<.5&&(!as||m[i]>.3);
      // which neighbours exchange paint is the same for every plane: right (1), below (2). Bare spots next to bare spots are left out
      const F=this.f,ms=F[M],ss=F[S],n9=(X1-X0+1)*(Y1-Y0+1),at=this.tk?.length>=n9?this.tk:(this.tk=new Int32Array(n9));let n=0;for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){const i=y*W+x;if(ms[i]+ss[i]+ms[i+1]+ss[i+1]+ms[i+W]+ss[i+W]<=1e-5||!ok(i))continue;const q=(ok(i+1)?1:0)|(ok(i+W)?2:0);if(q)at[n++]=i*4+q;}
      for(let c=0;c<this.nc;c++){if(c===WT||c===SZ)continue;const a=F[c];for(let z=0;z<n;z++){const v=at[z],i=v>>2;if(v&1){const d=(a[i]-a[i+1])*k;a[i]-=d;a[i+1]+=d;}if(v&2){const d=(a[i]-a[i+W])*k;a[i]-=d;a[i+W]+=d;}}}
      const r=this.rect;this.mark(X0,Y0,X1,Y1);this.rect=r;if(--this.wetN<=0)this.wetR=null;busy=true;}
    return busy;}
  /** Wetness fades: matte and stain formulas lose their wet look. */
  dry(k=.93){if(!this.damp)return false;const w=this.f[WT],W=this.W;let x0=1e9,x1=-1,y0=1e9,y1=-1;for(let i=0;i<w.length;i++)if(w[i]>.004){w[i]=w[i]<.08?0:w[i]*k;const x=i%W,y=i/W|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y;}if(x1<0)return this.damp=false;const r=this.rect;this.mark(x0,y0,x1,y1);this.rect=r;return true;}
  // ---- shading ----
  /** ms: stop after about this long and go on with the rest next time, so that no single frame gets stuck. */
  render(bare=false,to=null,ms=0){const clip=this.clip,gA=this.gA,gB=this.gB,gC=this.gC,gD=this.gD,gE=this.gE,gS=this.soft,D=to?[0,0,this.W-1,this.H-1]:this.dirty&&[...this.dirty];if(!D)return this.cv;if(!to)this.dirty=null;const stop=ms&&clip&&!to?performance.now()+ms:0,o=to||this.img.data,W=this.W,f=this.f,lt=this.lit,[lx,ly]=this.L,cx=lx*.62,cy=ly*.62,tl=this.tilt,[F0,F1]=this.nc>BASE?this.fl:[],big=this.lips?1:.7,rim=this.rim,out=this.out,ew=(EDGES[EDGE.style]||EDGES.natural)[2],es=.5+EDGE.soft;
    for(let y=D[1];y<=D[3];y++){if(stop&&(y-D[1])%8===7&&performance.now()>stop){this.dirty=[D[0],y,D[2],D[3]];D[3]=y-1;break;}for(let x=D[0];x<=D[2];x++){const i=y*W+x,p=i*4,al=this.alpha[i];if(al<=0){o[p+3]=0;continue;}const m=bare?0:f[M][i];let st=bare?0:f[S][i];if(clip&&(m<=0&&st<=0||st<=.004&&out[i]>0)){o[p+3]=0;continue;}const nx=this.nx[i],ny=this.ny[i],wr=this.wr[i];let r,g,b;const a0=this.alb[i*3],a1=this.alb[i*3+1],a2=this.alb[i*3+2];let cut=1,veil=0,l0=this.light[i*3],l1=this.light[i*3+1],l2=this.light[i*3+2],sp=this.spec[i];
      if(st>.004){const im=m>.001?1/m:0;
        // cover depends on the distance to the lip outline only, so more coats never harden the edge again
        if(rim){if(!ew){const t=clamp(rim[i]/(.42*(.45+es*.55)));cut=Math.pow(t*t*(3-2*t),.8);}else if(out[i]>0){const w=Math.min(2.4,ew*es*clamp((im?f[FE][i]*im:.08)/.08,.8,1.4)*(gS?gS[x]:1));cut=1-smooth(0,w,out[i]);}}const sp0=sp;
        let gl=f[G][i]*im,sh=F0?f[SH][i]*im:0,mt=F0?f[MT][i]*im:0;const pres=clamp(m*2.2);let vl=f[VL][i]*im*pres,ju=f[JU][i]*im*pres,wet=clamp(f[WT][i]*im)*(1-gl)*.3*ju;gl=clamp(gl+wet);const fill=pres*gl,body=smooth(.05,1.05,m),sm0=f[SM][i]*im*body;let sm=sm0;
        // sheer films let more of the lip through; blurring ones (velvet, tint) also thin out toward the outline, on the lip itself
        // a tint is a dye: it soaks in evenly instead of drying in the lip lines, stays a little wet, and is only gently paler toward the outline
        const clear=f[TR][i]*im,dye=gA?smooth(.2,.75,clear)*(1-clamp(ju*1.6))*(1-smooth(.5,.8,gl))*pres:0,wq=1-.8*dye;if(dye>.01){gl+=dye*.22;sm+=(1-sm)*.62*dye;}if(gA){const fe=smooth(.088,.135,f[FE][i]*im),d=rim?rim[i]:this.V[i]*.4;const th=1-fe*(.62-.26*dye)*(1-smooth(0,.20+.16*clear,d));st*=(1-.44*clear)*th;vl*=clamp(1.6*th-.6);}
        const q0=1/st,k0=f[0][i]*q0,k1=f[1][i]*q0,k2=f[2][i]*q0,open=Math.exp(-st*(1+wr*.35*(1-gl)*wq));r=1+k0-Math.sqrt(k0*k0+2*k0);g=1+k1-Math.sqrt(k1*k1+2*k1);b=1+k2-Math.sqrt(k2*k2+2*k2);r+=(a0-r)*open;g+=(a1-g)*open;b+=(a2-b)*open;
        let tw=.20*(1-gl)*pres*(1-.8*vl)-.16*fill,ev=0;if(gA){const k=smooth(.76,.92,this.V[i]);tw=lerp(.10*(1-sm)*pres,.2*pres,k);ev=Math.max(sm*.7,dye*.8)*(1-k);}const tx=(1+wr*tw*wq+(gE?gE[i]*pres*(.34-.24*sm)*wq:0))/(1+(gD?(gD[i]-1)*ev:0)); // a film fills the lip lines, but the line between the lips keeps its own shadow
        l0*=tx;l1*=tx;l2*=tx;
        // powder evens out the light and the shine of the bare lip; the shadow between the lips stays
        if(vl>.01){const q=vl*(l1>1?.62:.42*smooth(.45,.8,l1));l0+=(1-l0)*q;l1+=(1-l1)*q;l2+=(1-l2)*q;}
        const nq=nx+this.wx[i]*.55*(1-fill*.72),nr=ny,hx=nq-cx,hy=nr-cy,d2=hx*hx+hy*hy;
        if(gA){// lips: three soft reflections taken from this very mouth; the ceiling keeps them clear of pure white
          const A=gA[i],deep=clamp(.62*ju+.38*gl*gl)*body,w=.86*(1-Math.exp(-shine(A,gB[i],gC[i],gl,sm,gE[i])*body/.86));sp=lerp(sp,w,pres);veil=pres*cut*.55;
          // depth of a clear layer: rounder light and shade, and colour that looks richer where the layer is thick. Hue stays
          const q=1+pres*(.05*(1-vl)*A+.10*gl*(A-.35))+deep*.42*(A-.42);l0*=q;l1*=q;l2*=q;
          if(deep>.02){const y=.2126*r+.7152*g+.0722*b,k=1+.22*deep;r=Math.max(r*.3,y+(r-y)*k);g=Math.max(g*.3,y+(g-y)*k);b=Math.max(b*.3,y+(b-y)*k);}}
        else{// flat samples: one blurred window
          const e=lerp(.36,.12,gl*gl),win=smooth(e,-e,Math.max(Math.abs(hx)-.19*big,Math.abs(hy)-.085*big)),halo=Math.exp(-d2*lerp(5,16,gl));sp=lerp(sp,win*Math.pow(gl,2.1)*.55+halo*(.05*gl*gl+.012*(1-vl))+(this.clip?sp*gl*1.3:0),pres);}
        if(mt>.02){const an=Math.exp(-d2*7)*1.25+Math.exp(-((nq+cx)**2+(nr+cy)**2)*11)*.35,k=mt*pres*cut;r*=1+k*(an*1.5-.30);g*=1+k*(an*1.45-.30);b*=1+k*(an*1.45-.30);sp+=k*an*.16;}
        if(sh>.01){const sr=Math.max(f[SH][i],1e-5),sz=clamp(f[SZ][i]/sr);for(let q=0;q<2;q++){const F=q?F1:F0,wq=q?smooth(.3,.75,sz):1-smooth(.45,.95,sz);if(wq<=0||!F.b[i])continue;const dens=sh*pres*cut*(q?.62:.5);if(F.t[i]/255>dens)continue;const ph=F.p[i]/255*6.283,gn=Math.pow(Math.abs(Math.cos(ph+nq*5+nr*4+tl)),5),k=F.b[i]/255*wq*(.16+1.05*gn)*(.45+.55*gl);let c0=f[GC][i]/sr,c1=f[GC+1][i]/sr,c2=f[GC+2][i]/sr;
            if(c0>.97&&c1>.97&&c2>.97){const z=ph+nq*3+tl;c0=.6+.4*Math.sin(z);c1=.6+.4*Math.sin(z+2.1);c2=.6+.4*Math.sin(z+4.2);}r+=c0*k*.85;g+=c1*k*.85;b+=c2*k*.85;}}
        if(cut<1){sp=lerp(sp0,sp,cut);const Y=.2126*r+.7152*g+.0722*b,q=.12*(1-cut);r+=(Y-r)*q;g+=(Y-g)*q;b+=(Y-b)*q;}
      }else{r=a0;g=a1;b=a2;}
      if(this.lips&&this.E[i]>0){const c=Math.min(1,this.light[i*3+1]*1.25);sp*=c*c*c;}sp*=lt.s;r*=l0;g*=l1;b*=l2;
      // shine fills only the room each channel has left, so a pale or vivid shade keeps its hue inside the highlight
      o[p]=g8((r+sp*(1-veil*Math.min(1,r)))*lt.t[0]);o[p+1]=g8((g+sp*(1-veil*Math.min(1,g)))*lt.t[1]);o[p+2]=g8((b+sp*(1-veil*Math.min(1,b)))*lt.t[2]);o[p+3]=255*(clip?clamp((m+st)*40)*cut:al);}}
    if(this.lips){const E=this.edges||(this.edges=this.findEdges()),t=[];for(const i of E){const p=i*4,u=p-W*4,d=p+W*4;for(let c=0;c<3;c++)t.push((o[p+c]*2+o[u+c]+o[d+c])/4);}E.forEach((i,k)=>{const x=i%W,y=i/W|0;if(x<D[0]||x>D[2]||y<D[1]||y>D[3])return;for(let c=0;c<3;c++)this.aa===0?0:o[i*4+c]=t[k*3+c];});}
    if(!to&&this.cx)this.cx.putImageData(this.img,0,0,D[0],D[1],D[2]-D[0]+1,D[3]-D[1]+1);return this.cv;}
  findEdges(){const r=[],P=this.part,W=this.W;for(let y=1;y<this.H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if((P[i]===3)!==(P[i-W]===3)||(P[i]===3)!==(P[i+W]===3))r.push(i);}return r;}
  bareCanvas(){const c=document.createElement('canvas');c.width=this.W;c.height=this.H;const im=new ImageData(this.W,this.H);this.render(true,im.data);c.getContext('2d').putImageData(im,0,0);return c;}
  setLight(id){this.lit=LIGHTS[id]||LIGHTS.day;this.lightId=id;this.dirty=[0,0,this.W-1,this.H-1];}
  // ---- styles, auto apply, measurement ----
  styleMap(style){const o={},r=new Float32Array(this.n);for(let i=0;i<this.n;i++){if(this.alpha[i]<.5)continue;o.u=this.U[i];o.v=this.V[i];o.part=this.part[i]||(this.mask[i]>0&&this.near?this.near[i]:0);o.e=this.E[i];r[i]=styleAt(style,o);}return r;}
  fill(style,paint,amount=1,k=1){this.use(paint);const t=this.styleMap(style),f=this.f;for(let i=0;i<this.n;i++){const q=t[i]*amount*k;if(q>.004&&this.block[i]<.5)this.deposit(i,q*(this.clip?this.mask[i]:1)*(1+(vnoise(i%this.W*.12,(i/this.W|0)*.05)-.5)*.10),paint);}this.f[WT].fill(0);this.dirty=[0,0,this.W-1,this.H-1];}
  /** Average film colour (no lighting, no highlights) in patches across the lips, against a target product. */
  measure(style,targetPaint){const t=this.styleMap(style),f=this.f,W=this.W,ref=.62;let sT=0,sC=0,up=[0,0],lo=[0,0],dif=0,nL=0,out=0,cor=0,mean=0,m2=0,nn=0;const tol=style==='overlined'||style==='blurred'?6:2.2,P=new Map();
    for(let i=0;i<this.n;i++){const m=f[M][i],pt=this.part[i];if(pt===3||this.alpha[i]<.5)continue;const c=clamp(m/ref),T=t[i];
      if(pt===0){if(!this.clip&&this.E[i]<-tol&&c>.12){out+=c;if(Math.abs(this.U[i])>.82)cor+=c;}continue;}
      const h=Math.min(c,T);sT+=T;sC+=h;if(pt===1){up[0]+=h;up[1]+=T;}else{lo[0]+=h;lo[1]+=T;}dif+=Math.abs((style==='full'||style==='overlined'?c:clamp(m/.95))-T);nL++;if(T>.8){mean+=Math.min(m,2.2);m2+=Math.min(m,2.2)**2;nn++;}
      if(targetPaint&&T>.35&&m>.05){const k=pt*1000+Math.floor((this.U[i]+1)*5)*10+Math.floor(this.V[i]*2.99);let q=P.get(k);if(!q)P.set(k,q={n:0,a:[0,0,0],b:[[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0]]});q.n++;for(let z=0;z<3;z++){const g=this.alb[i*3+z];q.a[z]+=over(f[K+z][i],f[S][i],g);[.7,1,1.35,1.8,2.3].forEach((w,j)=>q.b[j][z]+=over(targetPaint.K[z]*w*T,targetPaint.S*w*T,g));}}}
    mean/=nn||1;const sd=Math.sqrt(Math.max(0,m2/(nn||1)-mean*mean)),r={cover:sC/(sT||1),upper:up[0]/(up[1]||1),lower:lo[0]/(lo[1]||1),style:clamp(1-dif/(nL||1)*1.25),smear:out/(sT||1),corners:out?cor/out:0,even:['full','overlined'].includes(style)?clamp(1.08-sd/(mean||1)):1};
    if(targetPaint){let best=99,bl=null;const A=[...P.values()],N=A.reduce((s,q)=>s+q.n,0)||1,avg=(k)=>linToLab([0,1,2].map(z=>A.reduce((s,q)=>s+(k<0?q.a[z]:q.b[k][z]),0)/N));for(let j=0;j<5;j++){let e=0;for(const q of A)e+=deltaE(linToLab(q.a.map(v=>v/q.n)),linToLab(q.b[j].map(v=>v/q.n)))*q.n;e/=N;if(e<best){best=e;bl=j;}}
      r.colorDE=A.length?best:40;r.meanLab=avg(-1);r.targetLab=avg(bl??1);}
    return r;}
  serialize(){let r=[this.W,this.H,0,0];const m=this.f[M],q=this.f[ST];for(let i=0;i<this.n;i++)if(m[i]>.01||q[i]>.01){const x=i%this.W,y=i/this.W|0;r=[Math.min(r[0],x),Math.min(r[1],y),Math.max(r[2],x),Math.max(r[3],y)];}if(r[2]<=r[0])return null;const w=r[2]-r[0]+1,h=r[3]-r[1]+1;return{W:this.W,H:this.H,r,d:this.f.slice(0,this.nc).map(a=>{const o=new Float32Array(w*h);for(let j=0;j<h;j++)o.set(a.subarray((r[1]+j)*this.W+r[0],(r[1]+j)*this.W+r[0]+w),j*w);return o;})};}
  load(s){if(!s||s.W!==this.W||s.H!==this.H)return;const[x,y,X]=s.r,w=X-x+1;if(s.d.length>BASE)this.nc=CH;this.damp=true;s.d.forEach((a,c)=>{for(let j=0;j*w<a.length;j++)this.f[c].set(a.subarray(j*w,j*w+w),(y+j)*this.W+x);});this.dirty=[0,0,this.W-1,this.H-1];}
}
