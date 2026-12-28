// Five effect pigments, each with its own optics. The same description feeds the plate, the paper and the lips:
//   fine   star dust: a dense mist of tiny platelets, only those that face the light flash
//   large  crystal flakes: few, big, broken plates with two facets, see-through
//   pearl  mother-of-pearl: no grains at all, a soft inner light that follows the roundness
//   metal  mirror: dark and bright bands bent by the surface, no grains
//   multi  aurora: thin films whose hue turns with the angle, over a faint coloured veil
// Nothing here touches a recipe or its score.
import{clamp,lerp,hexToLin}from'../core/color.js';import{tones}from'../../assets/nhu/finish.js';
export const KINDS=['fine','large','pearl','metal','multi'];
/** Kind of an effect ingredient; the older plain colours (g_silver, g_gold …) are star dust. */
export const kindOf=id=>{const k=KINDS.indexOf(id.split('_')[1]);return k<0?0:k;};
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,a=f*f*(3-2*f),b=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b);};
const TONE=Object.fromEntries(Object.entries(tones).map(([k,v])=>[k,hexToLin(v)]));
/** Colour of an effect ingredient in linear light, from the asset kit. */
export const toneOf=id=>{const[,a,b]=id.split('_');return TONE[b||a]||TONE.silver;};
/** How strongly a share of the mass shows, 0–1. Dull, powdery mixtures bury flakes; veils and mirrors suffer less. */
export const strength=(share,k,dull=1)=>1-Math.exp(-share*(k===2||k===3?lerp(1,dull,.5):dull)/.042);
/** What the effects in a recipe look like: strength and colour of each kind, and the average colour. shares: id → share of the mass. */
export function fxOf(shares,dull=1){const s=[0,0,0,0,0],t=[0,0,0,0,0].map(()=>[0,0,0]),gc=[0,0,0];let any=0;for(const id in shares){if(!id.startsWith('g_'))continue;const k=kindOf(id),v=shares[id],c=toneOf(id);s[k]+=v;for(let i=0;i<3;i++)t[k][i]+=c[i]*v;}
  const fx=s.map((v,k)=>v?strength(v,k,dull):0),tn=t.map((c,k)=>s[k]?c.map(v=>v/s[k]):null);fx.forEach((v,k)=>{if(v){any+=v;for(let i=0;i<3;i++)gc[i]+=tn[k][i]*v;}});if(any)for(let i=0;i<3;i++)gc[i]/=any;return{fx,tones:tn,gc:any?gc:[1,1,1],any};}
// size of a grid cell (lip units), radius of a flake as a share of it, how many cells are filled at full strength
const GRID=[[1.02,.20,.36,.62],null,null,null,[2.5,.18,.42,.36]];GRID[1]=[5.2,.17,.44,.50];
const cache=new Map();
/** Flake positions for a picture of W×H pixels at `s` pixels per unit: cover, rarity and the two tilts of the facet. Built once. */
export function layer(k,W,H,s){const key=[k,W,H,s.toFixed(3)].join(),old=cache.get(key);if(old)return old;const n=W*H,[c0,r0,r1]=GRID[k],c=Math.max(k?3:2.3,c0*s),b=new Uint8Array(n),t=new Uint8Array(n),ax=new Int8Array(n),ay=new Int8Array(n),z=k*131+7;
  for(let j=0;j<H;j++){for(let i=0;i<W;i++){const u=(i*.829+j*.559)/c,v0=(j*.829-i*.559)/c,cx=Math.floor(u),cy=Math.floor(v0), /* the grid is turned, so no rows line up with the picture */q=hash(cx+z,cy*3+z),r=lerp(r0,r1,q*q),room=.5-r,ox=.5+(hash(cx+z*3,cy)-.5)*2*room,oy=.5+(hash(cx,cy+z*5)-.5)*2*room,x=u-cx-ox,y=v0-cy-oy,an=hash(cx+9,cy+z)*6.283,ca=Math.cos(an),sa=Math.sin(an),X=x*ca+y*sa,Y=-x*sa+y*ca;
    // a broken plate: four straight sides, none of them square to the others
    const d=k?Math.max(Math.abs(X)*.95+Y*.32,-X*.45-Y*1.12,Y*1.25-X*.2,X*.7-Y*.72):Math.hypot(X,Y*1.25),m=j*W+i;b[m]=255*clamp((r*(k?.86:1)-d)*c+.5);if(!b[m])continue;t[m]=255*hash(cx+17,cy*7+31+z);
    const f=k===1&&X*.8+Y*.5>r*.12?-1:1,v=hash(cx+z,cy+3)*6.283,l=Math.sqrt(hash(cx+3,cy+z))*(k===1?.8:1);ax[m]=127*Math.cos(v)*l*f;ay[m]=127*Math.sin(v)*l*(f<0?.35:1);}}
  const o={b,t,ax,ay};cache.set(key,o);if(cache.size>10)cache.delete(cache.keys().next().value);return o;}
/** Bands a curved mirror shows of a bright room, for a tilt h. */
export const bands=h=>.50+.95*Math.exp(-(((h+.28)/.20)**2))+.42*Math.exp(-(((h-.46)/.15)**2))-.22*Math.exp(-(((h-.08)/.17)**2));
const C=[0,0,0];
/** Adds the effect to a colour in linear light. e: the five strengths here; T(k): [r,g,b] of that kind; (x,y) in units, i the pixel,
 *  (nx,ny) how the surface leans, (hx,hy) the lean that mirrors the light, tl how far the light has turned, gl shine of the film. */
export function glow(r,g,b,e,T,L,i,x,y,nx,ny,hx,hy,tl,gl){
  C[0]=r;C[1]=g;C[2]=b;const px=nx-hx,py=ny-hy;
  if(e[2]>.01){const t=T(2),w=noise(x*.045+3,y*.09+x*.02),d=px*px+py*py,s=e[2]*(.60*Math.exp(-d*3.4)*(.72+.5*w)+.07),edge=e[2]*.13*clamp(nx*nx+ny*ny);for(let c=0;c<3;c++){const q=C[c],a=.42*t[c]+.58;C[c]=q+(1-q)*(a*s*.58+edge*[.95,.72,.9][c]);}}
  if(e[3]>.01){const t=T(3),h=ny*1.02+nx*.42+(noise(x*.03,y*.05+5)-.5)*.22+Math.sin(tl)*.04,m=bands(h),a=.70*e[3];for(let c=0;c<3;c++){const q=C[c],base=q*.52+(q*.55+.45)*t[c]*.40;C[c]=lerp(q,base*m*1.22+.20*Math.max(0,m-1)*(.4+.6*t[c]),a);}}
  if(e[4]>.01){const p=x*.045-y*.03+nx*2.6+ny*2+tl,s=e[4]*(.07+.13*Math.exp(-(px*px+py*py)*2)),u=.5+.5*Math.cos(p);C[0]+=(1-C[0])*s*(.18+.72*u);C[1]+=(1-C[1])*s*(.62-.42*u);C[2]+=(1-C[2])*s*.95;}
  for(const k of FL){const v=e[k];if(v<=.01)continue;const l=L(k),cv=l.b[i];if(!cv||l.t[i]>v*GRID[k][3]*255)continue;const wx=l.ax[i]/127,wy=l.ay[i]/127,ct=Math.cos(tl*.5),st=Math.sin(tl*.5),ux=px+(wx*ct-wy*st)*(k?.75:.95),uy=py+(wx*st+wy*ct)*(k?.75:.95),d=ux*ux+uy*uy,a=cv/255*(.55+.45*gl),t=T(k);
    if(k===0){const f=Math.exp(-d*8),q=a*(.07+1.0*f);for(let c=0;c<3;c++)C[c]+=q*lerp(t[c],1,f*.25)*(1-C[c]*.45);}
    else if(k===1){const f=Math.exp(-d*3.2),q=a*(.30+.45*f);for(let c=0;c<3;c++)C[c]=lerp(C[c],C[c]*.35+t[c]*(.22+.95*f)+.10*f,q);}
    else{const f=Math.exp(-d*4),p=wx*3+nx*4+ny*3+x*.05+tl*1.6,co=Math.cos(p),q=a*(.10+.78*f);C[0]=lerp(C[0],.46+.40*co,q);C[1]=lerp(C[1],.46-.30*co+.08*f,q);C[2]=lerp(C[2],.92,q);}}
  return C;}
const FL=[1,4,0];
/** Colour of one kind where several paints may lie: the local average, moved by how that kind differs from the average of its paint. */
export const offsets=(p,o=[])=>{for(const q of[p,...(p.streaks||[])])q.tones?.forEach((t,k)=>{if(t)o[k]=t.map((v,c)=>v-q.gc[c]);});return o;};
