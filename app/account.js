/* Setwerk – Meine Dateien (lokal), DJ-Schule-Fortschritt und Konto (Supabase, Login per E-Mail-Code)
   Dateien bleiben IMMER nur auf diesem Gerät (IndexedDB). Über das Konto werden nur Fortschritt & Einstellungen abgeglichen. */

/* ================= Anmeldepflicht für DJ-Schule & Meine Dateien ================= */
// acct wird weiter unten angelegt; diese Funktionen laufen erst nach dem Laden.
function loginGate(){if(!SB())return null;if(!acct.ready)return 'loading';return acct.user?null:'locked'}
function lockHtml(kind){
  const t=kind==='school'?{ic:'🎓',h:'Melde dich an, um die DJ-Schule zu nutzen',p:'Lektionen, Camelot-Rad, Werkzeuge und dein Lernfortschritt – auf all deinen Geräten.'}
    :{ic:'📁',h:'Melde dich an, um „Meine Dateien“ zu nutzen',p:'Lege Musik, PDFs, Rider und Notizen ab. Die Dateien selbst bleiben trotzdem nur auf diesem Gerät.'};
  return`<div class="card" style="max-width:640px;margin:40px auto;text-align:center;padding:40px 28px"><div style="font-size:54px">${t.ic}</div><h2 style="font-size:26px;margin:12px 0 8px">${t.h}</h2><p class="sub" style="font-size:16px">${t.p}</p>
    <ul style="list-style:none;padding:0;margin:18px auto 24px;display:inline-grid;gap:8px;text-align:left;color:var(--muted)"><li>✓ Kostenlos</li><li>✓ Registrieren in einer Minute – mit E-Mail und Passwort</li><li>✓ Set-Builder, Bibliothek & Live bleiben ohne Konto nutzbar</li></ul>
    <div><button class="btn pri big" style="max-width:320px" data-login="1">👤 Anmelden oder registrieren</button></div></div>`;
}
function loadingHtml(){return'<div class="empty"><div class="big">⏳</div>Anmeldung wird geprüft …</div>'}
document.addEventListener('click',e=>{if(e.target.closest('[data-login]'))acctModal()});

/* ================= Meine Dateien (IndexedDB) ================= */
const FDB={db:null};
function fdbOpen(){return FDB.db?Promise.resolve(FDB.db):new Promise((res,rej)=>{const r=indexedDB.open('setwerk-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('files',{keyPath:'id'});r.onsuccess=()=>{FDB.db=r.result;res(r.result)};r.onerror=()=>rej(r.error)})}
async function fdb(mode,fn){const db=await fdbOpen();return new Promise((res,rej)=>{const tx=db.transaction('files',mode),st=tx.objectStore('files');let out;Promise.resolve(fn(st)).then(v=>out=v);tx.oncomplete=()=>res(out);tx.onerror=()=>rej(tx.error)})}
const fdbAll=()=>fdb('readonly',st=>new Promise(r=>{const q=st.getAll();q.onsuccess=()=>r(q.result)}));
const fdbPut=rec=>fdb('readwrite',st=>{st.put(rec)});
const fdbDel=id=>fdb('readwrite',st=>{st.delete(id)});
const fileKind=(name,type)=>/^audio\//.test(type)||AUDIO_RE.test(name)?'audio':/pdf/.test(type)||/\.pdf$/i.test(name)?'pdf':/^image\//.test(type)?'image':/^text\//.test(type)||/\.(txt|md)$/i.test(name)?'text':'other';
const KIND_ICON={audio:'🎵',pdf:'📄',image:'🖼️',text:'📝',note:'🗒️',other:'📦'};
const fmtSize=b=>b>1e9?(b/1e9).toFixed(1)+' GB':b>1e6?(b/1e6).toFixed(1)+' MB':Math.max(1,Math.round(b/1e3))+' KB';
let myFiles=[],fileFilter='all',fileQ='';
async function loadMyFiles(){
  try{myFiles=(await fdbAll()).sort((a,b)=>b.added-a.added)}catch(_){myFiles=[]}
  // abgelegte Musikdateien automatisch fürs Vorhören, „Übergang anhören“ und die Energie-Messung verbinden
  if(loginGate())return; // Dateien erst nach Anmeldung verbinden
  for(const f of myFiles)if(f.kind==='audio'&&f.blob)audioFiles.set(f.name.normalize('NFC').toLowerCase(),new File([f.blob],f.name,{type:f.type}));
}
async function addFiles(list){
  let n=0,bytes=0;
  try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(_){}
  for(const f of list){if(!f.size)continue;await fdbPut({id:uid(),name:f.name,type:f.type||'',size:f.size,added:Date.now(),kind:fileKind(f.name,f.type||''),blob:f});n++;bytes+=f.size}
  await loadMyFiles();renderFiles();renderAll();toast(`${n} Datei${n===1?'':'en'} gespeichert (${fmtSize(bytes)}) – nur auf diesem Gerät`);
}
async function storageInfo(){try{const e=await navigator.storage.estimate();return e}catch(_){return null}}
async function renderFiles(){
  const box=$('#files');if(!box)return;
  const g=loginGate();if(g){box.innerHTML=g==='loading'?loadingHtml():lockHtml('files');return}
  const est=await storageInfo(),used=myFiles.reduce((a,f)=>a+(f.size||0),0);
  const shown=myFiles.filter(f=>(fileFilter==='all'||f.kind===fileFilter||(fileFilter==='text'&&f.kind==='note'))&&(!fileQ||f.name.toLowerCase().includes(fileQ.toLowerCase())));
  const audioMatched=state.tracks.filter(t=>myFiles.some(f=>f.kind==='audio'&&f.name.normalize('NFC').toLowerCase()===baseName(t.path))).length;
  box.innerHTML=`<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-start">
    <div><h2>Meine Dateien</h2><p class="sub" style="margin:0">Musik, PDFs, Bilder und Notizen – gespeichert <b>nur auf diesem Gerät</b>. Nichts wird hochgeladen.</p></div>
    <div class="small muted" style="text-align:right">${myFiles.length} Dateien · ${fmtSize(used)}${est&&est.quota?`<br>frei: ca. ${fmtSize(Math.max(0,est.quota-est.usage))}`:''}</div></div>
    <div class="drop" id="fDrop" style="margin-top:14px"><b>Dateien hierher ziehen oder klicken</b><span class="muted">MP3, WAV, AIFF, FLAC, M4A · PDF · Bilder · Text</span><input type="file" id="fInput" multiple hidden></div>
    <div class="row" style="margin-top:12px">
      <label class="btn sm" style="cursor:pointer">📁 Ganzen Ordner ablegen<input type="file" id="fDir" webkitdirectory multiple hidden></label>
      <button class="btn sm" id="fNote">🗒️ Neue Notiz</button>
      <input type="search" id="fQ" placeholder="Dateien suchen …" value="${esc(fileQ)}" style="flex:1;min-width:160px">
      <div class="chips">${[['all','Alle'],['audio','🎵 Musik'],['pdf','📄 PDF'],['image','🖼️ Bilder'],['text','📝 Notizen']].map(([k,l])=>`<button class="chip ${fileFilter===k?'on':''}" data-ff="${k}">${l}</button>`).join('')}</div>
    </div>
    ${audioMatched?`<div class="hintbox" style="margin-top:12px">🎧 ${audioMatched} Track${audioMatched===1?' deiner Bibliothek ist':'s deiner Bibliothek sind'} über abgelegte Musikdateien verbunden – Vorhören, „Übergang anhören“ und Energie-Messung funktionieren ohne Ordner-Auswahl.</div>`:''}
    <div style="margin-top:14px">${shown.map(f=>`<div class="crate"><div class="row" style="gap:12px;min-width:0;flex:1"><span style="font-size:22px">${KIND_ICON[f.kind]||'📦'}</span><div style="min-width:0"><b style="word-break:break-all">${esc(f.name)}</b><div class="small muted">${fmtSize(f.size||0)} · ${new Date(f.added).toLocaleDateString('de-DE')}</div></div></div>
      <div class="row" style="gap:6px">${f.kind==='audio'?`<button class="btn sm" data-fplay="${f.id}">▶</button>`:''}${f.kind==='note'?`<button class="btn sm" data-fedit="${f.id}">Bearbeiten</button>`:`<button class="btn sm" data-fopen="${f.id}">Öffnen</button>`}<button class="btn sm" data-fdl="${f.id}">⬇</button><button class="btn sm" data-fdel="${f.id}">✕</button></div></div>`).join('')||`<div class="empty" style="padding:30px">${myFiles.length?'Nichts gefunden.':'Noch keine Dateien. Leg Musik, Rider, Setlisten oder Notizen ab.'}</div>`}</div></div>`;
}
function noteEditor(rec){
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="card" style="max-width:620px;width:100%"><h2>${rec?'Notiz bearbeiten':'Neue Notiz'}</h2>
    <input type="text" id="nTitle" placeholder="Titel" value="${esc(rec?rec.name.replace(/\.txt$/,''):'')}" style="width:100%;margin:10px 0">
    <textarea id="nBody" style="min-height:240px" placeholder="z. B. Wünsche vom Gastgeber, Ablauf, Kontakt …">${esc(rec?rec.text||'':'')}</textarea>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="nCancel">Abbrechen</button><button class="btn pri" id="nSave">Speichern</button></div></div>`;
  document.body.appendChild(m);$('#nTitle').focus();
  m.querySelector('#nCancel').onclick=()=>m.remove();
  m.querySelector('#nSave').onclick=async()=>{const title=($('#nTitle').value.trim()||'Notiz')+'.txt',text=$('#nBody').value,blob=new Blob([text],{type:'text/plain'});
    await fdbPut({id:rec?rec.id:uid(),name:title,type:'text/plain',size:blob.size,added:rec?rec.added:Date.now(),kind:'note',text,blob});m.remove();await loadMyFiles();renderFiles()};
}
document.addEventListener('click',async e=>{
  const el=e.target.closest('#fDrop,#fNote,[data-ff],[data-fplay],[data-fopen],[data-fdl],[data-fdel],[data-fedit]');if(!el||!el.closest('#files'))return;const d=el.dataset;
  const rec=id=>myFiles.find(f=>f.id===id);
  if(el.id==='fDrop')$('#fInput').click();
  else if(el.id==='fNote')noteEditor(null);
  else if(d.ff){fileFilter=d.ff;renderFiles()}
  else if(d.fedit)noteEditor(rec(d.fedit));
  else if(d.fplay){const f=rec(d.fplay);stopBlend();if(pAudio._url)URL.revokeObjectURL(pAudio._url);pAudio._url=URL.createObjectURL(f.blob);pAudio.src=pAudio._url;pAudio.play().catch(()=>{});$('#pTitle').textContent=f.name;$('#player').hidden=false}
  else if(d.fopen){const f=rec(d.fopen);const u=URL.createObjectURL(f.blob);window.open(u,'_blank');setTimeout(()=>URL.revokeObjectURL(u),60000)}
  else if(d.fdl){const f=rec(d.fdl);download(f.name,f.blob)}
  else if(d.fdel)armed(el,async()=>{await fdbDel(d.fdel);const f=rec(d.fdel);if(f&&f.kind==='audio')audioFiles.delete(f.name.normalize('NFC').toLowerCase());await loadMyFiles();renderFiles();renderAll()},'Löschen?');
});
document.addEventListener('change',e=>{if(e.target.id==='fInput'||e.target.id==='fDir'){const l=[...e.target.files];e.target.value='';if(l.length)addFiles(l)}});
document.addEventListener('input',e=>{if(e.target.id==='fQ'){fileQ=e.target.value;renderFiles().then(()=>{const q=$('#fQ');q.focus();q.setSelectionRange(q.value.length,q.value.length)})}});
document.addEventListener('dragover',e=>{const z=e.target.closest&&e.target.closest('#fDrop');if(z){e.preventDefault();z.classList.add('over')}});
document.addEventListener('dragleave',e=>{const z=e.target.closest&&e.target.closest('#fDrop');if(z)z.classList.remove('over')});
document.addEventListener('drop',e=>{const z=e.target.closest&&e.target.closest('#fDrop');if(!z)return;e.preventDefault();z.classList.remove('over');addFiles([...e.dataTransfer.files])});

/* ================= DJ-Schule: Fortschritt ================= */
const SCHOOL_KEY='setwerk.school';
function schoolDone(){try{return JSON.parse(localStorage.getItem(SCHOOL_KEY)||'{}')}catch(_){return{}}}
function setSchoolDone(o){try{localStorage.setItem(SCHOOL_KEY,JSON.stringify(o))}catch(_){};queueSync()}
const _renderSchool=renderSchool;
renderSchool=function(){
  const g=loginGate();if(g){$('#school').innerHTML=g==='loading'?loadingHtml():lockHtml('school');return}
  _renderSchool();
  const done=schoolDone(),n=LESSONS.length,k=LESSONS.filter((_,i)=>done[i]).length;
  const head=document.querySelector('#school .card');if(!head)return;
  const bar=document.createElement('div');bar.style.margin='0 0 16px';
  bar.innerHTML=`<div class="row" style="justify-content:space-between"><b>Dein Fortschritt: ${k}/${n} Lektionen</b><span class="small muted">${k===n?'🎉 Alles geschafft!':acct.user?'☁️ wird mit deinem Konto abgeglichen':'Mit Konto auf allen Geräten gleich'}</span></div><div class="pbar" style="height:8px;margin-top:8px"><i style="width:${k/n*100}%;background:linear-gradient(90deg,var(--accent),var(--accent2))"></i></div>`;
  head.querySelector('.sub').after(bar);
  document.querySelectorAll('#school details.lesson').forEach((d,i)=>{
    const s=d.querySelector('summary');s.innerHTML=(done[i]?'✅ ':'')+s.innerHTML;
    const b=document.createElement('label');b.className='check';b.style.marginTop='4px';b.innerHTML=`<input type="checkbox" data-lesson="${i}" ${done[i]?'checked':''}> <b>Lektion verstanden</b>`;
    d.querySelector('.body').appendChild(b);
  });
};
document.addEventListener('change',e=>{const i=e.target.dataset&&e.target.dataset.lesson;if(i==null)return;const d=schoolDone();e.target.checked?d[i]=true:delete d[i];setSchoolDone(d);const sc=scrollY;renderSchool();scrollTo(0,sc);if(e.target.checked)toast('Stark! Lektion abgehakt ✅')});

/* ================= Konto (Supabase, Login per E-Mail-Code) ================= */
const acct={sb:null,user:null,lastSync:0,timer:null,busy:false,ready:false};
const SB=()=>window.SETWERK_SUPABASE&&window.SETWERK_SUPABASE.url&&window.SETWERK_SUPABASE.anonKey?window.SETWERK_SUPABASE:null;
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
async function refreshGated(){
  if(acct.user){await loadMyFiles();renderAll()}else{for(const f of myFiles)if(f.kind==='audio')audioFiles.delete(f.name.normalize('NFC').toLowerCase());renderAll()}
  const on=$('nav button.on')?.dataset.tab;if(on==='school')renderSchool();if(on==='files')renderFiles();
}
async function sbInit(){
  if(acct.sb||!SB())return acct.sb;
  try{if(!window.supabase)await loadScript('vendor/supabase.min.js')}catch(_){acct.ready=true;refreshGated();toast('Keine Internetverbindung – Anmeldung gerade nicht möglich');return null}
  acct.sb=window.supabase.createClient(SB().url,SB().anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  const{data}=await acct.sb.auth.getSession();acct.user=data.session?data.session.user:null;
  acct.sb.auth.onAuthStateChange((_ev,session)=>{const was=acct.user;acct.user=session?session.user:null;renderAcctBtn();if(!!was!==!!acct.user)refreshGated();if(acct.user&&!was)pullSync()});
  acct.ready=true;renderAcctBtn();refreshGated();if(acct.user)pullSync();
  return acct.sb;
}
// Was abgeglichen wird: nur kleine Daten, KEINE Bibliothek und KEINE Dateien
function syncPayload(){return{v:1,updated:Date.now(),school:schoolDone(),brand:{dj:state.brand.dj,title:state.brand.title,event:state.brand.event,color:state.brand.color},sets:state.sets,gigs:state.gigs,crates:state.crates.filter(c=>!c.kind),chapters:state.chapters,mood:state.mood,curve:state.curve}}
function applyPayload(p){
  if(!p)return;try{localStorage.setItem(SCHOOL_KEY,JSON.stringify(p.school||{}))}catch(_){}
  Object.assign(state.brand,p.brand||{});state.sets=p.sets||state.sets;state.gigs=p.gigs||state.gigs;
  const local=state.crates.filter(c=>c.kind);state.crates=[...(p.crates||[]),...local];
  state.chapters=p.chapters||state.chapters;state.mood=p.mood||state.mood;state.curve=p.curve||state.curve;
  _save();renderAll();if($('nav button.on')?.dataset.tab==='school')renderSchool();
}
async function pullSync(){
  if(!acct.sb||!acct.user)return;
  const{data,error}=await acct.sb.from('user_data').select('data,updated_at').eq('user_id',acct.user.id).maybeSingle();
  if(error)return toast('Abgleich fehlgeschlagen: '+error.message);
  const localTs=+(localStorage.getItem('setwerk.syncTs')||0);
  if(data&&data.data&&data.data.updated>localTs){applyPayload(data.data);localStorage.setItem('setwerk.syncTs',String(data.data.updated));toast('☁️ Daten aus deinem Konto geladen')}
  else await pushSync();
  acct.lastSync=Date.now();renderAcctBtn();
}
async function pushSync(){
  if(!acct.sb||!acct.user||acct.busy)return;acct.busy=true;
  try{const p=syncPayload();const{error}=await acct.sb.from('user_data').upsert({user_id:acct.user.id,data:p,updated_at:new Date().toISOString()});
    if(!error){localStorage.setItem('setwerk.syncTs',String(p.updated));acct.lastSync=Date.now()}}finally{acct.busy=false}
}
function queueSync(){if(!acct.user)return;clearTimeout(acct.timer);acct.timer=setTimeout(pushSync,2500)}
const _save=save;save=function(){_save();queueSync()};

function renderAcctBtn(){
  let b=$('#acctBtn');
  if(!SB()){if(b)b.remove();return}
  if(!b){b=document.createElement('button');b.id='acctBtn';b.className='btn sm';$('header nav').before(b);b.onclick=acctModal}
  b.textContent=acct.user?'👤 '+(acct.user.email||'Konto').split('@')[0]:'👤 Anmelden';
}
// „Failed to fetch“ & Co. → verständlicher Hinweis (Anmeldedienst nicht erreichbar)
const netErr=e=>e&&(/failed to fetch|load failed|networkerror|network request failed|fetch failed/i.test(e.message||'')||e.status===0||e.name==='AuthRetryableFetchError');
const NET_MSG='Der Anmeldedienst ist gerade nicht erreichbar. Prüf deine Internetverbindung – klappt es dann immer noch nicht, liegt es an uns: bitte später nochmal versuchen.';
function acctModal(){
  if(window.__SETWERK_NATIVE__&&!SB().codeInEmail&&!acct.user){
    const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="card" style="max-width:440px"><h2>👤 Konto</h2><p class="sub">Die Anmeldung per E-Mail-Code für die Mac- und Windows-App wird gerade eingerichtet. Bis dahin kannst du dich in der <a href="${SITE_URL}app/" target="_blank" style="color:var(--accent2)">Web-App</a> anmelden – deine Daten bleiben hier trotzdem erhalten.</p><div class="row" style="justify-content:flex-end"><button class="btn pri">Alles klar</button></div></div>`;
    document.body.appendChild(m);m.querySelector('button').onclick=()=>m.remove();return}
  const m=document.createElement('div');m.className='modal';document.body.appendChild(m);
  const close=()=>m.remove();m.onclick=e=>{if(e.target===m)close()};
  let otpType='email';
  const pwRow=(id,ph,ac)=>`<div style="position:relative;margin-top:8px"><input type="password" id="${id}" placeholder="${ph}" autocomplete="${ac}" style="width:100%;padding-right:44px"><button type="button" class="btn sm" data-pweye="${id}" aria-label="Passwort anzeigen" style="position:absolute;right:4px;top:50%;transform:translateY(-50%);min-height:0;padding:4px 8px">👁</button></div>`;
  m.addEventListener('click',e=>{const b=e.target.closest('[data-pweye]');if(!b)return;const i=m.querySelector('#'+b.dataset.pweye);i.type=i.type==='password'?'text':'password'});
  const legal=()=>`<label class="small" style="display:flex;gap:8px;align-items:flex-start;margin-top:10px;cursor:pointer"><input type="checkbox" id="aOk" style="margin-top:2px;width:auto"><span>Ich bin mindestens 16 Jahre alt und akzeptiere die <a href="${SITE_URL}nutzungsbedingungen/" target="_blank" style="color:var(--accent2)">Nutzungsbedingungen</a>. Die <a href="${SITE_URL}datenschutz/" target="_blank" style="color:var(--accent2)">Datenschutzerklärung</a> habe ich zur Kenntnis genommen.</span></label>`;
  const redirect=()=>/^https?:$/.test(location.protocol)?location.origin+location.pathname:SITE_URL+'app/';
  const errBox=msg=>msg?`<div class="small" role="alert" style="color:var(--bad);margin-top:8px">${esc(msg)}</div>`:'';
  const authTabs=on=>`<div class="seg" role="tablist" style="display:flex;gap:6px;margin:4px 0 14px"><button class="btn${on==='login'?' pri':''}" style="flex:1" data-amode="login" role="tab" aria-selected="${on==='login'}">Einloggen</button><button class="btn${on==='register'?' pri':''}" style="flex:1" data-amode="register" role="tab" aria-selected="${on==='register'}">Registrieren</button></div>`;
  const draw=(step,email,msg)=>{
    if(acct.user){m.innerHTML=`<div class="card" style="max-width:440px"><h2>👤 Dein Konto</h2><p class="sub">${esc(acct.user.email)}</p>
      <div class="small muted" style="margin-bottom:14px">Abgeglichen werden DJ-Schule-Fortschritt, Sets, Gigs, Smart Crates und Branding. Deine Bibliothek und deine Dateien bleiben nur auf diesem Gerät.${acct.lastSync?`<br>Zuletzt abgeglichen: ${new Date(acct.lastSync).toLocaleTimeString('de-DE')}`:''}</div>
      <details style="margin-bottom:14px"><summary class="small" style="cursor:pointer">🔑 Passwort festlegen oder ändern</summary>${pwRow('aPw1','Neues Passwort (mind. 8 Zeichen)','new-password')}${pwRow('aPw2','Passwort wiederholen','new-password')}<div id="aPwMsg"></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn" id="aPwSave">Passwort speichern</button></div></details>
      <div class="row" style="justify-content:space-between"><div class="row" style="gap:6px"><button class="btn" id="aOut">Abmelden</button><button class="btn" id="aDel" style="color:var(--bad)">Konto löschen</button></div><div class="row" style="gap:6px"><button class="btn" id="aSync">☁️ Jetzt abgleichen</button><button class="btn pri" id="aClose">Fertig</button></div></div></div>`;
      m.querySelector('#aOut').onclick=async()=>{await acct.sb.auth.signOut();close();toast('Abgemeldet – deine Dateien bleiben auf diesem Gerät gespeichert')};
      m.querySelector('#aDel').onclick=async(ev)=>{const b=ev.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Wirklich löschen? Nochmal klicken';return}
        b.disabled=true;b.textContent='Wird gelöscht …';const{error}=await acct.sb.rpc('delete_my_account');
        if(error){b.disabled=false;b.textContent='Konto löschen';toast('Löschen fehlgeschlagen – schreib mir: finnkuehn09@icloud.com');return}
        try{await acct.sb.auth.signOut({scope:'local'})}catch(_){};acct.user=null;close();refreshGated();toast('🗑️ Konto und Online-Daten gelöscht – lokale Daten bleiben auf diesem Gerät')};
      m.querySelector('#aPwSave').onclick=async()=>{const a=$('#aPw1').value,b=$('#aPw2').value,box=$('#aPwMsg');if(a.length<8){box.innerHTML=errBox('Das Passwort braucht mindestens 8 Zeichen.');return}if(a!==b){box.innerHTML=errBox('Die Passwörter stimmen nicht überein.');return}
        const{error}=await acct.sb.auth.updateUser({password:a});if(error){box.innerHTML=errBox(netErr(error)?NET_MSG:'Speichern fehlgeschlagen: '+error.message);return}close();toast('🔑 Passwort gespeichert – ab jetzt kannst du dich damit anmelden')};
      m.querySelector('#aSync').onclick=async()=>{await pushSync();toast('☁️ Abgeglichen');close()};m.querySelector('#aClose').onclick=close;return}
    if(step==='code'){m.innerHTML=`<div class="card" style="max-width:440px"><h2>📬 ${otpType==='signup'?'E-Mail bestätigen':'Code eingeben'}</h2><p class="sub">Wir haben dir eine E-Mail an <b>${esc(email)}</b> geschickt. ${otpType==='signup'?'Bestätige damit dein neues Konto – ':''}${SB().codeInEmail?'Gib den Code aus der Mail ein – oder klick einfach auf „Jetzt anmelden“. Keine Mail? Schau im Spam-/Werbung-Ordner nach.':'Klick auf den Anmelde-Link in der Mail – du kommst direkt angemeldet zurück. Du kannst dieses Fenster schließen.'}</p>
      <input type="text" id="aCode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Code" style="width:100%;font-size:24px;letter-spacing:.3em;text-align:center">
      ${msg?`<div class="small" style="color:var(--bad);margin-top:8px">${esc(msg)}</div>`:''}
      <div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn" id="aBack">← Zurück</button><button class="btn pri" id="aVerify">Anmelden</button></div></div>`;
      $('#aCode').focus();m.querySelector('#aBack').onclick=()=>draw(otpType==='signup'?'register':'login',email);
      m.querySelector('#aVerify').onclick=async()=>{const token=$('#aCode').value.replace(/\s/g,'');const{error}=await acct.sb.auth.verifyOtp({email,token,type:otpType});if(error)return draw('code',email,netErr(error)?NET_MSG:'Code ungültig oder abgelaufen.');close();toast('👋 Angemeldet als '+email)};return}
    if(step==='login'||step==='register'){const reg=step==='register';
      m.innerHTML=`<div class="card" style="max-width:440px"><h2>👤 ${reg?'Konto erstellen':'Einloggen'}</h2>${authTabs(step)}
      <p class="sub" style="margin-top:0">${reg?'Kostenlos: DJ-Schule, „Meine Dateien“, Setwerk Pro und die Live-Kiste – und deine Sets und Gigs sind auf allen Geräten gleich.':'Willkommen zurück! Melde dich mit E-Mail und Passwort an.'}</p>
      <form id="aForm" novalidate><input type="email" id="aEmail" placeholder="deine@email.de" autocomplete="${reg?'email':'username'}" value="${esc(email||'')}" style="width:100%">
      ${pwRow('aPw',reg?'Passwort (mind. 8 Zeichen)':'Passwort',reg?'new-password':'current-password')}${reg?pwRow('aPw2','Passwort wiederholen','new-password'):''}
      ${errBox(msg)}${reg?legal():''}
      ${reg?'<div class="small muted" style="margin-top:8px">Deine Musik und Dateien werden nie hochgeladen. Du kannst dein Konto jederzeit selbst löschen.</div>':`<div class="small" style="margin-top:10px"><a href="#" id="aCodeLink" style="color:var(--accent2)">Passwort vergessen? Mit Code per E-Mail anmelden</a></div>`}
      <div class="row" style="justify-content:flex-end;margin-top:14px"><button type="button" class="btn" id="aCancel">Abbrechen</button><button type="submit" class="btn pri" id="aGo">${reg?'Registrieren':'Einloggen'}</button></div></form></div>`;
      m.querySelectorAll('[data-amode]').forEach(x=>x.onclick=()=>draw(x.dataset.amode,$('#aEmail').value.trim()));
      (email?$('#aPw'):$('#aEmail')).focus();m.querySelector('#aCancel').onclick=close;
      if(!reg)m.querySelector('#aCodeLink').onclick=e=>{e.preventDefault();draw('email',$('#aEmail').value.trim())};
      m.querySelector('#aForm').onsubmit=async ev=>{ev.preventDefault();const btn=$('#aGo');if(btn.disabled)return;const em=$('#aEmail').value.trim(),pw=$('#aPw').value;
        if(!/^\S+@\S+\.\S+$/.test(em))return draw(step,em,'Bitte eine gültige E-Mail-Adresse eingeben.');
        if(reg){if(pw.length<8)return draw(step,em,'Das Passwort braucht mindestens 8 Zeichen.');if(pw!==$('#aPw2').value)return draw(step,em,'Die Passwörter stimmen nicht überein.');if(!$('#aOk').checked)return draw(step,em,'Bitte bestätige Alter und Nutzungsbedingungen.')}
        else if(!pw)return draw(step,em,'Bitte dein Passwort eingeben.');
        btn.disabled=true;btn.textContent=reg?'Wird erstellt …':'Anmelden …';
        if(reg){const{data,error}=await acct.sb.auth.signUp({email:em,password:pw,options:{emailRedirectTo:redirect()}});
          if(error){if(netErr(error))return draw(step,em,NET_MSG);if(/already|registered|exists/i.test(error.message))return draw('login',em,'Diese E-Mail ist schon registriert – melde dich an.');if(error.status===429||/rate|security purposes/i.test(error.message))return draw(step,em,'Zu viele Versuche – bitte kurz warten.');return draw(step,em,'Registrieren fehlgeschlagen: '+error.message)}
          if(data&&data.session){close();toast('🎉 Willkommen bei Setwerk, '+em.split('@')[0]+'!');return}
          if(data&&data.user&&Array.isArray(data.user.identities)&&!data.user.identities.length)return draw('login',em,'Diese E-Mail ist schon registriert – melde dich an.');
          otpType='signup';return draw('code',em,'',true)}
        const{error}=await acct.sb.auth.signInWithPassword({email:em,password:pw});
        if(error){if(netErr(error))return draw(step,em,NET_MSG);if(/confirm/i.test(error.message))return draw('login',em,'Bitte bestätige zuerst deine E-Mail-Adresse (Link oder Code in der Mail).');if(error.status===429)return draw(step,em,'Zu viele Versuche – bitte kurz warten.');return draw(step,em,'E-Mail oder Passwort falsch. Noch kein Passwort? Nutze „Passwort vergessen“.')}
        close();toast('👋 Angemeldet als '+em)};
      return}
    m.innerHTML=`<div class="card" style="max-width:440px"><h2>📬 Mit Code anmelden</h2><p class="sub">Passwort vergessen oder noch keins? Du bekommst einen Anmelde-Code per E-Mail. Danach kannst du unter „Dein Konto“ ein neues Passwort festlegen.</p>
      <input type="email" id="aEmail" placeholder="deine@email.de" value="${esc(email||'')}" style="width:100%">
      ${errBox(msg)}${legal()}
      <div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn" id="aCancel">← Zurück</button><button class="btn pri" id="aSend">Code senden</button></div></div>`;
    $('#aEmail').focus();m.querySelector('#aCancel').onclick=()=>draw('login',$('#aEmail').value.trim());
    m.querySelector('#aSend').onclick=async(ev)=>{const btn=ev.currentTarget;if(btn.disabled)return;const em=$('#aEmail').value.trim();if(!/^\S+@\S+\.\S+$/.test(em))return draw('email',em,'Bitte eine gültige E-Mail-Adresse eingeben.');
      if(!$('#aOk').checked)return draw('email',em,'Bitte bestätige Alter und Nutzungsbedingungen.');
      btn.disabled=true;btn.textContent='Wird gesendet …';otpType='email';
      const{error}=await acct.sb.auth.signInWithOtp({email:em,options:{shouldCreateUser:true,emailRedirectTo:redirect()}});
      if(error){if(netErr(error))return draw('email',em,NET_MSG);if(error.status===429||/rate|security purposes/i.test(error.message))return draw('code',em,'Eine Mail wurde gerade schon verschickt – bitte kurz warten und im Spam-Ordner nachsehen.');return draw('email',em,'Senden fehlgeschlagen: '+error.message)}
      draw('code',em)};
  };
  draw('login');
}

/* ================= Einbindung ================= */
(()=>{
  const nav=$('header nav');
  if(!$('nav button[data-tab="files"]')){const b=document.createElement('button');b.dataset.tab='files';b.textContent='Dateien';$('nav button[data-tab="school"]').before(b);
  }
  if(!$('#tab-files')){const s=document.createElement('section');s.className='tab';s.id='tab-files';s.innerHTML='<div id="files"></div>';$('main').appendChild(s)}
  if(typeof tabsInit==='function')tabsInit(); // Rollen/IDs auch für den neuen Tab (Klicks laufen über die Tableiste)
  loadMyFiles().then(()=>{renderAll();if(location.hash==='#files')$('nav button[data-tab="files"]').click()});
  sbInit();
})();
