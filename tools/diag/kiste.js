// Diagnose: verbindet sich per CDP mit der laufenden Windows-App (WebView2) und öffnet die Live-Kiste
const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path');const out=process.argv[2];const log=[];const L=(...a)=>{const s=a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ');log.push(s);console.log(s)};
(async()=>{try{
  const b=await chromium.connectOverCDP('http://127.0.0.1:9222');const ctx=b.contexts()[0];
  const p=ctx.pages().find(x=>/setwerk\.app/.test(x.url()))||ctx.pages()[0];L('page',p.url());
  p.on('console',m=>L('console',m.type(),m.text()));p.on('pageerror',e=>L('pageerror',e.message));
  p.on('requestfailed',r=>L('requestfailed',r.url(),r.failure()&&r.failure().errorText));p.on('response',r=>{if(r.status()>=400)L('http',r.status(),r.url())});
  L('info',await p.evaluate(()=>({web:window.SETWERK_WEB||null,app:typeof APP_VERSION!=='undefined'&&APP_VERSION,native:window.__SETWERK_NATIVE__,proto:location.protocol,host:location.host,kiste:!!document.querySelector('nav button[data-tab=kiste]')})));
  await p.evaluate(()=>{try{localStorage.setItem('sb-diag-auth-token',JSON.stringify({user:{email:'diag@test.de'}}))}catch(e){}document.querySelectorAll('.modal:not([id])').forEach(m=>m.remove());acct.ready=true;acct.user={email:'diag@test.de'};goTab('kiste')});
  await p.waitForTimeout(800);L('kiste-html',await p.evaluate(()=>document.querySelector('#kiste').innerText.slice(0,300)));
  await p.screenshot({path:path.join(out,'1-tab.png')});
  const has=await p.$('#kOpen');L('kOpen',!!has);if(has){await p.click('#kOpen');await p.waitForTimeout(6000)}
  L('iframe',await p.evaluate(()=>{const f=document.querySelector('iframe[title="Live-Kiste"]');return f?{src:f.src}:null}));
  for(const f of p.frames()){L('frame',f.url());if(/live-kiste/.test(f.url())){try{L('frame-state',await f.evaluate(()=>({title:document.title,gate:document.getElementById('gate')?.hidden,box:document.getElementById('box')?!document.getElementById('box').inert:null,body:document.body.innerText.slice(0,200)})))}catch(e){L('frame-eval-error',e.message)}}}
  await p.screenshot({path:path.join(out,'2-open.png')});
}catch(e){L('FEHLER',e.stack||e.message)}fs.writeFileSync(path.join(out,'log.txt'),log.join('\n'));process.exit(0)})();
