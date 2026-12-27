// How long painting and swatching take. `node tests/speed.mjs` prints milliseconds; it never fails.
import{photoField,ZONE}from'../js/render/photo.js';import{Surface,paintOf}from'../js/render/surface.js';import{MX,MY}from'../js/core/lips.js';import{Paper,quickStroke,swipePaint}from'../js/render/swatch.js';import{readFileSync}from'node:fs';
const c=JSON.parse(readFileSync(new URL('../assets/lipstudio/customers.json',import.meta.url)))[0],s=+process.argv[2]||2.5,W=Math.round(ZONE.w*s),H=Math.round(ZONE.h*s),px=new Uint8ClampedArray(W*H*4).map((_,i)=>i%4===3?255:[170,105,95][i%4]+(i>>6)%9),f={form:'liquid',parts:{gloss:3,milky:1,c_red:.25,c_yellow:.25}},p=paintOf(f),o={size:1,press:.6,amount:1};
const time=(n,k,fn)=>{fn();const t=performance.now();for(let i=0;i<k;i++)fn();console.log(n.padEnd(34),((performance.now()-t)/k).toFixed(1)+' ms');};
time('open a mouth',2,()=>new Surface(photoField(c,px,s)));const S=new Surface(photoField(c,px,s));S.fill('full',p,1);S.render();
const go=(tool,q)=>{S.startStroke(tool);for(let i=0;i<6;i++){S.stroke(MX-50+i*17,MY+12,MX-33+i*17,MY+12,tool,o,q);S.render();}};
time('6 frames of brush',6,()=>go('brush',p));time('6 frames of bullet',6,()=>go('bullet',p));time('6 frames of blending',4,()=>go('blend',p));time('6 frames of remover',6,()=>go('pad',p));
time('redraw the whole mouth',6,()=>{S.dirty=[0,0,S.W-1,S.H-1];S.render();});
const q=swipePaint(f);time('one quick swipe on paper',6,()=>{const P=new Paper(170,70,2);quickStroke(P,q);P.render();});
