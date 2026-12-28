// Five effects: saved ids stay valid, each kind has its own look, grains ride with the material, undo and old plates work.
import{ING,GLITTERS}from'../js/data/ingredients.js';import{analyse}from'../js/core/formula.js';import{Palette}from'../js/sim/palette.js';import{kindOf,glow,layer,bands}from'../js/render/glitter.js';import{existsSync,readFileSync,readdirSync}from'node:fs';
const recipe=parts=>({form:'liquid',parts});let bad=0;const T=(n,ok,x='')=>{if(!ok)bad++;console.log(ok?'PASS':'FAIL',n,x);};
const all=Object.keys(ING).filter(i=>ING[i].kind==='glitter'),K=['fine','large','pearl','metal','multi'];
for(const id of['g_silver','g_gold','g_pink','g_fine','g_large','g_pearl','g_metal','g_multi','g_fine_gold','g_metal_copper'])if(!ING[id])T('id kept: '+id,false);T('ids kept',true,all.length);
T('every effect in the tray has its picture, also offline',K.every(k=>existsSync(new URL(`../assets/nhu/icons/menu_${k}.png`,import.meta.url)))&&all.filter(i=>i.split('_')[2]||K.includes(i.slice(2))).every(i=>existsSync(new URL(`../assets/nhu/icons/${i}.png`,import.meta.url)))&&readdirSync(new URL('../assets/nhu/icons/',import.meta.url)).every(f=>readFileSync(new URL('../sw.js',import.meta.url),'utf8').includes('nhu/icons/'+f)));
T('every id has a finite look',all.every(id=>{const f=analyse(recipe({creamy:4,c_red:1,[id]:.2})).fx;return f.any>0&&f.fx[kindOf(id)]>.05&&[...f.fx,...f.gc].every(isFinite);}));
// same colour, same weight: brightness statistics over a rounded patch have to differ between any two kinds
const W=200,H=100,s=2.5,stat={};K.forEach((k,j)=>{const a=analyse(recipe({creamy:5,c_red:.5,[k==='multi'?'g_multi':`g_${k}_gold`]:.27})).fx,v=[];let step=0,far=0,n=0;const g=(x,y)=>glow(.6,.03,.04,a.fx,q=>a.tones[q],q=>layer(q,W,H,s),y*W+x,x/s,y/s,(x/W-.5)*1.4,(y/H-.5)*1.6,-.2,-.3,0,.4).slice();
  for(let y=1;y<H-1;y++)for(let x=1;x<W-9;x++){const p=g(x,y),q=g(x+1,y),r=g(x+8,y);v.push(p[1]);step+=Math.abs(p[1]-q[1]);far+=Math.abs(p[1]-r[1]);n++;}const m=v.reduce((a,b)=>a+b)/n;stat[k]={m,grain:step/far,lit:v.filter(q=>q>m*2.2).length/n,lo:v.filter(q=>q<.03).length/n};});
const txt=K.map(k=>k+' '+Object.values(stat[k]).map(v=>v.toFixed(3)).join('/')).join('  ');
T('dust is grainier than crystal, crystal than pearl and mirror',stat.fine.grain>stat.large.grain&&stat.large.grain>stat.pearl.grain*1.5&&stat.large.grain>stat.metal.grain*1.5,txt);
T('crystal covers only a small part',stat.large.lit>.01&&stat.large.lit<.25&&stat.fine.lit<.3);T('mirror has dark and bright bands',stat.metal.m>0&&bands(-.28)>bands(.1)*2.5);
const mk=(id,sh)=>{const p=new Palette();p.place(140,140,{creamy:1,c_red:.2},1.8,'tube');p.place(140,140,{[id]:1},.05,sh);return p;},P=mk('g_large_gold','sprinkle');P.shade();
const near=P.flakes.filter(f=>Math.hypot(f.x-140,f.y-140)<30).length;T('just added: gathered where it was dropped',near===P.flakes.length&&near>20,near);
const row=P.ids.indexOf('g_large_gold'),sum=()=>P.m[row].reduce((a,b)=>a+b,0),m0=sum();P.begin();for(let k=0;k<6;k++){const a=k*1.05;P.startStroke(140+Math.cos(a)*70,140+Math.sin(a)*70);for(let i=0;i<30;i++){const t=1-i/15,u=1-(i+1)/15;P.drag(140+Math.cos(a)*70*t,140+Math.sin(a)*70*t,140+Math.cos(a)*70*u,140+Math.sin(a)*70*u,a+Math.PI/2,60,.6);}}P.finish();P.shade();
const blade=P.blade.g_large_gold||0,on=P.flakes.filter(f=>P.h[(f.y|0)*P.W+(f.x|0)]>.05).length/P.flakes.length;T('stirring: weight kept, grains stay in the material',Math.abs(sum()+blade*(blade>1?1:6000)-m0)/m0<.02,`${m0.toFixed(1)} ${sum().toFixed(1)} blade ${blade.toFixed(4)}`);T('grains do not end up on bare steel',on>.85,on.toFixed(2));
P.undo();T('undo brings the pile back',P.flakes.every(f=>Math.hypot(f.x-140,f.y-140)<30)&&Math.abs(sum()-m0)<1e-3);
const o=P.serialize();o.flakes=o.flakes.map(({k,...f})=>({...f,s:1.2}));const L=Palette.load(o);L.shade();T('a plate saved by an older version still opens',L.flakes.length===P.flakes.length&&L.flakes.every(f=>f.k===1&&f.s<=1)&&L.fxA.some(v=>v>50));
for(const k of['pearl','metal'])T(k+' has no grains',mk('g_'+k,'dust').flakes.length===0);
console.log(bad?bad+' failed':'glitter: all passed');process.exitCode=bad?1:0;
