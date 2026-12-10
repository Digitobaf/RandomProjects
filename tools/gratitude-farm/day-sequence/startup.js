/* Original console boot, followed by a live title menu over the recorded title. */
(()=>{
 'use strict';
 const nativePlayTitle=playTitle,dayPhase=phaseTo,dayRefresh=refreshStart,display=document.querySelector('.display');
 let mode='power',selection=1,bootStarted=false,bootCompleted=false,titleLaunched=false,menuFont=null;
 const boot=document.createElement('video');boot.id='console-boot';boot.playsInline=true;boot.preload='auto';boot.hidden=true;boot.setAttribute('aria-label','Original PlayStation boot sequence');boot.style.cssText='position:absolute;inset:0;width:100%;height:100%;opacity:1;transition:none;z-index:3;pointer-events:none;object-fit:contain';
 boot.src=URL.createObjectURL(new Blob([decode64(DATA.bootVideo.split(',')[1])],{type:'video/mp4'}));display.append(boot);boot.load();
 const overlay=document.createElement('canvas');overlay.id='title-controls';overlay.width=W;overlay.height=H;overlay.tabIndex=0;overlay.setAttribute('aria-label','Press Enter to power on');overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:4;image-rendering:pixelated';display.append(overlay);const ctx=overlay.getContext('2d');ctx.imageSmoothingEnabled=false;
 const menu=document.createElement('div');menu.setAttribute('role','menu');menu.setAttribute('aria-label','Harvest Moon title menu');menu.style.cssText='position:absolute;inset:0;z-index:5;pointer-events:none';display.append(menu);
 const items=['New Game','Continue'].map((label,i)=>{const b=document.createElement('button');b.textContent=label;b.setAttribute('role','menuitem');b.style.cssText='position:absolute;left:32%;top:'+(65+i*8)+'%;width:43%;height:8%;opacity:0;pointer-events:auto;padding:0;border:0';b.onpointerenter=()=>{if(mode==='menu'&&selection!==i){selection=i;engine?.play('menu_cursor',.3);}};b.onfocus=()=>{selection=i;};b.onclick=e=>{e.preventDefault();selection=i;choose();};menu.append(b);return b;});
 function drawText(value,x,y){if(!FONT)return;if(!menuFont){menuFont=document.createElement('canvas');menuFont.width=menuFont.height=256;const q=menuFont.getContext('2d');q.drawImage(FONT,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#fffce8';q.fillRect(0,0,256,256);}for(const ch of value){const cell=(DATA.charmap[ch]||DATA.charmap['?']).cell;if(ch!==' '){ctx.drawImage(FONT,...cell,x+1,y+1,8,12);ctx.drawImage(menuFont,...cell,x,y,8,12);}x+=8;}}
 function sync(){
  if(mode==='farm')return;
  const waiting=boot.readyState<2;start.disabled=mode==='boot'||mode==='waiting'||(mode==='power'&&waiting);
  start.textContent=mode==='power'?'Power on':mode==='boot'?'PlayStation boot…':mode==='waiting'?'Loading title…':mode==='menu'?'Select':'Press Start';
  document.querySelector('#title').disabled=['power','boot','waiting'].includes(mode);
  for(const b of document.querySelectorAll('nav button'))if(['Diary','Export diary'].includes(b.textContent))b.hidden=true;
  menu.hidden=mode!=='menu';overlay.hidden=mode==='farm';boot.muted=muted;
 }
 async function title(){
  mode='waiting';sync();while(mediaWaiting())await new Promise(requestAnimationFrame);
  boot.hidden=true;mode='prompt';titleSeen=titleLaunched;titleLaunched=true;titleProfile={...titleProfile,videoLoopStart:15,videoLoopEnd:43.5};
  await nativePlayTitle();sync();setHelp('Press Start or Enter to open the title menu.');
 }
 async function power(){
  if(mode!=='power'||boot.readyState<2)return;sound();mode='boot';bootStarted=true;boot.hidden=false;boot.currentTime=0;boot.muted=muted;boot.volume=.5;sync();
  try{await boot.play();}catch{mode='power';boot.hidden=true;setHelp('Click Power on to play the original console boot.');sync();}
 }
 boot.onended=()=>{bootCompleted=true;title();};
 function activate(){if(mode==='power')power();else if(mode==='prompt'){mode='menu';selection=1;engine?.play('menu_select',.4);sync();setHelp('Up/Down selects New Game or Continue. Enter selects; Escape returns.');}else if(mode==='menu')choose();}
 function choose(){
  if(mode!=='menu')return;engine?.play('menu_select',.4);const fresh=selection===0;mode='farm';overlay.hidden=true;menu.hidden=true;boot.hidden=true;boot.pause();
  for(const b of document.querySelectorAll('nav button'))b.hidden=false;document.querySelector('#title').disabled=false;
  enterFarm();if(fresh)FarmDay.newEntry();canvas.focus();
 }
 playTitle=activate;
 phaseTo=function(value){dayPhase(value);if(value==='title'&&mode==='farm'){mode='prompt';overlay.hidden=false;title();}else if(value==='farm'){mode='farm';overlay.hidden=true;menu.hidden=true;boot.pause();boot.hidden=true;}};
 refreshStart=function(){dayRefresh();sync();};start.onclick=()=>phase==='title'?activate():logJoy();
 video.onclick=activate;overlay.onclick=activate;
 document.addEventListener('keydown',e=>{
  if(mode==='farm'||e.isComposing)return;
  if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();activate();}
  else if(mode==='menu'&&(e.key==='ArrowUp'||e.key==='ArrowDown')){selection=1-selection;engine?.play('menu_cursor',.3);e.preventDefault();e.stopImmediatePropagation();}
  else if(mode==='menu'&&e.key==='Escape'){mode='prompt';sync();engine?.play('menu_cancel_close',.3);e.preventDefault();e.stopImmediatePropagation();}
 },true);
 function paint(now){
  if(mode!=='farm'){
   ctx.clearRect(0,0,W,H);
   if(mode==='power'||mode==='waiting'){ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);if(mode==='power'&&Math.floor(now/650)%2===0)drawText('PRESS ENTER',148,228);}
   if(mode==='prompt'&&Math.floor(now/650)%2===0)drawText('PRESS START',148,217);
   if(mode==='menu'){drawText('New Game',160,190);drawText('Continue',160,214);if(IM.day_cursor)ctx.drawImage(IM.day_cursor,137,186+selection*24);}
   sync();
  }
  requestAnimationFrame(paint);
 }
 requestAnimationFrame(paint);sync();
 window.FarmStartup={status:()=>({mode,selection,bootStarted,bootCompleted,bootTime:boot.currentTime,bootDuration:boot.duration,interactiveMenu:true}),activate};
})();
