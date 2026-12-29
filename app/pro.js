/* Setwerk Pro – kostenlos mit Konto (Anmeldung per E-Mail-Code).
   Drei Werkzeuge für das gebaute Set, alles läuft lokal im Browser – nichts wird hochgeladen:
   🩺 Set-Doktor   – optimiert die Reihenfolge und ersetzt schwache Übergänge automatisch
   🎛️ Booth-Modus – Vollbild-Ansicht fürs DJ-Pult: Jetzt / Als Nächstes / Mix-Tipp / Uhr
   📸 Set-Story    – Bild im Story-Format (1080×1920) mit Energiekurve und Trackliste zum Teilen
   Die Anmeldung schaltet die Werkzeuge nur frei (loginGate aus account.js). */
(()=>{
const proOn=()=>!loginGate();
const L=s=>window.tr?window.tr(s):s;
const byIdMap=()=>new Map(state.tracks.map(t=>[t.id,t]));
const stripTags=s=>String(s||'').replace(/<[^>]+>/g,'');

/* ================= Pro-Karte in der Set-Ansicht ================= */
function proCard(){
  const on=proOn(),lock=on?'':'🔒 ';
  return`<div class="card procard" id="proCard"><div class="row" style="justify-content:space-between;align-items:center">
    <div style="min-width:0;flex:1"><h3 style="margin:0 0 2px">✨ Setwerk Pro <span class="probadge">PRO</span></h3>
    <div class="small muted">${on?'Freigeschaltet mit deinem Konto. Alles läuft lokal auf deinem Gerät.':'Kostenlos mit Konto – Anmeldung per Code aus der E-Mail, kein Passwort.'}</div></div>
    <div class="row" style="gap:6px"><button class="btn sm ${on?'pri':''}" data-pro="doctor">${lock}🩺 Set-Doktor</button><button class="btn sm ${on?'pri':''}" data-pro="booth">${lock}🎛️ Booth-Modus</button><button class="btn sm ${on?'pri':''}" data-pro="story">${lock}📸 Set-Story</button></div></div></div>`;
}
function injectProCard(){
  const box=$('#result');if(!box||!state.set)return;
  const old=$('#proCard');if(old)old.remove();
  const chart=box.querySelector('svg.chart');if(!chart)return;
  const after=chart.nextElementSibling||chart;
  after.insertAdjacentHTML('afterend',proCard());
}
function lockedModal(what){
  const info={doctor:['🩺 Set-Doktor','Optimiert dein Set mit einem Klick: bessere Reihenfolge, schwache Übergänge ersetzt, Flow-Score rauf.'],
    booth:['🎛️ Booth-Modus','Die Großansicht fürs DJ-Pult: was läuft, was kommt, wie du mixt – gut lesbar im dunklen Club.'],
    story:['📸 Set-Story','Dein Set als Bild für Instagram & Co.: Energiekurve, Trackliste, Flow-Score.']}[what];
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="card" style="max-width:460px;text-align:center"><div style="font-size:46px">✨</div><h2>${info[0]} ist Teil von Setwerk Pro</h2>
    <p class="sub">${info[1]}</p>
    <ul style="list-style:none;padding:0;margin:14px auto 18px;display:inline-grid;gap:6px;text-align:left;color:var(--muted)"><li>✓ Kostenlos – du brauchst nur ein Konto</li><li>✓ Anmeldung per Code aus der E-Mail, kein Passwort</li><li>✓ Deine Bibliothek und Musik bleiben auf deinem Gerät</li></ul>
    <div class="row" style="justify-content:center"><button class="btn" data-x="1">Später</button><button class="btn pri" data-login="1">👤 Kostenlos anmelden</button></div></div>`;
  document.body.appendChild(m);
  m.onclick=e=>{if(e.target===m||e.target.closest('[data-x]')||e.target.closest('[data-login]'))m.remove()};
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-pro]');if(!b)return;
  const what=b.dataset.pro;
  if(!state.set)return;
  if(!proOn())return lockedModal(what);
  if(what==='doctor')openDoctor();else if(what==='booth')openBooth();else if(what==='story')openStory();
});

/* ================= 🩺 Set-Doktor ================= */
function scorer(targets,chap){
  const tr=(a,b,i)=>trans(a,b,targets[i]).total;
  const fit0=t=>100*clamp(1-Math.abs(t.energy-targets[0])/4,0,1);
  const total=seq=>{let s=fit0(seq[0]);for(let i=1;i<seq.length;i++)s+=tr(seq[i-1],seq[i],i);return s/seq.length};
  // Summe der Kanten, die eine Änderung an Position p betrifft
  const local=(seq,ps)=>{let s=0;const seen=new Set();for(const p of ps)for(const q of[p,p+1]){if(q<0||q>=seq.length||seen.has(q))continue;seen.add(q);s+=q===0?fit0(seq[0]):tr(seq[q-1],seq[q],q)}return s};
  return{total,local,chap};
}
function doctorRun(opts){
  const ev=evalSet(),n=ev.tracks.length,S=state.set;
  const targets=ev.targets,before=ev.score;
  // Kapitel: Tracks bleiben in ihrem Kapitel
  const chap=new Array(n).fill(0);
  if(S.chapters&&S.chapters.length>1&&S.chapters.reduce((a,c)=>a+c.n,0)===n)S.chapters.forEach((c,ci)=>{for(let i=c.start;i<c.start+c.n;i++)chap[i]=ci});
  const sc=scorer(targets,chap);
  let seq=ev.tracks.slice();
  const pinned=new Set(S.pins||[]),must=new Set(typeof mustIds==='function'?mustIds(S.gigId):state.must||[]);
  const fixed=i=>(opts.keepEnds&&(i===0||i===n-1))||pinned.has(ev.tracks[i].id); // 📌 bleibt an seinem Platz
  const rnd=mulberry32((opts.seed||1)>>>0);
  let moved=0,replaced=0;
  if(opts.reorder&&n>3){
    // Simulated Annealing mit Tauschen (nur innerhalb eines Kapitels)
    let cur=sc.total(seq),best=seq.slice(),bestV=cur;const iters=Math.min(60000,n*n*40+4000);
    for(let it=0;it<iters;it++){
      const T=6*(1-it/iters)+.05;
      let i=Math.floor(rnd()*n),j=rnd()<.5?i+1:Math.floor(rnd()*n);
      if(j>=n||i===j||fixed(i)||fixed(j)||chap[i]!==chap[j])continue;
      const ps=[i-1,i,j-1,j];const o=sc.local(seq,ps);[seq[i],seq[j]]=[seq[j],seq[i]];const nv=sc.local(seq,ps);
      const d=(nv-o)/n;
      if(d>=0||rnd()<Math.exp(d*n/T)){cur+=d;if(cur>bestV+1e-9){bestV=cur;best=seq.slice()}}else[seq[i],seq[j]]=[seq[j],seq[i]];
    }
    seq=best;
    moved=seq.filter((t,i)=>t.id!==ev.tracks[i].id).length;
  }
  if(opts.replace){
    // Schwache Übergänge: Track an der schwächeren Stelle gegen den besten Kandidaten aus dem Pool tauschen
    const byId=byIdMap(),ban=typeof banned==='function'?banned():new Set(state.ban||[]),pool=(S.pool&&S.pool.length?S.pool:state.tracks.map(t=>t.id)).map(id=>byId.get(id)).filter(t=>t&&t.bpm>0&&!ban.has(t.id));
    for(let pass=0;pass<2;pass++)for(let p=1;p<seq.length;p++){
      if(trans(seq[p-1],seq[p],targets[p]).total>=62)continue;
      const inSet=new Set(seq.map(songKey));let bestGain=4,bestT=null,bestPos=-1;
      for(const pos of[p,p-1]){
        if(fixed(pos)||must.has(seq[pos].id))continue; // ⭐ Must-Plays werden nie ersetzt
        const o=sc.local(seq,[pos-1,pos]),keep=seq[pos];
        for(const c of pool){if(inSet.has(songKey(c)))continue;seq[pos]=c;const g=sc.local(seq,[pos-1,pos])-o;if(g>bestGain){bestGain=g;bestT=c;bestPos=pos}}
        seq[pos]=keep;
      }
      if(bestT){seq[bestPos]=bestT;replaced++}
    }
  }
  const after=sc.total(seq);
  const count=s=>{let k=0,j=0;for(let i=1;i<s.length;i++){const x=trans(s[i-1],s[i],targets[i]);if(x.k.s<.3)k++;if(Math.abs(x.bp.d)>5)j++}return{k,j}};
  return{seq,before,after,moved,replaced,cb:count(ev.tracks),ca:count(seq)};
}
function openDoctor(){
  const n=state.set.ids.length;
  const m=document.createElement('div');m.className='modal';m.id='doctorModal';
  m.innerHTML=`<div class="card" style="max-width:520px"><h2>🩺 Set-Doktor <span class="probadge">PRO</span></h2>
    <p class="sub">Setwerk sucht die beste Reihenfolge für dein Set und ersetzt schwache Übergänge durch passendere Tracks aus deiner Quelle. Die Energiekurve bleibt, Kapitel bleiben getrennt.</p>
    <label class="check"><input type="checkbox" id="drReorder" checked> Reihenfolge optimieren</label>
    <label class="check"><input type="checkbox" id="drReplace" checked> Schwache Übergänge durch bessere Tracks ersetzen</label>
    <label class="check"><input type="checkbox" id="drEnds" checked> Ersten und letzten Track behalten</label>
    <div id="drOut" style="margin-top:12px"></div>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" id="drNo">Abbrechen</button><button class="btn pri" id="drGo">🩺 Set untersuchen</button></div></div>`;
  document.body.appendChild(m);
  let res=null;const close=()=>m.remove();
  m.onclick=e=>{if(e.target===m)close()};
  m.querySelector('#drNo').onclick=close;
  m.querySelector('#drGo').onclick=()=>{
    if(res){ // übernehmen
      pushUndo();state.set.ids=res.seq.map(t=>t.id);
      state.set.pool=[...new Set([...(state.set.pool||[]),...state.set.ids])];
      openAlt=-1;openCoach.clear();save();renderSet();close();
      toast(`🩺 Set-Doktor: Flow-Score ${Math.round(res.before)} → ${Math.round(res.after)} · mit ↶ Rückgängig zurück`);return}
    const out=m.querySelector('#drOut');out.innerHTML='<div class="small muted">⏳ Untersuche …</div>';
    setTimeout(()=>{
      res=doctorRun({reorder:m.querySelector('#drReorder').checked,replace:m.querySelector('#drReplace').checked,keepEnds:m.querySelector('#drEnds').checked,seed:state.set.seed||n});
      const b=Math.round(res.before),a=Math.round(res.after),better=a>b;
      out.innerHTML=better?`<div class="drres"><div class="drsc"><span style="color:${scoreColor(b)}">${b}</span><span class="muted">→</span><b style="color:${scoreColor(a)}">${a}</b></div>
        <div class="small"><div>🔀 <b>${res.moved}</b> Tracks umgestellt</div><div>🔁 <b>${res.replaced}</b> Tracks ersetzt</div>
        <div>🔑 Key-Clashes: ${res.cb.k} → <b>${res.ca.k}</b></div><div>⏱ Große Tempo-Sprünge: ${res.cb.j} → <b>${res.ca.j}</b></div></div></div>`
        :`<div class="hintbox">✅ Dein Set ist schon top – der Set-Doktor hat nichts Besseres gefunden.</div>`;
      const go=m.querySelector('#drGo');if(better){go.textContent='✅ Übernehmen'}else{res=null;go.textContent='🩺 Nochmal untersuchen'}
    },30);
  };
}

/* ================= 🎛️ Booth-Modus ================= */
let BO=null;
function boothTip(a,b,i,targets){
  const x=trans(a,b,targets[i]),t=mixTip(a,b,x),mult=x.bp.hd?(b.bpm>a.bpm?2:.5):1,pct=(a.bpm*mult/b.bpm-1)*100;
  return{x,t,pct};
}
function openBooth(){
  const ev=evalSet();if(!ev||!ev.tracks.length)return;
  BO={ev,i:0,start:0,el:document.createElement('div'),wake:null,timer:null};
  BO.el.className='booth';BO.el.setAttribute('role','dialog');BO.el.setAttribute('aria-label','Booth-Modus');
  document.body.appendChild(BO.el);document.body.style.overflow='hidden';
  try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(_){}
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>{if(BO)BO.wake=w;else w.release()}).catch(()=>{})}catch(_){}
  BO.timer=setInterval(()=>{const c=BO&&BO.el.querySelector('#bClock');if(c)c.textContent=clockTxt();const pl=BO&&BO.el.querySelector('.bplan:not(.bend)');if(pl){const h=planHtml(BO.i);if(pl.outerHTML!==h)pl.outerHTML=h}const be=BO&&BO.el.querySelector('.bend');if(be){const n=BO.ev.tracks.length,h=endHtml(Math.max(0,(n-BO.i)*state.set.ppt));if(be.outerHTML!==h)be.outerHTML=h}},1000);
  drawBooth();
}
function closeBooth(){
  if(!BO)return;clearInterval(BO.timer);try{BO.wake&&BO.wake.release()}catch(_){}
  try{document.fullscreenElement&&document.exitFullscreen()}catch(_){}
  BO.el.remove();BO=null;document.body.style.overflow='';
}
// Zeitplan: mit Set-Beginn zeigt der Booth-Modus die geplante Uhrzeit und ob man im Plan liegt
function planHtml(i){
  const S=state.set,m0=typeof startMin==='function'?startMin(S):null;if(m0==null)return'';
  const plan=m0+i*S.ppt,d=new Date(),now=d.getHours()*60+d.getMinutes();
  let diff=now-plan;diff=((diff+720)%1440+1440)%1440-720; // nächstgelegene Richtung über Mitternacht
  const far=Math.abs(diff)>180,cls=far?'':Math.abs(diff)<=2?'ok':diff>0?'late':'early';
  const txt=far?'':Math.abs(diff)<=2?'✓ im Plan':diff>0?`⏱ ${Math.round(diff)} min hinter Plan`:`⏱ ${Math.round(-diff)} min vor Plan`;
  return`<span class="bplan ${cls}" title="Geplanter Beginn dieses Tracks">🕙 ${clockOf(plan)}${txt?' · '+txt:''}</span>`;
}
// Set-Ende aus dem Live-Assistenten (⏱ „Ende um“): reicht das Set bis zum Schluss?
function endHtml(leftMin){
  const L=state.live;if(!L||!L.end||typeof liveRemain!=='function')return'';const r=liveRemain(L);if(r==null)return'';
  if(r<=0)return`<span class="bplan bend late">🏁 ${esc(L.end)} · Zeit ist um</span>`;
  const d=Math.round(leftMin-r),cls=Math.abs(d)<=5?'ok':d>0?'late':'early';
  const txt=Math.abs(d)<=5?'Set passt':d>0?`Set ${d} min zu lang`:`noch ${-d} min Platz`;
  return`<span class="bplan bend ${cls}" title="Ende um ${esc(L.end)} (im Live-Tab eingestellt)">🏁 ${esc(L.end)} · ${txt}</span>`;
}
function clockTxt(){if(!BO||!BO.start)return'▶ Start';return fmtTime((Date.now()-BO.start)/1000)}
function miniCurve(ev,cur){
  const W=600,H=90,P=8,N=ev.tracks.length,x=i=>P+(N>1?i/(N-1):.5)*(W-2*P),y=e=>H-P-(clamp(e,1,10)-1)/9*(H-2*P);
  const pts=ev.tracks.map((t,i)=>`${x(i).toFixed(1)},${y(t.energy).toFixed(1)}`).join(' ');
  return`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="bcurve"><polyline points="${pts}" fill="none" stroke="#ff5c39" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <line x1="${x(cur)}" x2="${x(cur)}" y1="0" y2="${H}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${x(cur)}" cy="${y(ev.tracks[cur].energy)}" r="6" fill="#fff"/></svg>`;
}
function drawBooth(){
  if(!BO)return;const{ev,i}=BO,n=ev.tracks.length,t=ev.tracks[i],nx=ev.tracks[i+1],S=state.set;
  const left=Math.max(0,(n-i)*S.ppt);
  let next='<div class="bnext"><div class="blab">ALS NÄCHSTES</div><div class="bti2">🏁 Letzter Track – gleich ist Schluss.</div></div>';
  if(nx){const{x,t:tip,pct}=boothTip(t,nx,i+1,ev.targets),sc=Math.round(x.total);
    next=`<div class="bnext"><div class="row" style="justify-content:space-between"><div class="blab">ALS NÄCHSTES</div><span class="bsc" style="background:${scoreColor(sc)}">${sc}</span></div>
      <div class="bti2">${esc(nx.title)}</div><div class="bar2">${esc(nx.artist||'')}</div>
      <div class="bchips"><span>${nx.bpm.toFixed(1)} BPM</span>${keyHtml(nx.key)}<span>⚡ ${nx.energy}</span><span>${esc(x.k.l)}</span></div>
      <div class="btip"><div>🎧 <b>${tip.bars} Takte</b> überblenden · Bass-Swap nach ${tip.bars/2} Takten</div>
      <div>⏱ ${Math.abs(pct)<.3?'Gleiches Tempo – nur Beats übereinanderlegen':`Pitch B: <b>${pct>0?'+':''}${pct.toFixed(1)} %</b>`}${x.bp.hd?' · ½/2×':''}</div>
      <div>${stripTags(tip.keyNote)}</div></div></div>`}
  const later=ev.tracks.slice(i+2,i+5).map((u,k)=>`<div class="blater"><span class="muted">${i+3+k}</span> <b>${esc(u.title)}</b> <span class="muted">· ${Math.round(u.bpm)} · ${esc(u.key||'?')}</span></div>`).join('');
  BO.el.innerHTML=`<div class="btop"><span class="probadge">PRO</span><b class="bset">${esc(setName())}</b><span class="muted">Track ${i+1}/${n} · noch ca. ${fmtDur(left)}</span>${planHtml(i)}${endHtml(left)}
      <span style="flex:1"></span><button class="btn bclock" id="bClock" title="Set-Uhr starten">${clockTxt()}</button><button class="btn" id="bExit" aria-label="Booth-Modus beenden">✕</button></div>
    <div class="bmain"><div class="bnow"><div class="blab">LÄUFT GERADE</div><div class="bti">${esc(t.title)}</div><div class="bar1">${esc(t.artist||'')}</div>
      <div class="bchips big"><span>${t.bpm.toFixed(1)} BPM</span>${keyHtml(t.key)}<span>⚡ ${t.energy}</span>${t.genre?`<span>${esc(t.genre)}</span>`:''}</div>
      ${miniCurve(ev,i)}${later?`<div class="blab" style="margin-top:14px">DANACH</div>${later}`:''}</div>${next}</div>
    <div class="bbot"><button class="btn big" id="bPrev" ${i===0?'disabled':''}>◀ Zurück</button><button class="btn pri big" id="bNext" ${i>=n-1?'disabled':''}>Nächster Track ▶</button></div>
    <div class="small muted bhelp">Leertaste / → = nächster Track · ← = zurück · Esc = beenden · Bildschirm bleibt an</div>`;
}
function boothStep(d){if(!BO)return;const n=BO.ev.tracks.length;BO.i=clamp(BO.i+d,0,n-1);if(d>0&&!BO.start)BO.start=Date.now();drawBooth()}
document.addEventListener('click',e=>{
  if(!BO||!BO.el.contains(e.target))return;
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='bExit')closeBooth();else if(b.id==='bNext')boothStep(1);else if(b.id==='bPrev')boothStep(-1);
  else if(b.id==='bClock'){BO.start=BO.start?0:Date.now();b.textContent=clockTxt()}
});
addEventListener('keydown',e=>{
  if(!BO)return;
  if(e.key==='Escape'){e.preventDefault();closeBooth()}
  else if(e.key==='ArrowRight'||e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();boothStep(1)}
  else if(e.key==='ArrowLeft'){e.preventDefault();boothStep(-1)}
},true);
document.addEventListener('fullscreenchange',()=>{}); // Vollbild verlassen beendet den Modus nicht – ✕ oder Esc

/* ================= 📸 Set-Story ================= */
const CW=1080,CH=1920;
function loadImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
function fitText(g,txt,max){txt=String(txt||'');if(g.measureText(txt).width<=max)return txt;while(txt.length>1&&g.measureText(txt+'…').width>max)txt=txt.slice(0,-1);return txt+'…'}
async function drawStory(cv,opt){
  const ev=evalSet(),S=state.set,b=state.brand,g=cv.getContext('2d');cv.width=CW;cv.height=CH;
  const accent=/^#[0-9a-f]{6}$/i.test(b.color||'')?b.color:'#ff5c39';
  const F=(w,s)=>`${w} ${s}px Inter, -apple-system, "Segoe UI", system-ui, sans-serif`;
  // Hintergrund
  g.fillStyle='#0b0d11';g.fillRect(0,0,CW,CH);
  let rg=g.createRadialGradient(860,260,40,860,260,900);rg.addColorStop(0,accent+'55');rg.addColorStop(1,'#0b0d1100');g.fillStyle=rg;g.fillRect(0,0,CW,CH);
  rg=g.createRadialGradient(160,1700,40,160,1700,800);rg.addColorStop(0,'#ffb23830');rg.addColorStop(1,'#0b0d1100');g.fillStyle=rg;g.fillRect(0,0,CW,CH);
  // Kopf
  const ic=await loadImg('../icons/icon-192.png');if(ic)g.drawImage(ic,80,90,72,72);
  g.fillStyle='#e8ebf2';g.font=F(800,34);g.fillText('Setwerk',170,138);
  g.fillStyle='#9aa2b5';g.font=F(600,28);g.textAlign='right';g.fillText(b.event?fitText(g,b.event,520):new Date().toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'}),CW-80,138);g.textAlign='left';
  // Titel
  g.fillStyle=accent;g.font=F(800,30);g.fillText(L('MEIN SET').toUpperCase(),80,280);
  g.fillStyle='#ffffff';g.font=F(900,96);g.fillText(fitText(g,b.dj||L('Mein Set'),CW-160),80,380);
  g.fillStyle='#c9cfdb';g.font=F(700,44);g.fillText(fitText(g,setName(),CW-160),80,450);
  // Zahlen
  const n=ev.tracks.length,bp=ev.tracks.map(t=>t.bpm),stats=[[String(n),L('Tracks')],[fmtDur(n*S.ppt),L('Spielzeit')],[`${Math.round(Math.min(...bp))}–${Math.round(Math.max(...bp))}`,'BPM'],[String(Math.round(ev.score)),L('Flow-Score')]];
  stats.forEach(([v,l],k)=>{const x=80+k*235;g.fillStyle='#151922';roundRect(g,x,510,215,150,26);g.fill();
    g.fillStyle=k===3?scoreColorHex(ev.score):'#ffffff';g.font=F(900,v.length>6?44:58);g.fillText(v,x+24,590);g.fillStyle='#9aa2b5';g.font=F(600,26);g.fillText(l,x+24,634)});
  // Energiekurve
  const cy=opt.list?720:740,chH=opt.list?360:820,cx=80,cw=CW-160;
  g.fillStyle='#151922';roundRect(g,cx,cy,cw,chH,30);g.fill();
  g.fillStyle='#9aa2b5';g.font=F(700,26);g.fillText(L('ENERGIEKURVE'),cx+34,cy+56);
  const px=i=>cx+50+(n>1?i/(n-1):.5)*(cw-100),py=e=>cy+chH-46-(clamp(e,1,10)-1)/9*(chH-140);
  g.beginPath();ev.tracks.forEach((t,i)=>i?g.lineTo(px(i),py(t.energy)):g.moveTo(px(i),py(t.energy)));
  const lg=g.createLinearGradient(cx,0,cx+cw,0);lg.addColorStop(0,'#ffb238');lg.addColorStop(1,accent);
  g.lineTo(px(n-1),cy+chH-46);g.lineTo(px(0),cy+chH-46);g.closePath();const fg=g.createLinearGradient(0,cy,0,cy+chH);fg.addColorStop(0,accent+'55');fg.addColorStop(1,accent+'05');g.fillStyle=fg;g.fill();
  g.beginPath();ev.tracks.forEach((t,i)=>i?g.lineTo(px(i),py(t.energy)):g.moveTo(px(i),py(t.energy)));g.strokeStyle=lg;g.lineWidth=7;g.lineJoin='round';g.stroke();
  ev.tracks.forEach((t,i)=>{g.beginPath();g.arc(px(i),py(t.energy),n>40?5:9,0,7);g.fillStyle=keyColor(t.key);g.fill();g.lineWidth=3;g.strokeStyle='#0b0d11';g.stroke()});
  // Trackliste
  if(opt.list){
    let y=1160;const fit=Math.floor((CH-210-(y+26))/srow),max=n>fit?fit-1:n,shown=ev.tracks.slice(0,max);
    g.fillStyle='#9aa2b5';g.font=F(700,26);g.fillText(L('TRACKLISTE'),80,y);y+=26;
    shown.forEach((t,i)=>{y+=srow;g.fillStyle='#5c6478';g.font=F(700,28);g.textAlign='right';g.fillText(String(i+1),128,y);g.textAlign='left';
      g.fillStyle='#ffffff';g.font=F(700,30);const ti=fitText(g,t.title,560);g.fillText(ti,150,y);const tw=g.measureText(ti).width;
      g.fillStyle='#9aa2b5';g.font=F(500,28);const room=CW-80-64-24-(150+tw+18);if(room>60&&t.artist)g.fillText(fitText(g,t.artist,room),150+tw+18,y);
      g.font=F(800,24);const kw=64;g.fillStyle=keyColor(t.key);roundRect(g,CW-80-kw,y-27,kw,36,10);g.fill();g.fillStyle='#10131a';g.textAlign='center';g.fillText(t.key||'?',CW-80-kw/2,y-1);g.textAlign='left'});
    if(n>max){y+=srow;g.fillStyle='#9aa2b5';g.font=F(600,28);g.fillText(`+ ${n-max} ${L('weitere Tracks')}`,150,y)}
  }
  // Fuß
  g.fillStyle='#ffffff22';g.fillRect(80,CH-170,CW-160,2);
  g.fillStyle='#9aa2b5';g.font=F(600,28);g.fillText(L('Geplant mit Setwerk'),80,CH-104);
  g.fillStyle=accent;g.font=F(800,30);g.textAlign='right';g.fillText('setwerk-app.de',CW-80,CH-104);g.textAlign='left';
}
const srow=46;
function roundRect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function scoreColorHex(s){return s>=85?'#3ddc97':s>=65?'#ffc857':'#ff5d73'}
function openStory(){
  const m=document.createElement('div');m.className='modal';m.id='storyModal';
  m.innerHTML=`<div class="card storycard"><div class="row" style="justify-content:space-between"><h2 style="margin:0">📸 Set-Story <span class="probadge">PRO</span></h2><button class="btn sm" id="stX" aria-label="Schließen">✕</button></div>
    <p class="sub" style="margin:6px 0 10px">Dein Set als Bild im Story-Format (1080×1920) – für Instagram, TikTok oder WhatsApp. Wird auf deinem Gerät erzeugt.</p>
    <div class="storywrap"><canvas id="stCv" aria-label="Vorschau der Set-Story"></canvas>
    <div class="storyside"><label class="check"><input type="checkbox" id="stList" checked> Trackliste zeigen</label>
      <div class="small muted" style="margin:4px 0 12px">Aus, wenn du deine Track-IDs nicht verraten willst.</div>
      <div class="small muted">DJ-Name, Event und Akzentfarbe kommen aus „Branding für PDF“ unter dem Set.</div>
      <div style="display:grid;gap:8px;margin-top:16px"><button class="btn pri" id="stSave">⬇ Bild speichern</button>${navigator.share?'<button class="btn" id="stShare">📤 Teilen</button>':''}</div></div></div></div>`;
  document.body.appendChild(m);
  const cv=m.querySelector('#stCv'),redraw=()=>drawStory(cv,{list:m.querySelector('#stList').checked});
  redraw();
  const close=()=>m.remove();m.onclick=e=>{if(e.target===m)close()};m.querySelector('#stX').onclick=close;
  m.querySelector('#stList').onchange=redraw;
  const fname=()=>`setwerk-story-${(state.brand.dj||'set').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'set'}.png`;
  const blob=()=>new Promise(r=>cv.toBlob(r,'image/png'));
  m.querySelector('#stSave').onclick=async()=>{download(fname(),await blob(),'image/png');toast('📸 Set-Story gespeichert')};
  const sh=m.querySelector('#stShare');
  if(sh)sh.onclick=async()=>{const f=new File([await blob()],fname(),{type:'image/png'});
    try{if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:setName()});else{download(fname(),f,'image/png');toast('📸 Set-Story gespeichert')}}catch(_){}};
}

/* ================= Einbindung ================= */
const _renderSet=renderSet;
renderSet=function(){const r=_renderSet.apply(this,arguments);try{injectProCard()}catch(_){}return r};
// nach An-/Abmelden Karte aktualisieren (refreshGated ruft renderAll → renderSet)
if(state.set&&$('#result')&&$('#result').innerHTML)injectProCard();
window.SetwerkPro={doctorRun,openDoctor,openBooth,closeBooth,openStory,drawStory,booth:()=>BO&&{i:BO.i,n:BO.ev.tracks.length}};
})();
