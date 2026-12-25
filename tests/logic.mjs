// Formula, colour and order rules.
import{analyse,split,clone,pour,newFormula,total,validate}from'../js/core/formula.js';
import{deltaE}from'../js/core/color.js';import{makeOrder,LIPFAMS,CLASS,wholeGrams}from'../js/core/orders.js';import{CORE,PIGMENTS,EFFECTS,gramOf}from'../js/data/ingredients.js';import{texture,TEXTURES}from'../js/core/textures.js';import{evaluate}from'../js/core/scoring.js';
import{readFileSync,existsSync,readdirSync}from'node:fs';
let bad=0;const T=(n,ok,i='')=>{if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+'  '+i);};
const f={form:'liquid',parts:{creamy:6,gloss:3,red:.4,brown:.1}};
const A=analyse(f),[a,b]=split(f);
T('splitting keeps the colour',deltaE(A.bulkLab,analyse(a).bulkLab)<.01&&Math.abs(total(a)+total(b)-total(f))<1e-9);
T('same formula, same result',JSON.stringify(analyse(clone(f)))===JSON.stringify(A));
T('pouring a mix into itself keeps the colour',deltaE(A.bulkLab,analyse(pour(clone(a),b,1)).bulkLab)<.01);
const g=clone(f);g.parts.white=.5;T('white lightens',analyse(g).bulkLab[0]>A.bulkLab[0]+3);
const can=new Set([...CORE,...PIGMENTS.map(p=>p.id),...EFFECTS.map(p=>p.id)]),cls={},N=600,bads=[],type={};let lips=0,low=0;
for(let i=1;i<=N;i++){const o=makeOrder(i*7919);type[o.type]=1;cls[o.cls]=(cls[o.cls]||0)+1;if([o.recipe,...(o.given||[]).map(g=>g.f)].some(f=>Object.keys(f.parts).some(k=>!can.has(k))))bads.push('hidden ingredient '+i);const asks=(o.color?1:0)+(o.tex?1:0)+(o.effect?1:0)+(o.form?1:0)+(o.conds.length?1:0)+(o.style!=='full'?1:0);if(o.cls!=='hard'&&asks>3||['color','texture'].includes(o.cls)&&asks!==1||o.cls==='both'&&asks!==2)bads.push('asks '+asks+' '+o.cls);if(LIPFAMS.includes(o.fam))lips++;const e=evaluate(o,o.recipe,null);const c=e.S.color??1,t=e.S.texture??1;if(c<.97||t<.97){low++;bads.push(i+':'+c+'/'+t);}if(!validate(o.recipe).ok)bads.push('invalid '+i);}
T('every order can be solved',!bads.length,bads.slice(0,4).join(' '));T('lip shades over 75%',lips/N>=.75,(lips/N*100).toFixed(0)+'%');{const H=[],tp=[];let bad=0,top=0;for(let i=0;i<300;i++){const o=makeOrder(9e5+i*31,H);H.push(o.hist);if(o.given)continue;const g=Object.entries(o.recipe.parts).map(([k,v])=>v/gramOf(k));if(g.some(v=>Math.abs(v-Math.round(v))>1e-6||v<.5))bad++;tp.push(g.reduce((a,b)=>a+b,0));}tp.sort((a,b)=>a-b);T('every request can be made from whole 1 g taps',!bad&&tp.at(-1)<=30,`taps: half need ${tp[tp.length>>1]|0} or fewer, 95% ${tp[tp.length*.95|0]|0}, most ${tp.at(-1)|0}`);}
T('all 13 order types appear',Object.keys(type).length===13,Object.keys(type).join());T('order mix is 30/15/35/15/5',Object.entries(CLASS).every(([k,v])=>Math.abs((cls[k]||0)/N*100-v)<5),JSON.stringify(cls));
T('every texture is recognised from its own mix',TEXTURES.every(t=>texture(t).id===t.id));T('named examples',[['velvet',{matte:5,creamy:5}],['satin',{creamy:5,gloss:5}],['geltint',{water:5,jelly:5}],['milktint',{water:5,milky:5}],['glass',{gloss:5,jelly:5}],['milkjelly',{jelly:5,milky:5}],['mousse',{matte:4,creamy:3,milky:3}],['matte',{matte:9,creamy:1}],['creamy',{matte:1,creamy:9}]].every(([n,p])=>texture({parts:p}).id===n));
{let last=null,ok=true;for(let i=0;i<=20;i++){const p=analyse({form:'liquid',parts:{matte:20-i+1e-3,creamy:i+1e-3,red:.6}}).props,v=[p.gloss,p.visc,p.blur];if(last&&v.some((x,k)=>Math.abs(x-last[k])>9))ok=false;last=v;}T('ratios change texture smoothly',ok);}
const root=new URL('..',import.meta.url),sw=readFileSync(new URL('sw.js',root),'utf8'),miss=[];const walk=d=>{for(const e of readdirSync(new URL(d,root),{withFileTypes:true})){if(e.isDirectory())walk(d+e.name+'/');else if(!sw.includes(`'${d+e.name}'`))miss.push(d+e.name);}};walk('js/');walk('css/');walk('assets/');
T('offline list has every file',!miss.length,miss.join());T('offline list has no missing file',[...sw.matchAll(/^'(.+)',$/gm)].every(m=>existsSync(new URL(m[1],root))));
if(bad)process.exitCode=1;
