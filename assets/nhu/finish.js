export const names={g_fine:'Bụi sao',g_large:'Vảy pha lê',g_pearl:'Xà cừ',g_metal:'Gương',g_multi:'Cực quang'};
export const tones={silver:'#dae4ff',gold:'#ffca56',pink:'#ff91bf',blue:'#75baff',purple:'#bf94ff',copper:'#f29257'};
export const ids=Object.keys(names).flatMap(k=>k==='g_multi'?[k]:Object.keys(tones).map(t=>k+(t==='silver'?'':'_'+t)));
export function icon(id){return new URL('./icons/'+id+'.png',import.meta.url).href}
// mask: alpha canvas cropped to the area where product is present
export function finish(mask,id,strength=.7,seed=17,phase=0){
 const w=mask.width,h=mask.height,out=document.createElement('canvas');
 out.width=w;out.height=h;
 const c=out.getContext('2d'),[,kind,t='silver']=id.split('_'),color=tones[t],multi=kind==='multi',fine=kind==='fine';
 let r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 c.scale(w/300,h/130);
 const grad=(colors,a)=>{
 let g=c.createLinearGradient(70,0,210,130);
 colors.forEach((x,i)=>g.addColorStop(i/(colors.length-1),x));
 c.globalAlpha=a;c.fillStyle=g;c.fillRect(0,0,300,130)
 };
 if(kind==='metal')grad(['#411e32',color,'#fffdf5',color,'#50273b','#fff',color,'#643241'],.85);
 if(kind==='pearl')grad([color,'#fff9fa','#ffe0ee',color,'#fff7eb'],.22);
 if(multi)grad(['#45dcca','#af7aff','#ff97df','#81faff'],.19);
 const n={fine:2300,large:140,multi:330,pearl:0,metal:0}[kind];
 for(let i=0;i<n;i++){
 let x=r()*300,y=r()*130,a=r()*6.28,d=(fine?.18:multi?.55:1.1)+r()**2*(fine?.65:multi?1.6:2.7);
 c.save();c.translate(x,y);c.rotate(a);c.scale(d,d*.73);
 c.globalAlpha=.28+.7*Math.pow(.5+.5*Math.cos(a+phase),2);
 c.fillStyle=multi?'hsl('+((x*1.1+phase*36+r()*65+140)%360)+' 100% 79%)':color;
 c.beginPath();c.moveTo(-1,-.3);c.lineTo(-.3,-1);c.lineTo(1,-.5);c.lineTo(.65,1);c.lineTo(-.8,.7);c.fill();
 c.fillStyle='#fff';c.fillRect(-.58,-.56,1,.38);c.restore()
 }
 c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-in';c.globalAlpha=Math.min(1,Math.max(0,strength));c.drawImage(mask,0,0);return out
}
