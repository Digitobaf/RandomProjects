/* Complete private gratitude day. No sleep, bedtime or automatic next-day transition. */
(()=>{
 'use strict';
 const cfg=DATA.animalMotion,hooks=FarmActors.hooks,livingDraw=drawFarm,approvedWalk=walk,basePhase=phaseTo,baseGreet=greet,baseFinish=finishCare,baseRefresh=refreshStart,baseWaiting=mediaWaiting;
 const JOURNAL='hmGratitudeFarmJournal.v1',names=['cow','sheep','hen'],labels=['The cow','The sheep','The hens'];
 // Mute immediately, including when an idle audio graph is not processing a
 // scheduled fade. It applies to both the original title and action effects.
 Sound.prototype.mute=function(){if(!this.ctx)return;this.gain.gain.cancelScheduledValues(0);this.gain.gain.value=muted?0:.5;};
 // The handoff maps a full circular glyph to '.'. Keep the native font,
 // but draw a period from its own comma's upper dot, without the tail.
 const nativeText=text,nativePlain=plain;
 dialogue=()=>{}; // This controller owns the dialogue area; omit the preview's old panel.
 plain=s=>nativePlain(s).replace(/…/g,'...');
 text=function(s,x,y){for(const ch of plain(s)){if(ch==='.')g.drawImage(FONT,98,79,2,2,Math.round(x)+2,Math.round(y)+9,2,2);else nativeText(ch,x,y);x+=8;}};
 wrap=function(s,width=44){const rows=[];let line='';for(let word of plain(s).trim().split(/\s+/)){if(!word)continue;if(line&&line.length+1+word.length>width){rows.push(line);line='';}while(word.length>width){rows.push(word.slice(0,width));word=word.slice(width);}if(word)line+=(line?' ':'')+word;}if(line||!rows.length)rows.push(line);return rows;};
 const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
 const inheritedJoys=[...joys];let loadedJournal=false,reviewRecord=null;
 let book={version:1,entries:[],draft:null,muted},stage='title',scene='farm',begun=false,tick=0,waterAt=0,afterCareAt=0,pendingJoy=null,menuIndex=0,viewIndex=0,diaryScroll=0,returnStage='spring',saveError='',springAt=0,lastTick=0,savedEntry=null,waterSoundCycle=-1,lastStep=0,springSounds=0,springStep=-1;
 try{const stored=JSON.parse(localStorage.getItem(JOURNAL));if(stored?.version===1&&Array.isArray(stored.entries)){book=stored;loadedJournal=true;book.entries=book.entries.filter(e=>e&&typeof e.id==='string'&&typeof e.date==='string'&&Array.isArray(e.joys)&&e.joys.length===3&&e.joys.every(j=>typeof j==='string'));if(typeof book.muted==='boolean')muted=book.muted;}}catch{}
 function draft(){if(!book.draft||book.draft.date!==today()||!Array.isArray(book.draft.joys)||!Array.isArray(book.draft.done)){book.draft={id:Date.now().toString(36),date:today(),joys:loadedJournal?['','','']:[...inheritedJoys],done:[false,false,false]};}return book.draft;}
 const d=draft();joys=d.joys.map(j=>String(j||'').slice(0,120));joyIndex=Math.max(0,d.done.findIndex(v=>!v));
 function persist(){book.muted=muted;localStorage.setItem(JOURNAL,JSON.stringify(book));}
 remember=function(){const current=draft();current.joys=[...joys];book.muted=muted;try{persist();saveError='';}catch{saveError='Your browser could not save this entry. Export a backup.';}};
 const empty=document.createElement('canvas');empty.width=empty.height=1;IM.day_empty=empty;cfg.poses.day_empty={size:[1,1],anchor:[0,0]};
 document.title='Gratitude Farm';document.querySelector('h1').hidden=true;document.querySelector('.file').hidden=true;document.querySelector('#asset-status').hidden=true;
 const diaryButton=document.createElement('button'),backupButton=document.createElement('button');diaryButton.textContent='Diary';backupButton.textContent='Export diary';document.querySelector('nav').append(diaryButton,backupButton);
 function exportDiary(){const data={...book,draft:{...draft(),joys:[...joys]}},url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='Gratitude-Farm-Diary-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 backupButton.onclick=exportDiary;diaryButton.onclick=()=>openDiary();
 assetStatus=()=>{};
 mediaWaiting=()=>!FarmActors.status().ready||baseWaiting();
 refreshStart=function(){baseRefresh();if(phase==='title'){start.textContent=mediaWaiting()?'Preparing the farm…':titlePlayback?'Continue':'Start';start.disabled=mediaWaiting()||titleStarting;}else updateControls();};
 function updateControls(){
  diaryButton.disabled=!FarmActors.status().ready||['approach','care','response','saving','entering'].includes(stage);backupButton.disabled=!FarmActors.status().ready;
  if(phase==='title')return;
  start.textContent=stage==='watering'?'Write a joy':stage==='joy'?'Log joy':stage==='diaryMenu'?'Write in diary':stage==='spring'?'New entry':'Continue';
  start.disabled=!['watering','joy','diaryMenu','spring'].includes(stage);input.hidden=stage!=='joy';
 }
 function panel(x,y,w,h){g.fillStyle='#896b43';g.fillRect(x,y,w,h);g.fillStyle='#ffefc5';g.fillRect(x+1,y+1,w-2,h-2);g.fillStyle='#f5dfb3';g.fillRect(x+2,y+2,w-4,h-4);}
 function message(lines){panel(8,211,368,72);lines.slice(0,4).forEach((line,i)=>text(line,16,217+i*15));}
 function drawHud(){const date=new Date(),days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];panel(295,7,82,32);text(date.getDate()+' '+days[date.getDay()],303,9);text(stage==='spring'||scene==='spring'?'PM 6:00':['AM 6:00','AM 8:00','AM 10:00'][Math.min(joyIndex,2)],303,23);}
 function makeIcons(){
  const c=document.createElement('canvas');c.width=12;c.height=10;const q=c.getContext('2d');q.drawImage(IM.day_icons,160,8,12,10,0,0,12,10);const im=q.getImageData(0,0,12,10);for(let i=0;i<im.data.length;i+=4){const r=im.data[i],green=im.data[i+1];im.data[i+3]=r>225&&green>65?255:0;}q.putImageData(im,0,0);IM.heart=c;
  const cursor=document.createElement('canvas');cursor.width=14;cursor.height=18;const cx=cursor.getContext('2d');cx.drawImage(IM.day_diary_ui,8,48,14,18,0,0,14,18);const px=cx.getImageData(0,0,14,18);for(let i=0;i<px.data.length;i+=4){const r=px.data[i],green=px.data[i+1],b=px.data[i+2];px.data[i+3]=b>r*1.1||(r>180&&Math.max(r,green,b)-Math.min(r,green,b)<28)?255:0;}cx.putImageData(px,0,0);IM.day_cursor=cursor;
 }
 const oldActor=actor;actor=function(key,anchor,x,y,flip){if(key==='heart')anchor=[IM.heart.width/2,IM.heart.height];oldActor(key,anchor,x,y,flip);};
 function enterWatering(){
  springReader.pause();
  FarmActors.reset();FarmActors.place('cow',226,134);FarmActors.place('sheep',207,183);FarmActors.place('hen',184,211);FarmActors.place('hen2',258,204);[farmer.x,farmer.y]=DATA.wateringPosition.feet;farmer.facing='SW';farmer.flip=false;farmer.moving=false;FarmActors.placeDog(146,148);FarmActors.resetTrail();scene='farm';stage='watering';waterAt=tick;waterSoundCycle=-1;lastStep=0;pendingJoy=null;care=null;reaction=null;route=[];keys.clear();
  const current=draft();joys=current.joys.map(j=>String(j||'').slice(0,120));joyIndex=current.done.findIndex(v=>!v);if(joyIndex<0)joyIndex=2;input.value=joys[joyIndex];setHelp('Pete is watering the tomatoes. Press Enter or click to start writing.');updateControls();
  if(current.done.every(Boolean))diaryMenu();
 }
 function beginJoy(){stage='joy';hooks.petePose=null;input.value=joys[joyIndex];input.hidden=false;setHelp('Joy '+(joyIndex+1)+' of 3. Write a joy, then press Enter to visit '+labels[joyIndex].toLowerCase()+'.');updateControls();}
 function goSpring(entry){savedEntry=entry;scene='spring';stage='entering';springAt=tick;springSounds=0;springStep=-1;springReader.currentTime=DATA.springProfile.entranceStart;springReader.play().catch(()=>setHelp('Click the farm to resume the spring entrance.'));hooks.petePose=null;care=null;pendingAnimal=null;route=[];keys.clear();farmer.moving=false;input.hidden=true;setHelp('Your day is saved. Pete is heading into the hot spring.');updateControls();}
 phaseTo=function(value){basePhase(value);if(value==='farm'){if(!begun){begun=true;const existing=book.entries.find(e=>e.id===draft().id&&e.date===today());if(existing)goSpring(existing);else enterWatering();}else if(scene==='spring'){stage=savedEntry?'spring':'entering';if(stage==='spring'&&springReader.currentTime<DATA.springProfile.settled)springReader.currentTime=DATA.springProfile.loopStart;springReader.play().catch(()=>{});updateControls();}else beginJoy();}else{springReader.pause();stage='title';pendingJoy=null;hooks.petePose=null;animals.forEach(a=>{a.carried=false;});}};
 walk=function(dt){if(phase!=='farm'||scene==='spring'||['diaryMenu','viewDiary','saving','response'].includes(stage)){farmer.moving=false;return;}approvedWalk(dt);};
 function interrupt(){
  if(stage==='watering'){beginJoy();return;}
  if(stage==='approach'||stage==='care'){if(care?.animal)care.animal.carried=false;care=null;route=[];pendingAnimal=null;pendingJoy=null;hooks.petePose=null;beginJoy();}
 }
 logJoy=function(){
  if(stage==='watering'){beginJoy();input.focus();return;}
  if(stage==='diaryMenu'){saveDay();return;}
  if(stage==='spring'){newEntry();return;}
  if(stage!=='joy')return;
  const value=input.value.trim();if(!value){input.focus();setHelp('Write one small joy before visiting the animal.');return;}
  joys[joyIndex]=value.slice(0,120);draft().joys=[...joys];remember();pendingJoy=joyIndex;stage='approach';input.blur();canvas.focus();visit(animals.find(a=>a.id===names[joyIndex]));setHelp('Pete is visiting '+labels[joyIndex].toLowerCase()+'.');updateControls();
  engine?.play('menu_select',.4);
 };
 greet=function(a){
  if(a.id.startsWith('hen')){care={kind:'hen',animal:a,elapsed:0,frame:0,played:false};farmer.facing=a.x>farmer.x?'SE':'SW';farmer.flip=a.x>farmer.x;stage=pendingJoy!==null?'care':stage;return;}
  baseGreet(a);if(pendingJoy!==null)stage='care';
 };
 finishCare=function(a){
  a.carried=false;baseFinish(a);
  if(pendingJoy!==null&&a.id===names[pendingJoy]){draft().done[pendingJoy]=true;draft().joys=[...joys];remember();pendingJoy=null;stage='response';afterCareAt=tick;setHelp('A joy remembered.');updateControls();}
 };
 function saveDay(){
  if(stage!=='diaryMenu'||!draft().done.every(Boolean)||!joys.every(j=>j.trim()))return;
  const current=draft(),entry={id:current.id,date:current.date,joys:[...joys],savedAt:new Date().toISOString()};
  const previousEntries=book.entries,previousLast=book.lastEntryId;book.entries=[...book.entries.filter(e=>e.id!==entry.id),entry];book.lastEntryId=entry.id;
  try{persist();engine?.play('menu_select',.4);saveError='';stage='saving';savedEntry=entry;afterCareAt=tick;setHelp('Day written in the diary.');updateControls();}
  catch{book.entries=previousEntries;book.lastEntryId=previousLast;saveError='Could not save. Export a backup, then retry.';setHelp(saveError);}
 }
 function newEntry(){book.draft={id:Date.now().toString(36),date:today(),joys:['','',''],done:[false,false,false]};savedEntry=null;joys=['','',''];joyIndex=0;remember();enterWatering();}
 function openDiary(){if(!FarmActors.status().ready)return;if(phase==='title')enterFarm();returnStage=stage;reviewRecord=null;diaryScroll=0;viewIndex=Math.max(0,book.entries.length-1);stage='viewDiary';input.blur();input.hidden=true;keys.clear();route=[];farmer.moving=false;updateControls();}
 function closeDiary(){reviewRecord=null;stage=returnStage;input.hidden=stage!=='joy';updateControls();canvas.focus();}
 function diaryMenu(){stage='diaryMenu';menuIndex=0;keys.clear();route=[];care=null;input.hidden=true;setHelp('Choose Write in diary to save the day and retire to the hot spring.');updateControls();}
 function updateDay(now,dt){
  tick+=dt;hooks.petePose=null;hooks.busy=['diaryMenu','viewDiary','response','saving'].includes(stage);
  if(farmer.moving&&scene==='farm'){const step=Math.floor(farmer.distance/(DATA.motion.pixelsPerPose*4));if(step!==lastStep){engine?.play('step',.18);lastStep=step;}}
  if(stage==='watering'){
   const t=(tick-waterAt)%1.25,index=t<.25?0:t<.45?1:t<.85?2:3;hooks.petePose={...cfg.waterFrames[index],flip:false};
   const cycle=Math.floor((tick-waterAt)/1.25);if(t>.3&&cycle!==waterSoundCycle){engine?.play('watering',.4);waterSoundCycle=cycle;}
   if(tick-waterAt>5.6)beginJoy();
  }
  if(care?.kind==='hen'){
   care.elapsed+=dt;const t=care.elapsed;care.animal.carried=true;
   const index=t<.2?0:t<.4?1:t<1.25?2:t<1.45?3:t<1.65?2:1;care.frame=index;hooks.petePose={...cfg.pickupFrames[index],flip:farmer.flip};
   if(!care.played){engine?.play('chicken_pickup',.45);care.played=true;}
   if(t>1.95){const a=care.animal;care=null;hooks.petePose=null;engine?.play('set_down',.4);finishCare(a);}
  }
  if(stage==='approach'&&!route.length&&!pendingAnimal&&!care){pendingJoy=null;beginJoy();setHelp('Try that visit again. Your joy is still here.');}
  if(stage==='response'&&tick-afterCareAt>1.1){const next=draft().done.findIndex(v=>!v);if(next<0)diaryMenu();else{joyIndex=next;beginJoy();}}
  if(stage==='saving'&&tick-afterCareAt>.7)goSpring(savedEntry);
  if(scene==='spring'){
   const time=springReader.currentTime,p=DATA.springProfile;
   const step=Math.floor((time-p.entranceStart)*2.5);if(stage==='entering'&&((time<6.8)||(time>=7.4&&time<7.85))&&step!==springStep){engine?.play('step',.16);springStep=step;}
   for(const [i,cue,key,volume]of [[0,p.doorOpen,'door_open',.45],[1,p.doorClose,'door_close',.4],[2,p.waterEntry,'water_splash',.4]])if(stage==='entering'&&springSounds===i&&time>=cue){engine?.play(key,volume);springSounds++;}
   if(stage==='entering'&&time>=p.settled){stage='spring';setHelp('Day saved. Rest in the hot spring as long as you like.');updateControls();}
   if(stage!=='entering'&&time>=p.loopEnd)springReader.currentTime=p.loopStart;
  }

 }
 hooks.onFrame=updateDay;
 function drawWaterLanding(){
  if(stage!=='watering')return;
  const t=(tick-waterAt)%1.25;if(t<.3||t>.85)return;
  // Continue the recorded droplets to the tomato foliage. The source cutout
  // ends before contact, so a short native-palette particle tail supplies it.
  const [x,y]=DATA.wateringPosition.target,colors=['#b7d0c3','#d4e1d6','#96b9b1'];
  for(let i=0;i<9;i++){const f=((t-.3)*3+i/9)%1;g.fillStyle=colors[i%3];g.fillRect(Math.round(x+5*(1-f)+(i%3-1)*1.4),Math.round(y-13*(1-f)),1,2);}
  g.fillStyle=colors[1];g.fillRect(x-1,y,2,1);g.fillRect(x+2,y-1,1,1);
 }
 function renderFarmUI(now){
  drawWaterLanding();
  drawHud();
  if(stage==='watering'){message(['A quiet start to the day.','Pete waters the tomatoes.','Press Enter when you are ready to write.']);}
  else if(stage==='joy'){
   const lines=wrap(input.value||'What made today a little brighter?',43);message(['Joy '+(joyIndex+1)+' of 3  /  '+labels[joyIndex],...lines.slice(-3)]);
   if(document.activeElement===input&&Math.floor(now/500)%2===0){const line=lines.at(-1)||'';g.fillStyle='#49351e';g.fillRect(Math.min(362,16+line.length*8),232+Math.min(2,lines.length-1)*15,1,11);}
  }else if(stage==='approach'||stage==='care'){message([stage==='approach'?'A little visit.':'A little care.',care?.kind==='hen'?'Pick her up, gently set her down.':'Pete spends a moment with '+labels[joyIndex].toLowerCase()+'.']);}
  else if(stage==='response'){message(['A joy remembered.',...wrap(joys[joyIndex],43)]);}
  else if(stage==='saving'){message(['Writing in the diary…','Your day will be waiting here.']);const fade=Math.max(0,Math.min(1,(tick-afterCareAt-.3)/.4));g.fillStyle='rgba(0,0,0,'+fade+')';g.fillRect(0,0,W,H);}
  if(stage==='diaryMenu')drawDiaryMenu();else if(stage==='viewDiary')drawDiary();
 }
 function drawDiaryMenu(){
  g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,0,W,H);panel(17,18,245,107);text('Diary',29,25);['Write in diary','Review the three joys','Return to farm'].forEach((s,i)=>text(s,42,48+i*23));g.drawImage(IM.day_cursor,23,44+menuIndex*23);panel(8,211,368,66);text(saveError?'Save failed. Export a backup, then retry.':'Write today, then rest in the hot spring.',16,219);text('Up/Down: choose   Enter: select',16,240);text('Esc: return',16,255);
 }
 function drawDiary(){
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,0,W,H);panel(14,15,356,259);
  const record=reviewRecord||book.entries[viewIndex];text(record?'Diary  /  '+record.date:'Diary',26,23);
  if(!record){text('No saved days yet.',26,53);text('Your three joys will be kept here.',26,73);}else{const lines=record.joys.flatMap((joy,i)=>[(i+1)+'. '+labels[i],...wrap(joy,41),'']);diaryScroll=Math.max(0,Math.min(diaryScroll,Math.max(0,lines.length-12)));lines.slice(diaryScroll,diaryScroll+12).forEach((line,i)=>text(line,26,47+i*15));}
  text('Left/Right: days  Up/Down: scroll',26,249);text('Esc: return',26,261);
 }
 const springReader=document.createElement('video');springReader.id='spring-recording';springReader.hidden=true;document.body.append(springReader);springReader.muted=true;springReader.playsInline=true;springReader.preload='auto';
 springReader.src=URL.createObjectURL(new Blob([decode64(DATA.springVideo.split(',')[1])],{type:'video/mp4'}));springReader.load();
 function drawSpring(now){
  const p=DATA.springProfile,t=tick-springAt;
  if(springReader.readyState>=2)g.drawImage(springReader,160,0,960,720,0,0,W,H);else{g.fillStyle='#000';g.fillRect(0,0,W,H);}
  if(stage!=='entering'){
   const key=cfg.species.dog.front.idle[Math.floor(tick*3)%cfg.species.dog.front.idle.length],pose=cfg.poses[key];
   g.save();g.scale(W/320,H/240);g.fillStyle='rgba(25,30,13,.25)';g.beginPath();g.ellipse(274,193,9,3,0,0,Math.PI*2);g.fill();g.drawImage(IM[key],274-pose.anchor[0],193-pose.anchor[1]);g.restore();
  }
  panel(272,26,100,39);const date=new Date(),days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];text(date.getDate()+' '+days[date.getDay()],280,29);text('PM 6:00',280,46);
  if(stage==='entering'&&t<.35){g.fillStyle='rgba(0,0,0,'+(1-t/.35)+')';g.fillRect(0,0,W,H);}
  if(stage==='spring'&&t<10)message(['Day saved.','Rest here as long as you like.']);
  if(stage==='viewDiary')drawDiary();
 }

 drawFarm=function(now){
  if(scene==='spring'){const dt=lastTick?Math.min(.05,(now-lastTick)/1000):0;lastTick=now;updateDay(now,dt);drawSpring(now);return;}
  lastTick=now;livingDraw(now);if(scene==='spring')drawSpring(now);else renderFarmUI(now);
 };
 const oldClick=canvas.onclick;
 canvas.onclick=function(e){
  if(phase==='title'){oldClick(e);return;}
  const box=canvas.getBoundingClientRect(),x=(e.clientX-box.left)*W/box.width,y=(e.clientY-box.top)*H/box.height;
  if(stage==='diaryMenu'){if(x>=17&&x<=262&&y>=44&&y<115){menuIndex=Math.max(0,Math.min(2,Math.floor((y-44)/23)));chooseMenu();}return;}
  if(stage==='viewDiary'){closeDiary();return;}if(scene==='spring'){if(springReader.paused)springReader.play();return;}
  interrupt();if(y>=211){input.focus();return;}oldClick(e);
 };
 function chooseMenu(){if(menuIndex===0)saveDay();else{engine?.play('menu_select',.4);if(menuIndex===1){returnStage='diaryMenu';stage='viewDiary';diaryScroll=0;reviewRecord={date:draft().date,joys:[...joys]};}else beginJoy();}}
 document.addEventListener('keydown',e=>{
  if(phase==='title')return;
  if(stage==='diaryMenu'){if(e.key==='ArrowUp'||e.key==='ArrowDown'){menuIndex=(menuIndex+(e.key==='ArrowUp'?2:1))%3;engine?.play('menu_cursor',.3);}else if(e.key==='Enter')chooseMenu();else if(e.key==='Escape'){engine?.play('menu_cancel_close',.3);beginJoy();}else return;e.preventDefault();e.stopImmediatePropagation();return;}
  if(stage==='viewDiary'){if(e.key==='ArrowLeft'){viewIndex=Math.max(0,viewIndex-1);diaryScroll=0;}else if(e.key==='ArrowRight'){viewIndex=Math.min(book.entries.length-1,viewIndex+1);diaryScroll=0;}else if(e.key==='ArrowUp')diaryScroll=Math.max(0,diaryScroll-1);else if(e.key==='ArrowDown')diaryScroll++;else if(e.key==='Escape'||e.key==='Enter')closeDiary();else return;e.preventDefault();e.stopImmediatePropagation();return;}
  if(scene==='spring'){if(e.key==='Enter'){openDiary();e.preventDefault();e.stopImmediatePropagation();}return;}
  if(e.key.startsWith('Arrow')||e.key==='Enter'){interrupt();}
 },true);
 start.onclick=()=>phase==='title'?playTitle():logJoy();
 window.FarmDay={status:()=>({ready:FarmActors.status().ready,stage,scene,joyIndex,joys:[...joys],done:[...draft().done],entries:book.entries.filter(e=>!e.temporary).map(e=>({id:e.id,date:e.date,joys:[...e.joys]})),savedEntry:savedEntry?.id||null,tick,horsePresent:animals.some(a=>a.id==='horse'),pickupFrame:care?.kind==='hen'?care.frame:null,waterPose:stage==='watering'?hooks.petePose?.key:null,springTime:springReader.currentTime,springPaused:springReader.paused,springSounds,saveError,storageKey:JOURNAL}),saveDay,readDiary:openDiary,newEntry,exportDiary};
 async function boot(){while(!FarmActors.status().ready)await new Promise(resolve=>requestAnimationFrame(resolve));makeIcons();refreshStart();updateControls();if(phase!=='title')setHelp('Your farm is ready.');}
 boot();
})();
