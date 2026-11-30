/* Setwerk – Gespielt-Verlauf
   Liest den Verlauf aus Serato DJ Pro (_Serato_/History/Sessions/*.session) und Traktor (History/history_*.nml):
   was wann gespielt wurde, Statistiken, vergessene Favoriten und „zuletzt Gespieltes meiden“ im Set-Builder.
   Der Verlauf bleibt nur auf diesem Gerät (localStorage), er wird nicht synchronisiert. */

const HKEY='setwerk.history';
const HIST={sessions:[],avoid:'off',avoidNow:false};
try{const d=JSON.parse(localStorage.getItem(HKEY)||'null');if(d){HIST.sessions=d.sessions||[];HIST.avoid=d.avoid||'off'}}catch(_){}
function histSave(){try{localStorage.setItem(HKEY,JSON.stringify({sessions:HIST.sessions,avoid:HIST.avoid}))}catch(_){toast('Verlauf zu groß für den Speicher – ältere Sessions löschen')}histVer++}
let histVer=0;

/* ---------- Serato .session (Binärformat: Tag + Länge + Daten, Text UTF-16BE) ---------- */
// Feldnummern im adat-Block (aus öffentlichen Parsern; mehrere Fallbacks, weil sie nicht offiziell dokumentiert sind)
const SF={path:2,title:6,artist:7,album:8,genre:9,start:[28,43,53],end:[29,44],played:50,date:41,software:57};
const STR_IDS=new Set([2,3,6,7,8,9,17,41,57,63]);
function parseSeratoSession(buf,name){
  const dv=new DataView(buf),u8=new Uint8Array(buf);
  const tag=o=>String.fromCharCode(u8[o],u8[o+1],u8[o+2],u8[o+3]);
  const utf16=(o,l)=>{let s='';for(let i=o;i+1<o+l;i+=2)s+=String.fromCharCode(dv.getUint16(i));return s.replace(/\0+$/,'')};
  const uint=(o,l)=>l===1?u8[o]:l===2?dv.getUint16(o):l>=4?dv.getUint32(o+l-4):0;
  // adat: Felder mit 4-Byte-Nummer statt Text-Tag
  const adat=(o,end)=>{const f={};while(o+8<=end){const id=dv.getUint32(o),l=dv.getUint32(o+4),d=o+8;if(d+l>end)break;f[id]=STR_IDS.has(id)?utf16(d,l):uint(d,l);o=d+l}return f};
  const inner=(o,end,want)=>{while(o+8<=end){const t=tag(o),l=dv.getUint32(o+4);if(o+8+l>end)break;if(t===want)return adat(o+8,o+8+l);o+=8+l}return null};
  const pick=(f,ids)=>{for(const id of ids){const v=f[id];if(typeof v==='number'&&v>946684800&&v<4102444800)return v}return 0}; // nur plausible Unix-Zeiten (2000–2100)
  const out=[];let head=null,o=0;
  while(o+8<=u8.length){const t=tag(o),l=dv.getUint32(o+4);if(o+8+l>u8.length)break;
    if(t==='oses')head=inner(o+8,o+8+l,'adat');
    if(t==='oent'){const f=inner(o+8,o+8+l,'adat');
      if(f&&(f[SF.path]||f[SF.title])&&f[SF.played]!==0)out.push({p:f[SF.path]||'',t:f[SF.title]||'',a:f[SF.artist]||'',s:pick(f,SF.start)});}
    o+=8+l}
  if(!out.length)throw new Error(`${name}: keine gespielten Tracks gefunden`);
  const times=out.map(e=>e.s).filter(Boolean),first=times.length?Math.min(...times):0;
  let date=first*1000;
  if(!date&&head&&typeof head[SF.date]==='string'){const d=Date.parse(head[SF.date]);if(!isNaN(d))date=d}
  return{id:'serato:'+name.replace(/^.*[\\/]/,''),from:'Serato',date:date||null,name:head&&typeof head[SF.date]==='string'?head[SF.date]:'',entries:out};
}

/* ---------- Traktor history_YYYY_MM_DD_hhhmmmss.nml ---------- */
function parseTraktorHistory(text,name){
  const doc=new DOMParser().parseFromString(text,'application/xml');
  const byKey=new Map();
  for(const e of doc.querySelectorAll('COLLECTION > ENTRY')){const l=e.querySelector('LOCATION');if(!l)continue;
    const p=nmlKeyToPath((l.getAttribute('VOLUME')||'')+(l.getAttribute('DIR')||'')+(l.getAttribute('FILE')||''));byKey.set(p,{t:e.getAttribute('TITLE')||'',a:e.getAttribute('ARTIST')||''})}
  const out=[];
  for(const k of doc.querySelectorAll('PLAYLIST ENTRY PRIMARYKEY')){const p=nmlKeyToPath(k.getAttribute('KEY'));const m=byKey.get(p)||{t:'',a:''};
    const x=k.closest('ENTRY').querySelector('EXTENDEDDATA');const s=x&&+x.getAttribute('STARTTIME')||0;
    out.push({p,t:m.t||p.split('/').pop(),a:m.a,s:0,ts:s})}
  if(!out.length)throw new Error(`${name}: keine Einträge im Traktor-Verlauf`);
  const m=name.match(/(\d{4})_(\d{1,2})_(\d{1,2})(?:_(\d{1,2})h(\d{1,2})m)?/);
  const date=m?new Date(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)).getTime():null;
  return{id:'traktor:'+name.replace(/^.*[\\/]/,''),from:'Traktor',date,name:'',entries:out.map(({p,t,a})=>({p,t,a,s:0}))};
}
function addSession(s){
  const i=HIST.sessions.findIndex(x=>x.id===s.id);if(i>=0)HIST.sessions[i]=s;else HIST.sessions.push(s);
  HIST.sessions.sort((a,b)=>(b.date||0)-(a.date||0));histSave();
  if(typeof bulk!=='undefined'&&bulk){bulk.hist=(bulk.hist||0)+1}else{toast(`🕘 Verlauf importiert: ${s.entries.length} gespielte Tracks`);renderHistory()}
}

// Import einklinken: .session-Dateien und Traktor-History vor dem normalen Import abfangen
{const _ib=importBuffer;importBuffer=function(buf,name){
  if(/\.session$/i.test(name)){const h=String.fromCharCode(...new Uint8Array(buf.slice(0,4)));if(h==='vrsn')return addSession(parseSeratoSession(buf,name))}
  if(/history_.*\.nml$/i.test(name.replace(/^.*[\\/]/,'')))return addSession(parseTraktorHistory(new TextDecoder('utf-8').decode(buf),name));
  return _ib(buf,name)}}
{const _im=importMany;importMany=async function(files){await _im(files);if(HIST.sessions.length)renderHistory()}}

/* ---------- Zuordnung zur Bibliothek ---------- */
let playIdx=null,playIdxKey='';
function plays(){ // trackId → {n, last, sessions:Set}
  const key=libVer+'|'+histVer;if(playIdx&&playIdxKey===key)return playIdx;
  const bySong=new Map(state.tracks.map(t=>[songKey(t),t]));
  playIdx=new Map();
  HIST.sessions.forEach((s,si)=>{const seen=new Set();for(const e of s.entries){
    const t=(e.p&&resolvePath(e.p))||((e.t||e.a)&&bySong.get(songKey({title:e.t,artist:e.a})));if(!t||seen.has(t.id))continue;seen.add(t.id);
    const r=playIdx.get(t.id)||{n:0,last:0,si:[]};r.n++;r.last=Math.max(r.last,s.date||0);r.si.push(si);playIdx.set(t.id,r)}});
  playIdxKey=key;return playIdx;
}
// IDs, die beim Set-Bauen gemieden werden
function avoidIds(){
  const a=HIST.avoid;if(a==='off'||!HIST.sessions.length)return new Set();
  const P=plays(),out=new Set(),now=Date.now();
  const n=a==='last1'?1:a==='last3'?3:0,days=a==='d30'?30:a==='d90'?90:0;
  for(const[id,r]of P){if(n&&r.si.some(i=>i<n))out.add(id);else if(days&&r.last&&now-r.last<days*864e5)out.add(id)}
  return out;
}
{const _src=sourceTracks;sourceTracks=function(){const ts=_src();if(!HIST.avoidNow)return ts;const av=avoidIds();if(!av.size)return ts;const f=ts.filter(t=>!av.has(t.id));return f.length>=8?f:ts}}
{const _gen=generate;generate=function(...a){HIST.avoidNow=true;try{return _gen.apply(this,a)}finally{HIST.avoidNow=false}}}

/* ---------- Option im Set-Builder ---------- */
(function(){
  const sec=$('#lenSec');if(!sec)return;
  const d=document.createElement('div');d.className='row small muted';d.id='avoidRow';d.style.marginTop='8px';
  d.innerHTML=`🕘 Zuletzt Gespieltes meiden <select id="avoid"><option value="off">Aus</option><option value="last1">letzte Session</option><option value="last3">letzte 3 Sessions</option><option value="d30">letzte 30 Tage</option><option value="d90">letzte 90 Tage</option></select>`;
  sec.appendChild(d);const s=$('#avoid');s.value=HIST.avoid;
  s.onchange=()=>{HIST.avoid=s.value;histSave();const n=avoidIds().size;toast(HIST.sessions.length?(HIST.avoid==='off'?'Verlauf wird beim Bauen nicht berücksichtigt':`${n} zuletzt gespielte Tracks werden gemieden`):'Importiere zuerst deinen Serato- oder Traktor-Verlauf (Bibliothek)')};
})();

/* ---------- Ansicht unter „Sets“ ---------- */
const fmtDay=ms=>ms?new Date(ms).toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'}):'Datum unbekannt';
function renderHistory(){
  let box=$('#histBox');
  if(!box){const tab=$('#tab-sets');if(!tab)return;box=document.createElement('div');box.className='card';box.id='histBox';box.style.marginTop='16px';tab.appendChild(box)}
  const S=HIST.sessions;
  if(!S.length){box.innerHTML=`<h2>🕘 Gespielt</h2><p class="sub">Importiere deinen Verlauf und sieh, was du wann gespielt hast. Setwerk kann dann beim Set-Bauen zuletzt gespielte Tracks meiden.</p>
    <div class="small muted" style="line-height:1.7"><b>Serato DJ Pro:</b> den Ordner <code>Musik/_Serato_/History/Sessions</code> (oder den ganzen <code>_Serato_</code>-Ordner) unter „Bibliothek“ importieren.<br><b>Traktor:</b> die Dateien <code>history_….nml</code> aus <code>Native Instruments/Traktor …/History</code> importieren.<br>Der Verlauf bleibt nur auf diesem Gerät.</div>`;return}
  const P=plays(),byId=new Map(state.tracks.map(t=>[t.id,t]));
  const total=S.reduce((a,s)=>a+s.entries.length,0),matched=[...P.values()].reduce((a,r)=>a+r.n,0);
  const top=[...P].sort((a,b)=>b[1].n-a[1].n||b[1].last-a[1].last).slice(0,10);
  const now=Date.now(),forgotten=[...P].filter(([,r])=>r.n>=2&&r.last&&now-r.last>120*864e5).sort((a,b)=>b[1].n-a[1].n).slice(0,10);
  const never=state.tracks.filter(t=>!P.has(t.id)).length;
  const row=([id,r])=>{const t=byId.get(id);if(!t)return'';return`<div class="row" style="gap:8px;padding:5px 0;border-bottom:1px solid var(--line)"><button class="btn sm" data-play="${t.id}" title="Abspielen">▶</button><div style="flex:1;min-width:0"><b>${esc(t.title)}</b> <span class="muted small">${esc(t.artist||'')}</span></div>${keyHtml(t.key)}<span class="small muted" style="width:92px;text-align:right">${r.n}× · ${r.last?new Date(r.last).toLocaleDateString('de-DE',{month:'short',year:'2-digit'}):'–'}</span></div>`};
  box.innerHTML=`<div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2>🕘 Gespielt</h2><p class="sub">Aus deinem ${[...new Set(S.map(s=>s.from))].join(' & ')}-Verlauf · nur auf diesem Gerät gespeichert.</p></div><button class="btn sm" id="histClr">Verlauf löschen</button></div>
    <div class="grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:6px 0 16px">
      ${[[S.length,'Sessions'],[total,'gespielte Tracks'],[P.size,'verschiedene Songs'],[never,'nie gespielt']].map(([v,l])=>`<div style="background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:10px 12px"><b style="font-size:26px">${v}</b><div class="small muted">${l}</div></div>`).join('')}</div>
    ${matched<total?`<p class="small muted">${total-matched} gespielte Tracks sind nicht in deiner Setwerk-Bibliothek und fließen nicht in die Statistik ein.</p>`:''}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px">
      <div><h3>🔥 Meistgespielt</h3>${top.map(row).join('')||'<p class="small muted">–</p>'}</div>
      <div><h3>💎 Vergessene Favoriten</h3><p class="small muted" style="margin-top:-4px">Mindestens 2× gespielt, aber seit über 4 Monaten nicht mehr.</p>${forgotten.map(row).join('')||'<p class="small muted">Keine – du spielst deine Favoriten regelmäßig.</p>'}</div>
    </div>
    <h3 style="margin-top:20px">Sessions</h3>
    ${S.slice(0,40).map((s,i)=>`<details style="border-bottom:1px solid var(--line);padding:6px 0"><summary style="cursor:pointer"><b>${fmtDay(s.date)}</b> <span class="small muted">· ${s.entries.length} Tracks · ${s.from}${s.name&&!/^\d/.test(s.name)?' · '+esc(s.name):''}</span></summary>
      <ol class="small" style="margin:8px 0 4px;padding-left:22px;line-height:1.7">${s.entries.map(e=>`<li>${esc(e.t||e.p.split('/').pop())}${e.a?` <span class="muted">– ${esc(e.a)}</span>`:''}</li>`).join('')}</ol>
      <div class="row" style="gap:6px"><button class="btn sm" data-hcrate="${i}">Als Crate speichern</button><button class="btn sm" data-hdel="${i}">Entfernen</button></div></details>`).join('')}
    ${S.length>40?`<p class="small muted">… und ${S.length-40} ältere Sessions.</p>`:''}`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#histBox button');if(!b)return;const d=b.dataset;
  if(d.play)return playTrack(d.play);
  if(b.id==='histClr')return armed(b,()=>{HIST.sessions=[];histSave();renderHistory();toast('Verlauf gelöscht')},'Wirklich löschen?');
  if(d.hdel){HIST.sessions.splice(+d.hdel,1);histSave();renderHistory();return}
  if(d.hcrate){const s=HIST.sessions[+d.hcrate];state.crates.push({id:uid(),kind:'list',from:s.from,name:'Gespielt '+fmtDay(s.date),paths:s.entries.map(e=>e.p).filter(Boolean)});save();renderAll();toast('Crate angelegt – zu finden unter „Crates“')}
});
{const _rs=renderSets;renderSets=function(){_rs();renderHistory()}}
renderHistory();
