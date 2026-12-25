import{G,boot,go,save,savePlate}from'./ui/game.js';import'./ui/screens-main.js';import'./ui/bench.js';import'./ui/screens-paint.js';import'./ui/screens-extra.js';
await boot();const w=G.s.where,s=G.s;
// come back to exactly where the player left off
if(w==='bench'&&G.pal)go('bench');else if(w==='finish'&&s.draft)go('finish');else if(w==='makeup'&&s.wear)go('makeup',{resume:true});else go('home');
document.getElementById('boot')?.remove();
const flush=()=>{save(true);savePlate(true);};addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
let rw=innerWidth,rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(Math.abs(innerWidth-rw)>80&&['home','order'].includes(G.name)){rw=innerWidth;go(G.name);}rw=innerWidth;},250);});
if(location.search.includes('debug'))window.G=G,window.go=go;
if('serviceWorker'in navigator&&location.hostname!=='localhost'&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
