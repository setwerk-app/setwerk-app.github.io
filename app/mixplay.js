/* Setwerk – Mix-Vorschau: das ganze Set am Stück anhören, so wie Setwerk es plant.
   Jeder Übergang folgt dem Mix-Coach: Track B startet tempo-angepasst, Lautstärke kommt rein,
   Bass-Swap in der Mitte, Track A geht raus. Danach pitcht B langsam auf sein Originaltempo zurück.
   Modus (Knopf rechts im Player): „Ganzer Song“ = jeder Track bis zum Outro, „Vorschau“ = ca. 45 s pro Track.
   Spielt nur die eigenen Dateien aus dem verbundenen Musikordner – alles lokal im Browser. */
(()=>{
const QUICK_BODY=45;           // Sekunden pro Track in der Vorschau (zusätzlich zur Blende)
const RATE_MIN=.8,RATE_MAX=1.25;
let M=null,ctx=null;

const fmt=s=>{s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

function deck(t,rate){
  ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
  const el=new Audio(URL.createObjectURL(fileFor(t)));el.preservesPitch=true;el.playbackRate=rate;
  const src=ctx.createMediaElementSource(el),low=ctx.createBiquadFilter(),g=ctx.createGain();
  low.type='lowshelf';low.frequency.value=200;src.connect(low).connect(g).connect(ctx.destination);
  return{t,el,low,g,rate,target:rate,ready:new Promise(r=>{if(el.readyState>=1)r();else{el.onloadedmetadata=r;el.onerror=r}})};
}
function freeDeck(d){if(!d)return;try{d.el.pause();URL.revokeObjectURL(d.el.src)}catch(_){}}

// Übergang k → k+1 (Indizes in M.list)
function tip(k){const a=M.list[k].t,b=M.list[k+1].t,x=trans(a,b,b.energy);return{x,t:mixTip(a,b,x)}}
// Wann (in Sekunden Track-Zeit von A) startet B?
function outPoint(k){
  const d=M.cur,dur=d.el.duration||0;if(k>=M.list.length-1)return Infinity;
  const {t}=tip(k),bar=240/d.t.bpm,blend=Math.min(t.secs,M.full?64:24);
  const outro=Math.max(0,dur-blend-bar*4),solo=(M.bodyStart||0)+16*bar; // jeder Track läuft mindestens 16 Takte allein
  if(M.full)return Math.max(outro,Math.min(solo,dur-bar*4));
  return Math.max(Math.min(outro,(M.bodyStart||0)+QUICK_BODY),Math.min(solo,dur-bar*4));
}

async function startTransition(){
  const k=M.k;if(k>=M.list.length-1||M.blend)return;
  const a=M.cur,{x,t}=tip(k),b=M.list[k+1].t;
  const effA=a.t.bpm*a.el.playbackRate,mult=x.bp.hd?(b.bpm>a.t.bpm?2:.5):1;
  const rate=Math.min(RATE_MAX,Math.max(RATE_MIN,effA*mult/b.bpm));
  const B=deck(b,rate);await B.ready;if(!M||M.stopped){freeDeck(B);return}
  const blend=Math.min(t.secs/rate,M.full?64:24),now=ctx.currentTime+.05;
  B.g.gain.setValueAtTime(0,now);B.low.gain.setValueAtTime(-40,now);
  B.g.gain.linearRampToValueAtTime(1,now+blend*.35);
  a.low.gain.setValueAtTime(0,now+blend*.5-.05);a.low.gain.linearRampToValueAtTime(-40,now+blend*.5+.05);
  B.low.gain.setValueAtTime(-40,now+blend*.5-.05);B.low.gain.linearRampToValueAtTime(0,now+blend*.5+.05);
  a.g.gain.setValueAtTime(a.g.gain.value,now+blend*.75);a.g.gain.linearRampToValueAtTime(0,now+blend);
  B.el.currentTime=0;B.el.play().catch(()=>{});
  M.blend={B,start:performance.now(),secs:blend,swapDone:false,label:`${t.bars} Takte`};
  ui();
}
function finishTransition(){
  const bl=M.blend;freeDeck(M.cur);M.cur=bl.B;M.blend=null;M.k++;
  M.bodyStart=M.cur.el.currentTime;M.cur.target=1;M.cur.rampFrom=M.cur.el.playbackRate;M.cur.rampStart=performance.now();
  markPlaying(M.cur.t.id);ui();
}
function tick(){
  if(!M||M.paused)return;
  const d=M.cur;
  // nach dem Übergang langsam aufs Originaltempo zurück (über ca. 16 Takte)
  if(d.rampStart&&d.el.playbackRate!==1){
    const dur=16*240/d.t.bpm*1000,p=Math.min(1,(performance.now()-d.rampStart)/dur);
    d.el.playbackRate=d.rampFrom+(1-d.rampFrom)*p;if(p>=1){d.el.playbackRate=1;d.rampStart=0}
  }
  if(M.blend){
    const p=(performance.now()-M.blend.start)/1000/M.blend.secs;
    if(p>=.5&&!M.blend.swapDone){M.blend.swapDone=true;ui()}
    if(p>=1)finishTransition();
  }else if(d.el.currentTime>=outPoint(M.k)||(d.el.ended&&M.k<M.list.length-1))startTransition();
  else if(d.el.ended||(!M.full&&M.k===M.list.length-1&&d.el.currentTime>=(M.bodyStart||0)+QUICK_BODY+20))return endMix();
  if(performance.now()-(M.lastUi||0)>400)ui();
}
function ui(){
  if(!M)return;M.lastUi=performance.now();
  const d=M.cur,n=M.list.length,next=M.list[M.k+1];
  $('#pTitle').textContent=`🎧 ${d.t.title}`;
  let sub=`Mix-Vorschau · ${M.k+1}/${n} · ${d.t.artist||''}`;
  if(M.blend)sub=`Übergang → ${next?next.t.title:''} · ${M.blend.swapDone?'Bass getauscht':'Bass-Swap kommt'} · ${M.blend.label}`;
  else if(next){const left=(outPoint(M.k)-d.el.currentTime)/d.el.playbackRate;if(isFinite(left))sub+=` · nächster Übergang in ${fmt(left)}`}
  $('#pSub').textContent=sub;
  $('#pPlay').textContent=M.paused?'▶':'⏸';
  const dur=d.el.duration||0;$('#pCur').textContent=fmt(d.el.currentTime);$('#pDur').textContent=fmt(dur);
  $('#pSeek').value=dur?Math.round(d.el.currentTime/dur*1000):0;
  $('#pPrev').disabled=true;$('#pNext').disabled=M.k>=n-1;
}
function endMix(){stopMix();toast('🎧 Mix-Vorschau zu Ende')}
function stopMix(){
  if(!M)return;M.stopped=true;clearInterval(M.timer);freeDeck(M.cur);if(M.blend)freeDeck(M.blend.B);
  M=null;markPlaying(null);$('#player').hidden=true;$('#player').classList.remove('mixing');
}
function pauseMix(){
  if(!M)return;M.paused=!M.paused;
  const els=[M.cur.el].concat(M.blend?[M.blend.B.el]:[]);
  if(M.paused){els.forEach(e=>e.pause());ctx&&ctx.suspend();M.pausedAt=performance.now()}
  else{ctx&&ctx.resume();els.forEach(e=>e.play().catch(()=>{}));const dt=performance.now()-M.pausedAt;if(M.blend)M.blend.start+=dt;if(M.cur.rampStart)M.cur.rampStart+=dt}
  ui();
}
function skip(){if(!M||M.blend)return;startTransition()}

async function playMix(from=0){
  if(!state.set)return;
  const all=state.set.ids.map(id=>state.tracks.find(t=>t.id===id)).filter(Boolean);
  const list=all.slice(from).filter(t=>fileFor(t)&&t.bpm>0).map(t=>({t}));
  if(!list.length)return notConnected(null,true);
  const missing=all.slice(from).length-list.length;
  // laufende Wiedergabe beenden
  try{$('#pAudio').pause()}catch(_){}stopBlend();stopMix();
  ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')await ctx.resume();
  M={list,k:0,full:(typeof PL!=='undefined'?PL.mode:'preview')==='full',paused:false};
  const d=deck(list[0].t,1);await d.ready;if(!M){freeDeck(d);return}
  d.g.gain.value=1;d.low.gain.value=0;
  // Vorschau: nicht mit dem Intro anfangen, sondern kurz davor in den Track einsteigen
  if(!M.full&&d.el.duration>120)d.el.currentTime=Math.min(d.el.duration*.25,60);
  M.cur=d;M.bodyStart=d.el.currentTime;
  d.el.play().catch(()=>{});
  $('#player').hidden=false;$('#player').classList.add('mixing');
  markPlaying(d.t.id);
  M.timer=setInterval(tick,100);ui();
  const total=list.reduce((a,x)=>a+(M.full?(x.t.dur||300):QUICK_BODY+15),0);
  toast(`🎧 Mix-Vorschau: ${list.length} Tracks · ca. ${Math.round(total/60)} min${missing?` · ${missing} ohne Datei übersprungen`:''}`);
}

// Player-Knöpfe übernehmen, solange der Mix läuft
$('#player').addEventListener('click',e=>{
  if(!M)return;const b=e.target.closest('button');if(!b)return;
  if(b.id==='pPlay'){e.stopPropagation();pauseMix()}
  else if(b.id==='pNext'){e.stopPropagation();skip()}
  else if(b.id==='pPrev'){e.stopPropagation()}
  else if(b.id==='pClose'){e.stopPropagation();stopMix()}
  else if(b.id==='pMode'){e.stopPropagation();toast('Modus gilt ab der nächsten Mix-Vorschau')}
},true);
$('#pSeek').addEventListener('input',e=>{if(M){e.stopImmediatePropagation();ui()}},true);
$('#pSeek').addEventListener('change',e=>{if(M){e.stopImmediatePropagation();ui()}},true);
addEventListener('keydown',e=>{
  if(!M||e.code!=='Space'||/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName))return;
  e.preventDefault();e.stopImmediatePropagation();pauseMix();
},true);
// normale Wiedergabe oder Übergang anhören beendet die Mix-Vorschau
const _plLoad=plLoad;plLoad=function(){stopMix();return _plLoad.apply(this,arguments)};
const _pbp=playBlendPair;playBlendPair=function(){stopMix();return _pbp.apply(this,arguments)};

window.playMix=playMix;window.stopMix=stopMix;
window.SetwerkMix={state:()=>M&&{k:M.k,n:M.list.length,blend:!!M.blend,swap:!!(M.blend&&M.blend.swapDone),paused:M.paused,full:M.full,rate:M.cur.el.playbackRate,time:M.cur.el.currentTime,title:M.cur.t.title},skip};
})();
