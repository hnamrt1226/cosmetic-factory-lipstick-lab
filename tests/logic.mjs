// Formula, colour and order rules.
import{analyse,split,clone,pour,newFormula,total,validate}from'../js/core/formula.js';
import{deltaE}from'../js/core/color.js';import{makeOrder,LIPFAMS}from'../js/core/orders.js';import{evaluate}from'../js/core/scoring.js';
import{readFileSync,existsSync,readdirSync}from'node:fs';
let bad=0;const T=(n,ok,i='')=>{if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+'  '+i);};
const f={form:'liquid',parts:{creamy:6,gloss:3,red:.4,brown:.1}};
const A=analyse(f),[a,b]=split(f);
T('splitting keeps the colour',deltaE(A.bulkLab,analyse(a).bulkLab)<.01&&Math.abs(total(a)+total(b)-total(f))<1e-9);
T('same formula, same result',JSON.stringify(analyse(clone(f)))===JSON.stringify(A));
T('pouring a mix into itself keeps the colour',deltaE(A.bulkLab,analyse(pour(clone(a),b,1)).bulkLab)<.01);
const g=clone(f);g.parts.white=.5;T('white lightens',analyse(g).bulkLab[0]>A.bulkLab[0]+3);
const N=300,bads=[],type={};let lips=0,low=0;
for(let i=1;i<=N;i++){const o=makeOrder(i*7919);type[o.type]=1;if(LIPFAMS.includes(o.fam))lips++;const e=evaluate(o,o.recipe,null);const c=e.S.color??1,t=e.S.texture??1;if(c<.97||t<.97){low++;bads.push(i+':'+c+'/'+t);}if(!validate(o.recipe).ok)bads.push('invalid '+i);}
T('every order can be solved',!bads.length,bads.slice(0,4).join(' '));T('lip shades over 75%',lips/N>=.75,(lips/N*100).toFixed(0)+'%');T('all 12 order types appear',Object.keys(type).length===12,Object.keys(type).length+'');
const root=new URL('..',import.meta.url),sw=readFileSync(new URL('sw.js',root),'utf8'),miss=[];const walk=d=>{for(const e of readdirSync(new URL(d,root),{withFileTypes:true})){if(e.isDirectory())walk(d+e.name+'/');else if(!sw.includes(`'${d+e.name}'`))miss.push(d+e.name);}};walk('js/');walk('css/');walk('assets/');
T('offline list has every file',!miss.length,miss.join());T('offline list has no missing file',[...sw.matchAll(/^'(.+)',$/gm)].every(m=>existsSync(new URL(m[1],root))));
if(bad)process.exitCode=1;
