/* Setwerk – Track bearbeiten + Tap-Tempo
   ✏️ in der Bibliothek öffnet einen Editor für BPM, Tonart und Genre.
   🥁 Tap-Tempo: im Takt tippen (Knopf, Leertaste oder T) → BPM. ½ / ×2 korrigiert Half-/Double-Time.
   Tracks ohne BPM fehlen sonst in jedem Set – hier lassen sie sich schnell nachtragen.
   Manuelle Werte überstehen einen neuen Import (t.man, siehe mergeTracks). Alles lokal. */
(()=>{
const L=s=>window.tr?window.tr(s):s;
const KEYS=[...Array.from({length:12},(_,i)=>(i+1)+'A'),...Array.from({length:12},(_,i)=>(i+1)+'B')];
document.head.insertAdjacentHTML('beforeend',`<style>
.ted .card{max-width:520px;width:100%;max-height:calc(100vh - 32px);overflow:auto}
.ted h2{margin:0 0 2px;font-size:20px;overflow-wrap:anywhere}
.ted .fl{display:grid;grid-template-columns:90px 1fr;gap:10px;align-items:center;margin:12px 0}
.ted .fl>label{font-weight:700;font-size:14px}
.ted .bpmrow{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.ted .bpmrow input{width:110px}
.tapbtn{width:100%;padding:18px 10px;border-radius:14px;border:2px dashed var(--line);background:var(--panel2);color:var(--text);font-weight:800;font-size:17px;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.tapbtn.hit{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,var(--panel2))}
.tapbtn b{display:block;font-size:34px;letter-spacing:-.02em;margin-top:2px}
.tkeys{display:grid;grid-template-columns:repeat(12,1fr);gap:3px}
.tkeys button{padding:6px 0;border-radius:7px;border:1px solid var(--line);background:var(--panel2);color:var(--text);font-weight:800;font-size:12px;cursor:pointer}
.tkeys button.on{color:#10131a;border-color:transparent}
@media (max-width:560px){.tkeys{grid-template-columns:repeat(6,1fr)}.ted .fl{grid-template-columns:1fr;gap:4px}}
</style>`);

let M=null; // offener Editor
function visibleIds(){return typeof window.libListIds==='function'?window.libListIds():[...new Set([...document.querySelectorAll('#libTbl [data-ledit]')].map(b=>b.dataset.ledit))]}
function open(id){
  const t=state.tracks.find(x=>x.id===id);if(!t)return;close();
  const m=document.createElement('div');m.className='modal ted';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','tedT');
  M={el:m,id,taps:[],key:t.key||''};
  const ids=visibleIds(),more=ids.indexOf(id)>=0&&ids.indexOf(id)<ids.length-1;
  m.innerHTML=`<div class="card">
    <div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px"><div style="min-width:0"><h2 id="tedT">✏️ ${esc(t.title||'')}</h2><div class="small muted">${esc(t.artist||'')}</div></div>
      <button class="btn sm" data-tx="1" aria-label="${L('Schließen')}">✕</button></div>
    ${!(t.bpm>0)?`<div class="hintbox" style="margin-top:10px">${L('⚠️ Ohne BPM kommt dieser Track in kein Set. Trag das Tempo ein oder tippe es mit.')}</div>`:''}
    <div class="fl"><label for="tedBpm">BPM</label><div class="bpmrow"><input type="number" id="tedBpm" min="40" max="250" step="0.1" value="${t.bpm>0?t.bpm.toFixed(1):''}" placeholder="${L('z. B. 124')}">
      <button class="btn sm" data-half="1" title="${L('Halbes Tempo (z. B. 160 → 80)')}">½</button><button class="btn sm" data-dbl="1" title="${L('Doppeltes Tempo (z. B. 80 → 160)')}">×2</button>
      ${typeof fileFor==='function'&&fileFor(t)?`<button class="btn sm" data-tplay="1">▶ ${L('Anhören')}</button>`:''}</div></div>
    <button class="tapbtn" id="tedTap" type="button" aria-describedby="tedTapH">🥁 ${L('Im Takt tippen')}<b id="tedTapV">–</b><span class="small muted" id="tedTapN">${L('Leertaste oder T geht auch')}</span></button>
    <div class="small muted" id="tedTapH" style="margin-top:4px">${L('Mindestens 4 Schläge – nach 2 Sekunden Pause beginnt die Messung neu.')}</div>
    <div class="fl"><label for="tedKey">${L('Tonart')}</label><input type="text" id="tedKey" value="${esc(t.key||'')}" placeholder="8A, Am, F#m …" autocomplete="off"></div>
    <div class="tkeys" id="tedKeys" role="group" aria-label="${L('Tonart wählen (Camelot)')}">${KEYS.map(k=>`<button type="button" data-tk="${k}">${k}</button>`).join('')}</div>
    <div class="fl"><label for="tedGenre">Genre</label><input type="text" id="tedGenre" value="${esc(t.genre||'')}" list="tedGenres" autocomplete="off"></div>
    <datalist id="tedGenres">${[...new Set(state.tracks.map(x=>x.genre).filter(Boolean))].sort().slice(0,300).map(g=>`<option value="${esc(g)}">`).join('')}</datalist>
    <div class="row" style="justify-content:flex-end;gap:6px;margin-top:14px"><button class="btn" data-tx="1">${L('Abbrechen')}</button>${more?`<button class="btn" data-tsave="next">${L('Speichern & nächster')}</button>`:''}<button class="btn pri" data-tsave="1">💾 ${L('Speichern')}</button></div></div>`;
  document.body.appendChild(m);paintKeys();
  (t.bpm>0?m.querySelector('#tedTap'):m.querySelector('#tedBpm')).focus();
}
function close(){if(!M)return;M.el.remove();M=null}
function paintKeys(){if(!M)return;const k=parseKey(M.el.querySelector('#tedKey').value)||'';M.key=k;
  M.el.querySelectorAll('[data-tk]').forEach(b=>{const on=b.dataset.tk===k;b.classList.toggle('on',on);b.style.background=on?keyColor(k):'';b.setAttribute('aria-pressed',on)})}
function tap(){
  if(!M)return;const now=performance.now(),T=M.taps;if(T.length&&now-T[T.length-1]>2000)T.length=0;
  T.push(now);if(T.length>16)T.shift();
  const b=M.el.querySelector('#tedTap');b.classList.add('hit');setTimeout(()=>b&&b.classList.remove('hit'),90);
  const n=T.length;M.el.querySelector('#tedTapN').textContent=n<4?L('Weiter tippen …')+` (${n}/4)`:`${n} ${L('Schläge')} · ${L('wird übernommen')}`;
  if(n<4){M.el.querySelector('#tedTapV').textContent='–';return}
  const bpm=Math.round(60000/((T[n-1]-T[0])/(n-1))*10)/10;
  M.el.querySelector('#tedTapV').textContent=bpm.toFixed(1);
  if(bpm>=40&&bpm<=250)M.el.querySelector('#tedBpm').value=bpm.toFixed(1);
}
function saveIt(next){
  const t=state.tracks.find(x=>x.id===M.id);if(!t)return close();
  const ids0=visibleIds(),i0=ids0.indexOf(M.id),nid=next&&i0>=0?ids0[i0+1]||null:null; // vor dem Neuzeichnen merken – im Filter „Unvollständig“ fällt der Track danach raus
  const v=parseFloat(String(M.el.querySelector('#tedBpm').value).replace(',','.')),kRaw=M.el.querySelector('#tedKey').value.trim(),g=M.el.querySelector('#tedGenre').value.trim();
  if(String(M.el.querySelector('#tedBpm').value).trim()&&!(v>=40&&v<=250)){toast(L('BPM bitte zwischen 40 und 250'));return M.el.querySelector('#tedBpm').focus()}
  const k=kRaw?parseKey(kRaw):'';if(kRaw&&!k){toast(L('Tonart nicht erkannt – z. B. 8A, Am oder F#m'));return M.el.querySelector('#tedKey').focus()}
  const man=t.man={...(t.man||{})};let ch=0;
  const nb=v>0?Math.round(v*10)/10:0;if(nb!==(t.bpm||0)){t.bpm=nb;man.bpm=1;ch++}
  if((k||'')!==(t.key||'')){t.key=k||'';t.keyRaw=k||'';man.key=1;ch++}
  if(g!==(t.genre||'')){t.genre=g;man.genre=1;ch++}
  if(ch){prep(t);if(t.eSrc==='est'&&t.bpm>0)t.energy=estimateEnergy(t.bpm,t.genre);save();renderAll();if(state.set)renderSet()}
  close();toast(ch?`✏️ ${L('Gespeichert')}: ${t.title}`:L('Keine Änderungen'));
  if(nid&&state.tracks.some(x=>x.id===nid))open(nid);
}
document.addEventListener('click',e=>{
  const ed=e.target.closest('[data-ledit]');if(ed){open(ed.dataset.ledit);return}
  if(!M||!M.el.contains(e.target)&&e.target!==M.el)return;
  if(e.target===M.el||e.target.closest('[data-tx]'))return close();
  const b=e.target.closest('button');if(!b)return;
  const inp=M.el.querySelector('#tedBpm'),cur=parseFloat(inp.value);
  if(b.id==='tedTap')return; // läuft über pointerdown (schneller, auch auf dem Handy)
  if(b.dataset.half&&cur>0)inp.value=(cur/2).toFixed(1);
  else if(b.dataset.dbl&&cur>0)inp.value=(cur*2).toFixed(1);
  else if(b.dataset.tk){M.el.querySelector('#tedKey').value=b.dataset.tk;paintKeys()}
  else if(b.dataset.tplay){const t=state.tracks.find(x=>x.id===M.id);if(t)playTrack(t.id)}
  else if(b.dataset.tsave)saveIt(b.dataset.tsave==='next');
});
document.addEventListener('pointerdown',e=>{if(M&&e.target.closest('#tedTap')){e.preventDefault();tap()}});
document.addEventListener('input',e=>{if(M&&e.target.id==='tedKey')paintKeys()});
document.addEventListener('keydown',e=>{
  if(!M)return;const tag=(e.target.tagName||'').toLowerCase(),typing=tag==='input'||tag==='textarea';
  if(e.key==='Escape'){e.preventDefault();return close()}
  if(e.key==='Enter'&&typing){e.preventDefault();return saveIt(false)}
  if(!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key===' '||e.key==='t'||e.key==='T')){e.preventDefault();if(!e.repeat)tap()}
  if(e.key==='Enter'&&e.target.id==='tedTap')e.preventDefault();
},true);
window.SetwerkTrackEdit={open,close,tap};
})();
