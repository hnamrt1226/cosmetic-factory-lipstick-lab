// Paintable surface: skin, lips or card with a per-pixel film of real mixed cosmetics.
// Film stores absorbed/scattered light (K,S) and thickness, so layers, blending and undertone are physical.
import{film}from'../core/mixing.js';
import{clamp,lerp,smooth,toGam,linToLab,deltaE}from'../core/color.js';
import{analyse,baseShare}from'../core/formula.js';
import{styleAt}from'../core/lips.js';
export const CH=19,FE=18,K=0,S=3,M=6,G=7,SH=8,MT=9,GC=10,SZ=13,WT=14,Q=15;
export const LIGHTS={day:{vi:'Ánh sáng ngày',en:'Daylight',t:[1,1,1],s:1,o:null},warm:{vi:'Đèn vàng',en:'Warm light',t:[1.06,.93,.76],s:.9},cool:{vi:'Đèn trắng lạnh',en:'Cool light',t:[.92,.98,1.08],s:1.05},sunset:{vi:'Hoàng hôn',en:'Sunset',t:[1.12,.82,.66],s:1.1},flash:{vi:'Đèn flash',en:'Camera flash',t:[1.13,1.12,1.12],s:1.9}};
export const TOOLS={ // r in face units
bullet:{r:10,hard:.62,flow:1,streak:.45,flat:.72},brush:{r:6.5,hard:.62,flow:.75,streak:.5},doe:{r:8.5,hard:.4,flow:1.1,streak:.08},finger:{r:12,hard:.12,flow:.5,streak:.15,smudge:.35},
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
/** One coat of a formula, as film constants. */
export function paintOf(f){const a=analyse(f),p=a.props;return{K:a.bands.K,S:a.bands.S,g:p.gloss/100,sh:p.shimmer/100,mt:p.metal/100,gc:a.glitter,sz:a.size,multi:a.multi,app:a.app,cov:p.coverage/100,fe:featherOf(f)};}
const TILE=40;
export class Surface{
  /** geo: {W,H,scale,x0,y0, alb,light(3), spec,nx,ny,wr,mask,block,alpha,U,V,part,E, lips:bool} */
  constructor(geo){Object.assign(this,geo);const n=this.n=this.W*this.H;this.f=Array.from({length:CH},()=>new Float32Array(n));this.img=typeof ImageData!=='undefined'?new ImageData(this.W,this.H):{data:new Uint8ClampedArray(n*4)};
    if(typeof document!=='undefined'){this.cv=document.createElement('canvas');this.cv.width=this.W;this.cv.height=this.H;this.cx=this.cv.getContext('2d');}
    this.dirty=[0,0,this.W-1,this.H-1];this.undoS=[];this.redoS=[];this.assist=true;this.guide=null; // clip: transparent layer over a photo, cut once by its own lip outline; guide: optional thickness map while painting
    this.L=[-.34,-.52];this.lit=LIGHTS.day;this.tilt=0;this.makeFlakes();}
  makeFlakes(){const n=this.n,W=this.W;this.fl=[2.1,5.2].map((c,s)=>{const b=new Uint8Array(n),t=new Uint8Array(n),p=new Uint8Array(n);for(let j=0;j<this.H;j++)for(let i=0;i<W;i++){const cx=Math.floor(i/c),cy=Math.floor(j/c),ox=(cx+.5+(hash(cx+s*91,cy)-.5)*.5)*c,oy=(cy+.5+(hash(cx,cy+s*57)-.5)*.5)*c,r=c*(s?.26+.24*hash(cx+5,cy+9):.34),d=Math.max(Math.abs(i+.5-ox)*.9+Math.abs(j+.5-oy)*.4,Math.abs(j+.5-oy)),k=j*W+i;b[k]=255*clamp((r-d)/.8+.5);t[k]=255*hash(cx+17,cy+s*3+31);p[k]=255*hash(cx+3,cy+77);}return{b,t,p};});}
  mark(x0,y0,x1,y1){x0=clamp(x0|0,0,this.W-1);y0=clamp(y0|0,0,this.H-1);x1=clamp(Math.ceil(x1),0,this.W-1);y1=clamp(Math.ceil(y1),0,this.H-1);const d=this.dirty;this.dirty=d?[Math.min(d[0],x0),Math.min(d[1],y0),Math.max(d[2],x1),Math.max(d[3],y1)]:[x0,y0,x1,y1];this.rect=this.rect?[Math.min(this.rect[0],x0),Math.min(this.rect[1],y0),Math.max(this.rect[2],x1),Math.max(this.rect[3],y1)]:[x0,y0,x1,y1];}
  // ---- undo ----
  begin(){this.act=new Map();this.undoS.push(this.act);this.redoS=[];this.rect=null;let s=0;for(let i=this.undoS.length-1;i>=0;i--){s+=this.undoS[i].size*TILE*TILE*4*CH;if(s>6.5e7||this.undoS.length-i>50){this.undoS.splice(0,i+1);break;}}}
  grab(tx,ty){const x=tx*TILE,y=ty*TILE,w=Math.min(TILE,this.W-x),h=Math.min(TILE,this.H-y);return{tx,ty,d:this.f.map(a=>{const o=new Float32Array(w*h);for(let j=0;j<h;j++)o.set(a.subarray((y+j)*this.W+x,(y+j)*this.W+x+w),j*w);return o;})};}
  touch(x0,y0,x1,y1){if(!this.act)return;const C=Math.ceil(this.W/TILE);for(let ty=Math.max(0,Math.floor(y0/TILE));ty<=Math.min(this.H-1,y1)/TILE;ty++)for(let tx=Math.max(0,Math.floor(x0/TILE));tx<=Math.min(this.W-1,x1)/TILE;tx++){const k=ty*C+tx;if(!this.act.has(k))this.act.set(k,this.grab(tx,ty));}}
  swap(a){const o=new Map();for(const[k,t]of a){o.set(k,this.grab(t.tx,t.ty));const x=t.tx*TILE,y=t.ty*TILE,w=Math.min(TILE,this.W-x),h=Math.min(TILE,this.H-y);t.d.forEach((s,c)=>{for(let j=0;j<h;j++)this.f[c].set(s.subarray(j*w,j*w+w),(y+j)*this.W+x);});this.mark(x,y,x+w,y+h);}this.act=null;this.wetR=null;return o;}
  undo(){const a=this.undoS.pop();if(!a)return false;this.redoS.push(this.swap(a));return true;}
  redo(){const a=this.redoS.pop();if(!a)return false;this.undoS.push(this.swap(a));return true;}
  clear(rec=true){if(rec){this.begin();this.touch(0,0,this.W,this.H);}for(const a of this.f)a.fill(0);this.mark(0,0,this.W,this.H);}
  get empty(){const m=this.f[M];for(let i=0;i<m.length;i+=3)if(m[i]>.02)return false;return true;}
  // ---- brush engine (x,y in face units) ----
  deposit(i,dm,p){const f=this.f,h=p.app.hold*.55;for(let c=0;c<3;c++){f[K+c][i]+=p.K[c]*dm*(1-h);f[Q+c][i]+=p.K[c]*dm*h;f[S+c][i]+=p.S[c]*dm;f[GC+c][i]+=p.gc[c]*p.sh*dm;}f[M][i]+=dm;f[G][i]+=p.g*dm;f[SH][i]+=p.sh*dm;f[MT][i]+=p.mt*dm;f[SZ][i]+=p.sz*p.sh*dm;f[WT][i]+=dm;f[FE][i]+=(p.fe??.08)*dm;}
  stroke(x0,y0,x1,y1,tool,o,paint){const T=TOOLS[tool],r=T.r*(o.size??1)*(1+(paint&&!T.erase&&!T.blur?paint.app.creep*.25:0)),L=Math.hypot(x1-x0,y1-y0),sp=Math.max(.35,r*(T.erase||T.blur?.3:.2)),n=Math.max(1,Math.ceil(L/sp));const s=this.scale,R=r*s+3;
    this.touch((Math.min(x0,x1)-this.x0)*s-R-4,(Math.min(y0,y1)-this.y0)*s-R-4,(Math.max(x0,x1)-this.x0)*s+R+4,(Math.max(y0,y1)-this.y0)*s+R+4);this.dir=L>.01?[(x1-x0)/L,(y1-y0)/L]:this.dir||[1,0];
    for(let i=1;i<=n;i++){const t=i/n,x=lerp(x0,x1,t),y=lerp(y0,y1,t);this.run=(this.run||0)+L/n;this.dab(x,y,r,T,o,paint,[(x1-x0)/n,(y1-y0)/n]);}
    this.wet=performance?.now?.()||0;if(paint&&!T.erase)this.creep=paint.app.creep;}
  startStroke(tool){this.begin();this.run=0;this.seed=Math.random()*99;}
  dab(x,y,r,T,o,p,d){
    const s=this.scale,cx=(x-this.x0)*s,cy=(y-this.y0)*s,R=r*s,W=this.W,f=this.f,x0=Math.max(0,Math.floor(cx-R)),x1=Math.min(W-1,Math.ceil(cx+R)),y0=Math.max(0,Math.floor(cy-R)),y1=Math.min(this.H-1,Math.ceil(cy+R));if(x1<x0||y1<y0)return;
    const press=o.press??.6,amt=o.amount??1,[ux,uy]=this.dir,hard=clamp((o.hard??T.hard??.4)*(p?1.25-p.app.edge*.75:1),.03,.95),load=p?clamp(1.15-this.run/(T===TOOLS.doe?420:300),.3,1):1;
    if(T.erase){for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const q=Math.hypot(i-cx,j-cy)/R;if(q>=1)continue;const k=j*W+i,e=clamp(T.erase*(.35+press)*clamp((1-q)*2.2)),st=e*(T.erase>.6?.9:.28),a=1-e;for(let c=0;c<Q;c++)f[c][k]*=a;f[FE][k]*=a;for(let c=Q;c<Q+3;c++)f[c][k]*=1-st;if(f[M][k]<.012){for(let c=0;c<Q;c++)f[c][k]=0;f[FE][k]=0;}}this.mark(x0,y0,x1,y1);return;}
    if(T.smudge){const w=x1-x0+1,h=y1-y0+1,dx=d[0]*s,dy=d[1]*s,tmp=(this.tmp&&this.tmp.length>=w*h)?this.tmp:(this.tmp=new Float32Array(w*h)),str=T.smudge*(o.blend??.7)*(.5+press*.8),B=Math.max(1,Math.round(R*.16)),bl=(T.blur||0)*(o.blend??.7);
      for(let c=0;c<CH;c++){const a=f[c];if(c===WT)continue;for(let j=0;j<h;j++)for(let i=0;i<w;i++)tmp[j*w+i]=a[(y0+j)*W+x0+i];
        const ks=c>=Q&&c<FE?.5:1;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=x0+i,Y=y0+j,q=Math.hypot(X-cx,Y-cy)/R;if(q>=1)continue;const k=Y*W+X;if(this.block[k]>.5)continue;const g=(1-q*q)*ks*(this.assist?this.mask[k]:1);if(g<=0)continue;
          const sx=clamp(i-dx,0,w-1.01),sy=clamp(j-dy,0,h-1.01),a0=sx|0,b0=sy|0,fx=sx-a0,fy=sy-b0,z=b0*w+a0,z1=z+(a0<w-1?1:0),zw=b0<h-1?w:0;let v=(tmp[z]*(1-fx)+tmp[z1]*fx)*(1-fy)+(tmp[z+zw]*(1-fx)+tmp[z1+zw]*fx)*fy,cur=tmp[j*w+i];
          let nv=lerp(cur,v,clamp(str*g));if(bl>0){let sm=0,nn=0;for(const[bi,bj]of[[-B,0],[B,0],[0,-B],[0,B]]){const I=i+bi,J=j+bj;if(I<0||J<0||I>=w||J>=h)continue;const kk=(y0+J)*W+x0+I;if(this.block[kk]>.5||(this.assist&&this.mask[kk]<.2))continue;sm+=tmp[J*w+I];nn++;}if(nn)nv=lerp(nv,sm/nn,clamp(bl*g*.55));}
          a[k]=nv;}}
      if(!T.flow){this.mark(x0,y0,x1,y1);return;}}
    if(!p)return;const gd=this.guide,base=T.flow*p.app.flow*amt*(.35+press*1.1)*load*.36,max=p.app.max;const fl=T.flat||1;
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const k=j*W+i;if(this.block[k]>.5||this.alpha[k]<.5)continue;let dx=i-cx,dy=j-cy;const al=dx*ux+dy*uy,pe=-dx*uy+dy*ux,q=Math.sqrt((al/fl)**2+pe*pe)/R;if(q>=1)continue;
      let w=clamp((1-q)/(1-hard+.04));w=w*w*(3-2*w);if(this.assist)w*=this.mask[k];if(w<=.002)continue;
      const st=T.streak*(.35+p.app.grain);if(st>0){const nn=vnoise(pe*.55+this.seed*7,al*.03+this.run*.05);w*=1-st*nn*.9;}
      if(p.app.grain>.05)w*=1-p.app.grain*.5*clamp(.5-this.wr[k]*1.2+(hash(i,j)-.5)*.6);
      const cap=gd?Math.min(max,gd[k]*1.02):max;if(cap<.01)continue;const room=1-f[M][k]/cap;if(room<=0)continue;let dm=base*w*room;if(p.streaks){const z=smooth(.35,.65,vnoise(i*.05/s*2.4+pe*.02,j*.16/s*2.4+7));this.deposit(k,dm*(1-z),p.streaks[0]);this.deposit(k,dm*z,p.streaks[1]);}else this.deposit(k,dm,p);}
    this.mark(x0,y0,x1,y1);}
  /** Liquids creep outward for a moment after the stroke. Returns true while something is still changing. */
  tick(dt=16){if(!this.wetR&&this.rect&&this.creep>.12&&this.act){this.wetR=this.rect;this.wetN=Math.round(4+this.creep*9);this.touch(this.rect[0]-4,this.rect[1]-4,this.rect[2]+4,this.rect[3]+4);this.rect=null;}
    let busy=false;if(this.wetR){const[x0,y0,x1,y1]=this.wetR,W=this.W,k=this.creep*.16,X0=Math.max(1,x0-2),Y0=Math.max(1,y0-2),X1=Math.min(W-2,x1+2),Y1=Math.min(this.H-2,y1+2);const b=this.block,m=this.mask,as=this.assist,ok=i=>b[i]<.5&&(!as||m[i]>.3);
      for(const c of[0,1,2,3,4,5,M,G,SH,MT,Q,Q+1,Q+2,FE]){const a=this.f[c];let prev=null;for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){const i=y*W+x;if(!ok(i))continue;for(const j of[i+1,i+W])if(ok(j)){const d=(a[i]-a[j])*k;a[i]-=d;a[j]+=d;}}}
      const r=this.rect;this.mark(X0,Y0,X1,Y1);this.rect=r;if(--this.wetN<=0)this.wetR=null;busy=true;}
    return busy;}
  /** Wetness fades: matte and stain formulas lose their wet look. */
  dry(k=.93){const w=this.f[WT],W=this.W;let x0=1e9,x1=-1,y0=1e9,y1=-1;for(let i=0;i<w.length;i++)if(w[i]>.004){w[i]=w[i]<.03?0:w[i]*k;const x=i%W,y=i/W|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y;}if(x1<0)return false;const r=this.rect;this.mark(x0,y0,x1,y1);this.rect=r;return true;}
  // ---- shading ----
  render(bare=false,to=null){const clip=this.clip,D=to?[0,0,this.W-1,this.H-1]:this.dirty;if(!D)return this.cv;if(!to)this.dirty=null;const o=to||this.img.data,W=this.W,f=this.f,lt=this.lit,[lx,ly]=this.L,cx=lx*.62,cy=ly*.62,tl=this.tilt,[F0,F1]=this.fl,big=this.lips?1:.7,rim=this.rim,out=this.out,ew=(EDGES[EDGE.style]||EDGES.natural)[2],es=.5+EDGE.soft;
    for(let y=D[1];y<=D[3];y++)for(let x=D[0];x<=D[2];x++){const i=y*W+x,p=i*4,al=this.alpha[i];if(al<=0){o[p+3]=0;continue;}const m=bare?0:f[M][i],st=bare?0:f[Q][i]+f[Q+1][i]+f[Q+2][i],nx=this.nx[i],ny=this.ny[i],wr=this.wr[i];let r,g,b;const a0=this.alb[i*3],a1=this.alb[i*3+1],a2=this.alb[i*3+2];let cut=1,l0=this.light[i*3],l1=this.light[i*3+1],l2=this.light[i*3+2],sp=this.spec[i];
      if(m>.004||st>.01){const im=m>.001?1/m:0;
        // cover depends on the distance to the lip outline only, so more coats never harden the edge again
        if(rim){if(!ew){const t=clamp(rim[i]/(.42*(.45+es*.55)));cut=Math.pow(t*t*(3-2*t),.8);}else if(out[i]>0){const w=Math.min(2.4,ew*es*clamp((im?f[FE][i]*im:.08)/.08,.8,1.4));cut=1-smooth(0,w,out[i]);}}const sp0=sp;
        let gl=f[G][i]*im,sh=f[SH][i]*im,mt=f[MT][i]*im;const pres=clamp(m*2.2),wet=clamp(f[WT][i]*im)*(1-gl)*.38;gl=clamp(gl+wet);const fill=pres*gl;
        const cr=1+wr*.35*(1-gl);r=film((f[K][i]+f[Q][i])*cr,f[S][i]*cr,a0);g=film((f[K+1][i]+f[Q+1][i])*cr,f[S+1][i]*cr,a1);b=film((f[K+2][i]+f[Q+2][i])*cr,f[S+2][i]*cr,a2);
        const tx=1+wr*(.20*(1-gl)*pres-.16*fill);l0*=tx;l1*=tx;l2*=tx;
        const nq=nx+this.wx[i]*.55*(1-fill*.72),nr=ny,hx=nq-cx,hy=nr-cy,d2=hx*hx+hy*hy;
        // wet highlight: a soft window reflected where the lip curves toward the light
        const e=lerp(.36,.045,gl*gl),bx=Math.max(Math.abs(hx)-.19*big,Math.abs(hy)-.085*big),win=smooth(e,-e,bx),h2x=nq+cx*1.5,h2y=nr-.36,win2=smooth(e*1.1,-e,Math.max(Math.abs(h2x)-.10,Math.abs(h2y)-.05))*.32,halo=Math.exp(-d2*lerp(5,16,gl));
        sp=lerp(sp,(win+win2)*Math.pow(gl,2.1)*.92+halo*(.018+.17*gl*gl)+(this.clip?sp*gl*1.3:0),pres);
        if(mt>.02){const an=Math.exp(-d2*7)*1.25+Math.exp(-((nq+cx)**2+(nr+cy)**2)*11)*.35,k=mt*pres*cut;r*=1+k*(an*1.5-.30);g*=1+k*(an*1.45-.30);b*=1+k*(an*1.45-.30);sp+=k*an*.16;}
        if(sh>.01){const sr=Math.max(f[SH][i],1e-5),sz=clamp(f[SZ][i]/sr);for(let q=0;q<2;q++){const F=q?F1:F0,wq=q?smooth(.3,.75,sz):1-smooth(.45,.95,sz);if(wq<=0||!F.b[i])continue;const dens=sh*pres*cut*(q?.62:.5);if(F.t[i]/255>dens)continue;const ph=F.p[i]/255*6.283,gn=Math.pow(Math.abs(Math.cos(ph+nq*5+nr*4+tl)),5),k=F.b[i]/255*wq*(.16+1.05*gn)*(.45+.55*gl);let c0=f[GC][i]/sr,c1=f[GC+1][i]/sr,c2=f[GC+2][i]/sr;
            if(c0>.97&&c1>.97&&c2>.97){const z=ph+nq*3+tl;c0=.6+.4*Math.sin(z);c1=.6+.4*Math.sin(z+2.1);c2=.6+.4*Math.sin(z+4.2);}r+=c0*k*.85;g+=c1*k*.85;b+=c2*k*.85;}}
        if(cut<1){sp=lerp(sp0,sp,cut);const Y=.2126*r+.7152*g+.0722*b,q=.12*(1-cut);r+=(Y-r)*q;g+=(Y-g)*q;b+=(Y-b)*q;}
      }else{r=a0;g=a1;b=a2;}
      if(this.lips&&this.E[i]>0){const c=Math.min(1,this.light[i*3+1]*1.25);sp*=c*c*c;}sp*=lt.s;o[p]=255*toGam(clamp((r*l0+sp)*lt.t[0]));o[p+1]=255*toGam(clamp((g*l1+sp)*lt.t[1]));o[p+2]=255*toGam(clamp((b*l2+sp)*lt.t[2]));o[p+3]=255*(clip?clamp((m+st)*40)*cut:al);}
    if(this.lips){const E=this.edges||(this.edges=this.findEdges()),t=[];for(const i of E){const p=i*4,u=p-W*4,d=p+W*4;for(let c=0;c<3;c++)t.push((o[p+c]*2+o[u+c]+o[d+c])/4);}E.forEach((i,k)=>{const x=i%W,y=i/W|0;if(x<D[0]||x>D[2]||y<D[1]||y>D[3])return;for(let c=0;c<3;c++)this.aa===0?0:o[i*4+c]=t[k*3+c];});}
    if(!to&&this.cx)this.cx.putImageData(this.img,0,0,D[0],D[1],D[2]-D[0]+1,D[3]-D[1]+1);return this.cv;}
  findEdges(){const r=[],P=this.part,W=this.W;for(let y=1;y<this.H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if((P[i]===3)!==(P[i-W]===3)||(P[i]===3)!==(P[i+W]===3))r.push(i);}return r;}
  bareCanvas(){const c=document.createElement('canvas');c.width=this.W;c.height=this.H;const im=new ImageData(this.W,this.H);this.render(true,im.data);c.getContext('2d').putImageData(im,0,0);return c;}
  setLight(id){this.lit=LIGHTS[id]||LIGHTS.day;this.lightId=id;this.dirty=[0,0,this.W-1,this.H-1];}
  // ---- styles, auto apply, measurement ----
  styleMap(style){const o={},r=new Float32Array(this.n);for(let i=0;i<this.n;i++){if(this.alpha[i]<.5)continue;o.u=this.U[i];o.v=this.V[i];o.part=this.part[i]||(this.mask[i]>0&&this.near?this.near[i]:0);o.e=this.E[i];r[i]=styleAt(style,o);}return r;}
  fill(style,paint,amount=1,k=1){const t=this.styleMap(style),f=this.f;for(let i=0;i<this.n;i++){const q=t[i]*amount*k;if(q>.004&&this.block[i]<.5)this.deposit(i,q*(this.clip?this.mask[i]:1)*(1+(vnoise(i%this.W*.12,(i/this.W|0)*.05)-.5)*.10),paint);}this.f[WT].fill(0);this.dirty=[0,0,this.W-1,this.H-1];}
  /** Average film colour (no lighting, no highlights) in patches across the lips, against a target product. */
  measure(style,targetPaint){const t=this.styleMap(style),f=this.f,W=this.W,ref=.62;let sT=0,sC=0,up=[0,0],lo=[0,0],dif=0,nL=0,out=0,cor=0,mean=0,m2=0,nn=0;const tol=style==='overlined'||style==='blurred'?6:2.2,P=new Map();
    for(let i=0;i<this.n;i++){const m=f[M][i],pt=this.part[i];if(pt===3||this.alpha[i]<.5)continue;const c=clamp(m/ref),T=t[i];
      if(pt===0){if(!this.clip&&this.E[i]<-tol&&c>.12){out+=c;if(Math.abs(this.U[i])>.82)cor+=c;}continue;}
      const h=Math.min(c,T);sT+=T;sC+=h;if(pt===1){up[0]+=h;up[1]+=T;}else{lo[0]+=h;lo[1]+=T;}dif+=Math.abs((style==='full'||style==='overlined'?c:clamp(m/.95))-T);nL++;if(T>.8){mean+=Math.min(m,2.2);m2+=Math.min(m,2.2)**2;nn++;}
      if(targetPaint&&T>.35&&m>.05){const k=pt*1000+Math.floor((this.U[i]+1)*5)*10+Math.floor(this.V[i]*2.99);let q=P.get(k);if(!q)P.set(k,q={n:0,a:[0,0,0],b:[[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0]]});q.n++;for(let z=0;z<3;z++){const g=this.alb[i*3+z];q.a[z]+=film(f[K+z][i]+f[Q+z][i],f[S+z][i],g);[.7,1,1.35,1.8,2.3].forEach((w,j)=>q.b[j][z]+=film(targetPaint.K[z]*w*T,targetPaint.S[z]*w*T,g));}}}
    mean/=nn||1;const sd=Math.sqrt(Math.max(0,m2/(nn||1)-mean*mean)),r={cover:sC/(sT||1),upper:up[0]/(up[1]||1),lower:lo[0]/(lo[1]||1),style:clamp(1-dif/(nL||1)*1.25),smear:out/(sT||1),corners:out?cor/out:0,even:['full','overlined'].includes(style)?clamp(1.08-sd/(mean||1)):1};
    if(targetPaint){let best=99,bl=null;const A=[...P.values()],N=A.reduce((s,q)=>s+q.n,0)||1,avg=(k)=>linToLab([0,1,2].map(z=>A.reduce((s,q)=>s+(k<0?q.a[z]:q.b[k][z]),0)/N));for(let j=0;j<5;j++){let e=0;for(const q of A)e+=deltaE(linToLab(q.a.map(v=>v/q.n)),linToLab(q.b[j].map(v=>v/q.n)))*q.n;e/=N;if(e<best){best=e;bl=j;}}
      r.colorDE=A.length?best:40;r.meanLab=avg(-1);r.targetLab=avg(bl??1);}
    return r;}
  serialize(){let r=[this.W,this.H,0,0];const m=this.f[M],q=this.f[Q];for(let i=0;i<this.n;i++)if(m[i]>.01||q[i]>.01){const x=i%this.W,y=i/this.W|0;r=[Math.min(r[0],x),Math.min(r[1],y),Math.max(r[2],x),Math.max(r[3],y)];}if(r[2]<=r[0])return null;const w=r[2]-r[0]+1,h=r[3]-r[1]+1;return{W:this.W,H:this.H,r,d:this.f.map(a=>{const o=new Float32Array(w*h);for(let j=0;j<h;j++)o.set(a.subarray((r[1]+j)*this.W+r[0],(r[1]+j)*this.W+r[0]+w),j*w);return o;})};}
  load(s){if(!s||s.W!==this.W||s.H!==this.H)return;const[x,y,X]=s.r,w=X-x+1;s.d.forEach((a,c)=>{for(let j=0;j*w<a.length;j++)this.f[c].set(a.subarray(j*w,j*w+w),(y+j)*this.W+x);});this.dirty=[0,0,this.W-1,this.H-1];}
}
