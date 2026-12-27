import{CLIENTS}from'./data/clients.js';import{ensure}from'./render/photo.js';
import{G,boot,go,save,savePlate,wear}from'./ui/game.js';import'./ui/screens-main.js';import'./ui/bench.js';import'./ui/screens-paint.js';import'./ui/screens-extra.js';
try{await boot();}catch(e){document.querySelector('#boot p').textContent='Chưa tải được ảnh khách. Kiểm tra mạng rồi mở lại trang nhé.';throw e;}const w=G.s.where,s=G.s;
// If the last attempt to reopen a screen never finished, do not try it again: start at the menu, keep every save.
const K='lipstick-lab-opening',ls=f=>{try{return f();}catch{}},stuck=ls(()=>localStorage.getItem(K));ls(()=>localStorage.setItem(K,'1'));const opened=()=>ls(()=>localStorage.removeItem(K));
// come back to exactly where the player left off
if(stuck){go('home');}else if(w==='bench'&&G.pal)go('bench');else if(w==='finish'&&s.draft&&wear(s.draft));else if(w==='makeup'&&s.wear)go('makeup',{resume:true});else go('home');
document.getElementById('boot')?.remove();requestAnimationFrame(()=>requestAnimationFrame(opened));addEventListener('pagehide',opened);
const flush=()=>{save(true);savePlate(true);};addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
// fetch the remaining portraits quietly, one at a time
if(!navigator.connection?.saveData)setTimeout(async()=>{for(const c of CLIENTS)await ensure(c.id).catch(()=>{});},1500);
let rw=innerWidth,rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(Math.abs(innerWidth-rw)>80&&['home','order'].includes(G.name)){rw=innerWidth;go(G.name);}rw=innerWidth;},250);});
if(/[?&]finish/.test(location.search))import('./ui/finish.js').then(()=>go('finish'));
if(location.search.includes('calib'))import('./ui/calib.js').then(()=>go('calib'));
if(location.search.includes('debug'))window.G=G,window.go=go;
if('serviceWorker'in navigator&&location.hostname!=='localhost'&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
