/* Setwerk – Tastatur fürs Auflegen
   • Such-Listen (Live-Assistent, Übergangs-Check): ↑/↓ wählt, Enter übernimmt, Esc leert.
   • Live-Assistent: 1–9 übernimmt Vorschlag Nr. 1–9, ⌫ nimmt den letzten Track zurück, / springt in die Suche.
   Nur aktiv, wenn der Live-Tab offen ist, kein Eingabefeld/Dialog den Fokus hat und keine Modifier-Taste gedrückt ist. */
(function(){
const ITEM='[data-lset],[data-mca],[data-mcb]';
const ddFor=inp=>{const w=inp.parentElement;return w&&w.querySelector('.dd')};
const items=dd=>dd?[...dd.querySelectorAll(ITEM)]:[];

// Such-Listen: Pfeiltasten (Capture-Phase → läuft vor den Enter-Handlern der Karten)
document.addEventListener('keydown',e=>{
  const inp=e.target;if(!inp||inp.tagName!=='INPUT'||!/^(liveQ|mcQa|mcQb)$/.test(inp.id))return;
  const list=items(ddFor(inp));
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    if(!list.length)return;e.preventDefault();
    let i=list.findIndex(x=>x.getAttribute('aria-selected')==='true');
    i=i<0?(e.key==='ArrowDown'?0:list.length-1):(i+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;
    list.forEach((x,k)=>{x.setAttribute('aria-selected',String(k===i));if(!x.id)x.id='ddo'+k+inp.id});
    inp.setAttribute('aria-activedescendant',list[i].id);list[i].scrollIntoView({block:'nearest'});
  }else if(e.key==='Enter'){
    const sel=list.find(x=>x.getAttribute('aria-selected')==='true')||(inp.id==='liveQ'?list[0]:null); // Übergangs-Check nimmt ohne Auswahl schon selbst den ersten Treffer
    if(sel){e.preventDefault();e.stopImmediatePropagation();sel.click()}
  }else if(e.key==='Escape'&&inp.value){
    e.preventDefault();e.stopImmediatePropagation();inp.value='';inp.dispatchEvent(new Event('input',{bubbles:true}));
  }
},true);

// Live-Assistent: Zifferntasten & Co.
const typing=el=>el&&(/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)||el.isContentEditable);
const blocked=()=>document.querySelector('.booth')||[...document.querySelectorAll('.modal')].some(m=>!m.hidden&&getComputedStyle(m).display!=='none');
addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||typing(document.activeElement))return;
  const tab=document.getElementById('tab-live');if(!tab||!tab.classList.contains('on')||blocked())return;
  if(/^[1-9]$/.test(e.key)){
    const b=tab.querySelectorAll('#live .sugg [data-lset]')[+e.key-1];if(!b)return;
    e.preventDefault();const t=state.tracks.find(x=>x.id===b.dataset.lset);b.click();
    if(t)toast(`▶ ${e.key}: „${t.title}“ läuft jetzt`);
  }else if(e.key==='Backspace'){
    const u=document.getElementById('lUndo');if(u){e.preventDefault();u.click()}
  }else if(e.key==='/'){
    const q=document.getElementById('liveQ');if(q){e.preventDefault();q.focus();q.select()}
  }
});
})();
