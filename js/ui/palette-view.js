// Interactive steel plate: camera, tools, spatula, and hand-off of sampled material.
import{SteelRenderer}from'../render/steel.js';
import{analyse,tipLin}from'../core/formula.js';
import{linToHex,clamp,lerp}from'../core/color.js';
import{ING}from'../data/ingredients.js';
import{sfx,buzz}from'../audio/sfx.js';
export const KNIFE={s:20,m:40,l:66};
const SHAPE={gloss:'tube',gel:'tube',creamy:'tube',velvet:'tube',satin:'tube',matte:'jar',mousse:'mousse',jelly:'jelly',water:'drop',oil:'drop',milky:'drop',balm:'jar',butter:'jar',mud:'jar',wax:'slice',blurp:'powder'};
export const shapeOf=(id,liquidPig)=>{const k=ING[id].kind;return k==='pigment'?(liquidPig?'drop':'powder'):k==='glitter'?'sprinkle':SHAPE[id]||'jar';};
export class PaletteView{
  constructor(host,pal,on={}){this.host=host;this.pal=pal;this.on=on;this.gl=document.createElement('canvas');this.ov=document.createElement('canvas');for(const c of[this.gl,this.ov]){c.className='fill';host.append(c);}this.ov.style.touchAction='none';this.cx=this.ov.getContext('2d');
    this.r=new SteelRenderer(this.gl,pal);this.r.onrestore=()=>this.redraw=true;this.tool='knife';this.size='m';this.mode='spread';this.press=.55;this.autoP=true;this.add=null;this.k={x:pal.W*.72,y:pal.H*.62,a:.5,up:1,on:false};this.cam={z:1,x:0,y:0};this.pt=new Map();this.fx=[];this.redraw=true;this.tint=[1,1,1];this.sel=null;
    this.ro=new ResizeObserver(()=>this.fit());this.ro.observe(host);this.fit();this.bind();this.alive=true;const loop=t=>{if(!this.alive)return;this.frame(t);requestAnimationFrame(loop);};requestAnimationFrame(loop);}
  destroy(){this.alive=false;this.ro.disconnect();sfx.quiet();this.gl.remove();this.ov.remove();this.r.gl.getExtension('WEBGL_lose_context')?.loseContext();}
  setPalette(p){this.pal=p;this.r.setPalette(p);this.fit();}
  fit(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;const d=this.dpr=Math.min(2,devicePixelRatio||1);this.w=w;this.h=h;for(const c of[this.gl,this.ov]){c.width=Math.round(w*d);c.height=Math.round(h*d);}const m=this.pad||10;this.base=Math.min((w-m*2)/this.pal.W,(h-m*2)/this.pal.H);this.redraw=true;}
  get s(){return this.base*this.cam.z;}
  get ox(){return this.w/2-this.pal.W*this.s/2+this.cam.x;}get oy(){return this.h/2-this.pal.H*this.s/2+this.cam.y;}
  toCell(x,y){return[(x-this.ox)/this.s,(y-this.oy)/this.s];}
  zoomAt(f,x,y){const z=clamp(this.cam.z*f,1,5),[cx,cy]=this.toCell(x,y);this.cam.z=z;const s=this.s;this.cam.x=x-cx*s-(this.w/2-this.pal.W*s/2);this.cam.y=y-cy*s-(this.h/2-this.pal.H*s/2);this.clampCam();}
  clampCam(){const mx=Math.max(0,this.pal.W*this.s-this.w)/2+this.w*.15*(this.cam.z>1),my=Math.max(0,this.pal.H*this.s-this.h)/2+this.h*.15*(this.cam.z>1);this.cam.x=clamp(this.cam.x,-mx,mx);this.cam.y=clamp(this.cam.y,-my,my);if(this.cam.z<=1.001){this.cam.x=this.cam.y=0;}this.redraw=true;}
  local(e){const r=this.ov.getBoundingClientRect();return[(e.clientX-r.left)*this.w/r.width,(e.clientY-r.top)*this.h/r.height];}
  bind(){const o=this.ov;
    o.addEventListener('pointerdown',e=>{e.preventDefault();if(this.w!==this.host.clientWidth||this.h!==this.host.clientHeight)this.fit();if(!this.w)return;try{o.setPointerCapture(e.pointerId);}catch{}const p=this.local(e);this.pt.set(e.pointerId,p);if(this.pt.size===2){this.cancel();const[a,b]=[...this.pt.values()];this.pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),c:[(a[0]+b[0])/2,(a[1]+b[1])/2]};return;}if(this.pt.size>2)return;if(e.button===1||e.button===2||this.tool==='hand'){this.pan=p;return;}this.down(p,e);});
    o.addEventListener('pointermove',e=>{const p=this.local(e);if(this.pt.has(e.pointerId))this.pt.set(e.pointerId,p);
      if(this.pinch&&this.pt.size>=2){const[a,b]=[...this.pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),c=[(a[0]+b[0])/2,(a[1]+b[1])/2];this.cam.x+=c[0]-this.pinch.c[0];this.cam.y+=c[1]-this.pinch.c[1];this.zoomAt(d/this.pinch.d,...c);this.pinch={d,c};return;}
      if(this.pan){this.cam.x+=p[0]-this.pan[0];this.cam.y+=p[1]-this.pan[1];this.pan=p;this.clampCam();return;}
      const L=e.getCoalescedEvents?.();if(this.on_&&L?.length>1)for(const q of L)this.go(this.local(q),e);else this.go(p,e);});
    const up=e=>{this.pt.delete(e.pointerId);if(this.pinch){if(this.pt.size===0)this.pinch=null;return;}if(this.pan){this.pan=null;return;}this.up(e);};o.addEventListener('pointerup',up);o.addEventListener('pointercancel',up);
    o.addEventListener('wheel',e=>{e.preventDefault();this.zoomAt(Math.exp(-e.deltaY*.0015),...this.local(e));},{passive:false});o.addEventListener('contextmenu',e=>e.preventDefault());o.addEventListener('pointerleave',e=>{if(!this.on_&&e.pointerType==='mouse'){this.hover=false;this.redraw=true;}});}
  aim(p,e){const t=!this.add&&e.pointerType==='touch'&&['knife','cut','scoop'].includes(this.tool);return this.toCell(p[0],p[1]-(t?38:0));}
  get width(){return KNIFE[this.size]*this.pal.W/384*(this.pal.W<this.pal.H?1.2:1);}
  pressure(e){return this.autoP&&e.pointerType==='pen'&&e.pressure>0?clamp(e.pressure*1.15):this.press;}
  down(p,e){const c=this.aim(p,e),P=this.pal;this.on_=true;this.hover=true;this.last=c;this.moved=0;this.start=c;this.k.x=c[0];this.k.y=c[1];this.redraw=true;this.sel=null;
    if(this.add){P.begin('add');this.addAt(c,1);this.holdT=performance.now()+420;return;}
    if(this.tool==='knife'){P.begin('knife');P.startStroke();sfx.tap();buzz(5);this.k.on=true;this.dirSet=false;}
    else if(this.tool==='cut'){P.begin('cut');this.k.on=true;}
    else if(this.tool==='wipe'){P.begin('wipe');P.wipe(...c,this.width*.55,.55);sfx.wipe();}
    else if(this.tool==='scoop'){if(P.bladeMass<8){P.begin('scoop');const q=P.scoop(...c,this.width*.42,this.size==='l'?3:this.size==='m'?1.2:.4);this.scooped=q>.004;if(q>.004){sfx.plop();buzz(8);}else P.undoS.pop();}else{P.begin('drop');P.drop(...c,1);sfx.plop();buzz(8);this.scooped=false;}}
    else if(['brush','finger','doe'].includes(this.tool)){const f=P.sample(...c,this.tool==='brush'?5:7);if(f){sfx.rub('cream',.5);setTimeout(()=>sfx.quiet(),120);buzz(6);this.fx.push({t:0,x:c[0],y:c[1],c:linToHex(tipLin(f))});this.on.pick?.(f,this.tool);}else{sfx.no();this.on.empty?.();}this.on_=false;}
    else if(this.tool==='select'){const h=P.heap(...c);this.sel=h;this.on.select?.(h);if(h){sfx.click();this.outline(h);}else sfx.no();this.on_=false;}}
  addAt(c,first){const a=this.add,P=this.pal;const x=clamp(c[0],16,P.W-17),y=clamp(c[1],16,P.H-17);P.place(x,y,a.parts,a.mass*(first?1:.34),a.shape);({drop:sfx.drop,powder:sfx.powder,sprinkle:sfx.powder,tube:sfx.squeeze}[a.shape]||sfx.plop)();if(first)buzz(6);this.last=c;this.redraw=true;this.on.change?.();}
  go(p,e){const c=this.aim(p,e),P=this.pal;this.hover=true;this.redraw=true;if(!this.on_){this.k.x=c[0];this.k.y=c[1];return;}
    const dx=c[0]-this.last[0],dy=c[1]-this.last[1],L=Math.hypot(dx,dy);if(L<.35)return;this.moved+=L;
    if(this.add){if(Math.hypot(dx,dy)>5&&['tube','sprinkle','powder','drop'].includes(this.add.shape))this.addAt(c,0);return;}
    if(this.tool==='knife'){if(!this.dirSet&&L<1.6)return;const th=Math.atan2(dy,dx);let t=th+Math.PI/2;const pref=a=>Math.cos(a)*.62+Math.sin(a)*.78;if(!this.dirSet){if(pref(t)<0)t+=Math.PI;const d0=wrap(t-this.k.a);if(Math.abs(d0)>1.9)t+=0;this.k.a=t;this.dirSet=true;}
      else{if(Math.cos(t-this.k.a)<0)t+=Math.PI;this.k.a+=wrap(t-this.k.a)*clamp(L*.055,.02,.45);}
      const r=P.drag(...this.last,...c,this.k.a,this.width,this.pressure(e),this.mode==='scrape');this.dir=[dx,dy];const v=clamp(L/14);sfx.rub('metal',v*r.metal*(this.mode==='scrape'?1.2:.6),.9+v*.25);sfx.rub('cream',clamp(v*(.25+r.work*3))*(1-r.metal));this.quietT=performance.now()+90;}
    else if(this.tool==='cut'){P.cut(...this.last,...c);this.k.a=Math.atan2(dy,dx);if(this.moved%30<L)sfx.cut();}
    else if(this.tool==='wipe'){const n=Math.ceil(L/6);for(let i=1;i<=n;i++)P.wipe(lerp(this.last[0],c[0],i/n),lerp(this.last[1],c[1],i/n),this.width*.55,.45);if(this.moved%60<L)sfx.wipe();}
    this.last=c;this.k.x=c[0];this.k.y=c[1];}
  up(){if(!this.on_)return;this.on_=false;this.k.on=false;sfx.quiet();this.holdT=0;const P=this.pal;
    if(this.add){this.on.change?.();return;}
    if(this.tool==='knife'){if(this.moved<1.5&&!P.act?.tiles.size)P.undoS.pop();else if(this.dir)P.lift(this.k.x,this.k.y,this.k.a,this.width,...this.dir,this.mode==='scrape'?.05:.08);}
    if(this.tool==='scoop'&&this.scooped&&this.moved>14){P.drop(this.k.x,this.k.y,1);sfx.plop();}
    this.redraw=true;this.on.change?.();}
  cancel(){if(this.on_){this.on_=false;this.k.on=false;sfx.quiet();if(this.moved<25&&this.pal.act)this.pal.undo();}}
  outline(h){const P=this.pal,c=document.createElement('canvas');c.width=P.W;c.height=P.H;const x=c.getContext('2d'),im=x.createImageData(P.W,P.H);for(const i of h.cells){const e=!h.mask[i-1]||!h.mask[i+1]||!h.mask[i-P.W]||!h.mask[i+P.W]||!h.mask[i-2]||!h.mask[i+2];im.data[i*4]=185;im.data[i*4+1]=119;im.data[i*4+2]=145;im.data[i*4+3]=e?255:28;}x.putImageData(im,0,0);h.img=c;}
  frame(t){if(!this.w)return;const P=this.pal;if(this.on_&&this.add&&this.holdT&&t>this.holdT){this.holdT=t+110;this.addAt(this.last,0);}if(this.quietT&&t>this.quietT&&this.on_){sfx.quiet();this.quietT=0;}
    if(P.active){P.relax(1);this.redraw=true;}
    if(this.fx.length){for(const f of this.fx)f.t+=.05;this.fx=this.fx.filter(f=>f.t<1);this.redraw=true;}
    const tw=P.flakes.length&&t-(this.tw||0)>66;if(!this.redraw&&!P.dirty&&!tw)return;this.redraw=false;this.tw=t;const d=this.dpr,s=this.s;this.r.draw([this.ox*d,this.oy*d,s*d],t/1000,this.tint);this.overlay();}
  overlay(){const x=this.cx,d=this.dpr;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,this.w,this.h);const s=this.s,X=c=>this.ox+c*s,Y=c=>this.oy+c*s,k=this.k;
    if(this.sel?.img){x.imageSmoothingEnabled=true;x.drawImage(this.sel.img,this.ox,this.oy,this.pal.W*s,this.pal.H*s);}
    for(const f of this.fx){x.globalAlpha=1-f.t;x.strokeStyle=f.c;x.lineWidth=3;x.beginPath();x.arc(X(f.x),Y(f.y),6+f.t*26,0,7);x.stroke();x.globalAlpha=1;}
    if(!this.hover&&!this.idleKnife)return;const px=X(k.x),py=Y(k.y);
    if(this.add){const a=this.add,r=Math.max(5,Math.sqrt(a.mass*3600/9)*s);x.setLineDash([5,5]);x.lineWidth=1.5;x.strokeStyle='#fff';x.beginPath();x.arc(px,py,r,0,7);x.stroke();x.setLineDash([]);x.fillStyle=a.hex;x.globalAlpha=.85;x.beginPath();x.arc(px,py,5,0,7);x.fill();x.globalAlpha=1;x.strokeStyle='#523E4866';x.lineWidth=1;x.stroke();return;}
    if(this.tool==='knife'||this.tool==='scoop')drawKnife(x,px,py,k.a,this.width*s,this.on_&&k.on,this.pal.bladeMass>20?linToHex(analyse({form:'pot',parts:this.pal.blade}).bulk):null,this.dir,this.pal.bladeMass);
    else if(this.tool==='wipe'){const r=this.width*.55*s;x.save();x.translate(px,py);x.shadowColor='#523e4855';x.shadowBlur=12;x.shadowOffsetY=5;const g=x.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#fff');g.addColorStop(1,'#f3dfe4');x.fillStyle=g;x.beginPath();x.roundRect(-r*.9,-r*.8,r*1.8,r*1.6,r*.35);x.fill();x.shadowColor='transparent';x.strokeStyle='#e6c5ce';x.lineWidth=1;for(let i=-3;i<4;i++){x.beginPath();x.moveTo(-r*.7,i*r*.2);x.quadraticCurveTo(0,i*r*.2+4,r*.7,i*r*.2);x.stroke();}x.restore();}
    else if(this.tool==='cut'){x.save();x.translate(px,py);x.rotate(k.a);drawBladeTip(x);x.restore();}
    else if(this.tool!=='hand'){x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(px,py,9,0,7);x.stroke();x.strokeStyle='#B97791';x.lineWidth=1.5;x.stroke();}}
}
const wrap=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};
function metal(x,y0,y1){const g=x.createLinearGradient(0,y0,0,y1);[[0,'#8b8d94'],[.12,'#f7f8fa'],[.35,'#d5d7dc'],[.6,'#a9acb4'],[.82,'#eef0f3'],[1,'#777a83']].forEach(s=>g.addColorStop(...s));return g;}
function drawBladeTip(x){x.fillStyle=metal(x,-5,5);x.shadowColor='#0004';x.shadowBlur=8;x.shadowOffsetY=6;x.beginPath();x.moveTo(-26,0);x.lineTo(16,-3);x.lineTo(20,0);x.lineTo(16,3);x.closePath();x.fill();x.fillRect(-90,-4,66,8);}
/** Double-ended steel spatula. The long side of the blade is the working edge; the handle continues along it. */
export function drawKnife(x,px,py,a,w,down,load,dir,mass){const L=Math.max(w,34),d=clamp(L*.27,13,30),n=dir&&(-Math.sin(a)*dir[0]+Math.cos(a)*dir[1])<0?-1:1;x.save();x.translate(px,py);x.rotate(a);x.scale(1,n);
  x.shadowColor='rgba(60,40,52,.38)';x.shadowBlur=down?7:18;const sx=down?3:9,sy=down?4:14;x.shadowOffsetX=sx;x.shadowOffsetY=sy;
  // blade: working edge at y=0, body behind it
  const bl=()=>{x.beginPath();x.moveTo(-L*.5+d*.45,0);x.lineTo(L*.5-4,0);x.quadraticCurveTo(L*.5+7,-d*.2,L*.5+13,-d*.38);x.lineTo(L*.5+13,-d*.62);x.quadraticCurveTo(L*.5+7,-d*.8,L*.5-4,-d);x.lineTo(-L*.5+d*.5,-d);x.quadraticCurveTo(-L*.5-d*.12,-d*.95,-L*.5,-d*.5);x.quadraticCurveTo(-L*.5+d*.02,-d*.05,-L*.5+d*.45,0);x.closePath();};
  const g=x.createLinearGradient(-L*.5,-d,L*.5,0);[[0,'#fdfdfe'],[.22,'#cfd2d8'],[.4,'#f4f5f7'],[.62,'#b9bcc5'],[.8,'#eceef1'],[1,'#a4a7b1']].forEach(s=>g.addColorStop(...s));x.fillStyle=g;bl();x.fill();x.shadowColor='transparent';
  x.strokeStyle='#ffffffcc';x.lineWidth=1.4;x.beginPath();x.moveTo(-L*.5+d*.4,-.8);x.lineTo(L*.5-5,-.8);x.stroke();x.strokeStyle='#7f828c88';x.lineWidth=.8;bl();x.stroke();
  if(load){x.save();bl();x.clip();x.fillStyle=load;const t=clamp(Math.sqrt(mass)/40,.12,.62)*d;x.beginPath();x.moveTo(-L*.42,2);for(let i=0;i<=12;i++)x.lineTo(-L*.42+L*.84*i/12,-t*(.65+.35*Math.sin(i*2.1+1)));x.lineTo(L*.42,2);x.fill();x.fillStyle='#ffffff44';x.fillRect(-L*.36,-t*.6,L*.6,1.6);x.restore();}
  // neck, knurled handle and the narrow far end
  const y=-d*.5,x0=L*.5+11,len=Math.max(150,L*1.5);x.shadowColor='rgba(60,40,52,.3)';x.shadowBlur=14;x.shadowOffsetX=sx+2;x.shadowOffsetY=sy+3;x.fillStyle=metal(x,y-5,y+5);x.beginPath();x.roundRect(x0,y-4.6,len,9.2,4);x.fill();x.beginPath();x.moveTo(x0+len-2,y-3);x.lineTo(x0+len+12,y-7.5);x.lineTo(x0+len+66,y-7.5);x.arc(x0+len+66,y,7.5,-Math.PI/2,Math.PI/2);x.lineTo(x0+len+12,y+7.5);x.lineTo(x0+len-2,y+3);x.fill();x.shadowColor='transparent';
  x.strokeStyle='#6d707a99';x.lineWidth=.8;for(const o of[.12,.62])for(let i=0;i<13;i++){const q=x0+len*o+i*3.4;x.beginPath();x.moveTo(q,y-4);x.lineTo(q+3.4,y+4);x.moveTo(q+3.4,y-4);x.lineTo(q,y+4);x.stroke();}
  x.restore();}
