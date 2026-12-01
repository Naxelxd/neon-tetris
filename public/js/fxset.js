/* ====================== EFEKT AYARLARI ======================
   Tek kaynak: FX içindeki sayısal parametreler (aşağıdaki FXG tablosu). Basit seviyeler (Kapalı/Az/Orta/Yüksek) ve profiller
   bu parametreleri YAZAR; hangi seviye/profil seçili görünecekse parametrelerden TÜRETİLİR. Böylece iki çelişen sistem olmaz:
   gelişmiş ayar değişince ilgili basit ayar «Özel» olur. fxApply() parametreleri Q'ya (çalışma değerleri) ve eski bayraklara (FX.bass...) derler. */
/* satır: [anahtar, etiket, açıklama, tür(r=çubuk,s=seçim,c=anahtar), min|seçenekler, max, adım, birim] */
const FXG=[
 ['Ses analizi',[
  ['bsens','Bass hassasiyeti','Bas vuruşlarını ne kadar kolay yakalayıp ne güçlü yansıttığı.','r',0,200,5,'%'],
  ['msens','Mid frekans hassasiyeti','Vokal ve enstrüman vuruşlarına tepki.','r',0,200,5,'%'],
  ['tsens','Treble hassasiyeti','Tiz vuruşlara (hi-hat, parıltı) tepki.','r',0,200,5,'%'],
  ['rsens','Ses tepkisi hassasiyeti','Tüm müzik tepkilerinin genel gücü.','r',0,200,5,'%'],
  ['anaHz','Ses analizi güncelleme sıklığı','Saniyede kaç kez analiz edilir. Düşük = hafif.','s',[[20,'20 Hz · hafif'],[30,'30 Hz'],[45,'45 Hz'],[60,'60 Hz · en akıcı']]]]],
 ['Video renk analizi',[
  ['vHz','Renk örnekleme sıklığı','Videodan saniyede kaç kez renk okunur.','s',[[2,'2 Hz'],[4,'4 Hz'],[6,'6 Hz'],[8,'8 Hz'],[12,'12 Hz']]],
  ['vSmooth','Renk geçişlerinin yumuşaklığı','Yüksek = renkler daha yavaş ve yumuşak değişir.','r',0,100,5,'%'],
  ['afx','Video çevresindeki ışık yoğunluğu','Medya penceresinden yayılan ışığın gücü.','r',0,150,5,'%'],
  ['vReach','Wave yayılma mesafesi','Işık ve dalgaların ekranda ne kadar uzağa ulaşacağı.','r',50,150,5,'%'],
  ['vReact','Renk değişimlerine tepki hızı','Video rengi değişince efektlerin ne kadar çabuk uyum sağlayacağı.','r',0,100,5,'%'],
  ['vfx','Video hareket efekti','Videodaki parlaklık ve hareketin arka plana yansıması.','r',0,100,5,'%'],
  ['vBlk','Video renginin bloklara etkisi','Blok renklerinin video tonuna ne kadar yaklaşacağı.','r',0,100,5,'%'],
  ['vPal','Video renginin ışığa etkisi','Arka plan ışığının video renginden mi, müzik türünden mi geleceği.','r',0,100,5,'%'],
  ['auto','Arayüz rengi videoyu takip etsin','Vurgu rengi videonun baskın tonuna uyar.','c']]],
 ['Görsel efektler',[
  ['gInt','Genel efekt yoğunluğu','Bütün efektlerin ana çarpanı.','r',0,135,5,'%'],
  ['fGlow','Glow yoğunluğu','Blokların ve ışıkların temel parlaması.','r',0,200,5,'%'],
  ['fWaveSpd','Arka plan dalga hızı','Dalgaların ve ışık lekelerinin hareket hızı.','r',25,200,5,'%'],
  ['fWaveDen','Arka plan dalga yoğunluğu','Aynı anda kaç dalga çıkacağı.','r',0,200,5,'%'],
  ['fBlkGlow','Blok parlama yoğunluğu','Bas vuruşunda blokların parlaması.','r',0,200,5,'%'],
  ['fBlkSens','Blokların müziğe tepki hassasiyeti','Blok parlamasının müzikle bağlantısı.','r',0,200,5,'%'],
  ['part','Partikül sayısı','Üretilen parçacık miktarı.','r',0,200,5,'%'],
  ['fPartSpd','Partikül hareket hızı','Parçacıkların ne kadar hızlı hareket edeceği.','r',25,200,5,'%'],
  ['shk','Titreşim hassasiyeti','Ekran titreşiminin şiddeti.','r',0,200,5,'%'],
  ['shkd','Titreşim süresi','Titreşimin ne kadar sürede sönümleneceği.','r',25,200,5,'%']]],
 ['Performans',[
  ['pFps','Efekt FPS limiti','Arka plan ışık/dalga katmanının saniyedeki kare sayısı. Oyun kendi hızında çalışır.','s',[[30,'30 FPS'],[45,'45 FPS'],[60,'60 FPS']]],
  ['pQual','Efekt kalitesi','Işık katmanının çözünürlüğü ve detayı.','s',[[0,'Düşük'],[1,'Orta'],[2,'Yüksek']]],
  ['vHz','Video analiz sıklığı','Renk örnekleme sıklığı ile aynı ayardır.','s',[[2,'2 Hz'],[4,'4 Hz'],[6,'6 Hz'],[8,'8 Hz'],[12,'12 Hz']]],
  ['pMax','Partikül maksimum sayısı','Aynı anda ekranda olabilecek en çok parçacık.','r',20,400,10,''],
  ['pLow','Düşük performans modu','Zayıf cihazlar için ek sınırlar (FPS, kalite, parçacık, analiz sıklığı düşer).','c'],
  ['pAuto','Otomatik kalite','Akıcılık düşerse efektleri geçici olarak hafifletir.','c']]]];
const FXP={};FXG.forEach(([,rows])=>rows.forEach(r=>{FXP[r[0]]=FXP[r[0]]||{u:r[7]||'',t:r[3]}}));window.FXP=FXP;
/* basit seviyeler [Kapalı, Az, Orta, Yüksek]: her seviye, sahip olduğu parametreleri yazar */
const LV={gen:{gInt:[0,60,100,135]},
  bass:{bsens:[0,70,100,140],fBlkSens:[0,60,100,140],fBlkGlow:[0,60,100,140]},
  shake:{shk:[0,50,100,150]},
  video:{vfx:[0,30,60,100],vBlk:[0,60,100,100],vPal:[0,50,100,100],auto:[false,true,true,true]},
  part:{part:[0,50,100,160]}};
const LVN=['Kapalı','Az','Orta','Yüksek'];
const LVD=[['gen','Genel efekt yoğunluğu','Tüm görsel efektlerin ana ayarı. Kapalıyken hiçbir efekt ve analiz çalışmaz.'],
  ['bass','Bass tepkisi','Bas vuruşlarının ışıklara, bloklara ve efektlere ne kadar güçlü yansıyacağı.'],
  ['shake','Ekran titreşimi','Bas vuruşlarında ve önemli oyun olaylarında oluşan titreşimin şiddeti.'],
  ['video','Video renk efektleri','Videodan alınan renklerin arka plana ve oyun alanına etkisi.'],
  ['part','Parçacık efektleri','Müzik ve oyun olaylarına bağlı parçacıkların yoğunluğu.']];
/* profiller: seviye indeksleri + öteki tüm parametreler */
const PFN={perf:'Performans',bal:'Dengeli',qual:'Kalite'};
const PF={
 perf:{l:[1,1,1,1,1],a:{afx:50,msens:80,tsens:80,rsens:90,anaHz:20,vHz:4,vSmooth:50,vReach:80,vReact:50,fGlow:60,fWaveSpd:80,fWaveDen:60,fPartSpd:100,shkd:100,pFps:30,pQual:0,pMax:60,pLow:false,pAuto:true}},
 bal:{l:[2,2,2,2,2],a:{afx:70,msens:100,tsens:100,rsens:100,anaHz:45,vHz:6,vSmooth:50,vReach:100,vReact:50,fGlow:100,fWaveSpd:100,fWaveDen:100,fPartSpd:100,shkd:100,pFps:45,pQual:1,pMax:150,pLow:false,pAuto:true}},
 qual:{l:[3,3,3,3,3],a:{afx:100,msens:110,tsens:110,rsens:110,anaHz:60,vHz:12,vSmooth:50,vReach:120,vReact:60,fGlow:125,fWaveSpd:110,fWaveDen:130,fPartSpd:110,shkd:100,pFps:60,pQual:2,pMax:300,pLow:false,pAuto:true}}};
const LVK=['gen','bass','shake','video','part'];
function fxFlat(name){const o={...PF[name].a};PF[name].l.forEach((i,n)=>{const t=LV[LVK[n]];for(const k in t)o[k]=t[k][i]});return o}
const fxDefaults=()=>fxFlat(coarse?'perf':'bal');   /* mobil/dokunmatik cihazda hafif profil */
function fxLevelOf(n){const t=LV[n];for(let i=0;i<4;i++){let ok=true;for(const k in t){const v=FX[k],w=t[k][i];if(typeof w==='boolean'?!!v!==w:+v!==w){ok=false;break}}if(ok)return i}return -1}
function fxProfOf(){for(const p in PF){const f=fxFlat(p);let ok=true;for(const k in f){const v=FX[k],w=f[k];if(typeof w==='boolean'?!!v!==w:+v!==w){ok=false;break}}if(ok)return p}return ''}
/* parametreler -> Q (çalışma değerleri) + eski bayraklar (kodun geri kalanı bunları okur) */
function fxApply(){
  const n=(k,d)=>{const v=+FX[k];return isFinite(v)?v:d},m=Math.max(0,n('gInt',100))/100,was=Q.autoOn;
  Q.master=m;Q.bsens=n('bsens',100);Q.bass=Q.bsens/100*m;Q.msens=n('msens',100)/100;Q.tsens=n('tsens',100)/100;Q.rsens=n('rsens',100)/100;
  Q.blkS=n('fBlkSens',100)/100*m;Q.blkG=n('fBlkGlow',100)/100*m;Q.glow=n('fGlow',100)/100*m;Q.shake=n('shk',100)/100*m;Q.shkd=Math.max(.25,n('shkd',100)/100);
  Q.part=n('part',100)/100*m;Q.partSpd=n('fPartSpd',100)/100;Q.pmax=n('pMax',150);
  Q.vid=n('vfx',60)/100*m;Q.vblk=n('vBlk',100)/100*m;Q.vpal=n('vPal',100)/100*m;Q.light=n('afx',70)/100*m;
  Q.reach=n('vReach',100)/100;Q.tau=.2+1.6*n('vSmooth',50)/100;Q.vk=.15+.45*n('vReact',50)/100;Q.blkEase=.6/Q.tau;
  Q.wspd=n('fWaveSpd',100)/100;Q.wden=n('fWaveDen',100)/100*m;
  Q.fps=n('pFps',45);Q.qual=Math.max(0,Math.min(2,n('pQual',1)|0));Q.vHz=n('vHz',6);Q.anaHz=n('anaHz',45);Q.low=!!FX.pLow;Q.auto=FX.pAuto!==false;
  if(Q.low){Q.fps=Math.min(Q.fps,30);Q.qual=0;Q.vHz=Math.min(Q.vHz,4);Q.anaHz=Math.min(Q.anaHz,20);Q.pmax=Math.min(Q.pmax,60);Q.part*=.6}
  FX.bass=m>0&&Q.bsens>0;FX.shake=m>0&&n('shk',100)>0;FX.glow=m>0&&n('fGlow',100)>0;FX.atmo=m>0&&n('afx',70)>0;
  Q.autoOn=!!FX.auto&&m>0;if(was&&!Q.autoOn)resetTheme();
  Q.needAn=!!(FX.bass||FX.atmo||(FX.genre&&m>0));
  qDerive()}
/* yükleme / profil değişimi: eski sürüm ayarlarını yeni sisteme taşır, eksik anahtarları varsayılanla doldurur */
function fxInit(){
  const saved=(prof&&prof.th)||{},D=fxDefaults(),legacy=saved.fxv!==2&&('bass' in saved||'part' in saved||'shake' in saved),keep=saved.fxv===2||legacy;let mig=saved.fxv!==2;
  for(const k in D)FX[k]=(keep&&k in saved)?saved[k]:D[k];
  if(legacy){if(saved.bass===false){FX.bsens=0;FX.fBlkSens=0;FX.fBlkGlow=0}if(saved.shake===false)FX.shk=0;if(saved.glow===false)FX.fGlow=0;if(saved.atmo===false)FX.afx=0}
  FX.fxv=2;fxApply();if(mig){try{saveProf()}catch(e){}}}
Object.assign(FX0,fxDefaults(),{fxv:2});   /* «varsayılana döndür» yeni anahtarları da kapsasın */
/* ---------- arayüz ---------- */
const fxFmt=(k,v)=>FXP[k].t==='r'?(v+FXP[k].u):v;
function fxRow(r){const[k,l,d,t,a,b,st]=r,v=FX[k];let ctl;
  if(t==='r')ctl='<input type="range" min="'+a+'" max="'+b+'" step="'+st+'" value="'+v+'" data-fx="'+k+'"><b>'+fxFmt(k,v)+'</b>';
  else if(t==='s')ctl='<select data-fx="'+k+'">'+a.map(([x,n])=>'<option value="'+x+'"'+(+v===x?' selected':'')+'>'+n+'</option>').join('')+'</select>';
  else ctl='<input type="checkbox" data-fx="'+k+'"'+(v?' checked':'')+'>';
  return '<label class="rw fxr"><span>'+l+'<small>'+d+'</small></span>'+ctl+'</label>'}
let fxAdvOpen=false;
function fxSection(){const pf=fxProfOf();
  return '<div class="card" id="fxCard"><h3>✨ Görsel efektler</h3><p class="dim">Oyunun ne kadar canlı olacağını seç. Değişiklikler anında uygulanır ve kaydedilir.</p>'+
   '<div class="profs" role="group" aria-label="Performans profili">'+Object.keys(PFN).map(p=>'<button type="button" data-act="fxprof" data-p="'+p+'"'+(pf===p?' class="on"':'')+'>'+PFN[p]+'</button>').join('')+'<button type="button" id="fxCus" disabled'+(pf?'':' class="on"')+'>Özel</button></div>'+
   LVD.map(([n,t,d])=>'<div class="lvr"><div class="lvt"><b>'+t+'<em data-cus="'+n+'"'+(fxLevelOf(n)>=0?' hidden':'')+'>Özel</em></b><small>'+d+'</small></div><div class="seg4" role="group" aria-label="'+t+'">'+
     LVN.map((x,i)=>'<button type="button" data-act="fxlv" data-n="'+n+'" data-i="'+i+'"'+(fxLevelOf(n)===i?' class="on"':'')+'>'+x+'</button>').join('')+'</div></div>').join('')+
   '<button type="button" class="fxacc" data-act="fxadv" aria-expanded="'+fxAdvOpen+'" aria-controls="fxAdv"><span class="arw">↓</span> Gelişmiş Efekt Ayarları</button>'+
   '<div class="fxadv'+(fxAdvOpen?' open':'')+'" id="fxAdv"><div>'+FXG.map(([g,rows])=>'<div class="fxg"><h4>'+g+'</h4>'+rows.map(fxRow).join('')+'</div>').join('')+'</div></div>'+
   '<div class="row" style="margin-top:12px"><button class="btn" data-act="fxreset" type="button">↺ Varsayılan Ayarlara Dön</button></div></div>'}
function fxSync(){const c=document.getElementById('fxCard');if(!c)return;
  c.querySelectorAll('[data-fx]').forEach(e=>{const k=e.dataset.fx,v=FX[k];if(e.type==='checkbox')e.checked=!!v;else if(e.tagName==='SELECT')e.value=String(v);else{if(+e.value!==+v)e.value=v;const b=e.parentNode.querySelector('b');if(b)b.textContent=fxFmt(k,v)}});
  LVD.forEach(([n])=>{const i=fxLevelOf(n);c.querySelectorAll('[data-act=fxlv][data-n='+n+']').forEach(b=>{const on=+b.dataset.i===i;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});const bd=c.querySelector('[data-cus='+n+']');if(bd)bd.hidden=i>=0});
  const pf=fxProfOf();c.querySelectorAll('[data-act=fxprof]').forEach(b=>b.classList.toggle('on',b.dataset.p===pf));const cu=c.querySelector('#fxCus');if(cu)cu.classList.toggle('on',!pf)}
function fxChanged(k){if(FXP[k]||k==='acc'){fxApply();fxSync()}}
acts.fxlv=b=>{const t=LV[b.dataset.n],i=+b.dataset.i;for(const k in t)FX[k]=t[k][i];fxApply();fxSync();saveProf()};
acts.fxprof=b=>{Object.assign(FX,fxFlat(b.dataset.p));fxApply();fxSync();saveProf()};
acts.fxadv=b=>{fxAdvOpen=!fxAdvOpen;b.setAttribute('aria-expanded',fxAdvOpen);const a=document.getElementById('fxAdv');if(a)a.classList.toggle('open',fxAdvOpen)};
acts.fxreset=()=>{Object.assign(FX,fxDefaults());fxApply();fxSync();saveProf();toast('Efekt ayarları varsayılana döndü.')};
fxInit();
