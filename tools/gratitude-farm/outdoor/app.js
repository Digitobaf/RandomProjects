'use strict';
const W=384,H=288,canvas=document.querySelector('#screen'),g=canvas.getContext('2d',{alpha:false});
const video=document.querySelector('#title-video'),input=document.querySelector('#joy');
const start=document.querySelector('#start'),help=document.querySelector('#help'),IM={};
const STORE='hmGratitudeOutdoorMockup.v1',walkArea=[[141,127],[175,110],[192,92],[212,99],[224,120],[255,129],[293,138],[296,164],[270,181],[269,222],[235,235],[173,235],[169,195],[180,171],[162,150]];
const farmer={x:187,y:164,dx:-1,dy:1,distance:0,frame:0,moving:false};
const animals=[{id:'cow',key:'cow_a',x:243,y:143,anchor:[26,56],radius:19,approach:[214,158],sound:'cow_moo'},
 {id:'sheep',key:'sheep_a',x:212,y:190,anchor:[16,31],radius:12,approach:[188,201],sound:'sheep_baa'},
 {id:'hen',key:'hen_a',x:241,y:199,anchor:[9,21],radius:7,approach:[225,215],sound:'chicken_cluck'},
 {id:'hen2',key:'hen_c',x:263,y:201,anchor:[9,21],radius:7,approach:[245,217],sound:'chicken_cluck'}];
if(DATA.images.dog)animals.push({id:'dog',key:'dog',x:136,y:140,radius:10,approach:[154,148]});
if(DATA.images.horse)animals.push({id:'horse',key:'horse',x:205,y:97,radius:18,approach:[202,123]});
let phase='loading',ready=false,muted=false,engine=null,FONT,route=[],pendingAnimal=null,reaction=null,last=0,titleAt=0,joyIndex=0;
let joys=['','',''],videoURL=null,videoReady=false,videoFailure='';
const keys=new Set(),events=[];
try{const s=JSON.parse(localStorage.getItem(STORE));if(Array.isArray(s?.joys))joys=joys.map((_,i)=>typeof s.joys[i]==='string'?s.joys[i].slice(0,120):'');muted=s?.muted===true;}catch{}
g.imageSmoothingEnabled=false;
function remember(){try{localStorage.setItem(STORE,JSON.stringify({joys,muted}));}catch{}}
function plain(s){return String(s).replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-');}
function text(s,x,y){for(const ch of plain(s)){const cell=(DATA.charmap[ch]||DATA.charmap['?']).cell;if(ch!==' ')g.drawImage(FONT,...cell,Math.round(x),Math.round(y),8,12);x+=8;}}
function wrap(s,width=44){const out=[];let line='';for(const word of plain(s).split(/\s+/)){if((line.length?line.length+1:0)+word.length>width){out.push(line);line='';}for(const c of (line?' ':'')+word){line+=c;if(line.length===width){out.push(line);line='';}}}if(line||!out.length)out.push(line);return out;}
function font(){const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),px=ctx.createImageData(256,256),indices=atob(DATA.fontIndices);for(let i=0;i<indices.length;i++){const n=indices.charCodeAt(i),p=DATA.fontPalette[n],o=i*4;px.data[o]=p[0];px.data[o+1]=p[1];px.data[o+2]=p[2];px.data[o+3]=n===1||n===2?0:255;}ctx.putImageData(px,0,0);return c;}
function dialogue(rows){g.fillStyle='#6a5737';g.fillRect(7,237,370,46);g.fillStyle='#fff3d0';g.fillRect(8,238,368,44);g.fillStyle='#f5d7a7';g.fillRect(10,240,364,40);rows.slice(0,2).forEach((s,i)=>text(s,15,244+i*15));}
class Sound{
 constructor(){const AC=window.AudioContext||window.webkitAudioContext;this.ctx=AC?new AC():null;this.buffers={};this.events=[];this.record=this.ctx?.createMediaStreamDestination();if(!this.ctx){this.loading=Promise.resolve();return;}this.gain=this.ctx.createGain();this.gain.gain.value=muted?0:.5;this.gain.connect(this.ctx.destination);this.gain.connect(this.record);this.loading=Promise.all(Object.entries(DATA.audio).map(async([key,uri])=>{const bytes=Uint8Array.from(atob(uri.split(',')[1]),c=>c.charCodeAt(0));this.buffers[key]=await this.ctx.decodeAudioData(bytes.buffer);}));this.loading.catch(()=>setHelp('A supplied animal sound could not be decoded.'));}
 wake(){this.ctx?.resume().catch(()=>{});}
 play(key,volume=.6){if(!this.ctx||!this.buffers[key])return;const src=this.ctx.createBufferSource(),gain=this.ctx.createGain();src.buffer=this.buffers[key];gain.gain.value=volume;src.connect(gain);gain.connect(this.gain);src.start();src.onended=()=>{src.disconnect();gain.disconnect();};this.events.push(key);}
 mute(){if(this.ctx)this.gain.gain.setTargetAtTime(muted?0:.5,this.ctx.currentTime,.025);}
}
function sound(){if(!engine)engine=new Sound();engine.wake();return engine;}
function setHelp(s){help.textContent=s;canvas.setAttribute('aria-label',s);}
function assetStatus(){const missing=[];if(!videoReady)missing.push(videoFailure||'Full original title recording is not in the supplied lean pack. The title below is a still preview, without substitute music.');if(!IM.dog||!IM.horse)missing.push('Original dog and horse sprites are also absent from the supplied ZIPs.');document.querySelector('#asset-status').textContent=missing.join(' ');}
function phaseTo(value){phase=value;route=[];farmer.moving=false;keys.clear();pendingAnimal=null;input.hidden=value!=='farm';start.disabled=false;start.textContent=value==='farm'?'Log joy':'Enter farm';events.push({phase:value,at:performance.now()});if(value==='farm'){input.value=joys[joyIndex];video.pause();video.hidden=true;video.classList.remove('visible');setHelp('Click open ground or use arrow keys to walk. Click an animal to visit. Click the dialogue to write a joy.');}else{input.blur();input.hidden=true;setHelp(videoReady?'Press Enter to start the original title recording. Enter farm opens the outdoor mockup.':'Original title still preview. Enter farm opens the outdoor mockup.');}}
async function playTitle(){sound();if(!videoReady)return;video.hidden=false;video.muted=muted;video.volume=.55;try{await video.play();requestAnimationFrame(()=>video.classList.add('visible'));setHelp('Original title video and its own audio. Press Enter or Enter farm to continue.');}catch{video.hidden=true;setHelp('Click the title screen to start its recording.');}}
function showTitle(){titleAt=performance.now();phaseTo('title');playTitle();}
function pointInside(x,y){let inside=false;for(let i=0,j=walkArea.length-1;i<walkArea.length;j=i++){const a=walkArea[i],b=walkArea[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function allowed(x,y){return pointInside(x,y)&&!animals.some(a=>Math.pow((x-a.x)/(a.radius+3),2)+Math.pow((y-a.y)/(a.radius*.55+3),2)<1);}
const step=3;
function pathTo(x,y){if(!allowed(x,y))return[];const sx=Math.round(farmer.x/step),sy=Math.round(farmer.y/step),tx=Math.round(x/step),ty=Math.round(y/step),key=(x,y)=>x+','+y;
 const open=[{x:sx,y:sy,cost:0,score:0}],best=new Map([[key(sx,sy),0]]),parent=new Map();let end=null,seen=0;
 while(open.length&&seen++<8000){open.sort((a,b)=>a.score-b.score);const a=open.shift(),ak=key(a.x,a.y);if(a.cost!==best.get(ak))continue;if(Math.hypot(a.x-tx,a.y-ty)<1.5){end=ak;break;}
 for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const nx=a.x+dx,ny=a.y+dy;if(!allowed(nx*step,ny*step)||!allowed((a.x+dx/2)*step,(a.y+dy/2)*step))continue;const nk=key(nx,ny),cost=a.cost+Math.hypot(dx,dy);if(cost>=(best.get(nk)??Infinity))continue;best.set(nk,cost);parent.set(nk,ak);open.push({x:nx,y:ny,cost,score:cost+Math.hypot(nx-tx,ny-ty)});}}
 if(!end)return[];const out=[];while(end!==key(sx,sy)){const p=end.split(',').map(Number);out.push({x:p[0]*step,y:p[1]*step});end=parent.get(end);if(!end)return[];}return out.reverse();}
function visit(a){const target=a.approach||[a.x-a.radius-9,a.y+10];const result=pathTo(...target);if(!result.length){setHelp('That approach is blocked. Try a nearby patch of ground.');return;}route=result;pendingAnimal=a;input.blur();}
function greet(a){reaction={animal:a,at:performance.now()};engine?.play(a.sound);setHelp('A little company for '+(a.id==='hen2'?'the hens':'the '+a.id)+'.');}
function walk(dt){farmer.moving=false;let dx=0,dy=0;if(keys.size){route=[];pendingAnimal=null;dx=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);dy=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0);}else if(route.length){dx=route[0].x-farmer.x;dy=route[0].y-farmer.y;}
 const distance=Math.hypot(dx,dy);if(!distance){if(pendingAnimal){greet(pendingAnimal);pendingAnimal=null;}return;}const amount=Math.min(28*dt,distance),nx=farmer.x+dx/distance*amount,ny=farmer.y+dy/distance*amount;
 if(allowed(nx,ny)){farmer.x=nx;farmer.y=ny;farmer.dx=dx;farmer.dy=dy;farmer.distance+=amount;farmer.moving=true;if(route.length&&distance<=amount+.01)route.shift();}else route=[];}
function actor(key,anchor,x,y,flip=false){const im=IM[key];if(!im)return;anchor=anchor||[Math.floor(im.width/2),im.height-1];g.save();g.translate(Math.round(x),Math.round(y));if(flip)g.scale(-1,1);g.drawImage(im,-anchor[0],-anchor[1]);g.restore();}
function drawFarmer(){let frames=farmer.dy<-.25?DATA.walk.up:DATA.walk.down;farmer.frame=farmer.moving?Math.floor(farmer.distance/3.5)%frames.length:0;const f=frames[farmer.frame];actor(f.key,f.anchor_feet,farmer.x,farmer.y,farmer.dx>0);}
function drawFarm(now){g.drawImage(IM.farm,0,0,W,H);const things=animals.map(a=>({y:a.y,paint:()=>actor(a.key,a.anchor,a.x,a.y)}));things.push({y:farmer.y,paint:drawFarmer});things.sort((a,b)=>a.y-b.y).forEach(a=>a.paint());
 if(reaction){const age=(now-reaction.at)/1000;if(age<1.7){g.globalAlpha=Math.min(1,(1.7-age)*2);actor('heart',[4,8],reaction.animal.x,reaction.animal.y-(IM[reaction.animal.key]?.height||32)-age*9);g.globalAlpha=1;}else reaction=null;}
 g.fillStyle='#826f3d';g.fillRect(295,7,82,32);g.fillStyle='#f1db9b';g.fillRect(296,8,80,30);text('1 Mon',321,9);text('AM 6:00',303,23);
 const writing=document.activeElement===input;const rows=wrap(input.value||'What made today a little brighter?');dialogue(writing?[`Joy ${joyIndex+1} of 3`,rows.at(-1)||'']:[`Joy ${joyIndex+1} of 3`,rows[0]]);
 if(writing&&Math.floor(now/500)%2===0){const t=rows.at(-1)||'';g.fillStyle='#49351e';g.fillRect(Math.min(365,15+t.length*8),260,1,10);}}
function render(now){const dt=last?Math.min(.04,(now-last)/1000):0;last=now;g.fillStyle='#000';g.fillRect(0,0,W,H);if(ready){if(phase==='title'){g.drawImage(IM.title,0,0,W,H);const t=Math.min(1,(now-titleAt)/600);if(t<1){g.fillStyle=`rgba(0,0,0,${1-t})`;g.fillRect(0,0,W,H);}}else{walk(dt);drawFarm(now);}}requestAnimationFrame(render);}
function enterFarm(){sound();phaseTo('farm');}
function logJoy(){if(!input.value.trim()){input.focus();setHelp('Write a joy in the dialogue, then press Enter.');return;}joys[joyIndex]=input.value.trim();remember();engine?.play('menu_select');visit(animals[joyIndex]);joyIndex=(joyIndex+1)%3;input.value=joys[joyIndex];setHelp('Joy saved in this mockup. Visiting the animal.');}
function fit(){const available=Math.min((innerWidth-28)/W,(innerHeight-165)/H),scale=available>=1?Math.floor(available):Math.max(.25,available);const box=document.querySelector('.display');box.style.width=W*scale+'px';box.style.height=H*scale+'px';}
function installVideo(src){video.pause();videoReady=false;videoFailure='';video.src=src;video.loop=true;video.muted=muted;video.onloadeddata=()=>{videoReady=true;assetStatus();if(phase==='title')setHelp('Original title recording loaded. Click the title to play.');};video.onerror=()=>{videoReady=false;videoFailure='The original title recording could not be played in this browser.';assetStatus();};video.load();}
document.querySelector('#recording').onchange=e=>{const file=e.target.files[0];if(!file)return;if(videoURL)URL.revokeObjectURL(videoURL);videoURL=URL.createObjectURL(file);installVideo(videoURL);showTitle();};
start.onclick=()=>phase==='farm'?logJoy():enterFarm();document.querySelector('#title').onclick=showTitle;
document.querySelector('#sound').onclick=()=>{sound();muted=!muted;engine.mute();video.muted=muted;document.querySelector('#sound').textContent=muted?'Sound off':'Sound on';document.querySelector('#sound').setAttribute('aria-pressed',String(muted));remember();};
document.querySelector('#full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.querySelector('main').requestFullscreen?.().catch(()=>{});};
canvas.onclick=e=>{sound();if(phase==='title'){if(videoReady&&video.paused)playTitle();else enterFarm();return;}const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;if(y>=237){input.focus();return;}input.blur();canvas.focus();const a=[...animals].reverse().find(a=>Math.abs(a.x-x)<a.radius+6&&y<a.y+7&&y>a.y-IM[a.key].height);if(a){visit(a);return;}pendingAnimal=null;route=pathTo(x,y);};
video.onclick=enterFarm;input.oninput=()=>{joys[joyIndex]=input.value;remember();};input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();logJoy();}if(e.key==='Escape'){input.blur();canvas.focus();}};
document.addEventListener('keydown',e=>{if(e.target===input||e.target.closest('button,input')||e.isComposing)return;if(phase==='title'&&e.key==='Enter'){e.preventDefault();if(videoReady&&video.paused)playTitle();else enterFarm();}else if(phase==='farm'&&e.key.startsWith('Arrow')){e.preventDefault();keys.add(e.key);input.blur();}else if(phase==='farm'&&e.key==='Enter'){e.preventDefault();input.focus();}});
document.addEventListener('keyup',e=>keys.delete(e.key));addEventListener('blur',()=>{keys.clear();route=[];});document.addEventListener('visibilitychange',()=>{last=0;keys.clear();});addEventListener('resize',fit);document.addEventListener('fullscreenchange',fit);
Promise.all(Object.entries(DATA.images).map(([key,src])=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>{IM[key]=im;ok();};im.onerror=no;im.src=src;}))).then(()=>{FONT=font();ready=true;document.querySelector('#sound').textContent=muted?'Sound off':'Sound on';document.querySelector('#sound').setAttribute('aria-pressed',String(muted));titleAt=performance.now();phaseTo(new URLSearchParams(location.search).has('farm')?'farm':'title');if(DATA.titleVideo)installVideo(DATA.titleVideo);assetStatus();}).catch(()=>setHelp('A required local image could not load. Rebuild the mockup from its code kit.'));
fit();requestAnimationFrame(render);
window.OutdoorMockup={status:()=>({phase,ready,farmer:{...farmer},route:[...route],joyIndex,joys:[...joys],muted,titleVideoReady:videoReady,titleVideoPaused:video.paused,hasDog:!!IM.dog,hasHorse:!!IM.horse,events:[...events],audioEvents:engine?.events||[]}),enterFarm,showTitle,pathTo,allowed,visitAnimal:id=>visit(animals.find(a=>a.id===id)),record:()=>({canvas,audio:engine?.record}),storageKey:STORE};
