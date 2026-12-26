// Barcha ovozlar WebAudio bilan yasaladi (fayl kerak emas, oflayn ishlaydi).
let ac,out,noiseBuf,nextBar=0,barNo=0;
export const vol={sfx:.7,music:.4};
export function unlock(){
  if(!ac){
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    ac=new A();out=ac.destination;noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  }
  if(ac.state==='suspended')ac.resume();
}
function env(node,v,dur,at){const g=ac.createGain();g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),at+.01);g.gain.exponentialRampToValueAtTime(.0001,at+dur);node.connect(g);g.connect(out);}
function tone(f0,f1,dur,type,v,delay=0){
  const o=ac.createOscillator(),t=ac.currentTime+delay;o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  env(o,v,dur,t);o.start(t);o.stop(t+dur+.05);
}
function noise(freq,dur,v,delay=0){
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),t=ac.currentTime+delay;s.buffer=noiseBuf;f.type='lowpass';f.frequency.value=freq;s.connect(f);
  env(f,v,dur,t);s.start(t,Math.random()*.5,dur+.05);
}
const FX={
  step:v=>noise(500+Math.random()*300,.09,.12*v),
  dig:v=>noise(1200,.08,.25*v),
  break:v=>{noise(900,.22,.5*v);tone(160,60,.15,'square',.08*v);},
  place:v=>{tone(220,110,.1,'square',.15*v);noise(700,.08,.2*v);},
  hit:v=>{tone(180,80,.12,'sawtooth',.2*v);noise(2000,.06,.15*v);},
  hurt:v=>tone(320,110,.25,'sawtooth',.3*v),
  pickup:v=>tone(520,1100,.09,'sine',.25*v),
  eat:v=>{for(let i=0;i<3;i++)noise(1500,.07,.3*v,i*.11);},
  door:v=>{tone(120,90,.18,'square',.15*v);noise(500,.1,.2*v,.1);},
  bow:v=>{tone(700,180,.18,'triangle',.3*v);noise(3000,.1,.1*v);},
  splash:v=>noise(1800,.4,.3*v),
  craft:v=>{tone(440,440,.08,'triangle',.25*v);tone(660,660,.12,'triangle',.25*v,.09);},
  trade:v=>{tone(880,880,.08,'sine',.25*v);tone(1320,1320,.2,'sine',.25*v,.08);},
  mob:v=>tone(200+Math.random()*150,90+Math.random()*60,.35,'triangle',.18*v),
  monster:v=>{tone(90,55,.5,'sawtooth',.16*v);noise(400,.4,.15*v);}
};
export function play(name,k=1){if(ac&&ac.state==='running'&&vol.sfx*k>.01)FX[name](vol.sfx*k);}
// Fon musiqasi: dutor (Karplus-Strong) va doira, sharqona lad
const SCALE=[146.83,155.56,185,196,220,233.08,261.63,293.66,311.13,369.99,392,440];
// har bir takt 8 ta sakkiztalik; -1 = pauza
const A=[[4,-1,4,5,4,3,2,-1],[3,-1,3,4,3,2,1,-1],[2,3,4,-1,5,4,3,2],[1,-1,2,1,0,-1,-1,-1]];
const B=[[7,-1,7,8,7,6,5,-1],[6,7,8,-1,9,8,7,-1],[5,-1,6,5,4,-1,3,4],[5,4,3,2,4,-1,-1,-1]];
const C=[[0,2,4,2,7,-1,4,-1],[1,3,5,3,8,-1,5,-1],[4,5,4,3,2,3,2,1],[0,-1,4,-1,0,-1,-1,-1]];
const SONG=[...A,...A,...B,...A,...C,...B];
const strings={};
function dutar(n,v,at){
  if(!strings[n]){
    const f=SCALE[n],sr=ac.sampleRate,len=sr*1.6|0,b=ac.createBuffer(1,len,sr),d=b.getChannelData(0),p=Math.round(sr/f);
    const ring=new Float32Array(p);for(let i=0;i<p;i++)ring[i]=Math.random()*2-1;
    for(let i=1;i<p;i++)ring[i]=(ring[i]+ring[i-1])/2;
    for(let i=0;i<len;i++){const j=i%p;d[i]=ring[j]*Math.min(1,(len-i)/2000);ring[j]=(ring[j]+ring[(j+1)%p])*.498;}
    strings[n]=b;
  }
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=strings[n];g.gain.value=v;s.connect(g);g.connect(out);s.start(at);
}
function doira(low,v,at){
  if(low){const o=ac.createOscillator();o.frequency.setValueAtTime(120,at);o.frequency.exponentialRampToValueAtTime(62,at+.16);env(o,v,.3,at);o.start(at);o.stop(at+.35);}
  else{const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=noiseBuf;f.type='bandpass';f.frequency.value=2600;s.connect(f);env(f,v,.08,at);s.start(at,Math.random()*.5,.1);}
}
export function bar(at,night){
  const step=night?.36:.25,k=vol.music,tune=SONG[barNo%SONG.length];
  tune.forEach((n,i)=>{if(n>=0){dutar(n,.3*k,at+i*step);if(!night&&i%4===0)dutar(n,.12*k,at+i*step+step/2);}});
  const root=tune.find(n=>n>=0&&n<5)??0;dutar(root,.2*k,at);dutar(root+4,.12*k,at+step*4);
  if(!night&&barNo%SONG.length>=4){
    for(const [i,low] of [[0,1],[2,0],[3,0],[4,1],[6,0]])doira(low,(low?.35:.16)*k,at+i*step);
    if(barNo%4===3)doira(0,.12*k,at+7*step);
  }
  barNo++;return step*8;
}
export function music(dt,night){
  if(!ac||ac.state!=='running'||!vol.music)return;
  const now=ac.currentTime;if(nextBar<now)nextBar=now+.15;
  if(nextBar<now+.4){
    nextBar+=bar(nextBar,night);
    if(barNo%SONG.length===0)nextBar+=25; // qo'shiqlar orasida tinchlik
  }
}
