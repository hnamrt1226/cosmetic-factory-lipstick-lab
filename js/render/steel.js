// WebGL2 renderer: brushed steel plate + cosmetics lit from their real height map.
const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS=`#version 300 es
precision highp float;uniform vec2 res,dim;uniform vec3 view;uniform vec3 tint;uniform float spk;
uniform sampler2D uR,uT,uM,uA,uB;uniform float fxOn,tl;out vec4 O;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec4 bs(sampler2D t,vec2 p){p-=.5;vec2 i=floor(p),f=p-i,f2=f*f,f3=f2*f;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;
 vec2 g0=w0+w1,g1=w2+w3,a=(i-.5+w1/g0+.0)+0.,b=(i+1.5+w3/g1);a+=vec2(0.);a=i+vec2(-1.)+w1/g0+.5;b=i+vec2(1.)+w3/g1+.5;
 return (texture(t,vec2(a.x,a.y)/dim)*g0.x+texture(t,vec2(b.x,a.y)/dim)*g1.x)*g0.y+(texture(t,vec2(a.x,b.y)/dim)*g0.x+texture(t,vec2(b.x,b.y)/dim)*g1.x)*g1.y;}
float H(vec2 p){return bs(uM,p).x;}
float H1(vec2 p){return texture(uM,p/dim).x;}
float box(vec2 r,vec2 c,vec2 s,float e){vec2 d=abs(r-c)-s;return smoothstep(e,-e,max(d.x,d.y));}
float env(vec2 r,float ro){float e=.03+ro*.6;return box(r,vec2(-.27,-.30),vec2(.13,.085),e)+.6*box(r,vec2(.24,-.42),vec2(.055,.16),e)+.35*box(r,vec2(.05,.52),vec2(.34,.035),e+.03)+.25*box(r,vec2(-.62,-.7),vec2(.3,.2),e+.1)+.10*smoothstep(.4,-.9,r.y);}
vec3 steel(vec2 p){vec2 q=p/dim.y;float d=q.x*.72+q.y*.55;float b=.80+.10*sin(d*4.1+.7)+.07*sin(d*9.3+2.)+.03*sin(q.x*3.-q.y*5.);
 b+=(vn(vec2(p.x*.05,p.y*3.1))-.5)*.022+(h21(floor(p*2.5))-.5)*.008;return vec3(b*.985,b*.99,b*1.0)*.93;}
void main(){vec2 fc=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),p=(fc-view.xy)/view.z;
 vec2 c=dim*.5,d2=abs(p-c)-(c-20.);float sd=length(max(d2,0.))+min(max(d2.x,d2.y),0.)-20.,px=1./view.z;
 float sh=exp(-max(sd-0.,0.)*.09)*.0;vec2 pp=p-vec2(3.,6.);vec2 e2=abs(pp-c)-(c-20.);float s2=length(max(e2,0.))+min(max(e2.x,e2.y),0.)-20.;sh=.34*smoothstep(16.,-4.,s2);
 float in_=smoothstep(px,-px,sd);
 if(in_<.002){O=vec4(vec3(.36,.22,.28)*sh,sh);return;}
 vec3 st=steel(p);
 // polished edge of the plate
 vec2 en=normalize(vec2(sd-0.)+1e-5+ (p-c)/c);float bev=smoothstep(-3.6,-.6,sd);vec2 dn=normalize(sign(p-c)*max(d2,0.)+1e-4*(p-c)+ (d2.x>d2.y?vec2(sign(p.x-c.x),0.):vec2(0.,sign(p.y-c.y)))*step(max(d2.x,d2.y),0.)+1e-5);
 float el=dot(dn,vec2(-.55,-.83));st=mix(st,vec3(.70+.30*el),bev*.75);st*=1.-.25*smoothstep(-1.1,0.,sd);
 vec4 M=bs(uM,p);float h=M.x;vec3 L=normalize(vec3(-.46,-.62,.64));
 float occ=0.;for(int k=1;k<=4;k++){float t=float(k)*1.7;occ=max(occ,(H1(p+L.xy*t)-h-t*.42)*.5);}occ=clamp(occ,0.,1.);
 vec3 col=st*(1.-.42*occ);
 if(h>.01){
  vec4 R=texture(uR,p/dim),T=texture(uT,p/dim);vec3 r0=R.rgb*R.rgb,t2=T.rgb*T.rgb;float gr=R.a,dry=T.a,g=clamp(M.y,0.,1.),fo=M.z,ela=max(0.,M.w),lq=max(0.,-M.w);
  float e=.55;vec2 gd=vec2(H(p+vec2(e,0))-H(p-vec2(e,0)),H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e);
  float cov=smoothstep(.02,.34,h);
  float nz=vn(p*3.3)*.6+vn(p*7.1)*.4-.5;vec2 nb=vec2(vn(p*3.3+vec2(.35,0))-vn(p*3.3-vec2(.35,0)),vn(p*3.3+vec2(0,.35))-vn(p*3.3-vec2(0,.35)));
  gd*=1.-.45*lq;gd+=nb*(gr*.16*(1.-lq)+dry*.7)*cov;
  if(fo>.03){vec2 q=p*1.15;float a=vn(q+7.)-vn(q+7.2);gd+=vec2(vn(q+vec2(.3,0))-vn(q-vec2(.3,0)),vn(q+vec2(0,.3))-vn(q-vec2(0,.3)))*fo*1.1;}
  vec3 n=normalize(vec3(-gd*.66,1.));
  float op=1.-dot(t2,vec3(.333));
  float df=1.+(.95-.25*g)*(dot(n,L)-L.z);df*=1.-.22*occ;df=clamp(df,.62,1.30);
  vec3 body=r0*df;
  // light travelling through clear material gathers on the far side
  float rim=max(0.,dot(normalize(n.xy+1e-5),-L.xy))*length(n.xy);
  vec3 thr=t2*st*(.90+.55*rim*(1.-op)+ela*.1);
  vec3 f=body+thr*(1.-.2*occ)+ (r0+t2*.35)*rim*(1.-op)*.35;
  f*=1.+dry*(vn(p*5.)-.5)*.55+gr*nz*.04;
  vec3 rr=reflect(vec3(0,0,-1),n);float ro=1.-g;float sp=env(rr.xy,ro)*mix(.045,1.05,g*g)*(1.-dry);
  // a thin liquid has no hard white lines: only a wide pale sheen, and a slightly deeper edge where it is held by its own skin
  sp=mix(sp,.05*smoothstep(.35,-.75,rr.y+rr.x*.4)+.10*env(rr.xy,.75)+.10*clamp(rim,0.,.5)+.55*max(0.,dot(n,L)-L.z),lq);f*=1.-lq*.13*smoothstep(.9,.25,h)*smoothstep(.1,.45,length(gd));float fr=.55+.45*pow(1.-n.z,2.);
  sp+=mix(.10,.02,g)*max(0.,dot(n,normalize(L+vec3(0,0,1))))*0.6;
  if(fxOn>.5){vec4 A=texture(uA,p/dim),B=texture(uB,p/dim);float mu=B.a;if(max(max(A.r,A.g),max(max(A.b,A.a),mu))>.02){vec3 tn=B.rgb*B.rgb;vec2 q=p*.034,wv=vec2(vn(q+3.),vn(q*1.2+19.))-.5;float fl=vn(vec2(dot(p,vec2(.052,.03)),dot(p,vec2(-.03,.016)))+wv*1.0);
   // mirror: dark and bright bands of a bright room, bent by the relief and by the slow folds of the metal
   if(A.a>.01){float hh=n.y*1.15+n.x*.55+(fl-.5)*1.05+(p.y/dim.y-.5)*.35+sin(tl)*.03;float bd=.52+.95*exp(-pow((hh+.28)/.20,2.))+.42*exp(-pow((hh-.46)/.15,2.))-.22*exp(-pow((hh-.08)/.17,2.));
    f=mix(f,(f*.50+(f*.5+.5)*tn*.42)*bd*1.2+max(0.,bd-1.)*.22*(.4+.6*tn),.78*A.a);sp*=1.-.6*A.a;}
   // pearl: light from inside, soft as satin, a breath of rose where it turns away
   if(A.b>.01){float s=.16+.62*exp(-dot(n.xy+vec2(.16,.22),n.xy+vec2(.16,.22))*2.)*(.55+.55*smoothstep(.0,1.,fl));f+=(1.-min(f,1.))*((.42*tn+.58)*s*.50+vec3(.95,.72,.9)*.14*dot(n.xy,n.xy))*A.b;sp*=1.-.4*A.b;}
   // aurora: the veil of a thin film
   if(mu>.01){float ph=dot(p,vec2(.05,-.034))+n.x*2.6+n.y*2.+wv.x*5.+tl;f+=(1.-min(f,1.))*vec3(.54+.36*cos(ph),.41-.21*cos(ph),.95)*mu*.15;}
   // star dust: what is too fine to see as grains is a silky wash of its colour
   if(A.r>.01){float g1=h21(floor(p*2.4));f+=(1.-min(f,1.))*tn*A.r*(.10+.16*step(.86,g1)*(.4+.6*h21(floor(p*2.4)+7.)));}
   if(A.g>.01)f+=(1.-min(f,1.))*tn*A.g*.05;}}
  f+=sp*fr*spk*vec3(1.);
  col=mix(col,f,cov);}
 col*=tint;col=pow(clamp(col,0.,1.),vec3(1./2.2));
 O=vec4(col*in_+vec3(.36,.22,.28)*sh*(1.-in_),in_+sh*(1.-in_));}`;
// Grains: a = place, size, turn; b = colour, kind (0 dust, 1 crystal, 4 aurora).
const VP=`#version 300 es
in vec4 a;in vec4 b;uniform vec2 res,dim;uniform vec3 view;uniform float time;uniform sampler2D uM;out vec4 v;flat out vec4 k;
void main(){vec2 p=a.xy,q=(p*view.z+view.xy)/res*2.-1.;gl_Position=vec4(q.x,-q.y,0,1);vec4 m=texture(uM,p/dim),mx=texture(uM,(p+vec2(1.2,0))/dim),my=texture(uM,(p+vec2(0,1.2))/dim);
 vec2 n=vec2(m.x-mx.x,m.x-my.x)*.42;float l=sqrt(fract(a.w*7.31)),t=a.w*3.+time*.6;vec2 w=vec2(cos(t),sin(t))*l;vec2 u=n+w*.9+vec2(.2,.3);float g=exp(-dot(u,u)*(b.w<.5?4.:b.w<2.?3.4:2.4));
 float sz=b.w<.5?.55+.75*a.z:b.w<2.?2.5+4.2*a.z:.9+2.1*a.z;gl_PointSize=max(1.4,sz*view.z);
 float on=smoothstep(.03,.3,m.x)*mix(.55,1.,m.y);vec3 c=b.rgb;if(b.w>2.){float q=cos(a.w*5.+n.x*5.+n.y*4.+p.x*.05+time*1.6);c=vec3(.55+.45*q,.62-.36*q,.95);}v=vec4(c,on);k=vec4(b.w,g,a.w,sz*view.z);}`;
const FP=`#version 300 es
precision highp float;in vec4 v;flat in vec4 k;out vec4 O;void main(){vec2 p=gl_PointCoord*2.-1.;float c=cos(k.z*2.3),s=sin(k.z*2.3);p=mat2(c,-s,s,c)*p;float aa=2./k.w,g=k.y;
 if(k.x<.5){float d=length(p*vec2(1.,1.25));float a=smoothstep(1.,1.-max(aa,.35),d)*v.a;vec3 q=v.rgb*(.55+.95*g)+g*g*.35;a*=.34+.66*g;O=vec4(pow(min(q,1.),vec3(1./2.2))*a,a);return;}
 // a broken plate: straight sides, two facets that catch the light one after the other, thin enough to see through
 float e=fract(k.z*3.7)*.3,d=max(max(abs(p.x)*(.98+e)+p.y*.34,-p.x*.46-p.y*(1.2-e)),max(p.y*(1.34-e)-p.x*.2,p.x*.72-p.y*.76));float a=smoothstep(.86,.86-max(aa*1.4,.04),d)*v.a;if(a<.01)discard;
 float side=smoothstep(-aa,aa,p.x*.8+p.y*.55-.12),f=mix(g,g*.30+.10,side)*(.82+.3*p.y*(1.-side)),rim=smoothstep(.62,.84,d);
 if(k.x<2.){vec3 q=v.rgb*(.34+1.0*f)+f*f*.18+rim*.10*v.rgb;a*=.62+.34*f;O=vec4(pow(min(q,1.),vec3(1./2.2))*a,a);}
 else{vec3 q=v.rgb*(.55+.95*f)+f*f*.12;a*=.40+.56*f;O=vec4(pow(min(q,1.),vec3(1./2.2))*a,a);}}`;
export class SteelRenderer{
  constructor(canvas,pal){this.cv=canvas;const gl=this.gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});if(!gl)throw new Error('webgl2');
    this.kind='gl';canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true;this.onlost?.();});canvas.addEventListener('webglcontextrestored',()=>{try{this.init();this.setPalette(this.pal);this.lost=false;this.onrestore?.();}catch{}});this.init();this.setPalette(pal);}
  init(){const gl=this.gl,mk=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(o));gl.attachShader(p,o);}gl.linkProgram(p);const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name);}return{p,u};};
    this.A=mk(VS,FS);this.B=mk(VP,FP);this.vao=gl.createVertexArray();this.vb=gl.createVertexArray();this.buf=gl.createBuffer();gl.bindVertexArray(this.vb);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);
    for(const[n,o]of[['a',0],['b',16]]){const l=gl.getAttribLocation(this.B.p,n);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,o);}}gl.bindVertexArray(null);}
  setPalette(p){this.pal=p;this.key=null;this.fxOn=!!p.fxA;const gl=this.gl;for(const t of this.tx||[])gl.deleteTexture(t);this.tx=[0,1,2,3,4].map(i=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
      const by=i!==2,z=i>2;gl.texImage2D(gl.TEXTURE_2D,0,by?gl.RGBA8:gl.RGBA16F,z&&!p.fxA?1:p.W,z&&!p.fxA?1:p.H,0,gl.RGBA,by?gl.UNSIGNED_BYTE:gl.FLOAT,null);return t;});p.dirty=[0,0,p.W-1,p.H-1];p.T2.fill(255);p.sig.fill(-1);p.shade();this.upload([0,0,p.W-1,p.H-1]);}
  upload(d){const gl=this.gl,p=this.pal,[x0,y0,x1,y1]=d;gl.pixelStorei(gl.UNPACK_ROW_LENGTH,p.W);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,x0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,y0);
    if(p.fxA&&!this.fxOn){this.fxOn=true;for(const i of[3,4]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,this.tx[i]);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,p.W,p.H,0,gl.RGBA,gl.UNSIGNED_BYTE,i===3?p.fxA:p.fxB);}gl.pixelStorei(gl.UNPACK_ROW_LENGTH,p.W);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,x0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,y0);}
    [p.R0,p.T2,p.mat,...(p.fxA?[p.fxA,p.fxB]:[])].forEach((a,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,this.tx[i]);gl.texSubImage2D(gl.TEXTURE_2D,0,x0,y0,x1-x0+1,y1-y0+1,gl.RGBA,i!==2?gl.UNSIGNED_BYTE:gl.FLOAT,a);});}
  free(){this.onlost=this.onrestore=null;this.gl.getExtension('WEBGL_lose_context')?.loseContext();}
  /** Part of the canvas that has to be drawn again, in device pixels from the bottom left: only where the plate changed, or where glitter twinkles. */
  part(d,view,F){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;if(d)[x0,y0,x1,y1]=d;for(const f of F){if(f.x<x0)x0=f.x;if(f.x>x1)x1=f.x;if(f.y<y0)y0=f.y;if(f.y>y1)y1=f.y;}if(x1<x0)return null;
    const s=view[2],m=9,w=this.cv.width,h=this.cv.height,a=Math.max(0,Math.floor(view[0]+(x0-m)*s)),b=Math.min(w,Math.ceil(view[0]+(x1+m+1)*s)),c=Math.max(0,Math.floor(view[1]+(y0-m)*s)),e=Math.min(h,Math.ceil(view[1]+(y1+m+1)*s));return b>a&&e>c?[a,h-e,b-a,e-c]:null;}
  /** view = [offsetX, offsetY, pixelsPerCell] in device pixels */
  draw(view,time=0,tint=[1,1,1],spk=1){const gl=this.gl,p=this.pal,d=p.shade();if(d)this.upload(d);const{width:w,height:h}=this.cv,key=[w,h,...view,...tint,spk].join(),same=key===this.key;this.key=key;const box=same?this.part(d,view,[...p.flakes,...(d?this.fl||[]:[])]):[0,0,w,h];this.fl=p.flakes;if(!box)return;gl.enable(gl.SCISSOR_TEST);gl.scissor(...box);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    for(let i=0;i<5;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,this.tx[i]);}
    const u=this.A.u;gl.useProgram(this.A.p);gl.disable(gl.BLEND);gl.uniform2f(u.res,w,h);gl.uniform2f(u.dim,p.W,p.H);gl.uniform3f(u.view,...view);gl.uniform3f(u.tint,...tint);gl.uniform1f(u.spk,spk);gl.uniform1i(u.uR,0);gl.uniform1i(u.uT,1);gl.uniform1i(u.uM,2);gl.uniform1i(u.uA,3);gl.uniform1i(u.uB,4);gl.uniform1f(u.fxOn,this.fxOn?1:0);gl.uniform1f(u.tl,time);gl.bindVertexArray(this.vao);gl.drawArrays(gl.TRIANGLES,0,3);
    const F=p.flakes;if(F.length){const a=new Float32Array(F.length*8);F.forEach((f,i)=>a.set([f.x+.5,f.y+.5,f.s,f.p,f.c[0],f.c[1],f.c[2],f.k],i*8));const q=this.B.u;gl.useProgram(this.B.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform2f(q.res,w,h);gl.uniform2f(q.dim,p.W,p.H);gl.uniform3f(q.view,...view);gl.uniform1f(q.time,time);gl.uniform1i(q.uM,2);
      gl.bindVertexArray(this.vb);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);gl.drawArrays(gl.POINTS,0,F.length);}
    gl.bindVertexArray(null);}
}
