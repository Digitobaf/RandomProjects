/* Automatic console boot; one native Start prompt opens the farm directly. */
(()=>{
 'use strict';
 const nativePlayTitle=playTitle,dayPhase=phaseTo,dayRefresh=refreshStart,display=document.querySelector('.display'),profile=DATA.titleControls;
 let mode='boot',bootStarted=false,bootCompleted=false,titleLaunched=false,audioPending=false,prompt=null;
 const boot=document.createElement('video');boot.id='console-boot';boot.playsInline=true;boot.preload='auto';boot.autoplay=true;boot.setAttribute('aria-label','Original PlayStation boot sequence');boot.style.cssText='position:absolute;inset:0;width:100%;height:100%;opacity:1;transition:none;z-index:3;pointer-events:none;object-fit:contain;background:#000';
 boot.src=URL.createObjectURL(new Blob([decode64(DATA.bootVideo.split(',')[1])],{type:'video/mp4'}));display.append(boot);
 const overlay=document.createElement('canvas');overlay.id='title-controls';overlay.width=320;overlay.height=240;overlay.tabIndex=0;overlay.setAttribute('aria-label','Original PlayStation boot sequence');overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:4;image-rendering:pixelated';display.append(overlay);const ctx=overlay.getContext('2d');ctx.imageSmoothingEnabled=false;
 // Import the recorded game's own prompt, including its original outline.
 async function capturePrompt(){
  const reader=document.createElement('video');reader.muted=true;reader.preload='auto';reader.src=URL.createObjectURL(new Blob([decode64(DATA.titleVideo.split(',')[1])],{type:'video/mp4'}));
  try{const loaded=once(reader,'loadeddata');reader.load();await loaded;const seeked=once(reader,'seeked');reader.currentTime=profile.promptCaptureTime;await seeked;
   const [x,y,w,h]=profile.promptCrop,c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d');q.drawImage(reader,x*2,y*2,w*2,h*2,0,0,w,h);const pixels=q.getImageData(0,0,w,h),p=pixels.data,white=new Uint8Array(w*h);
   for(let i=0;i<white.length;i++){const r=p[i*4],g=p[i*4+1],b=p[i*4+2];white[i]=Math.min(r,g,b)>170&&Math.max(r,g,b)-Math.min(r,g,b)<45?1:0;}
   for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){let near=false;for(let dy=-2;dy<=2&&!near;dy++)for(let dx=-2;dx<=2;dx++){const u=xx+dx,v=yy+dy;if(u>=0&&u<w&&v>=0&&v<h&&white[v*w+u]){near=true;break;}}const i=(yy*w+xx)*4;p[i+3]=near?255:0;}
   q.putImageData(pixels,0,0);prompt=c;
  }finally{URL.revokeObjectURL(reader.src);reader.pause();reader.removeAttribute('src');reader.load();}
 }
 function sync(){
  if(mode==='farm'){start.hidden=false;return;}
  start.hidden=true;start.disabled=mode!=='prompt';start.textContent='Press Start';overlay.setAttribute('role',mode==='prompt'?'button':'img');overlay.setAttribute('aria-disabled',String(mode!=='prompt'));
  document.querySelector('#title').disabled=mode==='boot'||mode==='waiting'||mode==='intro';
  for(const b of document.querySelectorAll('nav button'))if(['Diary','Export diary'].includes(b.textContent))b.hidden=true;
  overlay.hidden=false;boot.muted=muted||!bootSoundUnlocked;
 }
 let bootSoundUnlocked=false;
 function resumeTitleSound(){
  if(!audioPending||mode==='farm'||!titlePlayback||engine?.ctx?.state!=='running')return;
  audioPending=false;stopTitleMusic();engine.title(titleBytes).then(buffer=>{if(mode==='farm')return;titleMusic=engine.ctx.createBufferSource();titleMusic.buffer=buffer;titleMusic.loop=true;titleMusic.loopStart=titleProfile.loopStart;titleMusic.loopEnd=titleProfile.loopEnd;titleMusic.connect(engine.gain);titleMusic.start(0,video.currentTime);});
 }
 function unlock(){
  bootSoundUnlocked=true;boot.muted=muted;sound();engine?.ctx?.resume().then(resumeTitleSound).catch(()=>{});
 }
 document.addEventListener('pointerdown',unlock,{capture:true});document.addEventListener('keydown',unlock,{capture:true});
 async function title(){
  mode='waiting';sync();while(mediaWaiting()||!prompt)await new Promise(requestAnimationFrame);
  boot.hidden=true;mode='intro';titleSeen=titleLaunched;titleLaunched=true;titleProfile={...titleProfile,videoLoopStart:profile.backgroundLoopStart,videoLoopEnd:profile.backgroundLoopEnd};
  await nativePlayTitle();if(engine?.ctx?.state!=='running'){stopTitleMusic();audioPending=true;}sync();setHelp('The original title introduction is playing.');
 }
 async function power(){
  if(bootStarted)return;bootStarted=true;boot.currentTime=0;boot.volume=.5;boot.hidden=false;
  // Browsers may require the first user gesture for audio, never for the boot.
  boot.muted=muted;try{await boot.play();bootSoundUnlocked=true;}catch{boot.muted=true;await boot.play();}sync();
 }
 boot.onended=()=>{bootCompleted=true;title();};
 function activate(){
  if(mode!=='prompt')return;unlock();engine?.play('menu_select',.4);mode='farm';audioPending=false;overlay.hidden=true;boot.hidden=true;boot.pause();
  for(const b of document.querySelectorAll('nav button'))b.hidden=false;document.querySelector('#title').disabled=false;start.hidden=false;
  enterFarm();canvas.focus();
 }
 playTitle=activate;
 phaseTo=function(value){dayPhase(value);if(value==='title'&&mode==='farm'){mode='waiting';overlay.hidden=false;title();}else if(value==='farm'){mode='farm';overlay.hidden=true;boot.pause();boot.hidden=true;start.hidden=false;}};
 refreshStart=function(){dayRefresh();sync();};start.onclick=()=>phase==='title'?activate():logJoy();video.onclick=activate;overlay.onclick=activate;
 document.addEventListener('keydown',e=>{if(mode==='farm'||e.isComposing)return;if(['Enter',' ','ArrowUp','ArrowDown','Escape'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();if(e.key==='Enter'||e.key===' ')activate();}},true);
 function paint(now){
  if(mode!=='farm'){
   ctx.clearRect(0,0,320,240);
   if(mode==='waiting'){ctx.fillStyle='#000';ctx.fillRect(0,0,320,240);}
   if(mode==='intro'&&titlePlayback&&video.currentTime>=profile.readyAt){mode='prompt';overlay.setAttribute('aria-label','Press Start to enter the farm');setHelp('Press Start or Enter to enter the farm.');}
   if(mode==='prompt'&&prompt&&Math.floor(now/650)%2===0)ctx.drawImage(prompt,78,151);
   sync();
  }
  requestAnimationFrame(paint);
 }
 window.FarmStartup={status:()=>({mode,bootStarted,bootCompleted,bootTime:boot.currentTime,bootDuration:boot.duration,interactiveMenu:false,directStart:true,nativePrompt:!!prompt,titleReady:mode==='prompt',audioNeedsGesture:audioPending||(!bootSoundUnlocked&&mode==='boot')}),activate};
 capturePrompt().catch(e=>setHelp('The original title prompt could not load: '+e.message));requestAnimationFrame(paint);sync();boot.load();power().catch(e=>setHelp('The console boot could not play: '+e.message));
})();
