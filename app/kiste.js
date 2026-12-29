/* Setwerk – Live-Kiste: eigene Groovebox-App (Ordner /live-kiste/), nur mit Setwerk-Konto.
   Läuft als Vollbild-Fenster in Setwerk und nutzt dieselbe Anmeldung – im Browser und in der Mac-/Windows-App. */
(()=>{
  const nav=$('header nav'),HERE=/^(https?|setwerk):$/.test(location.protocol); // Website und Desktop-App (die Live-Kiste steckt seit Web-Version 33 mit in der App)
  const b=document.createElement('button');b.dataset.tab='kiste';b.textContent='Live-Kiste';$('nav button[data-tab="school"]').before(b);
  const s=document.createElement('section');s.className='tab';s.id='tab-kiste';s.innerHTML='<div id="kiste"></div>';$('main').appendChild(s);
  if(typeof tabsInit==='function')tabsInit();
  const art='<div aria-hidden="true" style="display:grid;grid-template-columns:repeat(8,1fr);gap:7px;max-width:420px;margin:0 auto 22px">'+[...'r..go..gr..gy..g'].map(c=>`<i style="aspect-ratio:1;border-radius:7px;background:${{r:'#ff5a3c',o:'#ff9d2e',y:'#ffe04a',g:'#7ef0c0','.':'var(--line)'}[c]}"></i>`).join('')+'</div>';
  function renderKiste(){
    const box=$('#kiste'),g=loginGate();
    if(g==='loading'){box.innerHTML=loadingHtml();return}
    const btn=g?'<button class="btn pri big" style="max-width:320px" data-login="1">👤 Anmelden oder registrieren</button>'
      :HERE?'<button class="btn pri big" style="max-width:320px" id="kOpen">Live-Kiste öffnen</button>'
      :`<a class="btn pri big" style="max-width:320px;display:inline-block;text-decoration:none" href="${SITE_URL}live-kiste/" target="_blank">Live-Kiste im Browser öffnen</a>`;
    box.innerHTML=`<div class="card" style="max-width:680px;margin:32px auto;text-align:center;padding:36px 26px">${art}<h2 style="font-size:26px;margin:0 0 8px">${g?'Melde dich an, um die Live-Kiste zu nutzen':'Live-Kiste'}</h2>
      <p class="sub" style="font-size:16px">Eine Techno-Groovebox im Browser: Beats bauen, eigene Songs und Vocals drüberlegen, mit Effekten und Drops live spielen.</p>
      <div style="margin-top:18px">${btn}</div><p class="small muted" style="margin:16px 0 0">Kostenlos mit deinem Setwerk-Konto. Am besten auf einem Tablet im Querformat. Songs und Beats bleiben nur auf deinem Gerät.</p></div>`;
  }
  let win=null;
  function openKiste(){
    if(win)return;if(typeof stopBlend==='function')stopBlend();if(typeof pAudio!=='undefined')pAudio.pause();
    win=document.createElement('div');win.style.cssText='position:fixed;inset:0;z-index:9999;background:#0d0d0e';
    win.innerHTML='<iframe src="../live-kiste/index.html" title="Live-Kiste" allow="autoplay; screen-wake-lock" style="width:100%;height:100%;border:0;display:block"></iframe>';
    document.body.appendChild(win);document.documentElement.style.overflow='hidden';win.firstChild.focus();
  }
  function closeKiste(){if(!win)return;win.remove();win=null;document.documentElement.style.overflow='';renderKiste();const o=$('#kOpen');if(o)o.focus()}
  addEventListener('message',e=>{if(e.data==='kiste-zu'&&win&&e.source===win.firstChild.contentWindow)closeKiste()}); // Quelle statt Origin prüfen: klappt auch mit setwerk:// in der Mac-App
  $('#kiste').addEventListener('click',e=>{if(e.target.closest('#kOpen'))openKiste()});
  const _onTab=onTab;onTab=function(t){_onTab(t);if(t==='kiste')renderKiste()};
  const _gated=refreshGated;refreshGated=async function(){await _gated();if($('nav button.on')?.dataset.tab==='kiste')renderKiste()};
  const _home=renderHome;renderHome=function(){_home();const a=$('#home .action[data-go="gigs"]');if(!a)return;const n=document.createElement('button');n.className='action';n.dataset.go='kiste';n.innerHTML='<div class="ic">🥁</div><b>Live-Kiste</b><span>Beats bauen und live spielen</span>';a.after(n)};
  renderHome();if(location.hash==='#kiste')goTab('kiste');
})();
