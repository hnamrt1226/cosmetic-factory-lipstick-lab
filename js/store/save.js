// Local-only persistence. IndexedDB holds everything; localStorage mirrors the small part so a refresh never loses progress.
import{TRAY}from'../data/ingredients.js';
const KEY='lipstick-lab-v1';let dbp=null;
const open=()=>dbp||(dbp=new Promise((ok,no)=>{let q;try{q=indexedDB.open('lipstick-lab',1);}catch(e){return no(e);}q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);q.onblocked=()=>no(new Error('blocked'));}));
const tx=async(m,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('kv',m),r=f(t.objectStore('kv'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error);});};
export const kv={get:k=>tx('readonly',s=>s.get(k)).catch(()=>undefined),set:(k,v)=>tx('readwrite',s=>s.put(v,k)).catch(()=>false),del:k=>tx('readwrite',s=>s.delete(k)).catch(()=>false)};
export const fresh=()=>({v:1,t:0,lang:'vi',sound:true,haptic:true,hints:true,tech:false,sandbox:false,served:0,stars:0,xp:0,hist:[],products:[],colls:[],order:null,mode:'career',where:'home',samples:[],recipeShut:false,current:null,prevMode:'client',best:0,draft:null,wear:null,resume:null,target:null,client:null,benchLight:null,mkFree:false,mkTrial:false,mkServe:false,expert:false,book:{}});
const isObj=o=>o&&typeof o==='object'&&!Array.isArray(o);
const okF=f=>isObj(f)&&isObj(f.parts)&&Object.values(f.parts).every(v=>Number.isFinite(v)&&v>=0);
/** Anything read from disk or an imported file goes through here. */
export function clean(o,ING){const b=fresh();if(!isObj(o))return b;for(const k in b)if(o[k]!==undefined&&(b[k]===null||typeof o[k]===typeof b[k]))b[k]=o[k];
  const F=f=>{if(!okF(f))return null;const parts={};for(const k in f.parts)if(ING[k])parts[k]=f.parts[k];return{form:['solid','liquid','pot'].includes(f.form)?f.form:'liquid',parts,...(isObj(f.override)?{override:f.override}:{})};};
  const img=v=>typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)?v:null;
  b.products=(Array.isArray(b.products)?b.products:[]).map(p=>{const f=F(p?.f);return f&&{...p,f,id:String(p.id),name:String(p.name||'Lipstick').slice(0,60),img:img(p.img),streaks:Array.isArray(p.streaks)?p.streaks.map(F).filter(Boolean):null};}).filter(Boolean);
  if(b.products.some(p=>p.streaks&&p.streaks.length!==2))b.products.forEach(p=>{if(p.streaks?.length!==2)p.streaks=null;});
  b.hist=(Array.isArray(b.hist)?b.hist:[]).filter(x=>isObj(x)&&Array.isArray(x.lab)).slice(-60);b.colls=(Array.isArray(b.colls)?b.colls:[]).filter(x=>typeof x==='string').slice(0,40);b.samples=(Array.isArray(b.samples)?b.samples:[]).filter(x=>isObj(x)&&isObj(x.f)).map(x=>({f:F(x.f),streaks:Array.isArray(x.streaks)&&x.streaks.length===2&&x.streaks.every(okF)?x.streaks.map(F):null,pin:!!x.pin,g:+x.g||0,k:['A','B','C'].includes(x.k)?x.k:null})).filter((x,i,a)=>x.f&&x.k&&a.findIndex(y=>y.k===x.k)===i).slice(0,3);
  const bk={};if(isObj(b.book))for(const k in b.book){const e=b.book[k],f=isObj(e)&&F({parts:e.parts});if(/^[a-z+]{3,40}$/.test(k)&&f&&/^#[0-9a-f]{6}$/i.test(e.hex))bk[k]={parts:f.parts,hex:e.hex,date:+e.date||0};}b.book=bk;
  if(!isObj(b.order)||!isObj(b.order.client))b.order=null;
  // an order or colour goal from before the nine-colour tray may be out of reach now: let the player pick a new one
  const tray=f=>okF(f)&&Object.keys(f.parts).every(k=>TRAY.has(k));if(b.order&&!(tray(b.order.recipe)&&(b.order.given||[]).every(g=>tray(g?.f)))){b.order=null;b.where='home';b.resume=null;}if(b.target&&b.target.v!==2){b.target=null;b.where='home';b.resume=null;}if(!isObj(b.current)||!F(b.current.f))b.current=null;for(const k of['draft','wear']){const f=isObj(b[k])&&F(b[k].f);if(!f)b[k]=null;else b[k].f=f;}
  if(!isObj(b.client)||!b.client.id)b.client=null;if(!/^#[0-9a-f]{6}$/i.test(b.target?.hex||''))b.target=null;return b;}
export async function load(ING){let a=null;try{a=JSON.parse(localStorage.getItem(KEY));}catch{}const d=await Promise.race([kv.get('save'),new Promise(r=>setTimeout(()=>r(undefined),2500))]);const s=!d?a:!a?d:(a.t||0)>(d.t||0)?{...a,products:(a.products||[]).map(p=>({...p,img:p.img||d.products?.find(q=>q.id===p.id)?.img}))}:d;return clean(s,ING);}
let timer;export function persist(s,now=false){s.t=Date.now();if(s.samples)s={...s,samples:s.samples.map(({cv,...x})=>x)};clearTimeout(timer);const go=()=>{const j=JSON.parse(JSON.stringify(s));kv.set('save',j);};
  try{localStorage.setItem(KEY,JSON.stringify({...s,products:s.products.map(({img,...p})=>p)}));}catch{}if(now)go();else timer=setTimeout(go,250);}
export const exportSave=s=>new Blob([JSON.stringify({app:'lipstick-lab',...s})],{type:'application/json'});
export async function importSave(file,ING){if(file.size>6e7)throw new Error('size');const o=JSON.parse(await file.text());if(o?.app!=='lipstick-lab')throw new Error('format');return clean(o,ING);}
