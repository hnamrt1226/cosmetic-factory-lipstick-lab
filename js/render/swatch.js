// Lipstick swiped on a paper card. Every pixel keeps its film (reference colour, hiding, thickness),
// so sheer formulas let the paper through and thick places look deeper. Shape and shine follow the mixed formula.
import{over,ksOf}from'../core/mixing.js';import{analyse}from'../core/formula.js';import{glow,layer,offsets}from'./glitter.js';import{clamp,lerp,smooth,toGam,hexToLin}from'../core/color.js';import{vnoise}from'./surface.js';
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
const GAM=Uint8ClampedArray.from({length:4097},(_,i)=>Math.round(255*toGam(i/4096))),g8=v=>GAM[v<=0?0:v>=1?4096:v*4096+.5|0];
const PAPER=hexToLin('#FDFAF5');
/** How a formula behaves under the test brush. */
export function swipePaint(f,streaks){const a=analyse(f),p=a.props,l=a.look,k=x=>p[x]/100,g=k('gloss'),v=k('visc'),wet=clamp((l.creep*1.1+(1-v)*.7-.85)*1.9),jel=l.elastic,thick0=lerp(2.3,1,wet);
  const S=lerp(3,5,k('coverage'))/thick0;return{K:a.bulk.map(v=>ksOf(clamp(v,.0012,.985))*S),S,g,v,wet,jel,fx:a.fx.any?a.fx.fx:null,tones:a.fx.tones,gc:a.fx.gc,
    thick:lerp(lerp(2.5,2.9,jel),.95,wet),soft:clamp(.10+.42*k('blur')*(1-g)+.25*k('milk')+.35*wet,.08,.6),ridge:clamp((v-.2)*1.5)*(1-k('blur')*.8)*(1-jel)*clamp(g*3.2)*.62,
    dome:clamp(g*1.35-.36+jel*.45)*(1-wet),grain:clamp((1-g*2.2)*.9)*(1-wet),dry:clamp(1.02-g*1.15-jel*.4)*(1-wet*.6),streaks:streaks?.length===2?streaks.map(s=>swipePaint(s)):null};}
/** The same body for every colour: used when two colours are compared side by side, or when only a colour was asked for. */
export function plainPaint(lin,like){return{K:lin.map(v=>16*ksOf(clamp(v,.0012,.985))),S:16,g:.40,v:.6,wet:0,jel:0,fx:null,gc:[1,1,1],thick:2.4,soft:.16,ridge:.3,dome:.12,grain:.12,dry:.5,streaks:null,...like};}
/** Texture only: the wanted body in a neutral shade that is clearly just an example. */
export function bodyPaint(f,lin=hexToLin('#C79A90')){const p=swipePaint(f),s=p.S;p.K=lin.map(v=>ksOf(clamp(v,.0012,.985))*s);return p;}
/** The colour of a full swipe before any light falls on it: film over paper at the standard thickness. */
export const flatLin=p=>p.K.map((k,c)=>over(k*p.thick,p.S*p.thick,PAPER[c]));
// planes: K rgb, hiding, two spare, mass, then mass-weighted gloss, relief, five effect strengths, effect rgb
const N=17,MASS=6,GL=7,RE=8,FX=9,GC=14;
/** The fibres of the card, worked out once per size. */
const GRAIN=new Map();
export class Paper{
  constructor(w,h,s=2){this.w=w;this.h=h;this.s=s;const W=this.W=Math.max(2,Math.round(w*s)),H=this.H=Math.max(2,Math.round(h*s)),n=W*H;this.f=Array.from({length:N},()=>new Float32Array(n));this.sm=new Float32Array(n);const gk=[W,H,s].join(),old=GRAIN.get(gk);this.gr=old||new Float32Array(n);if(GRAIN.size>8)GRAIN.clear();GRAIN.set(gk,this.gr);
    if(!old)for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=i/s,y=j/s;this.gr[j*W+i]=(vnoise(x*.9,y*.9)-.5)*.6+(vnoise(x*.16+9,y*1.1)-.5)*.5+(hash(i,j)-.5)*.35;}
    if(typeof document!=='undefined'){this.cv=document.createElement('canvas');this.cv.width=W;this.cv.height=H;this.cx=this.cv.getContext('2d');}this.dirty=[0,0,W-1,H-1];}
  clear(){for(const a of this.f)a.fill(0);this.dirty=[0,0,this.W-1,this.H-1];}
  mark(a,b,c,d){const q=this.dirty,r=[clamp(Math.floor(a),0,this.W-1),clamp(Math.floor(b),0,this.H-1),clamp(Math.ceil(c),0,this.W-1),clamp(Math.ceil(d),0,this.H-1)];this.dirty=q?[Math.min(q[0],r[0]),Math.min(q[1],r[1]),Math.max(q[2],r[2]),Math.max(q[3],r[3])]:r;}
  /** len: how far one load of the brush reaches (px). */
  start(p,R,len,seed=1){this.sm.fill(0);this.p=p;if(p.fx)offsets(p,this.off||(this.off=[]));this.R=R*this.s;this.len=len*this.s;this.seed=seed;this.run=0;this.last=null;this.dir=null;}
  to(x,y){const s=this.s;x*=s;y*=s;if(!this.last){this.last=[x,y];return;}const[a,b]=this.last,L=Math.hypot(x-a,y-b);if(L<.8)return;let d=[(x-a)/L,(y-b)/L];if(!this.dir){this.dir=d;this.dab(a,b,true);}
    const n=Math.max(1,Math.ceil(L/Math.max(1.2,this.R*.1))),d0=this.dir;for(let i=1;i<=n;i++){const k=clamp((i/n)*L/(this.R*.5)),e=[lerp(d0[0],d[0],k),lerp(d0[1],d[1],k)],m=Math.hypot(...e)||1;if(m>.2)this.dir=[e[0]/m,e[1]/m];else this.dir=d;this.run+=L/n;this.dab(lerp(a,x,i/n),lerp(b,y,i/n));}this.last=[x,y];}
  /** A tap without a stroke still leaves a dot. */
  dot(){if(this.dir||!this.last)return;this.dir=[1,0];this.dab(...this.last,true);}
  dab(cx,cy,head){const p=this.p,s=this.s,u=this.run/this.len,W=this.W,H=this.H,tail=clamp((u-.5)/.5),A=p.streaks?.[0],B=p.streaks?.[1],un=p.streaks?.85:0,R=this.R*(1-.16*tail)*(1+p.wet*.08),[ux,uy]=this.dir,band=Math.max(2.2,this.R*.2),m=R*1.12+2;if(tail>=1&&p.dry>.05&&u>1.25)return;
    const x0=Math.max(0,Math.floor(cx-m)),x1=Math.min(W-1,Math.ceil(cx+m)),y0=Math.max(0,Math.floor(cy-m)),y1=Math.min(H-1,Math.ceil(cy+m));if(x1<x0||y1<y0)return;
    const near=1+.42*Math.exp(-((this.run/(this.R*1.5))**2))*(1-p.wet*.7),load=p.thick*near*lerp(1,.34,tail*tail),st=(.10+.34*p.grain)*(1-p.dome*.95)*(1-p.wet*.8),gateK=(.18+.86*p.dry)*(1-p.wet*.85);
    const sx=Math.abs(ux)>.25;for(let j=y0;j<=y1;j++){let i0=x0,i1=x1;if(sx){const mid=cx-(j-cy)*uy/ux,hw=band/Math.abs(ux)+1;if(!head||ux<0)i0=Math.max(x0,Math.floor(mid-hw));if(!head||ux>0)i1=Math.min(x1,Math.ceil(mid+hw));}for(let i=i0;i<=i1;i++){const dx=i-cx,dy=j-cy,al=dx*ux+dy*uy;let pe=-dx*uy+dy*ux;if(head?al>band:Math.abs(al)>band)continue;const k=j*W+i;
      if(p.wet>.1)pe+=(vnoise(i/s*.07+this.seed,j/s*.07)*.85+vnoise(i/s*.3,j/s*.3)*.15-.5)*R*.2*p.wet;const q=(head&&al<0?Math.hypot(al,pe):Math.abs(pe))/R;if(q>=1)continue;
      const e=smooth(1,1-p.soft-.03,q),dm=Math.sqrt(Math.max(0,1-q*q));let t=e*lerp(1,dm*1.32,p.dome)+p.ridge*Math.exp(-(((q-.86)/.085)**2))*e;if(p.wet>.05)t*=lerp(1,(.60+.22*vnoise(i/s*.03+this.seed*5,j/s*.05+3))*(1+.30*smooth(.5,.95,q)),p.wet); // pools a little here and there and along the edge, like watercolour
      const z=pe/s,bz=vnoise(z*1.15+this.seed*13,this.run/s*.012+this.seed),fz=vnoise(z*2.9+this.seed*31,this.run/s*.05);t*=1-st*(.7*bz+.3*fz)-(q<.8?st*.12:0);
      if(tail>0){const c=tail*gateK;t*=smooth(c-.16,c+.14,bz*.72+fz*.2+this.gr[k]*.35*p.grain+.1);}
      t*=load;const add=t-this.sm[k];if(add<=.002)continue;this.sm[k]=t;
      // an uneven mixture shades softly from one of its colours to the other, around its average
      let z1=0,z0=0;if(un){const v=smooth(.22,.78,vnoise(z*.17+this.seed*3,this.run/s*.016));z1=v*un;z0=(1-v)*un;}const za=1-z0-z1;
      const f=this.f,room=clamp((6.5-f[MASS][k])/2),d=add*room;for(let c=0;c<3;c++){f[c][k]+=(un?p.K[c]*za+A.K[c]*z0+B.K[c]*z1:p.K[c])*d;}if(p.fx){let e=0;for(let c=0;c<5;c++){const v=p.fx[c]*d;f[FX+c][k]+=v;e+=v;}for(let c=0;c<3;c++)f[GC+c][k]+=p.gc[c]*e;}f[3][k]+=(un?p.S*za+A.S*z0+B.S*z1:p.S)*d;f[MASS][k]+=d;f[GL][k]+=p.g*d;f[RE][k]+=(.25+.75*p.v+.5*p.jel+5.5*p.dome)*(1-p.wet*.8)*d;}}
    this.mark(x0-3,y0-3,x1+4,y1+5);}
  /** Colour first (exactly the film over paper), then the shape of the surface, then shine. Nothing here feeds the score. */
  render(){const D=this.dirty;if(!D)return this.cv;this.dirty=null;const f=this.f,W=this.W,H=this.H,s=this.s,w=D[2]-D[0]+1,hh=D[3]-D[1]+1,im=this.cx?this.cx.createImageData(w,hh):{data:new Uint8ClampedArray(w*hh*4)},o=im.data,Mm=f[MASS],at=(x,y)=>{x=x<0?0:x>=W?W-1:x;y=y<0?0:y>=H?H-1:y;return Mm[y*W+x];};const r=Math.max(1,Math.round(s*1.1)),ef=[0,0,0,0,0],tn=[0,0,0],un=1.35/s,LL=[],Ly=k=>LL[k]||(LL[k]=layer(k,W,H,s/1.35)),t3=[0,0,0],Tn=k=>{const o=this.off?.[k];if(!o)return tn;t3[0]=clamp(tn[0]+o[0]);t3[1]=clamp(tn[1]+o[1]);t3[2]=clamp(tn[2]+o[2]);return t3;};
    for(let y=D[1];y<=D[3];y++)for(let x=D[0];x<=D[2];x++){const i=y*W+x,p=((y-D[1])*w+x-D[0])*4,m=Mm[i],g0=1+this.gr[i]*.022;let c0=PAPER[0]*g0,c1=PAPER[1]*g0,c2=PAPER[2]*g0;
      const sd=clamp((at(x-Math.round(s*.7),y-Math.round(s*1.1))-m-.2)*.09,0,.13);
      if(m>.003){const im1=1/m,gl=clamp(f[GL][i]*im1),re=f[RE][i]*im1,pr=clamp(m*1.6);{const u=m<.9?.9*im1:1,a=1/u,s0=f[3][i]*u,r0=over(f[0][i]*u,s0,c0),r1=over(f[1][i]*u,s0,c1),r2=over(f[2][i]*u,s0,c2);/* where the film is thinner than a coat it breaks up into covered and bare paper */c0+=(r0-c0)*a;c1+=(r1-c1)*a;c2+=(r2-c2)*a;}
        const kx=re*.42*(s/(2*r))*1.1,gx=(at(x+r,y)-at(x-r,y)+(at(x+2*r,y)-at(x-2*r,y))*.5)*kx,gy=(at(x,y+r)-at(x,y-r)+(at(x,y+2*r)-at(x,y-2*r))*.5)*kx,il=1/Math.sqrt(gx*gx+gy*gy+1),nx=-gx*il,ny=-gy*il,lit=nx*-.42+ny*-.66+(il-1)*.62,df=clamp(1+lit*(.62-.2*gl),.66,1.22)*(1+this.gr[i]*.05*(1-gl)*pr);
        c0*=df;c1*=df;c2*=df;let sp=0;const e=lerp(.42,.10,gl);sp+=Math.pow(gl,1.7)*pr*(.62*Math.exp(-(((ny+.36)/e)**2)-((nx+.05)/(e*2.4))**2)+.16*Math.exp(-(((ny-.42)/(e*.8))**2))-.7*Math.exp(-((.36/e)**2)));sp=Math.max(0,sp);
        let any=0;for(let k=0;k<5;k++)any+=ef[k]=f[FX+k][i]*im1;if(any>.01){for(let c=0;c<3;c++)tn[c]=f[GC+c][i]*im1/any;for(let k=0;k<5;k++)ef[k]*=pr;
          // the card lies flat: the long rounding of the swipe bends mirror and pearl, the ridges break them up
          const mid=y/H*2-1,w=glow(c0,c1,c2,ef,Tn,Ly,i,x*un,y*un,nx*.8+(x/W-.5)*.5,ny*.8+mid*.8,-.08,-.22,x/W*1.2,gl);c0=w[0];c1=w[1];c2=w[2];sp*=1-.5*ef[3];}
        c0+=sp;c1+=sp;c2+=sp;}
      const q=1-sd;o[p]=g8(c0*q);o[p+1]=g8(c1*q);o[p+2]=g8(c2*q);o[p+3]=255;}
    if(this.cx)this.cx.putImageData(im,D[0],D[1]);else this.img=o;return this.cv;}
}
/** The standard stroke: thick start on the left, thinner and drier to the right. */
export function quickStroke(P,p,o={}){const{w,h}=P,y=o.y??h*.5,R=o.R??Math.min(h*.36,w*.12),x0=o.x0??Math.max(R*1.15,w*.07),x1=o.x1??w*.95,L=x1-x0;P.start(p,R,L*1.02,o.seed??3);for(let i=0;i<=16;i++){const t=i/16;P.to(x0+L*t,y+Math.sin(t*4.2-.4)*h*.014);}P.dot();}
/** Small finished picture of one stroke. */
export function swatchPic(p,w,h,o={}){const P=new Paper(w,h,o.s||2);quickStroke(P,p,o);const c=P.render();c.className='swp';return c;}
