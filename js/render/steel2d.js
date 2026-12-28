// The same plate drawn with plain Canvas 2D, for browsers without WebGL2 (or when the graphics card gives up).
// Same inputs as steel.js: colour, transparency and height come from the simulation, only the lighting is simpler.
import{clamp}from'../core/color.js';import{bands}from'./glitter.js';
const Q=2; // picture pixels per cell
const lin=new Float32Array(256).map((_,i)=>(i/255)**2),gam=new Uint8ClampedArray(1025).map((_,i)=>255*Math.pow(i/1024,1/2.2));
const G=v=>gam[v<=0?0:v>=1?1024:v*1024|0];
export class Steel2D{
  constructor(canvas,pal){this.cv=canvas;this.x=canvas.getContext('2d');if(!this.x)throw new Error('canvas');this.kind='2d';this.setPalette(pal);}
  setPalette(p){this.pal=p;const W=p.W*Q,H=p.H*Q,mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c;};this.base=mk();this.top=mk();this.steel=new Float32Array(W*H);const x=this.base.getContext('2d'),im=x.createImageData(W,H);
    let row=.5;for(let j=0;j<H;j++){row=row*.5+Math.random()*.5;for(let i=0;i<W;i++){const u=i/H,v=j/H,d=u*.72+v*.55,b=(.80+.10*Math.sin(d*4.1+.7)+.07*Math.sin(d*9.3+2)+.03*Math.sin(u*3-v*5)+(row-.5)*.03+(Math.random()-.5)*.012)*.93,k=j*W+i;this.steel[k]=b;const g=G(b);im.data[k*4]=g;im.data[k*4+1]=g;im.data[k*4+2]=g;im.data[k*4+3]=255;}}
    x.putImageData(im,0,0);x.strokeStyle='#ffffffb0';x.lineWidth=5;x.beginPath();x.roundRect(2.5,2.5,W-5,H-5,38);x.stroke();x.strokeStyle='#6f737c66';x.lineWidth=1.5;x.beginPath();x.roundRect(6,6,W-12,H-12,35);x.stroke();
    p.dirty=[0,0,p.W-1,p.H-1];p.T2.fill(255);p.sig.fill(-1);p.shade();this.paint([0,0,p.W-1,p.H-1]);}
  paint([x0,y0,x1,y1]){const p=this.pal,W=p.W,H=p.H,M=p.mat,R=p.R0,T=p.T2;x0=Math.max(0,x0-4);y0=Math.max(0,y0-4);x1=Math.min(W-1,x1+4);y1=Math.min(H-1,y1+4);const w=(x1-x0+1)*Q,h=(y1-y0+1)*Q,im=this.top.getContext('2d').createImageData(w,h),D=im.data,SW=W*Q;
    // smoothed height, so ridges look like cream and not like steps
    const sw=x1-x0+3,sh=y1-y0+3,S=new Float32Array(sw*sh);for(let j=0;j<sh;j++)for(let i=0;i<sw;i++){const cx=Math.min(W-1,Math.max(0,x0-1+i)),cy=Math.min(H-1,Math.max(0,y0-1+j)),a=(X,Y)=>M[(Math.min(H-1,Math.max(0,Y))*W+Math.min(W-1,Math.max(0,X)))*4];S[j*sw+i]=(a(cx,cy)*4+(a(cx-1,cy)+a(cx+1,cy)+a(cx,cy-1)+a(cx,cy+1))*2+a(cx-1,cy-1)+a(cx+1,cy-1)+a(cx-1,cy+1)+a(cx+1,cy+1))/16;}
    const ht=(u,v)=>{const a=u|0,b=v|0,f=u-a,g=v-b,k=b*sw+a;return(S[k]*(1-f)+S[k+1]*f)*(1-g)+(S[k+sw]*(1-f)+S[k+sw+1]*f)*g;};
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=clamp(i/Q+.75,0,sw-1.001),v=clamp(j/Q+.75,0,sh-1.001),H0=ht(u,v),o=(j*w+i)*4,cx=x0+(i/Q|0),cy=y0+(j/Q|0),c=(cy*W+cx)*4;
      if(H0<.02){const sd=ht(Math.max(0,u-1.4),Math.max(0,v-1.9))-H0;if(sd>.4){D[o]=60;D[o+1]=42;D[o+2]=52;D[o+3]=Math.min(70,sd*22);}continue;}
      const gx=(ht(Math.min(sw-1.001,u+.6),v)-ht(Math.max(0,u-.6),v))/1.2*.62,gy=(ht(u,Math.min(sh-1.001,v+.6))-ht(u,Math.max(0,v-.6)))/1.2*.62,il=1/Math.sqrt(gx*gx+gy*gy+1),nx=-gx*il,ny=-gy*il,g=M[c+1],st=this.steel[(cy*Q)*SW+cx*Q];
      let mir=1,pe=0;if(p.fxA){const A=p.fxA[c+3]/255,B=p.fxA[c+2]/255;if(A>.02)mir=1+A*.8*(bands(ny*1.15+nx*.55+Math.sin(cx*.06+cy*.035+Math.sin(cy*.04)*1.5)*.5)*1.2-1);if(B>.02)pe=B*.22*(.6+.4*Math.sin(cx*.05+cy*.07));}
      const df=mir*Math.max(.62,1+(.9-.25*g)*(nx*-.46+ny*-.62+il*.64-.64)),rx=nx*il*2,ry=ny*il*2,e=.1+(1-g)*.5,sp=(Math.exp(-(((rx+.27)/(.13+e))**2+((ry+.3)/(.09+e))**2)*1.6)+.35*Math.exp(-(((rx-.05)/.4)**2+((ry-.5)/(.05+e*.5))**2)))*(.03+.85*g*g)*(1-.8*Math.max(0,-M[c+3]));
      for(let k=0;k<3;k++)D[o+k]=G(lin[R[c+k]]*df+lin[T[c+k]]*st*(.92+.3*(1-il))+sp+pe*(.4+.6*(p.fxB?p.fxB[c+k]/255:1)));D[o+3]=255*clamp((H0-.02)/.16);}
    this.top.getContext('2d').putImageData(im,x0*Q,y0*Q);}
  draw(view,time=0,tint=[1,1,1]){const p=this.pal,d=p.shade();if(d)this.paint(d);const x=this.x,[ox,oy,s]=view,w=p.W*s,h=p.H*s;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,this.cv.width,this.cv.height);x.save();x.shadowColor='rgba(92,56,71,.36)';x.shadowBlur=14*s;x.shadowOffsetX=3*s;x.shadowOffsetY=6*s;x.fillStyle='#ccc';x.beginPath();x.roundRect(ox,oy,w,h,20*s);x.fill();x.shadowColor='transparent';x.clip();x.imageSmoothingQuality='high';x.drawImage(this.base,ox,oy,w,h);x.drawImage(this.top,ox,oy,w,h);
    for(const f of p.flakes){const c=((f.y|0)*p.W+(f.x|0))*4;if(!(p.mat[c]>.02))continue;const g=Math.exp(-4*(1-Math.cos(f.p*3+time*.6))*Math.sqrt(f.p*7.31%1)),r=(f.k===1?1.2+2.2*f.s:f.k?.5+f.s:.25+.3*f.s)*s,q=f.k===4?[0,2.09,4.18].map(z=>.36+.64*(.5+.5*Math.cos(f.p*5+f.x*.05+time*1.6+z))):f.c;x.globalAlpha=(f.k===1?.4+.45*g:.18+.75*g)*(.5+.5*p.mat[c+1]);x.fillStyle=`rgb(${q.map(v=>Math.min(255,255*Math.pow(v*(.3+g),1/2.2))|0).join()})`;const X=ox+(f.x+.5)*s,Y=oy+(f.y+.5)*s,u=Math.cos(f.p)*r,w=Math.sin(f.p)*r;x.beginPath();x.moveTo(X-u,Y-w);x.lineTo(X+w*.6,Y-u*.7);x.lineTo(X+u*.9,Y+w);x.lineTo(X-w*.8,Y+u*.6);x.fill();}x.globalAlpha=1;
    if(tint.some(v=>v<.99||v>1.01)){const m=Math.max(...tint);x.globalCompositeOperation='multiply';x.fillStyle=`rgb(${tint.map(v=>Math.round(255*Math.pow(v/m,1/2.2))).join()})`;x.fillRect(ox,oy,w,h);}x.restore();}
  free(){}
}
