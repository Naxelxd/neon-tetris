/* Neon Tetris Arena – uygulama katmanı: router · hesap · oturum/istatistik · medya · sayfalar
   Oyun motoru js/game.js'tedir (global değişkenlerini paylaşır: mode, state, score, FX, prof, user, sb ...). */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const fmtN=n=>Math.round(n||0).toLocaleString('tr-TR');
const fmtD=t=>t?new Date(t).toLocaleDateString('tr-TR',{day:'numeric',month:'short',year:'numeric'}):'—';
const loadScript=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
const MODE_IC={classic:'🧱',assist:'🧠',aiplay:'🤖',sprint:'⏱',zen:'🧘',chaos:'🗑'};
const MODE_CL={classic:['#35e6ff','#06182a'],assist:['#ffd23f','#2a2208'],aiplay:['#b66bff','#1a0a2e'],sprint:['#ff4d6d','#2a0a12'],zen:['#4dff88','#07241a'],chaos:['#ff9a3d','#2a1608']};
const acts={};
const nm=m=>(MODES[m]||[m])[0];

/* ================= OTURUM TAKİBİ + İSTATİSTİK ================= */
const Sess=(()=>{
  let ss=null,iv=0,db=[],flushing=false;
  const pk=u=>u==='g'?'nt_s_g':'nt_p_'+u,uid=()=>user?user.id:'g';
  const rid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c=='x'?r:r&3|8).toString(16)});
  const all=()=>{const m=new Map();(uid()==='g'?lsGet(pk('g'),[]):[...db,...lsGet(pk(uid()),[])]).forEach(s=>m.set(s.id,s));return[...m.values()]};
  const ck=()=>{if(ss)lsSet('nt_active',{...ss,uid:uid(),d:Math.round(elapsed),score,lines,level})};
  function begin(){if(mode==='aiplay')return;end(false);ss={id:rid(),mode,started_at:new Date().toISOString()};clearInterval(iv);iv=setInterval(ck,5000);ck()}
  function end(done){if(!ss)return;const s={id:ss.id,mode:ss.mode,started_at:ss.started_at,duration_seconds:Math.round(elapsed),score,lines,level,completed:!!done};ss=null;clearInterval(iv);try{localStorage.removeItem('nt_active')}catch(e){}
    if(s.duration_seconds<3&&!done)return;const prev=bestOf(s.mode);commit(s,uid());
    if(done&&s.score>0){if(prev>0&&s.score>prev)toast('🏆 Yeni rekor! '+fmtN(s.score));persist()}}
  function commit(s,u){const l=lsGet(pk(u),[]);if(!l.some(x=>x.id===s.id)){l.push(s);lsSet(pk(u),l.slice(-2000))}
    if(u!=='g'&&user&&user.id===u)flush();Pg.live&&Pg.live()}
  async function flush(){if(!sb||!user||flushing)return;const u=user.id,p=lsGet(pk(u),[]);if(!p.length)return;flushing=true;
    try{const r=await sb.from('game_sessions').upsert(p.map(s=>({...s,user_id:u})),{onConflict:'id',ignoreDuplicates:true});
      if(r.error){note('İstatistik şimdilik kaydedilemedi, tekrar denenecek.');return}
      const ids=new Set(p.map(s=>s.id));db=[...db.filter(x=>!ids.has(x.id)),...p];lsSet(pk(u),lsGet(pk(u),[]).filter(x=>!ids.has(x.id)));
      sb.from('profiles').upsert({id:u,last_mode:p[p.length-1].mode,updated_at:new Date().toISOString()}).then(()=>{})}
    finally{flushing=false}}
  async function load(){db=[];if(!sb||!user)return;const r=await sb.from('game_sessions').select('id,mode,started_at,duration_seconds,score,lines,level,completed').order('started_at',{ascending:false}).limit(5000);if(!r.error)db=r.data||[]}
  function recover(){const a=lsGet('nt_active',null);try{localStorage.removeItem('nt_active')}catch(e){}
    if(a&&a.id&&a.d>=3)commit({id:a.id,mode:a.mode,started_at:a.started_at,duration_seconds:a.d,score:a.score||0,lines:a.lines||0,level:a.level||1,completed:false},a.uid||'g')}
  const bestOf=m=>all().filter(s=>s.mode===m).reduce((a,s)=>Math.max(a,s.score||0),0);
  function calc(L=all()){L=L.filter(s=>s.duration_seconds>=3||s.completed);const T={time:0,games:L.length,score:0,cn:0,max:0,lines:0,per:{},last:null,most:null};let lt=0;
    for(const s of L){const p=T.per[s.mode]||(T.per[s.mode]={time:0,plays:0,max:0,sum:0,n:0,last:0});const t=+new Date(s.started_at);
      T.lines+=s.lines||0;p.time+=s.duration_seconds;p.plays++;p.max=Math.max(p.max,s.score);p.last=Math.max(p.last,t);T.time+=s.duration_seconds;T.max=Math.max(T.max,s.score);
      if(s.completed){p.sum+=s.score;p.n++;T.score+=s.score;T.cn++}if(t>lt){lt=t;T.last=s.mode}}
    T.avg=T.cn?T.score/T.cn:0;T.streak=streak(L);T.today=today(L);let mp=0;for(const m in T.per)if(T.per[m].plays>mp){mp=T.per[m].plays;T.most=m}return T}
  const reset=()=>{db=[]};
  const info={ok:true,persisted:null};
  function initInfo(){try{localStorage.setItem('nt_t','1');localStorage.removeItem('nt_t');info.ok=true}catch(e){info.ok=false}
    try{navigator.storage&&navigator.storage.persisted&&navigator.storage.persisted().then(p=>{info.persisted=p})}catch(e){}}
  function persist(){try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().then(p=>{info.persisted=p})}catch(e){}}
  function streak(L=all()){const d=new Set(L.filter(s=>s.duration_seconds>=3||s.completed).map(s=>new Date(s.started_at).toDateString()));let n=0;const c=new Date();c.setHours(12,0,0,0);if(!d.has(c.toDateString()))c.setDate(c.getDate()-1);while(d.has(c.toDateString())){n++;c.setDate(c.getDate()-1)}return n}
  function today(L=all()){const a=new Date();a.setHours(0,0,0,0);return L.filter(s=>+new Date(s.started_at)>=+a).reduce((x,s)=>x+s.duration_seconds,0)}
  addEventListener('pagehide',()=>end(false));
  addEventListener('online',flush);
  return{begin,end,flush,load,recover,all,calc,bestOf,reset,commit,pk,info,initInfo,persist,streak,today}
})();

/* ================= HESAP ================= */
const Auth=(()=>{
  const A={p:null,booted:false};
  A.label=()=>user?(A.p&&(A.p.username||A.p.name))||user.email||'Hesap':(lsGet('ntwel','')?'Misafir':'Giriş');
  A.out=false;const SITE=()=>(window.CFG&&CFG.siteUrl)||location.origin;A.site=SITE;
  A.init=async()=>{if(!window.CFG||!CFG.url||!CFG.key)return;
    try{await Promise.race([loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.js'),new Promise((_,j)=>setTimeout(j,8000))]);
      sb=supabase.createClient(CFG.url,CFG.key);const r=await sb.auth.getSession();if(r.data.session){user=r.data.session.user;await A.onUser()}
      sb.auth.onAuthStateChange((ev,ses)=>{const u=ses?ses.user:null;console.info('[auth]',ev,u?u.id:null);if(ev==='PASSWORD_RECOVERY'){A.rec=true;history.replaceState(null,'','/account');A.booted&&Rt.render()}if((u&&u.id)!==(user&&user.id)){if(!u&&user&&!A.out)note('Oturumun sona erdi. Devam etmek için tekrar giriş yap.');user=u;A.onUser()}})}
    catch(e){sb=null;note('Hesap sunucusuna bağlanılamadı; misafir olarak devam edebilirsin.')}};
  let oq=Promise.resolve();A.onUser=()=>oq=oq.then(()=>A._u()).catch(e=>console.error('[auth] onUser',e));
  A._u=async()=>{try{if(user){lsSet('ntwel','u');loadProf('u_'+user.id);await A.profile();await Sess.load();await Sess.flush();}
      else{A.p=null;Sess.reset();loadProf('guest')}}catch(e){note('Hesap verisi alınamadı.')}
    renderHdr();if(A.booted)await Rt.render()};
  A.profile=async()=>{const r=await sb.from('profiles').select('*').eq('id',user.id).maybeSingle();let p=r.data;
    if(!p){const meta=user.user_metadata||{};let base=(meta.username||(user.email||'oyuncu').split('@')[0]).toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,16);if(base.length<3)base+='oyuncu';
      for(let i=0;i<4&&!p;i++){const u=i?base+(1000+Math.floor(Math.random()*9000)):base;
        const w=await sb.from('profiles').insert({id:user.id,name:meta.full_name||meta.username||base,username:u,theme:{...FX}}).select().maybeSingle();
        if(!w.error)p=w.data;else if(w.error.code!=='23505')break}}
    A.p=p;if(p){prof.name=p.name||prof.name;const th=p.theme||{};Object.keys(th).forEach(k=>{if(k[0]!=='_')FX[k]=th[k]});resetTheme();syncAudioUI()}};
  A.rec=false;
  return A})();
let cst=0;const cloudSoon=()=>{clearTimeout(cst);cst=setTimeout(cloudSave,2500)};
async function cloudSave(){if(!sb||!user)return;const r=await sb.from('profiles').upsert({id:user.id,name:prof.name,theme:{...prof.th},last_mode:mode,updated_at:new Date().toISOString()});if(r.error)note('Ayarlar hesaba kaydedilemedi: '+r.error.message)}

/* ================= MEDYA (video · harici ses · radyo – bağımsız) ================= */
const RAD=[
['Rock','🎸','#ff3b3b','#2a0508','rock','Sert, kontrastlı, enerjik','repeating-linear-gradient(135deg,#ffffff0b 0 6px,transparent 6px 14px)',["Queen – Don't Stop Me Now",'AC/DC – Thunderstruck','Foo Fighters – Everlong']],
['Metal','🤘','#c9ccd6','#15151b','metal','Karanlık, soğuk çelik','repeating-linear-gradient(90deg,#ffffff0d 0 2px,transparent 2px 10px)',['Metallica – Master of Puppets','Iron Maiden – The Trooper','Black Sabbath – Paranoid']],
['Pop','💖','#ff6ec7','#2a0a24','pop','Parlak, neşeli, şeker pembe','radial-gradient(#ffffff14 2px,transparent 3px) 0 0/18px 18px',['The Weeknd – Blinding Lights','Dua Lipa – Levitating','Harry Styles – As It Was']],
['Hip-Hop','🎤','#ffc83d','#1d0f2b','hiphop','Sokak ritmi, altın ve mor','linear-gradient(0deg,#ffffff0a 1px,transparent 1px) 0 0/100% 14px',['Eminem – Lose Yourself','Kendrick Lamar – HUMBLE.','Travis Scott – SICKO MODE']],
['Elektronik','⚡','#35e6ff','#06182a','edm','Dans pisti, elektrik mavisi','repeating-linear-gradient(0deg,#35e6ff10 0 2px,transparent 2px 8px)',['Daft Punk – Harder, Better, Faster, Stronger','Avicii – Levels',"Swedish House Mafia – Don't You Worry Child"]],
['Synthwave','🌆','#ff5fd2','#1b0638','synth','Retro-fütüristik neon ufuk','linear-gradient(#ff5fd218 1px,transparent 1px) 0 0/100% 16px,linear-gradient(90deg,#6b8bff18 1px,transparent 1px) 0 0/16px 100%',['Kavinsky – Nightcall','The Midnight – Sunset','Carpenter Brut – Turbo Killer']],
['Lo-fi','☕','#b9a6ea','#1f1b30','lofi','Sakin, soluk mor ve pastel mavi, sıcak ışık','radial-gradient(circle at 80% 10%,#ffcf9f22,transparent 45%)',['Nujabes – Feather','Tomppabeats – Monday Loop','Jinsang – Affection']],
['Jazz','🎷','#f0a830','#0b1a33','jazz','Duman, bakır ve gece mavisi','radial-gradient(circle at 20% 0,#f0a83022,transparent 50%)',['Dave Brubeck – Take Five','Miles Davis – So What','Nina Simone – Feeling Good']],
['Klasik','🎻','#d4af6a','#241a12','klasik','Zarif; koyu kahve, krem ve altın','linear-gradient(135deg,#f5e9c814,transparent 40%)',['Beethoven – Für Elise','Vivaldi – Yaz (Dört Mevsim)','Mozart – Eine kleine Nachtmusik']],
['Türkçe','🇹🇷','#2ec4b6','#0f2a2d','turkce','Sıcak, nostaljik, turkuaz','radial-gradient(circle at 90% 100%,#e63946 0,transparent 35%)',['Tarkan – Şımarık','Sezen Aksu – Gesi Bağları','Barış Manço – Gülpembe']]
].map(([n,i,c1,c2,d,mood,pat,t])=>({n,i,c1,c2,d,mood,pat,t,ok:null}));

const Media=(()=>{
  const M={v:null,a:null,r:null,vu:null,au:null,auu:null,ri:-1,ti:-1,ex:-1,vz:false,seeking:false,src:null,ctl:null,last:null,hist:[],nohist:false};
  const src=(ri,ti)=>'/m/'+RAD[ri].d+'/'+(ti+1)+'.mp3',playing=e=>!!e&&!e.paused&&!e.ended&&e.readyState>0;
  const tf=s=>isFinite(s)?(s/60|0)+':'+String(s%60|0).padStart(2,'0'):'0:00';
  /* Her medya öğesi: kaynak -> analiz -> ses seviyesi (Gain) -> hoparlör. Analiz, ses seviyesinden bağımsızdır. */
  function wire(el){if(el._g)return el._g;audio();if(!ac)return null;
    try{const s=ac.createMediaElementSource(el),an=ac.createAnalyser(),g=ac.createGain();an.fftSize=2048;an.smoothingTimeConstant=.35;an.minDecibels=-85;an.maxDecibels=-15;
      s.connect(an);an.connect(g);g.connect(ac.destination);el._an=an;el._g=g;if(ac.state==='suspended')ac.resume();return g}catch(e){return null}}
  function setGain(el,v){if(!el)return;v=Math.max(0,Math.min(1,v));if(el._g){el.volume=1;el.muted=false;el._g.gain.value=v}else{el.volume=v;el.muted=v===0}}
  const vEff=()=>FX.vmode==='split'||M.vz?0:(FX.vsnd??100);
  function vol(){const m=(FX.vol??100)/100;
    if(M.v){setGain(M.v,m*vEff()/100);if(FX.vmode==='split')M.v.muted=true}
    setGain(M.a,m*(FX.avol??80)/100);setGain(M.r,m*(FX.rvol??70)/100);
    document.querySelectorAll('.sndInner [data-fx],#rail [data-fx]').forEach(i=>{const k=i.dataset.fx;if(i.type==='checkbox'){i.checked=!!FX[k];return}
      const v=k==='vsnd'?vEff():(FX[k]??0);i.value=v;const b=i.parentNode.querySelector('b');if(b)b.textContent=v+'%';if(k==='vsnd')i.disabled=FX.vmode==='split'});
    const mm=FX.vol??100,ic=$('sndIcon');if(ic)ic.textContent=mm===0?'🔇':mm<45?'🔉':'🔊';ui()}
  const pick=()=>playing(M.a)?M.a:playing(M.r)?M.r:(M.v&&FX.vmode!=='split'&&playing(M.v)?M.v:null);
  function refresh(){const el=pick();
    if(!el||!el._an){if(M.src){M.src=null;anV=null;AN=null;vsrc=null;$('vibe').textContent=''}}
    else if(M.src!==el){M.src=el;vsrc='file';anV=el._an;anReset();anBands(ac.sampleRate/2048);$('vibe').textContent='♪ Ses analiz ediliyor…'}
    ui()}
  const el=t=>t==='v'?M.v:t==='r'?(M.ri>=0&&M.r&&M.r.src?M.r:null):t==='a'?M.a:null;
  const srcs=()=>['v','r','a'].filter(t=>el(t));
  function target(){const av=srcs();if(!av.length)return null;if(M.ctl&&av.includes(M.ctl))return M.ctl;if(M.last&&av.includes(M.last))return M.last;return av[0]}
  function tick(){const T=target(),E=el(T);
    if(!E){$('mpSeek').value=0;$('mpTime').textContent='0:00 / 0:00'}
    else{const d=E.duration;if(!M.seeking&&isFinite(d)&&d>0)$('mpSeek').value=Math.round(E.currentTime/d*1000);$('mpTime').textContent=tf(E.currentTime)+' / '+tf(d)}
    const R=el('r'),X=R||M.a;$('siTime').textContent=!M.v&&X?tf(X.currentTime)+' / '+tf(X.duration):''}
  function ui(){const live=M.ri>=0&&playing(M.r),ext=playing(M.a),sp=FX.vmode==='split',T=target(),E=el(T),c=RAD[M.ri];
    document.querySelectorAll('[data-act=vmode]').forEach(b=>b.classList.toggle('on',b.dataset.v===(sp?'split':'own')));
    $('aud-sec').hidden=!sp;$('aPlay').textContent=ext?'⏸':'▶';$('pPlay').textContent=live?'⏸':'▶';$('mname').textContent=M.au?'🎵 '+M.au:'';
    $('mpPlay').textContent=E&&!E.paused?'⏸':'▶';$('mpNext').disabled=T!=='r';
    ['mpPrev','mpBack','mpFwd','mpSeek'].forEach(i=>$(i).disabled=!T);
    $('mpTarget').textContent=T==='v'?'🎬 Video':T==='r'?'📻 Radyo':T==='a'?'🎵 Ses':'Kaynak yok';$('mpTarget').title=srcs().length>1?'Kontrol edilen kaynağı değiştir':'';
    /* siyah ekran: video yokken çalan radyo/ses bilgisi */
    const sc=$('screen');
    if(!M.v){if(el('r')){sc.style.background=c.pat+',linear-gradient(135deg,'+c.c2+',#000)';sc.style.setProperty('--sc1',c.c1);$('siIc').textContent=c.i;$('siCat').textContent=c.n+(live?'':' · duraklatıldı');$('siSong').textContent=c.t[M.ti]}
      else if(M.a){sc.style.background='';sc.style.setProperty('--sc1','');$('siIc').textContent='🎵';$('siCat').textContent='Harici ses'+(ext?'':' · duraklatıldı');$('siSong').textContent=M.au}
      else{sc.style.background='';sc.style.setProperty('--sc1','');$('siIc').textContent='📻';$('siCat').textContent='Çalan yok';$('siSong').textContent='Radyo için sağ kenardaki 📻 sekmesini kullan'}}
    const mini=$('mini'),on=live||ext;mini.hidden=!on;if(on)$('miniT').textContent=live?RAD[M.ri].i+' '+RAD[M.ri].n:'🎵 '+M.au;
    tick();renderRadio()}
  function renderRadio(){const L=$('plList');if(!L)return;const cur=RAD[M.ri],live=M.ri>=0&&playing(M.r);
    $('plDrawer').style.setProperty('--acc',cur?cur.c1:'var(--acc)');
    $('plHeaderTitle').textContent=cur?cur.i+' '+cur.n:'Radyo';
    $('plSubInfo').textContent=cur?(live?'▶ ':'⏸ ')+cur.t[M.ti]+' · Ses '+(FX.rvol??70)+'%':'Bir radyo seç · önerilen şarkılar kartta';
    L.innerHTML=RAD.map((r,ri)=>{const on=ri===M.ri,open=ri===M.ex||on;
      return '<div class="rc'+(on?' on':'')+'" style="--acc:'+r.c1+';background:'+r.pat+',linear-gradient(135deg,'+r.c2+',var(--s1))"><div class="rcH" data-act="rcat" data-i="'+ri+'"><div class="rcI">'+r.i+'</div><div class="rcT"><b>'+r.n+'</b><small>'+(on&&live?'Çalıyor · ':'')+esc(r.mood)+'</small></div></div>'+
      (open?'<div class="rcL">'+r.t.map((t,ti)=>{const ok=r.ok?r.ok[ti]:null,cu=on&&ti===M.ti&&live;
        return '<button class="pi'+(cu?' on':'')+'" data-act="rtr" data-ri="'+ri+'" data-i="'+ti+'"'+(ok===false?' disabled title="'+esc(src(ri,ti))+' bulunamadı"':'')+'><span class="num">'+(cu?'▶':ti+1)+'</span><span class="name">'+esc(t)+'</span><small>'+(ok===false?'dosya yok':ok?'hazır':'')+'</small></button>'}).join('')+'</div>':'')+'</div>'}).join('')}
  async function check(ri){const c=RAD[ri];if(c.ok&&c.ok.length)return;c.ok=[];
    await Promise.all(c.t.map(async(_,i)=>{try{const r=await fetch(src(ri,i),{method:'HEAD'});c.ok[i]=r.ok&&/^(audio|video)\/|octet-stream/.test(r.headers.get('content-type')||'')}catch(e){c.ok[i]=false}}))}
  function play(ri,ti){const c=RAD[ri];if(!c||c.ok&&c.ok[ti]===false)return;
    if(!M.r){M.r=new Audio();M.r.preload='auto';M.r.onended=()=>next(1);M.r.onplay=()=>{M.last='r';refresh()};M.r.onplaying=refresh;M.r.onpause=refresh;M.r.ontimeupdate=M.r.ondurationchange=tick;
      M.r.onerror=()=>{const c=RAD[M.ri];if(c){c.ok=c.ok||[];c.ok[M.ti]=false}note('Bu şarkı açılamadı: '+src(M.ri,M.ti)+' bulunamadı veya biçim desteklenmiyor.');next(1,true)}}
    audio();wire(M.r);if(!M.nohist){if(M.ri===ri&&M.ti>=0&&M.ti!==ti)M.hist=[...M.hist,M.ti].slice(-20);else if(M.ri!==ri)M.hist=[]}M.ri=ri;M.ti=ti;M.r.src=src(ri,ti);vol();M.r.play().catch(()=>{});
    if(playing(M.a))toast('Harici ses de çalıyor; seviyeleri mikserden ayarlayabilirsin.');refresh()}
  function next(d,skip){const c=RAD[M.ri];if(!c)return;
    if(d<0&&!skip&&M.hist.length){M.nohist=true;play(M.ri,M.hist.pop());M.nohist=false;return}const n=c.t.length,okAt=i=>!c.ok||c.ok[i]!==false;
    if(d>0&&!skip&&FX.rshuf===false&&FX.rloop===false&&M.ti===n-1){M.r.pause();return}
    const cand=[...Array(n).keys()].filter(i=>i!==M.ti&&okAt(i));
    if(!cand.length){if(!skip&&okAt(M.ti)){M.r.currentTime=0;M.r.play().catch(()=>{})}else{M.r.pause();note('Bu kategoride çalınabilir dosya yok: m/'+c.d+'/ klasörünü kontrol et.')}return}
    let i;if(FX.rshuf!==false&&n>1)i=cand[Math.random()*cand.length|0];else{i=M.ti;do{i=(i+d+n)%n}while(!okAt(i))}
    play(M.ri,i)}
  function playCat(ri){const c=RAD[ri],ok=c.t.map((_,i)=>i).filter(i=>c.ok&&c.ok[i]);
    if(!ok.length){renderRadio();return note('m/'+c.d+'/ klasöründe çalınabilir dosya yok (1.mp3, 2.mp3, 3.mp3).')}
    play(ri,FX.rshuf===false?ok[0]:ok[Math.random()*ok.length|0])}
  /* ---- video ---- */
  function aspect(v){const r=v.videoWidth&&v.videoHeight?v.videoWidth/v.videoHeight:16/9;$('rail').style.setProperty('--arn',Math.min(16/9,Math.max(9/16,r)).toFixed(4))}
  function setVideo(f){if(!f)return;if(!/^video\//.test(f.type)&&!/\.(mp4|webm|mov|m4v|ogv)$/i.test(f.name))return note('Desteklenmeyen video biçimi. MP4 veya WebM dene.');
    rmVideo(true);M.vu=URL.createObjectURL(f);const v=document.createElement('video');v.loop=true;v.playsInline=true;v.preload='auto';v.disablePictureInPicture=true;v.src=M.vu;
    v.onerror=()=>{rmVideo();note('Video oynatılamadı; bu biçim/codec tarayıcıda desteklenmiyor olabilir.')};
    v.onplay=()=>{M.last='v';refresh()};v.onplaying=refresh;v.onpause=refresh;v.ontimeupdate=v.ondurationchange=tick;v.onloadedmetadata=()=>{aspect(v);tick()};
    M.v=v;M.vz=playing(M.a)||playing(M.r);audio();wire(v);$('screen').appendChild(v);$('screen').classList.add('has');vol();v.play().catch(()=>{});tick();refresh();
    if(M.vz)toast('Müzik çalıyor: video sessiz başladı. Mikserden "Video" sesini açabilirsin.')}
  function rmVideo(silent){if(M.v){M.v.pause();M.v.removeAttribute('src');M.v.load();M.v.remove();M.v=null}if(M.vu){URL.revokeObjectURL(M.vu);M.vu=null}M.vz=false;if(M.ctl==='v')M.ctl=null;$('rail').style.setProperty('--arn','1.7778');$('screen').classList.remove('has');if(!silent)refresh()}
  function setAudio(f){if(!f)return;if(!/^audio\//.test(f.type)&&!/\.(mp3|m4a|wav|ogg|aac|flac|mp4|webm)$/i.test(f.name))return note('Desteklenmeyen ses biçimi. MP3, M4A, WAV veya OGG dene.');
    rmAudio(true);M.au=f.name.replace(/\.[^.]+$/,'');M.auu=URL.createObjectURL(f);const a=new Audio();a.loop=true;a.preload='auto';a.src=M.auu;M.a=a;
    a.onerror=()=>{rmAudio();note('Ses dosyası oynatılamadı.')};a.onplay=()=>{M.last='a';refresh()};a.onplaying=refresh;a.onpause=refresh;a.ontimeupdate=a.ondurationchange=tick;audio();wire(a);vol();a.play().catch(()=>{});
    if(playing(M.r))toast('Radyo da çalıyor; seviyeleri mikserden ayarlayabilirsin.');refresh()}
  function rmAudio(silent){if(M.a){M.a.pause();M.a.removeAttribute('src');M.a.load();M.a=null}if(M.auu){URL.revokeObjectURL(M.auu);M.auu=null}M.au=null;if(!silent)refresh()}
  function togglePL(f){const d=$('plDrawer'),o=f??!d.classList.contains('open');d.classList.toggle('open',o);$('plTab').classList.toggle('hidden',o);
    if(o)Promise.all(RAD.map((_,i)=>check(i))).then(renderRadio)}
  function mount(){
    $('fvid').onchange=e=>{setVideo(e.target.files[0]);e.target.value=''};$('faud').onchange=e=>{setAudio(e.target.files[0]);e.target.value=''};
    $('screen').onclick=()=>{if(M.v)$('mpPlay').click()};
    $('mpPlay').onclick=()=>{const T=target();if(!T){toast('Önce bir video seç ya da radyodan şarkı aç.');return}const E=el(T);E.paused?E.play().catch(()=>{}):E.pause()};
    $('mpBack').onclick=()=>{const E=el(target());if(E)E.currentTime=Math.max(0,E.currentTime-10)};
    $('mpFwd').onclick=()=>{const E=el(target());if(E&&isFinite(E.duration))E.currentTime=Math.min(E.duration,E.currentTime+10)};
    $('mpPrev').onclick=()=>{const T=target();if(T==='r')return next(-1);const E=el(T);if(E)E.currentTime=0};
    $('mpNext').onclick=()=>{if(target()==='r')next(1)};
    $('mpSeek').oninput=e=>{const E=el(target());if(E&&isFinite(E.duration)){M.seeking=true;E.currentTime=e.target.value/1000*E.duration;tick()}};$('mpSeek').onchange=()=>{M.seeking=false};
    $('mpTarget').onclick=()=>{const av=srcs();if(av.length<2)return;M.ctl=av[(av.indexOf(target())+1)%av.length];ui()};
    const drw=o=>{$('mwrap').classList.toggle('open',o);$('dk-vid').inert=!o;$('scrBtn').setAttribute('aria-expanded',String(o))};drw(false);
    $('scrBtn').onclick=()=>drw(!$('mwrap').classList.contains('open'));
    $('vRm').onclick=()=>rmVideo();
    $('aPlay').onclick=()=>{if(!M.a)return note('Önce bir ses dosyası seç.');M.a.paused?M.a.play().catch(()=>{}):M.a.pause()};$('aRm').onclick=()=>rmAudio();
    $('plTab').onclick=()=>togglePL(true);$('plClose').onclick=()=>togglePL(false);
    $('pPlay').onclick=()=>{if(playing(M.r))return M.r.pause();if(M.r&&M.ri>=0&&M.r.src){M.last='r';M.r.play().catch(()=>{});return}const ri=M.ex>=0?M.ex:0;check(ri).then(()=>playCat(ri))};
    $('pPrev').onclick=()=>M.ri>=0&&next(-1);$('pNext').onclick=()=>M.ri>=0&&next(1);
    $('pShuf').onclick=e=>{FX.rshuf=FX.rshuf===false;e.currentTarget.classList.toggle('on',FX.rshuf!==false);saveProf()};
    $('pLoop').onclick=e=>{FX.rloop=FX.rloop===false;e.currentTarget.classList.toggle('on',FX.rloop!==false);saveProf()};
    $('pShuf').classList.toggle('on',FX.rshuf!==false);$('pLoop').classList.toggle('on',FX.rloop!==false);
    $('miniBtn').onclick=()=>{if(playing(M.r))M.r.pause();else if(playing(M.a))M.a.pause()};
    $('sndFab').onclick=e=>{e.stopPropagation();$('sndCard').classList.toggle('open')};
    document.addEventListener('pointerdown',e=>{if(!e.target.closest('#sndDock'))$('sndCard').classList.remove('open')});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){togglePL(false);$('sndCard').classList.remove('open');drw(false)}});
    vol()}
  acts.rcat=b=>{const ri=+b.dataset.i;M.ex=ri;renderRadio();check(ri).then(()=>{renderRadio();if(ri===M.ri&&playing(M.r)){M.r.pause();return}playCat(ri)})};
  acts.rtr=b=>{const ri=+b.dataset.ri;check(ri).then(()=>play(ri,+b.dataset.i))};
  acts.vmode=b=>{FX.vmode=b.dataset.v;M.vz=false;if(FX.vmode!=='split'&&M.a)M.a.pause();saveProf();vol();refresh()};
  return{mount,vol,ui,video:()=>M.v,unz:()=>{M.vz=false},cat:()=>M.src&&M.src===M.r&&M.ri>=0&&RAD[M.ri]?RAD[M.ri].d:null,live:()=>!!(M.v||M.src),catColor:()=>M.src&&M.src===M.r&&M.ri>=0&&RAD[M.ri]?RAD[M.ri].c1:null}})();

/* ---- Videodan görsel analiz: tek örnekleyici, 8 Hz, 32x18 piksel (hue/doygunluk -> tema vurgusu, parlaklık, hareket) ---- */
const VA={on:false,b:0,s:0,m:0,pal:false,conf:0,h1:200,cols:[[255,60,120],[120,80,255],[60,200,255]],edge:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],avg:[0,0,0]};
/* video renk örnekleyici: zincirli zamanlayıcı; hız Q.vHzE (ayar), ilgili efektler kapalıysa/video yoksa/oyun görünmüyorsa örnekleme yapılmaz */
(()=>{const c=document.createElement('canvas');c.width=32;c.height=18;const x=c.getContext('2d',{willReadFrequently:true});let prev=null,pm=0,lastTh=0,qb='';
  const gh=$('gameHost').style,set=()=>{const b=(Math.round(VA.b*Q.vid*50)/50).toFixed(2);if(b!==qb){qb=b;gh.setProperty('--vb',b)}};
  const mixTo=(o,t,k)=>{for(let i=0;i<3;i++)o[i]+=(t[i]-o[i])*k};
  const need=()=>Q.master>0&&(Q.vid>0||Q.vpal>0||Q.vblk>0||Q.autoOn);
  const idle=v=>{if(VA.on){VA.on=false;VA.b=VA.s=VA.m=0;prev=null;set()}if(!v&&VA.pal){VA.pal=false;VA.conf=0}};
  function tick(){const v=Media.video();
    if(!v||!need()||v.paused||v.readyState<2||!Rt.inGame||document.hidden){idle(v);return 500}
    try{x.drawImage(v,0,0,32,18);const d=x.getImageData(0,0,32,18).data,L=new Float32Array(576);let sb=0,ss=0,hx=0,hy=0,hw=0,md=0;
      const hb=new Float32Array(48),eg=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],ec=[0,0,0,0],av=[0,0,0];
      for(let i=0,p=0;i<d.length;i+=4,p++){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),sa=mx?(mx-mn)/mx:0;L[p]=.299*r+.587*g+.114*b;sb+=L[p];ss+=sa;
        av[0]+=d[i];av[1]+=d[i+1];av[2]+=d[i+2];
        const px=p&31,py=p>>5,E=px<5?0:px>26?1:-1,F=py<4?2:py>13?3:-1;
        if(E>=0){eg[E][0]+=d[i];eg[E][1]+=d[i+1];eg[E][2]+=d[i+2];ec[E]++}if(F>=0){eg[F][0]+=d[i];eg[F][1]+=d[i+1];eg[F][2]+=d[i+2];ec[F]++}
        if(sa>.25&&mx>.25){let h=0;const df=mx-mn;h=mx===r?((g-b)/df)%6:mx===g?(b-r)/df+2:(r-g)/df+4;h*=60;if(h<0)h+=360;const w=sa*mx,a=h*Math.PI/180;hx+=Math.cos(a)*w;hy+=Math.sin(a)*w;hw+=w;
          const q=((h/30)|0)%12*4;hb[q]+=w;hb[q+1]+=d[i]*w;hb[q+2]+=d[i+1]*w;hb[q+3]+=d[i+2]*w}
        if(prev)md+=Math.abs(L[p]-prev[p])}
      const m=prev?Math.min(1,md/576*8):0;prev=L;VA.on=true;VA.b+=(sb/576-VA.b)*.4;VA.s+=(ss/576-VA.s)*.4;VA.m+=(m-VA.m)*.5;set();
      /* gerçek palet: ton histogramından en baskın 3 renk kümesi + 4 kenar rengi (sol, sağ, üst, alt) */
      const A=[av[0]/576,av[1]/576,av[2]/576],cols=[];
      for(let c3=0;c3<3;c3++){let bi=-1,bw=0;for(let i=0;i<12;i++){const w=hb[i*4]+hb[((i+11)%12)*4]+hb[((i+1)%12)*4];if(w>bw){bw=w;bi=i}}
        if(bi<0||bw<.35){cols.push(cols.length?cols[0].slice():A.slice());continue}
        let R=0,G=0,B=0,W=0;for(const j of [bi,(bi+11)%12,(bi+1)%12]){W+=hb[j*4];R+=hb[j*4+1];G+=hb[j*4+2];B+=hb[j*4+3];hb[j*4]=hb[j*4+1]=hb[j*4+2]=hb[j*4+3]=0}
        cols.push([R/W,G/W,B/W])}
      const first=!VA.pal,k=first?1:Q.vk;for(let i=0;i<3;i++)mixTo(VA.cols[i],cols[i],k);mixTo(VA.avg,A,k);
      for(let i=0;i<4;i++)mixTo(VA.edge[i],ec[i]?[eg[i][0]/ec[i],eg[i][1]/ec[i],eg[i][2]/ec[i]]:A,k);
      VA.conf+=(Math.min(1,hw/(576*.12))-VA.conf)*(first?1:.3);VA.h1=rgbHue(VA.cols[0]);VA.pal=true;
      if(VA.m>.45&&VA.m-pm>.15&&Q.vid>0)beat=Math.max(beat,Math.min(1,VA.m)*Math.min(1,Q.vid));pm=VA.m;
      const nt=performance.now();
      if(Q.autoOn&&hw>1&&nt-lastTh>500){lastTh=nt;const hh=(Math.atan2(hy,hx)*180/Math.PI+360)%360,dh=((hh-hue)%360+540)%360-180;if(Math.abs(dh)>1){hue+=dh*.35;applyTheme(hue,Math.min(1,ss/576*1.6))}}}catch(e){}
    return 1000/Math.max(1,Q.vHzE)}
  (function loop(){let d=500;try{d=tick()}catch(e){}setTimeout(loop,d)})()})();

/* ================= ATMOSFER: video penceresinden dışarı yayılan ışık + dalga katmanı =================
   Tek, düşük çözünürlüklü canvas. Çizim, game.js'teki tek rAF'e bağlıdır (kendi döngüsü yok), hızı Q.fpsE ile sınırlıdır.
   Işık: pencere gölgesi bir kez bir "maske"ye çizilir (yalnızca pencere/ayar değişince), her karede maske boyanıp çizilir (shadowBlur yok).
   Veri: VA (video paleti), EN/beat/AN (ses), ST (tür karakteri), Q (kullanıcı ayarları). Kaynak yoksa hiç çizilmez. */
const Atmo=(()=>{
  const cv=document.createElement('canvas');cv.id='atmo';cv.setAttribute('aria-hidden','true');cv.hidden=true;document.body.insertBefore(cv,document.body.firstChild);
  const g=cv.getContext('2d'),root=document.documentElement,MK=document.createElement('canvas'),mg=MK.getContext('2d');
  const mglow=document.createElement('div');mglow.id='mglow';mglow.setAttribute('aria-hidden','true');$('mwrap').insertBefore(mglow,$('mwrap').firstChild);
  const P={c:[[255,80,120],[120,90,255],[70,200,255]],e:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]]};
  const A={on:false,ds:5,s:.2,W:0,H:0,rect:null,rt:0,adt:0,k:0,bk:0,mk:0,tk:0,rings:[],spk:[],T:0,idle:0,ph:null,dirty:true,mkAt:0,mkKey:'',dom:0,mq:-1,mc:'',tg:null,tgAt:0};
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=(c,t,dt,tau)=>c+(t-c)*(1-Math.exp(-dt/tau));
  const rgba=(c,a)=>'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+a.toFixed(3)+')',rgb=c=>'rgb('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+')',mixc=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
  function rgb2hsl(c){const r=c[0]/255,gg=c[1]/255,b=c[2]/255,mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),d=mx-mn,l=(mx+mn)/2;let h=0;
    if(d){h=mx===r?((gg-b)/d)%6:mx===gg?(b-r)/d+2:(r-gg)/d+4;h*=60;if(h<0)h+=360}return[h,d?d/(1-Math.abs(2*l-1)):0,l]}
  function hsl2rgb(h,s,l){const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))};return[f(0),f(8),f(4)]}
  /* ışık için renk: videodan gelen rengi parlat, tür karakteri (ST) doygunluk/açıklığı belirler */
  function tone(c){let[h,s,l]=rgb2hsl(c);s=s<.1?s*1.5:clamp(s*1.25+.1,.3,1);l=clamp(.5+(l-.5)*.4,.45,.68);
    s=clamp(s+(s*ST.sat/90-s)*ST.k,0,1);l=clamp(l+(ST.l/100*.95-l)*ST.k*.7,.4,.78);return hsl2rgb(h,s,l)}
  function genreCols(){const hex=Media.catColor();let h=ST.k>.05?ST.h:(typeof hue==='number'?hue:200);if(hex)h=h2hsl(hex)[0];
    const c=[hsl2rgb(h,.85,.58),hsl2rgb((h+45)%360,.8,.56),hsl2rgb((h+320)%360,.8,.6)].map(tone);return{c,e:[c[0],c[1],c[2],c[0]]}}
  /* palet: video rengi ayarı (Q.vpal) 0 ise tür/vurgu paleti, aksi halde ikisinin karışımı */
  function targets(){const gc=genreCols(),w=Media.video()&&VA.pal?clamp(Q.vpal,0,1):0;if(w<=0)return gc;
    const vc=VA.cols.map(tone),ve=VA.edge.map(tone);if(w>=1)return{c:vc,e:ve};return{c:vc.map((x,i)=>mixc(gc.c[i],x,w)),e:ve.map((x,i)=>mixc(gc.e[i],x,w))}}
  const dsNow=()=>(coarse?[10,7,5][Q.qual]:[8,5,4][Q.qual])*Q.dsK;
  function size(){const ds=dsNow();A.ds=ds;A.s=1/ds;A.W=Math.max(48,Math.ceil(innerWidth/ds));A.H=Math.max(36,Math.ceil(innerHeight/ds));cv.width=A.W;cv.height=A.H;A.rt=0;A.mkKey='';A.dirty=true}
  function rect(){const e=$('mcard'),r=e&&e.getBoundingClientRect(),W=innerWidth,H=innerHeight;
    if(!r||r.width<24||r.height<24||r.bottom<0||r.top>H||r.right<0||r.left>W)return{x:W*.5-90,y:-50,w:180,h:70};return{x:r.left,y:r.top,w:r.width,h:r.height}}
  function rr(c,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
  const rkey=()=>{const R=A.rect;return A.W+'x'+A.H+'|'+(R.x|0)+','+(R.y|0)+','+(R.w|0)+','+(R.h|0)+'|'+(Q.reach*100|0)};
  function buildMask(){const R=A.rect,W=A.W,H=A.H,reach=Math.hypot(W,H)*.30*Q.reach;MK.width=W;MK.height=H;mg.globalCompositeOperation='lighter';
    const OFF=W+reach*3+200,spd=reach*.08,pass=(bl,al)=>{mg.shadowColor='rgba(255,255,255,'+al+')';mg.shadowBlur=bl;mg.shadowOffsetX=OFF;mg.fillStyle='#000';rr(mg,R.x-spd-OFF,R.y-spd,R.w+2*spd,R.h+2*spd,12);mg.fill()};
    pass(reach*1.1,.4);pass(reach*.6,.4);pass(reach*.25,.3);mg.shadowColor='transparent';mg.shadowBlur=0;mg.shadowOffsetX=0;A.mkKey=rkey();A.mkAt=performance.now()}
  /* boyanmış maskeler: renk (4'lük adımlarla) veya maske değişince yeniden üretilir; her karede yalnızca tek drawImage */
  const TC=[0,1].map(()=>{const c=document.createElement('canvas');return{c,x:c.getContext('2d'),k:''}}),q4=c=>(c[0]>>2)+','+(c[1]>>2)+','+(c[2]>>2);
  /* boyalı maske: renk geçişi (kenar renkleri) maskeye işlenir; renk (4'lük adımlarla) veya maske değişince yeniden üretilir */
  function tintG(i,c0,cm,c1,horiz){const t=TC[i],k=q4(c0)+'|'+q4(cm)+'|'+q4(c1)+'|'+A.mkKey;
    if(t.k!==k){t.k=k;if(t.c.width!==A.W||t.c.height!==A.H){t.c.width=A.W;t.c.height=A.H}const R=A.rect,x=t.x;x.globalCompositeOperation='source-over';x.clearRect(0,0,A.W,A.H);x.drawImage(MK,0,0);
      x.globalCompositeOperation='source-in';const gr=horiz?x.createLinearGradient(R.x,0,R.x+R.w,0):x.createLinearGradient(0,R.y,0,R.y+R.h);
      gr.addColorStop(0,rgb(c0));gr.addColorStop(.5,rgb(cm));gr.addColorStop(1,rgb(c1));x.fillStyle=gr;x.fillRect(0,0,A.W,A.H)}return t.c}
  function tint(c,sc,al){if(al<=.004)return;const W=A.W,H=A.H,R=A.rect,x=R.cx*(1-sc),y=R.cy*(1-sc);
    g.globalAlpha=Math.min(1,al);g.drawImage(c,x,y,W*sc,H*sc);if(al>1){g.globalAlpha=al-1;g.drawImage(c,x,y,W*sc,H*sc)}g.globalAlpha=1}
  function spawn(s,ci,sp){if(REDUCE||A.rings.length>=[5,8,10][Q.qual])return;A.rings.push({a:0,life:1.6+s*1.1,s,ci,ph:Math.random()*6.283,sp:(sp||(.30+.22*s))*Q.wspd});A.idle=0}
  function spark(n){if(REDUCE||!A.rect)return;const R=A.rect,mx=[16,40,60][Q.qual];for(let i=0;i<n&&A.spk.length<mx;i++){const t=Math.random()*6.283,rx=R.w/2+4,ry=R.h/2+4;
    A.spk.push({x:R.cx+Math.cos(t)*rx,y:R.cy+Math.sin(t)*ry,vx:Math.cos(t)*(6+Math.random()*14),vy:Math.sin(t)*(6+Math.random()*14)-3,l:.7+Math.random()*.6,m:1.3,c:Math.random()*3|0})}}
  function path(cx,cy,hw,hh,d,warp,ph){const M=[32,48,64][Q.qual],T=A.T;g.beginPath();
    for(let j=0;j<=M;j++){const th=j/M*6.2832,c=Math.cos(th),s=Math.sin(th),ex=Math.sign(c)*Math.sqrt(Math.abs(c)),ey=Math.sign(s)*Math.sqrt(Math.abs(s)),
      w=1+warp*(.6*Math.sin(3*th+T*1.3+ph)+.4*Math.sin(5*th-T*1.9+ph*2)),X=cx+(hw+d)*ex*w,Y=cy+(hh+d)*ey*w;j?g.lineTo(X,Y):g.moveTo(X,Y)}g.closePath()}
  function setRect(){const r=rect(),s=A.s;A.rect={x:r.x*s,y:r.y*s,w:r.w*s,h:r.h*s,cx:(r.x+r.w/2)*s,cy:(r.y+r.h/2)*s}}
  function stop(){if(!A.on)return;A.on=false;cv.hidden=true;root.classList.remove('atmo-on');mglow.style.opacity=0;A.rings.length=0;A.spk.length=0;A.k=A.bk=A.mk=A.tk=0;A.mq=-1;A.mc=''}
  function start(){cv.hidden=false;root.classList.add('atmo-on');size();setRect();A.on=true;A.tg=targets();A.tgAt=performance.now();P.c=A.tg.c.map(x=>x.slice());P.e=A.tg.e.map(x=>x.slice());A.idle=0;A.adt=0}
  function frame(dt,t){
    const want=FX.atmo&&Rt.inGame&&FX.theme!=='bw'&&!document.hidden&&Media.live();
    if(!want){stop();return}
    if(!A.on)start();
    A.adt+=dt;if(A.adt<1/Q.fpsE-.004)return;dt=Math.min(.1,A.adt);A.adt=0;A.T+=dt*Q.wspd;
    if(dsNow()!==A.ds)size();
    const now=performance.now();
    if(!A.rect||(A.dirty&&now-A.rt>120)||now-A.rt>1000){A.rt=now;A.dirty=false;setRect();if(rkey()!==A.mkKey&&(now-A.mkAt>150||!A.mkKey))buildMask()}
    if(now-A.tgAt>100){A.tg=targets();A.tgAt=now}
    const R=A.rect,W=A.W,H=A.H,afx=clamp(Q.light,0,1.65)*(REDUCE?.5:1),rx=Math.min(1.3,RXM),diag=Math.hypot(W,H);
    /* palet: video değiştikçe yumuşakça takip eder (zaman sabiti Q.tau = "renk geçişi yumuşaklığı") */
    const kc=1-Math.exp(-dt/Q.tau),q=A.tg;for(let i=0;i<3;i++)for(let j=0;j<3;j++)P.c[i][j]+=(q.c[i][j]-P.c[i][j])*kc;for(let i=0;i<4;i++)for(let j=0;j<3;j++)P.e[i][j]+=(q.e[i][j]-P.e[i][j])*kc;
    /* enerji: bas genişleme/daralma, mid dalga bozulması + ışık lekeleri, tiz kıvılcımları sürer */
    const tb=Math.max(EN.b,beat*.85);A.bk=ease(A.bk,tb,dt,A.bk<tb?.05:.25);A.mk=ease(A.mk,Math.max(EN.m,EN.hm*.8),dt,.2);A.tk=ease(A.tk,Math.max(EN.t,EN.ht),dt,.12);
    const tgt=(.3+.7*Math.max(EN.a,beat*.7)+VA.m*.25)*afx;A.k=ease(A.k,Math.min(1.6,tgt),dt,.35);
    A.ph=(AN&&AN.conf>.5&&AN.period)?((now/1000-AN.pb)/AN.period)%1:null;
    const breathe=A.ph==null?0:Math.cos(A.ph*6.2832)*.04;
    A.idle+=dt;if(Q.wden>0&&A.idle>(2.6-1.2*A.k)/Math.max(.3,Q.wden)&&!REDUCE)spawn(.28+VA.m*.4,1,.2);
    if(A.tk>.15&&Math.random()<A.tk*dt*30)spark(1);
    g.clearRect(0,0,W,H);g.globalCompositeOperation='lighter';
    /* 1) pencere çevresinden dışarı gauss sönümlü ışık (maske boyanır; merkezde yoğun, köşelere doğru seyrek) */
    const base=1.5*A.k,sc=1+.35*A.bk*rx+breathe*1.5;
    if(A.mkKey){const cm=mixc(P.c[0],P.c[1],.5);
      if(Q.qual>0){tint(tintG(0,P.e[0],cm,P.e[1],true),sc,base*.55);tint(tintG(1,P.e[2],cm,P.e[3],false),sc,base*.45)}else tint(tintG(0,cm,cm,cm,true),sc,base)}
    const reach=diag*(.30+.22*A.bk*rx+breathe)*Q.reach;
    /* 2) mid: yavaş dolaşan organik ışık lekeleri */
    const sp=REDUCE?0:(.18+.25*A.mk)*Q.wspd,np=Q.qual?3:2;for(let i=0;i<np;i++){const an=A.T*sp/Math.max(.25,Q.wspd)+i*2.094,bx=R.cx+Math.cos(an)*(R.w/2+reach*.28)*(1+.15*Math.sin(A.T*.7+i)),by=R.cy+Math.sin(an*1.1)*(R.h/2+reach*.25),rad=reach*(.28+.25*A.mk),
      gr=g.createRadialGradient(bx,by,0,bx,by,rad),a=.2*A.k*(.35+A.mk*1.3);gr.addColorStop(0,rgba(P.c[i],a));gr.addColorStop(1,rgba(P.c[i],0));g.fillStyle=gr;g.fillRect(bx-rad,by-rad,rad*2,rad*2)}
    /* 3) bas dalgaları: pencere kenarından yayılan, mid ile kıvrılan halkalar; mesafeyle sönümlenir */
    const Rmax=diag*.62*Q.reach,warp=.012+.05*A.mk;g.lineJoin='round';
    for(let i=A.rings.length-1;i>=0;i--){const r=A.rings[i];r.a+=dt;if(r.a>=r.life){A.rings.splice(i,1);continue}
      const d=r.a*r.sp*diag*Q.reach,f=d/Rmax;if(f>=1){A.rings.splice(i,1);continue}
      const al=clamp(.55*A.k*r.s*Math.pow(1-r.a/r.life,1.5)*Math.pow(1-f,1.3),0,.55),col=r.ci===2?mixc(P.c[0],[255,255,255],.55):P.c[r.ci],lw=(1.2+2.6*r.s)*(1+f);
      path(R.cx,R.cy,R.w/2,R.h/2,d,warp*(1+f),r.ph);
      if(Q.qual>0){g.lineWidth=lw*2.6;g.strokeStyle=rgba(col,al*.35);g.stroke()}g.lineWidth=lw;g.strokeStyle=rgba(col,al);g.stroke()}
    /* 4) tiz: küçük kıvılcımlar */
    for(let i=A.spk.length-1;i>=0;i--){const p=A.spk[i];p.l-=dt;if(p.l<=0){A.spk.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;
      g.fillStyle=rgba(P.c[p.c],clamp(p.l/p.m,0,1)*.8*Math.min(1,afx));g.beginPath();g.arc(p.x,p.y,.9,0,6.283);g.fill()}
    g.globalCompositeOperation='source-over';
    /* pencere parlaması: gerçek bir öğe, yalnızca opaklık (kompozitör) ve ≈10 Hz'de, değişince */
    if(now-A.dom>100){A.dom=now;const kq=Math.round(clamp((A.bk*.6+A.mk*.2+A.tk*.2)*Math.min(1,afx),0,1)*12)/12;if(kq!==A.mq){A.mq=kq;mglow.style.opacity=kq}
      const cs=(P.c[0][0]>>3)+','+(P.c[0][1]>>3)+','+(P.c[0][2]>>3);if(cs!==A.mc){A.mc=cs;mglow.style.setProperty('--ac',rgb(P.c[0]))}}
  }
  addEventListener('resize',()=>{if(A.on)size()});
  try{new ResizeObserver(()=>{A.dirty=true}).observe($('mcard'))}catch(e){}
  /* oyun olayları (game.js çağırır): yalnızca görsel */
  return{frame,
    kick:s=>{if(!A.on||!A.rect)return;if(Math.random()<Math.min(1,Q.wden))spawn(.25+.75*s,0);if(Q.wden>1&&Math.random()<Q.wden-1)spawn(.2+.5*s,1,.36)},
    mid:s=>{if(A.on)A.mk=Math.max(A.mk,s*.8)},
    hi:s=>{if(A.on)spark(1+(s*3|0))},
    drop:()=>{if(!A.on)return;spawn(1,2,.45);setTimeout(()=>A.on&&spawn(.8,0,.38),140);setTimeout(()=>A.on&&spawn(.6,1,.32),300);spark(10)},
    lock:ob=>{if(A.on&&ob>.35)spawn(.22+.35*ob,1,.26)},
    burst:n=>{if(!A.on)return;spawn(.55+.15*n,2,.4+.05*n);A.bk=Math.max(A.bk,.6+.1*n);spark(4+n*4);if(n>=3)setTimeout(()=>A.on&&spawn(.7,0,.34),120)}}
})();
window.Atmo=Atmo;

/* ================= PAGES ================= */
const kpi=(l,v)=>'<div class="card kpi"><span>'+l+'</span><b>'+v+'</b></div>';
function chartsHTML(L){
  const days=[...Array(14)].map((_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-13+i);return d});
  const dm=days.map(d=>{const a=+d,b=a+864e5;return L.filter(s=>{const t=+new Date(s.started_at);return t>=a&&t<b}).reduce((x,s)=>x+s.duration_seconds,0)/60});const mx=Math.max(...dm,1);
  const bars=dm.map((v,i)=>'<div class="bc" title="'+days[i].toLocaleDateString('tr-TR')+': '+v.toFixed(1)+' dk"><i style="height:'+Math.max(2,v/mx*100)+'%"></i><small>'+days[i].getDate()+'</small></div>').join('');
  const sc=L.filter(s=>s.completed).sort((a,b)=>new Date(a.started_at)-new Date(b.started_at)).slice(-30).map(s=>s.score);let line='<p class="dim">Skor grafiği için tamamlanmış oyun gerekli.</p>';
  if(sc.length>1){const m=Math.max(...sc,1),pts=sc.map((v,i)=>(i/(sc.length-1)*300).toFixed(1)+','+(70-v/m*64).toFixed(1)).join(' ');line='<svg viewBox="0 0 300 76" class="trend"><polyline points="'+pts+'" fill="none" stroke="var(--acc)" stroke-width="2"/></svg>'}
  return '<div class="grid2"><div class="card"><h3>Son 14 gün · dakika</h3><div class="bars">'+bars+'</div></div><div class="card"><h3>Skor gelişimi (son '+Math.max(sc.length,0)+' oyun)</h3>'+line+'</div></div>'}
function statsHTML(){const L=Sess.all(),T=Sess.calc(L);if(!T.games)return '<div class="card"><p class="dim">Henüz kayıtlı oyun yok. Bir oyun oyna; istatistikler gerçek oyun verilerinden burada oluşur.</p></div>';
  const mt=Object.keys(T.per).sort((a,b)=>T.per[b].time-T.per[a].time);
  return '<div class="grid4">'+kpi('Toplam süre',fmtT(T.time))+kpi('Oynanan oyun',fmtN(T.games))+kpi('Toplam skor',fmtN(T.score))+kpi('En yüksek skor',fmtN(T.max))+kpi('Ortalama skor',fmtN(T.avg))+kpi('En çok oynanan',esc(nm(T.most)))+kpi('Son oynanan',esc(nm(T.last)))+'</div>'+chartsHTML(L)+
  '<div class="card"><h3>Mod bazında</h3><div class="tw"><table><tr><th>Mod</th><th>Süre</th><th>Oyun</th><th>Maks.</th><th>Ort.</th><th>Son</th></tr>'+
  mt.map(m=>{const p=T.per[m];return '<tr><td>'+MODE_IC[m]+' '+esc(nm(m))+'<div class="pbar"><i style="width:'+(p.time/T.time*100).toFixed(0)+'%"></i></div></td><td>'+fmtT(p.time)+'</td><td>'+p.plays+'</td><td>'+fmtN(p.max)+'</td><td>'+(p.n?fmtN(p.sum/p.n):'—')+'</td><td>'+fmtD(p.last)+'</td></tr>'}).join('')+'</table></div></div>'+
  '<div class="card"><h3>Oyun geçmişi</h3><div class="tw"><table><tr><th>Tarih</th><th>Mod</th><th>Süre</th><th>Skor</th><th>Durum</th></tr>'+
  L.sort((a,b)=>new Date(b.started_at)-new Date(a.started_at)).slice(0,20).map(s=>'<tr><td>'+fmtD(s.started_at)+'</td><td>'+esc(nm(s.mode))+'</td><td>'+fmtT(s.duration_seconds)+'</td><td>'+fmtN(s.score)+'</td><td>'+(s.completed?'Bitti':'Yarıda')+'</td></tr>').join('')+'</table></div></div>'}
const ACH=[['first','🎮','İlk oyun','1 oyun oyna',T=>T.games,1],['g10','🔟','Isınma','10 oyun oyna',T=>T.games,10],['g50','🎯','Düzenli','50 oyun oyna',T=>T.games,50],['g100','💯','Yüzlük','100 oyun oyna',T=>T.games,100],
 ['h1','⏳','1 saat','Toplam 1 saat oyna',T=>T.time/3600,1],['h10','⌛','10 saat','Toplam 10 saat oyna',T=>T.time/3600,10],
 ['s10','⭐','10 bin','Tek oyunda 10.000 puan',T=>T.max,1e4],['s50','🌟','50 bin','Tek oyunda 50.000 puan',T=>T.max,5e4],['s100','💫','100 bin','Tek oyunda 100.000 puan',T=>T.max,1e5],
 ['l100','🧱','100 satır','Toplam 100 satır temizle',T=>T.lines,100],['l1k','🏗','1000 satır','Toplam 1000 satır temizle',T=>T.lines,1000],
 ['mod','🧭','Kaşif','5 farklı modu oyna',T=>Object.keys(T.per).filter(m=>m!=='aiplay').length,5],['st3','🔥','3 gün seri','3 gün üst üste oyna',T=>T.streak,3],['st7','🔥','7 gün seri','7 gün üst üste oyna',T=>T.streak,7]];
const achList=T=>ACH.map(([id,ic,n,d,f,g])=>{const v=f(T);return{id,ic,n,d,g,v,p:Math.min(1,v/g),done:v>=g}});
const achHTML=(T,onlyNext)=>{let A=achList(T);if(onlyNext)A=A.filter(a=>!a.done).sort((a,b)=>b.p-a.p).slice(0,3);
  return '<div class="achs">'+A.map(a=>'<div class="ach'+(a.done?' done':'')+'"><span class="ai">'+a.ic+'</span><div class="at"><b>'+esc(a.n)+'</b><small>'+esc(a.d)+'</small><div class="pbar"><i style="width:'+(a.p*100).toFixed(0)+'%"></i></div></div><span class="ap">'+(a.done?'✓':Math.min(a.v,a.g).toLocaleString('tr-TR',{maximumFractionDigits:1})+' / '+a.g.toLocaleString('tr-TR'))+'</span></div>').join('')+'</div>'};
const storWarn=()=>Sess.info.ok?'':'<div class="card warn"><p><b>Dikkat:</b> Tarayıcı bu cihazda veri saklamayı engelliyor (gizli mod olabilir). İlerlemen sekme kapanınca silinir. Normal pencerede aç ya da hesap oluştur.</p></div>';
const localNote=()=>'<p class="dim">Misafir istatistikleri yalnızca bu cihazın tarayıcısında durur ve gösterim amaçlıdır: hesaba aktarılmaz, sıralamalara girmez. Tarayıcı verisini temizlersen silinir.</p>';
const ck=(k,l)=>'<label class="rw"><span>'+l+'</span><input type="checkbox" data-fx="'+k+'"'+(FX[k]?' checked':'')+'></label>';
const sl=(k,l,mx)=>'<label class="rw"><span>'+l+'</span><input type="range" min="0" max="'+mx+'" value="'+(FX[k]??0)+'" data-fx="'+k+'"><b>'+(FX[k]??0)+'</b></label>';
const authForm=()=>'<div class="card auth"><div class="tabs"><button class="chip on" data-act="tab" data-t="in">Giriş</button><button class="chip" data-act="tab" data-t="up">Hesap oluştur</button></div>'+
  '<div id="t-in"><input id="lEmail" type="email" placeholder="E-posta" autocomplete="email"><input id="lPass" type="password" placeholder="Şifre" autocomplete="current-password"><button class="btn acc" data-act="login">Giriş yap</button><button class="btn" data-act="forgot" type="button">Şifremi unuttum</button></div>'+
  '<div id="t-up" hidden><input id="rUser" placeholder="Kullanıcı adı (a-z, 0-9, _ · 3-20)" maxlength="20" autocomplete="username"><input id="rEmail" type="email" placeholder="E-posta" autocomplete="email"><input id="rPass" type="password" placeholder="Şifre (en az 8 karakter)" autocomplete="new-password"><button class="btn acc" data-act="register">Hesap oluştur</button></div>'+
  '<button class="btn" data-act="google">Google ile devam et</button><p id="amsg" class="dim"></p></div>';
const Pg={
  live:null,
  nf:()=>({t:'Sayfa yok',h:'<section class="card"><h2>404</h2><p>Bu adreste bir sayfa yok.</p><a class="btn acc" data-l href="/">Ana sayfa</a></section>'}),
  home:()=>{const L=Sess.all(),T=Sess.calc(L),last=T.last&&T.last!=='aiplay'?T.last:'classic',name=user?((Auth.p&&(Auth.p.name||Auth.p.username))||'Oyuncu'):null;
    const rec=L.slice().sort((a,b)=>new Date(b.started_at)-new Date(a.started_at)).slice(0,5);
    const keys=['left','right','soft','cw','ccw','hard','hold','pause','music'].map(a=>'<tr><td>'+esc(LBL[a])+'</td><td><kbd>'+esc(kname(S.keys[a]))+'</kbd></td></tr>').join('');
    return{t:'Ana Sayfa',h:storWarn()+
    '<section class="hero card"><h2>'+(name?'Hoş geldin, '+esc(name):'NEON TETRİS ARENA')+'</h2><p>'+(user?'İlerlemen hesabında; her cihazdan erişirsin.':'Misafir olarak oynuyorsun. İlerlemen yalnızca bu cihazda saklanır ve gösterim amaçlıdır; hesapla oynarsan her cihazdan erişirsin.')+'</p>'+
    '<div class="row"><a class="btn acc big" data-l href="/game/'+last+'">▶ '+(T.games?'Devam et · ':'Oyna · ')+esc(nm(last))+'</a><a class="btn" data-l href="/modes">Tüm modlar</a>'+(user?'':'<a class="btn" data-l href="/login">Giriş / Hesap aç</a>')+'</div></section>'+
    '<div class="grid4">'+kpi('Bugün',fmtT(T.today||0))+kpi('Seri',(T.streak||0)+' gün')+kpi('Toplam süre',fmtT(T.time))+kpi('En yüksek skor',fmtN(T.max))+'</div>'+
    '<div><h3>Hızlı başla</h3><div class="tiles">'+Object.keys(MODES).map(m=>{const p=T.per[m];return '<a class="card mc2 tile" data-l data-m="'+m+'" href="/game/'+m+'"><span class="mi">'+MODE_IC[m]+'</span><b>'+esc(nm(m))+'</b><small>'+(m==='aiplay'?'İzleme modu':p?'Rekor '+fmtN(p.max):'Yeni')+'</small></a>'}).join('')+'</div></div>'+
    '<div class="grid2"><div class="card"><h3>Son oyunlar</h3>'+(rec.length?'<ul class="rl">'+rec.map(s=>'<li><span>'+MODE_IC[s.mode]+' '+esc(nm(s.mode))+'</span><b>'+fmtN(s.score)+'</b><small>'+fmtT(s.duration_seconds)+' · '+fmtD(s.started_at)+(s.completed?'':' · yarıda')+'</small></li>').join('')+'</ul>':'<p class="dim">Henüz oyun yok. İlk oyununu oyna, burada görünsün.</p>')+'</div>'+
    '<div class="card"><h3>Sıradaki başarılar</h3>'+achHTML(T,true)+'<p><a data-l href="/account">Tüm başarılar →</a></p></div></div>'+
    '<div class="grid2"><div class="card"><h3>Kontroller</h3><table class="kt">'+keys+'</table><p class="dim">Tuşları Ayarlar sayfasından değiştirebilirsin. Oyun hissi (yan kayma, hızlı düşme, kilit süresi) orijinal Tetris değerlerine sabittir.</p></div>'+
    '<div class="card"><h3>Oyun modları</h3><ul class="rl">'+Object.keys(MODES).map(m=>'<li><span>'+MODE_IC[m]+' <b>'+esc(nm(m))+'</b></span><small>'+esc(MODES[m][1])+'</small></li>').join('')+'</ul></div></div>'}},
  welcome:()=>({t:'Hoş geldin',h:'<section class="card welcome"><h2>Hoş geldin 👋</h2><p>Hesabınla giriş yaparsan rekorların ve ayarların her cihazda seninle olur. İstersen hesapsız da oynayabilirsin; misafir ilerlemesi yalnızca bu cihazda kalır ve hesaba aktarılmaz.</p><a class="btn acc" data-l href="/login">Hesabımla giriş yap</a><button class="btn" data-act="guest">Misafir olarak devam et</button></section>'}),
  login:()=>({t:'Giriş',h:'<section class="pg-s"><h2>Giriş / Hesap oluştur</h2>'+(sb?authForm():'<div class="card"><p>Hesap sunucusuna bağlanılamadı. Misafir olarak devam edebilirsin.</p></div>')+'<p><button class="btn" data-act="guest">Misafir olarak devam et</button></p></section>'}),
  modes:()=>({t:'Oyun Modları',h:'<h2>🎮 Oyun Modları</h2><div class="grid3">'+Object.keys(MODES).map(m=>{const p=Sess.calc().per[m];
    return '<a class="card mc2" data-l data-m="'+m+'" href="/game/'+m+'"><span class="mi">'+MODE_IC[m]+'</span><b>'+esc(MODES[m][0])+'</b><p>'+esc(MODES[m][1])+'</p><small>'+(m==='aiplay'?'İzleme modu · istatistiğe işlenmez':p?'Rekor '+fmtN(p.max)+' · '+p.plays+' oyun · '+fmtT(p.time):'Henüz oynanmadı')+'</small></a>'}).join('')+'</div>'}),
  game:p=>MODES[p.mode]?{t:MODES[p.mode][0],game:true}:{t:'Mod yok',h:'<section class="card"><p>Böyle bir mod yok.</p><a class="btn acc" data-l href="/modes">Modlara dön</a></section>'},
  settings:()=>{Pg.live=null;return{t:'Ayarlar',h:'<h2>⚙ Ayarlar</h2><div class="card"><h3>Tema</h3><div class="themes">'+[['neon','Neon','#35e6ff','#070914'],['bw','Siyah-Beyaz','#ffffff','#0a0a0a'],['pastel','Pastel','#e08fd0','#f6eefb']].map(([k,n,a,b])=>'<button class="th'+(FX.theme===k?' on':'')+'" data-act="theme" data-v="'+k+'" style="--a:'+a+';--b:'+b+'"><i></i><b>'+n+'</b></button>').join('')+'</div><p class="dim">Tema; arayüzü, düşen blokları, oyun alanını, efektleri ve video görüntüsünü birlikte değiştirir.</p></div>'+
    '<div class="card"><h3>Ses</h3>'+sl('vol','Ana ses',100)+sl('mvol','Oyun müziği',100)+sl('svol','Efekt sesi',100)+sl('avol','Harici ses',100)+sl('rvol','Radyo',100)+sl('vsnd','Video sesi',100)+ck('vmute','Video/ses varken oyun müziğini kapat')+'</div>'+
    (window.fxSection?fxSection():'')+'<div class="card"><h3>Renk ve tema</h3>'+ck('genre','Şarkı türüne göre blok rengi')+sl('gstr','Tür renk etkisi',100)+'<label class="rw"><span>Vurgu rengi</span><input id="col" type="color" data-fx="acc" value="'+(FX.acc==='#35e6ff'?'#00f0ff':FX.acc)+'"></label>'+ck('vib','Tuşlarda titreşim')+
    '<label class="rw"><span>Parçacık rengi</span><select data-fx="pmode">'+[['piece','Parça rengi'],['theme','Tema rengi'],['rainbow','Gökkuşağı']].map(([v,n])=>'<option value="'+v+'"'+(FX.pmode===v?' selected':'')+'>'+n+'</option>').join('')+'</select></label></div>'+
    '<div class="card"><h3>Oyun hissi · sabit</h3><p class="dim">Orijinal lisanslı Tetris oyunlarındaki gibi sabittir ve değiştirilemez.</p><table class="kt"><tr><td>Yan kayma gecikmesi (DAS)</td><td><b>'+TIMING.das+' ms</b></td></tr><tr><td>Yan kayma hızı (ARR)</td><td><b>'+TIMING.arr+' ms</b> (2 kare)</td></tr><tr><td>Hızlı düşme</td><td><b>yer çekiminin '+TIMING.soft+' katı</b></td></tr><tr><td>Yere değince kilit süresi</td><td><b>'+TIMING.lock+' ms</b> (15 hamleye kadar sıfırlanır)</td></tr></table></div>'+
    '<div class="card"><h3>Kontroller</h3><div id="setBody"></div></div><div class="row"><button class="btn" data-act="resetfx" type="button">↺ Görsel/ses ayarlarını varsayılana döndür</button></div><p class="dim">Ayarlar '+(user?'hesabında (veritabanında)':'bu cihazda')+' saklanır.</p>',a:()=>buildSet()}},
  user:async p=>{if(!sb)return{t:'Profil',h:'<section class="card"><p>Hesap sunucusuna bağlanılamadı.</p></section>'};
    const r=await sb.rpc('public_profile',{p_username:p.name});if(r.error||!r.data)return{t:'Profil',h:'<section class="card"><h2>Kullanıcı bulunamadı</h2><p class="dim">Böyle bir kullanıcı yok ya da profilini gizlemiş.</p></section>'};
    const d=r.data,m=d.modes||[];return{t:d.name,h:'<section class="card hero"><h2>👤 '+esc(d.name)+'</h2><p class="dim">@'+esc(d.username)+' · Katılım '+fmtD(d.joined)+'</p></section><div class="grid3">'+kpi('Toplam süre',fmtT(d.totals.time))+kpi('Oynanan oyun',fmtN(d.totals.games))+kpi('En yüksek skor',fmtN(d.totals.max))+'</div>'+
    '<div class="card"><h3>Başarılar · mod bazında</h3><div class="tw"><table><tr><th>Mod</th><th>Süre</th><th>Oyun</th><th>Maks.</th><th>Ort.</th></tr>'+m.map(x=>'<tr><td>'+(MODE_IC[x.mode]||'')+' '+esc(nm(x.mode))+'</td><td>'+fmtT(x.time)+'</td><td>'+x.n+'</td><td>'+fmtN(x.max)+'</td><td>'+fmtN(x.av)+'</td></tr>').join('')+'</table></div></div>'}},
  account:()=>{Pg.live=()=>{if(location.pathname==='/account'){const e=$('statsHost');if(e)e.innerHTML=statsHTML()}};
    const T=Sess.calc();
    const pw='<div class="card'+(Auth.rec?' warn':'')+'"><h3>'+(Auth.rec?'Yeni şifre belirle':'Şifre')+'</h3><div class="row"><input id="np" type="password" placeholder="Yeni şifre (en az 8 karakter)" autocomplete="new-password"><button class="btn acc" data-act="setpass" type="button">'+(Auth.rec?'Şifreyi kaydet':'Şifreyi değiştir')+'</button></div></div>';
    if(!user)return{t:'Hesabım',h:'<h2>👤 Hesabım</h2>'+storWarn()+'<div class="card"><p><b>Misafir olarak oynuyorsun.</b> İlerlemen bu cihazda saklanır. Hesap oluşturursan yeni oyunlarının ilerlemesine her cihazdan erişirsin. Misafir ilerlemesi hesaba aktarılmaz.</p></div>'+(sb?authForm():'')+'<h3>Bu cihazdaki istatistikler</h3><div id="statsHost">'+statsHTML()+'</div><div class="card"><h3>Başarılar</h3>'+achHTML(T)+'</div>'+localNote()};
    const p=Auth.p||{};return{t:'Hesabım',h:'<h2>👤 Hesabım</h2>'+(Auth.rec?pw:'')+
    '<div class="card"><h3>Profil</h3><label class="rw"><span>Görünen ad</span><input id="pName" maxlength="24" value="'+esc(p.name||prof.name)+'"></label><label class="rw"><span>Kullanıcı adı</span><input id="pUser" maxlength="20" value="'+esc(p.username||'')+'"></label><label class="rw"><span>Profilim herkese açık</span><input id="pPub" type="checkbox"'+(p.is_public!==false?' checked':'')+'></label>'+
    '<div class="row"><button class="btn acc" data-act="saveprof">Kaydet</button>'+(p.username?'<a class="btn" data-l href="/user/'+encodeURIComponent(p.username)+'">Herkese açık profilim</a>':'')+'<button class="btn" data-act="logout">Çıkış yap</button></div><p class="dim">'+esc(user.email||'')+'</p></div>'+
    '<div id="statsHost">'+statsHTML()+'</div><div class="card"><h3>Başarılar</h3>'+achHTML(T)+'</div>'+(Auth.rec?'':pw)}}
};

/* ================= ROUTER ================= */
const Rt={tk:0,inGame:false,
  routes:[['/','home'],['/welcome','welcome'],['/login','login'],['/modes','modes'],['/game/:mode','game'],['/user/:name','user'],['/account','account'],['/settings','settings']],
  match(p){p=p.replace(/\/+$/,'')||'/';const b=p.split('/');for(const[r,n]of Rt.routes){const a=r.split('/');if(a.length!==b.length)continue;const o={};if(a.every((x,i)=>x[0]===':'?(o[x.slice(1)]=decodeURIComponent(b[i]),!!b[i]):x===b[i]))return{n,p:o}}return{n:'nf',p:{}}},
  go(u,rep){history[rep?'replaceState':'pushState'](null,'',u);return Rt.render()},
  async render(){const my=++Rt.tk,m=Rt.match(location.pathname);
    if(!lsGet('ntwel','')&&!user&&!['welcome','login'].includes(m.n))return Rt.go('/welcome',true);
    if(user&&(m.n==='welcome'||m.n==='login'))return Rt.go('/',true);
    if(Rt.inGame&&m.n!=='game'){if(state==='play'||state==='pause'){Sess.end(false);setMode(mode)}Rt.inGame=false;resetTheme()}
    Pg.live=null;let pg;try{pg=await Pg[m.n](m.p)}catch(e){pg={t:'Hata',h:'<section class="card"><p>Sayfa yüklenemedi: '+esc(e.message)+'</p></section>'}}
    if(my!==Rt.tk)return;
    document.title=pg.t+' · Neon Tetris Arena';document.body.dataset.v=pg.game?'game':'page';
    $('view').innerHTML=pg.game?'':pg.h;
    if(pg.game){Rt.inGame=true;if(m.p.mode!==mode)setMode(m.p.mode)}
    document.querySelectorAll('#nav a').forEach(a=>{const h=a.getAttribute('href');a.classList.toggle('on',h==='/'?location.pathname==='/':location.pathname.startsWith(h.split('/').slice(0,2).join('/')))});
    renderHdr();try{pg.a&&pg.a()}catch(e){console.error('[sayfa]',e)}scrollTo(0,0);document.body.classList.add('ready')}};
document.addEventListener('click',e=>{const a=e.target.closest('a[data-l]');if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&e.button===0){e.preventDefault();$('rail').classList.remove('open');Rt.go(a.getAttribute('href'))}
  const b=e.target.closest('[data-act]');if(b&&acts[b.dataset.act])acts[b.dataset.act](b,e)});
addEventListener('popstate',()=>Rt.render());
document.addEventListener('input',e=>{const t=e.target,k=t.dataset&&t.dataset.fx;if(!k)return;
  FX[k]=t.type==='checkbox'?t.checked:t.type==='range'?+t.value:t.value;if(t.tagName==='SELECT'&&window.FXP&&FXP[k])FX[k]=+t.value;if(t.type==='range'){const b=t.parentNode.querySelector('b');if(b)b.textContent=t.value}
  if(k==='acc')FX.auto=false;if(k==='auto'&&!FX.auto||k==='theme'||k==='acc')resetTheme();if(/vol$|^vsnd$|^vfx$/.test(k)){if(k==='vsnd')Media.unz();syncAudioUI()}window.fxChanged&&fxChanged(k);saveProf()});
$('vidBtn').onclick=()=>$('rail').classList.toggle('open');$('mclose').onclick=()=>$('rail').classList.remove('open');

/* ---- eylemler ---- */
const msg=t=>{const e=$('amsg');if(e)e.textContent=t};
const trErr=m=>/Invalid login/i.test(m)?'E-posta veya şifre hatalı.':/already registered|already been registered/i.test(m)?'Bu e-posta zaten kayıtlı.':/Email not confirmed/i.test(m)?'Önce e-postandaki doğrulama bağlantısına tıkla.':/password/i.test(m)?'Şifre en az 8 karakter olmalı.':m;
acts.tab=b=>{document.querySelectorAll('.tabs .chip').forEach(c=>c.classList.toggle('on',c===b));$('t-in').hidden=b.dataset.t!=='in';$('t-up').hidden=b.dataset.t!=='up';msg('')};
acts.theme=b=>{FX.theme=b.dataset.v;resetTheme();saveProf();document.querySelectorAll('.th').forEach(x=>x.classList.toggle('on',x===b))};
acts.google=async()=>{const r=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:Auth.site()+'/'}});if(r.error)msg('Google girişi başarısız: '+r.error.message)};
acts.login=async b=>{b.disabled=true;msg('Giriş yapılıyor…');const r=await sb.auth.signInWithPassword({email:$('lEmail').value.trim(),password:$('lPass').value});b.disabled=false;msg(r.error?trErr(r.error.message):'')};
acts.register=async b=>{const u=$('rUser').value.trim().toLowerCase(),e=$('rEmail').value.trim(),p=$('rPass').value;
  if(!/^[a-z0-9_]{3,20}$/.test(u))return msg('Kullanıcı adı 3-20 karakter; yalnızca a-z, 0-9 ve _ olabilir.');if(p.length<8)return msg('Şifre en az 8 karakter olmalı.');
  b.disabled=true;msg('Hesap oluşturuluyor…');
  try{const av=await sb.rpc('username_available',{p});if(av.data===false){msg('Bu kullanıcı adı alınmış.');return}
    const r=await sb.auth.signUp({email:e,password:p,options:{data:{username:u},emailRedirectTo:Auth.site()+'/'}});
    if(r.error)msg(trErr(r.error.message));else if(!r.data.session)msg('Hesap oluşturuldu. E-postana gelen doğrulama bağlantısına tıkla, sonra giriş yap.');else msg('')}
  finally{b.disabled=false}};
acts.logout=async()=>{Auth.out=true;await sb.auth.signOut();Auth.out=false;try{localStorage.removeItem('ntwel')}catch(e){}Rt.go('/welcome',true)};
acts.forgot=async b=>{const e=($('lEmail')||{}).value.trim();if(!/^\S+@\S+\.\S+$/.test(e))return msg('Önce yukarıya e-posta adresini yaz.');b.disabled=true;const r=await sb.auth.resetPasswordForEmail(e,{redirectTo:Auth.site()+'/account'});b.disabled=false;msg(r.error?trErr(r.error.message):'Bu adres kayıtlıysa şifre sıfırlama bağlantısı e-postana gönderildi.')};
acts.setpass=async b=>{const p=$('np').value;if(p.length<8)return toast('Şifre en az 8 karakter olmalı.');b.disabled=true;const r=await sb.auth.updateUser({password:p});b.disabled=false;if(r.error)return toast('Şifre değiştirilemedi: '+trErr(r.error.message));$('np').value='';Auth.rec=false;toast('Şifren güncellendi.');Rt.render()};
acts.resetfx=()=>{Object.assign(FX,FX0);resetTheme();syncAudioUI();window.fxApply&&fxApply();saveProf();Rt.render();toast('Ayarlar varsayılana döndü.')};
acts.guest=()=>{lsSet('ntwel','g');Sess.persist();Rt.go('/')};
acts.saveprof=async()=>{const name=$('pName').value.trim().slice(0,24)||'Oyuncu',un=$('pUser').value.trim().toLowerCase();
  if(!/^[a-z0-9_]{3,20}$/.test(un))return toast('Kullanıcı adı 3-20 karakter; a-z, 0-9, _');
  const r=await sb.from('profiles').update({name,username:un,is_public:$('pPub').checked,updated_at:new Date().toISOString()}).eq('id',user.id).select().maybeSingle();
  if(r.error)return toast(r.error.code==='23505'?'Bu kullanıcı adı alınmış.':'Kaydedilemedi: '+r.error.message);
  Auth.p=r.data;prof.name=name;saveProf();renderHdr();toast('Profil kaydedildi.');Rt.render()};

/* ================= BAŞLAT ================= */
window.Sess=Sess;window.Media=Media;window.Auth=Auth;window.VA=VA;
(async()=>{
  try{Sess.initInfo();Media.mount();Sess.recover();await Auth.init();Auth.booted=true;renderHdr();await Rt.render()}
  catch(e){console.error(e);note('Başlatma hatası: '+e.message)}
  finally{document.body.classList.add('ready')}})();
