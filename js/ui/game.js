// Shared game state, navigation and small rendering helpers.
import*as store from'../store/save.js';import{ING,BASES}from'../data/ingredients.js';import{Palette}from'../sim/palette.js';import{lang,L,h,toast}from'./dom.js';import{audio}from'../audio/sfx.js';
import{makeOrder,freshSeed}from'../core/orders.js';import{analyse,total,mixName,baseShare,validate,formsFor}from'../core/formula.js';import{FORM}from'../data/products.js';import{STARTERS}from'../data/starters.js';import{smear}from'../render/limb.js';import{hexToRgb,rgbToHsl,hexToLab}from'../core/color.js';import{CLIENTS,CLIENT}from'../data/clients.js';import{ensure,ready,loadPack}from'../render/photo.js';
export const G={s:store.fresh(),pal:null,face:null};
export const save=now=>store.persist(G.s,now);
export function applySettings(){lang.v=G.s.lang;audio.on=G.s.sound;audio.haptic=G.s.haptic;document.documentElement.lang=G.s.lang;}
const screens={};export const screen=(n,f)=>screens[n]=f;let cur=null;
let nav=0;
/** Opens a screen; if the portraits it needs are still downloading, waits for them first. */
export function go(name,o={}){const t=++nav,need=[lastClient().id,G.s.client?.id].filter(id=>id&&!ready(id));if(name!=='home'&&need.length){document.body.classList.add('busy');Promise.all(need.map(ensure)).then(()=>t===nav&&go(name,o),()=>t===nav&&toast(L('Chưa tải được ảnh khách, kiểm tra mạng rồi thử lại nhé','Could not load the portrait. Check your connection and try again'))).finally(()=>document.body.classList.remove('busy'));return;}
  const root=document.getElementById('app');cur?.destroy?.();root.replaceChildren();const el=h('main.scr.'+name);root.append(el);G.s.where=['bench','makeup','finish'].includes(name)?name:'home';save();cur=screens[name](el,o)||{};G.view=cur;G.name=name;scrollTo(0,0);requestAnimationFrame(()=>el.classList.add('in'));}
export const refresh=()=>go(G.name);
// ---- working plate ----
export const newPlate=()=>innerHeight>innerWidth*1.050?new Palette(288,384):new Palette();
export const plate=()=>G.pal||(G.pal=newPlate());
export function resetPlate(){G.pal=newPlate();G.s.samples=[];G.s.current=null;G.face=G.savedFace=null;G.s.draft=null;savePlate();clearTimeout(ft);store.kv.del('face');}
let pt;export function savePlate(now){clearTimeout(pt);const f=()=>{if(G.pal)store.kv.set('plate',G.pal.serialize());};if(now)f();else pt=setTimeout(f,900);}
let ft;export function saveFace(S,client){clearTimeout(ft);ft=setTimeout(()=>{const d=S.serialize();store.kv.set('face',d&&{client:client.id,d});},700);}
export async function boot(){G.s=fixClients(await store.load(ING));applySettings();await loadPack();await Promise.all([ensure(lastClient().id),ensure(CLIENTS[Math.floor(Math.random()*CLIENTS.length)].id)]);try{const p=await store.kv.get('plate');if(p?.m)G.pal=Palette.load(p);}catch{}try{G.savedFace=await store.kv.get('face');}catch{}}
// ---- orders ----
export function nextOrder(opts={}){const o=makeOrder(freshSeed(),G.s.hist,opts);G.s.hist.push(o.hist);G.s.hist=G.s.hist.slice(-60);return o;}
export const isOrder=()=>!!G.s.order&&['career','mystery','mix'].includes(G.s.mode);
export const lastClient=()=>G.s.order?.client||G.s.client||(G.s.client=CLIENTS[0]);
export function setClient(c){G.s.client=c;G.face=G.savedFace=null;clearTimeout(ft);}
/** Saves from before the portraits: the old drawn visitors become one of the new clients. */
export function fixClients(s){const f=c=>c&&(CLIENT[c.id]||CLIENTS[[...String(c.id)].reduce((a,k)=>(a*31+k.charCodeAt(0))>>>0,7)%CLIENTS.length]);if(s.order)s.order.client=f(s.order.client);s.client=f(s.client)||null;return s;}
// ---- wording ----
export const pct=v=>(Math.round(v*1000)/10).toString().replace('.',lang.v==='vi'?',':'.')+'%';
export const texName=f=>{const s=baseShare(f).slice(0,3);return s.length?s.map(x=>L(ING[x[0]])).join(' + '):L('Chưa có chất son','No base yet');};
export function formulaRows(f){const t=total(f)||1;return Object.entries(f.parts).filter(e=>e[1]>1e-4).sort((a,b)=>b[1]-a[1]).map(([id,m])=>h('li',h('i.dot',{style:{background:ING[id].hex}}),h('span',L(ING[id])),h('b',pct(m/t))));}
export const formulaText=f=>{const t=total(f)||1;return Object.entries(f.parts).filter(e=>e[1]>1e-4).sort((a,b)=>b[1]-a[1]).map(([id,m])=>`${L(ING[id])} ${pct(m/t)}`).join('\n');};
export const colorInfo=hex=>{const r=hexToRgb(hex).map(Math.round),q=rgbToHsl(r),l=hexToLab(hex);return[['HEX',hex.toUpperCase()],['RGB',r.join(', ')],['HSL',`${Math.round(q[0])}, ${Math.round(q[1])}, ${Math.round(q[2])}`],['Lab',l.map(v=>v.toFixed(1)).join(', ')]];};
export const smearEl=(f,w=96,hh=48,o={})=>{const c=smear(f,w,hh,o);c.className='smear';c.style.width=w+'px';c.style.height=hh+'px';return c;};
export const allLipsticks=()=>[...(G.s.order?.given||[]).map(g=>({...g,form:g.f.form,skin:'silver'})),...G.s.products,...STARTERS];
export function makeProduct(f,o={}){const form=o.form||f.form||formsFor(f)[0]||'pot';return{id:'P'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),name:o.name||mixName(f),f:{...f,form},form,pack:o.pack||FORM[form].pack[0],skin:o.skin||'silver',streaks:o.streaks||null,date:Date.now(),rating:null,fav:false,coll:'',img:null};}
export function saveProduct(p){const i=G.s.products.findIndex(q=>q.id===p.id);if(i>=0)G.s.products[i]=p;else G.s.products.unshift(p);save();}
export{analyse,validate,formsFor,total,mixName,toast,ING,BASES};
