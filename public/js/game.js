let colVer=0,gridVer=0,stK='',stT=0,stC=null,stX=null;
/* Orijinal oyun motoru (mekanikler, AI, çizim, bas analizi). Arayüz/hesap/medya katmanı app.js'te. */
const SB_URL=CFG.url,SB_KEY=CFG.key;let sb=null,user=null;
const W=10,H=20,C=30,$=id=>document.getElementById(id);
const COL={I:'#35e6ff',O:'#ffd23f',T:'#b66bff',S:'#4dff88',Z:'#ff4d6d',J:'#4d7cff',L:'#ff9a3d',G:'#6b7280'};
const COL0={...COL};
const PAL={neon:{I:'#00f0ff',O:'#ffee00',T:'#c13bff',S:'#39ff14',Z:'#ff1f5a',J:'#2d6bff',L:'#ff8a00',G:'#5b6088'},bw:{I:'#ffffff',O:'#ffffff',T:'#ffffff',S:'#ffffff',Z:'#ffffff',J:'#ffffff',L:'#ffffff',G:'#ffffff'},pastel:{I:'#7fdcf5',O:'#ffe27a',T:'#c9a2ff',S:'#8ff0b1',Z:'#ff9bb8',J:'#8fa9ff',L:'#ffb98a',G:'#cdbfe0'}};
const TH={neon:{bg:'#04020d',grid:'#00f0ff12',tx:'#ffffff',glow:1,ast:'#ffee00'},bw:{bg:'#000000',grid:'#ffffff14',tx:'#ffffff',glow:0,ast:'#ffffff'},pastel:{bg:'#fff7fd',grid:'#a77fd129',tx:'#3b2d5e',glow:.5,ast:'#ff7a45'}};
let ASTC='#ffd23f',GLOWK=1,BGC='#05060f',GRID='#ffffff0d',TXC='#fff';
function setPalette(n){colVer++;const p=PAL[n]||PAL.neon,t=TH[n]||TH.neon;Object.assign(COL0,p);Object.assign(COL,p);GLOWK=t.glow;BGC=t.bg;GRID=t.grid;TXC=t.tx;ASTC=t.ast;try{'IOTSZJL'.split('').forEach(k=>BASEHSL[k]=h2hsl(COL0[k]))}catch(e){}}
const SH={I:[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],O:[[1,1],[1,1]],T:[[0,1,0],[1,1,1],[0,0,0]],S:[[0,1,1],[1,1,0],[0,0,0]],Z:[[1,1,0],[0,1,1],[0,0,0]],J:[[1,0,0],[1,1,1],[0,0,0]],L:[[0,0,1],[1,1,1],[0,0,0]]};
const MODES={
 classic:['Klasik','Standart Tetris. Satır sil, seviye atla, hızlan.'],
 assist:['AI Asistan','Yapay zeka her parça için en iyi yeri altın çerçeveyle gösterir. Sen yerleştir.'],
 aiplay:['AI Oynuyor','Yapay zeka oyunu kendisi oynar. Sen izle, rekor kırmasını bekle.'],
 sprint:['Sprint 40','40 satırı en kısa sürede temizle.'],
 zen:['Zen','Yavaş ve rahat. Tahta dolunca oyun bitmez, temizlenir.'],
 chaos:['Çöp Yağmuru','Her 10 saniyede alttan boşluklu gri bir satır yükselir. Dayan!']
};
const coarse=matchMedia('(pointer:coarse)').matches;
const cv=$('board'),ctx=cv.getContext('2d'),nx=$('next').getContext('2d'),hd=$('hold').getContext('2d'),bw=$('boardWrap'),scr=$('screen');
const AUD=document.createElement('div');AUD.id='aud';AUD.style.display='none';document.body.appendChild(AUD);let visUrl=null,audUrl=null;
let grid,cur,queue,hold,canHold,score,level,lines,state='ready',acc=0,shake=0,parts=[],flashes=[],popups=[],best=0,combo=0,t0=0,mode='classic',elapsed=0,gt=0,at=0;
/* video + bas analizi durumu */
let vsrc=null,anV=null,AN=null,beat=0,pulsed=false,objUrl=null;const spec=new Array(10).fill(0);
/* atmosfer: sürekli bas/mid/tiz seviyeleri (0..1), mid/tiz vuruş izleri, yalnızca görsel katman durumu */
const EN={b:0,m:0,t:0,a:0,hm:0,ht:0};
const REDUCE=matchMedia('(prefers-reduced-motion:reduce)').matches;
let kick=0,shocks=[],lockFx=[],GLOWM=1,RXM=1;
/* tür karakteri: [doygunluk, açıklık, parçalar arası açıklık farkı, ton yayılımı°, parlama çarpanı, tepki çarpanı, varsayılan ton] */
const STY={metal:[96,50,16,34,1.35,1.25,355],rock:[92,54,13,58,1.2,1.15,14],edm:[100,60,8,150,1.6,1.3,285],synth:[100,60,9,130,1.5,1.2,305],
 pop:[88,68,7,100,1.1,1,325],hiphop:[78,56,11,72,1.1,1.2,42],lofi:[36,74,5,42,.45,.65,205],jazz:[60,58,8,50,.8,.85,34],
 klasik:[30,72,5,40,.4,.6,40],turkce:[72,58,8,70,.9,.95,175],akustik:[45,66,6,46,.6,.7,150]};
const HEUR={elektronik:'edm',hiphop:'hiphop',rock:'rock',pop:'pop',akustik:'akustik',chill:'lofi'};
const ST={sat:80,l:58,lv:8,sp:80,glow:1,rx:1,h:200,k:0};
/* Q: kullanıcı ayarlarından (js/fxset.js · fxApply) türetilen çalışma değerleri. Sıcak yollar yalnızca Q'yu okur. */
const Q={master:1,bsens:100,bass:1,msens:1,tsens:1,rsens:1,blkS:1,blkG:1,glow:1,shake:1,shkd:1,part:1,partSpd:1,pmax:150,vid:.6,vpal:1,vblk:1,light:.7,reach:1,tau:1,vk:.375,blkEase:.6,
  wspd:1,wden:1,fps:45,qual:1,vHz:6,anaHz:45,low:false,auto:true,autoOn:true,needAn:true,ad:0,pmaxE:150,anaHzE:45,vHzE:6,fpsE:45,dsK:1};
function qDerive(){const a=Q.ad|0;Q.pmaxE=Math.round(Q.pmax*[1,.6,.35][a]);Q.anaHzE=Math.min(Q.anaHz,[60,40,25][a]);Q.vHzE=Math.min(Q.vHz,[12,6,3][a]);Q.fpsE=Math.min(Q.fps,[60,30,20][a]);Q.dsK=[1,1.25,1.6][a]}
/* otomatik kalite: kare süresi uzun süre yüksek kalırsa efekt kalitesini geçici düşürür, düzelince geri yükseltir (ayarlar değişmez) */
const AD={e:.0167,slow:0,fast:0};
function govern(rdt){if(!Q.auto){if(Q.ad){Q.ad=0;qDerive()}return}if(rdt>.2||rdt<=0)return;AD.e+=(rdt-AD.e)*.04;
  if(AD.e>.026){AD.fast=0;AD.slow+=rdt;if(AD.slow>2.5&&Q.ad<2){Q.ad++;AD.slow=0;AD.e=.02;qDerive()}}
  else if(AD.e<.0185){AD.slow=0;AD.fast+=rdt;if(AD.fast>12&&Q.ad>0){Q.ad--;AD.fast=0;qDerive()}}else{AD.slow=AD.fast=0}}
/* hücre sprite'ları: parlama bir kez önbelleğe çizilir, her karede drawImage ile kullanılır (hücre başına shadowBlur yok) */
const SPR=new Map(),HAL=new Map();
function sprite(color,s,gl){const key=color+'|'+s+'|'+gl;let c=SPR.get(key);if(c)return c;if(SPR.size>400)SPR.clear();
  const pad=Math.ceil(gl*1.6)+2;c=document.createElement('canvas');c.width=c.height=s+pad*2;const g=c.getContext('2d');
  g.fillStyle=color;g.shadowColor=color;g.shadowBlur=gl;g.fillRect(pad+1,pad+1,s-2,s-2);g.shadowBlur=0;
  g.fillStyle='rgba(255,255,255,.35)';g.fillRect(pad+1,pad+1,s-2,s*.16);g.fillRect(pad+1,pad+1,s*.16,s-2);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(pad+1,pad+s-s*.16-1,s-2,s*.16);
  c._p=pad;SPR.set(key,c);return c}
function halo(col){let h=HAL.get(col);if(h)return h;if(HAL.size>60)HAL.clear();h=document.createElement('canvas');h.width=h.height=28;const g=h.getContext('2d');
  g.fillStyle=col;g.shadowColor=col;g.shadowBlur=8;g.fillRect(12,12,4,4);HAL.set(col,h);return h}
function glowLv(s,live){if(!FX.glow||FX.theme==='bw')return 0;const b=(s/3*Q.glow+(live&&FX.bass?beat*12*Q.blkG+EN.m*5*Q.blkS:0))*GLOWK*GLOWM;return Math.min(34,Math.round(b/2)*2)}
function specOn(){for(let i=0;i<10;i++)if(spec[i]>.02)return true;return false}
let lastTf='',bgC=null,bgKey='',nxKey='',tmStr='',anAcc=0,h1El=null,pq=-1,bq=-1,bc='';
function bgLayer(){const k=BGC+'|'+GRID;if(k!==bgKey||!bgC){bgKey=k;if(!bgC){bgC=document.createElement('canvas');bgC.width=300;bgC.height=600}const g=bgC.getContext('2d');
  g.fillStyle=BGC;g.fillRect(0,0,300,600);g.strokeStyle=GRID;g.lineWidth=1;g.beginPath();for(let i=1;i<W;i++){g.moveTo(i*C,0);g.lineTo(i*C,600)}for(let i=1;i<H;i++){g.moveTo(0,i*C);g.lineTo(300,i*C)}g.stroke()}return bgC}

/* ---------- SADE VE DENGELİ SES SİSTEMİ ---------- */
let ac=null,musicOn=true,step=0,syncingVid=false;
function audio(){
  if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}
  if(ac&&ac.state==='suspended')ac.resume();
}
['pointerdown','keydown','touchend'].forEach(ev=>addEventListener(ev,audio,{passive:true}));

function tone(f,d=.1,type='square',vol=.07,when=0,slide=0,isMusic=false){
  if(!ac)return;
  if(isMusic && vsrc && FX.vmute)return;

  const master = (FX.vol ?? 100) / 100;
  const sub = ((isMusic ? FX.mvol : FX.svol) ?? 100) / 100;
  const finalVol = vol * master * sub;
  if(finalVol <= 0.0002)return;

  const t=ac.currentTime+when,o=ac.createOscillator(),g=ac.createGain();
  o.type=type;
  o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);
  g.gain.setValueAtTime(finalVol,t);
  g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t+d+.02);
}

const SFX={
 move:()=>tone(220,.04,'square',.03),
 rot:()=>tone(440,.06,'triangle',.06,0,300),
 hold:()=>{tone(300,.08,'sine',.08,0,200);tone(500,.08,'sine',.06,.06)},
 drop:()=>{tone(90,.15,'sawtooth',.12,0,-50);tone(180,.05,'square',.05)},
 lock:()=>tone(130,.07,'triangle',.08),
 clear:n=>{[523,659,784,1047,1319].slice(0,n+1).forEach((f,i)=>tone(f,.16,'square',.06,i*.06))},
 tetris:()=>{[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,.25,'sawtooth',.06,i*.07));tone(130,.6,'sine',.15)},
 level:()=>[392,523,659,784].forEach((f,i)=>tone(f,.15,'triangle',.09,i*.09)),
 over:()=>[400,340,280,220,150].forEach((f,i)=>tone(f,.3,'sawtooth',.09,i*.18,-60)),
 junk:()=>tone(70,.2,'sawtooth',.1,0,-30)
};

const BASS=[110,0,165,0,110,0,196,0,131,0,196,0,147,0,175,0],LEAD=[659,0,784,659,0,523,587,0,659,0,784,880,0,784,659,0];
setInterval(()=>{
  if(!ac||!musicOn||state!=='play')return;
  const s=step++%16;
  if(BASS[s])tone(BASS[s],.2,'triangle',.05,0,0,true);
  if(LEAD[s])tone(LEAD[s],.14,'square',.018,0,0,true);
  if(s%4===0)tone(60,.08,'sine',.08,0,-20,true);
},150);

function syncAudioUI(){window.Media&&Media.vol()}
function syncVideoPlayback(p){}

/* ---------- VİDEO SES ANALİZİ ---------- */
const LIN=Array.from({length:256},(_,v)=>Math.pow(10,(-85+70*v/255)/20));
const fd=new Uint8Array(1024);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sdiff=(a,b)=>((b-a+540)%360)-180;
const GC={h:200,m:0,on:false},BASEHSL={};
const GEN={elektronik:['Elektronik / Dans',285],hiphop:['Hip-Hop / Trap',28],rock:['Rock / Metal',355],pop:['Pop',320],akustik:['Akustik / Sakin',150],chill:['Chill / Lo-fi',205]};
function h2hsl(x){const r=parseInt(x.slice(1,3),16)/255,g=parseInt(x.slice(3,5),16)/255,b=parseInt(x.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,l=(mx+mn)/2;
  let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}
  return [h,d?d/(1-Math.abs(2*l-1))*100:0,l*100]}
'IOTSZJL'.split('').forEach(k=>{BASEHSL[k]=h2hsl(COL0[k])});

function anReset(){AN={bands:null,pv:null,time:0,fm:[0,0,0],fv:[0,0,0],pz:0,lastB:-1e9,lastBpm:0,lastCls:0,on:[],bpm:0,conf:0,period:0,pb:0,miss:0,
  bs:.4,cent:1500,hi:.1,dens:0,inten:1,pk:.3,es:0,el:0,lastDrop:-1e9,sc:null,label:'',th:200,ts:0,gk:'',bp:[.3,.3,.3],pz1:0,pz2:0,lm:-1e9,lh:-1e9}}
function anBands(hz){const bi=f=>Math.max(1,Math.round(f/hz));
  const e=[bi(30),bi(60),bi(150),bi(500),bi(2000),bi(8000)];for(let i=1;i<e.length;i++)if(e[i]<=e[i-1])e[i]=e[i-1]+1;
  const map=new Uint8Array(1024).fill(255);for(let b=0;b<5;b++)for(let i=e[b];i<e[b+1];i++)map[i]=b;
  AN.bands={hz,max:e[5],map,fr:[[bi(40),bi(200)+1],[bi(150),bi(1500)],[bi(1500),bi(8000)]],bars:[30,60,90,130,200,320,520,900,1600,3000,6000].map(bi)};
  AN.pv=new Uint8Array(1024)}
function hookVideo(v){
  anV=null;AN=null;audio();
  if(!ac||ac.state!=='running'){note('Ses motoru henüz hazır değil, bu videoda bas efekti kapalı. Bir kez ekrana dokunup videoyu tekrar seç.');return}
  try{let a=v._an;if(!a){const s=ac.createMediaElementSource(v);a=ac.createAnalyser();a.fftSize=2048;a.smoothingTimeConstant=.35;a.minDecibels=-85;a.maxDecibels=-15;s.connect(a);a.connect(ac.destination);v._an=a}anV=a;anReset();anBands(ac.sampleRate/2048)}
  catch(e){anV=null;AN=null;note('Video sesi analiz edilemedi, bas efekti kapalı.')}
}

function analyse(dt,now){
  const a=(vsrc==='file'&&anV&&AN&&Q.needAn)?anV:null;
  const quiet=()=>{for(let b=0;b<10;b++)spec[b]*=Math.pow(.02,dt);beat=Math.max(0,beat-dt*3.2);const dk=Math.pow(.05,dt);EN.b*=dk;EN.m*=dk;EN.t*=dk;EN.a*=dk;EN.hm*=dk;EN.ht*=dk;retint(dt)};
  if(!a){quiet();return}
  a.getByteFrequencyData(fd);
  const B=AN.bands,tt=now/1000,P=[0,0,0,0,0];let tot=0,cs=0,cw=0;
  for(let i=1;i<B.max;i++){const l=LIN[fd[i]],p=l*l,m=B.map[i];if(m<5)P[m]+=p;tot+=p;cs+=i*l;cw+=l}
  if(tot<2e-5||cw<1e-4){AN.pv.set(fd);quiet();return}
  AN.time+=dt;
  if(!AN.es)AN.es=AN.el=Math.sqrt(tot);
  const k6=1-Math.exp(-dt/6);
  AN.bs+=((P[0]+P[1])/tot-AN.bs)*k6;AN.cent+=(cs/cw*B.hz-AN.cent)*k6;AN.hi+=(P[4]/tot-AN.hi)*k6;
  AN.inten=clamp(.55+AN.bs*1.2,.55,1.3);
  const f=[0,0,0];
  for(let q=0;q<3;q++){const lo=B.fr[q][0],hi=B.fr[q][1];let s=0;for(let i=lo;i<hi;i++){const d=fd[i]-AN.pv[i];if(d>0)s+=d}f[q]=s/(hi-lo)/255}
  AN.pv.set(fd);
  const k2=1-Math.exp(-dt/2),z=[0,0,0];
  for(let q=0;q<3;q++){z[q]=(f[q]-AN.fm[q])/(Math.sqrt(AN.fv[q])+.004);const d=f[q]-AN.fm[q];AN.fm[q]+=d*k2;AN.fv[q]+=(d*d-AN.fv[q])*k2}
  const hm=AN.pz1,hh=AN.pz2,T1=2.5/Math.max(.05,Q.msens),T2=2.7/Math.max(.05,Q.tsens);
  if(z[1]>T1&&hm<=T1&&f[1]>.01&&tt-AN.lm>.14&&z[1]>z[0]*.7){AN.lm=tt;EN.hm=Math.min(1,.45+(z[1]-T1)*.25);window.Atmo&&FX.atmo&&Atmo.mid(EN.hm)}
  if(z[2]>T2&&hh<=T2&&f[2]>.008&&tt-AN.lh>.08){AN.lh=tt;EN.ht=Math.min(1,.45+(z[2]-T2)*.25);window.Atmo&&FX.atmo&&Atmo.hi(EN.ht);if(FX.bass&&!REDUCE){const n=1+EN.ht*3|0;for(let i=0;i<n;i++)pushP(Math.random()*300,Math.random()*560,'#ffffff',0,-.6,.5,.6)}}
  AN.pz1=z[1];AN.pz2=z[2];EN.hm=Math.max(0,EN.hm-dt*4);EN.ht=Math.max(0,EN.ht-dt*6);
  const w=AN.bs>.25?[1,.55,.4]:[.7,.8,.6];
  const zc=Math.max(w[0]*z[0],w[1]*z[1],w[2]*z[2]),mf=Math.max(f[0],f[1],f[2]),thr=2.2-FX.bsens/200;
  if((FX.bass||FX.atmo)&&AN.time>.6){
    const gap=Math.max(.11,AN.period*.55);
    if(zc>thr&&AN.pz<=thr&&mf>.012&&tt-AN.lastB>gap)fire(clamp((zc-thr)/(thr*1.2)+.35,.3,1),tt,true);
    else if(AN.conf>.5&&AN.period&&AN.miss<4&&tt>AN.pb+AN.period*1.12&&tt-AN.lastB>AN.period*.6)fire(.45,tt,false);
    const amp=Math.sqrt(tot);AN.es+=(amp-AN.es)*(1-Math.exp(-dt/.4));AN.el+=(amp-AN.el)*(1-Math.exp(-dt/5));
    if(AN.time>8&&AN.es>AN.el*1.6&&tt-AN.lastDrop>6){AN.lastDrop=tt;drop()}
  }
  AN.pz=zc;
  let mx=0;const vals=[];
  for(let b=0;b<10;b++){const lo=B.bars[b],hi=Math.max(B.bars[b+1],lo+1);let s=0;for(let i=lo;i<hi;i++)s+=fd[i];const v=s/(hi-lo)/255;vals.push(v);if(v>mx)mx=v}
  AN.pk=Math.max(AN.pk*(1-dt*.03),mx,.3);
  {const av=(a,b)=>{let s=0;for(let i=a;i<b;i++)s+=vals[i];return s/(b-a)},raw=[av(0,4),av(4,8),av(8,10)],lv=[0,0,0];
   for(let q=0;q<3;q++){AN.bp[q]=Math.max(AN.bp[q]*(1-dt*.04),raw[q],.12);lv[q]=Math.pow(clamp(raw[q]/AN.bp[q],0,1),1.6)*clamp((raw[q]-.04)/.1,0,1)}
   lv[0]=Math.min(1,lv[0]*Q.rsens*Math.min(1.4,Q.bass));lv[1]=Math.min(1,lv[1]*Q.rsens*Q.msens);lv[2]=Math.min(1,lv[2]*Q.rsens*Q.tsens);
   const sm=(c,x,at,re)=>c+(x-c)*(1-Math.exp(-dt/(x>c?at:re)));
   EN.b=sm(EN.b,lv[0],.04,.25);EN.m=sm(EN.m,lv[1],.08,.3);EN.t=sm(EN.t,lv[2],.03,.18);EN.a=sm(EN.a,.5*lv[0]+.3*lv[1]+.2*lv[2],.1,.5)}
  for(let b=0;b<10;b++){const v=Math.pow(clamp(vals[b]/AN.pk,0,1),2);spec[b]=v>spec[b]?v:spec[b]*Math.pow(.02,dt)}
  if(tt-AN.lastBpm>1){AN.lastBpm=tt;AN.on=AN.on.filter(t=>tt-t<12);estBpm()}
  if(tt-AN.lastCls>.5){AN.lastCls=tt;classify(tt)}
  retint(dt);beat=Math.max(0,beat-dt*3.2)}
function fire(s,tt,real){AN.lastB=tt;
  if(real){AN.miss=0;AN.on.push(tt);if(!AN.period||Math.abs(tt-(AN.pb+AN.period))<AN.period*.3||tt-AN.pb>AN.period*1.5)AN.pb=tt}
  else{AN.miss++;AN.pb=tt}
  onBeat(s)}
function onBeat(s){const k=AN.inten,sb=Math.min(1.25,s*Math.max(.3,Q.bass));
  if(FX.bass){beat=Math.max(beat,.4*Math.min(1,Q.bass)+.6*sb);
    if(FX.shake&&!REDUCE){shake=Math.max(shake,Math.min(9,(1.5+7*sb)*k*Math.min(1.2,RXM)));kick=Math.max(kick,sb)}
    const n=(3+sb*10)*(.7+k*.3)|0;for(let i=0;i<n;i++)pushP(Math.random()*300,600,curAcc,0,-5,.9,2.5);
    window.Atmo&&FX.atmo&&Atmo.kick(Math.min(1,sb*Math.min(1.3,RXM)))}}
function drop(){if(FX.bass){beat=1.4;if(FX.shake&&!REDUCE)shake=Math.max(shake,12*AN.inten);
  for(let i=0;i<30;i++)pushP(Math.random()*300,600,curAcc,0,-6,1.1,3);popups.push({t:'DROP!',y:300,a:1,big:true})}
  if(FX.bass&&window.Atmo&&FX.atmo)Atmo.drop()}
function estBpm(){const o=AN.on;if(o.length<8){AN.conf*=.8;return}
  const h=new Float32Array(200);let W=0;
  for(let i=0;i<o.length;i++)for(let j=1;j<=2&&i+j<o.length;j++){const d=o[i+j]-o[i];if(d<.25||d>1.2)continue;let b=60/d;while(b<70)b*=2;while(b>=180)b/=2;const w=j===1?1:.6;h[Math.round(b)]+=w;W+=w}
  if(W<4)return;
  let m=0,bv=0;for(let i=70;i<180;i++){let c=0;for(let k=-2;k<=2;k++)c+=h[i+k]*(k===0?1:Math.abs(k)===1?.6:.3);if(c>bv){bv=c;m=i}}
  let near=0;for(let k=-2;k<=2;k++)near+=h[m+k];
  AN.bpm=m;AN.conf=AN.conf*.5+clamp(near/W,0,1)*.5;AN.period=AN.conf>.3?60/m:0}
function classify(tt){
  AN.dens=AN.on.filter(t=>tt-t<6).length/6;
  const bpm=AN.conf>.3?AN.bpm:0,cf=AN.conf,bs=AN.bs,ce=AN.cent,dn=AN.dens;
  const g=(x,c,w)=>Math.exp(-Math.pow((x-c)/w,2)),bp=(c,w)=>bpm?g(bpm,c,w):.5;
  const raw={
    elektronik:bp(128,16)*g(bs,.6,.28)*(.4+.6*cf)*g(ce,1500,1100),
    hiphop:Math.max(bp(86,14),bp(150,12)*.7)*g(bs,.7,.25)*g(ce,1000,700),
    rock:g(ce,2600,1300)*g(bs,.33,.22)*bp(130,40)*(.4+.6*Math.min(1,dn/4)),
    pop:bp(112,14)*g(bs,.45,.25)*g(ce,1800,900),
    akustik:g(dn,1,1.6)*g(bs,.28,.3)*g(ce,1500,1100)*(1-.4*cf),
    chill:bp(78,12)*g(bs,.5,.25)*g(ce,800,500)*g(dn,1.5,1.3)};
  if(!AN.sc)AN.sc=raw;else for(const k in raw)AN.sc[k]=AN.sc[k]*.7+raw[k]*.3;
  let best='',mx=0,X=0,Y=0;
  for(const k in AN.sc){const s=AN.sc[k];if(s>mx){mx=s;best=k}const wt=s*s,r=GEN[k][1]*Math.PI/180;X+=wt*Math.cos(r);Y+=wt*Math.sin(r)}
  AN.gk=(AN.time>=6&&mx>=.06)?best:'';
  if(AN.time<6){AN.label='Analiz ediliyor…';AN.ts=0}
  else if(mx<.06){AN.label='Karışık';AN.ts=0}
  else{AN.label=GEN[best][0];AN.th=(Math.atan2(Y,X)*180/Math.PI+360)%360;AN.ts=clamp(mx*2.2,0,1)*clamp((AN.time-6)/6,0,1)}
  $('vibe').textContent='♪ '+(bpm?bpm+' BPM · ':'')+AN.label+(AN.time>=6?' · bas %'+Math.round(bs*100):'')}
/* Blok renkleri: video paleti rengin TEMELİNİ (ton), müzik türü KARAKTERİNİ (doygunluk, açıklık, kontrast, parlama) belirler.
   Parçalar ayırt edilebilir kalsın diye ton, video tonu etrafında yayılır ve komşu parçalar farklı açıklıktadır. */
const lerpH=(a,b,t)=>(a+sdiff(a,b)*t+360)%360,VL=[-1.5,.5,-.5,1.5,-1.5,.5,-.5];
function rgbHue(c){const r=c[0]/255,g=c[1]/255,b=c[2]/255,mx=Math.max(r,g,b),d=mx-Math.min(r,g,b);if(!d)return 0;let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;return h<0?h+360:h}
function styleTarget(){const c=window.Media&&Media.cat&&Media.cat();
  if(c&&STY[c])return{k:c,c:1};
  if(AN&&vsrc==='file'&&AN.ts>0&&HEUR[AN.gk])return{k:HEUR[AN.gk],c:AN.ts};
  return null}
function retint(dt){
  const bwT=FX.theme==='bw',va=!bwT&&Q.autoOn&&Q.vblk>0&&window.VA&&VA.pal&&window.Media&&Media.video(),tg=!bwT&&FX.genre&&Q.master>0?styleTarget():null;
  const kd=Math.min(1,dt*.7),tk=tg?clamp(tg.c*FX.gstr/100*1.4,0,1):0;let tH=GC.h,tm=0;
  if(tg){const q=STY[tg.k];ST.sat+=(q[0]-ST.sat)*kd;ST.l+=(q[1]-ST.l)*kd;ST.lv+=(q[2]-ST.lv)*kd;ST.sp+=(q[3]-ST.sp)*kd;ST.glow+=(q[4]-ST.glow)*kd;ST.rx+=(q[5]-ST.rx)*kd;ST.h=(ST.h+sdiff(ST.h,q[6])*kd+360)%360}
  if(va){tH=VA.h1;tm=.97*clamp(VA.conf*1.6,0,1)*Math.min(1,Q.vblk)}else if(tg){tH=ST.h;tm=.55*tk}
  if(GC.m<.01&&ST.k<.01)GC.h=tH;
  if(GC.m<.003&&ST.k<.003&&tm<=0&&tk<=0){if(GC.on){GC.on=false;GLOWM=RXM=1;colVer++;for(const k in BASEHSL)COL[k]=COL0[k]}return}
  const ke=Q.blkEase,kr=ke/.6;GC.h=lerpH(GC.h,tH,Math.min(1,dt*ke));GC.m+=(tm-GC.m)*Math.min(1,dt*(tm<GC.m?1:.5)*kr);ST.k+=(tk-ST.k)*Math.min(1,dt*(tk<ST.k?1:.5)*kr);GC.on=true;
  GLOWM=1+(ST.glow-1)*ST.k;RXM=1+(ST.rx-1)*ST.k;const Lt=52+(ST.l-52)*ST.k,SP=Math.max(40,ST.sp*(va?.6:1)),UL=Math.max(ST.lv,10)*.9*Math.max(ST.k,GC.m);
  for(let i=0;i<7;i++){const k='IOTSZJL'[i],b=BASEHSL[k],h=lerpH(b[0],GC.h+(i-3)/3*SP,GC.m),
    s=b[1]+(ST.sat-b[1])*ST.k,l=clamp(b[2]+(Lt-b[2])*Math.max(ST.k,GC.m)+VL[i]*UL,22,88);
    const nv='hsl('+h.toFixed(0)+' '+s.toFixed(0)+'% '+l.toFixed(0)+'%)';if(COL[k]!==nv){COL[k]=nv;colVer++}}}

function pulse(){
  if(!h1El)h1El=document.querySelector('header h1');
  if(!FX.bass&&!(window.VA&&VA.on)){if(pulsed){h1El.style.setProperty('--pulse',0);bw.style.boxShadow='';pulsed=false;pq=bq=-1}return}
  pulsed=true;const pv=Math.round(Math.min(1.4,beat)*10)/10;if(pv!==pq){pq=pv;h1El.style.setProperty('--pulse',pv)}
  const bl=Math.round(beat*34/6)*6;if(bl!==bq||curAcc!==bc){bq=bl;bc=curAcc;bw.style.boxShadow='inset 0 0 30px #000,0 0 '+bl+'px '+curAcc}}

/* ---------- OYUN ---------- */
function bag(){const a=Object.keys(SH);for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function take(){while(queue.length<7)queue.push(...bag());return queue.shift()}
function spawn(k){const m=SH[k].map(r=>[...r]);cur={k,m,x:(W-m[0].length)/2|0,y:k==='I'?-1:0,rc:0,plan:null,lt:0,rs:0,my:0};if(hit(m,cur.x,cur.y))fail()}
function fail(){if(mode==='zen'){grid=emptyGrid();gridVer++;popups.push({t:'TEMİZLENDİ',y:300,a:1,big:true});if(cur&&hit(cur.m,cur.x,cur.y))cur.y=0}else gameOver()}
const emptyGrid=()=>Array.from({length:H},()=>Array(W).fill(0));
function hit(m,x,y,g=grid){for(let r=0;r<m.length;r++)for(let c=0;c<m[r].length;c++)if(m[r][c]){const a=x+c,b=y+r;if(a<0||a>=W||b>=H||(b>=0&&g[b][a]))return true}return false}
const rotM=m=>m[0].map((_,i)=>m.map(r=>r[i]).reverse());
function rotate(d){
  if(cur.k==='O')return true;const m=d>0?rotM(cur.m):rotM(rotM(rotM(cur.m)));
  for(const k of [0,-1,1,-2,2]){for(const up of [0,1])if(!hit(m,cur.x+k,cur.y-up)){cur.m=m;cur.x+=k;cur.y-=up;SFX.rot();touch();return true}}return false}
function move(dx){if(!hit(cur.m,cur.x+dx,cur.y)){cur.x+=dx;SFX.move();touch();return true}return false}
function touch(){if(hit(cur.m,cur.x,cur.y+1)&&cur.rs<15){cur.lt=0;cur.rs++}}
function ghostY(){let y=cur.y;while(!hit(cur.m,cur.x,y+1))y++;return y}
function softDrop(){if(!hit(cur.m,cur.x,cur.y+1)){cur.y++;score++;ui();acc=0;if(cur.y>cur.my){cur.my=cur.y;cur.rs=0}}}
function hardDrop(){const gy=ghostY(),d=gy-cur.y;
  cur.m.forEach((r,i)=>r.forEach((v,j)=>{if(v)for(let k=0;k<Math.min(d,12);k++)pushP((cur.x+j+.5)*C,(cur.y+i+k)*C,COL[cur.k],0,-1,.5,2)}));
  score+=d*2;cur.y=gy;shake=Math.max(shake,d>8?9:5);SFX.drop();lock(true)}
function beatNear(){if(!AN||vsrc!=='file')return 0;const tt=performance.now()/1000;let d;
  if(AN.conf>.5&&AN.period){const ph=((tt-AN.pb)%AN.period+AN.period)%AN.period;d=Math.min(ph,AN.period-ph)}else d=tt-AN.lastB;return clamp(1-d/.12,0,1)}
function lock(hard){
  const lc=[],ob=beatNear();for(let r=0;r<cur.m.length;r++)for(let c=0;c<cur.m[r].length;c++)if(cur.m[r][c]){const y=cur.y+r,x=cur.x+c;
    if(y<0){fail();return}grid[y][x]=cur.k;gridVer++;lc.push(x,y);for(let i=0;i<3+(ob*2|0);i++)pushP((x+.5)*C,(y+1)*C,COL[cur.k],0,-1,.35,2)}
  if(!hard)SFX.lock();
  if(FX.glow&&lockFx.length<8)lockFx.push({c:lc,k:cur.k,a:1,p:.35+.65*ob});
  if(FX.bass&&ob>0)beat=Math.max(beat,.18+.35*ob);
  window.Atmo&&FX.atmo&&Atmo.lock(ob);
  const full=[];for(let y=0;y<H;y++)if(grid[y].every(v=>v))full.push(y);
  if(full.length){const n=full.length;
    if(FX.glow)shocks.push({y:(full[0]+full[full.length-1]+1)/2*C,r:10,a:1,n});
    if(FX.bass)beat=Math.max(beat,.5+.15*n);
    window.Atmo&&FX.atmo&&Atmo.burst(n);
    full.forEach(y=>{flashes.push({y,a:1});for(let x=0;x<W;x++)for(let i=0;i<4;i++)pushP((x+.5)*C,(y+.5)*C,COL[grid[y][x]],0,0,1,n>3?7:5)});
    grid=grid.filter((_,y)=>!full.includes(y));while(grid.length<H)grid.unshift(Array(W).fill(0));gridVer++;
    combo++;const pts=[0,100,300,500,800][n]*level+(combo>1?50*combo*level:0);score+=pts;lines+=n;
    popups.push({t:n===4?'TETRİS! +'+pts:(combo>1?combo+'x KOMBO +':'+')+pts,y:full[0]*C,a:1,big:n===4});
    n===4?SFX.tetris():SFX.clear(n);shake=n*3+2;
    const nl=mode==='zen'?1:(lines/10|0)+1;if(nl>level){level=nl;SFX.level();popups.push({t:'SEVİYE '+level,y:300,a:1,big:true})}
    if(mode==='sprint'&&lines>=40){ui();finish('SPRINT BİTTİ','40 satır: <b>'+fmt(elapsed)+'</b>');return}
  }else combo=0;
  canHold=true;spawn(take());ui()}
function doHold(){if(!canHold)return;canHold=false;SFX.hold();const k=cur.k;if(hold){const h=hold;hold=k;spawn(h)}else{hold=k;spawn(take())}}
function addJunk(){if(grid[0].some(v=>v)){gameOver();return}grid.shift();gridVer++;const h=Math.random()*W|0;grid.push(Array.from({length:W},(_,i)=>i===h?0:'G'));
  if(hit(cur.m,cur.x,cur.y))cur.y--;shake=6;SFX.junk();popups.push({t:'ÇÖP!',y:540,a:1,big:true})}

/* ---------- YAPAY ZEKA ---------- */
function aiPlan(){
  let bestP=null,bs=-1e9,m=cur.m;
  for(let r=0;r<4;r++){
    for(let x=-2;x<W;x++){
      if(hit(m,x,cur.y))continue;let y=cur.y;while(!hit(m,x,y+1))y++;
      const g=grid.map(row=>row.map(v=>!!v));let top=false;
      m.forEach((row,i)=>row.forEach((v,j)=>{if(v){if(y+i<0)top=true;else g[y+i][x+j]=true}}));if(top)continue;
      let ln=0;const rows=g.filter(row=>{const f=row.every(Boolean);if(f)ln++;return !f});while(rows.length<H)rows.unshift(Array(W).fill(false));
      const hs=[];let holes=0;
      for(let c=0;c<W;c++){let h=0,seen=false;for(let rr=0;rr<H;rr++){if(rows[rr][c]){if(!seen){seen=true;h=H-rr}}else if(seen)holes++}hs.push(h)}
      let bump=0;for(let c=0;c<W-1;c++)bump+=Math.abs(hs[c]-hs[c+1]);
      const sc=-.51*hs.reduce((a,b)=>a+b,0)+.76*ln*3-.36*holes*2.5-.18*bump;
      if(sc>bs){bs=sc;bestP={m,x,y,rot:r}}}
    m=cur.k==='O'?m:rotM(m);}
  return bestP}
function aiStep(){
  if(!cur.plan)cur.plan=aiPlan();const p=cur.plan;if(!p){hardDrop();return}
  if(cur.rc<p.rot){if(!rotate(1))p.rot=cur.rc;else cur.rc++}
  else if(cur.x<p.x)move(1);else if(cur.x>p.x)move(-1);else hardDrop()}

/* ---------- DURUM ---------- */
const fmt=s=>(s/60|0)+':'+String(s%60|0).padStart(2,'0');
const T_START=()=>coarse?'Başlamak için <b>ekrana dokun</b>':'<b>Enter</b> ile başla';
function bestKey(){return 'ntb_'+mode}
function ui(){$('score').textContent=score;$('level').textContent=level;$('lines').textContent=lines;
  if(score>best&&mode!=='aiplay'){best=score;$('best').textContent=best;try{localStorage.setItem(bestKey(),best)}catch(e){}}}
function reset(){grid=emptyGrid();gridVer++;queue=[];hold=null;canHold=true;score=0;level=1;lines=0;combo=0;acc=0;elapsed=0;gt=0;parts=[];flashes=[];popups=[];shocks=[];lockFx=[];
  try{best=Math.max(+localStorage.getItem(bestKey())||0,window.Sess?Sess.bestOf(mode):0)}catch(e){best=0}$('best').textContent=best;$('time').textContent='0:00';ui();spawn(take())}
function showOv(t,d,s){$('ovT').innerHTML=t;$('ovD').innerHTML=d;$('overlay').lastElementChild.innerHTML=s;$('overlay').style.display='flex'}
function setMode(m){window.Sess&&Sess.end(false);mode=m;state='ready';reset();document.querySelectorAll('#modes button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));showOv(MODES[m][0],MODES[m][1],T_START())}
function start(){audio();window.Sess&&Sess.begin();reset();state='play';$('overlay').style.display='none';syncVideoPlayback(true)}
function finish(t,d){state='over';syncVideoPlayback(false);window.Sess&&Sess.end(true);showOv(t,d,coarse?'Tekrar için <b>ekrana dokun</b>':'<b>Enter</b> ile tekrar oyna')}
function gameOver(){if(state!=='play')return;SFX.over();shake=14;finish('OYUN BİTTİ','Skor: <b>'+score+'</b> · Satır: <b>'+lines+'</b> · Süre: <b>'+fmt(elapsed)+'</b>')}
function pause(){if(state==='play'){state='pause';syncVideoPlayback(false);showOv('DURAKLATILDI','',coarse?'Devam için <b>ekrana dokun</b>':'Devam için <b>P</b>')}else if(state==='pause'){state='play';syncVideoPlayback(true);$('overlay').style.display='none'}}
function P(x,y,color,vx,vy,life,spd){const a=Math.random()*6.28,s=Math.random()*spd*60+20;return{x,y,vx:vx*60+Math.cos(a)*s,vy:vy*60+Math.sin(a)*s-30,life,max:life,color:pcol(color),sz:2+Math.random()*3}}

/* ---------- ÇİZİM ---------- */
function cell(g,x,y,color,s=C,gl){if(FX.theme==='bw'){g.shadowBlur=0;g.fillStyle='#ffffff';g.fillRect(x+1,y+1,s-2,s-2);return}
  if(gl===undefined)gl=glowLv(s,true);const sp=sprite(color,s,gl);g.drawImage(sp,x-sp._p,y-sp._p)}
function mini(g,k,cx,cy,s,gl){const m=SH[k],w=m[0].length;let a=9,b=-1;m.forEach((r,i)=>{if(r.some(v=>v)){a=Math.min(a,i);b=Math.max(b,i)}});
  const ox=cx-w*s/2,oy=cy-(b-a+1)*s/2-a*s;m.forEach((r,i)=>r.forEach((v,j)=>v&&cell(g,ox+j*s,oy+i*s,COL[k],s,gl)))}
function draw(dt){
  ctx.drawImage(bgLayer(),0,0);
  if(FX.bass&&(beat>.02||specOn())){ctx.fillStyle=curAcc;
    for(let i=0;i<10;i++){const h=Math.min(1,spec[i]*1.2)*330;ctx.globalAlpha=.14+beat*.16;ctx.fillRect(i*C+2,600-h,C-4,h)}
    ctx.globalAlpha=beat*.14;ctx.fillRect(0,0,300,600);ctx.globalAlpha=1}
  const gl=glowLv(C,true);
  /* oturmuş yığın: yalnızca içerik/renk/parlama değişince (veya 1 sn'de bir, güvenlik için) yeniden çizilir */
  const nowT=performance.now(),sk=gridVer+'|'+colVer+'|'+gl+'|'+FX.theme;
  if(sk!==stK||nowT-stT>1000){stK=sk;stT=nowT;if(!stC){stC=document.createElement('canvas');stC.width=300;stC.height=600;stX=stC.getContext('2d')}const sg=stX;sg.clearRect(0,0,300,600);
    for(let y=0;y<grid.length;y++){const r=grid[y];for(let x=0;x<r.length;x++){const v=r[x];if(v)cell(sg,x*C,y*C,COL[v],C,gl)}}}
  ctx.drawImage(stC,0,0);
  if(cur&&state!=='over'){
    const gy=ghostY();cur.m.forEach((r,i)=>r.forEach((v,j)=>{if(v&&gy+i>=0){ctx.strokeStyle=COL[cur.k];ctx.globalAlpha=.55;ctx.lineWidth=2;ctx.strokeRect((cur.x+j)*C+3,(gy+i)*C+3,C-6,C-6);ctx.globalAlpha=1}}));
    if((mode==='assist'||mode==='aiplay')&&state==='play'){if(!cur.plan)cur.plan=aiPlan();const p=cur.plan;
      if(p){ctx.strokeStyle=ASTC;ctx.shadowColor=ASTC;ctx.shadowBlur=12;ctx.lineWidth=3;ctx.setLineDash([6,4]);
        p.m.forEach((r,i)=>r.forEach((v,j)=>v&&ctx.strokeRect((p.x+j)*C+2,(p.y+i)*C+2,C-4,C-4)));ctx.setLineDash([]);ctx.shadowBlur=0}}
    ctx.globalAlpha=1-Math.min(.5,cur.lt/(TIMING.lock/1000)*.5);cur.m.forEach((r,i)=>r.forEach((v,j)=>v&&cur.y+i>=0&&cell(ctx,(cur.x+j)*C,(cur.y+i)*C,COL[cur.k],C,gl)));ctx.globalAlpha=1}
  lockFx=lockFx.filter(f=>(f.a-=dt*3.5)>0);
  lockFx.forEach(f=>{ctx.fillStyle=COL[f.k];ctx.globalAlpha=Math.min(1,f.a)*f.p*.55;for(let i=0;i<f.c.length;i+=2)ctx.fillRect(f.c[i]*C+1,f.c[i+1]*C+1,C-2,C-2)});ctx.globalAlpha=1;
  shocks=shocks.filter(q=>(q.a-=dt*1.6)>0);
  shocks.forEach(q=>{q.r+=dt*(260+q.n*70);ctx.globalAlpha=Math.min(1,q.a)*(.22+.14*q.n);ctx.strokeStyle=curAcc;ctx.lineWidth=2+q.n*1.5;ctx.beginPath();ctx.arc(150,q.y,q.r,0,6.283);ctx.stroke()});ctx.globalAlpha=1;
  flashes=flashes.filter(f=>(f.a-=dt*4)>0);flashes.forEach(f=>{ctx.fillStyle=`rgba(255,255,255,${f.a})`;ctx.fillRect(0,f.y*C,300,C)});
  /* parçacıklar: yerinde sıkıştırma (yeni dizi yok), shadowBlur yok; parlama önbellekli halo ile */
  const dp=dt*Q.partSpd;let w=0;
  for(let i=0;i<parts.length;i++){const p=parts[i];p.life-=dt;if(p.life<=0)continue;parts[w++]=p;
    p.vy+=500*dp;p.x+=p.vx*dp;p.y+=p.vy*dp;const a=Math.max(0,p.life/p.max);
    if(Q.qual>0&&a>.25&&(Q.qual>1||(i&1)===0)){const h=halo(p.color);ctx.globalAlpha=a*.8;ctx.drawImage(h,p.x+p.sz/2-14,p.y+p.sz/2-14)}
    ctx.globalAlpha=a;ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.sz,p.sz)}
  parts.length=w;
  ctx.globalAlpha=1;
  popups=popups.filter(p=>(p.a-=dt*.7)>0);
  popups.forEach(p=>{p.y-=dt*40;ctx.globalAlpha=Math.min(1,p.a*2);ctx.textAlign='center';ctx.font=(p.big?'700 28px':'700 20px')+" 'Chakra Petch',sans-serif";ctx.fillStyle=TXC;ctx.shadowColor=curAcc;ctx.shadowBlur=Q.qual?14*GLOWK:0;ctx.fillText(p.t,150,Math.max(30,p.y))});
  ctx.globalAlpha=1;ctx.shadowBlur=0;
  /* sarsıntı ve bas vuruşu: tuval içinde değil, CSS dönüşümüyle (kompozitör); yalnızca görsel, oyun koordinatlarına dokunmaz */
  let tx=0,ty=0,sc=1;
  if(FX.shake&&!REDUCE){if(shake>.3){const a=Math.min(shake,14)*Q.shake;tx=Math.round((Math.random()-.5)*a);ty=Math.round((Math.random()-.5)*a);shake*=Math.pow(.88,dt*60/Q.shkd)}else shake=0;
    if(kick>.01)sc=1+kick*.007*RXM*Math.min(1.5,Q.shake)}else{shake=0}
  kick=Math.max(0,kick-dt*5);
  const tf=(tx||ty||sc>1.0001)?'translate('+tx+'px,'+ty+'px) scale('+sc.toFixed(4)+')':'';
  if(tf!==lastTf){lastTf=tf;cv.style.transform=tf}
  /* sıradaki/saklanan: yalnızca içerik, renk ya da parlama değişince yeniden çizilir */
  const glm=glowLv(19,false),nk=queue[0]+queue[1]+queue[2]+'|'+hold+'|'+colVer+'|'+FX.theme+'|'+glm;
  if(nk!==nxKey){nxKey=nk;nx.clearRect(0,0,120,180);queue.slice(0,3).forEach((k,i)=>mini(nx,k,60,30+i*60,19,glm));hd.clearRect(0,0,120,60);if(hold)mini(hd,hold,60,30,19,glm)}}
function frame(t){
  const rdt=(t-t0)/1000||0,dt=Math.min(.05,rdt);t0=t;pollPad();
  const live=!window.Rt||Rt.inGame;   /* oyun görünür değilken analiz/efekt/çizim yok */
  /* görsel/analiz katmanı hata verse bile oyun döngüsü ve oynanış asla durmaz */
  if(live){try{govern(rdt);anAcc+=dt;if(anAcc>=1/Q.anaHzE-.004){if(Q.needAn||GC.on||(Q.autoOn&&Q.vblk>0&&window.VA&&VA.pal))analyse(anAcc,t);anAcc=0}pulse();window.Atmo&&Atmo.frame(dt,t)}catch(e){if(!frame.err){frame.err=1;console.warn('efekt hatası (oyun etkilenmedi):',e)}}}
  else if(beat||EN.a){beat=0;EN.b=EN.m=EN.t=EN.a=0;pulse()}
  if(state==='play'){inputTick(dt);
    elapsed+=dt;const ts=fmt(elapsed);if(ts!==tmStr){tmStr=ts;$('time').textContent=ts}
    acc+=dt*1000;const iv=gravIv();
    if(acc>=iv){acc=0;if(!hit(cur.m,cur.x,cur.y+1)){cur.y++;if(cur.y>cur.my){cur.my=cur.y;cur.rs=0}}}
    if(hit(cur.m,cur.x,cur.y+1)){cur.lt+=dt;if(cur.lt*1000>=TIMING.lock)lock()}else cur.lt=0;
    if(state==='play'&&mode==='chaos'){gt+=dt;if(gt>=10){gt=0;addJunk()}}
    if(state==='play'&&mode==='aiplay'){at+=dt;if(at>.06){at=0;aiStep()}}}
  if(live){try{draw(dt)}catch(e){if(!frame.derr){frame.derr=1;console.warn('çizim hatası:',e)}}}requestAnimationFrame(frame)}

/* ---------- KONTROLLER ---------- */
const ACTS=['left','right','soft','cw','ccw','hard','hold','pause','music'];
const LBL={left:'Sola',right:'Sağa',soft:'Hızlı düş',cw:'Döndür (saat yönü)',ccw:'Ters döndür',hard:'Anında bırak',hold:'Sakla',pause:'Duraklat / Başlat',music:'Müzik aç/kapat'};
const DEF={keys:{left:'KeyA',right:'KeyD',soft:'KeyS',cw:'KeyL',ccw:'KeyK',hard:'Space',hold:'KeyE',pause:'KeyP',music:'KeyM'},pad:{left:14,right:15,soft:13,cw:0,ccw:1,hard:12,hold:5,pause:9,music:''}};
/* Sabit oyun hissi (kullanıcı değiştiremez): kilit 0,5 sn + 15 hamle sıfırlama (Tetris Guideline), ARR 2 kare ≈ 33 ms, DAS 150 ms (Puyo Puyo Tetris), hızlı düşme = yer çekimi x20 (en az 1 kare/satır) */
const TIMING=Object.freeze({das:150,arr:33,lock:500,soft:20});
const gravIv=()=>mode==='zen'?900:Math.max(70,800*Math.pow(.84,level-1));
let S=JSON.parse(JSON.stringify(DEF));
try{const o=JSON.parse(localStorage.getItem('ntset'));if(o)S={...S,...o,keys:{...S.keys,...o.keys},pad:{...S.pad,...o.pad}}}catch(e){}
const saveS=()=>{try{localStorage.setItem('ntset',JSON.stringify(S))}catch(e){}};
const ARW={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'soft',ArrowUp:'cw'};
const kname=c=>!c?'—':c.replace('Key','').replace('Arrow','').replace('Digit','').replace('Space','Boşluk');
const PN={0:'A',1:'B',2:'X',3:'Y',4:'LB',5:'RB',6:'LT',7:'RT',8:'Geri',9:'Start',12:'↑',13:'↓',14:'←',15:'→'};
const pname=i=>i===''||i==null?'—':(PN[i]||'Tuş '+i);
const dn={},rp={},pa={};let listening=null,prev={};
function act(a){
  if(a==='pause'){if(state==='ready'||state==='over')start();else pause();return}
  if(a==='music'){musicOn=!musicOn;toast(musicOn?'Oyun müziği açık':'Oyun müziği kapalı');return}
  if(state!=='play'||mode==='aiplay')return;
  switch(a){case 'left':move(-1);break;case 'right':move(1);break;case 'soft':softDrop();break;case 'cw':rotate(1);break;case 'ccw':rotate(-1);break;case 'hold':doHold();break;case 'hard':hardDrop()}}
function press(a){if(dn[a]!==undefined)return;dn[a]=0;rp[a]=0;act(a)}
function release(a){delete dn[a]}
function inputTick(dt){
  for(const a of ['left','right','soft']){if(dn[a]===undefined)continue;dn[a]+=dt;
    const o=a==='left'?'right':a==='right'?'left':null;if(o&&dn[o]!==undefined&&dn[o]<dn[a])continue;
    const delay=a==='soft'?0:TIMING.das/1000,rate=a==='soft'?Math.max(1/60,gravIv()/TIMING.soft/1000):TIMING.arr/1000;
    if(dn[a]>=delay-1e-4){if(a!=='soft'&&rp[a]===0)rp[a]=rate;rp[a]+=dt;let n=0;while(rp[a]>=rate&&n++<10){rp[a]-=rate;act(a)}}}}
function bind(a,t,v){if(v!==''&&v!=null)ACTS.forEach(o=>{if(S[t][o]===v)S[t][o]=''});S[t][a]=v;saveS();help()}
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'&&e.target.type==='text')return;
  if(listening){e.preventDefault();if(listening.t==='keys'&&e.code!=='Escape')bind(listening.a,'keys',e.code);listening=null;buildSet();return}
  if(e.code==='Escape'){
  }
  if(document.querySelector('.modal.open'))return;
  if(e.code==='Enter'&&(state==='ready'||state==='over')){start();return}
  const a=ACTS.find(x=>S.keys[x]===e.code)||ARW[e.code];
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(a&&!e.repeat)press(a)});
addEventListener('keyup',e=>{const a=ACTS.find(x=>S.keys[x]===e.code)||ARW[e.code];if(a)release(a)});
addEventListener('blur',()=>{for(const k in dn)delete dn[k]});
function pollPad(){
  const g=[...(navigator.getGamepads?navigator.getGamepads():[])].find(x=>x&&x.connected);if(!g)return;
  const st={};g.buttons.forEach((b,i)=>st[i]=b.pressed);
  if(g.axes[0]<-.5)st[14]=true;if(g.axes[0]>.5)st[15]=true;if(g.axes[1]>.6)st[13]=true;
  if(listening&&listening.t==='pad'){const i=Object.keys(st).find(i=>st[i]&&!prev[i]);if(i!==undefined){bind(listening.a,'pad',+i);listening=null;buildSet()}}
  else ACTS.forEach(a=>{const b=S.pad[a];if(b===''||b==null)return;const on=!!st[b];if(on&&!pa[a]){pa[a]=1;press(a)}else if(!on&&pa[a]){pa[a]=0;release(a)}});
  prev=st}
addEventListener('gamepadconnected',()=>popups.push({t:'GAMEPAD BAĞLANDI',y:300,a:1,big:false}));
$('overlay').addEventListener('pointerdown',()=>{if(state==='ready'||state==='over')start();else if(state==='pause')pause()});

/* ---------- DOKUNMATİK TUŞLAR ---------- */
document.querySelectorAll('#gb [data-a]').forEach(b=>{const a=b.dataset.a;
  const pd=e=>{e.preventDefault();audio();try{b.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('on');press(a);if(FX.vib&&navigator.vibrate)navigator.vibrate(8)};
  const pu=()=>{b.classList.remove('on');release(a)};
  b.addEventListener('pointerdown',pd);['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,pu));
  b.addEventListener('contextmenu',e=>e.preventDefault())});

function help(){const k=a=>'<b style="color:var(--text)">'+kname(S.keys[a])+'</b>';
  $('help').innerHTML=k('left')+' '+k('right')+' yan · '+k('soft')+' düş<br>'+k('ccw')+' '+k('cw')+' döndür · '+k('hard')+' bırak<br>'+k('hold')+' sakla · '+k('pause')+' dur · '+k('music')+' müzik'}
function buildSet(){const b=$('setBody');if(!b)return;b.innerHTML='<div class="row" style="color:var(--dim)"><span>Eylem</span><span>Klavye</span><span>Gamepad</span></div>';
  ACTS.forEach(a=>{const r=document.createElement('div');r.className='row';r.innerHTML='<span>'+LBL[a]+'</span>';
    [['keys',kname],['pad',pname]].forEach(([t,f])=>{const x=document.createElement('button');x.className='btn';const on=listening&&listening.a===a&&listening.t===t;x.textContent=on?'Bas…':f(S[t][a]);if(on)x.style.borderColor='var(--acc)';x.onclick=()=>{listening={a,t};buildSet()};r.appendChild(x)});b.appendChild(r)});
  const rs=document.createElement('button');rs.className='btn';rs.textContent='Varsayılanlara dön';rs.onclick=()=>{S=JSON.parse(JSON.stringify(DEF));saveS();buildSet();help()};b.appendChild(rs)}

function toast(t){let d=$('toast');if(!d){d=document.createElement('div');d.id='toast';d.setAttribute('role','status');d.setAttribute('aria-live','polite');document.body.appendChild(d)}d.textContent=t;d.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>d.classList.remove('on'),3500)}
const note=t=>{if(t)toast(t)};
/* ---------- PROFİL, TEMA, EFEKT ---------- */
const FX0={theme:'neon',acc:'#00f0ff',auto:true,shake:true,glow:true,part:100,pmode:'piece',vol:100,mvol:100,svol:100,bass:true,bsens:100,vmute:true,vib:true,genre:true,gstr:60,avol:80,rvol:70,vsnd:100,vmode:'own',vfx:60,atmo:true,afx:70};
const FX={theme:'neon',acc:'#35e6ff',auto:true,shake:true,glow:true,part:100,pmode:'piece',vol:100,mvol:100,svol:100,bass:true,bsens:100,vmute:true,vib:true,genre:true,gstr:60,avol:80,rvol:70,vsnd:100,vmode:'own',vfx:60,atmo:true,afx:70};
let prof,pid='guest',curAcc='#35e6ff',pt=0,hue=190;
const ls=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const fmtT=s=>{s=s|0;const h=s/3600|0,m=(s%3600)/60|0;return h?h+' sa '+m+' dk':m?m+' dk '+s%60+' sn':s+' sn'};
function pcol(c){return FX.pmode==='theme'?curAcc:FX.pmode==='rainbow'?'hsl('+((Math.random()*12|0)*30)+' 90% 60%)':c}
function pushP(x,y,c,vx,vy,l,sp){if(parts.length>=Q.pmaxE)return;const n=Q.part;if(Math.random()<Math.min(1,n))parts.push(P(x,y,c,vx,vy,l,sp));if(n>1&&parts.length<Q.pmaxE&&Math.random()<n-1)parts.push(P(x,y,c,vx,vy,l,sp))}
function loadProf(id){let p=null;try{p=JSON.parse(ls('ntp_'+id))}catch(e){}
  prof=p||{name:id==='guest'?'Misafir':'Oyuncu',time:0,games:0,lines:0,best:{},th:{}};pid=id;Object.assign(FX,prof.th||{});prof.mt=prof.mt||(prof.th||{})._mt||{};prof.mg=prof.mg||(prof.th||{})._mg||{};delete FX._mt;delete FX._mg;delete FX._rd;try{localStorage.setItem('ntcur',id)}catch(e){}resetTheme();syncAudioUI();window.fxInit&&fxInit()}
function saveProf(){let rd={};try{rd={loop:R.loop,shuf:R.shuf}}catch(e){}prof.th={...FX,_mt:prof.mt||{},_mg:prof.mg||{},_rd:rd};try{localStorage.setItem('ntp_'+pid,JSON.stringify(prof))}catch(e){}if(user)cloudSoon()}
function resetTheme(){const R=document.documentElement.style;document.documentElement.dataset.th=FX.theme||'neon';setPalette(FX.theme||'neon');if(FX.theme&&FX.theme!=='neon'){['--bg','--panel','--line','--glow','--acc'].forEach(k=>R.removeProperty(k));curAcc=FX.theme==='bw'?'#ffffff':'#e08fd0';return}['--bg','--panel','--line','--glow'].forEach(k=>R.removeProperty(k));R.setProperty('--acc',(FX.acc==='#35e6ff'?'#00f0ff':FX.acc));curAcc=(FX.acc==='#35e6ff'?'#00f0ff':FX.acc);($('col')||{}).value=(FX.acc==='#35e6ff'?'#00f0ff':FX.acc)}
function applyTheme(h,s){h=Math.round(h);if(FX.theme==='bw')return;if(FX.theme==='pastel'){const Q=document.documentElement.style;curAcc='hsl('+h+' 70% 62%)';Q.setProperty('--acc',curAcc);Q.setProperty('--bg','hsl('+h+' 55% 94%)');Q.setProperty('--panel','hsl('+h+' 60% 98%)');Q.setProperty('--line','hsl('+h+' 40% 84%)');Q.setProperty('--glow','hsl('+h+' 60% 90%)');return}const R=document.documentElement.style;curAcc='hsl('+h+' '+Math.round(s*100)+'% 58%)';
  R.setProperty('--acc',curAcc);R.setProperty('--bg','hsl('+h+' 45% 5%)');R.setProperty('--panel','hsl('+h+' 35% 10%)');R.setProperty('--line','hsl('+h+' 30% 22%)');R.setProperty('--glow','hsl('+h+' 50% 18%)')}
function renderHdr(){const b=$('profBtn');if(!b)return;b.textContent='👤';const s=document.createElement('span');s.className='pn';s.textContent=' '+(window.Auth?Auth.label():prof.name);b.appendChild(s)}
function closeAll(){listening=null;document.querySelectorAll('.modal').forEach(m=>m.classList.remove('open'))}
addEventListener('pagehide',saveProf);
loadProf(ls('ntcur')||'guest');

const R={ri:-1,ti:-1,loop:true,shuf:true};
help();setMode('classic');requestAnimationFrame(frame);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play'){pause();if(typeof toast==='function')toast('Sekme değişti: oyun duraklatıldı')}});
