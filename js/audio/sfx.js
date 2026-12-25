// All sounds are synthesised. Nothing plays before a user gesture; there is no background music.
let ac=null,out=null,noise=null,loops={};export const audio={on:true,haptic:true,vol:.7};
function ctx(){if(!audio.on)return null;if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ac=new A();out=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=.7;out.connect(g).connect(ac.destination);
    noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.6*b+.4*w;d[i]=b;}}
  if(ac.state==='suspended')ac.resume();return ac;}
export const unlock=()=>ctx();
const env=(g,t,a,d,v)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v*audio.vol),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);};
function tone(f,f2,d,v,type='sine',when=0,a=.004){const c=ctx();if(!c)return;const t=c.currentTime+when,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);env(g,t,a,d,v);o.connect(g).connect(out);o.start(t);o.stop(t+d+a+.05);}
function hiss(f,q,d,v,type='bandpass',when=0,a=.008,f2){const c=ctx();if(!c)return;const t=c.currentTime+when,s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=noise;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;env(g,t,a,d,v);s.connect(b).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d+a+.05);}
/** Continuous friction voice whose loudness follows speed and load. */
function loop(name,f,q){const c=ctx();if(!c)return null;if(!loops[name]){const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=noise;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b).connect(g).connect(out);s.start();loops[name]={g,b,f};}return loops[name];}
export const sfx={
drop:()=>{const p=700+Math.random()*250;tone(p,p*.45,.09,.22);tone(p*1.9,p*2.6,.05,.07,'sine',.05);},
powder:()=>{for(let i=0;i<4;i++)hiss(3800+Math.random()*2500,.8,.05,.05,'bandpass',i*.035);},
squeeze:()=>{hiss(420,2.5,.22,.16,'bandpass',0,.03,900);tone(130,95,.16,.06,'triangle');},
plop:()=>{tone(210,90,.11,.2,'sine');hiss(600,1.2,.08,.07);},
tap:()=>{[2350,3710,5230].forEach((f,i)=>tone(f,f*.995,.22-i*.05,.05/(i+1)));hiss(5200,1,.02,.05);},
clink:()=>{[1850,2990,4470].forEach((f,i)=>tone(f*(1+Math.random()*.02),f,.38-i*.09,.06/(i+1)));},
click:()=>{hiss(2600,1.4,.018,.12);tone(1500,900,.025,.05,'triangle');},
snap:()=>{hiss(1700,1.2,.03,.3);tone(320,120,.06,.18,'triangle');hiss(3300,2,.02,.12,'bandpass',.045);},
twist:()=>{for(let i=0;i<3;i++)hiss(2300,3,.012,.08,'bandpass',i*.045);},
pump:()=>{hiss(300,3,.18,.18,'bandpass',0,.04,650);tone(170,260,.12,.06,'sine',.1);},
wipe:()=>hiss(1500,.7,.16,.07,'bandpass',0,.04,900),cut:()=>{hiss(4300,1.6,.1,.08);},
star:i=>tone(880*Math.pow(1.122,i*2),880*Math.pow(1.122,i*2),.35,.09,'sine',0,.01),
ok:()=>[660,880,1320].forEach((f,i)=>tone(f,f,.28,.07,'sine',i*.08,.01)),no:()=>tone(240,200,.14,.09,'triangle'),shutter:()=>{hiss(3000,1,.03,.2);hiss(1800,1,.05,.16,'bandpass',.07);},
/** k: 'metal' scrape, 'cream' spreading, 'grit' powder, 'lip' lipstick on skin; v 0..1 */
rub:(k,v,p=1)=>{const l=loop(k,...({metal:[4300,3.2],cream:[720,1.1],grit:[2600,.7],lip:[1050,.8]}[k]));if(!l)return;const t=ac.currentTime;l.g.gain.setTargetAtTime(v*{metal:.05,cream:.13,grit:.06,lip:.09}[k]*audio.vol,t,.035);l.b.frequency.setTargetAtTime(l.f*p,t,.05);},
quiet:()=>{if(ac)for(const k in loops)loops[k].g.gain.setTargetAtTime(0,ac.currentTime,.05);}};
export function buzz(ms=8){if(audio.haptic&&navigator.vibrate&&navigator.userActivation?.hasBeenActive!==false)try{navigator.vibrate(ms);}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)sfx.quiet();});
