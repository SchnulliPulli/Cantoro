// Mehrere singen zugleich verschiedene Stimmen in ein Mikrofon: Ist jeder Ton da? Choraele, Raum, Stimmen und Lautsprecher sind gerechnet.
import{VoiceEar}from'../js/echo.js';import{PolyEar,askMany}from'../js/mehrstimmig.js';import{judge}from'../js/mitsing.js';
const R=16000;let seed=7;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
const hz=m=>440*2**((m-69)/12);
// Klavierton: abklingende Teiltoene; Stimme: Formant-Quelle mit Vibrato
function piano(out,m,t,d,g){const f=hz(m);for(let h=1;h<9&&f*h<7000;h++){const a=g/h**1.1,w=2*Math.PI*f*h*Math.sqrt(1+.0003*h*h)/R,p=rnd()*6;for(let i=0;i<(d+.2)*R;i++){const j=Math.floor(t*R)+i;if(j>=out.length)break;const s=i/R;out[j]+=a*Math.min(1,s/.004)*Math.exp(-s*(1.6+.5*h))*(s>d?Math.exp(-(s-d)*25):1)*Math.sin(w*i+p)}}}
function voice(out,m,t,d,g,vib=25){const f=hz(m);let ph=0;const F=[[700,130],[1150,150],[2700,250]];const H=20,amp=Array.from({length:H},(_,h)=>{const x=f*(h+1);return x<7000?F.reduce((a,[c,b],k)=>a+[1,.6,.25][k]/(1+((x-c)/b)**2),.08)/(h+1)**.5:0});for(let i=0;i<d*R;i++){const s=i/R,j=Math.floor(t*R)+i;if(j>=out.length)break;const v=f*2**((vib*Math.sin(2*Math.PI*5.5*s)+4*Math.sin(2*Math.PI*1.3*s+m)*Math.min(1,s/.4)+(s<.08?-80*(1-s/.08):0))/1200);ph+=2*Math.PI*v/R;let x=0;for(let h=0;h<H;h++)x+=amp[h]*Math.sin(ph*(h+1));out[j]+=g*x*Math.min(1,s/.05,(d-s)/.05)}}

// vier Stimmen, Sopran bis Bass
const SATZ=[[67,67,69,71,72,71,69,67,74,72,71,69,71,69,67,67],[62,64,64,67,67,67,66,62,67,67,67,66,67,66,64,62],[59,60,60,62,64,62,62,59,62,64,62,62,62,60,59,59],[55,48,57,55,48,50,50,55,47,48,50,50,43,50,52,43]],B=.8,T0=.5,LAG=.05;
function run({wer=[0,1,2,3],aus={},falsch={},cents={},echo=0,own=.35,vg=.09,room=.12,vib=22,laut=[1,1,1,1]}={}){
 const n=Math.ceil((SATZ[0].length*B+T0+1)*R),ref=new Float32Array(n),mic=new Float32Array(n),h=new Float32Array(1800);for(let i=0;i<h.length;i++)h[i]=(rnd()*2-1)*room*Math.exp(-i/420);h[0]=1;h[9]=-.45;
 if(echo)SATZ.forEach((v,k)=>v.forEach((m,i)=>piano(ref,m,T0+i*B,B*.95,(wer.includes(k)?own:1)*.12)));if(echo){const l=Math.round(LAG*R);for(let i=l;i<n;i++){let s=0;for(let k=0;k<h.length&&i-l-k>=0;k+=(k<40?1:3))s+=h[k]*ref[i-l-k];mic[i]=echo*s}}
 for(let i=0;i<n;i++)mic[i]+=(rnd()-.5)*.003;wer.forEach(k=>SATZ[k].forEach((m,i)=>{if((aus[k]||[]).includes(i))return;const d=((falsch[k]||{})[i]||0)+((cents[k]||{})[i]||0)/100;voice(mic,m+d,T0+i*B+LAG+.02,B*.95,vg*laut[k],vib)}));
 const E=new VoiceEar(R);E.poly=new PolyEar(R);const F=[],t0=performance.now();for(let i=0;i+256<=n;i+=256){const p=E.push(mic.subarray(i,i+256),ref.subarray(i,i+256));if(p.pk)F.push({...p,t:(i+256-1024)/R-LAG})}
 const A=wer.flatMap(k=>SATZ[k].map((m,i)=>({m,k,i,a:T0+i*B,b:T0+(i+1)*B}))),ask=askMany(A);return{ms:performance.now()-t0,sec:n/R,R:A.map(q=>({...q,...judge(F.filter(f=>f.t>=q.a-.12&&f.t<=q.b),q,{level:'leicht',ask})}))}}
let F=0;const sagt=(name,r,soll,min)=>{let gut=0,zahl=0,mix=0;const bad=[];for(const q of r.R){if(q.v==='mix'){mix++;continue}zahl++;const s=soll(q);if(s.includes(q.v))gut++;else bad.push('SATB'[q.k]+q.i+':'+s[0]+'→'+q.v+(q.dev??''))}const p=gut/zahl;console.log(name.padEnd(38),`${gut}/${zahl}`,(100*p).toFixed(0)+'%',' nicht zu trennen',mix,(r.ms/r.sec).toFixed(0)+' ms je s',bad.slice(0,7).join(' '));if(p<min||mix>r.R.length*(name.startsWith('vier')||name.includes('vier')?.4:.3)){F++;console.log('FEHLER: erwartet',min)}};
const ok=()=>['ok'],weg={1:[2,3,9,10],3:[5,6,7]},ohne=q=>(weg[q.k]||[]).includes(q.i)?['none']:['ok'],V=process.env.V;
for(const [name,o,s,min]of[
 ['Sopran und Alt',{wer:[0,1]},ok,.95],['Sopran und Bass',{wer:[0,3]},ok,.95],['Tenor und Bass',{wer:[2,3]},ok,.95],['drei Stimmen',{wer:[0,1,2]},ok,.9],['vier Stimmen',{},ok,.9],
 ['vier, Toene fehlen',{aus:weg},ohne,.88],['zwei, Toene fehlen',{wer:[1,3],aus:weg},ohne,.9],
 ['vier, Alt singt gar nicht',{aus:{1:[...Array(16).keys()]}},q=>q.k===1?['none']:['ok'],.85],
 ['zwei, Alt 1 bis 2 Halbtoene daneben',{wer:[0,1],falsch:{1:{1:1,4:-2,7:2,11:-1}}},q=>q.k===1&&[1,4,7,11].includes(q.i)?['none','other','high','low']:['ok'],.9],
 ['zwei, Tenor 70 Cent zu tief',{wer:[2,3],cents:{2:{2:-75,6:-75,10:-75}}},q=>q.k===2&&[2,6,10].includes(q.i)?['low','none']:['ok'],.9],
 ['vier, viel Vibrato, etwas unsauber',{vib:45,cents:Object.fromEntries([0,1,2,3].map(k=>[k,Object.fromEntries([...Array(16).keys()].map(i=>[i,((i*7+k*5)%9-4)*5]))]))},ok,.85],['vier, ungleich laut',{laut:[1,.4,.5,.8]},ok,.85],['Lautsprecher, zwei singen',{wer:[0,1],echo:.5},ok,.9],['Lautsprecher, vier singen',{echo:.5},ok,.85],['Lautsprecher, niemand singt',{echo:.5,vg:0},()=>['none'],.85],['Lautsprecher, zwei, Toene fehlen',{wer:[1,3],echo:.5,aus:weg},ohne,.85],
])sagt(name,run(o),s,min);
if(F){console.log(F,'Fehler');process.exit(1)}console.log('Mehrstimmig ok');
