/* Setwerk – Übergangs-Check
   Zwei beliebige Tracks aus der Bibliothek prüfen: Passt B nach A?
   Bewertung (gleiche Formel wie im Set-Builder), Mix-Coach, Hörprobe und – bei schwierigen
   Übergängen – Brücken-Tracks, die zwischen A und B vermitteln. Läuft komplett lokal. */
(()=>{
const MC={a:null,b:null,qa:'',qb:''};
// Verlauf der letzten Checks (nur auf diesem Gerät, eigener Schlüssel – gehört nicht zur Bibliothek)
const HK='setwerk.mcHist';
let hist=[];try{hist=JSON.parse(localStorage.getItem(HK)||'[]').filter(h=>h&&h.a&&h.b)}catch(_){}
function remember(a,b,s){hist=[{a:a.id,b:b.id,s},...hist.filter(h=>!(h.a===a.id&&h.b===b.id))].slice(0,8);try{localStorage.setItem(HK,JSON.stringify(hist))}catch(_){}}
// Wo stehen A und B direkt hintereinander im aktuellen Set? (-1 = nicht)
function setPos(a,b){const ids=state.set&&state.set.ids;if(!ids)return-1;for(let i=1;i<ids.length;i++)if(ids[i-1]===a.id&&ids[i]===b.id)return i;return-1}
const byId=id=>state.tracks.find(t=>t.id===id);
const lvl=s=>s>=.8?'var(--good)':s>=.45?'var(--mid)':'var(--bad)';
const verdict=s=>s>=85?'✅ Passt hervorragend – du kannst lange überblenden.':s>=65?'👍 Passt gut – mit etwas Vorsicht mixen.':'⚠️ Schwieriger Übergang – kurz und knackig wechseln oder einen Brücken-Track dazwischen spielen.';

function matches(q){
  q=q.trim().toLowerCase();if(!q)return[];
  return state.tracks.filter(t=>(t.title+' '+t.artist+' '+(t.genre||'')+' '+t.key+' '+Math.round(t.bpm)).toLowerCase().includes(q)).slice(0,10);
}
function ddHtml(side){
  const q=side==='a'?MC.qa:MC.qb;if(!q.trim())return'';
  const list=matches(q);
  return`<div class="dd" role="listbox">${list.map(t=>`<div role="option" tabindex="0" data-mc${side}="${t.id}"><b>${esc(t.title)}</b> <span class="muted">· ${esc(t.artist)} · ${t.key||'?'} · ${Math.round(t.bpm)}</span></div>`).join('')||'<div class="muted">Nichts gefunden</div>'}</div>`;
}
function slotHtml(side){
  const t=MC[side]&&byId(MC[side]),lab=side==='a'?'TRACK A · LÄUFT':'TRACK B · KOMMT';
  if(t)return`<div class="mcslot on"><div class="small muted">${lab}</div><div class="mcti">${esc(t.title)}</div><div class="small muted">${esc(t.artist)} · ${esc(t.genre||'—')}</div>
    <div class="row" style="gap:8px;margin-top:8px"><b>${t.bpm.toFixed(1)} BPM</b>${keyHtml(t.key)}${eHtml(t.energy)}<span style="flex:1"></span><button class="btn sm ${fileFor(t)?'':'dim'}" data-mcplay="${t.id}" title="Abspielen" aria-label="Abspielen">▶</button><button class="btn sm" data-mcclr="${side}" title="Anderen Track wählen" aria-label="Anderen Track wählen">✕</button></div></div>`;
  return`<div class="mcslot"><label class="small muted" for="mcQ${side}">${lab}</label><div style="position:relative;margin-top:6px"><input type="search" id="mcQ${side}" placeholder="Track suchen: Titel, Artist, 8A, 126 …" value="${esc(side==='a'?MC.qa:MC.qb)}" style="width:100%" autocomplete="off"><div id="mcDd${side.toUpperCase()}">${ddHtml(side)}</div></div></div>`;
}
function partners(a,n=6){
  const out=[],seen=new Set([songKey(a)]);
  const B=banned();for(const x of state.tracks.filter(t=>t.id!==a.id&&t.bpm>0&&!B.has(t.id)).map(t=>({t,x:trans(a,t,a.energy)})).sort((p,q)=>q.x.total-p.x.total)){
    const k=songKey(x.t);if(seen.has(k))continue;seen.add(k);out.push(x);if(out.length>=n)break}
  return out;
}
function bridges(a,b,n=3){
  const out=[],seen=new Set([songKey(a),songKey(b)]),mid=(a.energy+b.energy)/2,B=banned();
  for(const c of state.tracks){
    if(c.id===a.id||c.id===b.id||!(c.bpm>0)||B.has(c.id)||seen.has(songKey(c)))continue;
    const x1=trans(a,c,mid),x2=trans(c,b,b.energy);out.push({t:c,x1,x2,sc:Math.min(x1.total,x2.total)});
  }
  out.sort((p,q)=>q.sc-p.sc);const res=[];
  for(const o of out){const k=songKey(o.t);if(seen.has(k))continue;seen.add(k);res.push(o);if(res.length>=n)break}
  return res;
}
function pills(a,b,x){
  const d=x.bp.d,ej=b.energy-a.energy;
  return`<span class="pill" style="border-color:${lvl(x.k.s)}">🔑 ${a.key||'?'} → ${b.key||'?'} · ${x.k.l}</span><span class="pill" style="border-color:${lvl(x.bp.s)}">⏱ BPM ${d>=0?'+':''}${d.toFixed(1)}%${x.bp.hd?' (½/2×)':''}</span><span class="pill" style="border-color:${lvl(x.es)}">⚡ Energie ${a.energy}→${b.energy} <span class="nb">(${ej>=0?'+':''}${ej})</span></span><span class="pill" style="border-color:${lvl(x.g)}">🎵 Genre ${Math.round(x.g*100)}%</span>`;
}
function resultHtml(a,b){
  const x=trans(a,b,b.energy),s=Math.round(x.total),t=mixTip(a,b,x),canBlend=fileFor(a)&&fileFor(b);
  const mk=(p,l)=>`<div class="mk" style="left:${p}%"></div><div class="lb" style="left:${p}%">${l}</div>`;
  let h=`<div class="mcres"><div class="mcscore" style="border-color:${scoreColor(s)}"><b style="color:${scoreColor(s)}">${s}</b><span>${grade(s)}</span></div>
    <div style="min-width:0;flex:1"><div class="mcverdict">${verdict(s)}</div><div class="row" style="gap:6px;margin-top:8px">${pills(a,b,x)}</div></div></div>
    <div class="coachbox" style="margin-top:14px"><div><b>🎧 Mix-Tipp · ${t.bars} Takte (${fmtTime(t.secs)})</b></div><div style="margin-top:6px">${t.startText}</div>
    <div class="tl">${mk(0,'B startet')}${mk(50,'Bass-Swap')}${mk(100,'A ist raus')}</div>
    <ol class="steps">${t.steps.map(z=>`<li>${z}</li>`).join('')}</ol>
    <div>⏱ ${t.tempo}</div><div style="margin-top:6px">${t.keyNote}</div>${t.eNote?`<div style="margin-top:6px">${t.eNote}</div>`:''}
    ${canBlend?`<div style="margin-top:10px"><button class="btn sm pri" id="mcBlend">▶ Übergang anhören</button> <span class="small muted">beat-angepasst, mit Bass-Swap</span></div>`:'<div class="small muted" style="margin-top:8px">Tipp: Unter „Bibliothek“ den Musikordner verbinden, dann kannst du dir den Übergang anhören.</div>'}</div>`;
  const pos=setPos(a,b);
  if(pos>0)h+=`<div class="mcinset">🗂️ <span>Dieser Übergang ist <b>Nr. ${pos}</b> in deinem aktuellen Set.</span><button class="btn sm" id="mcToSet">← Zurück zum Set</button></div>`;
  if(s<75){
    const br=bridges(a,b).filter(o=>o.sc>s);
    if(br.length)h+=`<h3 style="margin:18px 0 4px">🌉 Brücken-Tracks</h3><p class="small muted" style="margin:0 0 8px">${pos>0?'Diese Tracks passen zu beiden – ein Klick setzt die Brücke im Set zwischen A und B:':'Diese Tracks passen zu beiden – spiel einen davon zwischen A und B:'}</p>${br.map(o=>`<div class="sugg"><span class="sc" style="background:${scoreColor(o.sc)};font-size:14px;text-align:center;padding:6px 0">${Math.round(o.sc)}</span>
      <div style="min-width:0"><b>${esc(o.t.title)}</b><div class="small muted">${esc(o.t.artist)} · ${o.t.bpm.toFixed(1)} BPM</div><div class="row" style="gap:6px;margin-top:4px"><span class="pill" style="border-color:${scoreColor(o.x1.total)}">A → <span class="nb">${Math.round(o.x1.total)}</span></span><span class="pill" style="border-color:${scoreColor(o.x2.total)}">→ B <span class="nb">${Math.round(o.x2.total)}</span></span></div></div>
      <div class="row" style="gap:6px">${keyHtml(o.t.key)}<button class="btn sm ${fileFor(o.t)?'':'dim'}" data-mcplay="${o.t.id}" title="Abspielen" aria-label="Abspielen">▶</button>${pos>0&&!state.set.ids.includes(o.t.id)?`<button class="btn sm pri" data-mcins="${o.t.id}">🌉 Im Set einfügen</button>`:''}<button class="btn sm" data-mcb="${o.t.id}">Als B prüfen</button></div></div>`).join('')}`;
  }
  h+=`<div class="row" style="gap:8px;margin-top:14px"><button class="btn sm" id="mcLive">🎚️ A im Live-Assistenten starten</button><button class="btn sm" id="mcOther">🔁 Andere Partner für A</button></div>`;
  return h;
}
function renderMixCheck(){
  const box=$('#mixCheck');if(!box)return;
  if(!state.tracks.length){box.innerHTML='';return}
  if(MC.a&&!byId(MC.a))MC.a=null;if(MC.b&&!byId(MC.b))MC.b=null;
  const a=MC.a&&byId(MC.a),b=MC.b&&byId(MC.b);
  let body='';
  if(a&&b){body=resultHtml(a,b);remember(a,b,Math.round(trans(a,b,b.energy).total))}
  else if(a)body=`<h3 style="margin:16px 0 8px">Beste Partner für <span class="nb" style="text-transform:none;letter-spacing:0;color:var(--text)">${esc(a.title)}</span></h3>${partners(a).map(({t,x})=>`<div class="sugg"><span class="sc" style="background:${scoreColor(x.total)};font-size:14px;text-align:center;padding:6px 0">${Math.round(x.total)}</span>
      <div style="min-width:0"><b>${esc(t.title)}</b><div class="small muted">${esc(t.artist)} · ${t.bpm.toFixed(1)} BPM · ${esc(t.genre||'—')}</div></div>
      <div class="row" style="gap:6px">${keyHtml(t.key)}<button class="btn sm pri" data-mcb="${t.id}">Prüfen</button></div></div>`).join('')}`;
  else body='<div class="small muted" style="margin-top:12px">Tipp: Wähle nur Track A – dann schlägt dir Setwerk die besten Partner vor.</div>';
  box.innerHTML=`<div class="card" style="margin-top:20px"><h2>🔀 Übergangs-Check</h2><p class="sub">Passen zwei Tracks zusammen? Wähle, was läuft und was kommen soll – Setwerk bewertet den Übergang und zeigt dir, wie du ihn mixt.</p>
    <div class="mcgrid">${slotHtml('a')}<button class="btn" id="mcSwap" title="A und B tauschen" aria-label="A und B tauschen" ${a||b?'':'disabled'}>⇄</button>${slotHtml('b')}</div>${histHtml(a,b)}${body}</div>`;
}
function histHtml(a,b){
  const hs=hist.filter(h=>byId(h.a)&&byId(h.b)&&!(a&&b&&h.a===a.id&&h.b===b.id)).slice(0,6);if(!hs.length)return'';
  return`<div class="mchist"><span class="small muted">🕘 Zuletzt geprüft:</span>${hs.map(h=>{const x=byId(h.a),y=byId(h.b);return`<button class="mchip2" data-mchist="${h.a}|${h.b}" title="${esc(x.title)} → ${esc(y.title)}"><i style="background:${scoreColor(h.s)}">${h.s}</i><span>${esc(x.title)}</span> → <span>${esc(y.title)}</span></button>`}).join('')}<button class="btn sm" id="mcHistClr" title="Verlauf leeren" aria-label="Verlauf leeren">✕</button></div>`;
}
function pick(side,id){MC[side]=id;if(side==='a')MC.qa='';else MC.qb='';renderMixCheck();
  const next=!MC.a?'#mcQa':!MC.b?'#mcQb':null;if(next)$(next)?.focus()}

// Hinter dem Live-Assistenten anzeigen
const _renderLive=renderLive;
renderLive=function(){_renderLive.apply(this,arguments);renderMixCheck()};

const host=$('#tab-live');
host.addEventListener('input',e=>{const id=e.target.id;if(id!=='mcQa'&&id!=='mcQb')return;const side=id.slice(-1);
  MC['q'+side]=e.target.value;$('#mcDd'+side.toUpperCase()).innerHTML=ddHtml(side)});
host.addEventListener('keydown',e=>{
  const id=e.target.id;
  if((id==='mcQa'||id==='mcQb')&&e.key==='Enter'){const side=id.slice(-1),m=matches(MC['q'+side]);if(m.length){e.preventDefault();pick(side,m[0].id)}}
  else if(e.key==='Enter'&&e.target.dataset&&(e.target.dataset.mca||e.target.dataset.mcb)){e.preventDefault();e.target.click()}
});
host.addEventListener('click',e=>{
  const el=e.target.closest('[data-mca],[data-mcb],[data-mcclr],[data-mcplay],[data-mcins],[data-mchist],#mcSwap,#mcBlend,#mcLive,#mcOther,#mcToSet,#mcHistClr');if(!el||!el.closest('#mixCheck'))return;const d=el.dataset;
  if(d.mca)pick('a',d.mca);
  else if(d.mcb){pick('b',d.mcb);$('#mixCheck').scrollIntoView({block:'start',behavior:'smooth'})}
  else if(d.mcclr){MC[d.mcclr]=null;renderMixCheck();$('#mcQ'+d.mcclr)?.focus()}
  else if(d.mcplay)playTrack(d.mcplay);
  else if(el.id==='mcSwap'){[MC.a,MC.b]=[MC.b,MC.a];renderMixCheck()}
  else if(el.id==='mcBlend'){const a=byId(MC.a),b=byId(MC.b);if(a&&b)playBlendPair(a,b,trans(a,b,b.energy),`🔀 ${a.title} → ${b.title}`)}
  else if(el.id==='mcLive'){liveSet(MC.a);scrollTo({top:0,behavior:'smooth'});toast('Track A läuft jetzt im Live-Assistenten')}
  else if(el.id==='mcOther'){MC.b=null;renderMixCheck()}
  else if(d.mchist){const[x,y]=d.mchist.split('|');MC.a=x;MC.b=y;MC.qa=MC.qb='';renderMixCheck()}
  else if(el.id==='mcHistClr'){hist=[];try{localStorage.removeItem(HK)}catch(_){}renderMixCheck()}
  else if(el.id==='mcToSet')backToSet(setPos(byId(MC.a),byId(MC.b)));
  else if(d.mcins){const a=byId(MC.a),b=byId(MC.b),c=byId(d.mcins),i=a&&b?setPos(a,b):-1;if(!c||i<0)return;
    pushUndo();insertAt(i,c);
    openAlt=-1;save();renderSet();backToSet(i,true);
    const ev=evalSet(),s1=Math.round(ev.tx[i-1].total),s2=Math.round(ev.tx[i].total);toast(`🌉 „${c.title}“ eingefügt · Übergänge jetzt ${s1} und ${s2} · ↶ Rückgängig im Set`)}
});
// Zurück zum Set-Builder und den Übergang zeigen
function backToSet(i,flash){goTab('build');requestAnimationFrame(()=>{const tx=$$('#result .tx')[Math.max(0,i-1)];if(!tx)return;tx.scrollIntoView({block:'center',behavior:'smooth'});
  if(flash){const n=$$('#result .tr')[i];if(n){n.classList.add('flash');setTimeout(()=>n.classList.remove('flash'),2200)}}})}
// Track c an Position i ins Set einfügen (Pool, Kapitel und Energie-Ziele mitziehen)
function insertAt(i,c){
  const S=state.set;S.ids.splice(i,0,c.id);if(S.pool&&!S.pool.includes(c.id))S.pool.push(c.id);
  if(S.chapters)for(const ch of S.chapters){if(i>ch.start&&i<=ch.start+ch.n)ch.n++;else if(ch.start>=i)ch.start++}
  if(S.targets&&S.targets.length>=i)S.targets.splice(i,0,(S.targets[i-1]+S.targets[i]||c.energy*2)/2);
}
/* ===== 🩹 Ganzes Set reparieren: für jeden schwachen Übergang die beste Brücke – alles in einem Rutsch ===== */
const WEAK=65;
function repairPlan(){
  const ev=evalSet();if(!ev)return[];const ids=state.set.ids,used=new Set(ids.map(id=>songKey(byId(id)||{})));const plan=[];
  ev.tx.forEach((x,k)=>{if(x.total>=WEAK)return;const a=byId(ids[k]),b=byId(ids[k+1]);if(!a||!b)return;
    const tc=(ev.targets[k]+ev.targets[k+1])/2,tb=ev.targets[k+1]; // mit den echten Energie-Zielen des Sets nachrechnen
    const o=bridges(a,b,15).filter(o=>!ids.includes(o.t.id)&&!used.has(songKey(o.t))).map(o=>({t:o.t,sc:Math.min(trans(a,o.t,tc).total,trans(o.t,b,tb).total)})).sort((p,q)=>q.sc-p.sc).find(o=>o.sc>=x.total+8);
    plan.push({k,a,b,old:Math.round(x.total),o});if(o)used.add(songKey(o.t))});
  swapPlan(plan,ev);
  return plan;
}
// ⇄ Tausch statt Einfügen: einen der beiden Tracks gegen einen besser passenden austauschen – das Set wird nicht länger
function swapPlan(plan,ev){
  const S=state.set,ids=S.ids,B=banned(),locked=new Set([...(S.pins||[]),...(typeof mustIds==='function'?mustIds(S.gigId):[])]);
  const songs=new Set(ev.tracks.map(songKey)),inSet=new Set(ids),pool=(S.pool&&S.pool.length?S.pool:state.tracks.map(t=>t.id)).map(byId).filter(t=>t&&t.bpm>0&&!inSet.has(t.id)&&!B.has(t.id));
  const busy=new Set(); // Plätze, die schon getauscht werden (samt Nachbarn – deren Werte würden sonst nicht mehr stimmen)
  const fit=(j,t)=>{const pr=ev.tracks[j-1],nx=ev.tracks[j+1];let v=Infinity;if(pr)v=Math.min(v,trans(pr,t,ev.targets[j]).total);if(nx)v=Math.min(v,trans(t,nx,ev.targets[j+1]).total);return v===Infinity?0:v};
  for(const p of plan){let best=null;
    for(const j of [p.k+1,p.k]){if(busy.has(j)||locked.has(ids[j]))continue;const cur=fit(j,ev.tracks[j]);
      for(const t of pool){if(songs.has(songKey(t)))continue;const sc=fit(j,t);if(sc>=p.old+8&&sc>cur+4&&(!best||sc>best.sc))best={j,t,sc,out:ev.tracks[j]}}}
    if(best){p.sw=best;songs.add(songKey(best.t));[best.j-1,best.j,best.j+1].forEach(x=>busy.add(x))}}
}
function repairBar(){
  const ev=state.set&&evalSet();if(!ev)return;const n=ev.tx.filter(x=>x.total<WEAK).length,row=$('#result .setlen');if(!row||$('#repairBar'))return;
  if(!n)return;
  row.insertAdjacentHTML('afterend',`<div class="setclock" id="repairBar"><b>🩹 ${n===1?'1 schwacher Übergang':n+' schwache Übergänge'}</b><button class="btn sm pri" id="repairGo" title="Für jeden schwachen Übergang einen Brücken-Track oder einen besser passenden Track vorschlagen">Ganzes Set reparieren</button></div>`);
}
function repairModal(){
  const plan=repairPlan(),nb=plan.filter(p=>p.o).length,ns=plan.filter(p=>p.sw).length,ppt=state.set.ppt||4;
  let mode=nb?'br':'sw';
  const m=document.createElement('div');m.className='modal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','repH');
  const tl=t=>`<b>${esc(t.title)}</b> <span class="muted">${esc(t.artist||'')}</span>`;
  const row=(p,j)=>{const br=mode==='br',has=br?p.o:p.sw,sc=has?Math.round(has.sc):0;
    const mid=br?`${tl(p.a)} → ${p.o?`<span class="repbr">🌉 ${tl(p.o.t)}</span> → `:''}${tl(p.b)}`
      :p.sw?`<span class="repout">⇄ <i>raus:</i> ${tl(p.sw.out)}</span><br><span class="repbr">→ <i>rein:</i> ${tl(p.sw.t)}</span>`:`${tl(p.a)} → ${tl(p.b)}`;
    return`<label class="reprow${has?'':' dim'}"><input type="checkbox" data-rep="${j}" ${has?'checked':'disabled'}><span style="min-width:0"><span class="small muted">Übergang ${p.k+1} → ${p.k+2}</span><br>${mid}</span>
      <span class="repsc"><b style="color:${scoreColor(p.old)}">${p.old}</b>${has?` → <b style="color:${scoreColor(sc)}">${sc}</b>`:`<br><span class="small muted">${br?'keine Brücke':'kein Tausch'}</span>`}</span></label>`};
  const draw=()=>{const n=mode==='br'?nb:ns;
    m.innerHTML=`<div class="card" style="max-width:660px;max-height:88vh;overflow:auto"><h2 id="repH">🩹 Ganzes Set reparieren</h2>
    <div class="seg repmode" role="radiogroup" aria-label="Art der Reparatur"><button class="btn${mode==='br'?' pri':''}" data-rmode="br" role="radio" aria-checked="${mode==='br'}">🌉 Brücken einfügen<span>Set wird länger</span></button><button class="btn${mode==='sw'?' pri':''}" data-rmode="sw" role="radio" aria-checked="${mode==='sw'}">⇄ Tracks tauschen<span>Länge bleibt gleich</span></button></div>
    <p class="sub">${n?(mode==='br'?`Für ${n===1?'einen schwachen Übergang':n+' schwache Übergänge'} hat Setwerk einen Brücken-Track gefunden, der zwischen beiden Tracks vermittelt. Hak ab, was rein soll.`:`Für ${n===1?'einen schwachen Übergang':n+' schwache Übergänge'} gibt es einen besser passenden Track zum Austauschen. Gepinnte Tracks und Must-Plays bleiben, wo sie sind.`)
      :(mode==='br'?'Für die schwachen Übergänge gibt es in deiner Bibliothek leider keinen Brücken-Track, der es deutlich besser macht.':'Für die schwachen Übergänge gibt es in deiner Bibliothek leider keinen Track zum Tauschen, der es deutlich besser macht.')}</p>
    <div class="replist">${plan.map(row).join('')}</div>
    <div class="small muted" id="repInfo" style="margin-top:10px"></div>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" id="repNo">Abbrechen</button>${n?`<button class="btn pri" id="repYes">${mode==='br'?'Brücken einfügen':'Tracks tauschen'}</button>`:''}</div></div>`;
    info();m.querySelector('#repNo').onclick=close;const y=m.querySelector('#repYes');if(y)y.onclick=apply};
  const prev=document.activeElement,close=()=>{m.remove();prev&&prev.focus&&prev.focus()};
  const info=()=>{const c=m.querySelectorAll('[data-rep]:checked').length,ri=m.querySelector('#repInfo');
    ri.textContent=!c?'Nichts ausgewählt':mode==='br'?`+${c} ${c===1?'Track':'Tracks'} · Set wird ca. ${c*ppt} min länger · ↶ Rückgängig jederzeit möglich`:`${c} ${c===1?'Track':'Tracks'} getauscht · Set-Länge bleibt gleich · ↶ Rückgängig jederzeit möglich`;
    const y=m.querySelector('#repYes');if(y)y.disabled=!c};
  const apply=()=>{const sel=[...m.querySelectorAll('[data-rep]:checked')].map(c=>plan[+c.dataset.rep]);if(!sel.length)return;
    const S=state.set,before=Math.round(evalSet().score);pushUndo();
    if(mode==='br')sel.sort((p,q)=>q.k-p.k).forEach(p=>insertAt(p.k+1,p.o.t));
    else sel.forEach(p=>{S.ids[p.sw.j]=p.sw.t.id;if(S.pool&&!S.pool.includes(p.sw.t.id))S.pool.push(p.sw.t.id)});
    openAlt=-1;save();renderSet();close();const ev=evalSet(),left=ev.tx.filter(x=>x.total<WEAK).length,n=sel.length;
    toast(mode==='br'?`🩹 ${n} ${n===1?'Brücke':'Brücken'} eingefügt · Set-Score ${before} → ${Math.round(ev.score)}${left?` · noch ${left} schwach`:''} · ↶ Rückgängig im Set`
      :`🩹 ${n} ${n===1?'Track':'Tracks'} getauscht · Set-Score ${before} → ${Math.round(ev.score)}${left?` · noch ${left} schwach`:''} · ↶ Rückgängig im Set`)};
  document.body.appendChild(m);draw();
  m.onclick=e=>{if(e.target===m)return close();const b=e.target.closest('[data-rmode]');if(b&&b.dataset.rmode!==mode){mode=b.dataset.rmode;draw();m.querySelector(`[data-rmode="${mode}"]`).focus()}};
  m.addEventListener('keydown',e=>{if(e.key==='Escape')close()});m.addEventListener('change',info);
  (m.querySelector('#repYes')||m.querySelector('#repNo')).focus();
}
$('#result').addEventListener('click',e=>{if(e.target.closest('#repairGo')){e.stopPropagation();repairModal()}});
// Im Set: schwache Übergänge bekommen „🌉 Brücke suchen“
function bridgeButtons(){
  const ev=state.set&&evalSet();if(!ev)return;
  $$('#result .tx').forEach((tx,k)=>{const x=ev.tx[k];if(!x||x.total>=65||tx.querySelector('[data-mcbridge]'))return;
    tx.insertAdjacentHTML('beforeend',`<button class="btn sm txbridge" data-mcbridge="${k+1}" title="Brücken-Tracks und Mix-Tipp für diesen Übergang">🌉 Brücke suchen</button>`)});
}
const _renderSet=renderSet;
renderSet=function(){const r=_renderSet.apply(this,arguments);bridgeButtons();repairBar();return r};
$('#result').addEventListener('click',e=>{const b=e.target.closest('[data-mcbridge]');if(!b||!state.set)return;e.stopPropagation();
  const i=+b.dataset.mcbridge,ids=state.set.ids;MC.a=ids[i-1];MC.b=ids[i];MC.qa=MC.qb='';goTab('live');
  requestAnimationFrame(()=>{renderMixCheck();$('#mixCheck').scrollIntoView({block:'start',behavior:'smooth'})})});
document.addEventListener('click',e=>{if(!e.target.closest('#mixCheck .mcslot')&&(MC.qa||MC.qb)){MC.qa=MC.qb='';$$('#mcDdA,#mcDdB').forEach(x=>x.innerHTML='')}});
if($('nav button.on')?.dataset.tab==='live')renderMixCheck();
window.renderMixCheck=renderMixCheck;
})();
