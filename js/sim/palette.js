// 2.5D material simulation on a steel plate. Pure data, no DOM.
// Every cell stores the real mass of every ingredient (planar arrays), so colour AND texture mix locally,
// mass is conserved, and any spot can be sampled back into a formula.
import{ING,PAIRS}from'../data/ingredients.js';
import{optics,N,T}from'../core/mixing.js';
import{clamp,lerp,deltaE}from'../core/color.js';
import{analyse,newFormula}from'../core/formula.js';
export const PART=3600; // thickness·cells in one "phần"
const TILE=32;
export class Palette{
  constructor(W=384,H=288){this.W=W;this.H=H;const n=W*H;this.n=n;this.h=new Float32Array(n);this.dry=new Float32Array(n);this.ids=[];this.m=[];
    this.visc=new Float32Array(n);this.yld=new Float32Array(n).fill(.4);this.ok=new Uint8Array(n);
    const R=20;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=Math.max(R-x,x-(W-1-R),0),dy=Math.max(R-y,y-(H-1-R),0);this.ok[y*W+x]=x>5&&y>5&&x<W-6&&y<H-6&&Math.hypot(dx,dy)<R-5?1:0;}
    // render outputs
    this.R0=new Uint8Array(n*4);this.T2=new Uint8Array(n*4).fill(255);this.mat=new Float32Array(n*4);
    this.dirty=null;this.active=null;this.calm=0;this.blade={};this.bladeMass=0;this.flakes=[];
    this.undoS=[];this.redoS=[];this.act=null;this.rnd=Math.random;}
  slot(id){let i=this.ids.indexOf(id);if(i<0){i=this.ids.length;this.ids.push(id);this.m.push(new Float32Array(this.n));this.coef=null;}return i;}
  mark(x0,y0,x1,y1){x0=Math.max(0,x0|0);y0=Math.max(0,y0|0);x1=Math.min(this.W-1,x1|0);y1=Math.min(this.H-1,y1|0);const j=d=>d?[Math.min(d[0],x0),Math.min(d[1],y0),Math.max(d[2],x1),Math.max(d[3],y1)]:[x0,y0,x1,y1];
    this.dirty=j(this.dirty);this.active=j(this.active);this.calm=0;}
  // ---- undo: before-images of touched tiles ----
  begin(label=''){this.act={label,tiles:new Map(),blade:{...this.blade},bm:this.bladeMass,fl:this.flakes.map(f=>({...f}))};this.undoS.push(this.act);this.redoS=[];
    let s=0;for(let i=this.undoS.length-1;i>=0;i--){for(const t of this.undoS[i].tiles.values())s+=t.d.length*TILE*TILE*4;if(s>7e7||this.undoS.length-i>60){this.undoS.splice(0,i+1);break;}}}
  grab(tx,ty){const x0=tx*TILE,y0=ty*TILE,w=Math.min(TILE,this.W-x0),h=Math.min(TILE,this.H-y0),d=[this.h,this.dry,...this.m].map(a=>{const o=new Float32Array(w*h);for(let y=0;y<h;y++)o.set(a.subarray((y0+y)*this.W+x0,(y0+y)*this.W+x0+w),y*w);return o;});return{tx,ty,d};}
  touch(x0,y0,x1,y1){if(!this.act)return;const c=Math.ceil(this.W/TILE);for(let ty=Math.max(0,Math.floor(y0/TILE));ty<=Math.min(this.H-1,y1)/TILE;ty++)for(let tx=Math.max(0,Math.floor(x0/TILE));tx<=Math.min(this.W-1,x1)/TILE;tx++){const k=ty*c+tx;if(!this.act.tiles.has(k))this.act.tiles.set(k,this.grab(tx,ty));}}
  swap(a){const o={label:a.label,tiles:new Map(),blade:{...this.blade},bm:this.bladeMass,fl:this.flakes};
    for(const[k,t]of a.tiles){o.tiles.set(k,this.grab(t.tx,t.ty));const x0=t.tx*TILE,y0=t.ty*TILE,w=Math.min(TILE,this.W-x0),h=Math.min(TILE,this.H-y0),all=[this.h,this.dry,...this.m];
      all.forEach((arr,i)=>{for(let y=0;y<h;y++){const p=(y0+y)*this.W+x0;if(t.d[i])arr.set(t.d[i].subarray(y*w,y*w+w),p);else arr.fill(0,p,p+w);}});this.mark(x0,y0,x0+w,y0+h);}
    this.blade=a.blade;this.bladeMass=a.bm;this.flakes=a.fl;this.active=null;return o;}
  undo(){const a=this.undoS.pop();if(!a)return false;this.act=null;this.redoS.push(this.swap(a));return true;}
  redo(){const a=this.redoS.pop();if(!a)return false;this.act=null;this.undoS.push(this.swap(a));return true;}
  // ---- mass transfer primitives ----
  move(a,b,f){if(a===b||f<=0)return;if(f>1)f=1;const m=this.m;for(let s=0;s<m.length;s++){const A=m[s],d=A[a]*f;if(d){A[a]-=d;A[b]+=d;}}let d=this.h[a]*f;this.h[a]-=d;this.h[b]+=d;d=this.dry[a]*f;this.dry[a]-=d;this.dry[b]+=d;}
  /** Swap equal mass q between two cells: composition mixes, thickness does not change. */
  swapMass(a,b,k){const ha=this.h[a],hb=this.h[b];if(ha<1e-4||hb<1e-4||a===b)return;const q=k*Math.min(ha,hb),fa=q/ha,fb=q/hb,m=this.m;
    for(let s=0;s<m.length;s++){const A=m[s],x=A[a]*fa,y=A[b]*fb;A[a]+=y-x;A[b]+=x-y;}const D=this.dry,x=D[a]*fa,y=D[b]*fb;D[a]+=y-x;D[b]+=x-y;}
  addMix(i,parts,tot,q,dry=0){for(const[s,v]of parts)this.m[s][i]+=v/tot*q;this.h[i]+=q;this.dry[i]+=dry*q;}
  mass(){let s=this.bladeMass;for(let i=0;i<this.n;i++)s+=this.h[i];return s/PART;}
  // ---- placing ingredients ----
  /** Place a formula's parts at (x,y). shape: drop | tube | jar | mousse | jelly | powder | slice | sprinkle */
  place(x,y,parts,mass,shape='jar'){
    const P=Object.entries(parts).filter(e=>e[1]>0).map(([id,v])=>[this.slot(id),v]),tot=P.reduce((a,b)=>a+b[1],0);if(!tot)return;const Q=mass*PART,r0=this.rnd,ph=r0()*6.28;
    const H0={drop:1.7,tube:3.4,jar:3.6,mousse:4.2,jelly:4.4,powder:2.6,slice:5,sprinkle:.5}[shape]||3;
    let R=Math.sqrt(Q/(Math.PI*H0*(shape==='slice'?.95:.55)));if(shape==='powder')R=Math.max(R,2.2);if(shape==='sprinkle')R=Math.max(5,R*1.9);const m=Math.ceil(R*1.9+2);x|=0;y|=0;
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
      else q=d<1.3&&r0()<.3*(1.3-d)?r0():0;
      if(q>0){w.push(q);ix.push(c);sum+=q;}}
    if(!sum){return;}
    const dry=shape==='powder'?1:0;for(let k=0;k<w.length;k++)this.addMix(ix[k],P,tot,Q*w[k]/sum,dry);
    this.spawnFlakes(parts,tot,mass,x,y,R);this.mark(x-m,y-m,x+m,y+m);}
  spawnFlakes(parts,tot,mass,x,y,R){for(const id in parts){const g=ING[id];if(g?.kind!=='glitter')continue;const n=Math.min(260,Math.round(parts[id]/tot*mass*(g.size>.9?170:g.size<.2?420:300)));
    for(let i=0;i<n&&this.flakes.length<1400;i++){const a=this.rnd()*6.283,r=Math.sqrt(this.rnd())*R*1.1;this.flakes.push({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,s:g.size*(.55+this.rnd()*.9),p:this.rnd()*6.28,c:g.multi?[.55+.45*Math.sin(i),.55+.45*Math.sin(i+2.1),.55+.45*Math.sin(i+4.2)]:g.rgb,id});}}}
  // ---- spatula ----
  startStroke(){const k=[];for(let i=0;i<48;i++)k.push(this.rnd());const g=[];for(let i=0;i<160;i++){const q=i/3.7,a=q|0,t=q-a,u=t*t*(3-2*t);g.push(clamp((lerp(k[a%48],k[(a+1)%48],u)-.5)*1.5+.5));}this.groove=g;this.walk=0;}
  /** Drag the blade edge. a = blade angle (edge direction), w = edge length in cells,
   *  press 0..1, scrape true = gather to one side, false = spread. Returns {work, metal} for sound. */
  drag(x0,y0,x1,y1,a,w,press=.5,scrape=false){
    const L=Math.hypot(x1-x0,y1-y0);if(L<.05)return{work:0,metal:0};const ex=Math.cos(a),ey=Math.sin(a);let nx=-ey,ny=ex;const mx=(x1-x0)/L,my=(y1-y0)/L;if(nx*mx+ny*my<0){nx=-nx;ny=-ny;}
    const along=Math.abs(nx*mx+ny*my),st=Math.ceil(L/.7),nb=Math.ceil(w/.72),W=this.W,h=this.h,ok=this.ok,r=w/2+12;
    this.touch(Math.min(x0,x1)-r,Math.min(y0,y1)-r,Math.max(x0,x1)+r,Math.max(y0,y1)+r);
    const gap0=scrape?lerp(.12,.02,press):lerp(1.15,.22,press),take=scrape?.985:lerp(.88,.95,press);let work=0,metal=0;
    const at=(px,py)=>{const X=Math.round(px),Y=Math.round(py);if(X<0||Y<0||X>=W||Y>=this.H)return-1;const c=Y*W+X;return ok[c]?c:-1;};
    // material carried on the blade goes back down in front of the edge
    if(this.bladeMass>0){const q=Math.min(this.bladeMass,Math.max(6,this.bladeMass*.12*L)),P=Object.entries(this.blade).map(([id,v])=>[this.slot(id),v]),tot=P.reduce((s,e)=>s+e[1],0),k=Math.ceil(w*.5);let put=0;
      for(let i=0;i<k;i++){const t=(i/(k-1)-.5)*w*.6,c=at(x0+ex*t+nx*2,y0+ey*t+ny*2);if(c>=0){this.addMix(c,P,tot,q/k);put+=q/k;}}
      const f=1-put/this.bladeMass;for(const id in this.blade)this.blade[id]*=f;this.bladeMass-=put;if(this.bladeMass<.5){/* smear the last trace */}}
    for(let s=1;s<=st;s++){const cx=lerp(x0,x1,s/st),cy=lerp(y0,y1,s/st);this.walk+=L/st;
      for(let b=0;b<nb;b++){const u=nb>1?b/(nb-1)*2-1:0,t=u*w/2,back=Math.pow(Math.abs(u),5)*3.2,px=cx+ex*t-nx*back,py=cy+ey*t-ny*back,c=at(px,py);if(c<0)continue;const hc=h[c];if(hc<.004){metal++;continue;}
        const vi=this.visc[c],gr=this.groove[b%160],g=gap0*(.25+1.5*gr)*(.55+.75*vi)*(1+.0*s);
        // the blade edge: excess goes to the pile ahead, corners leave little ridges
        const ax=px+nx*1.45,ay=py+ny*1.45,A=at(ax,ay);
        if(hc>g&&A>=0){let f=(hc-g)/hc*take*(.35+.65*along);const side=Math.abs(u)>.86;let to=A;
          if(side){const o=at(px+ex*Math.sign(u)*2.2,py+ey*Math.sign(u)*2.2);if(o>=0&&h[o]<4){this.move(c,o,f*.3);f*=.7;}}
          if(0);
          else if(h[A]>6.5){const o=at(ax+ex*Math.sign(u||1)*3.2,ay+ey*Math.sign(u||1)*3.2);if(o>=0&&h[o]<h[A])to=o;else f*=.35;}
          work+=hc*f;this.move(c,to,f);}
        for(const bk of[1.25,2.6]){const P=at(px-nx*bk,py-ny*bk);if(P>=0&&h[P]>.05){const q=h[c]-h[P];if(Math.abs(q)<1.6&&h[c]>.05){if(q>0)this.move(c,P,q*.4/h[c]);else this.move(P,c,-q*.4/h[P]);}}}
        // shear mixing right at the edge and inside the pile
        const kx=(.20+.25*(1-vi))*(scrape?.8:1),B1=at(ax+ex*1.2,ay+ey*1.2);if(A>=0){this.swapMass(c,A,kx);if(B1>=0)this.swapMass(A,B1,kx*.9);
          {const F=at(ax+nx*1.6+ex*(this.rnd()-.5)*(18),ay+ny*1.6+ey*(this.rnd()-.5)*(18));if(F>=0)this.swapMass(A,F,kx*2);}}
        if(this.dry[c]>0){const base=1-this.dry[c]/Math.max(h[c],1e-6);this.dry[c]*=1-.055*clamp(base*3);}}
      // glitter rides with the pile
      }
    const dx=x1-x0,dy=y1-y0;for(const f of this.flakes){const rx=f.x-x0,ry=f.y-y0,t=rx*ex+ry*ey,d=rx*nx+ry*ny,go=dx*nx+dy*ny;if(Math.abs(t)<w/2&&d>-1&&d<go+4&&this.rnd()<.82){const k=Math.max(0,go-d+this.rnd()*2.5);const X=f.x+nx*k+(this.rnd()-.5)*1.4,Y=f.y+ny*k+(this.rnd()-.5)*1.4,c=at(X,Y);if(c>=0){f.x=X;f.y=Y;f.p+=.7;}}}
    this.mark(Math.min(x0,x1)-r,Math.min(y0,y1)-r,Math.max(x0,x1)+r,Math.max(y0,y1)+r);
    return{work:work/L/w,metal:metal/(st*nb)};}
  /** Lift the blade: some of the pile stays on it. */
  lift(x,y,a,w,dirx,diry,k=.1){let nx=-Math.sin(a),ny=Math.cos(a);if(nx*dirx+ny*diry<0){nx=-nx;ny=-ny;}const ex=Math.cos(a),ey=Math.sin(a);const cap=w*9;
    for(let b=0;b<w;b++)for(let d=0;d<4;d++){const X=Math.round(x+ex*(b-w/2)+nx*d),Y=Math.round(y+ey*(b-w/2)+ny*d);if(X<0||Y<0||X>=this.W||Y>=this.H)continue;const c=Y*this.W+X;if(this.h[c]>.5&&this.bladeMass<cap)this.toBlade(c,k);}
    this.mark(x-w,y-w,x+w,y+w);}
  toBlade(c,f){for(let s=0;s<this.m.length;s++){const d=this.m[s][c]*f;if(d){this.m[s][c]-=d;this.blade[this.ids[s]]=(this.blade[this.ids[s]]||0)+d;}}const q=this.h[c]*f;this.h[c]-=q;this.dry[c]*=1-f;this.bladeMass+=q;return q;}
  scoop(x,y,R,maxPart=1.5){this.touch(x-R,y-R,x+R,y+R);const list=[];let tot=0;this.disc(x,y,R,(c,d)=>{if(this.h[c]>.02){const f=.94*clamp((1-d)*3);list.push([c,f]);tot+=this.h[c]*f;}});const k=Math.min(1,Math.max(0,maxPart*PART-this.bladeMass)/(tot||1));let q=0;for(const[c,f]of list)q+=this.toBlade(c,f*k);
    const keep=[];for(const f of this.flakes)if(Math.hypot(f.x-x,f.y-y)<R*.9&&this.rnd()<k){}else keep.push(f);this.flakes=keep;this.mark(x-R,y-R,x+R,y+R);return q/PART;}
  drop(x,y,frac=1){if(this.bladeMass<1)return 0;const q=this.bladeMass*frac/PART,p={...this.blade};this.place(x,y,p,q,'jar');for(const id in this.blade)this.blade[id]*=1-frac;this.bladeMass*=1-frac;if(frac===1){this.blade={};this.bladeMass=0;}return q;}
  cleanBlade(){this.blade={};this.bladeMass=0;}
  disc(x,y,R,fn){for(let j=Math.max(0,y-R|0);j<=Math.min(this.H-1,y+R);j++)for(let i=Math.max(0,x-R|0);i<=Math.min(this.W-1,x+R);i++){const d=Math.hypot(i-x,j-y)/R,c=j*this.W+i;if(d<1&&this.ok[c])fn(c,d);}}
  cut(x0,y0,x1,y1){const L=Math.hypot(x1-x0,y1-y0);if(L<.1)return;const nx=-(y1-y0)/L,ny=(x1-x0)/L,st=Math.ceil(L/.6);this.touch(Math.min(x0,x1)-10,Math.min(y0,y1)-10,Math.max(x0,x1)+10,Math.max(y0,y1)+10);
    for(let s=0;s<=st;s++)for(let o=0;o<=2.4;o+=.6)for(const g of[-1,1]){const x=lerp(x0,x1,s/st),y=lerp(y0,y1,s/st),A=Math.round(y+ny*g*o)*this.W+Math.round(x+nx*g*o),B=Math.round(y+ny*g*(o+2.4))*this.W+Math.round(x+nx*g*(o+2.4));if(this.ok[A]&&this.ok[B]&&this.h[A]>.02)this.move(A,B,.9);}
    this.mark(Math.min(x0,x1)-8,Math.min(y0,y1)-8,Math.max(x0,x1)+8,Math.max(y0,y1)+8);this.active=null;}
  wipe(x,y,R,k=.5){this.touch(x-R,y-R,x+R,y+R);this.disc(x,y,R,(c,d)=>{let f=1-k*clamp((1-d)*2.5);if(this.h[c]*f<.02)f=0;for(const a of this.m)a[c]*=f;this.h[c]*=f;this.dry[c]*=f;});this.flakes=this.flakes.filter(f=>Math.hypot(f.x-x,f.y-y)>R*.85||this.rnd()>k);this.mark(x-R,y-R,x+R,y+R);}
  clear(){this.begin('clear');this.touch(0,0,this.W,this.H);for(const a of this.m)a.fill(0);this.h.fill(0);this.dry.fill(0);this.flakes=[];this.cleanBlade();this.mark(0,0,this.W,this.H);this.active=null;}
  // ---- settling: liquids level, pastes hold their ridges ----
  relax(it=1){if(!this.active)return false;const[x0,y0,x1,y1]=this.active,W=this.W,h=this.h,ok=this.ok;let flux=0;this.touch(x0-1,y0-1,x1+2,y1+2);
    for(let k=0;k<it;k++)for(let j=Math.max(1,y0-1);j<=Math.min(this.H-3,y1+1);j++)for(let i=Math.max(1,x0-1);i<=Math.min(W-3,x1+1);i++){const c=j*W+i;if(!ok[c])continue;
      for(let q=0;q<2;q++){const d=q?c+W:c+1;if(!ok[d])continue;const df=h[c]-h[d],a=df>0?c:d,b=df>0?d:c,ad=Math.abs(df);if(ad<.03)continue;const y=this.yld[a];if(ad<=y)continue;
        if(h[b]<.03&&h[a]<.35+1.9*this.visc[a]+y*.6)continue;const f=(ad-y)*.17*(1-this.visc[a]*.55)/h[a];if(f*h[a]<.002)continue;this.move(a,b,f);if(h[b]>.05)this.swapMass(a,b,.012*(1-this.visc[a]));flux+=f*h[a];}}
    if(flux>0)this.dirty=this.dirty?[Math.min(this.dirty[0],x0-1),Math.min(this.dirty[1],y0-1),Math.max(this.dirty[2],x1+1),Math.max(this.dirty[3],y1+1)].map((v,i)=>clamp(v,0,(i%2?this.H:W)-1)):[Math.max(0,x0-1),Math.max(0,y0-1),Math.min(W-1,x1+1),Math.min(this.H-1,y1+1)];
    this.active=[Math.max(0,x0-1),Math.max(0,y0-1),Math.min(W-1,x1+1),Math.min(this.H-1,y1+1)];
    if(flux<.4||++this.calm>140){this.active=null;}return flux>0;}
  // ---- derived look: spectral colour + material per cell ----
  coefs(){if(this.coef&&this.coef.length===this.ids.length)return this.coef;this.pairs=PAIRS.filter(p=>this.ids.includes(p[0])&&this.ids.includes(p[1])&&p[2].gloss).map(p=>[this.ids.indexOf(p[0]),this.ids.indexOf(p[1]),p[2].gloss]);
    return this.coef=this.ids.map(id=>{const i=ING[id],o=optics(i.hex,i.s,i.dark??1),base=i.kind==='base';return{K:o.K,s:o.s,base:base?1:0,pig:i.kind==='pigment'?1:0,gl:i.kind==='glitter'?1:0,g:base?i.p.gloss:i.fx?.gloss||0,v:base?i.p.visc:i.fx?.visc||0,creep:i.look?.creep||0,foam:i.look?.foam||0,grain:i.look?.grain||0,el:i.look?.elastic||0};});}
  shade(){const D=this.dirty;if(!D)return null;this.dirty=null;const C=this.coefs(),n=C.length,W=this.W,K=new Float64Array(N),[x0,y0,x1,y1]=D,m=this.m;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const c=y*W+x,p=c*4,H=this.h[c];if(H<.008){if(this.mat[p]!==0||this.T2[p]!==255){this.R0[p]=this.R0[p+1]=this.R0[p+2]=0;this.T2[p]=this.T2[p+1]=this.T2[p+2]=255;this.mat[p]=this.mat[p+1]=this.mat[p+2]=this.mat[p+3]=0;}this.visc[c]=0;continue;}
      K.fill(0);let S=0,B=0,g=0,v=0,cr=0,fo=0,gr=0,el=0,pg=0,ag=0,av=0;
      for(let s=0;s<n;s++){const q=m[s][c];if(q<1e-6)continue;const o=C[s];S+=o.s*q;const k=o.K;for(let i=0;i<N;i++)K[i]+=k[i]*q;
        if(o.base){B+=q;g+=o.g*q;v+=o.v*q;cr+=o.creep*q;fo+=o.foam*q;gr+=o.grain*q;el+=o.el*q;}else{ag+=o.g*q;av+=o.v*q;if(o.pig)pg+=q;}}
      const f=pg/H;if(B>1e-5){g/=B;v/=B;cr/=B;fo/=B;gr/=B;el/=B;for(const[a,b,z]of this.pairs)g+=z*4*(m[a][c]/B)*(m[b][c]/B);}else{g=4;v=88;gr=1;}
      g=clamp((g+ag/H-f*55)/100);v=clamp((v+av/H+f*38)/100);gr=clamp(gr+f*.5);const dr=this.dry[c]/H;if(dr>.02){g*=1-dr;gr=Math.max(gr,dr);v=Math.max(v,dr*.8);}
      this.visc[c]=v;this.yld[c]=.035+1.35*v*(1-cr)**3+dr*.5;
      let r=0,gg=0,b=0,t0=0,t1=0,t2=0;const sx=Math.max(S,1e-5);
      for(let i=0;i<N;i++){const a=1+K[i]/sx,bb=Math.sqrt(Math.max(a*a-1,1e-9)),e=bb*sx;let R,Tr;if(e>12){R=a-bb;Tr=0;}else{const E=Math.exp(-2*e),sh=(1-E)/2,ch=(1+E)/2,den=a*sh+bb*ch;R=sh/den;Tr=bb*Math.exp(-e)/den;Tr*=Tr;}
        r+=T[0][i]*R;gg+=T[1][i]*R;b+=T[2][i]*R;t0+=T[0][i]*Tr;t1+=T[1][i]*Tr;t2+=T[2][i]*Tr;}
      this.R0[p]=255*Math.sqrt(clamp(r));this.R0[p+1]=255*Math.sqrt(clamp(gg));this.R0[p+2]=255*Math.sqrt(clamp(b));this.R0[p+3]=255*clamp(gr);
      this.T2[p]=255*Math.sqrt(clamp(t0));this.T2[p+1]=255*Math.sqrt(clamp(t1));this.T2[p+2]=255*Math.sqrt(clamp(t2));this.T2[p+3]=255*clamp(dr);
      this.mat[p]=H;this.mat[p+1]=g;this.mat[p+2]=fo;this.mat[p+3]=el;}
    // bleed colour (not height) into the bare rim so edges stay clean when magnified
    const E=[Math.max(1,x0-1),Math.max(1,y0-1),Math.min(W-2,x1+1),Math.min(this.H-2,y1+1)],R=this.R0,T2=this.T2,M=this.mat,h=this.h;
    for(let y=E[1];y<=E[3];y++)for(let x=E[0];x<=E[2];x++){const c=y*W+x;if(h[c]>=.008)continue;let w=0;const o=[0,0,0,0,0,0,0,0,0,0,0];
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const d=c+j*W+i;if(h[d]<.008)continue;const p=d*4;w++;for(let k=0;k<4;k++){o[k]+=R[p+k];o[4+k]+=T2[p+k];}for(let k=1;k<4;k++)o[7+k]+=M[p+k];}
      const p=c*4;if(!w){if(R[p+3]||T2[p]!==255){R[p]=R[p+1]=R[p+2]=R[p+3]=0;T2[p]=T2[p+1]=T2[p+2]=255;T2[p+3]=0;}M[p]=M[p+1]=M[p+2]=M[p+3]=0;continue;}
      for(let k=0;k<4;k++){R[p+k]=o[k]/w;T2[p+k]=o[4+k]/w;}M[p]=0;for(let k=1;k<4;k++)M[p+k]=o[7+k]/w;}
    return E;}
  // ---- reading the plate back ----
  /** Formula of the material inside a disc (mass in phần), or null if the steel is bare there. */
  sample(x,y,R,form='liquid'){const f=newFormula(form);let t=0;this.disc(x,y,R,c=>{if(this.h[c]<.01)return;t+=this.h[c];for(let s=0;s<this.m.length;s++)if(this.m[s][c]>0)f.parts[this.ids[s]]=(f.parts[this.ids[s]]||0)+this.m[s][c];});
    if(t<1)return null;for(const k in f.parts){f.parts[k]/=PART;if(f.parts[k]<1e-9)delete f.parts[k];}return f;}
  /** Connected heap under a point: cells, formula and how evenly it is mixed (0..1). */
  heap(x,y,form='liquid'){const W=this.W;x|=0;y|=0;let s=-1,bd=99;for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const c=(y+j)*W+x+i;if(x+i<0||x+i>=W||y+j<0||y+j>=this.H)continue;const d=Math.hypot(i,j);if(this.h[c]>.12&&d<bd){bd=d;s=c;}}if(s<0)return null;
    const seen=new Uint8Array(this.n),st=[s],cells=[];seen[s]=1;while(st.length){const c=st.pop();cells.push(c);for(const d of[c-1,c+1,c-W,c+W,c-W-1,c+W+1,c-W+1,c+W-1])if(d>=0&&d<this.n&&!seen[d]&&this.ok[d]&&this.h[d]>.09){seen[d]=1;st.push(d);}}
    return this.describe(cells,seen,form);}
  describe(cells,mask,form='liquid'){const f=newFormula(form);let t=0;for(const c of cells){t+=this.h[c];for(let s=0;s<this.m.length;s++)if(this.m[s][c]>1e-7)f.parts[this.ids[s]]=(f.parts[this.ids[s]]||0)+this.m[s][c];}
    for(const k in f.parts)f.parts[k]/=PART;
    // evenness: compare small mass-weighted patches with the average colour and gloss
    const a=analyse(f),G=7,bk=new Map();for(const c of cells){const k=((c/this.W/G)|0)*1000+((c%this.W)/G|0);let b=bk.get(k);if(!b)bk.set(k,b={t:0,p:{}});b.t+=this.h[c];for(let s=0;s<this.m.length;s++)if(this.m[s][c]>1e-7)b.p[this.ids[s]]=(b.p[this.ids[s]]||0)+this.m[s][c];}
    let e=0,w=0;const L=[...bk.values()].sort((x,y)=>y.t-x.t).slice(0,70),pts=[];for(const b of L){const q=analyse({form,parts:b.p}),d=deltaE(q.bulkLab,a.bulkLab)+Math.abs(q.props.gloss-a.props.gloss)*.35+Math.abs(q.props.shimmer-a.props.shimmer)*.1;e+=d*b.t;w+=b.t;pts.push([q.bulkLab[0],b.p,b.t]);}
    pts.sort((x,y)=>x[0]-y[0]);const even=clamp(1-(e/(w||1)-.4)/14),half=(i,j)=>{const o={};for(const q of pts.slice(i,j))for(const k in q[1])o[k]=(o[k]||0)+q[1][k];return{form,parts:o};};
    return{cells,mask,f,mass:t/PART,even,streaks:even<.9&&pts.length>3?[half(0,Math.ceil(pts.length*.35)),half(Math.floor(pts.length*.65))]:null};}
  /** Optional helper: blend a heap completely (only when the player asks for it). */
  homogenise(h){this.begin('auto');let x0=1e9,y0=1e9,x1=0,y1=0,t=0,dr=0;for(const c of h.cells){const x=c%this.W,y=c/this.W|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);t+=this.h[c];}
    this.touch(x0,y0,x1,y1);const avg=this.m.map(a=>{let s=0;for(const c of h.cells)s+=a[c];return s/t;});for(const c of h.cells){for(let s=0;s<this.m.length;s++)this.m[s][c]=avg[s]*this.h[c];this.dry[c]=0;}
    for(const f of this.flakes){const c=(f.y|0)*this.W+(f.x|0);if(h.mask[c]){const k=h.cells[Math.floor(this.rnd()*h.cells.length)];f.x=k%this.W;f.y=k/this.W|0;}}this.mark(x0,y0,x1,y1);}
  remove(h){this.begin('take');for(const c of h.cells){this.touch(c%this.W,c/this.W|0,c%this.W,c/this.W|0);for(const a of this.m)a[c]=0;this.h[c]=0;this.dry[c]=0;}this.flakes=this.flakes.filter(f=>!h.mask[(f.y|0)*this.W+(f.x|0)]);this.mark(0,0,this.W,this.H);this.active=null;}
  serialize(){const keep=this.ids.map((id,i)=>[id,this.m[i]]).filter(([,a])=>a.some(v=>v>1e-6));return{v:1,W:this.W,H:this.H,ids:keep.map(k=>k[0]),m:keep.map(k=>k[1].slice()),dry:this.dry.slice(),blade:{...this.blade},bm:this.bladeMass,flakes:this.flakes.map(f=>({...f}))};}
  static load(o){const p=new Palette(o.W,o.H);p.ids=[...o.ids];p.m=o.m.map(a=>Float32Array.from(a));p.dry=Float32Array.from(o.dry);for(const a of p.m)for(let i=0;i<p.n;i++)p.h[i]+=a[i];p.blade=o.blade||{};p.bladeMass=o.bm||0;p.flakes=o.flakes||[];p.dirty=[0,0,p.W-1,p.H-1];return p;}
}
