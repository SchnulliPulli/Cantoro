// Singt jemand richtig, waehrend der Lautsprecher spielt? Klavier, Raum und Stimme sind gerechnet.
const {VoiceEar}=await import('../js/echo.js');
const {judge:judgeN}=await import('../js/mitsing.js');const R=16000;let seed=7;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
const hz=m=>440*2**((m-69)/12);
// Klavierton: abklingende Teiltoene; Stimme: Formant-Quelle mit Vibrato
function piano(out,m,t,d,g){const f=hz(m);for(let h=1;h<9&&f*h<7000;h++){const a=g/h**1.1,w=2*Math.PI*f*h*Math.sqrt(1+.0003*h*h)/R,p=rnd()*6;for(let i=0;i<(d+.2)*R;i++){const j=Math.floor(t*R)+i;if(j>=out.length)break;const s=i/R;out[j]+=a*Math.min(1,s/.004)*Math.exp(-s*(1.6+.5*h))*(s>d?Math.exp(-(s-d)*25):1)*Math.sin(w*i+p)}}}
function voice(out,m,t,d,g,vib=25){const f=hz(m);let ph=0;const F=[[700,130],[1150,150],[2700,250]];const H=20,amp=Array.from({length:H},(_,h)=>{const x=f*(h+1);return x<7000?F.reduce((a,[c,b],k)=>a+[1,.6,.25][k]/(1+((x-c)/b)**2),.08)/(h+1)**.5:0});for(let i=0;i<d*R;i++){const s=i/R,j=Math.floor(t*R)+i;if(j>=out.length)break;const v=f*2**((vib*Math.sin(2*Math.PI*5.5*s)+4*Math.sin(2*Math.PI*1.3*s+m)*Math.min(1,s/.4)+(s<.08?-80*(1-s/.08):0))/1200);ph+=2*Math.PI*v/R;let x=0;for(let h=0;h<H;h++)x+=amp[h]*Math.sin(ph*(h+1));out[j]+=g*x*Math.min(1,s/.05,(d-s)/.05)}}
const mel=[60,62,64,65,67,67,69,69,67,65,64,62,60,64,67,60,62,64,65,67,72,71,69,67],B=.55,T0=.6;
function scene({lag=2400,echo=.6,sung=mel,vg=.12,noise=.0015,dist=0,dbl=true,room=.18,oct=0,sweep=false,vib=25,cents=0,own=1,rest=1}={}){
 const n=Math.ceil((mel.length*B+T0+1)*R),ref=new Float32Array(n),mic=new Float32Array(n);if(sweep){const d=1.1,k=Math.log(6500/70);for(let i=0;i<d*R;i++){const s=i/R;ref[Math.floor(.05*R)+i]=.22*Math.min(1,s/.05,(d-s)/.05)*Math.sin(2*Math.PI*70*d/k*(Math.exp(s/d*k)-1))}}
 mel.forEach((m,i)=>{const t=T0+i*B;if(dbl)piano(ref,m,t,B*.95,.16*own);piano(ref,[48,43,45,41][i%4],t,B*.95,.14*rest);piano(ref,m-(i%2?3:5),t,B*.95,.1*rest)});
 const L=2200,h=new Float32Array(L);for(let i=0;i<L;i++)h[i]=(rnd()*2-1)*room*Math.exp(-i/420)*(i>5?1:0);h[0]=1;h[9]=-.45;h[23]=.3;
 const src=ref.map(x=>dist?Math.tanh(x*dist)/dist:x);let hp=0,px=0;const sp=src.map(x=>{hp=.93*(hp+x-px);px=x;return hp});
 for(let i=0;i<n;i++){let s=0;for(let k=0;k<L;k+=(k<40?1:3)){const j=i-lag-k;if(j<0)break;s+=h[k]*sp[j]}mic[i]=echo*s+(rnd()-.5)*2*noise}
 if(sung)sung.forEach((m,i)=>{if(m)voice(mic,m+oct+cents/100,T0+i*B+lag/R+.03,B*.93,vg,vib)});return{ref,mic}}
function judge(o,name,cancel=true){const{ref,mic}=scene(o),E=new VoiceEar(R);E.cancel=cancel;const fr=[];const t0=process.hrtime.bigint();for(let i=0;i+256<=mic.length;i+=256){const p=E.push(mic.subarray(i,i+256),ref.subarray(i,i+256));fr.push({...p,t:(i+256-512)/R})}const ms=Number(process.hrtime.bigint()-t0)/1e6;
 const lag=(o.lag??2400)/R,S=(o.sung===undefined?mel:o.sung)||mel.map(()=>0);let hit=0,heard=0,exact=0;const bad=[];
 mel.forEach((m,i)=>{const n={m:m+(o.oct||0),a:T0+i*B+lag,b:T0+(i+1)*B+lag,others:[[48,43,45,41][i%4],m-(i%2?3:5)]},r=judgeN(fr.filter(f=>f.t>=n.a-.1&&f.t<=n.b),n,{octave:true});if(r.v!=='none')heard++;if(r.v==='ok')hit++;const want=!S[i]?'none':S[i]===m?'ok':'other';if(r.v===want)exact++;else bad.push(`${i}:${want}→${r.v}${r.dev??''}`)});
 console.log(name.padEnd(34),'richtig erkannt',exact+'/'+mel.length,' als Treffer gezählt',hit,' gehört',heard,' Verzögerung',E.delay==null?'-':(E.delay/R*1000).toFixed(0)+'/'+(lag*1000).toFixed(0),ms.toFixed(0)+'ms',bad.slice(0,6).join(' '));return exact}
const falsch=mel.map((m,i)=>i%3===1?m+2:m),luecke=mel.map((m,i)=>i%4===2?0:m);

let F=0;const min=(o,name,want)=>{const n=judge(o,name);if(n<want){F++;console.log('FEHLER: erwartet mindestens',want)}};
min({},'alles richtig gesungen',23);min({sung:null},'niemand singt',22);min({sung:falsch},'jeder 3. Ton falsch',22);min({sung:luecke},'jeder 4. Ton fehlt',22);min({echo:1.2,dist:5},'verzerrender Lautsprecher',22);min({echo:1.2,dist:5,sung:null},'dito, niemand singt',21);min({echo:0,lag:2400},'Kopfhoerer',22);min({vg:.04},'leise gesungen',22);
// die eigene Stimme spielt lauter als die anderen (Voreinstellung beim Mitsingen)
const L={own:1.3,rest:.35};min(L,'eigene Stimme laut, richtig',23);min({...L,sung:null},'dito, niemand singt',21);min({...L,sung:falsch},'dito, jeder 3. falsch',22);min({...L,sung:luecke},'dito, jeder 4. fehlt',22);min({...L,echo:1.2,dist:5},'dito, verzerrt',22);min({...L,vg:.05,sung:falsch},'dito, leise und falsch',21);
// die fuenf Stufen: derselbe Ton, verschieden weit daneben
{const st=['anfang','leicht','normal','genau','profi'],got=c=>st.filter(l=>judgeN(Array.from({length:40},(_,i)=>({t:i*.016,f:hz(60)*2**(c/1200),c:.95,alt:[],lev:.05,floor:.0001,y:0})),{m:60,a:0,b:.64},{level:l}).v==='ok').length;
const G=[0,20,-33,55,-80,100,200].map(got);console.log('Stufen bei 0, 20, -33, 55, -80, 100, 200 Cent:',G.join(' '));if(G.join()!=='5,4,3,2,1,0,0'){F++;console.log('FEHLER Stufen')}}
if(F){console.log(F,'Fehler');process.exit(1)}console.log('Mitsingen ok');
