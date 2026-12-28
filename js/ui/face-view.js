// Manual makeup canvas: camera, pointer painting, comparison, lighting. Also reused for swatch surfaces.
import{lipSurface,portrait,cover,drawFace,ZONE}from'../render/photo.js';
import{LIGHTS,TOOLS,GAP,Surface,paintOf}from'../render/surface.js';
import{refLin}from'../core/formula.js';import{linToHex,clamp,lerp}from'../core/color.js';import{sfx,buzz}from'../audio/sfx.js';import{loop}from'./dom.js';import{MX,MY}from'../core/lips.js';
export const paintFor=p=>{const q=paintOf(p.f);if(p.streaks)q.streaks=p.streaks.map(paintOf);return q;};
export function backdrop(x,w,h){const g=x.createRadialGradient(w*.5,h*.40,h*.05,w*.5,h*.5,Math.max(w,h)*.78);g.addColorStop(0,'#FFFDFC');g.addColorStop(.5,'#FBE8EC');g.addColorStop(1,'#EBC6D1');x.fillStyle=g;x.fillRect(0,0,w,h);}
export function lightOver(x,w,h,id){const l=LIGHTS[id]||LIGHTS.day,m=Math.max(...l.t);if(l.t.some(v=>v/m<.995)){x.save();x.globalCompositeOperation='multiply';x.fillStyle=`rgb(${l.t.map(v=>Math.round(255*Math.pow(v/m,1/2.200))).join()})`;x.fillRect(0,0,w,h);x.restore();}
  if(id==='sunset'){x.save();x.globalCompositeOperation='soft-light';const g=x.createLinearGradient(0,0,w,h*.6);g.addColorStop(0,'rgba(255,190,120,.7)');g.addColorStop(1,'rgba(150,80,110,.35)');x.fillStyle=g;x.fillRect(0,0,w,h);x.restore();}
  if(id==='flash'){x.save();x.globalCompositeOperation='soft-light';const g=x.createRadialGradient(w/2,h*.45,20,w/2,h*.5,Math.max(w,h)*.6);g.addColorStop(0,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(90,70,84,.55)');x.fillStyle=g;x.fillRect(0,0,w,h);x.restore();}}
export const setLight=(S,id)=>{S.lit={t:[1,1,1],s:(LIGHTS[id]||LIGHTS.day).s};S.lightId=id;S.dirty=[0,0,S.W-1,S.H-1];};
export class FaceView{
  /** o: {client} for a face, or {surface,uw,uh} for a flat swatch surface. */
  constructor(host,o={}){this.host=host;this.cv=document.createElement('canvas');this.cv.className='fill';this.cv.style.touchAction='none';this.cv.setAttribute('role','img');host.append(this.cv);this.x=this.cv.getContext('2d');this.on=o;this.tool='doe';this.opt={size:1,amount:1,hard:.5,blend:.7,press:.6,density:1};this.autoP=true;this.paint=null;this.hex='#D98C8E';this.cmp=null;this.split=.5;this.light='day';this.mirror=false;this.pt=new Map();this.redraw=true;this.pad={t:60,b:0};
    if(o.surface)this.setSurface(o.surface,o.uw,o.uh);else this.setClient(o.client,o.S);
    this.ro=new ResizeObserver(()=>this.fit());this.ro.observe(host);this.fit();this.view(o.view||'close',true);this.bind();this.alive=true;this.stop=loop(t=>this.frame(t));}
  destroy(){this.alive=false;this.stop();this.ro.disconnect();sfx.quiet();this.cv.remove();}
  setClient(c,S){this.client=c;this.flat=false;this.P=portrait(c);this.S=S||lipSurface(c);this.bare=null;this.prev=null;setLight(this.S,this.light);this.redraw=true;this.cv.setAttribute('aria-label',c.name);}
  setSurface(S,uw=520,uh=360){this.flat=true;this.S=S;this.uw=uw;this.uh=uh;this.bare=null;setLight(S,this.light);if(this.w)this.view('close',true);this.redraw=true;}
  setProduct(p){this.product=p;this.paint=p?paintFor(p):null;if(this.flat&&this.paint&&this.k!==1)for(const q of[this.paint,...(this.paint.streaks||[])]){q.K=q.K.map(v=>v*1.5);q.S*=1.5;}this.hex=p?linToHex(refLin(p.f)):'#D98C8E';}
  fit(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;const d=this.dpr=Math.min(2,devicePixelRatio||1);const first=!this.w;this.w=w;this.h=h;this.cv.width=w*d;this.cv.height=h*d;if(first||this.mode)this.view(this.mode||'close',true);this.redraw=true;}
  view(m,now){this.mode=m;const W=this.w||400,H=(this.h||600)-this.pad.t-this.pad.b,cy=(this.pad.t-this.pad.b)/2;let z,x,y;if(this.flat){z=Math.min(W/this.uw,H/this.uh)*.97;x=this.uw/2;y=this.uh/2;if(this.uw===520&&H>W){z*=1.36;x=192;}}else if(m==='close'){z=Math.min(W/182,H/150);x=MX;y=MY+4;}else{const P=this.P;z=Math.min(W/P.w,H/P.h)*.96;x=P.x+P.w/2;y=P.y+P.h/2;}
    this.to={x,y:y-cy/z,z};this.zmin=Math.min(z,this.flat?Math.min(W/this.uw,H/this.uh):Math.min(W/this.P.w,H/this.P.h))*.9;this.zmax=this.flat?z*5:Math.max(z,W/205,H/150)*3.500;if(now||!this.cam)this.cam={...this.to};this.redraw=true;}
  zoomAt(f,px,py){const c=this.cam,z=clamp(c.z*f,this.zmin,this.zmax),a=this.unit(px,py,1);this.mode=null;c.z=z;const X=this.mirror?this.w-px:px;c.x=a[0]-(X-this.w/2)/z;c.y=a[1]-(py-this.h/2)/z;this.to={...c};this.redraw=true;}
  unit(px,py){const c=this.cam,X=this.mirror?this.w-px:px;return[(X-this.w/2)/c.z+c.x,(py-this.h/2)/c.z+c.y];}
  local(e){const r=this.cv.getBoundingClientRect();return[(e.clientX-r.left)*this.w/r.width,(e.clientY-r.top)*this.h/r.height];}
  options(e){const o=this.opt,p=this.autoP&&e.pointerType==='pen'&&e.pressure>0?clamp(e.pressure*1.150):o.press;return{size:o.size*(this.flat?this.k||2.300:1),amount:o.amount*o.density,hard:1-o.hard,blend:o.blend,press:p};}
  bind(){const c=this.cv;c.addEventListener('pointerdown',e=>{e.preventDefault();if(this.w!==this.host.clientWidth||this.h!==this.host.clientHeight)this.fit();if(!this.w)return;try{c.setPointerCapture(e.pointerId);}catch{}const p=this.local(e);this.pt.set(e.pointerId,p);
      if(this.pt.size===2){if(this.drawing){this.drawing=false;sfx.quiet();if(performance.now()-this.t0<260)this.S.undo();}const[a,b]=[...this.pt.values()];this.pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),c:[(a[0]+b[0])/2,(a[1]+b[1])/2]};return;}if(this.pt.size>2)return;
      if(this.cmp==='split'&&Math.abs(p[0]-this.split*this.w)<34){this.sd=true;return;}if(this.cmp==='split'||this.auto){return;}
      if(this.tool==='hand'||e.button===1||e.button===2){this.pan=p;return;}
      const T=TOOLS[this.tool];if(!T.erase&&!T.blur&&!this.paint){this.on.need?.();return;}this.drawing=true;this.q=[];this.t0=performance.now();this.hover=p;this.last=this.unit(...p);this.S.startStroke(this.tool);const q=this.last;this.S.stroke(q[0]-.01,q[1],q[0],q[1],this.tool,this.options(e),this.paint);buzz(4);this.redraw=true;});
    c.addEventListener('pointermove',e=>{const p=this.local(e);this.hover=e.pointerType==='touch'&&!this.drawing?null:p;this.redraw=true;if(this.pt.has(e.pointerId))this.pt.set(e.pointerId,p);
      if(this.pinch&&this.pt.size>=2){const[a,b]=[...this.pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];this.shift(m[0]-this.pinch.c[0],m[1]-this.pinch.c[1]);this.zoomAt(d/this.pinch.d,...m);this.pinch={d,c:m};return;}
      if(this.sd){this.split=clamp(p[0]/this.w,.04,.96);return;}if(this.pan){this.shift(p[0]-this.pan[0],p[1]-this.pan[1]);this.pan=p;return;}if(!this.drawing)return;
      const list=e.getCoalescedEvents?.();for(const q of list?.length>1?list:[e]){this.q.push(this.unit(...this.local(q)));}this.qo=this.options(e);});
    const up=e=>{this.pt.delete(e.pointerId);if(this.pinch){if(!this.pt.size)this.pinch=null;return;}this.sd=false;this.pan=null;if(this.drawing){this.paintQ(true);this.drawing=false;sfx.quiet();this.on.change?.();}if(e.pointerType==='touch')this.hover=null;this.redraw=true;};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('pointerleave',()=>{if(!this.drawing){this.hover=null;this.redraw=true;}});
    c.addEventListener('wheel',e=>{e.preventDefault();this.zoomAt(Math.exp(-e.deltaY*.0015),...this.local(e));},{passive:false});c.addEventListener('contextmenu',e=>e.preventDefault());}
  /** Paints what the hand did since the last frame. Fast mice report many tiny steps; they are joined up to one brush
   *  spacing, so the work and the amount of product depend on the distance only, not on the mouse. */
  paintQ(end){const q=this.q;if(!q?.length)return;this.q=[];const T=TOOLS[this.tool],o=this.qo,min=Math.max(.35,T.r*o.size*GAP(T));let far=0;for(let i=0;i<q.length;i++){const u=q[i],L=Math.hypot(u[0]-this.last[0],u[1]-this.last[1]);if(L<min&&!(end&&i===q.length-1&&L>.12)){if(i===q.length-1&&!end)this.q=[u];continue;}this.S.stroke(...this.last,...u,this.tool,o,this.paint);this.last=u;far+=L;}
    if(far){this.turned=(this.turned||0)+far;if(this.turned>22){this.S.turn(this.turned*.012);this.turned=0;}this.redraw=true;sfx.rub(this.tool==='pad'||this.tool==='swab'?'cream':'lip',clamp(far*this.cam.z/16)*.9,.8+clamp(far/8)*.4);this.qt=performance.now()+90;}}
  shift(dx,dy){this.mode=null;const c=this.cam;c.x-=(this.mirror?-dx:dx)/c.z;c.y-=dy/c.z;if(!this.flat){const P=this.P;c.x=clamp(c.x,P.x,P.x+P.w);c.y=clamp(c.y,P.y,P.y+P.h);}else{c.x=clamp(c.x,0,this.uw);c.y=clamp(c.y,0,this.uh);}this.to={...c};this.redraw=true;}
  setLight(id){this.light=id;setLight(this.S,id);if(this.auto)setLight(this.auto,id);this.bare=null;this.redraw=true;}
  /** Auto Apply lives on its own surface, so it can never overwrite hand-made work. */
  preview(style){if(!style){this.auto=null;this.redraw=true;return;}const S=lipSurface(this.client);S.fill(style,this.paint,style==='full'?1.100:1.050);setLight(S,this.light);this.auto=S;this.redraw=true;}
  /** The rim style changed: same paint, drawn again. */
  edge(){for(const S of[this.S,this.auto])if(S)S.dirty=[0,0,S.W-1,S.H-1];this.redraw=true;}
  undo(){const r=this.S.undo();this.redraw=true;this.on.change?.();return r;}redo(){const r=this.S.redo();this.redraw=true;this.on.change?.();return r;}clear(){this.S.clear();this.redraw=true;this.on.change?.();}
  frame(t){if(!this.w||!this.cam)return;if(this.qt&&t>this.qt&&this.drawing){sfx.quiet();this.qt=0;}if(this.drawing)this.paintQ();const S=this.S;if(!this.drawing&&S.tick())this.redraw=true;if(!this.drawing&&t-(this.dt||0)>240){this.dt=t;if(S.dry(.4))this.redraw=true;}
    const c=this.cam,g=this.to;if(Math.abs(c.z-g.z)>g.z*.002||Math.abs(c.x-g.x)>.1||Math.abs(c.y-g.y)>.1){for(const k of['x','y','z'])c[k]=lerp(c[k],g[k],.2);this.redraw=true;}
    if(!this.redraw&&!S.dirty)return;this.redraw=false;this.draw();}
  /** Everything behind the lipstick (photo, card, soft shadow) is drawn once per camera position and then reused. */
  still(w,h,cam,cv,card){const k=[w,h,cam.x,cam.y,cam.z,this.dpr,this.flat?this.S.W+'s':this.client.id].join();if(this.bgK===k&&this.bgS===this.S)return this.bg;const c=this.bg||(this.bg=document.createElement('canvas')),d=this.dpr;c.width=Math.round(w*d);c.height=Math.round(h*d);const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);this.scene(x,w,h,cam,this.flat?cv:null,card);this.bgK=k;this.bgS=this.S;return c;}
  /** One screen frame: the still layer, then only the paint. */
  live(x,w,h,cam,cv){const z=cam.z,S=this.S;x.drawImage(this.still(w,h,cam,cv,true),0,0,w,h);x.imageSmoothingEnabled=true;if(this.flat)x.drawImage(cv,w/2-cam.x*z,h/2-cam.y*z,S.W/S.scale*z,S.H/S.scale*z);else x.drawImage(cv,w/2+(ZONE.x-cam.x)*z,h/2+(ZONE.y-cam.y)*z,ZONE.w*z,ZONE.h*z);}
  scene(x,w,h,cam,cv,card=true){if(this.flat){const z=cam.z,g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#FFFBFA');g.addColorStop(1,'#F6DCE3');x.fillStyle=g;x.fillRect(0,0,w,h);x.save();x.shadowColor='rgba(120,60,80,.28)';x.shadowBlur=26;x.shadowOffsetY=12;x.imageSmoothingQuality='high';x.drawImage(cv,w/2-cam.x*z,h/2-cam.y*z,this.S.W/this.S.scale*z,this.S.H/this.S.scale*z);x.restore();}else{backdrop(x,w,h);drawFace(x,this.P,cv,cam,w,h,card);}}
  draw(){const x=this.x,d=this.dpr,w=this.w,h=this.h;x.setTransform(d,0,0,d,0,0);const top=this.auto||this.S,cur=top.render(false,null,this.drawing?0:7);if(top.dirty)this.redraw=true;const flip=f=>{x.save();if(this.mirror){x.translate(w,0);x.scale(-1,1);}f();x.restore();};
    if(this.cmp&&!this.bare)this.bare=this.S.bareCanvas();flip(()=>this.live(x,w,h,this.cam,this.cmp==='hold'?this.bare:cur));
    if(this.cmp==='split'){x.save();x.beginPath();x.rect(0,0,this.split*w,h);x.clip();flip(()=>this.live(x,w,h,this.cam,this.bare));x.restore();}
    lightOver(x,w,h,this.light);
    if(this.cmp==='split'){const X=this.split*w;x.fillStyle='#fff';x.shadowColor='#0004';x.shadowBlur=8;x.fillRect(X-1.500,0,3,h);x.beginPath();x.arc(X,h*.72,17,0,7);x.fill();x.shadowColor='transparent';x.strokeStyle='#B97791';x.lineWidth=2;x.beginPath();x.moveTo(X-4,h*.72-5);x.lineTo(X-9,h*.72);x.lineTo(X-4,h*.72+5);x.moveTo(X+4,h*.72-5);x.lineTo(X+9,h*.72);x.lineTo(X+4,h*.72+5);x.stroke();}
    if(this.hover&&!this.cmp&&!this.auto&&this.tool!=='hand')this.cursor(x,...this.hover);}
  /** The tool under the finger is drawn once, with its shadow, and then only moved. */
  cursor(x,px,py){const T=TOOLS[this.tool],r=Math.max(3,T.r*this.opt.size*(this.flat?this.k||2.300:1)*this.cam.z),q=this.dpr,key=[this.tool,r.toFixed(1),this.hex,this.paint?.g,q].join(),k=clamp(r/(this.tool==='doe'?9.500:13),.7,2.200),m=Math.max(r+8,30*k),X=m,Y=Math.max(m,112*k),W=X+Math.max(m,95*k),H=Y+m;
    if(this.cuK!==key){this.cuK=key;const c=this.cu=document.createElement('canvas');c.width=Math.ceil(W*q);c.height=Math.ceil(H*q);const y=c.getContext('2d');y.scale(q,q);this.tip(y,X,Y);}x.drawImage(this.cu,px-X,py-Y,W,H);}
  tip(x,px,py){const T=TOOLS[this.tool],r=Math.max(3,T.r*this.opt.size*(this.flat?this.k||2.300:1)*this.cam.z),c=this.hex,t=this.tool;x.save();if(!['doe','bullet'].includes(t)){x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=2;x.beginPath();x.arc(px,py,r,0,7);x.stroke();x.strokeStyle='rgba(82,62,72,.55)';x.lineWidth=1;x.stroke();}
    x.translate(px,py);x.rotate(.62);const k=clamp(r/(t==='doe'?9.500:13),.7,2.200);x.scale(k,k);x.globalAlpha=.96;x.shadowColor='rgba(70,40,54,.3)';x.shadowBlur=8;x.shadowOffsetX=5;x.shadowOffsetY=6;
    const rod=(y,w,l,a='#F9FAFC',b='#A9AEBC')=>{const g=x.createLinearGradient(-w/2,0,w/2,0);g.addColorStop(0,b);g.addColorStop(.35,a);g.addColorStop(1,b);x.fillStyle=g;x.beginPath();x.roundRect(-w/2,y-l,w,l,w*.25);x.fill();},tip=(f,col)=>{x.fillStyle=col;x.beginPath();f();x.fill();};
    const gl=this.paint?.g??.4,shine=(d,w)=>{x.shadowColor='transparent';x.strokeStyle=`rgba(255,255,255,${.12+.75*gl*gl})`;x.lineWidth=w;x.lineCap='round';x.stroke(new Path2D(d));},round=()=>{const g=x.createLinearGradient(-8,0,8,0);g.addColorStop(0,'rgba(60,10,25,.12)');g.addColorStop(.35,'rgba(255,255,255,.10)');g.addColorStop(1,'rgba(60,10,25,.14)');return g;};
    // both tools carry the real product: its colour, and as much shine as it has
    if(t==='bullet'){const d='M-8-26V-9C-8-3-3 2 3 1.500 7 1 8-3 8-8V-26z';rod(-24,20,12,'#FFF6E8','#C9A27C');rod(-34,24,46,'#FFF3F5','#D79DB0');x.fillStyle=c;x.fill(new Path2D(d));x.shadowColor='transparent';x.fillStyle=round();x.fill(new Path2D(d));x.fillStyle='rgba(255,255,255,.14)';x.fill(new Path2D('M-8-9C-8-3-3 2 3 1.500 7 1 8-3 8-8 4-14-4-14-8-9z'));shine('M-4.500-23V-12',1.800);}
    else if(t==='doe'){const d='M-4.600-15C-5.600-8-4-1-.5 1.200 2.800 1.600 5-3 4.800-9 4.600-13 3.600-17 2-18.500 0-19.500-3.600-18.500-4.600-15z';rod(-16,2.600,30,'#FFFFFF','#C9CDD8');rod(-44,15,58,'#FFF3F5','#D79DB0');rod(-44,15,5,'#FFFFFF','#BFC4D0');x.fillStyle=c;x.fill(new Path2D(d));x.shadowColor='transparent';x.fillStyle=round();x.fill(new Path2D(d));shine('M-1.800-14C-2.600-10-2-6-.8-3.500',1.500);}
    else if(t==='brush'){tip(()=>{x.moveTo(-4,-20);x.quadraticCurveTo(-6,-7,0,1);x.quadraticCurveTo(6,-7,4,-20);},c);rod(-18,8,12);rod(-29,6,70,'#FBE6EB','#B97791');}
    else if(t==='liner'){tip(()=>{x.moveTo(0,1);x.lineTo(-3.500,-9);x.lineTo(3.500,-9);},c);rod(-8,7,6,'#F0D9C4','#C9A88A');rod(-13,7,76,c,'#7A4A58');}
    else if(t==='blend'){tip(()=>x.ellipse(0,-9,10,12,0,0,7),'#E9CFC2');rod(-18,9,12);rod(-29,7,62,'#FBE6EB','#B97791');}
    else if(t==='swab'){tip(()=>x.ellipse(0,-6,5,8.500,0,0,7),'#FFFFFF');rod(-12,2.600,72,'#FFFFFF','#D9DCE5');}
    else if(t==='pad'){x.rotate(-.62);x.globalAlpha=.8;tip(()=>x.arc(0,0,13,0,7),'#FFFFFF');x.shadowColor='transparent';x.strokeStyle='#E4D3D8';x.lineWidth=1;x.beginPath();x.arc(0,0,10,0,7);x.stroke();}
    else{const s='#F2D2C2',g=x.createLinearGradient(-9,0,9,0);g.addColorStop(0,'#D9A894');g.addColorStop(.4,s);g.addColorStop(1,'#D9A894');x.fillStyle=g;x.beginPath();x.roundRect(-9,-74,18,80,9);x.fill();x.shadowColor='transparent';x.fillStyle='#F7C9CC';x.beginPath();x.roundRect(-5.500,-14,11,15,5);x.fill();}
    x.restore();}
  /** Clean picture without cursors, for the result page, albums and downloads. */
  shot(w,h,view='face',o={}){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),cam=view==='lips'?{x:MX,y:MY+4,z:Math.min(w/190,h/110)}:view==='close'?{x:400,y:600,z:Math.max(w/330,h/400)}:view==='whole'?{x:this.P.x+this.P.w/2,y:this.P.y+this.P.h/2,z:Math.min(w/this.P.w,h/this.P.h)*.95}:o.poster?{...cover(this.P,w,h),y:MY}:cover(this.P,w,h);this.scene(x,w,h,cam,o.bare?this.S.bareCanvas():(o.S||this.S).render(),view==='whole');lightOver(x,w,h,o.light||this.light);return c;}
}
/** Small stand-alone picture of a client wearing a product. */
const surf=new Map();
export function wearing(c,p,w,h,view='lips',o={}){let S=null;if(p){const k=c.id+view;S=surf.get(k);if(!S){S=lipSurface(c,view==='face'?1.5:1.8);setLight(S,'day');surf.set(k,S);if(surf.size>5)surf.delete(surf.keys().next().value);}S.clear(false);S.fill(o.style||'full',paintFor(p),o.amount||1.100);S.act=null;}
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const P=portrait(c),cam=view==='lips'?{x:MX,y:MY+4,z:Math.max(w/200,h/120)}:cover(P,w,h,o.y),x=cv.getContext('2d');
  // lift: raise the mouth to this share of the height and let the neck fade into the page colour
  if(o.lift)cam.y=MY+h*(.5-o.lift)/cam.z;drawFace(x,P,S?.render(),cam,w,h);if(o.lift){const b=h/2+(P.y+P.h-cam.y)*cam.z,g=x.createLinearGradient(0,b-h*.2,0,b-1);g.addColorStop(0,'#FCE8EE00');g.addColorStop(1,'#FCE8EE');x.fillStyle=g;x.fillRect(0,b-h*.2,w,h);}
  return Object.assign(cv,{measure:t=>S.measure(o.style||'full',t)});}
