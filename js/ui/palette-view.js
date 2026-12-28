// Interactive steel plate: camera, tools, spatula, and hand-off of sampled material.
import{SteelRenderer}from'../render/steel.js';import{Steel2D}from'../render/steel2d.js';import{Palette}from'../sim/palette.js';
import{analyse,refLin}from'../core/formula.js';
import{linToHex,clamp,lerp}from'../core/color.js';
import{ING}from'../data/ingredients.js';
import{sfx,buzz}from'../audio/sfx.js';import{loop}from'./dom.js';
export const KNIFE={s:22,l:66}; // medium follows the size of the heap
const NOGL=/[?&]nogl\b/.test(location.search);
const SHAPE={gloss:'tube',gel:'tube',creamy:'tube',velvet:'tube',satin:'tube',matte:'jar',mousse:'mousse',jelly:'jelly',water:'drop',oil:'drop',milky:'drop',balm:'jar',butter:'jar',mud:'jar',wax:'slice',blurp:'powder'};
export const shapeOf=(id,liquidPig)=>{const k=ING[id].kind;return ING[id].paste?'tube':k==='pigment'?(liquidPig?'drop':'powder'):k==='glitter'?(/_(pearl|metal)/.test(id)?'dust':'sprinkle'):SHAPE[id]||'jar';};
export class PaletteView{
  constructor(host,pal,on={}){this.host=host;this.pal=pal;this.on=on;this.ov=document.createElement('canvas');this.ov.className='fill';host.append(this.ov);this.mount(NOGL);this.ov.style.touchAction='none';this.cx=this.ov.getContext('2d');
    this.gn=0;this.tool='knife';this.size='m';this.press=.55;this.autoP=true;this.k={x:pal.W*.72,y:pal.H*.62,a:.5,up:1,on:false};this.cam={z:1,x:0,y:0};this.pt=new Map();this.fx=[];this.redraw=true;this.tint=[1,1,1];this.sel=null;
    this.ro=new ResizeObserver(()=>this.fit());this.ro.observe(host);this.fit();this.bind();this.alive=true;this.bad=0;this.stop=loop(t=>{if(!this.alive)return;try{this.frame(t);this.bad=0;}catch(e){console.warn('plate',e);if(++this.bad>3){this.alive=false;this.on.fail?.(e);return;}if(this.r.kind==='gl')this.mount(true);}});}
  /** WebGL2 when it works, Canvas 2D when it does not. Can be called again at any time to swap over. */
  mount(plain){this.r?.free();this.gl?.remove();const fresh=()=>{const c=document.createElement('canvas');c.className='fill';this.host.insertBefore(c,this.ov);if(this.w){c.width=Math.round(this.w*this.gd);c.height=Math.round(this.h*this.gd);}return this.gl=c;};this.r=null;
    if(!plain)try{this.r=new SteelRenderer(fresh(),this.pal);}catch(e){console.warn('WebGL2 is not available, using Canvas 2D',e.message);this.gl.remove();}
    if(!this.r)this.r=new Steel2D(fresh(),this.pal);this.r.onrestore=()=>{clearTimeout(this.lostT);this.redraw=true;};this.r.onlost=()=>{clearTimeout(this.lostT);this.lostT=setTimeout(()=>this.alive&&this.r.lost&&this.mount(true),900);};this.redraw=true;}
  destroy(){this.alive=false;this.stop();clearTimeout(this.lostT);this.ro.disconnect();sfx.quiet();this.pal.finish();this.r.free();this.gl.remove();this.ov.remove();}
  setPalette(p){this.pal=p;this.r.setPalette(p);this.k.x=p.W*.7;this.k.y=p.H*.6;this.cam={z:1,x:0,y:0};this.fit();}
  fit(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;const d=this.dpr=Math.min(2,devicePixelRatio||1);this.w=w;this.h=h;this.gd=Math.min(d,this.cap||2);for(const[c,q]of[[this.gl,this.gd],[this.ov,d]]){c.width=Math.round(w*q);c.height=Math.round(h*q);}this.r.key=null;const m=this.pad||10;this.base=Math.min((w-m*2)/this.pal.W,(h-m*2-(this.rest||0))/this.pal.H);this.redraw=true;}
  get s(){return this.base*this.cam.z;}
  get ox(){return this.w/2-this.pal.W*this.s/2+this.cam.x;}get oy(){return(this.h-(this.rest||0))/2-this.pal.H*this.s/2+this.cam.y;}
  toCell(x,y){return[(x-this.ox)/this.s,(y-this.oy)/this.s];}
  zoomAt(f,x,y){const z=clamp(this.cam.z*f,1,5),[cx,cy]=this.toCell(x,y);this.cam.z=z;const s=this.s;this.cam.x=x-cx*s-(this.w/2-this.pal.W*s/2);this.cam.y=y-cy*s-((this.h-(this.rest||0))/2-this.pal.H*s/2);this.clampCam();}
  clampCam(){const mx=Math.max(0,this.pal.W*this.s-this.w)/2+this.w*.15*(this.cam.z>1),my=Math.max(0,this.pal.H*this.s-this.h)/2+this.h*.15*(this.cam.z>1);this.cam.x=clamp(this.cam.x,-mx,mx);this.cam.y=clamp(this.cam.y,-my,my);if(this.cam.z<=1.001){this.cam.x=this.cam.y=0;}this.redraw=true;}
  local(e){const r=this.ov.getBoundingClientRect();return[(e.clientX-r.left)*this.w/r.width,(e.clientY-r.top)*this.h/r.height];}
  bind(){const o=this.ov;
    o.addEventListener('pointerdown',e=>{e.preventDefault();if(this.w!==this.host.clientWidth||this.h!==this.host.clientHeight)this.fit();if(!this.w)return;try{o.setPointerCapture(e.pointerId);}catch{}const p=this.local(e);this.pt.set(e.pointerId,p);if(this.pt.size===2){this.cancel();const[a,b]=[...this.pt.values()];this.pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),c:[(a[0]+b[0])/2,(a[1]+b[1])/2]};return;}if(this.pt.size>2)return;if(e.button===1||e.button===2||this.tool==='hand'){this.pan=p;return;}this.down(p,e);});
    o.addEventListener('pointermove',e=>{const p=this.local(e);if(this.pt.has(e.pointerId))this.pt.set(e.pointerId,p);
      if(this.pinch&&this.pt.size>=2){const[a,b]=[...this.pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),c=[(a[0]+b[0])/2,(a[1]+b[1])/2];this.cam.x+=c[0]-this.pinch.c[0];this.cam.y+=c[1]-this.pinch.c[1];this.zoomAt(d/this.pinch.d,...c);this.pinch={d,c};return;}
      if(this.pan){this.cam.x+=p[0]-this.pan[0];this.cam.y+=p[1]-this.pan[1];this.pan=p;this.clampCam();return;}
      const L=e.getCoalescedEvents?.();if(this.on_&&L?.length>1)for(let i=0;i<L.length;i++)this.go(this.local(L[i]),e,i<L.length-1);else this.go(p,e);});
    const up=e=>{this.pt.delete(e.pointerId);if(this.pinch){if(this.pt.size===0)this.pinch=null;return;}if(this.pan){this.pan=null;return;}this.up(e);};o.addEventListener('pointerup',up);o.addEventListener('pointercancel',up);
    o.addEventListener('wheel',e=>{e.preventDefault();this.zoomAt(Math.exp(-e.deltaY*.0015),...this.local(e));},{passive:false});o.addEventListener('contextmenu',e=>e.preventDefault());o.addEventListener('pointerleave',e=>{if(!this.on_&&e.pointerType==='mouse'){this.hover=false;this.redraw=true;}});}
  aim(p,e){const t=e.pointerType==='touch'&&this.lift&&['knife','cut','scoop'].includes(this.tool);return this.toCell(p[0],p[1]-(t?34:0));}
  get width(){return KNIFE[this.size]||(this.auto=(this.auto||46)+(Palette.bladeFor(this.pal.home)-(this.auto||46))*(this.on_?0:.2));}
  pressure(e){return this.autoP&&e.pointerType==='pen'&&e.pressure>0?clamp(e.pressure*1.15):this.press;}
  down(p,e){const c=this.aim(p,e),P=this.pal;P.finish();this.on_=true;this.hover=true;this.last=c;this.moved=0;this.start=c;this.k.x=c[0];this.k.y=c[1];this.redraw=true;this.sel=null;
    if(this.tool==='knife'){P.begin('knife');P.startStroke(...c);sfx.tap();buzz(5);this.k.on=true;this.dirSet=false;}
    else if(this.tool==='cut'){P.begin('cut');this.k.on=true;}
    else if(this.tool==='wipe'){P.begin('wipe');P.wipe(...c,this.width*.55,.55);sfx.wipe();}
    else if(this.tool==='scoop'){if(P.bladeMass<8){P.begin('scoop');const q=P.scoop(...c,this.width*.42,this.size==='l'?3:this.size==='m'?1.2:.4);this.scooped=q>.004;if(q>.004){sfx.plop();buzz(8);}else P.undoS.pop();}else{P.begin('drop');P.drop(...c,1);sfx.plop();buzz(8);this.scooped=false;}}
    else if(this.tool==='dip'){this.carry=true;const f=P.sample(...c,6);if(f){sfx.rub('cream',.5);setTimeout(()=>sfx.quiet(),120);buzz(6);this.fx.push({t:0,x:c[0],y:c[1],c:linToHex(refLin(f))});this.on.pick?.(f,c);}else{sfx.no();this.on.empty?.();}this.on_=false;}
    else if(this.tool==='select'){const h=P.heap(...c);this.sel=h;this.on.select?.(h);if(h){sfx.click();this.outline(h);}else sfx.no();this.on_=false;}}
  /** Puts exactly one portion on the plate: at the given cell, or beside / on top of the heap in use. */
  put(a,c,from){const P=this.pal;P.finish();const q=c||P.spot(...(from||[P.W/2,P.H/2]),a.mass,a.on),x=clamp(q[0],16,P.W-17),y=clamp(q[1],16,P.H-17);P.begin('add');P.place(x,y,a.parts,a.mass,a.shape);({drop:sfx.drop,powder:sfx.powder,sprinkle:sfx.powder,dust:sfx.powder,tube:sfx.squeeze}[a.shape]||sfx.plop)();buzz(6);this.fx.push({t:0,x,y,c:'#fff',n:a.n});this.redraw=true;return[x,y];}
  /** mid: one of several points reported at once; tiny steps between them are joined. */
  go(p,e,mid){const c=this.aim(p,e),P=this.pal;this.hover=true;this.redraw=true;if(this.carry)this.on.carry?.(e);if(!this.on_){this.k.x=c[0];this.k.y=c[1];return;}
    const dx=c[0]-this.last[0],dy=c[1]-this.last[1],L=Math.hypot(dx,dy);if(L<(mid?2.5:.35))return;this.moved+=L;
    if(this.tool==='knife'){if(!this.dirSet&&L<1.6)return;const th=Math.atan2(dy,dx);let t=th+Math.PI/2;const pref=a=>Math.cos(a)*.62+Math.sin(a)*.78;if(!this.dirSet){if(pref(t)<0)t+=Math.PI;const d0=wrap(t-this.k.a);if(Math.abs(d0)>1.9)t+=0;this.k.a=t;this.dirSet=true;}
      else{if(Math.cos(t-this.k.a)<0)t+=Math.PI;this.k.a+=wrap(t-this.k.a)*clamp(L*.055,.02,.45);}
      const r=P.drag(...this.last,...c,this.k.a,this.width,this.pressure(e));this.dir=[dx,dy];const v=clamp(L/14);sfx.rub('metal',v*r.metal*.55,.9+v*.25);sfx.rub('cream',clamp(v*(.25+r.work*3))*(1-r.metal));this.quietT=performance.now()+90;}
    else if(this.tool==='cut'){P.cut(...this.last,...c);this.k.a=Math.atan2(dy,dx);if(this.moved%30<L)sfx.cut();}
    else if(this.tool==='wipe'){const n=Math.ceil(L/6);for(let i=1;i<=n;i++)P.wipe(lerp(this.last[0],c[0],i/n),lerp(this.last[1],c[1],i/n),this.width*.55,.45);if(this.moved%60<L)sfx.wipe();}
    this.last=c;this.k.x=c[0];this.k.y=c[1];}
  up(e){if(e?.pointerType==='touch'){clearTimeout(this.restT);this.restT=setTimeout(()=>{if(!this.on_){this.hover=false;this.redraw=true;}},900);}if(this.carry){this.carry=false;this.on.drop?.();}if(!this.on_)return;this.on_=false;this.k.on=false;sfx.quiet();const P=this.pal;
    if(this.tool==='knife'){if(this.moved<1.5&&!P.act?.tiles.size)P.undoS.pop();else{P.assist();const f=P.sample(this.k.x,this.k.y,this.width*.3),c=[];P.disc(this.k.x,this.k.y,this.width*.3,i=>{if(P.h[i]>.02)c.push(i);});this.tintOf=f?(P.liqOf(c)>.5?null:linToHex(analyse(f).bulk)):this.tintOf; /* water runs off the blade */P.startHome(this.k.x,this.k.y);}}
    if(this.tool==='scoop'&&this.scooped&&this.moved>14){P.drop(this.k.x,this.k.y,1);sfx.plop();}
    this.redraw=true;this.on.change?.();}
  cancel(){if(this.on_){this.on_=false;this.k.on=false;sfx.quiet();if(this.moved<25&&this.pal.act)this.pal.undo();}}
  /** Nobody is holding the spatula: it lies on its rest under the plate. */
  restKnife(x){const r=this.rest||0;if(r<20)return;const pw=this.pal.W*this.base,k=Math.min(1,pw*.62/250,r/40),X=this.w/2+pw/2-4,Y=this.h-r*.42-2;x.save();x.fillStyle='#fff9';x.strokeStyle='#dfa0b573';x.lineWidth=1;x.beginPath();x.roundRect(X-232*k,Y-3,150*k,9*k,5);x.fill();x.stroke();x.translate(X-262*k,Y+7*k);x.scale(k,k);drawKnife(x,0,0,0,52,true,null,null,0);x.restore();}
  outline(h){const P=this.pal,c=document.createElement('canvas');c.width=P.W;c.height=P.H;const x=c.getContext('2d'),im=x.createImageData(P.W,P.H);for(const i of h.cells){const e=!h.mask[i-1]||!h.mask[i+1]||!h.mask[i-P.W]||!h.mask[i+P.W]||!h.mask[i-2]||!h.mask[i+2];im.data[i*4]=185;im.data[i*4+1]=119;im.data[i*4+2]=145;im.data[i*4+3]=e?255:28;}x.putImageData(im,0,0);h.img=c;}
  frame(t){if(!this.w)return;const P=this.pal;if(this.quietT&&t>this.quietT&&this.on_){sfx.quiet();this.quietT=0;}
    if(P.active||P.anim||P.jobs.length){P.relax(1);this.redraw=true;}
    if(this.fx.length){for(const f of this.fx){f.t0??=performance.now();f.t=(performance.now()-f.t0)/650;}this.fx=this.fx.filter(f=>f.t<1);this.redraw=true;}
    if(!this.redraw&&!P.dirty)return;this.redraw=false;this.pace(t);
    // on a slow phone the plate is redrawn every other frame while the hand moves; the blade itself never waits
    if(this.on_&&this.cost>9&&!this.skip){this.skip=true;this.redraw=true;return this.overlay();}this.skip=false;const d=this.gd,s=this.s,t0=performance.now();this.turn=(this.turn||0)+(clamp((this.k.x+this.k.y)*.012,0,9)-(this.turn||0))*.2;this.r.draw([this.ox*d,this.oy*d,s*d],this.turn,this.tint); /* effects glint as the hand moves, and rest when it rests */ const c=performance.now()-t0;this.cost=this.on_?(this.cost||0)*.7+c*.3:this.cost;this.overlay();}
  /** Watches how evenly frames arrive during a stroke. If this phone cannot keep up, the plate (not the blade or the text) is drawn with fewer pixels. */
  pace(t){const g=t-(this.lt||0);this.lt=t;if(!this.on_||g>90||this.r.kind!=='gl')return;this.gap=(this.gap||17)*.94+g*.06;if(++this.gn>45&&this.gap>25&&this.gd>1){this.cap=this.gd>1.5?1.5:1.1;this.gn=0;this.gap=17;this.fit();}}
  overlay(){const x=this.cx,d=this.dpr;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,this.w,this.h);const s=this.s,X=c=>this.ox+c*s,Y=c=>this.oy+c*s,k=this.k;
    if(this.mark){const X0=X(this.mark[0]),Y0=Y(this.mark[1]);for(const[q,z]of[['#fff',4],['#96526D',1.8]]){x.strokeStyle=q;x.lineWidth=z;x.beginPath();x.arc(X0,Y0,9,0,7);x.stroke();}}
    if(this.sel?.img){x.imageSmoothingEnabled=true;x.drawImage(this.sel.img,this.ox,this.oy,this.pal.W*s,this.pal.H*s);}
    for(const f of this.fx){x.globalAlpha=1-f.t;x.strokeStyle=f.c;x.lineWidth=3;x.beginPath();x.arc(X(f.x),Y(f.y),6+f.t*26,0,7);x.stroke();if(f.n){x.font='600 16px system-ui,sans-serif';x.textAlign='center';x.lineWidth=4;x.strokeStyle='#fff';x.strokeText(f.n,X(f.x),Y(f.y)-22-f.t*18);x.fillStyle='#8A4560';x.fillText(f.n,X(f.x),Y(f.y)-22-f.t*18);}x.globalAlpha=1;}
    if(!this.hover){if(this.idleKnife)this.restKnife(x);return;}const px=X(k.x),py=Y(k.y);
    if(this.tool==='knife'||this.tool==='scoop')drawKnife(x,px,py,k.a,this.width*s,this.on_&&k.on,this.pal.bladeMass>20?linToHex(analyse({form:'pot',parts:this.pal.blade}).bulk):this.tintOf,this.dir,Math.max(90,this.pal.bladeMass));
    else if(this.tool==='wipe'){const r=this.width*.55*s;x.save();x.translate(px,py);x.shadowColor='#523e4855';x.shadowBlur=12;x.shadowOffsetY=5;const g=x.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#fff');g.addColorStop(1,'#f3dfe4');x.fillStyle=g;x.beginPath();x.roundRect(-r*.9,-r*.8,r*1.8,r*1.6,r*.35);x.fill();x.shadowColor='transparent';x.strokeStyle='#e6c5ce';x.lineWidth=1;for(let i=-3;i<4;i++){x.beginPath();x.moveTo(-r*.7,i*r*.2);x.quadraticCurveTo(0,i*r*.2+4,r*.7,i*r*.2);x.stroke();}x.restore();}
    else if(this.tool==='cut'){x.save();x.translate(px,py);x.rotate(k.a);drawBladeTip(x);x.restore();}
    else if(this.tool!=='hand'){x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(px,py,9,0,7);x.stroke();x.strokeStyle='#B97791';x.lineWidth=1.5;x.stroke();}}
}
const wrap=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};
function metal(x,y0,y1){const g=x.createLinearGradient(0,y0,0,y1);[[0,'#8b8d94'],[.12,'#f7f8fa'],[.35,'#d5d7dc'],[.6,'#a9acb4'],[.82,'#eef0f3'],[1,'#777a83']].forEach(s=>g.addColorStop(...s));return g;}
function drawBladeTip(x){x.fillStyle=metal(x,-5,5);x.shadowColor='#0004';x.shadowBlur=8;x.shadowOffsetY=6;x.beginPath();x.moveTo(-26,0);x.lineTo(16,-3);x.lineTo(20,0);x.lineTo(16,3);x.closePath();x.fill();x.fillRect(-90,-4,66,8);}
/** The spatula as two ready pictures, the tool and its soft shadow, so that moving it costs next to nothing. Blur is what phones are slowest at. */
const kn=new Map();
export function drawKnife(x,px,py,a,w,down,load,dir,mass){w=Math.round(w/2)*2;const q=Math.min(2,devicePixelRatio||1),n=dir&&(-Math.sin(a)*dir[0]+Math.cos(a)*dir[1])<0?-1:1,m=mass?Math.round(Math.sqrt(mass)/2)**2*4:0,key=[w,!!down,load||'',n,m,q].join(),L=Math.max(w,34),X=-L/2-34,Y=-66,W=L+Math.max(150,L*1.5)+150,H=132;let s=kn.get(key);
  if(!s){const mk=f=>{const c=document.createElement('canvas');c.width=Math.ceil(W*q);c.height=Math.ceil(H*q);const y=c.getContext('2d');y.setTransform(q,0,0,q,-X*q,-Y*q);f(y);return c;},body=mk(y=>knife(y,0,0,0,w,down,load,[0,n],m,true));
    s={body,sh:mk(y=>{y.setTransform(1,0,0,1,0,0);y.shadowColor='rgba(60,40,52,.36)';y.shadowBlur=(down?9:17)*q;y.shadowOffsetX=5000;y.drawImage(body,-5000,0);})};kn.set(key,s);if(kn.size>24)kn.delete(kn.keys().next().value);}
  for(const[c,dx,dy]of[[s.sh,down?4:10,down?5:15],[s.body,0,0]]){x.save();x.translate(px+dx,py+dy);x.rotate(a);x.imageSmoothingEnabled=true;x.drawImage(c,X,Y,W,H);x.restore();}}
/** Double-ended steel spatula. The long side of the blade is the working edge; the handle continues along it. */
function knife(x,px,py,a,w,down,load,dir,mass,flat){const L=Math.max(w,34),d=clamp(L*.27,13,30),n=dir&&(-Math.sin(a)*dir[0]+Math.cos(a)*dir[1])<0?-1:1;x.save();x.translate(px,py);x.rotate(a);x.scale(1,n);
  x.shadowColor=flat?'transparent':'rgba(60,40,52,.38)';x.shadowBlur=down?7:18;const sx=down?3:9,sy=down?4:14;x.shadowOffsetX=sx;x.shadowOffsetY=sy;
  // blade: working edge at y=0, body behind it
  const bl=()=>{x.beginPath();x.moveTo(-L*.5+d*.45,0);x.lineTo(L*.5-4,0);x.quadraticCurveTo(L*.5+7,-d*.2,L*.5+13,-d*.38);x.lineTo(L*.5+13,-d*.62);x.quadraticCurveTo(L*.5+7,-d*.8,L*.5-4,-d);x.lineTo(-L*.5+d*.5,-d);x.quadraticCurveTo(-L*.5-d*.12,-d*.95,-L*.5,-d*.5);x.quadraticCurveTo(-L*.5+d*.02,-d*.05,-L*.5+d*.45,0);x.closePath();};
  const g=x.createLinearGradient(-L*.5,-d,L*.5,0);[[0,'#fdfdfe'],[.22,'#cfd2d8'],[.4,'#f4f5f7'],[.62,'#b9bcc5'],[.8,'#eceef1'],[1,'#a4a7b1']].forEach(s=>g.addColorStop(...s));x.fillStyle=g;bl();x.fill();x.shadowColor='transparent';
  x.strokeStyle='#ffffffcc';x.lineWidth=1.4;x.beginPath();x.moveTo(-L*.5+d*.4,-.8);x.lineTo(L*.5-5,-.8);x.stroke();x.strokeStyle='#7f828c88';x.lineWidth=.8;bl();x.stroke();
  if(load){x.save();bl();x.clip();x.fillStyle=load;const t=clamp(Math.sqrt(mass)/40,.12,.62)*d;x.beginPath();x.moveTo(-L*.42,2);for(let i=0;i<=12;i++)x.lineTo(-L*.42+L*.84*i/12,-t*(.65+.35*Math.sin(i*2.1+1)));x.lineTo(L*.42,2);x.fill();x.fillStyle='#ffffff44';x.fillRect(-L*.36,-t*.6,L*.6,1.6);x.restore();}
  // neck, knurled handle and the narrow far end
  const y=-d*.5,x0=L*.5+11,len=Math.max(150,L*1.5);x.shadowColor=flat?'transparent':'rgba(60,40,52,.3)';x.shadowBlur=14;x.shadowOffsetX=sx+2;x.shadowOffsetY=sy+3;x.fillStyle=metal(x,y-5,y+5);x.beginPath();x.roundRect(x0,y-4.6,len,9.2,4);x.fill();x.beginPath();x.moveTo(x0+len-2,y-3);x.lineTo(x0+len+12,y-7.5);x.lineTo(x0+len+66,y-7.5);x.arc(x0+len+66,y,7.5,-Math.PI/2,Math.PI/2);x.lineTo(x0+len+12,y+7.5);x.lineTo(x0+len-2,y+3);x.fill();x.shadowColor='transparent';
  x.strokeStyle='#6d707a99';x.lineWidth=.8;for(const o of[.12,.62])for(let i=0;i<13;i++){const q=x0+len*o+i*3.4;x.beginPath();x.moveTo(q,y-4);x.lineTo(q+3.4,y+4);x.moveTo(q+3.4,y-4);x.lineTo(q,y+4);x.stroke();}
  x.restore();}
