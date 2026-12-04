/* Setwerk – Umzug auf die eigene Adresse (setwerk-app.github.io → setwerk-app.de)
   Der Browser speichert Bibliothek, Sets und Gigs getrennt pro Adresse. Damit beim Umzug nichts verloren geht,
   reicht die alte Adresse die Daten direkt im Browser an die neue weiter (window.postMessage zwischen zwei
   Fenstern auf demselben Gerät). Nichts geht über einen Server, nichts wird hochgeladen.

   Alte Adresse (Absender): Hinweis „Setwerk ist umgezogen“ + Knopf „Daten mitnehmen“ → öffnet die neue Adresse.
     Nach dem Umschalten leitet GitHub die alte Adresse um; der Service Worker (sw.js) zeigt dann trotzdem die
     gespeicherte App an, damit die Daten noch abholbar sind.
   Neue Adresse (Empfänger): bei leerer Bibliothek Hinweis „Daten von der alten Adresse holen“ → öffnet kurz die
     alte Adresse, die die Daten zurückschickt. Vor dem Übernehmen kommt dieselbe Vorschau wie beim Wiederherstellen.
   In der Mac-/Windows-App (eigene Adresse) passiert hier nichts. */
(()=>{
const OLD='https://setwerk-app.github.io',NEW='https://setwerk-app.de';
const here=location.origin,isOld=here===OLD,isNew=here===NEW||here==='https://www.setwerk-app.de';
if(!isOld&&!isNew)return;
const q=new URLSearchParams(location.search).get('umzug');
const ls={get:k=>{try{return localStorage.getItem(k)}catch(_){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(_){}}};
const hasData=()=>{try{return(JSON.parse(ls.get('setwerk.v1')||'{}').tracks||[]).length>0}catch(_){return false}};

function banner(html){
  let b=$('#umzugBox');if(!b){b=document.createElement('div');b.id='umzugBox';b.className='card';b.setAttribute('role','status');
    b.style.cssText='margin-bottom:14px;border-color:#ffb23888;background:#ffb23812';$('#main').prepend(b)}
  b.innerHTML=html;return b;
}

// ---------- alte Adresse: Daten abgeben ----------
if(isOld){
  let sent=false;
  addEventListener('message',e=>{
    if(e.origin!==NEW||!e.data||e.data.type!=='setwerk-umzug-ready'||!e.source)return;
    e.source.postMessage({type:'setwerk-umzug-data',backup:window.setwerkBackupData()},NEW);
    if(!sent){sent=true;ls.set('setwerk.umzugSent',new Date().toISOString());if(q!=='send')showOld()}
  });
  if(q==='send'){ // von der neuen Adresse kurz geöffnet: nur Daten schicken, dann schließen
    banner(`<h3>📦 Daten werden übertragen …</h3><div class="small muted">Dieses Fenster schließt sich gleich von selbst.</div>`);
    addEventListener('message',e=>{if(e.origin===NEW&&e.data&&e.data.type==='setwerk-umzug-done')setTimeout(()=>close(),300)});
  }
  function showOld(){
    const done=ls.get('setwerk.umzugSent');
    banner(`<div class="row" style="justify-content:space-between"><div style="flex:1;min-width:220px">
      <h3 style="margin-bottom:2px">🏠 Setwerk ist umgezogen: <b>setwerk-app.de</b></h3>
      <div class="small muted">${done?'✅ Deine Daten sind übertragen. Öffne Setwerk ab jetzt unter der neuen Adresse.':'Nimm deine Bibliothek, Sets und Gigs mit einem Klick mit. Die Daten gehen direkt in deinem Browser rüber, nichts wird hochgeladen.'}</div></div>
      <button class="btn sm pri" id="umzugGo">${done?'Zu setwerk-app.de':'📦 Daten mitnehmen'}</button></div>`);
    // window.open statt Link: nur so kann die neue Adresse dieses Fenster nach den Daten fragen
    $('#umzugGo').onclick=()=>open(NEW+'/app/?umzug=1','_blank');
  }
  // Hinweis erst zeigen, wenn GitHub die alte Adresse wirklich umleitet (vorher bleibt alles wie gehabt).
  // Geprüft wird nur die eigene Adresse – keine Anfrage an fremde Server.
  if(q!=='send')fetch('version.json?umzug-check',{cache:'no-store',redirect:'manual'}).then(r=>{if(r.type==='opaqueredirect'||(r.status>=300&&r.status<400))showOld()}).catch(()=>{});
}

// ---------- neue Adresse: Daten annehmen ----------
if(isNew){
  let peer=null,timer=null,got=false;
  function listen(onTimeout){
    clearInterval(timer);let n=0;
    timer=setInterval(()=>{
      if(got||!peer||peer.closed||++n>40){clearInterval(timer);if(!got)onTimeout&&onTimeout();return}
      try{peer.postMessage({type:'setwerk-umzug-ready'},OLD)}catch(_){}
    },400);
  }
  addEventListener('message',e=>{
    if(e.origin!==OLD||!e.data||e.data.type!=='setwerk-umzug-data'||got)return;
    const b=e.data.backup;if(!b||b.setwerk!=='backup'||!b.data)return;
    got=true;clearInterval(timer);try{e.source.postMessage({type:'setwerk-umzug-done'},OLD)}catch(_){}
    ls.set('setwerk.umzugHidden','1');try{history.replaceState(null,'',location.pathname+location.hash)}catch(_){}
    const box=$('#umzugBox');if(box)box.remove();
    window.setwerkShowRestore(b,'📦 Daten von der alten Adresse übernehmen?');
  });
  if(q==='send'){close();return} // ohne alte Daten landet die Umleitung hier – Fenster einfach zu
  if(q==='1'&&opener){peer=opener;listen()}
  else if(!hasData()&&!ls.get('setwerk.umzugHidden')){
    const b=banner(`<div class="row" style="justify-content:space-between"><div style="flex:1;min-width:220px">
      <h3 style="margin-bottom:2px">📦 Schon mal Setwerk benutzt?</h3>
      <div class="small muted">Setwerk hat jetzt eine eigene Adresse. Wenn du es vorher unter setwerk-app.github.io benutzt hast, hol deine Bibliothek, Sets und Gigs mit einem Klick hierher.</div>
      <div class="small muted" id="umzugMsg" style="margin-top:4px"></div></div>
      <div class="row"><button class="btn sm pri" id="umzugGet">📦 Daten holen</button><button class="btn sm" id="umzugNo">Nein danke</button></div></div>`);
    b.querySelector('#umzugNo').onclick=()=>{ls.set('setwerk.umzugHidden','1');b.remove()};
    b.querySelector('#umzugGet').onclick=()=>{
      peer=open(OLD+'/app/?umzug=send','setwerk-umzug','width=460,height=420');
      const msg=b.querySelector('#umzugMsg');msg.textContent='Verbinde mit der alten Adresse …';
      listen(()=>{msg.textContent='Keine alten Daten gefunden. Falls du eine Sicherungsdatei hast: Bibliothek → Daten sichern → Wiederherstellen.';try{peer&&peer.close()}catch(_){}});
    };
  }
}
})();
