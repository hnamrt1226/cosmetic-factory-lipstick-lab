// Finds a recipe for a wanted colour, using only what the tray offers. Used by the colour check, never shown to the player as the answer.
import{PURE,gramOf}from'../data/ingredients.js';import{analyse}from'./formula.js';import{deltaE,hexToLab,clamp}from'./color.js';
/** The ten shades every colour check runs through. */
export const SHADES=['#FD894F','#FF0000','#E50083','#B75C70','#D88C95','#821D3C','#A87565','#F3A8BA','#6B344E','#E66E58'];
export const recipe=g=>{const parts={};for(const k in g)if(g[k]>0)parts[k]=g[k]*gramOf(k);return{form:'liquid',parts};};
/** base: grams of each base. Returns {f, grams, de}. */
export function solve(hex,base={creamy:4}){const lab=hexToLab(hex),ids=PURE.map(p=>p.id),err=g=>deltaE(analyse(recipe({...base,...g})).bulkLab,lab)+.01*ids.filter(k=>g[k]>0).length;let best=null;
  for(const start of[{c_red:1,c_white:1},{c_red:1,c_yellow:1},{c_magenta:1,c_white:1},{c_red:1,c_brown:1}]){let g={...start},e=err(g);for(let step=1;step>.02;step/=2)for(let go=true,n=0;go&&n<40;n++){go=false;for(const k of ids)for(const d of[step,-step]){const q={...g,[k]:clamp((g[k]||0)+d,0,8)};if(!ids.some(i=>q[i]>0))continue;const z=err(q);if(z<e-1e-4){g=q;e=z;go=true;}}}if(!best||e<best.e)best={g,e};}
  const f=recipe({...base,...best.g});return{f,grams:{...base,...best.g},de:deltaE(analyse(f).bulkLab,lab)};}
/** Lightness, chroma and hue, and how far one colour is from another in each of them. */
export const lch=l=>[l[0],Math.hypot(l[1],l[2]),(Math.atan2(l[2],l[1])*180/Math.PI+360)%360];
export const drift=(a,b)=>{const p=lch(a),q=lch(b);let h=p[2]-q[2];if(h>180)h-=360;if(h<-180)h+=360;return{L:p[0]-q[0],C:p[1]-q[1],h:p[1]<6||q[1]<6?0:h,de:deltaE(a,b)};};
