/* Setwerk – Daten sichern & wiederherstellen
   Speichert Bibliothek, Crates, Sets, Gigs, Kapitel, Verlauf, DJ-Schul-Fortschritt und Einstellungen
   als eine Datei (setwerk-backup-JJJJ-MM-TT.json) – zum Umziehen auf ein anderes Gerät, eine andere
   Adresse oder als Sicherheitskopie. Alles bleibt lokal: Die Datei wird nur auf dem eigenen Gerät gespeichert. */
(()=>{
// Was in die Sicherung kommt (localStorage). Nicht dabei: Anmeldung, Update-Zwischenspeicher, Musikdateien.
const KEYS=['setwerk.v1','setwerk.history','setwerk.school','setwerk.lang','setwerk.playMode','setwerk.seenVersion'];
const LAST='setwerk.lastBackup';

function collect(){
  const data={};for(const k of KEYS){try{const v=localStorage.getItem(k);if(v!=null)data[k]=v}catch(_){}}
  return{setwerk:'backup',v:1,created:new Date().toISOString(),app:typeof APP_VERSION!=='undefined'?APP_VERSION:'',data};
}
function backupNow(){
  const b=collect(),d=new Date(),day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  download(`setwerk-backup-${day}.json`,JSON.stringify(b),'application/json');
  try{localStorage.setItem(LAST,b.created)}catch(_){}
  toast('💾 Sicherung gespeichert');renderBackupBox();
}
function summary(data){
  let s={tracks:0,sets:0,gigs:0,crates:0};
  try{const v=JSON.parse(data['setwerk.v1']||'{}');s={tracks:(v.tracks||[]).length,sets:(v.sets||[]).length,gigs:(v.gigs||[]).length,crates:(v.crates||[]).length}}catch(_){}
  return s;
}
async function restoreFrom(file){
  let b;try{b=JSON.parse(await file.text())}catch(_){return toast('Diese Datei ist keine Setwerk-Sicherung')}
  if(!b||b.setwerk!=='backup'||!b.data||typeof b.data!=='object')return toast('Diese Datei ist keine Setwerk-Sicherung');
  showRestore(b);
}
// Vorschau + Bestätigung; auch für den Umzug von der alten Adresse (umzug.js)
function showRestore(b,title='📥 Sicherung wiederherstellen?'){
  const s=summary(b.data),when=b.created?new Date(b.created).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'}):'';
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="card" style="max-width:460px"><h2>${esc(title)}</h2>
    <p class="sub">Sicherung vom <b>${esc(when)}</b></p>
    <div class="stats" style="grid-template-columns:repeat(4,1fr);margin:10px 0">
      <div class="stat"><div class="v">${s.tracks}</div><div class="l">Tracks</div></div><div class="stat"><div class="v">${s.sets}</div><div class="l">Sets</div></div>
      <div class="stat"><div class="v">${s.gigs}</div><div class="l">Gigs</div></div><div class="stat"><div class="v">${s.crates}</div><div class="l">Crates</div></div></div>
    <div class="hintbox">⚠️ Deine aktuellen Daten in Setwerk werden dabei <b>ersetzt</b>.</div>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="rsNo">Abbrechen</button><button class="btn pri" id="rsYes">Wiederherstellen</button></div></div>`;
  document.body.appendChild(m);const close=()=>m.remove();m.onclick=e=>{if(e.target===m)close()};
  m.querySelector('#rsNo').onclick=close;
  m.querySelector('#rsYes').onclick=()=>{
    try{for(const k of KEYS){if(k in b.data)localStorage.setItem(k,String(b.data[k]));else localStorage.removeItem(k)}}
    catch(_){close();return toast('Wiederherstellen fehlgeschlagen – zu wenig Speicher im Browser?')}
    try{localStorage.setItem('setwerk.restored','1')}catch(_){}
    location.reload();
  };
}
function renderBackupBox(){
  const box=$('#backupBox');if(!box)return;
  let last='';try{last=localStorage.getItem(LAST)||''}catch(_){}
  const lastTxt=last?`Letzte Sicherung: ${new Date(last).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}`:'Noch keine Sicherung erstellt.';
  box.innerHTML=`<div class="card" style="background:var(--panel2)"><div class="row" style="justify-content:space-between">
    <div style="min-width:0;flex:1"><h3 style="margin-bottom:2px">💾 Daten sichern <span style="text-transform:none;letter-spacing:0;font-weight:500">– Bibliothek, Sets, Gigs & Crates als Datei</span></h3>
    <div class="small muted">Zum Umziehen auf ein anderes Gerät oder als Sicherheitskopie. Die Datei bleibt bei dir. Musikdateien sind nicht enthalten.</div>
    <div class="small muted" style="margin-top:2px">${lastTxt}</div></div>
    <div class="row"><button class="btn sm pri" id="bkSave">💾 Sichern</button><label class="btn sm" style="cursor:pointer">📥 Wiederherstellen<input type="file" id="bkFile" accept=".json,application/json" hidden></label></div></div></div>`;
}
document.addEventListener('click',e=>{if(e.target.closest('#bkSave'))backupNow()});
document.addEventListener('change',e=>{if(e.target.id==='bkFile'&&e.target.files[0]){restoreFrom(e.target.files[0]);e.target.value=''}});

// Platz in der Bibliothek, unter „Musikordner verbinden“
const audio=$('#audioBox');
if(audio&&!$('#backupBox')){const d=document.createElement('div');d.id='backupBox';d.style.marginTop='12px';audio.after(d)}
renderBackupBox();
try{if(localStorage.getItem('setwerk.restored')){localStorage.removeItem('setwerk.restored');setTimeout(()=>toast('✅ Sicherung wiederhergestellt'),700)}}catch(_){}
window.setwerkBackup=backupNow;window.setwerkBackupData=collect;window.setwerkShowRestore=showRestore;window.renderBackupBox=renderBackupBox;
})();
