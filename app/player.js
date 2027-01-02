/* Setwerk – Musik-Player
   Spielt die eigenen Musikdateien ab (verbundener Musikordner oder „Meine Dateien“): ganze Songs oder 40-s-Vorschau,
   Warteschlange (Set, Bibliothek), Zeitleiste, Lautstärke, Medientasten und Leertaste. */

const PL={queue:[],pos:-1,mode:'full',until:null,ctx:''};
try{PL.mode=localStorage.getItem('setwerk.playMode')||'full'}catch(_){}

/* ---------- Player-Leiste ---------- */
(function buildBar(){
  const st=document.createElement('style');st.textContent=`
  #player.pl{left:50%;right:auto;width:min(980px,calc(100% - 24px));padding:10px 14px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.6fr) auto;gap:16px;align-items:center;border-radius:16px;background:#151922f5;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
  .pl-info{display:flex;gap:10px;align-items:center;min-width:0}.pl-art{width:42px;height:42px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;font-size:20px;background:linear-gradient(135deg,#ff5c39,#ffb238)}
  #pTitle{font-weight:800;font-size:14px;max-width:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pl-s{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pl-mid{display:grid;gap:4px;min-width:0}.pl-ctrl{display:flex;gap:10px;justify-content:center;align-items:center}
  .pl-ctrl button,.pl-right button{background:none;border:0;color:var(--text);cursor:pointer;font-size:16px;padding:4px 6px;border-radius:8px}.pl-ctrl button:hover,.pl-right button:hover{background:var(--panel2)}
  .pl-ctrl .pl-play{width:40px;height:40px;border-radius:50%;background:var(--text);color:#0d0f14;font-size:15px}.pl-ctrl .pl-play:hover{background:#fff}
  .pl-seek{display:flex;gap:8px;align-items:center;font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums}.pl-seek input{flex:1}
  .pl-right{display:flex;gap:6px;align-items:center}.pl-right #pMode{font-size:12px;font-weight:700;border:1px solid var(--line)}.pl-right input{width:80px}
  #player.pl input[type=range]{accent-color:var(--accent);height:4px}
  body:has(#player:not([hidden])) main{padding-bottom:120px}
  tr.playing td,.tr.playing{box-shadow:inset 3px 0 0 var(--accent)}
  @media(max-width:760px){#player.pl{grid-template-columns:1fr auto;gap:8px 12px}.pl-mid{grid-column:1/-1;grid-row:2}.pl-right input{display:none}}`;
  document.head.appendChild(st);
  const bar=$('#player'),audio=$('#pAudio');audio.removeAttribute('controls');
  bar.className='pl';
  bar.innerHTML=`<div class="pl-info"><div class="pl-art">🎵</div><div style="min-width:0"><div id="pTitle">–</div><div id="pSub" class="pl-s"></div></div></div>
    <div class="pl-mid"><div class="pl-ctrl"><button id="pPrev" title="Zurück">⏮</button><button id="pPlay" class="pl-play" title="Play/Pause (Leertaste)">▶</button><button id="pNext" title="Weiter">⏭</button></div>
      <div class="pl-seek"><span id="pCur">0:00</span><input type="range" id="pSeek" min="0" max="1000" value="0"><span id="pDur">0:00</span></div></div>
    <div class="pl-right"><button id="pMode" title="Ganzer Song oder 40-Sekunden-Vorschau"></button><span title="Lautstärke">🔊</span><input type="range" id="pVol" min="0" max="1" step="0.01" value="1"><button id="pClose" title="Schließen">✕</button></div>`;
  bar.appendChild(audio);
})();
const plA=$('#pAudio');
const tById=id=>state.tracks.find(t=>t.id===id);
const fmtS=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function plModeLabel(){$('#pMode').textContent=PL.mode==='full'?'Ganzer Song':'Vorschau 40 s'}
plModeLabel();

/* ---------- Abspielen ---------- */
function plLoad(i,autoplay=true){
  if(i<0||i>=PL.queue.length)return;
  let t=tById(PL.queue[i]);
  if(!fileFor(t)){ // nicht verbundene Titel in der Warteschlange überspringen
    for(let j=i+1;j<PL.queue.length;j++){if(fileFor(tById(PL.queue[j])))return plLoad(j,autoplay)}
    return notConnected(t);
  }
  PL.pos=i;stopBlend();
  if(plA._url)URL.revokeObjectURL(plA._url);
  plA._url=URL.createObjectURL(fileFor(t));plA.src=plA._url;
  plA.onloadedmetadata=()=>{if(PL.mode==='preview'&&plA.duration>90)plA.currentTime=Math.min(plA.duration*.3,75);PL.until=PL.mode==='preview'?plA.currentTime+40:null;plUI()};
  $('#pTitle').textContent=t.title;
  $('#pSub').textContent=[t.artist,t.bpm?Math.round(t.bpm)+' BPM':'',t.key||'',PL.queue.length>1?`${PL.ctx} ${i+1}/${PL.queue.length}`:''].filter(Boolean).join(' · ');
  $('#player').hidden=false;
  if(autoplay)plA.play().catch(()=>{});
  if('mediaSession' in navigator){try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist,album:'Setwerk'})}catch(_){}}
  markPlaying(t.id);
}
function markPlaying(id){$$('.playing').forEach(e=>e.classList.remove('playing'));if(!id)return;$$(`[data-play="${id}"],[data-lplay="${id}"]`).forEach(b=>{const r=b.closest('tr,.tr');if(r)r.classList.add('playing')})}
function plNext(){if(PL.pos+1<PL.queue.length)plLoad(PL.pos+1);else{plA.pause();plUI()}}
function plPrev(){if(plA.currentTime>3||PL.pos<=0){plA.currentTime=0;return}plLoad(PL.pos-1)}
function plUI(){
  $('#pPlay').textContent=plA.paused?'▶':'⏸';
  const d=plA.duration||0;$('#pDur').textContent=fmtS(d);$('#pCur').textContent=fmtS(plA.currentTime);
  if(!PL.seeking)$('#pSeek').value=d?Math.round(plA.currentTime/d*1000):0;
  $('#pPrev').disabled=PL.queue.length<1;$('#pNext').disabled=PL.pos>=PL.queue.length-1;
}
plA.addEventListener('timeupdate',()=>{plUI();if(PL.until!=null&&plA.currentTime>=PL.until)plNext()});
plA.addEventListener('play',plUI);plA.addEventListener('pause',plUI);
plA.addEventListener('ended',()=>{if(PL.queue.length)plNext()});
$('#pPlay').onclick=()=>{if(!plA.src)return;plA.paused?plA.play():plA.pause()};
$('#pNext').onclick=plNext;$('#pPrev').onclick=plPrev;
$('#pSeek').addEventListener('input',()=>{PL.seeking=true});
$('#pSeek').addEventListener('change',e=>{if(plA.duration)plA.currentTime=e.target.value/1000*plA.duration;PL.seeking=false;if(PL.mode==='preview')PL.until=plA.currentTime+40});
$('#pVol').addEventListener('input',e=>{plA.volume=+e.target.value});
$('#pMode').onclick=()=>{PL.mode=PL.mode==='full'?'preview':'full';try{localStorage.setItem('setwerk.playMode',PL.mode)}catch(_){};plModeLabel();PL.until=PL.mode==='preview'?plA.currentTime+40:null;toast(PL.mode==='full'?'Ganze Songs':'Vorschau: 40 Sekunden pro Song')};
$('#pClose').onclick=()=>{plA.pause();stopBlend();PL.queue=[];PL.pos=-1;$('#player').hidden=true;markPlaying(null)};
if('mediaSession' in navigator){try{navigator.mediaSession.setActionHandler('play',()=>plA.play());navigator.mediaSession.setActionHandler('pause',()=>plA.pause());navigator.mediaSession.setActionHandler('nexttrack',plNext);navigator.mediaSession.setActionHandler('previoustrack',plPrev)}catch(_){}}
addEventListener('keydown',e=>{
  if(e.code!=='Space'||$('#player').hidden||/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName))return;
  if($('#tab-school')&&$('#tab-school').classList.contains('on'))return; // dort ist die Leertaste das Tap-Tempo
  e.preventDefault();plA.paused?plA.play():plA.pause();
});

/* ---------- Bestehende Aufrufe übernehmen ---------- */
// ▶ in Bibliothek / Set / Live: Warteschlange = die gerade sichtbare Liste
playTrack=function(id){
  const on=$('nav button.on')?.dataset.tab;let q=[id],ctx='';
  if(on==='lib'){q=typeof window.libListIds==='function'?window.libListIds():$$('#libTbl [data-lplay]').map(b=>b.dataset.lplay);ctx='Bibliothek'}
  else if(on==='build'&&state.set&&state.set.ids.includes(id)){q=state.set.ids.slice();ctx='Set'}
  PL.queue=q;PL.ctx=ctx;plLoad(Math.max(0,q.indexOf(id)));
};
playSetFrom=function(i){
  if(!state.set)return;const ids=state.set.ids;
  if(!ids.some(id=>fileFor(tById(id))))return notConnected(null,true);
  PL.queue=ids.slice();PL.ctx='Set';plLoad(i||0);
};

/* ---------- Hilfe, wenn ein Song nicht verbunden ist ---------- */
function notConnected(t,wholeSet){
  const any=audioFiles.size>0;
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="card" style="max-width:480px"><h2>🎵 ${wholeSet?'Keine Songs aus dem Set verbunden':'Song nicht verbunden'}</h2>
    <p class="sub">${t?`„${esc(t.title)}“ – `:''}Setwerk spielt <b>deine eigenen Musikdateien</b> ab. ${any?'Diese Datei wurde in deinem Musikordner nicht gefunden.':'Verbinde dafür einmal deinen Musikordner – deine Musik bleibt dabei auf deinem Gerät.'}</p>
    <div style="display:grid;gap:8px;margin-top:6px">
      <button class="btn pri" id="ncDir">📁 Musikordner verbinden</button>
      <button class="btn" id="ncFiles">📂 Dateien in „Meine Dateien“ ablegen</button>
      <button class="btn" id="ncCancel">Abbrechen</button></div>
    <p class="small muted" style="margin:12px 0 0">Tipp: Wähle den Ordner, in dem deine Tracks liegen (z. B. deinen Serato-Musikordner). Setwerk ordnet die Dateien automatisch über den Dateinamen zu.</p></div>`;
  document.body.appendChild(m);const close=()=>m.remove();m.onclick=e=>{if(e.target===m)close()};
  m.querySelector('#ncCancel').onclick=close;
  m.querySelector('#ncFiles').onclick=()=>{close();$('nav button[data-tab="files"]')?.click()};
  m.querySelector('#ncDir').onclick=()=>{close();goTab('lib');const i=$('#musicDir');if(i)i.click();else toast('Unter „Bibliothek“ → „Musikordner verbinden“')};
}
