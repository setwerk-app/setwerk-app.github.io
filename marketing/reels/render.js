// Setwerk Reels rendern: node marketing/reels/render.js [name …] [--preview 1,3.5,8] [--out DIR]
// Braucht Playwright (Chromium) und ffmpeg. Ergebnis: DIR/<name>.mp4 (1080×1920, 30 fps, ohne Ton).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const DIR=__dirname,args=process.argv.slice(2);
const opt=(k)=>{const i=args.indexOf(k);return i>=0?args.splice(i,2)[1]:null};
const preview=opt('--preview'),out=path.resolve(opt('--out')||path.join(DIR,'video')),FPS=30;
const names=args.length?args:fs.readdirSync(DIR).filter(f=>/^\d.*\.html$/.test(f)).map(f=>f.replace('.html',''));
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch();const p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:2});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  for(const n of names){
    await p.goto('file://'+path.join(DIR,n+'.html'));await p.waitForLoadState('load');await p.evaluate(()=>document.fonts.ready);
    const total=await p.evaluate(()=>TOTAL);
    if(preview){for(const t of preview.split(',')){await p.evaluate(t=>render(+t),t);await p.screenshot({path:path.join(out,`${n}@${t}.png`)})}continue}
    const fr=fs.mkdtempSync(path.join(out,'.frames-'));const N=Math.round(total*FPS);
    for(let i=0;i<N;i++){await p.evaluate(t=>render(t),i/FPS);await p.screenshot({path:path.join(fr,String(i).padStart(5,'0')+'.jpg'),type:'jpeg',quality:92})}
    execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',String(FPS),'-i',path.join(fr,'%05d.jpg'),'-c:v','libx264','-preset','slow','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,n+'.mp4')]);
    fs.rmSync(fr,{recursive:true});console.log('✓',n+'.mp4',total+'s');
  }
  if(errs.length)console.log('Fehler:',errs);await b.close();
})();
