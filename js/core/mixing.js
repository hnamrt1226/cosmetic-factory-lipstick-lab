// Spectral Kubelka–Munk engine. 12 bands, 400–700 nm.
// Every ingredient has absorption K(λ) and scattering S(λ) per unit mass fraction.
// Mixtures add K and S linearly, and films are solved over a real substrate.
import{linToLab,hexToLin,clamp}from'./color.js';
export const N=12; // 25 nm bands, 400-700 nm: enough for real pigment behaviour, light enough for every pixel
const D65=[82.75,91.49,93.43,86.68,104.86,117.01,117.81,114.86,115.92,108.81,109.35,107.8,104.79,107.69,104.41,104.05,100,96.33,95.79,88.69,90.01,89.6,87.7,83.29,83.7,80.03,80.21,82.28,78.28,69.72,71.61];
const g=(x,m,a,b)=>Math.exp(-.5*((x-m)/(x<m?a:b))**2);
const M=[3.2404542,-1.5371385,-.4985314,-.969266,1.8760108,.041556,.0556434,-.2040259,1.0572252];
// T: 3×N matrix reflectance → linear sRGB (normalised so a perfect white is [1,1,1])
export const T=(()=>{const X=new Float64Array(N),Y=new Float64Array(N),Z=new Float64Array(N);
  for(let l=400.5;l<700;l++){const b=Math.min(N-1,Math.floor((l-400)/25)),q=(l-400)/10,i=Math.floor(q),d=D65[i]+(D65[i+1]-D65[i])*(q-i);
    X[b]+=d*(1.056*g(l,599.8,37.9,31)+.362*g(l,442,16,26.7)-.065*g(l,501.1,20.4,26.2));
    Y[b]+=d*(.821*g(l,568.8,46.9,40.5)+.286*g(l,530.9,16.3,31.1));
    Z[b]+=d*(1.217*g(l,437,11.8,36)+.681*g(l,459,26,13.8));}
  const s=a=>a.reduce((p,c)=>p+c,0),sx=.95047/s(X),sy=1/s(Y),sz=1.08883/s(Z);
  return[0,1,2].map(r=>Float64Array.from({length:N},(_,i)=>M[r*3]*X[i]*sx+M[r*3+1]*Y[i]*sy+M[r*3+2]*Z[i]*sz));})();
export function specToLin(R){const o=[0,0,0];for(let c=0;c<3;c++){let s=0;const t=T[c];for(let i=0;i<N;i++)s+=t[i]*R[i];o[c]=s;}return o;}
function solve(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;
  [A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];const d=A[i][i]||1e-12;
  for(let r=i+1;r<n;r++){const f=A[r][i]/d;if(f){for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i];}}}
  for(let i=n-1;i>=0;i--){let s=b[i];for(let c=i+1;c<n;c++)s-=A[i][c]*b[c];b[i]=s/(A[i][i]||1e-12);}return b;}
const cache=new Map();
/** Smoothest physically valid reflectance curve that reproduces a colour (log-tanh slope method). */
export function linToSpec(rgb){
  rgb=rgb.map(v=>clamp(v,.004,.985));const key=rgb.map(v=>v.toFixed(4)).join();if(cache.has(key))return cache.get(key);
  const z=new Float64Array(N),l=[0,0,0];
  for(let it=0;it<60;it++){
    const A=Array.from({length:N+3},()=>new Float64Array(N+3)),b=new Float64Array(N+3);let e=0;
    for(let i=0;i<N;i++){const th=Math.tanh(z[i]),d=(1-th*th)/2,tl=T[0][i]*l[0]+T[1][i]*l[1]+T[2][i]*l[2];
      const D=(i===0||i===N-1)?2:4;let r=D*z[i];if(i>0){r-=2*z[i-1];A[i][i-1]=-2;}if(i<N-1){r-=2*z[i+1];A[i][i+1]=-2;}
      A[i][i]=D-2*th*d*tl;for(let c=0;c<3;c++){A[i][N+c]=d*T[c][i];A[N+c][i]=d*T[c][i];}
      b[i]=-(r+d*tl);}
    for(let c=0;c<3;c++){let s=0;for(let i=0;i<N;i++)s+=T[c][i]*(Math.tanh(z[i])+1)/2;b[N+c]=rgb[c]-s;}
    for(const v of b)e=Math.max(e,Math.abs(v));if(e<1e-8)break;
    const s=solve(A,b);let mx=0;for(let i=0;i<N;i++)mx=Math.max(mx,Math.abs(s[i]));const k=mx>1.5?1.5/mx:1;
    for(let i=0;i<N;i++)z[i]+=k*s[i];for(let c=0;c<3;c++)l[c]+=k*s[N+c];}
  const R=Float64Array.from(z,v=>clamp((Math.tanh(v)+1)/2,.0015,.997));cache.set(key,R);return R;}
export const ksOf=R=>(1-R)*(1-R)/(2*R);
export const rInf=ks=>1+ks-Math.sqrt(ks*ks+2*ks);
/** Reflectance of a film with absorption Kx and scattering Sx (already × thickness) over substrate Rg. */
export function film(Kx,Sx,Rg){
  if(Sx<1e-6)return Rg*Math.exp(-2*Kx);
  const a=1+Kx/Sx,b=Math.sqrt(a*a-1),e=b*Sx;
  if(e<1e-5)return(Sx*(1-Rg)+Rg)/(Sx*(1-Rg)+1);
  if(e>18)return a-b;
  const x=Math.exp(-2*e),c=b*(1+x)/(1-x);
  return(1-Rg*(a-c))/(a-Rg+c);}
/** Optical constants for an ingredient: s = scattering strength per unit mass fraction. */
const oc=new Map();
export function optics(hex,s,dark=1){const k=hex+s+'_'+dark;if(oc.has(k))return oc.get(k);
  const R=linToSpec(hexToLin(hex)),K=Float64Array.from(R,v=>ksOf(v)*s*dark),o={K,s};oc.set(k,o);return o;}
/** parts: [{K:Float64Array, s:number, f:massFraction}] → mixture K, S spectra */
export function mix(parts){const K=new Float64Array(N);let S=0;
  for(const p of parts){for(let i=0;i<N;i++)K[i]+=p.K[i]*p.f;S+=p.s*p.f;}return{K,S};}
export function filmLin(m,x,substrateLin){const Rg=linToSpec(substrateLin),R=new Float64Array(N);
  for(let i=0;i<N;i++)R[i]=film(m.K[i]*x,m.S*x,Rg[i]);return specToLin(R).map(v=>clamp(v));}
/** How a formula covers, for every place where it is worn or swiped.
 *  The film has one colour, the reference colour of the formula, and one strength: how much of what lies below it hides per coat.
 *  Reflectance goes straight from the bare surface to the reference colour, the same in red, green and blue. (Solving each band
 *  as a thin film instead let blue die long before red came up, which turned a bright peach into bronze on brown lips.)
 *  K is the subtractive absorption of the reference colour, so two products worn on top of each other still mix like pigment. */
export function toBands(ref,cover){const S=-Math.log(1-clamp(cover,.02,.985));return{K:ref.map(v=>ksOf(clamp(v,.0012,.985))*S),S};}
/** One colour band of such a film over a surface of reflectance g. */
export const over=(K,S,g)=>{if(S<1e-6)return g;const q=K/S;return g+(1+q-Math.sqrt(q*q+2*q)-g)*(1-Math.exp(-S));};
/** Share of the bare lip one full coat hides: `coverage` 0–100 as shown to the player. Even a sheer tint is recognisable. */
export const coatCover=c=>.16+.82*Math.pow(clamp(c/100),.62);
export const labOf=linToLab;
