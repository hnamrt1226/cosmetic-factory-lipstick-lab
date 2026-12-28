// Shared game state, navigation and small rendering helpers.
import*as store from'../store/save.js';import{EDGE}from'../render/surface.js';import{ING,BASES,gramOf,gramsIn}from'../data/ingredients.js';import{Palette}from'../sim/palette.js';import{lang,L,h,toast}from'./dom.js';import{audio}from'../audio/sfx.js';
import{makeOrder,freshSeed,replay}from'../core/orders.js';import{analyse,total,mixName,baseShare,validate,formsFor}from'../core/formula.js';import{FORM}from'../data/products.js';import{STARTERS}from'../data/starters.js';import{smear}from'../render/limb.js';import{texture}from'../core/textures.js';import{RULES,shown}from'../core/scoring.js';import{hexToRgb,rgbToHsl,hexToLab,deltaE}from'../core/color.js';import{CLIENTS,CLIENT}from'../data/clients.js';import{ensure,ready,loadPack}from'../render/photo.js';
export const G={s:store.fresh(),pal:null,face:null};
export const save=now=>store.persist(G.s,now);
export function applySettings(){lang.v=G.s.lang;audio.on=G.s.sound;audio.haptic=G.s.haptic;RULES.expert=G.s.expert;document.documentElement.lang=G.s.lang;Object.assign(EDGE,G.s.edge);}
const screens={};export const screen=(n,f)=>screens[n]=f;let cur=null;
let nav=0;
/** Opens a screen; if the portraits it needs are still downloading, waits for them first. */
export function go(name,o={}){const t=++nav,need=[lastClient().id,G.s.client?.id,G.s.order?.model].filter(id=>id&&!ready(id));if(name!=='home'&&need.length){document.body.classList.add('busy');Promise.all(need.map(ensure)).then(()=>t===nav&&go(name,o),()=>t===nav&&toast(L('Chưa tải được ảnh khách, kiểm tra mạng rồi thử lại nhé','Could not load the portrait. Check your connection and try again'))).finally(()=>document.body.classList.remove('busy'));return;}
  const root=document.getElementById('app');cur?.destroy?.();root.replaceChildren();const el=h('main.scr.'+name);root.append(el);G.s.where=['bench','makeup'].includes(name)?name:'home';save();try{cur=screens[name](el,o)||{};}catch(e){console.error(e);cur=null;return failed(el);}G.view=cur;G.name=name;scrollTo(0,0);requestAnimationFrame(()=>el.classList.add('in'));}
/** A screen that cannot be shown must never trap the player: offer the menu, and start there next time. Nothing is erased. */
export function failed(el){el=el||document.querySelector('.scr');G.s.where='home';G.name='failed';save(true);el.replaceChildren(h('div.fail',h('h2',L('Màn này chưa mở được','This screen could not open')),h('p',L('Đĩa trộn và bộ sưu tập của bạn vẫn còn nguyên. Hãy về trang chính rồi thử lại.','Your plate and collection are safe. Go back to the menu and try again.')),h('button.btn.pri',{type:'button',onclick:()=>go('home')},L('Về trang chính','Back to menu'))));requestAnimationFrame(()=>el.classList.add('in'));}
export const refresh=()=>go(G.name);
// ---- working plate ----
export const newPlate=()=>innerHeight>innerWidth*1.050?new Palette(288,384):new Palette();
export const plate=()=>G.pal||(G.pal=newPlate());
export function resetPlate(){G.pal=newPlate();G.s.samples=[];G.paper=null;G.actK=null;G.s.current=null;G.face=G.savedFace=null;G.s.draft=null;savePlate();clearTimeout(ft);store.kv.del('face');}
let pt;export function savePlate(now){clearTimeout(pt);const f=()=>{if(G.pal)store.kv.set('plate',G.pal.serialize());};if(now)f();else pt=setTimeout(f,900);}
let ft;export function saveFace(S,client){clearTimeout(ft);ft=setTimeout(()=>{const d=S.serialize();store.kv.set('face',d&&{v:10,client:client.id,d});},700);}
export async function boot(){G.s=fixClients(await store.load(ING));applySettings();await loadPack();await Promise.all([ensure(lastClient().id),ensure(CLIENTS[Math.floor(Math.random()*CLIENTS.length)].id)]);try{const p=await store.kv.get('plate');if(p?.m)G.pal=Palette.load(p);}catch{}try{G.savedFace=await store.kv.get('face');if(G.savedFace?.v!==10)G.savedFace=null;}catch{}}
// ---- orders ----
export function nextOrder(opts={}){const o=makeOrder(freshSeed(),G.s.hist,opts);G.s.hist.push(o.hist);G.s.hist=G.s.hist.slice(-60);return o;}
export const isOrder=()=>!!G.s.order&&['career','mystery','mix'].includes(G.s.mode);
export const lastClient=()=>G.s.order?.client||G.s.client||(G.s.client=CLIENTS[0]);
export function setClient(c){G.s.client=c;G.face=G.savedFace=null;clearTimeout(ft);}
/** Saves from before the portraits: the old drawn visitors become one of the new clients. */
export function fixClients(s){const f=c=>c&&(CLIENT[c.id]||CLIENTS[[...String(c.id)].reduce((a,k)=>(a*31+k.charCodeAt(0))>>>0,7)%CLIENTS.length]);if(s.order)s.order.client=f(s.order.client);s.client=f(s.client)||null;
  // an order taken when a tap weighed something else: its recipe still holds, its list of taps does not
  const o=s.order;if(o?.steps){const p=replay(o.steps),q=o.recipe.parts;if([...new Set([...Object.keys(p),...Object.keys(q)])].some(k=>Math.abs((p[k]||0)-(q[k]||0))>1e-6))delete o.steps;}
  // a tray colour was retuned since: the sample follows its recipe, so it can still be matched exactly
  if(o?.color?.lab&&o.recipe&&o.color.show!=='thing'){const a=analyse(o.recipe);if(deltaE(a.bulkLab,o.color.lab)>.3){const was=o.color.hex;o.color.hex=a.bulkHex;o.color.lab=a.bulkLab;for(const k in o.say)o.say[k]=o.say[k].replaceAll(was,a.bulkHex);}}return s;}
// ---- wording ----
export const pct=v=>(Math.round(v*1000)/10).toString().replace('.',lang.v==='vi'?',':'.')+'%';
/** Marks as text: never rounded up. */
export const mark=v=>String(shown(v)).replace('.',L(',','.'))+'%';
export const texName=f=>{const t=texture(f);return t?L(t.vi,t.en):L('Chưa có chất son','No base yet');};
/** Weight as the player counts it, in grams. */
export const grams=(id,m)=>showG(m/gramOf(id));
/** Grams for reading. Halving gives clean eighths, so a hair of plate residue is not shown as 1.49. */
export const showG=g=>{const e=Math.round(g*8)/8,v=Math.abs(e-g)<.035?e:g;return String(Math.round(v*100)/100).replace('.',L(',','.'))+' g';};
export const weigh=f=>gramsIn(f.parts);
export function formulaRows(f,g){const t=total(f)||1;return Object.entries(f.parts).filter(e=>e[1]>1e-4).sort((a,b)=>b[1]-a[1]).map(([id,m])=>h('li',h('i.dot',{style:{background:ING[id].hex}}),h('span',L(ING[id])),h('b',g?grams(id,m):pct(m/t))));}
export const formulaText=f=>{const t=total(f)||1;return Object.entries(f.parts).filter(e=>e[1]>1e-4).sort((a,b)=>b[1]-a[1]).map(([id,m])=>`${L(ING[id])} ${pct(m/t)}`).join('\n');};
export const colorInfo=hex=>{const r=hexToRgb(hex).map(Math.round),q=rgbToHsl(r),l=hexToLab(hex);return[['HEX',hex.toUpperCase()],['RGB',r.join(', ')],['HSL',`${Math.round(q[0])}, ${Math.round(q[1])}, ${Math.round(q[2])}`],['Lab',l.map(v=>v.toFixed(1)).join(', ')]];};
export const smearEl=(f,w=96,hh=48,o={})=>{const c=smear(f,w,hh,o);c.className='smear';c.style.width=w+'px';c.style.height=hh+'px';return c;};
export const allLipsticks=()=>[...(G.s.order?.given||[]).map(g=>({...g,form:g.f.form,skin:'silver'})),...G.s.products,...STARTERS];
export function makeProduct(f,o={}){const form=o.form||f.form||formsFor(f)[0]||'pot';return{id:'P'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),name:o.name||autoName(f),f:{...f,form},form,pack:o.pack||FORM[form].pack[0],skin:o.skin||'silver',streaks:o.streaks||null,date:Date.now(),rating:null,fav:false,coll:'',img:null};}
const autoName=f=>{const t=texture(f),p=analyse(f).props;return t?L((p.shimmer>30?'Nhũ ':p.metal>35?'Ánh kim ':'')+t.vi,(p.shimmer>30?'Sparkling ':p.metal>35?'Metallic ':'')+t.en):mixName(f);};
/** Writes a texture into the notebook the first time it is made. Returns it only when it is new. */
export function discover(f){const t=texture(f),b=G.s.book;if(!t||b[t.id])return null;const parts={};for(const[k,v]of baseShare(f))if(v>.02)parts[k]=Math.round(v*100)/100;b[t.id]={parts,hex:analyse(f).bulkHex,date:Date.now()};save();return t;}
/** Straight from the plate to the lips. The lipstick gets a form its mixture can hold: the one the client asked for when it fits, else the first that does. */
export function wear(d){const s=G.s,o=isOrder()?s.order:null,ok=f=>validate({...d.f,form:f}),want=o?.form||d.form,f=[want,'liquid','solid','pot'].find(x=>ok(x).ok);if(!f){toast(L(ok(want).issues[0]));return false;}
  if(o?.form&&f!==o.form)toast(L(ok(o.form).issues[0]));d.form=f;d.f={...d.f,form:f};if(!FORM[f].pack.includes(d.pack))d.pack=FORM[f].pack[0];d.done=true;s.draft=d;save();if(o)go('makeup',{serve:true});else{saveProduct(d);go('makeup',{trial:d,free:true});}return true;}
export function saveProduct(p){const i=G.s.products.findIndex(q=>q.id===p.id);if(i>=0)G.s.products[i]=p;else G.s.products.unshift(p);save();}
export{analyse,validate,formsFor,total,mixName,toast,ING,BASES};
