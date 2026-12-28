// Sculpted bare-lip samples for the swatch studio (clients use real portraits, see photo.js).
// The skin is lit per pixel from a height field.
import{LipGeo,MX,MY}from'../core/lips.js';
import{Surface,vnoise}from'./surface.js';
import{hexToLin,clamp,lerp,smooth}from'../core/color.js';
const ZONE={x:282,y:574,w:236,h:172};import{catchLight}from'./gloss.js';
export function faceWidth(c,y){const F=c.face,cy=472;if(y<cy){const t=(cy-y)/(cy-150);return t>=1?0:F.w*Math.pow(1-Math.pow(t,2.2),.52);}const t=(y-cy)/(F0(c)-cy);return t>=1?0:F.w*Math.pow(1-Math.pow(t,2.35),F.jaw*.90);}
function bumps(c){const N=c.nose,ny=580+N.len,nw=N.w,ch=F=>F,l=c.lips,b=[
[400,300,120,85,9],[330,412,46,15,6],[470,412,46,15,6],[312,462,42,25,-13],[488,462,42,25,-13],[360,458,15,24,-11],[440,458,15,24,-11],[312,464,29,16,10],[488,464,29,16,10],[312,489,34,7,2.6],[488,489,34,7,2.6],
[400,470,13,58,19],[400,535,17,38,13],[400,ny-4,19,16,21],[400-nw,ny+4,10.5,11,12],[400+nw,ny+4,10.5,11,12],[400-nw-12,ny+5,5,13,-5],[400+nw+12,ny+5,5,13,-5],[400,ny+25,26,8,-7],
[400,ny+42,5.5,15,-3.4],[390,ny+42,4,15,2.2],[410,ny+42,4,15,2.2],[300,548,50,42,12*c.face.cheek],[500,548,50,42,12*c.face.cheek],[400,656,82,46,12],[MX-l.hw-8,MY+3,8,12,-4.5],[MX+l.hw+8,MY+3,8,12,-4.5],
[400,MY+l.lo+13,32,8,-7.5],[400,F0(c)-28,40,24,14],[330,620,10,34,-2.2],[470,620,10,34,-2.2],[238,560,30,70,-5],[562,560,30,70,-5]];return b;}
const F0=c=>c.face.chin-14;
/** Sample geometry, albedo and lighting over a rectangle at `scale` pixels per unit. */
export function buildField(c,X0,Y0,wu,hu,scale,forLips=true){
  const W=Math.round(wu*scale),H=Math.round(hu*scale),n=W*H,z=new Float32Array(n),lip=new LipGeo(c.lips),B=bumps(c),alb=new Float32Array(n*3),light=new Float32Array(n*3),spec=new Float32Array(n),nx=new Float32Array(n),ny=new Float32Array(n),wr=new Float32Array(n),wx=new Float32Array(n),mask=new Float32Array(n),block=new Float32Array(n),alpha=new Float32Array(n),U=new Float32Array(n),V=new Float32Array(n),E=new Float32Array(n).fill(-99),part=new Uint8Array(n);
  const GX=B.map(b=>Float32Array.from({length:W},(_,i)=>Math.exp(-(((X0+(i+.5)/scale-b[0])/b[2])**2)/2)*b[4])),GY=B.map(b=>Float32Array.from({length:H},(_,j)=>Math.exp(-(((Y0+(j+.5)/scale-b[1])/b[3])**2)/2)));
  const skin=hexToLin(c.skin),deep=(skin[0]+skin[1]+skin[2])/3,lipc=hexToLin(c.lip[0]),rim=c.lip[1],o={},l=c.lips,lx0=MX-l.hw*1.35,lx1=MX+l.hw*1.35,ly0=MY-l.up-16,ly1=MY+l.lo+16,rosy=hexToLin(deep<.35?'#A84A3C':'#E8828A');
  for(let j=0;j<H;j++){const y=Y0+(j+.5)/scale,fw=faceWidth(c,y);const act=[];for(let k=0;k<B.length;k++)if(Math.abs(GY[k][j]*B[k][4])>.02)act.push(k);
    for(let i=0;i<W;i++){const q=j*W+i,x=X0+(i+.5)/scale,dx=Math.abs(x-400),d=fw>0?dx/fw:9;if(d>=1.02){z[q]=0;continue;}alpha[q]=clamp((fw-dx)*scale*.8);const dd=Math.min(1,d);let h=132*Math.pow(1-Math.pow(dd,2.7),.60)-46*((y-480)/290)**2-(y>640?58*((y-640)/(F0(c)-640))**3.2:0);
      for(const k of act)h+=GX[k][i]*GY[k][j];
      if(x>lx0&&x<lx1&&y>ly0&&y<ly1){lip.at(x,y,o);U[q]=o.u;V[q]=o.v;E[q]=o.e;part[q]=o.part;const a=Math.min(1,Math.abs(o.u)),env=Math.pow(1-a*a,.55);
        if(o.part===1)h+=(l.up*.46)*Math.sin(Math.PI*Math.pow(o.v,.78)*.86)*env*(1+.16*Math.exp(-((a/.16)**2)));else if(o.part===2)h+=(l.lo*.50)*Math.pow(Math.sin(Math.PI*Math.pow(o.v,.88)*.90),.9)*env*(1-.10*Math.exp(-((a/.13)**2)));
        mask[q]=clamp(o.e*scale*.75+.5);if(o.part===3)block[q]=1;}
      z[q]=h;}}
  const Lx=-.34,Ly=-.50,Lz=.80,W1=scale;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const q=j*W+i;if(alpha[q]<=0)continue;const x=X0+(i+.5)/scale,y=Y0+(j+.5)/scale,l_=i&&alpha[q-1]>0?q-1:q,r_=i<W-1&&alpha[q+1]>0?q+1:q,u_=j&&alpha[q-W]>0?q-W:q,d_=j<H-1&&alpha[q+W]>0?q+W:q;
    let gx=(z[r_]-z[l_])/Math.max(1,r_-l_)*W1,gy=(z[d_]-z[u_])/Math.max(1,(d_-u_)/W)*W1;gx=clamp(gx,-2.4,2.4);gy=clamp(gy,-2.4,2.4);const il=1/Math.sqrt(gx*gx*.72+gy*gy*.72+1),NX=-gx*.85*il,NY=-gy*.85*il,NZ=il;nx[q]=NX;ny[q]=NY;
    const inl=mask[q],nd=NX*Lx+NY*Ly+NZ*Lz,k=smooth(-.35,.98,nd);
    // albedo
    const cheek=Math.exp(-(((x-(x<400?292:508))/50)**2+((y-558)/36)**2)/1.6)*.24,nose=Math.exp(-(((x-400)/22)**2+((y-578)/16)**2))*.14,lid=Math.exp(-(((x-(x<400?312:488))/44)**2+((y-450)/20)**2))*.13,chin=Math.exp(-(((x-400)/46)**2+((y-F0(c)+26)/22)**2))*.06,red=cheek+nose+lid+chin;
    const pore=(vnoise(x*1.9,y*1.9)-.5)*.035+(vnoise(x*.03,y*.03)-.5)*.03+(scale>2?(vnoise(x*4.2,y*4.2)-.5)*.03:0);let a0=lerp(skin[0],rosy[0]*(.55+skin[0]*.5),red)*(1+pore*.7),a1=lerp(skin[1],rosy[1]*(.5+skin[1]*.6),red)*(1+pore),a2=lerp(skin[2],rosy[2]*(.5+skin[2]*.6),red)*(1+pore);
    let ao=1;ao-=.20*Math.exp(-(((x-400)/24)**2+((y-(604+c.nose.len))/6)**2));ao-=.16*Math.exp(-(((x-400)/36)**2+((y-MY-l.lo-9)/7)**2));for(const s of[-1,1])ao-=.12*Math.exp(-(((x-MX-s*(l.hw+3))/8)**2+((y-MY+l.curve)/6)**2));
    let m0=lerp(.66,1.035,k),m1=lerp(.47,1.03,k),m2=lerp(.42,1.02,k);if(deep<.3){m0=lerp(.52,1.12,k);m1=lerp(.42,1.12,k);m2=lerp(.40,1.12,k);}
    const hx=NX-Lx*.55,hy=NY-Ly*.60;spec[q]=Math.exp(-(hx*hx+hy*hy)*15)*(deep<.3?.075:.045)*(1-inl)+Math.exp(-((x-400)**2/30+(y-(568+c.nose.len))**2/60))*.05*(1-inl);
    if(E[q]>-16){const o2={u:U[q],v:V[q],part:part[q],e:E[q]},soft=l.soft*6+.8,t=clamp(smooth(-soft*.55,soft,E[q]))*lerp(1,.35,smooth(.86,1.0,Math.abs(U[q]))),u=U[q],v=V[q];
      const s1=vnoise(u*l.hw*.62+Math.sin(v*3)*1.2+ (part[q]===2?40:0),v*1.6+3),s2=vnoise(u*l.hw*1.25+9,v*2.6),w=(s1-.5)*1.2+(s2-.5)*.7,e=.35/l.hw,s1b=vnoise((u+e)*l.hw*.62+Math.sin(v*3)*1.2+(part[q]===2?40:0),v*1.6+3),s2b=vnoise((u+e)*l.hw*1.25+9,v*2.6),fade=clamp(E[q]/3.5)*(1-.5*smooth(.75,1,Math.abs(u)));
      wr[q]=w*fade;wx[q]=-((s1b-s1)*1.2+(s2b-s2)*.7)/.35*fade*1.1;
      const dk=rim*(smooth(7,0,E[q])*.55+smooth(.6,1,Math.abs(u))*.3+smooth(.75,1,v)*.25),L0=lipc[0]*(1-dk*.62),L1=lipc[1]*(1-dk*.60),L2=lipc[2]*(1-dk*.44);
      if(part[q]!==3){a0=lerp(a0,L0*(1+w*.10*fade),t);a1=lerp(a1,L1*(1+w*.13*fade),t);a2=lerp(a2,L2*(1+w*.12*fade),t);
        if(part[q]){const lit=1+w*.10*fade,dm=v<1?(1-v)*(part[q]===1?l.up:l.lo):0,crease=1-.52*Math.exp(-dm/1.7)*(1-smooth(.96,1.02,Math.abs(u))*.6)-(part[q]===1?.08*v:0);const kk=smooth(-.45,.95,nd);m0=lerp(m0,lerp(.60,1.10,kk)*lit*crease,t);m1=lerp(m1,lerp(.52,1.09,kk)*lit*crease,t);m2=lerp(m2,lerp(.52,1.08,kk)*lit*crease,t);
          spec[q]=lerp(spec[q],Math.exp(-(hx*hx+hy*hy)*11)*.045*(1+w),t);}
        else ao-=.07*Math.exp(-(E[q]*E[q])/9)*(y>MY?1:.2);
        if(part[q]===0&&y<MY)spec[q]+=Math.exp(-((E[q]+2.2)**2)/2.2)*.022;}
      else{const a=Math.abs(u),gy2=(y-(MY-l.gap*.5))/Math.max(1,l.gap*1.6),teeth=l.gap>2.6?smooth(1.1,.6,a/.52)*smooth(1.15,.5,gy2):0;a0=lerp(.055,.70,teeth);a1=lerp(.012,.63,teeth);a2=lerp(.014,.55,teeth);const tl=1-.35*Math.pow(Math.abs(((u*l.hw/8.2)%1+1)%1-.5)*2,8);m0=m1=m2=lerp(.9,.92*tl,teeth);spec[q]=0;ao=1;}}
    const edge=smooth(1,.80,Math.abs(x-400)/Math.max(1,faceWidth(c,y)));ao*=lerp(.90,1,edge);
    alb[q*3]=a0;alb[q*3+1]=a1;alb[q*3+2]=a2;light[q*3]=m0*ao;light[q*3+1]=m1*ao;light[q*3+2]=m2*ao;}
  return{W,H,scale,x0:X0,y0:Y0,alb,light,spec,nx,ny,wr,wx,mask,block,alpha,U,V,E,part,lips:true};}
export function lipSurface(c,scale=2.5){const g=buildField(c,ZONE.x,ZONE.y,ZONE.w,ZONE.h,scale),f=9*scale;for(let j=0;j<g.H;j++)for(let i=0;i<g.W;i++){const e=Math.min(i,j,g.W-1-i,g.H-1-j)/f;if(e<1)g.alpha[j*g.W+i]*=clamp(e);}return new Surface(catchLight(g,Float32Array.from(g.spec,(s,i)=>g.alb[i*3+1]*g.light[i*3+1]+s)));}
