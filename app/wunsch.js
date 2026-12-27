/* Setwerk – Wunschliste vom Gastgeber (Hochzeit, Geburtstag, Firmenfeier)
   1) Gig-Karte → „📨 Formular herunterladen“: eine eigenständige HTML-Datei (ohne Internet, ohne Dienst).
      Der Gastgeber öffnet sie, trägt Wünsche, No-Gos und besondere Momente ein und speichert eine Antwort-Datei.
   2) „📥 Antwort importieren“: Setwerk ordnet die Songs der eigenen Bibliothek zu → Wünsche / No-Gos des Gigs,
      nicht gefundene Songs und Momente landen in den Gig-Notizen. Alles bleibt auf dem Gerät. */
(()=>{
const L=s=>window.tr?window.tr(s):s;
const EN=window.SETWERK_LANG==='en';

/* ---------- Abgleich mit der Bibliothek ---------- */
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss')
  .replace(/\((?:[^)]*\b(?:mix|edit|remix|version|remaster(?:ed)?|radio|extended|original|live|feat\.?|ft\.?)\b[^)]*)\)|\[[^\]]*\]/g,' ')
  .replace(/\b(feat|ft|featuring)\b\.?/g,' ').replace(/&|\band\b|\bund\b|\bx\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
const toks=s=>norm(s).split(' ').filter(w=>w.length>1||/\d/.test(w));
function sim(q,t){ // Anteil der Wörter aus q, die in t vorkommen (mit Präfix-Toleranz für Tippfehler am Ende)
  const a=toks(q),b=new Set(toks(t));if(!a.length||!b.size)return 0;let h=0;
  for(const w of a){if(b.has(w))h++;else if(w.length>=4&&[...b].some(x=>x.length>=4&&(x.startsWith(w)||w.startsWith(x))))h+=.8}
  const cov=h/a.length,back=Math.min(1,h/b.size);return .75*cov+.25*back}
function splitLine(line){
  const s=String(line).replace(/^\s*(\d+[.)]|[-*•–])\s*/,'').replace(/[„“"«»]/g,'').trim();
  const m=s.split(/\s+[–—-]\s+|\s+[–—-]|[–—-]\s+|\s+(?:von|by)\s+/i).map(x=>x.trim()).filter(Boolean);
  return{raw:s,parts:m.length>=2?[m[0],m.slice(1).join(' ')]:[s]};
}
function matchLine(line,tracks){
  const{raw,parts}=splitLine(line);if(!raw)return null;let best=null,bs=0;
  for(const t of tracks){let sc;
    if(parts.length===2){const[a,b]=parts;
      const s1=.45*sim(a,t.artist)+.55*sim(b,t.title),s2=.45*sim(b,t.artist)+.55*sim(a,t.title);
      const ti=s1>=s2?sim(b,t.title):sim(a,t.title);sc=Math.max(s1,s2);if(ti<.6)sc=Math.min(sc,.5)}
    else{const ti=sim(raw,t.title),ar=sim(t.artist,raw);sc=ti>=.8?.8+.2*ar:ti*.8}
    if(sc>bs){bs=sc;best=t}}
  return{line:raw,t:bs>=.72?best:null,score:bs};
}
window.wishMatch=matchLine; // für Tests

/* ---------- Formular für den Gastgeber ---------- */
const TX={
  de:{title:'Musikwünsche',intro:'Damit die Musik genau passt: Trag hier eure Wünsche ein. Die Datei funktioniert ohne Internet und schickt nichts ab – am Ende speicherst du eine Antwort-Datei und schickst sie mir (z. B. per WhatsApp oder E-Mail).',
    name:'Dein Name',wish:'⭐ Diese Songs wünschen wir uns',wishH:'Ein Song pro Zeile, am besten „Artist – Titel“',nogo:'🚫 Bitte auf keinen Fall spielen',nogoH:'Ein Song oder Genre pro Zeile',moments:'💬 Besondere Momente',momentsH:'Z. B. Einzug, Eröffnungstanz, Torte, Überraschung – mit Song und ungefährer Uhrzeit',
    save:'💾 Antwort-Datei speichern',saved:'Gespeichert! Schick die Datei jetzt an deinen DJ.',fallback:'Klappt das Speichern nicht? Dann diesen Text kopieren und dem DJ schicken:',copy:'Text kopieren',copied:'Kopiert ✓',empty:'Bitte mindestens einen Wunsch, ein No-Go oder einen Moment eintragen.',foot:'Erstellt mit Setwerk · setwerk-app.de'},
  en:{title:'Music requests',intro:'So the music fits perfectly: add your requests here. This file works offline and sends nothing – at the end you save a reply file and send it to me (e.g. via WhatsApp or email).',
    name:'Your name',wish:'⭐ Songs we would love to hear',wishH:'One song per line, ideally “Artist – Title”',nogo:'🚫 Please never play',nogoH:'One song or genre per line',moments:'💬 Special moments',momentsH:'E.g. entrance, first dance, cake, surprise – with song and rough time',
    save:'💾 Save reply file',saved:'Saved! Now send the file to your DJ.',fallback:'Saving does not work? Copy this text and send it to your DJ:',copy:'Copy text',copied:'Copied ✓',empty:'Please enter at least one request, no-go or moment.',foot:'Made with Setwerk · setwerk-app.de'}};
const he=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function formHtml(g){
  const t=TX[EN?'en':'de'],dj=(state.brand&&state.brand.dj)||'';
  const d=g.date?new Date(g.date+'T00:00').toLocaleDateString(EN?'en-GB':'de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'';
  const meta=JSON.stringify({gig:g.id,gigName:g.name,date:g.date}).replace(/</g,'\\u003c');
  const tj=JSON.stringify(t).replace(/</g,'\\u003c');
  return`<!doctype html><html lang="${EN?'en':'de'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${he(t.title)} – ${he(g.name)}</title>
<style>*{box-sizing:border-box}body{margin:0;background:#0d0f14;color:#e8ebf2;font:16px/1.5 -apple-system,system-ui,"Segoe UI",sans-serif}main{max-width:640px;margin:0 auto;padding:28px 18px 60px}
h1{margin:0;font-size:28px;letter-spacing:-.02em}.g{color:#ffb238;font-weight:700;margin:4px 0 14px}p{color:#a3abbd}label{display:block;font-weight:700;margin:22px 0 4px}small{display:block;color:#98a0b3;margin-bottom:6px}
input,textarea{width:100%;background:#151922;color:#e8ebf2;border:1px solid #2a3040;border-radius:12px;padding:12px;font:inherit}textarea{min-height:130px;resize:vertical}input:focus,textarea:focus{outline:2px solid #ff5c39;border-color:transparent}
button{margin-top:24px;width:100%;border:0;border-radius:999px;padding:15px;font:inherit;font-weight:800;color:#1a0c05;background:linear-gradient(135deg,#ff5c39,#ffb238);cursor:pointer}
#ok{display:none;margin-top:18px;padding:14px;border:1px solid #3ddc97;border-radius:12px;color:#3ddc97;font-weight:700}#fb{display:none;margin-top:14px}#fb textarea{min-height:110px;font-size:13px}#fb button{background:#1c212d;color:#e8ebf2;border:1px solid #2a3040}
footer{margin-top:40px;color:#6b7385;font-size:13px;text-align:center}</style></head><body><main>
<h1>🎵 ${he(t.title)}</h1><div class="g">${he(g.name)}${d?' · '+he(d):''}${dj?' · '+(/^dj\b/i.test(dj)?'':'DJ ')+he(dj):''}</div><p>${he(t.intro)}</p>
<label for="n">${he(t.name)}</label><input id="n" autocomplete="name">
<label for="w">${he(t.wish)}</label><small>${he(t.wishH)}</small><textarea id="w" placeholder="Whitney Houston – I Wanna Dance with Somebody"></textarea>
<label for="x">${he(t.nogo)}</label><small>${he(t.nogoH)}</small><textarea id="x" placeholder="Schlager"></textarea>
<label for="m">${he(t.moments)}</label><small>${he(t.momentsH)}</small><textarea id="m"></textarea>
<button id="s" type="button">${he(t.save)}</button><div id="ok" role="status"></div>
<div id="fb"><p>${he(t.fallback)}</p><textarea id="ft" readonly></textarea><button id="c" type="button">${he(t.copy)}</button></div>
<footer>${he(t.foot)}</footer></main>
<script>(function(){var M=${meta},T=${tj},$=function(i){return document.getElementById(i)};
var lines=function(v){return v.split(/\\r?\\n/).map(function(s){return s.trim()}).filter(Boolean).slice(0,200)};
$('s').onclick=function(){var r={setwerk:'wishlist',v:1,gig:M.gig,gigName:M.gigName,date:M.date,from:$('n').value.trim(),wish:lines($('w').value),nogo:lines($('x').value),moments:$('m').value.trim().slice(0,4000),at:new Date().toISOString()};
if(!r.wish.length&&!r.nogo.length&&!r.moments){alert(T.empty);return}
var txt=JSON.stringify(r,null,1),name='Wunschliste-Antwort-'+(M.gigName||'Gig').replace(/[^\\wäöüÄÖÜß-]+/g,'-').slice(0,40)+'.setwerk.json';
try{var b=new Blob([txt],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},800)}catch(e){}
$('ok').textContent=T.saved;$('ok').style.display='block';$('ft').value=txt;$('fb').style.display='block'};
$('c').onclick=function(){var t=$('ft');t.select();try{navigator.clipboard.writeText(t.value).then(function(){$('c').textContent=T.copied},function(){document.execCommand('copy');$('c').textContent=T.copied})}catch(e){document.execCommand('copy');$('c').textContent=T.copied}};
})();<\/script></body></html>`;
}

/* ---------- Import ---------- */
function parseReply(text){
  let r=null;try{r=JSON.parse(String(text).trim())}catch(_){
    const m=String(text).match(/\{[\s\S]*"setwerk"\s*:\s*"wishlist"[\s\S]*\}/);if(m)try{r=JSON.parse(m[0])}catch(_){}}
  if(!r||r.setwerk!=='wishlist')return null;
  const arr=a=>Array.isArray(a)?a.map(x=>String(x).trim()).filter(Boolean).slice(0,200):[];
  return{gig:String(r.gig||''),gigName:String(r.gigName||''),from:String(r.from||'').slice(0,80),wish:arr(r.wish),nogo:arr(r.nogo),moments:String(r.moments||'').slice(0,4000)};
}
let IM=null;
function openImport(gid){
  const g=state.gigs.find(x=>x.id===gid);if(!g)return;closeImport();
  const m=document.createElement('div');m.className='modal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','wiT');
  m.innerHTML=`<div class="card wicard"><div class="row" style="justify-content:space-between;align-items:flex-start"><h2 id="wiT" style="margin:0">📥 Wunschliste importieren</h2><button class="btn sm" data-wix="1" aria-label="Schließen">✕</button></div>
    <p class="sub" style="margin:6px 0 10px">Für „${esc(g.name)}“: Antwort-Datei des Gastgebers wählen – oder den kopierten Text einfügen.</p>
    <div class="row" style="gap:8px"><label class="btn pri sm" style="cursor:pointer">📂 Datei wählen<input type="file" id="wiFile" accept=".json,.txt,application/json,text/plain" hidden></label></div>
    <textarea id="wiText" rows="4" style="width:100%;margin-top:10px" placeholder="…oder Text hier einfügen" aria-label="Antwort als Text einfügen"></textarea>
    <div id="wiRes"></div></div>`;
  document.body.appendChild(m);IM={el:m,gid,res:null};m.querySelector('#wiText').focus();
}
function closeImport(){if(IM){IM.el.remove();IM=null}}
function showResult(r){
  const g=state.gigs.find(x=>x.id===IM.gid);if(!g)return;
  const tracks=state.tracks.filter(t=>t.title);
  const W=r.wish.map(l=>matchLine(l,tracks)).filter(Boolean),N=r.nogo.map(l=>matchLine(l,tracks)).filter(Boolean);
  [...W,...N].forEach(x=>x.on=!!x.t);
  IM.res={r,W,N};IM.pick=null;drawResult();
}
function pickResults(q){
  const tracks=state.tracks.filter(t=>t.title);if(!norm(q))return[];
  const res=tracks.map(t=>({t,sc:Math.max(sim(q,t.artist+' '+t.title),sim(q,t.title))})).filter(o=>o.sc>.25).sort((x,y)=>y.sc-x.sc);const seen=new Set(),out=[];
  for(const o of res){const k=typeof songKey==='function'?songKey(o.t):o.t.id;if(seen.has(k))continue;seen.add(k);out.push(o.t);if(out.length>=6)break}return out;
}
function pickHtml(key,q){
  const res=pickResults(q);
  return`<div class="wipick"><input type="search" id="wiQ" data-wq="${key}" value="${esc(q)}" placeholder="${L('Track suchen: Titel oder Artist')}" autocomplete="off" aria-label="${L('Track suchen: Titel oder Artist')}" style="width:100%">
    <div class="wipres" id="wiPres">${pickList(key,res)}</div></div>`;
}
function pickList(key,res){
  return(res.length?res.map(t=>`<button type="button" class="wipopt" data-wset="${key}|${t.id}"><b>${esc(t.title)}</b> <span class="muted">${esc(t.artist||'')}</span>${t.key?` <span class="small muted">${esc(t.key)}</span>`:''}</button>`).join(''):`<div class="small muted" style="padding:6px 2px">${L('Kein passender Track gefunden')}</div>`)
    +`<div class="row" style="gap:6px;margin-top:6px"><button type="button" class="btn sm" data-wset="${key}|">${L('✗ Nicht zuordnen')}</button><button type="button" class="btn sm" data-wpickx="1">${L('Fertig')}</button></div>`;
}
function drawResult(){
  const g=state.gigs.find(x=>x.id===IM.gid),{r,W,N}=IM.res;if(!g)return;
  const row=(x,k,i)=>{const key=k+':'+i,open=IM.pick===key;
    return`<div class="wirow ${x.t?'':'miss'}"><input type="checkbox" data-wi="${key}" ${x.on?'checked':''} ${x.t?'':'disabled'} aria-label="${esc(x.line)}"><span style="min-width:0;flex:1"><span class="muted">${esc(x.line)}</span><br>${x.t?`→ <b>${esc(x.t.artist)} – ${esc(x.t.title)}</b>${x.manual?` <span class="small muted">(${L('von dir gewählt')})</span>`:''}`:`<span class="wino">✗ ${L('nicht in deiner Bibliothek')}</span>`}
      ${open?pickHtml(key,x.q??x.line):''}</span>${open?'':`<button type="button" class="btn sm" data-wpick="${key}" title="${L('Anderen Track aus deiner Bibliothek wählen')}">${x.t?L('✎ Ändern'):L('🔎 Zuordnen')}</button>`}</div>`};
  const other=r.gig&&r.gig!==g.id?`<div class="hintbox">⚠️ Die Datei gehört zum Gig „${esc(r.gigName)}“ – sie wird trotzdem hier übernommen.</div>`:'';
  IM.el.querySelector('#wiRes').innerHTML=`${other}<div class="small muted" style="margin:10px 0 6px">${r.from?`Von ${esc(r.from)} · `:''}⭐ ${W.filter(x=>x.t).length}/${W.length} Wünsche gefunden · 🚫 ${N.filter(x=>x.t).length}/${N.length} No-Gos gefunden</div>
    <div class="wilist">${W.length?`<h3>⭐ Wünsche</h3>${W.map((x,i)=>row(x,'w',i)).join('')}`:''}${N.length?`<h3 style="margin-top:12px">🚫 No-Gos</h3>${N.map((x,i)=>row(x,'n',i)).join('')}`:''}${r.moments?`<h3 style="margin-top:12px">💬 Momente</h3><div class="small" style="white-space:pre-wrap">${esc(r.moments)}</div>`:''}</div>
    <div class="small muted" style="margin-top:10px">Falsch erkannt? Mit „✎ Ändern“ wählst du selbst den richtigen Track. Nicht gefundene Wünsche kommen auf die 🛒 Einkaufsliste des Gigs, Momente in die Notizen.</div>
    <div class="row" style="justify-content:flex-end;gap:6px;margin-top:12px"><button class="btn" data-wix="1">Abbrechen</button><button class="btn pri" id="wiApply">✓ In den Gig übernehmen</button></div>`;
  if(IM.pick){const q=IM.el.querySelector('#wiQ');if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length)}}
}
function apply(){
  const g=state.gigs.find(x=>x.id===IM.gid),{r,W,N}=IM.res;if(!g)return closeImport();
  const must=new Set(g.must||[]),ban=new Set(g.ban||[]);let nw=0,nb=0;
  W.forEach(x=>{if(x.t&&x.on&&!must.has(x.t.id)){must.add(x.t.id);ban.delete(x.t.id);nw++}});
  N.forEach(x=>{if(x.t&&x.on&&!ban.has(x.t.id)&&!must.has(x.t.id)){ban.add(x.t.id);nb++}});
  g.must=[...must];g.ban=[...ban];
  const missW=W.filter(x=>!x.t).map(x=>x.line),missN=N.filter(x=>!x.t).map(x=>x.line),parts=[];
  if(missW.length){const m=new Set((g.wishMissing||[]).map(norm)),add=missW.filter(l=>!m.has(norm(l)));g.wishMissing=[...(g.wishMissing||[]),...add].slice(0,200)}
  if(missN.length)parts.push(`📨 ${L('No-Gos, nicht in der Bibliothek')}: ${missN.join(' · ')}`);
  if(r.moments)parts.push(`💬 ${L('Momente')}: ${r.moments.replace(/\s*\n\s*/g,' · ')}`);
  if(parts.length){const add=parts.join('\n');if(!(g.notes||'').includes(add))g.notes=((g.notes||'').trim()+(g.notes?'\n':'')+add).slice(0,6000)}
  g.wishFrom=r.from||g.wishFrom||'';
  save();closeImport();if(typeof gEdit!=='undefined'&&gEdit===g.id&&typeof fillGigForm==='function')fillGigForm(g);renderExtras();if(state.set&&state.set.gigId===g.id)renderSet();
  toast(`📨 ${nw} Wünsche und ${nb} No-Gos übernommen${missW.length?` · ${missW.length} auf der Einkaufsliste`:''}`);
}
/* ---------- 🛒 Einkaufsliste: Wünsche, die noch nicht in der Bibliothek sind ---------- */
function shopState(g){ // prüft bei jedem Zeichnen neu – gekaufte und importierte Songs werden automatisch erkannt
  const tracks=state.tracks.filter(t=>t.title),miss=[],found=[];
  for(const l of g.wishMissing||[]){const x=matchLine(l,tracks);(x&&x.t?found:miss).push({line:l,t:x&&x.t})}
  return{miss,found};
}
function shopText(g,miss){
  const d=g.date?new Date(g.date+'T12:00').toLocaleDateString(EN?'en-GB':'de-DE'):'';
  return`🛒 ${L('Einkaufsliste')} – ${g.name||'Gig'}${d?' ('+d+')':''}\n${g.wishFrom?L('Wünsche von')+' '+g.wishFrom+'\n':''}\n${miss.map(x=>'☐ '+x.line).join('\n')}\n`;
}
function readText(txt){const r=parseReply(txt);if(!r){toast(L('Keine Setwerk-Wunschliste erkannt'));return}showResult(r)}

/* ---------- Einbindung in die Gig-Karte ---------- */
const wishOpen=new Set();
document.addEventListener('toggle',e=>{const d=e.target;if(d.classList&&d.classList.contains('wibox')&&d.dataset.gid){d.open?wishOpen.add(d.dataset.gid):wishOpen.delete(d.dataset.gid)}},true);
window.wishBox=g=>`<details class="wibox" data-gid="${g.id}" ${wishOpen.has(g.id)?'open':''} style="margin-top:2px"><summary style="margin:4px 0">📨 Wunschliste vom Gastgeber${g.wishFrom?` · ${esc(g.wishFrom)}`:''}</summary>
  <div class="small muted" style="margin:2px 0 8px">Formular herunterladen und dem Brautpaar/Gastgeber schicken (läuft ohne Internet). Die Antwort-Datei hier importieren – Setwerk findet die Songs in deiner Bibliothek.</div>
  <div class="row" style="gap:6px"><button class="btn sm" data-wdl="${g.id}">📨 Formular herunterladen</button><button class="btn sm" data-wim="${g.id}">📥 Antwort importieren</button></div>${shopHtml(g)}</details>`;
function shopHtml(g){
  if(!(g.wishMissing||[]).length)return'';const{miss,found}=shopState(g);
  return`<div class="wishop">${found.length?`<div class="wifound">✅ <b>${found.length===1?L('1 Wunsch ist jetzt in deiner Bibliothek'):found.length+' '+L('Wünsche sind jetzt in deiner Bibliothek')}</b>: ${found.map(x=>esc(x.t.artist+' – '+x.t.title)).join(' · ')} <button class="btn sm pri" data-wfound="${g.id}">${L('⭐ Als Wünsche übernehmen')}</button></div>`:''}
    ${miss.length?`<div class="row" style="justify-content:space-between;gap:6px;margin-top:8px"><b>🛒 ${miss.length===1?L('1 Song fehlt noch'):miss.length+' '+L('Songs fehlen noch')}</b><span class="row" style="gap:6px"><button class="btn sm" data-wbuy="${g.id}">${L('⬇ Einkaufsliste')}</button><button class="btn sm" data-wcopy="${g.id}">${L('📋 Kopieren')}</button><button class="btn sm" data-wclr="${g.id}" title="${L('Einkaufsliste leeren')}" aria-label="${L('Einkaufsliste leeren')}">✕</button></span></div>
    <ul class="wishlist">${miss.map(x=>`<li>${esc(x.line)}</li>`).join('')}</ul>`:''}</div>`;
}
document.addEventListener('click',e=>{
  const dl=e.target.closest('[data-wdl]');if(dl){const g=state.gigs.find(x=>x.id===dl.dataset.wdl);if(!g)return;
    download(`${L('Wunschliste')}-${fileSlug(g.name)||'gig'}.html`,formHtml(g),'text/html');toast(L('📨 Formular gespeichert – jetzt dem Gastgeber schicken (z. B. per WhatsApp oder E-Mail)'));return}
  const im=e.target.closest('[data-wim]');if(im){openImport(im.dataset.wim);return}
  const sh=e.target.closest('[data-wbuy],[data-wcopy],[data-wclr],[data-wfound]');if(sh){const d=sh.dataset,g=state.gigs.find(x=>x.id===(d.wbuy||d.wcopy||d.wclr||d.wfound));if(!g)return;const{miss,found}=shopState(g);
    if(d.wbuy){download(`${L('Einkaufsliste').replace(/\s+/g,'-')}-${fileSlug(g.name)||'gig'}.txt`,shopText(g,miss),'text/plain');toast(L('🛒 Einkaufsliste gespeichert'))}
    else if(d.wcopy){const t=shopText(g,miss);(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast(L('📋 Einkaufsliste kopiert')),()=>{download(`${L('Einkaufsliste').replace(/\s+/g,'-')}-${fileSlug(g.name)||'gig'}.txt`,t,'text/plain')})}
    else if(d.wclr){if(!sh.dataset.sure){sh.dataset.sure=1;sh.textContent=L('Leeren?');return}g.wishMissing=[];save();renderExtras();toast(L('🛒 Einkaufsliste geleert'))}
    else if(d.wfound){const must=new Set(g.must||[]),ban=new Set(g.ban||[]);found.forEach(x=>{must.add(x.t.id);ban.delete(x.t.id)});g.must=[...must];g.ban=[...ban];
      const done=new Set(found.map(x=>x.line));g.wishMissing=(g.wishMissing||[]).filter(l=>!done.has(l));save();renderExtras();if(state.set&&state.set.gigId===g.id)renderSet();toast(`⭐ ${found.length} ${L('Wünsche übernommen')}`)}
    return}
  if(!IM)return;
  if(e.target===IM.el||e.target.closest('[data-wix]'))return closeImport();
  const pk=e.target.closest('[data-wpick]');if(pk){IM.pick=pk.dataset.wpick;drawResult();return}
  if(e.target.closest('[data-wpickx]')){IM.pick=null;drawResult();return}
  const st=e.target.closest('[data-wset]');if(st){const[key,id]=st.dataset.wset.split('|'),[k,i]=key.split(':'),x=IM.res[k==='w'?'W':'N'][+i];
    x.t=id?state.tracks.find(t=>t.id===id)||null:null;x.manual=!!x.t;x.on=!!x.t;IM.pick=null;drawResult();return}
  if(e.target.closest('#wiApply'))return apply();
});
document.addEventListener('change',e=>{if(IM&&e.target.dataset&&e.target.dataset.wi){const[k,i]=e.target.dataset.wi.split(':');IM.res[k==='w'?'W':'N'][+i].on=e.target.checked}
  if(IM&&e.target.id==='wiFile'){const f=e.target.files[0];if(!f)return;if(f.size>2e6)return toast(L('Datei zu groß'));f.text().then(readText)}});
document.addEventListener('input',e=>{if(IM&&e.target.id==='wiQ'){const key=e.target.dataset.wq,[k,i]=key.split(':');IM.res[k==='w'?'W':'N'][+i].q=e.target.value;IM.el.querySelector('#wiPres').innerHTML=pickList(key,pickResults(e.target.value));return}
  if(IM&&e.target.id==='wiText'){const v=e.target.value;if(/"setwerk"\s*:\s*"wishlist"/.test(v))readText(v)}});
document.addEventListener('keydown',e=>{if(!IM)return;
  if(e.key==='Escape'){e.preventDefault();if(IM.pick){IM.pick=null;drawResult()}else closeImport()}
  else if(e.key==='Enter'&&e.target.id==='wiQ'){e.preventDefault();IM.el.querySelector('.wipopt')?.click()}},true);
window.SetwerkWish={formHtml,parseReply,matchLine,openImport};
})();
