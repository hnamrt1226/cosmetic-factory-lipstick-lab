// Names for textures. A mixture is measured first; the name is whichever known texture its measured
// properties are closest to. Nothing here ever changes how a mixture behaves.
import{ING,CORE}from'../data/ingredients.js';
import{analyse}from'./formula.js';
/** id, name, and the mixture whose properties define it. */
const D=[
['matte','Lì','Matte',{matte:1}],['creamy','Kem','Cream',{creamy:1}],['gloss','Bóng','Gloss',{gloss:1}],['jelly','Thạch','Jelly',{jelly:1}],['water','Tint nước','Water Tint',{water:1}],['milky','Sữa','Milk',{milky:1}],
['velvet','Nhung','Velvet',{matte:1,creamy:1}],['satin','Satin','Satin',{creamy:1,gloss:1}],['geltint','Gel tint','Gel Tint',{water:1,jelly:1}],['milktint','Tint sữa','Milky Tint',{water:1,milky:1}],['glass','Bóng kính','Glass Gloss',{gloss:1,jelly:1}],['milkjelly','Thạch sữa','Milky Jelly',{jelly:1,milky:1}],['mousse','Mousse','Mousse',{matte:1,creamy:1,milky:1}],
['softmatte','Lì mềm','Soft Matte',{matte:1,milky:1}],['butter','Bơ','Butter',{creamy:1,milky:1}],['mud','Bùn mịn','Lip Mud',{matte:1,jelly:1}],['semimatte','Bán lì','Semi-Matte',{matte:1,gloss:1}],['mattetint','Tint lì','Matte Tint',{matte:1,water:1}],['creamtint','Tint kem','Cream Tint',{creamy:1,water:1}],['pudding','Pudding','Pudding',{creamy:1,jelly:1}],['oil','Dầu bóng','Lip Oil',{gloss:1,water:1}],['milkgloss','Bóng sữa','Milky Gloss',{gloss:1,milky:1}]];
const vec=parts=>{const a=analyse({form:'liquid',parts}),p=a.props;return[p.gloss,p.visc,p.blur*.8,p.milk*.8,p.stain*.8,a.look.elastic*55,p.firm*.6];};
let T=null;
export const TEXTURES=D.map(([id,vi,en,parts])=>({id,vi,en,parts}));
export const TEXTURE=Object.fromEntries(TEXTURES.map(t=>[t.id,t]));
const memo=new Map();
/** {id, vi, en, near} of the base mixture, colour ignored. A mix half-way between two textures is a hybrid 'a+b'. */
export function texture(f){const parts={};let t=0;for(const k in f.parts)if(['base','helper'].includes(ING[k]?.kind)&&f.parts[k]>1e-6){parts[k]=f.parts[k];t+=f.parts[k];}if(!t)return null;
  const key=Object.keys(parts).sort().map(k=>k+(parts[k]/t).toFixed(3)).join();if(memo.has(key))return memo.get(key);
  T=T||D.map(d=>vec(d[3]));const v=vec(parts),q=T.map((w,i)=>[Math.hypot(...w.map((x,j)=>x-v[j])),i]).sort((a,b)=>a[0]-b[0]),[a,b]=q,A=TEXTURES[a[1]],B=TEXTURES[b[1]];
  const mid=a[0]>9&&a[0]>b[0]*.82,pair=mid?[A,B].sort((x,y)=>x.id<y.id?-1:1):null;
  const r=mid?{id:pair.map(x=>x.id).join('+'),vi:A.vi+' lai '+B.vi.toLowerCase(),en:A.en+'–'+B.en,hybrid:true,near:A}:{...A,near:A};if(memo.size>400)memo.clear();memo.set(key,r);return r;}
export{CORE};
