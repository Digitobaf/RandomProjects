/* Isolated visual layer. The approved walking renderer and movement stay intact. */
(()=>{
 'use strict';
 const cfg=DATA.animalMotion,approvedDrawFarm=drawFarm,approvedDrawFarmer=drawFarmer,basePhase=phaseTo,baseIdleDown=DATA.idleDown,baseIdleUp=DATA.idleUp;
 const layer=document.createElement('canvas');layer.width=W;layer.height=H;const ground=layer.getContext('2d');ground.imageSmoothingEnabled=false;
 const originalBackground=()=>IM.farm,states=[],log=[];let installed=false,paused=false,clock=0,previous=0,lastPeteMove=0,selectedPetePose=null,seed=37191;
 const hooks={petePose:null,onFrame:null,busy:false},trail=[];let trailPete=null,dogActive=false;
 const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};

 function resizePoses(){for(const [key,p]of Object.entries(cfg.poses)){const source=IM[key],c=document.createElement('canvas');c.width=p.size[0];c.height=p.size[1];const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.drawImage(source,0,0,c.width,c.height);IM[key]=c;}}
 function excerpt(source,start,duration,normalize=false){
  const rate=source.sampleRate,length=Math.round(duration*rate),offset=Math.round(start*rate),buffer=engine.ctx.createBuffer(source.numberOfChannels,length,rate);let peak=0;
  for(let ch=0;ch<source.numberOfChannels;ch++){const from=source.getChannelData(ch),to=buffer.getChannelData(ch);for(let i=0;i<length;i++){to[i]=from[offset+i]*Math.min(1,i/(rate*.008),(length-1-i)/(rate*.012));peak=Math.max(peak,Math.abs(to[i]));}}
  if(normalize&&peak>0)for(let ch=0;ch<buffer.numberOfChannels;ch++){const a=buffer.getChannelData(ch);for(let i=0;i<a.length;i++)a[i]*=.5/peak;}return buffer;
 }
 // Remove tonal music bins instead of replaying an unprocessed soundtrack cut.
 function isolateWater(source){
  const rate=source.sampleRate,start=Math.round(300.12*rate),length=Math.round(.56*rate),N=1024,hop=256,out=new Float64Array(length),norm=new Float64Array(length),win=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1)));
  for(let pos=-N+hop;pos<length;pos+=hop){
   const re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<N;i++){const j=pos+i;if(j>=0&&j<length)for(let ch=0;ch<source.numberOfChannels;ch++)re[i]+=source.getChannelData(ch)[start+j]*win[i]/source.numberOfChannels;}fft(re,im);
   const mag=Float64Array.from(re,(v,i)=>Math.hypot(v,im[i]));
   for(let k=0;k<N;k++){const f=Math.min(k,N-k)*rate/N,near=[];for(let j=-8;j<=8;j++)near.push(mag[(k+j+N)%N]);near.sort((a,b)=>a-b);const noise=near[8],gain=f<800?0:Math.min(1,Math.pow(noise*1.25/Math.max(1e-12,mag[k]),4));re[k]*=gain;im[k]*=gain;}
   fft(re,im,true);for(let i=0;i<N;i++){const j=pos+i;if(j>=0&&j<length){out[j]+=re[i]*win[i];norm[j]+=win[i]*win[i];}}
  }
  let peak=0;for(let i=0;i<length;i++){out[i]=out[i]/Math.max(.001,norm[i])*Math.min(1,i/(rate*.025),(length-1-i)/(rate*.04));peak=Math.max(peak,Math.abs(out[i]));}
  const b=engine.ctx.createBuffer(1,length,rate),samples=b.getChannelData(0);for(let i=0;i<length;i++)samples[i]=out[i]*.4/Math.max(peak,.0001);return b;
 }
 prepareBrush=async function(bytes){if(brushLoading)return brushLoading;if(!engine)engine=new Sound();brushLoading=engine.ctx?engine.ctx.decodeAudioData(bytes.buffer.slice(0)).then(source=>{engine.buffers.brush_recorded=isolateBrush(source,engine.ctx);engine.buffers.watering=isolateWater(source);log.push('brush_and_tonal_music_rejected_watering_ready');}):Promise.resolve();return brushLoading;};
 function inPolygon(x,y,points){let yes=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
 function actionMask(surface,info,index){
  const c=surface.getContext('2d'),im=c.getImageData(0,0,surface.width,surface.height),p=im.data,w=surface.width,h=surface.height;
  const waterBody=[[10,15],[15,10],[20,7],[28,7],[35,10],[37,14],[42,15],[43,20],[36,23],[36,30],[39,33],[38,40],[39,44],[35,49],[29,52],[23,51],[19,48],[18,42],[20,37],[17,36],[16,30],[17,25],[12,24],[10,20]];
  const person=[[13,19],[17,13],[23,10],[33,10],[38,13],[40,18],[44,19],[44,23],[39,26],[39,34],[40,39],[38,48],[33,55],[26,56],[19,54],[16,48],[12,43],[12,37],[16,34],[18,27],[14,24]];
  const cans=[[[34,22],[37,20],[44,22],[46,27],[46,33],[52,34],[54,37],[50,38],[44,36],[36,36],[34,32]],[[34,12],[39,9],[44,10],[46,16],[51,18],[52,21],[47,24],[39,25],[34,21]],[[33,10],[39,9],[44,10],[46,16],[51,17],[52,21],[47,24],[39,25],[34,22]],[[34,22],[39,20],[45,22],[47,28],[47,33],[53,34],[55,38],[50,39],[44,36],[36,36],[34,32]]];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4,r=p[i],green=p[i+1],b=p[i+2],soil=r>b*1.55&&green>b*1.5&&r>70&&r<green*1.6,red=r>green*1.6;
   let region,protectedCore;
   if(info.kind==='water'){
    const spray=index===1||index===2;region=inPolygon(x,y,waterBody)||inPolygon(x,y,cans[index])||(spray&&x>=34&&x<=60&&y>=20&&y<=44&&b>r*.82&&green>r*.88);
    protectedCore=x>=18&&x<=35&&y>=22&&y<=37;
   }else{
    region=inPolygon(x,y,person)||(info.kind==='pickup'&&x>=10&&x<=31&&y>=17&&y<=54);
    protectedCore=x>=20&&x<=38&&y>=24&&y<=43;
    if(info.kind==='feed')protectedCore=protectedCore||(x>=16&&x<=35&&y>=16&&y<=38);
   }
   p[i+3]=region&&(!soil||protectedCore||red)?255:0;
  }
  c.putImageData(im,0,0);if(!info.flip)return surface;
  const flipped=document.createElement('canvas');flipped.width=w;flipped.height=h;const f=flipped.getContext('2d');f.translate(w,0);f.scale(-1,1);f.drawImage(surface,0,0);return flipped;
 }
 async function captureActions(reader,info,prefix){
  const frames=[];
  for(let i=0;i<info.times.length;i++){
   const seeked=once(reader,'seeked');reader.currentTime=info.times[i];await seeked;const [x,y,w,h]=info.crop,[nw,nh]=info.nativeSize,surface=document.createElement('canvas');surface.width=w;surface.height=h;surface.getContext('2d').drawImage(reader,x*reader.videoWidth/nw,y*reader.videoHeight/nh,w*reader.videoWidth/nw,h*reader.videoHeight/nh,0,0,w,h);
   const key=prefix+i;IM[key]=actionMask(surface,info,i);frames.push({key,anchor_feet:[info.flip?w-1-info.anchor[0]:info.anchor[0],info.anchor[1]],draw_size:[w,h]});
  }
  return frames;
 }
 async function preparePickup(){
  if(!engine)engine=new Sound();await engine.loading;if(!engine.ctx)return;
  const pitch=2,source=engine.buffers.step_native,n=Math.round(source.length/pitch),b=engine.ctx.createBuffer(source.numberOfChannels,n,source.sampleRate);
  for(let ch=0;ch<b.numberOfChannels;ch++){const to=b.getChannelData(ch),from=source.getChannelData(ch);for(let i=0;i<n;i++)to[i]=from[i*pitch];}engine.buffers.step=b;
  engine.buffers.chicken_pickup=excerpt(engine.buffers.pickup_native,.16,.78);
  engine.buffers.set_down=engine.buffers.put_down_native;log.push('clean_source_bank_steps_pickup_set_down_ready');
 }
 async function captureCow(reader){
  const info=cfg.cowCapture,seeked=once(reader,'seeked');reader.currentTime=info.times[0];await seeked;
  const [x,y,w,h]=info.crop,c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.drawImage(reader,x*2,y*2,w*2,h*2,0,0,w,h);
  const image=ctx.getImageData(0,0,w,h),a=image.data,shape=[[9,17],[8,10],[13,11],[15,15],[20,13],[24,12],[26,8],[29,9],[31,12],[37,15],[42,20],[46,25],[47,35],[43,43],[43,47],[37,47],[36,43],[33,45],[30,47],[30,54],[26,57],[22,57],[21,50],[19,47],[14,44],[13,40],[6,38],[3,34],[3,27],[7,22],[9,20]];
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const i=(yy*w+xx)*4;const r=a[i],green=a[i+1],b=a[i+2],soil=r>b*1.28&&green>b*1.1,face=xx>=3&&xx<=24&&yy>=24&&yy<=40,collar=r>green*1.4; a[i+3]=inPolygon(xx,yy,shape)&&(!soil||r<65||face||collar)?255:0;}ctx.putImageData(image,0,0);
  const key='am_cow_viewer';IM[key]=c;cfg.poses[key]={size:[w,h],anchor:info.anchor};cfg.species.cow.front={stand:key,idle:[key],walk:[key]};
 }
 function dogMask(surface){
  const c=surface.getContext('2d'),im=c.getImageData(0,0,surface.width,surface.height),p=im.data,w=surface.width,h=surface.height,valid=new Uint8Array(w*h),seen=new Uint8Array(w*h);let largest=[];
  for(let i=0;i<w*h;i++){const r=p[i*4],green=p[i*4+1],b=p[i*4+2];valid[i]=b>r*.78&&green>r*.9?0:1;}
  for(let start=0;start<w*h;start++){
   if(!valid[start]||seen[start])continue;const group=[],stack=[start];seen[start]=1;
   while(stack.length){const i=stack.pop(),x=i%w,y=Math.floor(i/w);group.push(i);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy,j=yy*w+xx;if(xx<0||xx>=w||yy<0||yy>=h||seen[j]||!valid[j])continue;seen[j]=1;stack.push(j);}}
   if(group.length>largest.length)largest=group;
  }
  if(largest.length<150)throw Error('Dog outline not found in the original recording.');
  const mask=new Uint8Array(w*h);largest.forEach(i=>mask[i]=1);const outside=new Uint8Array(w*h),stack=[];
  for(let x=0;x<w;x++)stack.push(x,(h-1)*w+x);for(let y=0;y<h;y++)stack.push(y*w,y*w+w-1);
  while(stack.length){const i=stack.pop();if(outside[i]||mask[i])continue;outside[i]=1;const x=i%w,y=Math.floor(i/w);for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h&&!outside[yy*w+xx]&&!mask[yy*w+xx])stack.push(yy*w+xx);}}
  let left=w,top=h,right=0,bottom=0,totalX=0,total=0;
  for(let i=0;i<w*h;i++){const keep=mask[i]||!outside[i];p[i*4+3]=keep?255:0;if(keep){const x=i%w,y=Math.floor(i/w);left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);totalX+=x;total++;}}
  c.putImageData(im,0,0);const crop=document.createElement('canvas');crop.width=right-left+1;crop.height=bottom-top+1;crop.getContext('2d').drawImage(surface,left,top,crop.width,crop.height,0,0,crop.width,crop.height);
  return {image:crop,anchor:[Math.round(totalX/total-left),crop.height-1]};
 }
 let dogLoading;
 extractDog=async()=>{
  if(dogLoading)return dogLoading;
  dogLoading=(async()=>{
   const bytes=decode64(DATA.gameplayVideo.split(',')[1]),url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'})),reader=document.createElement('video');reader.muted=true;reader.src=url;const frames=[];
   try{const loaded=once(reader,'loadeddata');reader.load();await loaded;for(let i=0;i<cfg.dogCapture.times.length;i++){
    const seeked=once(reader,'seeked');reader.currentTime=cfg.dogCapture.times[i];await seeked;const [x,y,w,h]=cfg.dogCapture.crop,c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(reader,x*2,y*2,w*2,h*2,0,0,w,h);const cut=dogMask(c),key='am_dog_'+i;IM[key]=cut.image;cfg.poses[key]={size:[cut.image.width,cut.image.height],anchor:cut.anchor};frames.push(key);
   }
   cfg.waterFrames=await captureActions(reader,cfg.watering,'day_water_');await captureCow(reader);
   await prepareBrush(bytes);
   }finally{reader.pause();reader.removeAttribute('src');reader.load();URL.revokeObjectURL(url);}
   const pickupBytes=decode64(cfg.pickupVideo.split(',')[1]),pickupURL=URL.createObjectURL(new Blob([pickupBytes],{type:'video/mp4'})),pickReader=document.createElement('video');pickReader.muted=true;pickReader.src=pickupURL;
   try{const loaded=once(pickReader,'loadeddata');pickReader.load();await loaded;cfg.pickupFrames=await captureActions(pickReader,cfg.pickup,'day_pickup_');await preparePickup();}finally{pickReader.pause();pickReader.removeAttribute('src');pickReader.load();URL.revokeObjectURL(pickupURL);}
   cfg.species.dog={front:{stand:frames[0],idle:frames,walk:frames},back:{stand:frames[0],idle:frames,walk:frames}};IM.dog=IM[frames[0]];
   if(!animals.some(a=>a.id==='dog'))animals.push({id:'dog',key:'dog',x:137,y:139,anchor:cfg.poses[frames[0]].anchor,radius:10,approach:[159,145]});
   log.push('dog_frames_from_owner_recording');return frames;
  })();return dogLoading;
 };
 function shadow(ctx,x,y,rx,ry){
  ctx.fillStyle='rgba(40,43,20,.10)';ctx.beginPath();ctx.ellipse(Math.round(x)+1,Math.round(y)+1,rx+3,ry+1.5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(36,39,17,.16)';ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y),rx,ry,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(28,31,14,.23)';ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y),rx*.6,Math.max(1,ry*.5),0,0,Math.PI*2);ctx.fill();
 }
 function addState(a,index){
  const type=a.id.startsWith('hen')?'chicken':a.id;
  if(type==='dog'){a.x=137;a.y=139;}
  const offsets={cow:4.3,sheep:3.2,hen:1.1,hen2:3.6,dog:Infinity};
  const s={animal:a,type,home:[a.x,a.y],view:'front',flip:false,travel:null,distance:0,nextMove:offsets[a.id],idleOffset:index*.83,pose:null,changes:0,moved:0};
  if(type==='chicken')s.view='back';states.push(s);pose(s,cfg.species[type][s.view].stand);approach(s);
 }
 function pose(s,key){if(s.pose!==key){s.changes++;s.pose=key;}const a=s.animal;a.key=key;a.anchor=cfg.poses[key].anchor;a.flip=s.flip;}
 function npcAllowed(s,x,y){
  if(s.type==='dog'){if(x<124||x>150||y<132||y>147)return false;}else if(!pointInside(x,y))return false;
  const a=s.animal;
  const separation=Math.hypot((x-farmer.x)/(a.radius+11),(y-farmer.y)/(a.radius*.5+8)),previousSeparation=Math.hypot((a.x-farmer.x)/(a.radius+11),(a.y-farmer.y)/(a.radius*.5+8));
  if(separation<1&&separation<=previousSeparation)return false;
  let from=farmer;
  for(const to of route){const dx=to.x-from.x,dy=to.y-from.y,den=dx*dx+dy*dy,t=den?Math.max(0,Math.min(1,((x-from.x)*dx+(y-from.y)*dy)/den)):0;
   if(Math.hypot(x-from.x-t*dx,y-from.y-t*dy)<a.radius+7)return false;from=to;}
  return !animals.some(b=>b!==a&&Math.hypot((x-b.x)/(a.radius+b.radius+2),(y-b.y)/((a.radius+b.radius)*.5+3))<1);
 }
 function beginStep(s){
  const a=s.animal;
  for(let attempt=0;attempt<12;attempt++){
   let [dx,dy]=[[2,1],[-2,-1],[-2,1],[2,-1]][Math.floor(random()*4)];
   const amount=16+random()*22,length=Math.hypot(dx,dy),x=a.x+dx/length*amount,y=a.y+dy/length*amount;
   if(x<181||y>208||!npcAllowed(s,x,y)||!npcAllowed(s,(x+a.x)/2,(y+a.y)/2))continue;
   s.travel={x,y};s.view=dy<0?'back':'front';s.flip=dx>0;s.distance=0;s.nextMove=clock+2+random()*3;return;
  }
  s.nextMove=clock+1.5;
 }
 function approach(s){
  const a=s.animal;
  for(const padding of [5,11,18])for(const [dx,dy]of [[-1,1],[1,1],[-1,-1],[1,-1]]){
   const x=a.x+dx*(a.radius+padding),y=a.y+dy*5;if(allowed(x,y)){a.approach=[x,y];return;}
  }
 }
 // The dog retraces Pete's footsteps instead of taking a straight line through the yard.
 allowed=(x,y)=>pointInside(x,y)&&!animals.some(a=>a.id!=='dog'&&Math.pow((x-a.x)/(a.radius+3),2)+Math.pow((y-a.y)/(a.radius*.55+3),2)<1);
 function resetTrail(){const dog=states.find(s=>s.type==='dog');trail.length=0;trailPete={x:farmer.x,y:farmer.y};if(dog)trail.push({x:dog.animal.x,y:dog.animal.y},{...trailPete});dogActive=false;}
 function followDog(dt){
  const s=states.find(s=>s.type==='dog');if(!s)return;
  if(!trailPete||Math.hypot(farmer.x-trailPete.x,farmer.y-trailPete.y)>=1){trailPete={x:farmer.x,y:farmer.y};trail.push({...trailPete});}
  const a=s.animal,remaining=()=>{let p=a,total=0;for(const q of trail){total+=Math.hypot(q.x-p.x,q.y-p.y);p=q;}return total;};
  dogActive=!paused&&remaining()>29;let budget=paused?0:Math.min(Math.max(0,remaining()-28),dt*DATA.motion.speed*1.18),walked=0;
  while(budget>0&&trail.length){const q=trail[0],dx=q.x-a.x,dy=q.y-a.y,distance=Math.hypot(dx,dy);if(distance<.01){trail.shift();continue;}const amount=Math.min(distance,budget),x=a.x+dx/distance*amount,y=a.y+dy/distance*amount;if(!pointInside(x,y))break;a.x=x;a.y=y;s.flip=dx>0;s.view=dy<0?'back':'front';walked+=amount;budget-=amount;if(amount>=distance-.001)trail.shift();}
  s.distance+=walked;s.moved+=walked;const family=cfg.species.dog[s.view];pose(s,walked>0?family.walk[Math.floor(s.distance/9)%family.walk.length]:family.idle[Math.floor(clock*3)%family.idle.length]);
 }
 function update(now){
  const dt=previous?Math.min(.05,(now-previous)/1000):0;previous=now;if(!paused)clock+=dt;
  if(farmer.moving||care)lastPeteMove=clock;
  if(hooks.onFrame)hooks.onFrame(now,dt);
  followDog(dt);
  const occupied=hooks.busy;
  for(const s of states){
   const a=s.animal;
   if(s.type==='dog')continue;
   if(a.carried){pose(s,'day_empty');continue;}
   const reserved=a===pendingAnimal||a===care?.animal;
   if(!paused&&!occupied&&!reserved&&clock>=s.nextMove&&!s.travel)beginStep(s);
   let walking=false;
   if(s.travel&&!paused&&!occupied&&!reserved){
    const dx=s.travel.x-a.x,dy=s.travel.y-a.y,distance=Math.hypot(dx,dy),amount=Math.min(distance,dt*(s.type==='chicken'?9:8));
    if(distance<.05){s.travel=null;s.nextMove=clock+2+random()*3;}
    else{const x=a.x+dx/distance*amount,y=a.y+dy/distance*amount;if(npcAllowed(s,x,y)){a.x=x;a.y=y;s.distance+=amount;s.moved+=amount;walking=true;}else{s.travel=null;s.nextMove=clock+2;}}
   }
   const family=cfg.species[s.type][s.view];
   if(walking)pose(s,family.walk[Math.floor(s.distance/1.5)%family.walk.length]);
   else{
    const t=(clock+s.idleOffset)%4.8,active=t<1.3&&!care;
    if(s.type==='cow'&&!s.travel&&Math.floor(clock/7)%2===0)s.view='front';
    const resting=cfg.species[s.type][s.view];
    pose(s,active?resting.idle[Math.min(resting.idle.length-1,Math.floor(t/1.3*resting.idle.length))]:resting.stand);
   }
   approach(s);
  }
  selectedPetePose=null;const rest=clock-lastPeteMove;
  if(!farmer.moving&&!care&&rest>5){const t=(rest-5)%13;if(t<.85)selectedPetePose=cfg.peteEmote[t<.22||t>.62?0:1];}
 }
 drawFarmer=function(){
  if(hooks.petePose&&!farmer.moving){const f=hooks.petePose;g.save();g.translate(Math.round(farmer.x),Math.round(farmer.y));if(f.flip??farmer.flip)g.scale(-1,1);g.drawImage(IM[f.key],-f.anchor_feet[0],-f.anchor_feet[1]);g.restore();return;}
  if(!installed||farmer.moving||care){approvedDrawFarmer();return;}
  if(selectedPetePose){DATA.idleDown=selectedPetePose;DATA.idleUp=selectedPetePose;}
  try{approvedDrawFarmer();}finally{DATA.idleDown=baseIdleDown;DATA.idleUp=baseIdleUp;}
 };
 drawFarm=function(now){
  if(!installed){approvedDrawFarm(now);return;}
  update(now);const background=originalBackground();ground.drawImage(background,0,0,W,H);
  for(const s of states){if(s.animal.carried)continue;const radius={cow:[14,4],sheep:[10,3],chicken:[6,2],dog:[9,3]}[s.type];shadow(ground,s.animal.x,s.animal.y,...radius);}
  const standing=hooks.petePose||selectedPetePose||(['NW','NE'].includes(farmer.facing)?baseIdleUp:baseIdleDown);let feet=farmer.y-1;
  if(!farmer.moving&&!care){const im=IM[standing.key],size=standing.draw_size||[im.width,im.height];feet=farmer.y+size[1]-1-standing.anchor_feet[1];}
  shadow(ground,farmer.x,feet,9,3);IM.farm=layer;
  try{approvedDrawFarm(now);}finally{IM.farm=background;}
 };
 // Original actor renderer needs the chosen NPC's horizontal facing too.
 const baseActor=actor;
 actor=function(key,anchor,x,y,flip=false){const s=states.find(s=>s.pose===key&&s.animal.x===x&&s.animal.y===y);baseActor(key,anchor,x,y,s?s.flip:flip);};
 function reset(){clock=0;lastPeteMove=0;previous=0;keys.clear();route=[];care=null;pendingAnimal=null;reaction=null;farmer.x=187;farmer.y=164;farmer.distance=0;farmer.moving=false;for(const s of states){[s.animal.x,s.animal.y]=s.home;s.travel=null;s.nextMove=s.type==='dog'?Infinity:1+random()*5;approach(s);}resetTrail();}
 window.FarmActors={hooks,status:()=>({ready:installed,clock,dogActive,animals:states.map(s=>({id:s.animal.id,x:s.animal.x,y:s.animal.y,pose:s.pose,view:s.view,flip:s.flip,moved:s.moved,changes:s.changes})),events:[...log]}),reset,place(id,x,y){const s=states.find(s=>s.animal.id===id);if(s){s.animal.x=x;s.animal.y=y;s.home=[x,y];s.travel=null;approach(s);}},placeDog(x,y){const s=states.find(s=>s.type==='dog');if(!s)return;s.animal.x=x;s.animal.y=y;resetTrail();},resetTrail};
 async function boot(){
  while(!ready)await new Promise(resolve=>requestAnimationFrame(resolve));resizePoses();
  await extractDog();animals.forEach(addState);installed=true;resetTrail();log.push('native_animals_ready');window.dispatchEvent(new Event('farm-actors-ready'));refreshStart();
 }
 boot().catch(e=>{log.push('error:'+e.message);setHelp('The original action frames could not load. '+e.message);});
})();
