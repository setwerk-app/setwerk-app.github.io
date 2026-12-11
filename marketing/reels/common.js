/* Setwerk Reels – Hilfsfunktionen. Jede Szene ist deterministisch: render(t) setzt den Zustand für Sekunde t.
   Rendern: node marketing/reels/render.js (Bilder per Playwright, Video per ffmpeg). */
const $=id=>document.getElementById(id);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=x=>1-Math.pow(1-clamp(x),3);
const inout=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const back=x=>{x=clamp(x);const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const KEYCOL={1:'#3ee0b5',2:'#5be37c',3:'#4ea9ec',4:'#7a8cf0',5:'#a37bf2',6:'#d27be8',7:'#f57fb6',8:'#f06d6d',9:'#f59a5a',10:'#f5c451',11:'#b9e35a',12:'#7be36e'};
const keyHtml=k=>`<span class="key" style="background:${KEYCOL[parseInt(k)]}">${k}</span>`;
// Szene sichtbar zwischen a und b (Sekunden), gibt lokale Zeit zurück
function scene(id,a,b,t,fade=.3){const o=t<a||t>b?0:Math.min(clamp((t-a)/fade),clamp((b-t)/fade));const el=$(id);el.style.opacity=o;el.style.visibility=o>0?'visible':'hidden';return t-a}
function appear(id,t0,lt,dy=26,dur=.5){const e=ease((lt-t0)/dur),el=typeof id==='string'?$(id):id;el.style.opacity=e;el.style.transform=`translateY(${(1-e)*dy}px)`;return e}
function slide(id,t0,lt,dx=-60,dur=.55){const e=ease((lt-t0)/dur),el=typeof id==='string'?$(id):id;el.style.opacity=e;el.style.transform=`translateX(${(1-e)*dx}px)`;return e}
function pop(id,t0,lt,dur=.45){const e=back((lt-t0)/dur),el=typeof id==='string'?$(id):id;el.style.opacity=clamp((lt-t0)/.18);el.style.transform=`scale(${.5+.5*e})`;return e}
function count(lt,t0,dur,to){return Math.round(to*inout((lt-t0)/dur))}
// Kopf, Fortschritt, Hintergrund + Abschluss-Szene (CTA), überall gleich
function chrome(){
  const s=$('s');
  s.insertAdjacentHTML('afterbegin','<div class="bg" id="bg"></div><div class="grid"></div><div class="hdr"><img src="../../icons/icon-192.png"><b>Setwerk</b><span>setwerk-app.de</span></div><div class="prog"><i id="prog"></i></div>');
  s.insertAdjacentHTML('beforeend',`<div class="l" id="CTA" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px">
    <img id="ctaIc" src="../../icons/icon-512.png" style="width:120px;height:120px;filter:drop-shadow(0 18px 46px #ff5c3999)">
    <h1 style="font-size:60px;margin-top:20px">Setwerk</h1>
    <div class="sub" id="ctaLine" style="font-size:21px;margin:10px 0 18px;max-width:440px"></div>
    <div id="ctaChips"><span class="chip">Mac</span><span class="chip">Windows</span><span class="chip">Web</span><span class="chip">iPhone</span></div>
    <div style="margin-top:28px" id="ctaBtn"><span class="cta">Kostenlos · Link in Bio</span></div>
    <div style="margin-top:16px;color:#ffb238;font-weight:800;font-size:20px" id="ctaUrl">setwerk-app.de</div></div>`);
}
function renderChrome(t,total){
  $('prog').style.width=(t/total*100)+'%';
  $('bg').style.transform=`translate(${Math.sin(t*.4)*30}px,${Math.cos(t*.3)*24}px)`;
}
function renderCta(t,a,total,line){
  const lt=scene('CTA',a,total+1,t);if(lt<0)return;
  $('ctaLine').textContent=line;
  pop('ctaIc',0,lt,.6);appear('ctaLine',.25,lt);appear('ctaChips',.45,lt);
  const e=pop('ctaBtn',.7,lt);if(lt>1.3)$('ctaBtn').style.transform=`scale(${1+.035*Math.sin((lt-1.3)*6)})`;
  appear('ctaUrl',.9,lt);
}
window.addEventListener('load',()=>{if(window.render)render(+(new URLSearchParams(location.search).get('t')||0))});
