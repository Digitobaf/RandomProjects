/* Isolated visual layer. The approved walking renderer and movement stay intact. */
(()=>{
 'use strict';
 const cfg=DATA.animalMotion,approvedDrawFarm=drawFarm,approvedDrawFarmer=drawFarmer,basePhase=phaseTo,baseVisit=visit,baseIdleDown=DATA.idleDown,baseIdleUp=DATA.idleUp;
 const layer=document.createElement('canvas');layer.width=W;layer.height=H;const ground=layer.getContext('2d');ground.imageSmoothingEnabled=false;
 const originalBackground=()=>IM.farm,states=[],log=[];let installed=false,paused=false,clock=0,previous=0,lastPeteMove=0,selectedPetePose=null,seed=37191;
 const hooks={petePose:null,onFrame:null,busy:false},trail=[];let trailPete=null,dogActive=false;
 const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};

 function installCalmPoses(){cfg.species=DATA.calmAnimals.species;cfg.poses={...cfg.poses,...Object.fromEntries(Object.entries(DATA.calmAnimals.frames).map(([key,f])=>[key,{size:f.size,anchor:f.anchor}]))};}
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
   for(let k=0;k<N;k++){const f=Math.min(k,N-k)*rate/N,near=[];for(let j=-8;j<=8;j++)near.push(mag[(k+j+N)%N]);near.sort((a,b)=>a-b);const noise=near[8],gain=f<2400||f>11000?0:Math.min(1,Math.pow(noise*.85/Math.max(1e-12,mag[k]),8));re[k]*=gain;im[k]*=gain;}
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
   let region,protectedCore,waterSpray=false;
   if(info.kind==='water'){
    const spray=index===1||index===2;waterSpray=spray&&x>=34&&x<=60&&y>=20&&y<=44&&b>r*.64&&green>r*.88;region=inPolygon(x,y,waterBody)||inPolygon(x,y,cans[index])||waterSpray;
    protectedCore=x>=18&&x<=35&&y>=22&&y<=37;
   }else{
    region=inPolygon(x,y,person)||(info.kind==='pickup'&&x>=10&&x<=31&&y>=17&&y<=54);
    protectedCore=x>=20&&x<=38&&y>=24&&y<=43;
    if(info.kind==='feed')protectedCore=protectedCore||(x>=16&&x<=35&&y>=16&&y<=38);
   }
   p[i+3]=region&&(!soil||protectedCore||red||waterSpray)?255:0;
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
 // The set-down cue comes from the supplied pickup/drop demonstration at
 // 8.915 s. A time-median spectrum removes sustained background music.
 function isolateSetDown(source){
  const rate=source.sampleRate,N=1024,hop=128,begin=8.915,duration=.245,length=Math.round(duration*rate),start=Math.round(begin*rate),frames=[],win=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1))),floor=new Float64Array(N);
  for(let t=8.74;t<9.36;t+=hop/rate){const re=new Float64Array(N),im=new Float64Array(N),off=Math.round(t*rate);for(let i=0;i<N;i++)for(let ch=0;ch<source.numberOfChannels;ch++)re[i]+=source.getChannelData(ch)[off+i]*win[i]/source.numberOfChannels;fft(re,im);frames.push(Float64Array.from(re,(v,k)=>Math.hypot(v,im[k])));}
  for(let k=0;k<N;k++){const bins=frames.map(f=>f[k]).sort((a,b)=>a-b);floor[k]=bins[Math.floor(bins.length*.5)];}
  const out=new Float64Array(length),weight=new Float64Array(length);
  for(let pos=-N+hop;pos<length;pos+=hop){const re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<N;i++){const j=pos+i;if(j>=0&&j<length)for(let ch=0;ch<source.numberOfChannels;ch++)re[i]+=source.getChannelData(ch)[start+j]*win[i]/source.numberOfChannels;}fft(re,im);
   for(let k=0;k<N;k++){const f=Math.min(k,N-k)*rate/N,m=Math.hypot(re[k],im[k]),gain=f<170||f>3500?0:Math.max(0,1-floor[k]*2.8/Math.max(m,1e-12));re[k]*=gain;im[k]*=gain;}fft(re,im,true);for(let i=0;i<N;i++){const j=pos+i;if(j>=0&&j<length){out[j]+=re[i]*win[i];weight[j]+=win[i]*win[i];}}}
  let peak=0;for(let i=0;i<length;i++){out[i]=out[i]/Math.max(.001,weight[i])*Math.min(1,i/(rate*.008),(length-1-i)/(rate*.02));peak=Math.max(peak,Math.abs(out[i]));}const b=engine.ctx.createBuffer(1,length,rate),samples=b.getChannelData(0);for(let i=0;i<length;i++)samples[i]=out[i]*.45/Math.max(peak,.0001);return b;
 }
 async function preparePickup(){
  if(!engine)engine=new Sound();await engine.loading;if(!engine.ctx)return;
  // The user-supplied single footfall is already decoded by Sound. Keep its
  // original pitch and timing; walking triggers it on the existing footfalls.
  if(!engine.buffers.step)throw Error('The supplied footstep could not load.');
  engine.buffers.chicken_pickup=excerpt(engine.buffers.pickup_native,.16,.78);
  const clip=await engine.ctx.decodeAudioData(decode64(cfg.pickupVideo.split(',')[1]).buffer);
  engine.buffers.set_down=isolateSetDown(clip);log.push('reference_chicken_set_down_ready','user_supplied_footstep_ready');
 }
 let dogLoading;
 extractDog=async()=>{
  if(dogLoading)return dogLoading;
  dogLoading=(async()=>{
   installCalmPoses();
   const bytes=decode64(DATA.gameplayVideo.split(',')[1]),url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'})),reader=document.createElement('video');reader.muted=true;reader.src=url;
   try{const loaded=once(reader,'loadeddata');reader.load();await loaded;cfg.waterFrames=await captureActions(reader,cfg.watering,'day_water_');await prepareBrush(bytes);}
   finally{reader.pause();reader.removeAttribute('src');reader.load();URL.revokeObjectURL(url);}
   const pickupBytes=decode64(cfg.pickupVideo.split(',')[1]),pickupURL=URL.createObjectURL(new Blob([pickupBytes],{type:'video/mp4'})),pickReader=document.createElement('video');pickReader.muted=true;pickReader.src=pickupURL;
   try{const loaded=once(pickReader,'loadeddata');pickReader.load();await loaded;cfg.pickupFrames=await captureActions(pickReader,cfg.pickup,'day_pickup_');await preparePickup();}
   finally{pickReader.pause();pickReader.removeAttribute('src');pickReader.load();URL.revokeObjectURL(pickupURL);}
   const key=cfg.species.dog.front.stand;IM.dog=IM[key];
   if(!animals.some(a=>a.id==='dog'))animals.push({id:'dog',key,x:146,y:148,anchor:cfg.poses[key].anchor,radius:10,approach:[177,134]});
   log.push('reviewed_calm_animal_frames_ready');return cfg.species.dog.front.walk;
  })();return dogLoading;
 };
 function shadow(ctx,x,y,rx,ry){
  ctx.fillStyle='rgba(40,43,20,.10)';ctx.beginPath();ctx.ellipse(Math.round(x)+1,Math.round(y)+1,rx+3,ry+1.5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(36,39,17,.16)';ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y),rx,ry,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(28,31,14,.23)';ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y),rx*.6,Math.max(1,ry*.5),0,0,Math.PI*2);ctx.fill();
 }
 function addState(a,index){
  const type=a.id.startsWith('hen')?'chicken':a.id;
  if(type==='dog'){a.x=146;a.y=148;}
  const offsets={cow:4.3,sheep:3.2,hen:1.1,hen2:3.6,dog:Infinity};
  const s={animal:a,type,home:[a.x,a.y],view:'front',flip:false,travel:null,distance:0,nextMove:offsets[a.id],idleOffset:index*.83,pose:null,changes:0,moved:0};
  if(type==='chicken')s.view='front';states.push(s);pose(s,cfg.species[type][s.view].stand);approach(s);
 }
 function pose(s,key){if(s.pose!==key){s.changes++;s.pose=key;}const a=s.animal;a.key=key;a.anchor=cfg.poses[key].anchor;a.flip=s.flip;}
 function npcAllowed(s,x,y){
  if(!FarmGround.clear(x,y,...FarmGround.footprint[s.type]))return false;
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
   if(!FarmGround.segment(a.x,a.y,x,y,...FarmGround.footprint[s.type],(u,v)=>npcAllowed(s,u,v)))continue;
   s.travel={x,y};s.view=dy<0?'back':'front';s.flip=dx>0;s.distance=0;s.nextMove=clock+2+random()*3;return;
  }
  s.nextMove=clock+1.5;
 }
 function approach(s){
  const a=s.animal;
  if(s.type==='cow'||s.type==='sheep'){
   // The muzzle is on the opposite side of the sprite from this flank.
   // Leave room for Pete's feet and aim his raised brush at the body.
   const side=s.flip?-1:1,candidates=[[side*(a.radius+3),8],[side*(a.radius+7),11],[-side*8,a.radius*.5+4.5],[-side*10,a.radius*.5+6.5]];
   for(const [dx,dy]of candidates){const x=a.x+dx,y=a.y+dy;if(allowed(x,y)){a.approach=[x,y];a.brushingSide=side>0?'right_flank':'left_flank';return true;}}
   a.approach=null;return false;
  }
  for(const padding of [5,11,18])for(const [dx,dy]of [[-1,1],[1,1],[-1,-1],[1,-1]]){
   const x=a.x+dx*(a.radius+padding),y=a.y+dy*5;if(allowed(x,y)){a.approach=[x,y];return true;}
  }
  return false;
 }
 visit=function(a){const s=states.find(s=>s.animal===a);if(s&&(s.type==='cow'||s.type==='sheep')&&!approach(s)){setHelp('There is no clear space beside the animal yet. Try the visit again in a moment.');return;}baseVisit(a);};
 // The dog retraces Pete's footsteps instead of taking a straight line through the yard.
 allowed=(x,y)=>FarmGround.clear(x,y)&&!animals.some(a=>a.id!=='dog'&&Math.pow((x-a.x)/(a.radius+3),2)+Math.pow((y-a.y)/(a.radius*.55+3),2)<1);
 function resetTrail(){const dog=states.find(s=>s.type==='dog');trail.length=0;trailPete={x:farmer.x,y:farmer.y};if(dog)trail.push({x:dog.animal.x,y:dog.animal.y},{...trailPete});dogActive=false;}
 function followDog(dt){
  const s=states.find(s=>s.type==='dog');if(!s)return;
  if(!trailPete||Math.hypot(farmer.x-trailPete.x,farmer.y-trailPete.y)>=1){trailPete={x:farmer.x,y:farmer.y};trail.push({...trailPete});}
  const a=s.animal,remaining=()=>{let p=a,total=0;for(const q of trail){total+=Math.hypot(q.x-p.x,q.y-p.y);p=q;}return total;};
  const motion=DATA.calmAnimals.motion.dog;dogActive=!paused&&remaining()>29;let budget=paused?0:Math.min(Math.max(0,remaining()-28),dt*motion.pixelsPerPose*motion.posesPerSecond),walked=0;
  while(budget>0&&trail.length){const q=trail[0],dx=q.x-a.x,dy=q.y-a.y,distance=Math.hypot(dx,dy);if(distance<.01){trail.shift();continue;}const amount=Math.min(distance,budget),x=a.x+dx/distance*amount,y=a.y+dy/distance*amount;if(!FarmGround.segment(a.x,a.y,x,y,...FarmGround.footprint.dog)){
    const i=trail.findIndex(p=>FarmGround.clear(p.x,p.y,...FarmGround.footprint.dog));const detour=i<0?[]:FarmGround.path(a,trail[i],...FarmGround.footprint.dog);if(detour.length){trail.splice(0,i+1,...detour);}dogActive=false;break;
   }a.x=x;a.y=y;s.flip=dx>0;s.view=dy<0?'back':'front';walked+=amount;budget-=amount;if(amount>=distance-.001)trail.shift();}
  s.distance+=walked;s.moved+=walked;const family=cfg.species.dog[s.view];pose(s,walked>0?family.walk[Math.floor(s.distance/DATA.calmAnimals.motion.dog.pixelsPerPose)%family.walk.length]:family.idle[Math.floor(clock*3)%family.idle.length]);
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
    const motion=DATA.calmAnimals.motion[s.type],dx=s.travel.x-a.x,dy=s.travel.y-a.y,distance=Math.hypot(dx,dy),amount=Math.min(distance,dt*motion.pixelsPerPose*motion.posesPerSecond);
    if(distance<.05){s.travel=null;s.nextMove=clock+2+random()*3;}
    else{const x=a.x+dx/distance*amount,y=a.y+dy/distance*amount;if(npcAllowed(s,x,y)){a.x=x;a.y=y;s.distance+=amount;s.moved+=amount;walking=true;}else{s.travel=null;s.nextMove=clock+2;}}
   }
   const family=cfg.species[s.type][s.view];
   if(walking)pose(s,family.walk[Math.floor(s.distance/DATA.calmAnimals.motion[s.type].pixelsPerPose)%family.walk.length]);
   else{
    const t=(clock+s.idleOffset)%4.8,active=t<1.3&&!care;
    if(s.type==='cow'&&!s.travel&&!reserved&&Math.floor(clock/7)%2===0)s.view='front';
    const resting=cfg.species[s.type][s.view];
    if(s.type==='chicken'){const peck=t>=.15&&t<=.95&&!care;pose(s,peck?resting.idle[Math.min(resting.idle.length-1,Math.floor((t-.15)/.8*resting.idle.length))]:resting.stand);}
    else pose(s,active?resting.idle[Math.min(resting.idle.length-1,Math.floor(t/1.3*resting.idle.length))]:resting.stand);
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
  if(!farmer.moving&&!care&&!hooks.petePose){const im=IM[standing.key],size=standing.draw_size||[im.width,im.height];feet=farmer.y+size[1]-1-standing.anchor_feet[1];}
  shadow(ground,farmer.x,feet,9,3);IM.farm=layer;
  try{approvedDrawFarm(now);}finally{IM.farm=background;}
 };
 // Original actor renderer needs the chosen NPC's horizontal facing too.
 const baseActor=actor;
 actor=function(key,anchor,x,y,flip=false){const s=states.find(s=>s.pose===key&&s.animal.x===x&&s.animal.y===y);baseActor(key,anchor,x,y,s?s.flip:flip);};
 function reset(){clock=0;lastPeteMove=0;previous=0;keys.clear();route=[];care=null;pendingAnimal=null;reaction=null;farmer.x=187;farmer.y=164;farmer.distance=0;farmer.moving=false;for(const s of states){[s.animal.x,s.animal.y]=s.home;s.travel=null;s.nextMove=s.type==='dog'?Infinity:1+random()*5;approach(s);}resetTrail();}
 window.FarmActors={hooks,status:()=>({ready:installed,clock,dogActive,animals:states.map(s=>({id:s.animal.id,x:s.animal.x,y:s.animal.y,pose:s.pose,view:s.view,flip:s.flip,moved:s.moved,changes:s.changes,approach:s.animal.approach?[...s.animal.approach]:null,brushingSide:s.animal.brushingSide||null})),events:[...log]}),reset,place(id,x,y){const s=states.find(s=>s.animal.id===id);if(s){s.animal.x=x;s.animal.y=y;s.home=[x,y];s.travel=null;approach(s);}},placeDog(x,y){const s=states.find(s=>s.type==='dog');if(!s)return;s.animal.x=x;s.animal.y=y;resetTrail();},resetTrail};
 async function boot(){
  while(!ready)await new Promise(resolve=>requestAnimationFrame(resolve));resizePoses();
  await extractDog();animals.forEach(addState);installed=true;resetTrail();log.push('native_animals_ready');window.dispatchEvent(new Event('farm-actors-ready'));refreshStart();
 }
 boot().catch(e=>{log.push('error:'+e.message);setHelp('The original action frames could not load. '+e.message);});
})();
