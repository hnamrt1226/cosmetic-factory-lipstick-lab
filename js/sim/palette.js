// 2.5D material simulation on a steel plate. Pure data, no DOM.
// Every cell stores the real mass of every ingredient (planar arrays), so colour AND texture mix locally,
// mass is conserved, and any spot can be sampled back into a formula.
import{ING,PAIRS}from'../data/ingredients.js';
import{optics,N,T}from'../core/mixing.js';
import{clamp,lerp,deltaE}from'../core/color.js';
import{analyse,newFormula}from'../core/formula.js';
import{kindOf,toneOf}from'../render/glitter.js';
export const PART=6000; // thickness·cells in one "phần"
/** Mixing speed. Tuned so a normal heap is marbled after two passes and even after four to six (tests/feel.mjs). */
export const KNEAD={base:.4,grow:1.1,cross:2.4};
/** How much a base behaves as a thin liquid on the plate: 1 water, about .6 oil, close to 0 jelly, cream and matte.
 *  A mixture takes the average by weight of its bases, so 70 % water with 30 % jelly is simply a watery jelly. Colour never decides it. */
export const liquid=id=>{const b=ING[id];return b?.kind==='base'?clamp((b.look.creep*(1-b.p.visc/100)-.12)/.84):0;};
const[TX,TY,TZ]=T,TILE=32,NB=[-1,0,1,0,0,-1,0,1,-1,-1,1,-1,-1,1,1,1,-2,0,2,0,0,-2,0,2,-2,-1,2,-1,-2,1,2,1,-1,-2,1,-2,-1,2,1,2];
/** Part of an uneven mixture, brought back towards the average by how even the whole already is. */
const pull=(q,f,u)=>{const o={},sum=p=>{let t=0;for(const k in p)t+=p[k];return t||1;},a=sum(q.parts),b=sum(f.parts);for(const k in f.parts)o[k]=lerp(f.parts[k]/b,(q.parts[k]||0)/a,u);return{...q,parts:o};};
/** Thickness at which a puddle of water stops spreading over bare steel. */
const EDGE=.72;
export class Palette{
  constructor(W=384,H=288){this.W=W;this.H=H;const n=W*H;this.n=n;this.h=new Float32Array(n);this.dry=new Float32Array(n);this.wk=new Float32Array(n);this.ids=[];this.m=[];
    this.visc=new Float32Array(n);this.yld=new Float32Array(n).fill(.4);this.liq=new Float32Array(n);this.ok=new Uint8Array(n);
    const R=20;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=Math.max(R-x,x-(W-1-R),0),dy=Math.max(R-y,y-(H-1-R),0);this.ok[y*W+x]=x>5&&y>5&&x<W-6&&y<H-6&&Math.hypot(dx,dy)<R-5?1:0;}
    // render outputs
    this.R0=new Uint8Array(n*4);this.T2=new Uint8Array(n*4).fill(255);this.mat=new Float32Array(n*4);this.fxA=null;this.fxB=null; // five effect strengths and their colour, only once effects are on the plate
    // what each cell looked like when its colour was last worked out: two weighted sums, height, powder
    this.sig=new Float32Array(n*4).fill(-1);this.fresh=0;
    this.dirty=null;this.active=null;this.calm=0;this.blade={};this.bladeMass=0;this.flakes=[];
    this.undoS=[];this.redoS=[];this.act=null;this.rnd=Math.random;this.anim=null;this.jobs=[];this.turn=0;}
  slot(id){let i=this.ids.indexOf(id);if(i<0){i=this.ids.length;this.ids.push(id);this.m.push(new Float32Array(this.n));this.coef=null;}return i;}
  mark(x0,y0,x1,y1){x0=Math.max(0,x0|0);y0=Math.max(0,y0|0);x1=Math.min(this.W-1,x1|0);y1=Math.min(this.H-1,y1|0);const j=d=>d?[Math.min(d[0],x0),Math.min(d[1],y0),Math.max(d[2],x1),Math.max(d[3],y1)]:[x0,y0,x1,y1];
    this.dirty=j(this.dirty);this.active=j(this.active);this.calm=0;this.fresh=2;}
  // ---- undo: before-images of touched tiles ----
  begin(label=''){this.finish();this.act={label,tiles:new Map(),blade:{...this.blade},bm:this.bladeMass,fl:this.flakes.map(f=>({...f}))};this.undoS.push(this.act);this.redoS=[];
    let s=0;for(let i=this.undoS.length-1;i>=0;i--){for(const t of this.undoS[i].tiles.values())s+=t.d.length*TILE*TILE*4;if(s>7e7||this.undoS.length-i>60){this.undoS.splice(0,i+1);break;}}}
  grab(tx,ty){const x0=tx*TILE,y0=ty*TILE,w=Math.min(TILE,this.W-x0),h=Math.min(TILE,this.H-y0),d=[this.h,this.dry,this.wk,...this.m].map(a=>{const o=new Float32Array(w*h);for(let y=0;y<h;y++)o.set(a.subarray((y0+y)*this.W+x0,(y0+y)*this.W+x0+w),y*w);return o;});return{tx,ty,d};}
  touch(x0,y0,x1,y1){if(!this.act)return;const c=Math.ceil(this.W/TILE);for(let ty=Math.max(0,Math.floor(y0/TILE));ty<=Math.min(this.H-1,y1)/TILE;ty++)for(let tx=Math.max(0,Math.floor(x0/TILE));tx<=Math.min(this.W-1,x1)/TILE;tx++){const k=ty*c+tx;if(!this.act.tiles.has(k))this.act.tiles.set(k,this.grab(tx,ty));}}
  swap(a){const o={label:a.label,tiles:new Map(),blade:{...this.blade},bm:this.bladeMass,fl:this.flakes};
    for(const[k,t]of a.tiles){o.tiles.set(k,this.grab(t.tx,t.ty));const x0=t.tx*TILE,y0=t.ty*TILE,w=Math.min(TILE,this.W-x0),h=Math.min(TILE,this.H-y0),all=[this.h,this.dry,this.wk,...this.m];
      all.forEach((arr,i)=>{for(let y=0;y<h;y++){const p=(y0+y)*this.W+x0;if(t.d[i])arr.set(t.d[i].subarray(y*w,y*w+w),p);else arr.fill(0,p,p+w);}});this.mark(x0,y0,x0+w,y0+h);}
    this.blade=a.blade;this.bladeMass=a.bm;this.flakes=a.fl;this.active=null;return o;}
  undo(){this.finish();const a=this.undoS.pop();if(!a)return false;this.act=null;this.redoS.push(this.swap(a));return true;}
  redo(){this.finish();const a=this.redoS.pop();if(!a)return false;this.act=null;this.undoS.push(this.swap(a));return true;}
  // ---- mass transfer primitives ----
  move(a,b,f){if(a===b||f<=0)return;if(f>1)f=1;const m=this.m;for(let s=0;s<m.length;s++){const A=m[s],d=A[a]*f;if(d){A[a]-=d;A[b]+=d;}}let d=this.h[a]*f;this.h[a]-=d;this.h[b]+=d;d=this.dry[a]*f;this.dry[a]-=d;this.dry[b]+=d;d=this.wk[a]*f;this.wk[a]-=d;this.wk[b]+=d;}
  /** Swap equal mass q between two cells: composition mixes, thickness does not change. */
  swapMass(a,b,k){const ha=this.h[a],hb=this.h[b];if(ha<1e-4||hb<1e-4||a===b)return;const q=k*Math.min(ha,hb),fa=q/ha,fb=q/hb,m=this.m;
    for(let s=0;s<m.length;s++){const A=m[s],x=A[a]*fa,y=A[b]*fb;A[a]+=y-x;A[b]+=x-y;}const D=this.dry,x=D[a]*fa,y=D[b]*fb;D[a]+=y-x;D[b]+=x-y;}
  addMix(i,parts,tot,q,dry=0){for(const[s,v]of parts)this.m[s][i]+=v/tot*q;this.h[i]+=q;this.dry[i]+=dry*q;}
  mass(){let s=this.bladeMass;for(let i=0;i<this.n;i++)s+=this.h[i];return s/PART;}
  // ---- placing ingredients ----
  /** Place a formula's parts at (x,y). shape: drop | tube | jar | mousse | jelly | powder | slice | sprinkle */
  place(x,y,parts,mass,shape='jar'){
    const P=Object.entries(parts).filter(e=>e[1]>0).map(([id,v])=>[this.slot(id),v]),tot=P.reduce((a,b)=>a+b[1],0);if(!tot)return;const Q=mass*PART,r0=this.rnd,ph=r0()*6.28;
    const H0={drop:1.7,tube:3.4,jar:3.6,mousse:4.2,jelly:4.4,powder:2.6,slice:5,sprinkle:.5,dust:.5}[shape]||3;
    let R=Math.sqrt(Q/(Math.PI*H0*(shape==='slice'?.95:.55)));if(shape==='powder')R=Math.max(R,2.2);if(shape==='sprinkle')R=Math.max(5,R*1.15);if(shape==='dust')R=Math.max(5,R*.85);const m=Math.ceil(R*1.9+2);x|=0;y|=0;
    this.touch(x-m,y-m,x+m,y+m);const w=[],ix=[];let sum=0;const ca=Math.cos(ph),sa=Math.sin(ph),as=shape==='slice'?1.35:shape==='jar'?1.18:1;
    for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=this.W||Y>=this.H)continue;const c=Y*this.W+X;if(!this.ok[c])continue;
      const u=(i*ca+j*sa)/as,v=(-i*sa+j*ca)*as,an=Math.atan2(v,u);let d=Math.hypot(u,v)/R,q=0;
      if(shape==='drop')q=d<1?Math.pow(1-d*d,.75):0;
      else if(shape==='tube'){d/=1+.05*Math.sin(an*2+ph);q=d<1?Math.sqrt(1-d*d)*(1+.16*Math.sin(d*11-an))+(d<.25?(.25-d)*2.2:0):0;}
      else if(shape==='jar'){d/=1+.1*Math.sin(an*3+ph)+.05*Math.sin(an*7);q=d<1?Math.pow(1-d*d,.42)*(1+.2*Math.sin(u*1.15+Math.sin(v*.35)*1.2))+(d<.3?.3-d:0):0;}
      else if(shape==='mousse'){d/=1+.1*Math.cos(an*5+ph);q=d<1?Math.pow(1-d*d,.4)*(1+.22*Math.sin(u*.9+ph)*Math.cos(v*.9)):0;}
      else if(shape==='jelly'){d/=1+.04*Math.sin(an*4+ph);q=d<1?Math.pow(1-Math.pow(d,4),.7):0;}
      else if(shape==='slice'){const e=Math.max(Math.abs(u)/1.25,Math.abs(v)*1.25)/R*1.02;const dd=lerp(d,e,.55);q=dd<1?.9+.18*(u/R)+.05*Math.sin(u*1.6):0;}
      else if(shape==='powder'){q=d<1?(1-d)*(.55+r0()*.9):d<1.75&&r0()<.10?.18*r0():0;}
      else if(shape==='dust')q=d<1.15?Math.max(0,1-d*d/1.32)**2.6*(.8+.4*r0()):0;
      else q=d<1.3&&r0()<.3*(1.3-d)?r0():0;
      if(q>0){w.push(q);ix.push(c);sum+=q;}}
    if(!sum){return;}
    const dry=shape==='powder'?1:0;for(let k=0;k<w.length;k++)this.addMix(ix[k],P,tot,Q*w[k]/sum,dry);
    this.spawnFlakes(parts,tot,mass,x,y,R);this.mark(x-m,y-m,x+m,y+m);}
  /** Grains that ride with the material: a mist of star dust, a few big crystal plates, thin aurora films. Pearl and mirror have none. */
  spawnFlakes(parts,tot,mass,x,y,R){for(const id in parts){const g=ING[id];if(g?.kind!=='glitter')continue;const k=kindOf(id);if(k===2||k===3)continue;const c=toneOf(id),n=Math.min([1100,120,420][k===4?2:k],Math.round(parts[id]/tot*mass*[13000,1150,4200][k===4?2:k]));
    for(let i=0;i<n&&this.flakes.length<2400;i++){const a=this.rnd()*6.283,r=Math.sqrt(this.rnd())*R*1.05,u=this.rnd();this.flakes.push({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,s:u*u,p:this.rnd()*6.28,c,id,k});}}}
  // ---- spatula ----
  startHome(x,y){const o=x==null?null:this.near(x,y);this.home=o&&{x:o.x,y:o.y,r:Math.max(14,o.r)};}
  startStroke(x,y){this.startHome(x,y);const k=[];for(let i=0;i<48;i++)k.push(this.rnd());const g=[];for(let i=0;i<160;i++){const q=i/3.7,a=q|0,t=q-a,u=t*t*(3-2*t);g.push(clamp((lerp(k[a%48],k[(a+1)%48],u)-.5)*1.5+.5));}this.groove=g;this.walk=0;}
  /** Drag the blade edge. a = blade angle (edge direction), w = edge length in cells, press 0..1.
   *  gather 0..1: 0 leaves a creamy trail, 1 collects everything in front of the blade. Left out, it follows the
   *  movement: strokes towards the middle of the heap collect, strokes away from it spread. Returns {work, metal} for sound. */
  drag(x0,y0,x1,y1,a,w,press=.5,gather){
    if(gather==null){const c=this.home,d=c&&Math.hypot(c.x-x1,c.y-y1);gather=c&&d>1?clamp((((x1-x0)*(c.x-x1)+(y1-y0)*(c.y-y1))/(d*(Math.hypot(x1-x0,y1-y0)||1))-.1)*1.6)*clamp(d/c.r):0;}const scrape=+gather;
    const L=Math.hypot(x1-x0,y1-y0);if(L<.05)return{work:0,metal:0};const ex=Math.cos(a),ey=Math.sin(a);let nx=-ey,ny=ex;const mx=(x1-x0)/L,my=(y1-y0)/L;if(nx*mx+ny*my<0){nx=-nx;ny=-ny;}
    const along=Math.abs(nx*mx+ny*my),st=Math.ceil(L/.7),nb=Math.ceil(w/.72),W=this.W,h=this.h,ok=this.ok,r=w/2+12;
    this.touch(Math.min(x0,x1)-r,Math.min(y0,y1)-r,Math.max(x0,x1)+r,Math.max(y0,y1)+r);
    const gap0=lerp(lerp(1.15,.42,press),.05,scrape),take=lerp(.92,.985,scrape);let work=0,metal=0;
    const at=(px,py)=>{const X=Math.round(px),Y=Math.round(py);if(X<0||Y<0||X>=W||Y>=this.H)return-1;const c=Y*W+X;return ok[c]?c:-1;};
    // material carried on the blade goes back down in front of the edge
    if(this.bladeMass>0){const q=Math.min(this.bladeMass,Math.max(6,this.bladeMass*.12*L)),P=Object.entries(this.blade).map(([id,v])=>[this.slot(id),v]),tot=P.reduce((s,e)=>s+e[1],0),k=Math.ceil(w*.5);let put=0;
      for(let i=0;i<k;i++){const t=(i/(k-1)-.5)*w*.6,c=at(x0+ex*t+nx*2,y0+ey*t+ny*2);if(c>=0){this.addMix(c,P,tot,q/k);put+=q/k;}}
      const f=1-put/this.bladeMass;for(const id in this.blade)this.blade[id]*=f;this.bladeMass-=put;if(this.bladeMass<.5){/* smear the last trace */}}
    for(let s=1;s<=st;s++){const cx=lerp(x0,x1,s/st),cy=lerp(y0,y1,s/st);this.walk+=L/st;
      for(let b=0;b<nb;b++){const u=nb>1?b/(nb-1)*2-1:0,t=u*w/2,back=Math.pow(Math.abs(u),5)*3.2,px=cx+ex*t-nx*back,py=cy+ey*t-ny*back,c=at(px,py);if(c<0)continue;const hc=h[c];if(hc<.004){metal++;continue;}
        const vi=this.visc[c],lq=this.liq[c],gr=lq>.01?lerp(this.groove[b%160],.5,lq):this.groove[b%160];let g=gap0*(.74+.52*gr)*(.6+.6*vi);
        // a cream is scraped off the steel; a liquid slips under the blade and is only nudged ahead, so a wet film stays behind
        if(lq>.01)g=lerp(g,lerp(.62,.34,scrape),lq);const slip=1-lq*lerp(.80,.62,scrape);
        // the blade edge: excess goes to the pile ahead, corners leave little ridges
        const ax=px+nx*1.45,ay=py+ny*1.45,A=at(ax,ay);
        if(hc>g&&A>=0){let f=(hc-g)/hc*take*(.35+.65*along)*slip;const side=Math.abs(u)>.86;let to=A;
          if(side){const o=at(px+ex*Math.sign(u)*2.2,py+ey*Math.sign(u)*2.2);if(o>=0&&h[o]<4){this.move(c,o,f*.3);f*=.7;}}
          if(h[A]>6.5){const o=at(ax+ex*Math.sign(u||1)*3.2,ay+ey*Math.sign(u||1)*3.2);if(o>=0&&h[o]<h[A])to=o;else f*=.35;}
          work+=hc*f;this.move(c,to,f);}
        for(const bk of[1.25,2.6]){const P=at(px-nx*bk,py-ny*bk);if(P>=0&&h[P]>.05){const q=h[c]-h[P];if(Math.abs(q)<1.6&&h[c]>.05){if(q>0)this.move(c,P,q*.4/h[c]);else this.move(P,c,-q*.4/h[P]);}}}
        // shear mixing right at the edge and inside the pile
        const kx=(.20+.25*(1-vi))*.8*(1-.45*lq),B1=at(ax+ex*1.2,ay+ey*1.2);if(A>=0){this.swapMass(c,A,kx);if(B1>=0)this.swapMass(A,B1,kx*.9);
          {const F=at(ax+nx*1.6+ex*(this.rnd()-.5)*(18),ay+ny*1.6+ey*(this.rnd()-.5)*(18));if(F>=0)this.swapMass(A,F,kx*2);}}
        if(lq>.03){const D=at(px+nx*(2+this.rnd()*8)+ex*(this.rnd()-.5)*3,py+ny*(2+this.rnd()*8)+ey*(this.rnd()-.5)*3);if(D>=0)this.swapMass(c,D,.62*lq);} // water carries its colour along, in soft bands
        if(this.dry[c]>0){const base=1-this.dry[c]/Math.max(h[c],1e-6);this.dry[c]*=1-.055*clamp(base*3);}}
      // glitter rides with the pile
      }
    this.blend(x1,y1,ex,ey,nx,ny,w,L);
    const dx=x1-x0,dy=y1-y0;for(const f of this.flakes){const rx=f.x-x0,ry=f.y-y0,t=rx*ex+ry*ey,d=rx*nx+ry*ny,go=dx*nx+dy*ny;if(Math.abs(t)<w/2&&d>-1&&d<go+4&&this.rnd()<.6){const k=Math.max(0,go-d+this.rnd()*2.5);const X=f.x+nx*k+(this.rnd()-.5)*1.4,Y=f.y+ny*k+(this.rnd()-.5)*1.4,c=at(X,Y);if(c>=0){f.x=X;f.y=Y;f.p+=.7;}
      // a grain never lies on bare steel: it stays in the film the blade leaves behind, where its own effect is
      const own=this.m[this.ids.indexOf(f.id)],here=at(f.x,f.y);if(own&&(here<0||this.h[here]<.12))for(let q=0;q<14;q++){const b=1+this.rnd()*(6+q*2),s=(this.rnd()-.5)*w*.9,X=f.x-nx*b+(q>6?ex*s:0),Y=f.y-ny*b+(q>6?ey*s:0),c=at(X,Y);if(c>=0&&this.h[c]>.12&&own[c]>1e-4){f.x=X;f.y=Y;break;}}}}
    this.mark(Math.min(x0,x1)-r,Math.min(y0,y1)-r,Math.max(x0,x1)+r,Math.max(y0,y1)+r);
    return{work:work/L/w,metal:metal/(st*nb)};}
  /** Kneading under the blade. Everything the blade covers drifts towards the average of its own strip, so the first
   *  pass leaves two colours side by side, the next ones marble, and worked material evens out. Worked = how far the
   *  blade has travelled over that material (wk); fresh ingredients start at zero. Every gram stays on the plate. */
  blend(x,y,ex,ey,nx,ny,w,L){const n=Math.ceil(w/5),S=this.m.length,jit=this.wet?this.rnd()-.5:0,B=Array.from({length:n},()=>({c:[],w:[],t:0,k:0,l:0,p:new Float64Array(S)})),G=new Float64Array(S);let M=0,K=0;
    for(let j=Math.max(0,Math.floor(y-w/2-9));j<=Math.min(this.H-1,y+w/2+9);j++)for(let i=Math.max(0,Math.floor(x-w/2-9));i<=Math.min(this.W-1,x+w/2+9);i++){const c=j*this.W+i,q=this.h[c];if(q<.02||!this.ok[c])continue;const u=(i-x)*ex+(j-y)*ey,v=(i-x)*nx+(j-y)*ny;if(Math.abs(u)>w/2||v<-7||v>9)continue;
      const lq=this.liq[c],z=lq>.01?lerp(1,Math.max(.02,(1-((v-1)/8.2)**2)*Math.min(1,(1-Math.abs(u)*2/w)*4)),lq):1; // in a liquid the blade has no hard outline
      const b=B[clamp(Math.floor((u/w+.5)*n+jit*lq*2),0,n-1)];b.c.push(c);b.w.push(z);b.t+=q*z;b.k+=this.wk[c]*z;b.l+=lq*q*z;for(let s=0;s<S;s++)b.p[s]+=this.m[s][c]*z;}
    for(const b of B){M+=b.t;K+=b.k;for(let s=0;s<S;s++)G[s]+=b.p[s];}if(M<1)return;const worked=K/M,cross=1-Math.exp(-L/16*clamp(worked-.35,0,3)*KNEAD.cross);
    for(const b of B){if(!b.c.length)continue;const wk=b.k/b.t,k=1-Math.exp(-L/16*(KNEAD.base+KNEAD.grow*Math.min(wk,4))*(1+.5*b.l/b.t));
      for(let s=0;s<S;s++){const g=lerp(b.p[s]/b.t,G[s]/M,cross),A=this.m[s];if(!g)continue;const own=b.p[s]/b.t;
        for(let i=0;i<b.c.length;i++){const c=b.c[i];A[c]+=k*b.w[i]*(own*this.h[c]-A[c]);}if(cross>0)for(let i=0;i<b.c.length;i++)A[b.c[i]]+=(g-own)*this.h[b.c[i]]*b.w[i];}
      for(let i=0;i<b.c.length;i++){const c=b.c[i];this.wk[c]+=k*b.w[i]*(wk*this.h[c]-this.wk[c])+L/16*this.h[c];if(this.wk[c]>6*this.h[c])this.wk[c]=6*this.h[c];}}
    // composition sums drift by rounding only; keep h the exact sum
    for(const b of B)for(const c of b.c){let q=0;for(let s=0;s<S;s++){if(this.m[s][c]<0)this.m[s][c]=0;q+=this.m[s][c];}this.h[c]=q;}}
  /** Lift the blade: some of the pile stays on it. */
  lift(x,y,a,w,dirx,diry,k=.1){let nx=-Math.sin(a),ny=Math.cos(a);if(nx*dirx+ny*diry<0){nx=-nx;ny=-ny;}const ex=Math.cos(a),ey=Math.sin(a);const cap=w*9;
    for(let b=0;b<w;b++)for(let d=0;d<4;d++){const X=Math.round(x+ex*(b-w/2)+nx*d),Y=Math.round(y+ey*(b-w/2)+ny*d);if(X<0||Y<0||X>=this.W||Y>=this.H)continue;const c=Y*this.W+X;if(this.h[c]>.5&&this.bladeMass<cap)this.toBlade(c,k);}
    this.mark(x-w,y-w,x+w,y+w);}
  toBlade(c,f){for(let s=0;s<this.m.length;s++){const d=this.m[s][c]*f;if(d){this.m[s][c]-=d;this.blade[this.ids[s]]=(this.blade[this.ids[s]]||0)+d;}}const q=this.h[c]*f;this.h[c]-=q;this.dry[c]*=1-f;this.wk[c]*=1-f;this.bladeMass+=q;return q;}
  scoop(x,y,R,maxPart=1.5){this.touch(x-R,y-R,x+R,y+R);const list=[];let tot=0;this.disc(x,y,R,(c,d)=>{if(this.h[c]>.02){const f=.94*clamp((1-d)*3);list.push([c,f]);tot+=this.h[c]*f;}});const k=Math.min(1,Math.max(0,maxPart*PART-this.bladeMass)/(tot||1));let q=0;for(const[c,f]of list)q+=this.toBlade(c,f*k);
    const keep=[];for(const f of this.flakes)if(Math.hypot(f.x-x,f.y-y)<R*.9&&this.rnd()<k){}else keep.push(f);this.flakes=keep;this.mark(x-R,y-R,x+R,y+R);return q/PART;}
  drop(x,y,frac=1){if(this.bladeMass<1)return 0;const q=this.bladeMass*frac/PART,p={...this.blade};this.place(x,y,p,q,'jar');for(const id in this.blade)this.blade[id]*=1-frac;this.bladeMass*=1-frac;if(frac===1){this.blade={};this.bladeMass=0;}return q;}
  cleanBlade(){this.blade={};this.bladeMass=0;}
  disc(x,y,R,fn){for(let j=Math.max(0,y-R|0);j<=Math.min(this.H-1,y+R);j++)for(let i=Math.max(0,x-R|0);i<=Math.min(this.W-1,x+R);i++){const d=Math.hypot(i-x,j-y)/R,c=j*this.W+i;if(d<1&&this.ok[c])fn(c,d);}}
  cut(x0,y0,x1,y1){const L=Math.hypot(x1-x0,y1-y0);if(L<.1)return;const nx=-(y1-y0)/L,ny=(x1-x0)/L,st=Math.ceil(L/.6);this.touch(Math.min(x0,x1)-10,Math.min(y0,y1)-10,Math.max(x0,x1)+10,Math.max(y0,y1)+10);
    for(let s=0;s<=st;s++)for(let o=0;o<=2.4;o+=.6)for(const g of[-1,1]){const x=lerp(x0,x1,s/st),y=lerp(y0,y1,s/st),A=Math.round(y+ny*g*o)*this.W+Math.round(x+nx*g*o),B=Math.round(y+ny*g*(o+2.4))*this.W+Math.round(x+nx*g*(o+2.4));if(this.ok[A]&&this.ok[B]&&this.h[A]>.02)this.move(A,B,.9);}
    this.mark(Math.min(x0,x1)-8,Math.min(y0,y1)-8,Math.max(x0,x1)+8,Math.max(y0,y1)+8);this.active=null;}
  wipe(x,y,R,k=.5){this.touch(x-R,y-R,x+R,y+R);this.disc(x,y,R,(c,d)=>{let f=1-k*clamp((1-d)*2.5);if(this.h[c]*f<.02)f=0;for(const a of this.m)a[c]*=f;this.h[c]*=f;this.dry[c]*=f;this.wk[c]*=f;});this.flakes=this.flakes.filter(f=>Math.hypot(f.x-x,f.y-y)>R*.85||this.rnd()>k);this.mark(x-R,y-R,x+R,y+R);}
  clear(){this.begin('clear');this.touch(0,0,this.W,this.H);for(const a of this.m)a.fill(0);this.h.fill(0);this.dry.fill(0);this.wk.fill(0);this.flakes=[];this.cleanBlade();this.mark(0,0,this.W,this.H);this.active=null;}
  // ---- settling: liquids level, pastes hold their ridges ----
  /** Thin liquids move twice per frame, so what the blade leaves is gone in about half a second. They stop where the
   *  film is as thick as surface tension holds it (EDGE), fill dents in the outline, draw thin tongues back, and let colour bleed a little for a moment. */
  relax(it=1){let mx0=1e9,my0=1e9,mx1=-1,my1=-1;if(this.anim){this.step();return true;}if(this.jobs.length)this.pull();if(!this.active)return false;const[x0,y0,x1,y1]=this.active,W=this.W,h=this.h,ok=this.ok;let flux=0;this.touch(x0-1,y0-1,x1+2,y1+2);
    if(this.wet)flux+=this.flow(x0,y0,x1,y1,(a,b,c,d)=>{if(a<mx0)mx0=a;if(b<my0)my0=b;if(c>mx1)mx1=c;if(d>my1)my1=d;});
    for(let k=0;k<it;k++)for(let j=Math.max(1,y0-1);j<=Math.min(this.H-3,y1+1);j++)for(let i=Math.max(1,x0-1);i<=Math.min(W-3,x1+1);i++){const c=j*W+i;if(!ok[c])continue;
      for(let q=0;q<2;q++){const d=q?c+W:c+1;if(!ok[d])continue;const df=h[c]-h[d],a=df>0?c:d,b=df>0?d:c,ad=Math.abs(df);if(ad<.03)continue;if(this.liq[a]>.5)continue;const y=this.yld[a];if(ad<=y)continue;
        if(h[b]<.03&&h[a]<.35+1.9*this.visc[a]+y*.6)continue;const f=(ad-y)*.17*(1-this.visc[a]*.55)/h[a];if(f*h[a]<.002)continue;this.move(a,b,f);if(h[b]>.05)this.swapMass(a,b,.012*(1-this.visc[a]));flux+=f*h[a];if(i<mx0)mx0=i;if(i>mx1)mx1=i;if(j<my0)my0=j;if(j>my1)my1=j;}}
    // only what really moved is drawn again and looked at next time; just after a touch the whole spot stays awake, until its new thickness is known
    if(flux>0){const m=[Math.max(0,mx0-1),Math.max(0,my0-1),Math.min(W-1,mx1+2),Math.min(this.H-1,my1+2)],d=this.dirty;this.dirty=d?[Math.min(d[0],m[0]),Math.min(d[1],m[1]),Math.max(d[2],m[2]),Math.max(d[3],m[3])]:m;if(this.fresh>0)this.fresh--;else this.active=m;}else if(this.fresh>0)this.fresh--;
    if(flux<.4||++this.calm>140){this.active=null;}return flux>0;}
  flow(x0,y0,x1,y1,box){const W=this.W,h=this.h,q=this.liq,ok=this.ok,R=this.R0;const bleed=this.calm<40&&(this.tick=!this.tick);let flux=0,a0=1e9,b0=1e9,a1=-1,b1=-1;x0=Math.max(4,x0-1);y0=Math.max(4,y0-1);x1=Math.min(W-6,x1+1);y1=Math.min(this.H-6,y1+1);const hit=(i,j)=>{if(i<a0)a0=i;if(i>a1)a1=i;if(j<b0)b0=j;if(j>b1)b1=j;};
    const O=[];for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)if((i||j)&&i*i+j*j<18)O.push(i+j*W);const near=c=>{let n=0;for(let e=0;e<O.length;e++)if(h[c+O[e]]>.05)n++;return n/O.length;}; // .41 along a straight outline, less on a point, more in a dent
    // sweeping to and fro keeps the puddle from drifting to one side
    for(let k=0;k<2;k++){const back=this.sway=!this.sway;for(let jj=0;jj<=y1-y0;jj++){const j=back?y1-jj:y0+jj;for(let ii=0;ii<=x1-x0;ii++){const i=back?x1-ii:x0+ii,c=j*W+i;if(!ok[c])continue;const hc=h[c];
      for(let u=0;u<2;u++){const d=u?c+W:c+1,df=h[c]-h[d];if(df<.012&&df>-.012||!ok[d])continue;const a=df>0?c:d,b=df>0?d:c,l=q[a];if(l<=.02)continue;
        if(h[b]<.03){if(k)continue;const n=near(b);if(!n)continue;const hold=EDGE*clamp(1+(.41-n)*5+.16*Math.sin(b%W*.21+3*Math.sin((b/W|0)*.13)),.08,2.2)*(1.6-.6*l);if(h[a]<hold)continue;}
        const f=Math.abs(df)*.235*l/h[a];this.move(a,b,f);const z=f*h[a];if(z>.004){flux+=z;hit(i,j);}}
      // a thin tongue or a lone drop at the outline is drawn back in
      if(!k&&hc>0&&hc<EDGE*.55&&q[c]>.3){const n=near(c);if(n<.36){let t=-1,m=hc;for(let e=0;e<8;e++){const d=c+NB[e*2]+NB[e*2+1]*W;if(h[d]>m&&ok[d]){m=h[d];t=d;}}if(t>=0){this.move(c,t,hc<.03?1:.35*q[c]);hit(i,j);}}}
      // colour bleeds across a wet border for a moment after a touch; it never evens out the whole puddle by itself
      if(bleed&&!k&&h[c]>.06)for(let u=0;u<2;u++){const d=u?c+W:c+1,l=Math.max(q[c],q[d]);if(l>.1&&h[d]>.06&&ok[d]&&(Math.abs(R[c*4+1]-R[d*4+1])>1||Math.abs(R[c*4]-R[d*4])>1||Math.abs(R[c*4+2]-R[d*4+2])>1)){this.swapMass(c,d,.2*l);hit(i,j);}}}}}
    if(a1>=0)box(a0,b0,a1,b1);return this.calm<40?Math.max(flux,.5):flux;}
  // ---- derived look: spectral colour + material per cell ----
  coefs(){if(this.coef&&this.coef.length===this.ids.length)return this.coef;this.pairs=PAIRS.filter(p=>this.ids.includes(p[0])&&this.ids.includes(p[1])&&(p[2].gloss||p[2].foam)).map(p=>[this.ids.indexOf(p[0]),this.ids.indexOf(p[1]),p[2].gloss||0,p[2].foam||0]);
    return this.coef=this.ids.map(id=>{const i=ING[id],o=optics(i.hex,i.s,i.dark??1),base=i.kind==='base';return{fx:i.kind==='glitter'?1+kindOf(id):0,tone:i.kind==='glitter'?toneOf(id):null,w1:i.kind==='glitter'?14+this.ids.indexOf(id)%5:i.kind==='pigment'?20+7*(this.ids.indexOf(id)%5):1+.13*this.ids.indexOf(id),w2:i.kind==='pigment'?45-6*(this.ids.indexOf(id)%7):2.3-.17*this.ids.indexOf(id),K:o.K,s:o.s,base:base?1:0,pig:i.kind==='pigment'?i.load??1:0,paste:i.paste?1:0,lq:liquid(id),gl:i.kind==='glitter'?1:0,g:base?i.p.gloss:i.fx?.gloss||0,v:base?i.p.visc:i.fx?.visc||0,creep:i.look?.creep||0,foam:i.look?.foam||0,grain:i.look?.grain||0,el:i.look?.elastic||0};});}
  shade(){const D=this.dirty;if(!D)return null;this.dirty=null;const C=this.coefs(),n=C.length,G=C.map((o,i)=>o.fx?i:-1).filter(i=>i>=0),FA=G.length&&!this.fxA?(this.fxB=new Uint8Array(this.n*4),this.sig.fill(-1),D[0]=D[1]=0,D[2]=this.W-1,D[3]=this.H-1,this.fxA=new Uint8Array(this.n*4)):this.fxA,FB=this.fxB,ex=new Float64Array(5);this.wet=C.some(o=>o.lq>.02);const W=this.W,K=new Float64Array(N),[x0,y0,x1,y1]=D,m=this.m,sig=this.sig;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const c=y*W+x,p=c*4,H=this.h[c];if(H<.008){if(this.mat[p]!==0||this.T2[p]!==255){this.R0[p]=this.R0[p+1]=this.R0[p+2]=0;this.T2[p]=this.T2[p+1]=this.T2[p+2]=255;this.mat[p]=this.mat[p+1]=this.mat[p+2]=this.mat[p+3]=0;}this.visc[c]=0;this.liq[c]=0;sig[p+2]=-1;if(FA)FA[p]=FA[p+1]=FA[p+2]=FA[p+3]=FB[p+3]=0;continue;}
      // a cell that still holds the same mix, as thick as before, keeps its colour
      {let a=0,b=0;for(let s=0;s<n;s++){const q=m[s][c];a+=q*C[s].w1;b+=q*C[s].w2;}const e=H*(this.liq[c]>.3?.02:.003),d=this.dry[c];if(Math.abs(sig[p+2]-H)<e&&Math.abs(sig[p]-a)<e&&Math.abs(sig[p+1]-b)<e&&Math.abs(sig[p+3]-d)<e)continue;sig[p]=a;sig[p+1]=b;sig[p+2]=H;sig[p+3]=d;}
      K.fill(0);let S=0,B=0,g=0,v=0,lq=0,cr=0,fo=0,gr=0,el=0,pg=0,ag=0,av=0,ps=0;
      for(let s=0;s<n;s++){const q=m[s][c];if(q<1e-6)continue;const o=C[s];S+=o.s*q;const k=o.K;for(let i=0;i<N;i++)K[i]+=k[i]*q;
        if(o.base){B+=q;g+=o.g*q;v+=o.v*q;lq+=o.lq*q;cr+=o.creep*q;fo+=o.foam*q;gr+=o.grain*q;el+=o.el*q;}else{ag+=o.g*q;av+=o.v*q;if(o.pig)pg+=q*o.pig;if(o.paste)ps+=q;}}
      const f=pg/H;if(B>1e-5){lq=lq/B*clamp(2.2*B/(B+ps));g/=B;v/=B;cr/=B;fo/=B;gr/=B;el/=B;for(const[a,b,z,q]of this.pairs){const k=4*(m[a][c]/B)*(m[b][c]/B);g+=z*k;fo+=q*k;}}else{g=4;v=88;gr=1;}if(ps>1e-5){const k=ps/(ps+B*8);g=lerp(g,36,k);v=lerp(v,56,k);gr*=1-k;}
      g=clamp((g+ag/H-f*55)/100);v=clamp((v+av/H+f*38)/100);gr=clamp(gr+f*.5);const dr=this.dry[c]/H;if(dr>.02){g*=1-dr;gr=Math.max(gr,dr);v=Math.max(v,dr*.8);}
      lq*=1-clamp(dr*1.4);this.visc[c]=v;this.liq[c]=lq;this.yld[c]=.035+1.35*v*(1-cr)**3+dr*.5;
      // a tint is colour dissolved in water: light goes through it, more where it is thin, so the steel stays visible
      let r=0,gg=0,b=0,t0=0,t1=0,t2=0;const sx=Math.max(S,1e-5),op=1-.84*lq;
      for(let i=0;i<N;i++){const a=1+K[i]/sx,bb=Math.sqrt(Math.max(a*a-1,1e-9)),e=bb*sx*op;let R,Tr;if(e>5){R=a-bb;Tr=0;}else{const q=Math.exp(-e),E=q*q,sh=(1-E)/2,ch=(1+E)/2,den=a*sh+bb*ch;R=sh/den;Tr=bb*q/den;Tr*=Tr;}
        const u=TX[i],v2=TY[i],w=TZ[i];r+=u*R;gg+=v2*R;b+=w*R;if(Tr){t0+=u*Tr;t1+=v2*Tr;t2+=w*Tr;}}
      this.R0[p]=255*Math.sqrt(clamp(r));this.R0[p+1]=255*Math.sqrt(clamp(gg));this.R0[p+2]=255*Math.sqrt(clamp(b));this.R0[p+3]=255*clamp(gr);
      this.T2[p]=255*Math.sqrt(clamp(t0));this.T2[p+1]=255*Math.sqrt(clamp(t1));this.T2[p+2]=255*Math.sqrt(clamp(t2));this.T2[p+3]=255*clamp(dr);
      this.mat[p]=H;this.mat[p+1]=g;this.mat[p+2]=fo;this.mat[p+3]=el*(1-lq)-lq;
      if(FA){let a=0,cr=0,cg=0,cb=0;ex.fill(0);for(const s of G){const q=m[s][c];if(q<1e-6)continue;const o=C[s];ex[o.fx-1]+=q;a+=q;cr+=o.tone[0]*q;cg+=o.tone[1]*q;cb+=o.tone[2]*q;}
        for(let k=0;k<4;k++)FA[p+k]=ex[k]?255*(1-Math.exp(-ex[k]/H/.042)):0;FB[p+3]=ex[4]?255*(1-Math.exp(-ex[4]/H/.042)):0;if(a){FB[p]=255*Math.sqrt(cr/a);FB[p+1]=255*Math.sqrt(cg/a);FB[p+2]=255*Math.sqrt(cb/a);}}}
    // bleed colour (not height) into the bare rim so edges stay clean when magnified
    const E=[Math.max(1,x0-2),Math.max(1,y0-2),Math.min(W-2,x1+2),Math.min(this.H-2,y1+2)],R=this.R0,T2=this.T2,M=this.mat,h=this.h;
    // which columns of each row hold anything; bare steel further than two cells away has nothing to bleed in
    const lo=new Int32Array(this.H+4).fill(1e6),hi=new Int32Array(this.H+4).fill(-1e6);for(let y=Math.max(0,E[1]-2);y<=Math.min(this.H-1,E[3]+2);y++)for(let x=Math.max(0,E[0]-2),x9=Math.min(W-1,E[2]+2);x<=x9;x++)if(h[y*W+x]>0){if(x<lo[y+2])lo[y+2]=x;hi[y+2]=x;}
    for(let y=E[1];y<=E[3];y++){const L=Math.min(lo[y],lo[y+1],lo[y+2],lo[y+3],lo[y+4])-2,Q=Math.max(hi[y],hi[y+1],hi[y+2],hi[y+3],hi[y+4])+2;for(let x=E[0];x<=E[2];x++){const c=y*W+x;if(x<L||x>Q){const p=c*4;if(M[p]||M[p+1]||M[p+2]||M[p+3]||R[p+3]||T2[p]!==255){M[p]=M[p+1]=M[p+2]=M[p+3]=0;R[p]=R[p+1]=R[p+2]=R[p+3]=0;T2[p]=T2[p+1]=T2[p+2]=255;T2[p+3]=0;}continue;}
      // height for the light only: a soft skin over the cells, and tall ridges flatten out instead of going black
      const sm=(h[c]*4+(h[c-1]+h[c+1]+h[c-W]+h[c+W])*2+h[c-W-1]+h[c-W+1]+h[c+W-1]+h[c+W+1])/16;M[c*4]=sm<.012?0:4.6*(1-Math.exp(-sm/4.6));if(h[c]>=.008)continue;let w=0;const o=[0,0,0,0,0,0,0,0,0,0,0];
      for(let q=0;q<NB.length;q+=2){if(q===16&&w)break;const X=x+NB[q],Y=y+NB[q+1];if(X<0||Y<0||X>=W||Y>=this.H)continue;const d=Y*W+X;if(h[d]<.008)continue;const p=d*4;w++;for(let k=0;k<4;k++){o[k]+=R[p+k];o[4+k]+=T2[p+k];}for(let k=1;k<4;k++)o[7+k]+=M[p+k];}
      const p=c*4;if(!w){if(R[p+3]||T2[p]!==255){R[p]=R[p+1]=R[p+2]=R[p+3]=0;T2[p]=T2[p+1]=T2[p+2]=255;T2[p+3]=0;}M[p+1]=M[p+2]=M[p+3]=0;continue;}
      for(let k=0;k<4;k++){R[p+k]=o[k]/w;T2[p+k]=o[4+k]/w;}for(let k=1;k<4;k++)M[p+k]=o[7+k]/w;}}
    return E;}
  // ---- reading the plate back ----
  /** Formula of the material inside a disc (mass in phần), or null if the steel is bare there. */
  sample(x,y,R,form='liquid'){const f=newFormula(form);let t=0;this.disc(x,y,R,c=>{if(this.h[c]<.01)return;t+=this.h[c];for(let s=0;s<this.m.length;s++)if(this.m[s][c]>0)f.parts[this.ids[s]]=(f.parts[this.ids[s]]||0)+this.m[s][c];});
    if(t<1)return null;for(const k in f.parts){f.parts[k]/=PART;if(f.parts[k]<1e-9)delete f.parts[k];}return f;}
  /** Connected heap under a point: cells, formula and how evenly it is mixed (0..1). */
  heap(x,y,form='liquid'){this.finish();const W=this.W;x|=0;y|=0;let s=-1,bd=99;for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const c=(y+j)*W+x+i;if(x+i<0||x+i>=W||y+j<0||y+j>=this.H)continue;const d=Math.hypot(i,j);if(this.h[c]>.12&&d<bd){bd=d;s=c;}}if(s<0)return null;
    const seen=new Uint8Array(this.n),st=[s],cells=[];seen[s]=1;while(st.length){const c=st.pop();cells.push(c);for(const d of[c-1,c+1,c-W,c+W,c-W-1,c+W+1,c-W+1,c+W-1])if(d>=0&&d<this.n&&!seen[d]&&this.ok[d]&&this.h[d]>.09){seen[d]=1;st.push(d);}}
    return this.describe(cells,seen,form);}
  describe(cells,mask,form='liquid'){const f=newFormula(form);let t=0;for(const c of cells){t+=this.h[c];for(let s=0;s<this.m.length;s++)if(this.m[s][c]>1e-7)f.parts[this.ids[s]]=(f.parts[this.ids[s]]||0)+this.m[s][c];}
    for(const k in f.parts)f.parts[k]/=PART;
    // evenness: compare small mass-weighted patches with the average colour and gloss
    const a=analyse(f),G=7,bk=new Map();for(const c of cells){const k=((c/this.W/G)|0)*1000+((c%this.W)/G|0);let b=bk.get(k);if(!b)bk.set(k,b={t:0,p:{}});b.t+=this.h[c];for(let s=0;s<this.m.length;s++)if(this.m[s][c]>1e-7)b.p[this.ids[s]]=(b.p[this.ids[s]]||0)+this.m[s][c];}
    let e=0,w=0;const L=[...bk.values()].sort((x,y)=>y.t-x.t).slice(0,70),pts=[];for(const b of L){const q=analyse({form,parts:b.p}),d=deltaE(q.bulkLab,a.bulkLab)+Math.abs(q.props.gloss-a.props.gloss)*.35+Math.abs(q.props.shimmer-a.props.shimmer)*.1;e+=d*b.t;w+=b.t;pts.push([q.bulkLab[0],b.p,b.t]);}
    pts.sort((x,y)=>x[0]-y[0]);const even=clamp(1-(e/(w||1)-.4)/18),half=(i,j)=>{const o={};for(const q of pts.slice(i,j))for(const k in q[1])o[k]=(o[k]||0)+q[1][k];return{form,parts:o};};
    return{cells,mask,f,mass:t/PART,even,streaks:even<.96&&pts.length>3?[half(0,Math.ceil(pts.length*.35)),half(Math.floor(pts.length*.65))].map(q=>pull(q,f,clamp((.96-even)/.5))):null};}
  // ---- assistance ----
  /** Every separate heap: cells, mass (phần), centre, radius. Films thinner than `min` are only a stain. */
  heaps(min=.09){const W=this.W,seen=new Uint8Array(this.n),out=[],h=this.h;for(let s=0;s<this.n;s++){if(seen[s]||h[s]<=min||!this.ok[s])continue;const st=[s],cells=[];seen[s]=1;let t=0,x=0,y=0;
      while(st.length){const c=st.pop(),q=h[c];cells.push(c);t+=q;x+=c%W*q;y+=(c/W|0)*q;for(const d of[c-1,c+1,c-W,c+W,c-W-1,c+W+1,c-W+1,c+W-1])if(d>=0&&d<this.n&&!seen[d]&&h[d]>min&&this.ok[d]){seen[d]=1;st.push(d);}}
      out.push({cells,mass:t/PART,x:x/t,y:y/t,r:Math.sqrt(cells.length/Math.PI)});}return out.sort((a,b)=>b.mass-a.mass);}
  /** The heap the player means at this point: the one under it, else the closest real one. */
  near(x,y,list=this.heaps()){let best=null,bd=1e9;for(const o of list){if(o.mass<.02&&best)continue;let d=1e9;for(let i=0;i<o.cells.length;i+=o.cells.length>400?5:1){const c=o.cells[i],q=(c%this.W-x)**2+((c/this.W|0)-y)**2;if(q<d)d=q;}d=Math.sqrt(d)+(o.mass<.04?30:0);if(d<bd){bd=d;best=o;}}return best;}
  /** Where a tapped ingredient lands: colour on the heap, a base right beside it, always inside the plate. */
  spot(x,y,mass,on){const o=this.near(x,y);if(!o)return[this.W/2|0,this.H/2|0];const R=Math.sqrt(mass*PART/6.2),W=this.W,H=this.H;let best=null,bs=1e9;for(let i=0;i<12;i++){const a=(this.turn+i)*2.4,ca=Math.cos(a),sa=Math.sin(a);let e=0;if(on)e=o.r*.35;else{while(e<W&&this.h[clamp(Math.round(o.y+sa*e),0,H-1)*W+clamp(Math.round(o.x+ca*e),0,W-1)]>.09)e++;e+=R*.2;}
      const X=o.x+ca*e,Y=o.y+sa*e;if(X<R+12||Y<R+12||X>W-R-13||Y>H-R-13)continue;let s=0;this.disc(X,Y,Math.max(4,R),c=>s+=this.h[c]);if(on)s=-s-(s>0?1e6:0);s+=i*2;if(s<bs){bs=s;best=[X|0,Y|0];}if(on&&i>4)break;}this.turn++;return best||[clamp(o.x,R+12,W-R-13)|0,clamp(o.y,R+12,H-R-13)|0];}
  /** End of a stroke: loose crumbs slide back to the heap they came from, material stuck at the rim comes inwards,
   *  and tiny leftover differences in well worked material disappear. Separate heaps further away are left alone. */
  assist(){const W=this.W,all=this.heaps(.05),big=all.filter(o=>o.mass>.06);this.jobs=[];
    for(const o of all){if(o.mass>.05)continue;let to=-1,bd=o.mass<.006?1e9:24*24;for(const b of big){if(b.mass<o.mass*4)continue;for(let i=0;i<b.cells.length;i+=2){const c=b.cells[i],d=(c%W-o.x)**2+((c/W|0)-o.y)**2;if(d<bd){bd=d;to=c;}}}if(to>=0){const dx=to%W-o.x|0,dy=(to/W|0)-o.y|0;this.jobs.push({n:0,p:o.cells.map(c=>[c,to]),dx,dy});}}
    const rim=[];for(const o of big)for(const c of o.cells){const x=c%W,y=c/W|0,dx=x<17?9:x>W-18?-9:0,dy=y<17?9:y>this.H-18?-9:0;if(dx||dy){const t=c+dx+dy*W;if(this.ok[t])rim.push([c,t]);}}if(rim.length)this.jobs.push({n:0,p:rim});
    for(const o of big)this.polish(o.cells);if(this.jobs.length)this.mark(0,0,0,0);}
  pull(){for(const j of this.jobs){const f=++j.n>=12?1:.28;for(const[a,b]of j.p){if(this.h[a]<=0)continue;const x=Math.min(a%this.W,b%this.W),y=Math.min(a/this.W|0,b/this.W|0);this.touch(x,y,Math.max(a%this.W,b%this.W),Math.max(a/this.W|0,b/this.W|0));this.move(a,b,f);}let x0=1e9,y0=1e9,x1=0,y1=0;for(const q of j.p)for(const c of q){const x=c%this.W,y=c/this.W|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}this.mark(x0-1,y0-1,x1+1,y1+1);}this.jobs=this.jobs.filter(j=>j.n<12);}
  polish(cells){const S=this.m.length,w=this.ids.map(id=>ING[id].kind==='pigment'?(ING[id].paste?2.2:14):ING[id].kind==='base'?1:4);let L=cells.filter(c=>this.wk[c]>2.2*this.h[c]);if(L.length<80)return;for(let it=0;it<2;it++){let t=0;const g=new Float64Array(S);for(const c of L){t+=this.h[c];for(let s=0;s<S;s++)g[s]+=this.m[s][c];}for(let s=0;s<S;s++)g[s]/=t;
      const near=L.filter(c=>{let d=0;for(let s=0;s<S;s++)d+=Math.abs(this.m[s][c]/this.h[c]-g[s])*w[s];return d<.7;});if(near.length<80)return;if(it===0){L=near;continue;}const k=near.map(c=>{const l=this.liq[c];if(l<.02)return 1;let d=0;for(let s=0;s<S;s++)d+=Math.abs(this.m[s][c]/this.h[c]-g[s])*w[s];return lerp(1,clamp(1-d/.7),l);}); // no visible seam in a clear liquid
      for(const c of near){const x=c%this.W,y=c/this.W|0;this.touch(x,y,x,y);}t=0;g.fill(0);near.forEach((c,i)=>{t+=this.h[c]*k[i];for(let s=0;s<S;s++)g[s]+=this.m[s][c]*k[i];});if(t<1)return;near.forEach((c,i)=>{for(let s=0;s<S;s++)this.m[s][c]+=.7*k[i]*(g[s]/t*this.h[c]-this.m[s][c]);});let x0=1e9,y0=1e9,x1=0,y1=0;for(const c of near){const x=c%this.W,y=c/this.W|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}this.mark(x0,y0,x1,y1);}}
  /** Reshape a heap into round domes without stirring it: every bit keeps its neighbours, so streaks stay streaks. */
  reshape(cells,domes,vertical=false,fair=null){const W=this.W,H=this.H,A=vertical?c=>c/W|0:c=>c%W,B=vertical?c=>c%W:c=>c/W|0;let M=0;for(const c of cells)M+=this.h[c];
    const cols=(list)=>{const m=new Map();for(const[c,q]of list){const u=A(c);let o=m.get(u);if(!o)m.set(u,o={u,t:0,l:[]});o.t+=q;o.l.push([c,q]);}const r=[...m.values()].sort((a,b)=>a.u-b.u);for(const o of r)o.l.sort((a,b)=>B(a[0])-B(b[0]));return r;};
    const tg=[];let T=0;for(const d of domes)for(let j=Math.floor(d.y-d.r);j<=d.y+d.r;j++)for(let i=Math.floor(d.x-d.r);i<=d.x+d.r;i++){const e=((i-d.x)**2+(j-d.y)**2)/(d.r*d.r),c=j*W+i;if(e>=1||i<0||j<0||i>=W||j>=H||!this.ok[c])continue;const q=Math.pow(1-e,.55);tg.push([c,q]);T+=q;}
    if(!tg.length||M<=0)return false;const src=cols(cells.map(c=>[c,this.h[c]])),dst=cols(tg.map(([c,q])=>[c,q/T*M])),P=[],walk=(a,b,fa,fb,fn)=>{let i=0,j=0,x=a[0][1]*fa,y=b[0][1]*fb;while(i<a.length&&j<b.length){const q=Math.min(x,y);if(q>0)fn(a[i][0],b[j][0],q);x-=q;y-=q;if(x<=1e-9)x=++i<a.length?a[i][1]*fa:0;if(y<=1e-9)y=++j<b.length?b[j][1]*fb:0;}};
    walk(src.map(o=>[o,o.t]),dst.map(o=>[o,o.t]),1,1,(s,d,q)=>walk(s.l,d.l,q/s.t,q/d.t,(a,b,z)=>P.push([a,b,z/this.h[a]])));
    let x0=1e9,y0=1e9,x1=0,y1=0;for(const c of[...cells,...tg.map(t=>t[0])]){const x=c%W,y=c/W|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}this.touch(x0,y0,x1,y1);fair?.(P);
    // remember the heap, then lift it off so only its neighbours stay in `keep`
    const all=[this.h,this.dry,this.wk,...this.m],w=x1-x0+1,hh=y1-y0+1,snap=all.map(a=>{const o=new Map();for(const c of cells)if(a[c])o.set(c,a[c]);for(const c of cells)a[c]=0;return o;}),keep=all.map(a=>{const o=new Float32Array(w*hh);for(let y=0;y<hh;y++)o.set(a.subarray((y0+y)*W+x0,(y0+y)*W+x1+1),y*w);return o;});
    const mv=new Map();for(const[a,b]of P)if(!mv.has(a))mv.set(a,b);const fl=[];for(const f of this.flakes){const c=(f.y|0)*W+(f.x|0),b=mv.get(c);if(b!=null)fl.push([f,f.x,f.y,b%W+f.x%1,(b/W|0)+f.y%1]);}
    this.anim={t:0,n:10,P,snap,keep,all,box:[x0,y0,x1,y1],w,hh,fl};this.jobs=[];return true;}
  step(){const q=this.anim;if(!q)return;q.t++;const e=q.t>=q.n?1:1-Math.pow(1-q.t/q.n,3),W=this.W,[x0,y0,x1,y1]=q.box;for(let i=0;i<q.all.length;i++)for(let y=0;y<q.hh;y++)q.all[i].set(q.keep[i].subarray(y*q.w,y*q.w+q.w),(y0+y)*W+x0);
    for(const[a,b,f]of q.P){const c=e===1?b:Math.round(lerp(a/W|0,b/W|0,e))*W+Math.round(lerp(a%W,b%W,e));for(let i=0;i<q.all.length;i++){const v=q.snap[i].get(a);if(v)q.all[i][c]+=v*f;}}
    for(const[f,ax,ay,bx,by]of q.fl){f.x=lerp(ax,bx,e);f.y=lerp(ay,by,e);}this.mark(x0-1,y0-1,x1+1,y1+1);if(q.t>=q.n)this.anim=null;}
  /** Jump to the end of a running gather or split. */
  finish(){if(this.anim){this.anim.t=this.anim.n;this.step();}}
  family(x,y){const list=this.heaps(.05),o=this.near(x,y,list);if(!o||o.mass<.03)return null;const cells=[...o.cells],set=o.cells.filter((c,i)=>i%2===0);for(const q of list){if(q===o||q.mass>Math.max(.05,o.mass*.2))continue;let d=1e9;for(const c of set){const z=(c%this.W-q.x)**2+((c/this.W|0)-q.y)**2;if(z<d)d=z;}if(Math.sqrt(d)<q.r+26)cells.push(...q.cells);}let t=0,X=0,Y=0;for(const c of cells){const m=this.h[c];t+=m;X+=c%this.W*m;Y+=(c/this.W|0)*m;}return{cells,mass:t/PART,x:X/t,y:Y/t,r:o.r};}
  static domeR(mass,liq=0){return Math.max(7,Math.sqrt(mass*PART/(Math.PI*lerp(3.1,1.25,liq))));}
  /** Average liquidity of these cells, by weight. */
  liqOf(cells){let t=0,s=0;for(const c of cells){t+=this.h[c];s+=this.h[c]*this.liq[c];}return t?s/t:0;}
  /** Blade length that suits a heap: a small dab gets a short edge, a big heap a long one. */
  static bladeFor(o){return o?clamp(o.r*1.4,30,84):46;}
  /** GOM: the heap at this point and its crumbs become one tidy dome. */
  gather(x,y){this.finish();const o=this.family(x,y);if(!o)return null;const r=Math.min(Palette.domeR(o.mass,this.liqOf(o.cells)),Math.min(this.W,this.H)/2-12),m=r+9;this.begin('gather');const d={x:clamp(o.x,m,this.W-1-m),y:clamp(o.y,m,this.H-1-m),r};this.reshape(o.cells,[d]);return d;}
  /** CHIA: cut the heap in two equal halves and move them apart. */
  halve(x,y){this.finish();const o=this.family(x,y);if(!o||o.mass<.1)return null;const r=Math.min(Palette.domeR(o.mass/2,this.liqOf(o.cells)),Math.min(this.W/2,this.H/2,Math.max(this.W,this.H)/4)-12),g=r+12,m=r+9;let best=null,bs=1e18;const own=new Uint8Array(this.n);for(const c of o.cells)own[c]=1;
    for(const v of[false,true])for(const k of[0,-1,1,-2,2]){const X=o.x+(v?k*r*.8:0),Y=o.y+(v?0:k*r*.8),cx=clamp(X,m+(v?0:g),this.W-1-m-(v?0:g)),cy=clamp(Y,m+(v?g:0),this.H-1-m-(v?g:0)),D=v?[{x:cx,y:cy-g,r},{x:cx,y:cy+g,r}]:[{x:cx-g,y:cy,r},{x:cx+g,y:cy,r}];let s=Math.hypot(cx-o.x,cy-o.y)*4;for(const d of D)this.disc(d.x,d.y,r+4,c=>{if(!own[c])s+=this.h[c]*50;});if(s<bs){bs=s;best=[D,v];}}
    this.begin('split');
    // a mixture that is already even gives two halves of exactly the same colour and texture
    const mask=new Uint8Array(this.n);for(const c of o.cells)mask[c]=1;const even=this.describe(o.cells,mask).even>.86;if(even){for(const c of o.cells)this.touch(c%this.W,c/this.W|0,c%this.W,c/this.W|0);const avg=this.m.map(a=>{let s=0,t=0;for(const c of o.cells){s+=a[c];t+=this.h[c];}return s/t;});for(const c of o.cells)for(let s=0;s<avg.length;s++)this.m[s][c]=avg[s]*this.h[c];}
    this.reshape(o.cells,...best,P=>this.fair(o.cells,P,c=>best[1]?(c/this.W|0)>best[0][0].y+g:c%this.W>best[0][0].x+g));best[0].even=even;return best[0];}
  /** CHIA in the game: keeps one half, exactly, in the middle of where the heap was. One undo brings the whole heap back. */
  halveKeep(x,y){const o=this.near(x,y),d=this.halve(x,y);if(!d)return null;this.finish();const b=this.near(d[1].x,d[1].y),mask=new Uint8Array(this.n);for(const c of b.cells)mask[c]=1;this.remove({cells:b.cells,mask},true);
    const a=this.near(d[0].x,d[0].y),r=d[0].r,m=r+9,q={x:clamp(o.x,m,this.W-1-m),y:clamp(o.y,m,this.H-1-m),r};this.reshape(a.cells,[q]);return q;}
  /** Streaks may stay, but each half gets exactly half of every ingredient, so its recipe is the old one divided by two. */
  fair(cells,P,second){const n=cells.length,at=new Map(cells.map((c,i)=>[c,i])),w=new Float64Array(n),tot=new Float64Array(n);for(const[a,b,q]of P){const i=at.get(a);if(i===undefined)continue;tot[i]+=q;if(second(b))w[i]+=q;}for(let i=0;i<n;i++)w[i]=tot[i]?w[i]/tot[i]:0;
    let H=0;for(const c of cells)H+=this.h[c];if(!(H>0))return;const h0=cells.map(c=>this.h[c]);
    for(const m of this.m){let T=0;for(const c of cells)T+=m[c];if(T<1e-9)continue;for(let k=0;k<40;k++){let b=0;for(let i=0;i<n;i++)b+=m[cells[i]]*w[i];const a=T-b;if(Math.abs(a-b)<T*1e-6)break;if(Math.min(a,b)<T*.12)for(let i=0;i<n;i++)m[cells[i]]=m[cells[i]]*.5+T*h0[i]/H*.5;else for(let i=0;i<n;i++)m[cells[i]]*=(1-w[i])*T/2/a+w[i]*T/2/b;}}
    for(const c of cells){let s=0;for(const m of this.m)s+=m[c];this.h[c]=s;}}
  /** Takes the heap at this point off the plate (undoable). */
  discard(x,y){this.finish();const o=this.near(x,y);if(!o)return false;const mask=new Uint8Array(this.n);for(const c of o.cells)mask[c]=1;this.remove({cells:o.cells,mask});return true;}
  /** Brings every heap together in one place without stirring. */
  gatherAll(){this.finish();const cells=[];let t=0,X=0,Y=0;for(let c=0;c<this.n;c++){const q=this.h[c];if(q<=.02||!this.ok[c])continue;cells.push(c);t+=q;X+=c%this.W*q;Y+=(c/this.W|0)*q;}if(!t)return null;const r=Math.min(Palette.domeR(t/PART,this.liqOf(cells)),Math.min(this.W,this.H)/2-12),m=r+9,d={x:clamp(X/t,m,this.W-1-m),y:clamp(Y/t,m,this.H-1-m),r};this.begin('gather');this.reshape(cells,[d]);return d;}
  /** The same product on a plate of another shape: moved over as it lies, turned if that is the only way it fits. */
  refit(W,H){this.finish();const q=new Palette(W,H);let a=1e9,b=1e9,c=-1,d=-1;for(let i=0;i<this.n;i++)if(this.h[i]>0){const x=i%this.W,y=i/this.W|0;a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,y);d=Math.max(d,y);}q.ids=[...this.ids];q.m=this.m.map(()=>new Float32Array(q.n));q.blade={...this.blade};q.bladeMass=this.bladeMass;if(c<0)return q;
    const put=t=>{const w=(t?d-b:c-a)+1,h=(t?c-a:d-b)+1,cx=(t?(b+d)/2/this.H:(a+c)/2/this.W)*W,cy=(t?(a+c)/2/this.W:(b+d)/2/this.H)*H,X=Math.round(clamp(cx-w/2,7,W-8-w)),Y=Math.round(clamp(cy-h/2,7,H-8-h));if(w>W-16||h>H-16)return false;const at=(x,y)=>t?(x-a+Y)*W+(y-b)+X:(y-b+Y)*W+(x-a)+X;
      for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){const i=y*this.W+x;if(this.h[i]>0&&!q.ok[at(x,y)])return false;}
      for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){const i=y*this.W+x,j=at(x,y);if(!(this.h[i]>0))continue;q.h[j]=this.h[i];q.dry[j]=this.dry[i];q.wk[j]=this.wk[i];for(let s=0;s<this.m.length;s++)q.m[s][j]=this.m[s][i];}
      q.flakes=this.flakes.map(f=>({...f,x:t?f.y-b+X:f.x-a+X,y:t?f.x-a+Y:f.y-b+Y}));q.dirty=[0,0,W-1,H-1];return true;};
    return put(false)||put(true)?q:null;}
  /** A longer or shorter plate of the same width: nothing on it changes, and undo and redo keep working. Null if the product would not fit. */
  tall(H){this.finish();if(H===this.H)return this;const W=this.W,q=new Palette(W,H),want=(H-this.H)/2/TILE,span=Math.ceil(Math.max(H,this.H)/TILE);let dt=null;
    const fits=(a,w,x0,y0)=>{for(let i=0;i<a.length;i++)if(a[i]>0){const x=x0+i%w,y=y0+(i/w|0);if(y<0||y>=H||!q.ok[y*W+x])return false;}return true;};
    for(const d of Array.from({length:span*2+1},(_,i)=>i-span).sort((a,b)=>Math.abs(a-want)-Math.abs(b-want)))if(fits(this.h,W,0,d*TILE)){dt=d;break;}if(dt===null)return null;const dy=dt*TILE;
    const put=(a,b)=>{const y0=Math.max(0,-dy),y1=Math.min(this.H,H-dy);if(y1>y0)b.set(a.subarray(y0*W,y1*W),(y0+dy)*W);return b;};q.ids=[...this.ids];q.m=this.m.map(a=>put(a,new Float32Array(q.n)));for(const k of['h','dry','wk'])put(this[k],q[k]);
    const fl=l=>l.map(f=>({...f,y:f.y+dy})),c=Math.ceil(W/TILE);q.blade={...this.blade};q.bladeMass=this.bladeMass;q.flakes=fl(this.flakes);q.rnd=this.rnd;q.turn=this.turn;
    const act=a=>{const tiles=new Map();for(const t of a.tiles.values()){const ty=t.ty+dt,w=Math.min(TILE,W-t.tx*TILE);if(!fits(t.d[0],w,t.tx*TILE,ty*TILE))return null;if(ty<0||ty*TILE>=H)continue;const hh=Math.min(TILE,H-ty*TILE);tiles.set(ty*c+t.tx,{tx:t.tx,ty,d:t.d.map(a=>{const o=new Float32Array(w*hh);o.set(a.subarray(0,Math.min(a.length,o.length)));return o;})});}return{...a,tiles,blade:{...a.blade},fl:fl(a.fl)};};
    for(const k of['undoS','redoS'])for(let i=this[k].length-1;i>=0;i--){const a=act(this[k][i]);if(!a)break;q[k].unshift(a);}
    q.dirty=[0,0,W-1,H-1];return q;}
  /** Optional helper: blend a heap completely (only when the player asks for it). */
  homogenise(h){this.begin('auto');let x0=1e9,y0=1e9,x1=0,y1=0,t=0,dr=0;for(const c of h.cells){const x=c%this.W,y=c/this.W|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);t+=this.h[c];}
    this.touch(x0,y0,x1,y1);const avg=this.m.map(a=>{let s=0;for(const c of h.cells)s+=a[c];return s/t;});for(const c of h.cells){for(let s=0;s<this.m.length;s++)this.m[s][c]=avg[s]*this.h[c];this.dry[c]=0;}
    for(const f of this.flakes){const c=(f.y|0)*this.W+(f.x|0);if(h.mask[c]){const k=h.cells[Math.floor(this.rnd()*h.cells.length)];f.x=k%this.W;f.y=k/this.W|0;}}this.mark(x0,y0,x1,y1);}
  remove(h,same){if(!same)this.begin('take');for(const c of h.cells){this.touch(c%this.W,c/this.W|0,c%this.W,c/this.W|0);for(const a of this.m)a[c]=0;this.h[c]=0;this.dry[c]=0;this.wk[c]=0;}this.flakes=this.flakes.filter(f=>!h.mask[(f.y|0)*this.W+(f.x|0)]);this.mark(0,0,this.W,this.H);this.active=null;}
  serialize(){this.finish();const keep=this.ids.map((id,i)=>[id,this.m[i]]).filter(([,a])=>a.some(v=>v>1e-6));return{v:1,W:this.W,H:this.H,ids:keep.map(k=>k[0]),m:keep.map(k=>k[1].slice()),dry:this.dry.slice(),blade:{...this.blade},bm:this.bladeMass,flakes:this.flakes.map(f=>({...f}))};}
  static load(o){const p=new Palette(o.W,o.H);p.ids=[...o.ids];p.m=o.m.map(a=>Float32Array.from(a));p.dry=Float32Array.from(o.dry);for(const a of p.m)for(let i=0;i<p.n;i++)p.h[i]+=a[i];p.blade=o.blade||{};p.bladeMass=o.bm||0;p.flakes=(o.flakes||[]).filter(f=>ING[f.id]&&![2,3].includes(kindOf(f.id))).map(f=>f.k==null?{...f,k:kindOf(f.id),s:clamp(f.s*.6),c:toneOf(f.id)}:f);p.dirty=[0,0,p.W-1,p.H-1];return p;}
}
