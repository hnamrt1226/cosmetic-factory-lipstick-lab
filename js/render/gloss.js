// Where a mouth catches the light. Nothing here is drawn: every map is read from the brightness the lips already have in the
// portrait, shaped by how each lip curves. So all mouths shine differently, and the maps never change between frames.
import{clamp,smooth,lerp}from'../core/color.js';import{vnoise}from'./surface.js';
/** Weighted box blur (r in pixels). */
export function blur(a,w,W,H,r){const o=new Float32Array(a.length),n=new Float32Array(a.length),t=new Float32Array(a.length),u=new Float32Array(a.length);
  for(let j=0;j<H;j++){let s=0,k=0;for(let i=-r;i<W;i++){const A=j*W+i+r,B=j*W+i-r-1;if(i+r<W){s+=a[A]*w[A];k+=w[A];}if(i-r-1>=0){s-=a[B]*w[B];k-=w[B];}if(i>=0){t[j*W+i]=s;u[j*W+i]=k;}}}
  for(let i=0;i<W;i++){let s=0,k=0;for(let j=-r;j<H;j++){const A=(j+r)*W+i,B=(j-r-1)*W+i;if(j+r<H){s+=t[A];k+=u[A];}if(j-r-1>=0){s-=t[B];k-=u[B];}if(j>=0){o[j*W+i]=s;n[j*W+i]=k;}}}
  for(let i=0;i<o.length;i++)o[i]=n[i]>1e-3?o[i]/n[i]:0;return o;}
const bump=(x,s)=>Math.exp(-((x/s)**2));
/** Adds the maps a film needs to look wet, worked out once per mouth from its bare light Y (without the photo's own sparkle):
    gA how much the lip bulges toward the viewer (0–1), gB how close each spot is to mirroring the room light (patches appear where it passes a level
    set by the gloss), gC the lip lines that break a thin film up, gD fine relief of the photo, which a thick film fills in,
    gE the crisp fine creases of the lips. The portraits are small, so up close they are soft; a film needs detail as fine as the screen. */
export function catchLight(G,Y0){const N=G.W*G.H,out=['gA','gB','gC','gD','gE'].map(k=>G[k]=new Float32Array(N));out[3].fill(1);
  // only the rectangle around the lips is worked on
  let x0=G.W,y0=G.H,x1=-1,y1=-1;for(let i=0;i<N;i++)if(G.part[i]===1||G.part[i]===2){const x=i%G.W,y=i/G.W|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y;}if(x1<0)return G;
  const W=x1-x0+1,H=y1-y0+1,n=W*H,scale=G.scale,crop=a=>{const o=new a.constructor(n);for(let j=0;j<H;j++)o.set(a.subarray((y0+j)*G.W+x0,(y0+j)*G.W+x1+1),j*W);return o;},[Y,U,V,part]=[Y0,G.U,G.V,G.part].map(crop),A=new Float32Array(n),B=new Float32Array(n),C=new Float32Array(n),R=new Float32Array(n).fill(1),E=new Float32Array(n),px=r=>Math.max(1,Math.round(r*scale));
  let lead=0,lit=0;for(const p of[2,1]){const w=new Float32Array(n),ix=[];for(let i=0;i<n;i++)if(part[i]===p){w[i]=1;ix.push(i);}if(!ix.length)continue;
    const soft=(a,r)=>blur(blur(a,w,W,H,px(r)),w,W,H,px(r)),fine=soft(Y,.4),mid=soft(Y,2.1),big=soft(Y,8);
    // how much brighter than its surroundings, on this mouth's own scale
    const v_=[];for(const i of ix)if(Math.abs(U[i])<.8&&V[i]>.15&&V[i]<.85)v_.push(mid[i]/Math.max(1e-4,big[i]));v_.sort((a,b)=>a-b);const lo=v_[v_.length*.4|0]||0,hi=Math.max(v_[v_.length*.98|0]||0,lo+1e-4),M=i=>clamp((mid[i]/Math.max(1e-4,big[i])-lo)/(hi-lo));
    // where the light of this portrait falls: height, side, spread, and which half of the lip is the brighter one
    let s=0,t=0,sv=0,su=0,L=0,Q=0;for(const i of ix){const v=V[i],u=U[i];if(v<.12||v>.88)continue;const m=M(i)**2*(1-u*u);s+=m*u;sv+=m*v;su+=m*u*u;t+=m;if(Math.abs(u)<.6)u<0?L+=mid[i]:Q+=mid[i];}t=t||1;
    const low=p===2,u0=clamp(s/t*1.1,-.14,.14),v0=clamp(.54+(sv/t-.52)*1.3,.44,.64),wide=clamp(Math.sqrt(su/t)/.36,.8,1.3),seed=(s*7.3+sv*1.7+t)%50+p*7,rnd=k=>vnoise(seed*3.1+k*5.7,k*2.3+.5)-.5;
    if(low)lead=L>=Q?-1:1;const d=lead;
    // the pads of the lip: [across, up, width, height, strength]. The groove in the middle parts them; the far one is always the weaker
    const pad=low?[[u0+d*(.23+rnd(1)*.1)*wide,v0+rnd(2)*.12,.15*wide*(1+rnd(12)*.4),.165,1],[u0-d*(.27+rnd(3)*.12)*wide,v0+.03+rnd(4)*.14,.115*wide*(1+rnd(10)*.7),.14,.84+rnd(11)*.26],[u0-d*(.05+rnd(5)*.08),v0+.05,.06,.10,.5],[d*(.55+rnd(6)*.08),v0+.02+rnd(7)*.1,.045,.11,.70],[-d*(.56+rnd(8)*.08),v0+.05+rnd(9)*.1,.05,.10,.64]]
      :[[d*(.31+rnd(1)*.08),.36+rnd(2)*.08,.10*wide,.13,.84+rnd(13)*.24],[-d*(.33+rnd(3)*.1),.40+rnd(4)*.1,.075*wide,.11,.76],[u0+rnd(5)*.05,.40+rnd(6)*.1,.05,.15,.72],[d*(.60+rnd(7)*.06),.5,.045,.10,.56]];
    // the build of the lip shapes them: a thin lip mirrors a few short slivers, a full one taller pads that sit higher, with a faint second glow below;
    // a lip that narrows to a point gathers its light in the middle; on the upper lip the light sits on the peaks of the bow
    const bd=G.build,kk=bd?(low?bd.lo/.53:bd.up/.38):1,slim=1-smooth(.62,.84,kk),full=smooth(1.16,1.36,kk),nip=bd?1-smooth(.68,.80,bd.side):0;
    if(bd)for(const q of pad){q[0]*=1-.28*nip*(low?1:.4);if(!low&&Math.abs(q[0])>.2&&Math.abs(q[0])<.5)q[0]+=Math.sign(q[0])*clamp(bd.peak-.23,-.1,.1)*.8;q[2]*=1-.38*slim-.10*full;q[3]*=1+.22*full-.20*slim;q[4]*=1-.12*slim;q[1]-=.05*full*(low?1:0);}
    if(slim>.05)for(let q=0;q<3;q++)pad.push([(q-1)*(.38+rnd(20+q)*.16)+rnd(23+q)*.1,(low?.5:.46)+rnd(26+q)*.16,.035+.02*(rnd(29+q)+.5),.10,.62*slim]);
    if(full>.05)pad.push([-d*(.12+rnd(32)*.16),low?.74:.62,.11,.07,.46*full],[d*(.38+rnd(33)*.1),low?.68:.56,.05,.09,.5*full]);
    const wide_=bd?clamp(G.build.size/39,.65,1.35):1;
    for(const i of ix){const u=U[i],v=V[i],a=Math.abs(u),x=(i%W)/scale,y=(i/W|0)/scale,m=M(i),ends=Math.pow(clamp(1-Math.pow(a,2.6)),1.2),keep=ends*smooth(.05,.24,v)*(1-smooth(.74,.92,v));
      R[i]=clamp(Y[i]/Math.max(1e-4,mid[i]),.55,1.6);
      A[i]=ends*(low?.72*bump(v-v0,.42)*(1-.22*bump(u-u0,.07))+.28*m:.62*bump(v-.42,.36)+.3*m);
      // the reflection bends with the relief, so its outline wavers instead of following a drawn shape
      const wx=(vnoise(x*.10+seed,y*.16)-.5)*.16+(vnoise(x*.30+seed,y*.26+4)-.5)*.04,wy=(vnoise(x*.12+9,y*.12+seed)-.5)*.26+(vnoise(x*.36+3,y*.2+seed)-.5)*.08;let f=0;for(const[pu,pv,wu,wv,k]of pad){const q=k*bump(u+wx-pu,wu*1.35)*bump(v+wy-pv,wv*1.35);f+=q*(1-f*.6);}
      if(low)f*=1-.5*bump(u-u0*.4+wx*.4,.05);
      const line=clamp((fine[i]/Math.max(1e-4,mid[i])-1)*3.2,-.6,.6)+(vnoise(u*34+seed,v*1.7)-.5)*.5;
      // creases fan out from the mouth line to the outline; each fades in and out along its length
      const q=u*(1.12-.2*(1-v))+(vnoise(v*2.6+seed,u*5)-.5)*.035,rg=(k,e,s)=>Math.pow(1-Math.abs(2*vnoise(q*k+s,v*e+s)-1),5),long=smooth(.25,.6,vnoise(u*9+seed,v*2.2+7));
      E[i]=(.30-rg(19,.9,seed+20)*(.45+.55*long)-rg(43,1.5,seed+60)*.5*(1.2-long)+(vnoise(x*2.1,y*1.6)-.5)*.22)*Math.min(1.1,.35+.65*wide_)*smooth(0,.10+.14*slim,v)*(1-smooth(.86,.98,v))*(1-smooth(.86,1,a));
      B[i]=keep*(f*(.80+.32*m)+.10*m)*(low?1:.92);C[i]=line*Math.min(1,keep*1.4);}
    if(slim>0)for(const i of ix)A[i]*=lerp(1,smooth(.02,.42,V[i]),slim);// a thin lip has no room for sheen right up to its outline
    for(const[q,r]of[[A,2.4-1.4*slim],[B,.5],[C,.3]]){const b=soft(q,r);for(const i of ix)q[i]=b[i]*(1-smooth(.86,.97,V[i]));}
    // the lower lip is always the main one: the upper is held back until it mirrors clearly less
    const mean=k=>{let s=0,m=0;for(const i of ix)if(Math.abs(U[i])<.5&&V[i]>.3&&V[i]<.8){s+=Math.max(0,B[i]*k-.38);m++;}return s/(m||1);};if(low)lit=mean(1);else{let k=1;while(k>.45&&mean(k)>lit*.42)k-=.03;for(const i of ix)B[i]*=k;}}
  [A,B,C,R,E].forEach((a,k)=>{for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(part[j*W+i])out[k][(y0+j)*G.W+x0+i]=a[j*W+i];});return G;}
/** Neutral light mirrored by a clear film at one pixel. a, b, c: the maps above; gl gloss, fill how far the film levels the lip lines, both 0–1.
    With little gloss the light is spread wide and thin; with more it gathers into brighter, better defined patches. Nothing switches on at a point. */
export function shine(a,b,c,gl,fill,e=0){const g2=gl*gl,P=smooth(.25,1,gl),f=b+c*(.36*(1-fill)+.09)+e*(.05+.16*(1-fill)),w=.34-.235*P,t=.60-.13*P,main=smooth(t-w,t+w,f),core=smooth(t-.05,t+.42,f);
  return a*(.012*gl+.05*g2)+main*(.05*gl+(.15+.62*core)*g2*gl)+smooth(.12,.55,c)*a*a*.13*gl*(1-fill)*smooth(.25,.6,gl);}
