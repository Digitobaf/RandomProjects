/* Recreated night spring. Original character pixels; no recorded scene playback. */
(()=>{
 'use strict';
 const cfg=DATA.springScene,clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
 const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),approach=length(cfg.route[0],cfg.route[1]),inside=length(cfg.route[1],cfg.route[2]),pace=DATA.motion.speed;
 const times={walk:.35,opening:.35+approach/pace+cfg.doorPause};times.enter=times.opening+cfg.doorDuration;times.close=times.enter+inside/pace;times.change=times.close+cfg.doorDuration;times.transition=times.change+cfg.changeDuration;times.jump=times.transition+cfg.jump.prepare;times.land=times.jump+cfg.jump.duration;times.bath=times.land+cfg.jump.landing;
 const cueTimes=[times.opening,times.close,times.jump,times.land],cueKeys=['door_open','door_close','jump','water_splash'];
 let time=0,started=false,cues=0,lastStep=-1,previousDistance=0,background=null,arrivalFrame=null,poseKey=null,dogTravel=0,dogMoving=false,dogRestTime=0,dogPoseKey=null,dogMode='standing';
 const dogPath=cfg.dogRoute,dogLength=dogPath.slice(1).reduce((sum,p,i)=>sum+length(dogPath[i],p),0);
 function phase(){if(time<times.walk)return'arrival';if(time<times.opening-cfg.doorPause)return'approach';if(time<times.opening)return'waiting_at_door';if(time<times.enter)return'opening_doors';if(time<times.close)return'entering_hut';if(time<times.change)return'closing_doors';if(time<times.transition)return'changing';if(time<times.jump)return'preparing_jump';if(time<times.land)return'jumping_into_water';if(time<times.bath)return'settling_in_water';return'bathing';}
 function distance(){if(time<times.walk)return 0;if(time<times.opening-cfg.doorPause)return Math.min(approach,(time-times.walk)*pace);if(time<times.enter)return approach;return approach+Math.min(inside,Math.max(0,time-times.enter)*pace);}
 function along(points,d){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],l=length(a,b);if(d<=l||i===points.length-1){const t=clamp(d/l);return{x:mix(a[0],b[0],t),y:mix(a[1],b[1],t),dx:b[0]-a[0],dy:b[1]-a[1]};}d-=l;}}
 function doorAmount(){if(time<times.opening)return 0;if(time<times.enter)return clamp((time-times.opening)/cfg.doorDuration);if(time<times.close)return 1;if(time<times.change)return 1-clamp((time-times.close)/cfg.doorDuration);return 0;}
 function begin(settled=false){started=true;time=settled?times.bath+10:0;cues=settled?cueTimes.length:0;lastStep=-1;previousDistance=settled?approach+inside:0;poseKey=null;dogTravel=settled?dogLength:0;dogMoving=false;dogRestTime=0;dogPoseKey=null;dogMode='standing';if(settled)arrivalFrame=null;}
 function captureArrival(){if(!arrivalFrame){arrivalFrame=document.createElement('canvas');arrivalFrame.width=W;arrivalFrame.height=H;}arrivalFrame.getContext('2d').drawImage(canvas,0,0);}
 function drawArrival(){if(!arrivalFrame||time>=times.walk)return;g.save();g.globalAlpha=1-clamp(time/times.walk);g.drawImage(arrivalFrame,0,0);g.restore();}
 function advance(dt){if(!started)return;time+=dt;const d=distance(),moving=d>previousDistance+.001;if(moving){const step=Math.floor(d/(DATA.motion.pixelsPerPose*4));if(step!==lastStep){engine?.play('step',.16);lastStep=step;}}previousDistance=d;const motion=DATA.calmAnimals.motion.dog,target=dogLength*clamp(d/approach),travel=Math.min(Math.max(0,target-dogTravel),dt*motion.pixelsPerPose*motion.posesPerSecond);dogMoving=travel>.001;dogTravel+=travel;
  if(time>=times.bath&&dogTravel>=dogLength-.01&&!dogMoving)dogRestTime+=dt;
  while(cues<cueTimes.length&&time>=cueTimes[cues]){engine?.play(cueKeys[cues],cues>=2?.4:.45);cues++;}
 }
 function polygon(points){g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();}
 function prepareBackground(){if(background)return;background=document.createElement('canvas');background.width=W;background.height=H;const q=background.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(IM.spring_night,0,0,W,H);}
 function paintDoorPanel(source,target,shade){
  // Each wooden leaf is one affine surface. Splitting it into two clipped
  // triangles left a diagonal seam and made the texture appear to buckle.
  const [a,b,,c]=source,[p,q,,r]=target,ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-vx*uy;if(Math.abs(det)<.00001)return;
  const dx=q[0]-p[0],dy=q[1]-p[1],ex=r[0]-p[0],ey=r[1]-p[1],A=(dx*vy-ex*uy)/det,C=(ex*ux-dx*vx)/det,B=(dy*vy-ey*uy)/det,D=(ey*ux-dy*vx)/det;
  g.save();polygon(target);g.clip();g.transform(A,B,C,D,p[0]-A*a[0]-C*a[1],p[1]-B*a[0]-D*a[1]);g.drawImage(background,0,0);g.restore();
  g.save();polygon(target);g.fillStyle='rgba(0,0,0,'+shade+')';g.fill();g.restore();
 }
 function doorPanels(amount){
  const [a,b,c,d]=cfg.doorQuad,m=lerp(a,b,cfg.doorSplit),n=lerp(d,c,cfg.doorSplit),t=clamp(amount),angle=t*t*(3-2*t)*Math.PI/2;
  const swing=(free,hinge)=>[hinge[0]+(free[0]-hinge[0])*Math.cos(angle)+cfg.doorOutward[0]*Math.sin(angle),hinge[1]+(free[1]-hinge[1])*Math.cos(angle)+cfg.doorOutward[1]*Math.sin(angle)];
  const leftTop=swing(m,a),rightTop=swing(m,b),leftBottom=[n[0]+leftTop[0]-m[0],n[1]+leftTop[1]-m[1]],rightBottom=[n[0]+rightTop[0]-m[0],n[1]+rightTop[1]-m[1]];
  return[{source:[a,m,n,d],target:[a,leftTop,leftBottom,d]},{source:[m,b,c,n],target:[rightTop,b,c,rightBottom]}];
 }
 function doorInterior(amount){if(amount<=0)return;g.save();polygon(cfg.doorQuad);g.clip();g.fillStyle='#080d14';g.fillRect(50,120,60,70);g.fillStyle='rgba(190,126,54,.14)';g.fillRect(61,168,36,11);g.restore();}
 function doorLeaves(amount,only){
  if(amount<=0)return;
  // Swing around the jambs into the foreground, as in the reference. The
  // open panels extend outside the doorway instead of being cut off there.
  for(const [i,panel]of doorPanels(amount).entries())if(only===undefined||only===i)paintDoorPanel(panel.source,panel.target,Math.sin(amount*Math.PI/2)*.12);
 }
 function shadow(x,y,rx=8,ry=2.5){g.fillStyle='rgba(4,9,14,.32)';g.beginPath();g.ellipse(Math.round(x),Math.round(y),rx,ry,0,0,Math.PI*2);g.fill();}
 function walkSprite(p,moving,d){const back=p.dy<0,frames=back?DATA.walk.up:DATA.walk.down,f=moving?frames[Math.floor(d/DATA.motion.pixelsPerPose)%frames.length]:(back?DATA.idleUp:DATA.idleDown),im=IM[f.key],size=f.draw_size||[im.width,im.height];poseKey=f.key;g.save();g.translate(Math.round(p.x),Math.round(p.y));if(p.dx>0)g.scale(-1,1);g.imageSmoothingEnabled=true;g.drawImage(im,-f.anchor_feet[0],-f.anchor_feet[1],...size);g.restore();}
 function drawPete(){
  if(time>=times.close)return;const d=distance(),p=along(cfg.route,d),moving=(time>=times.walk&&time<times.opening-cfg.doorPause)||(time>=times.enter&&time<times.close),q=cfg.doorQuad,threshold=q[3][1]+(p.x-q[3][0])*(q[2][1]-q[3][1])/(q[2][0]-q[3][0]),inward=clamp((threshold-p.y)/8);
  g.save();if(inward>0){polygon(q);g.clip();g.globalAlpha=1-inward;}shadow(p.x,p.y);walkSprite(p,moving,d);g.restore();
 }
 function drawDog(){
  const d=dogTravel,p=along(dogPath,d),walking=dogMoving,view=walking?(p.dy<0?'back':'front'):'front',family=DATA.calmAnimals.species.dog[view],motion=DATA.calmAnimals.motion.dog;
  let key=walking?family.walk[Math.floor(d/motion.pixelsPerPose)%family.walk.length]:family.stand;dogMode=walking?'walking':'standing';
  if(time>=times.bath&&!walking&&dogTravel>=dogLength-.01){let t=dogRestTime%cfg.dogRest.reduce((sum,f)=>sum+f.hold,0);for(const frame of cfg.dogRest){if(t<frame.hold){key=frame.key;dogMode=frame.state;break;}t-=frame.hold;}}
  dogPoseKey=key;const f=DATA.calmAnimals.frames[key],low=dogMode==='lying'||dogMode==='belly_up',lower=low||['lowering','rising','rolling_over','rolling_back'].includes(dogMode);
  shadow(p.x-(low?4:lower?2:0),p.y,low?12:lower?10:8,low?2:2.5);g.save();g.translate(Math.round(p.x),Math.round(p.y));if(walking&&p.dx>0)g.scale(-1,1);g.drawImage(IM[key],-f.anchor[0],-f.anchor[1]);g.restore();
 }
 function riverEffects(){
  g.save();polygon(cfg.riverPolygon);g.clip();g.imageSmoothingEnabled=false;g.globalAlpha=.65;
  for(let y=10;y<82;y+=2){const dx=Math.sin(y*.37+time*1.9)*1.4;g.drawImage(background,212,y,172,2,212+dx,y,172,2);}
  g.lineWidth=1;g.lineCap='round';
  // Highlights travel downstream with the diagonal river, fading at the
  // ends of each pass. The riverbank and rocks remain outside this mask.
  for(let lane=0;lane<5;lane++)for(let i=0;i<6;i++){
   const t=(time*.055+i/6+lane*.071)%1,x=208+t*190,y=14+(x-218)*.28+lane*6+Math.sin(time*.7+i)*.5;
   g.globalAlpha=Math.sin(t*Math.PI)*(.2+(lane%2)*.08);g.strokeStyle='#9de3e7';g.beginPath();g.moveTo(x,y);g.lineTo(x+4+(i%3)*2,y+1.5);g.stroke();
  }
  g.restore();
 }
 function waterEffects(){
  g.save();polygon(cfg.poolPolygon);g.clip();g.imageSmoothingEnabled=false;
  // Shift only the water texture in narrow bands, keeping rocks, fence and
  // character pixels fixed. Slow overlapping waves avoid a single sliding layer.
  g.globalAlpha=.7;
  for(let y=92;y<158;y+=2){const dx=Math.sin(y*.33+time*1.5)*1.15+Math.sin(y*.17-time*.85)*.6;g.drawImage(background,150,y,158,2,150+dx,y,158,2);}
  g.globalAlpha=1;g.lineWidth=1;
  for(let i=0;i<12;i++){const t=(time/(3.4+i%3*.7)+i*.237)%1,x=165+(i*37)%132+Math.sin(time*.6+i)*2,y=108+(i*11)%39;g.strokeStyle='rgba(250,255,255,'+(.3*Math.sin(t*Math.PI))+')';g.beginPath();g.ellipse(x,y,3+t*10,1+t*2,0,Math.PI*.1,Math.PI*.88);g.stroke();}
  g.restore();
 }
 function bathFrame(){let t=Math.max(0,time-times.bath)%cfg.bathFrames.reduce((sum,f)=>sum+f.hold,0);for(const f of cfg.bathFrames){if(t<f.hold)return f;t-=f.hold;}return cfg.bathFrames[0];}
 function jumpPosition(){const t=clamp((time-times.jump)/cfg.jump.duration);return{x:mix(cfg.jump.from[0],cfg.poolPoint[0],t),y:mix(cfg.jump.from[1],cfg.poolPoint[1],t),height:4*cfg.jump.height*t*(1-t),progress:t};}
 function drawJump(){
  if(time<times.jump||time>=times.land)return;const p=jumpPosition(),f=cfg.jump.frames[Math.min(2,Math.floor(p.progress*3))];poseKey=f.key;
  shadow(p.x,p.y,7,2);g.drawImage(IM[f.key],Math.round(p.x)-f.anchor[0],Math.round(p.y-p.height)-f.anchor[1]);
  // The pool-side exit is behind the hut. Its roof hides the beginning of
  // the hop, so Pete emerges continuously rather than appearing at the pool.
  g.save();polygon(cfg.hutOccluder);g.clip();g.drawImage(background,0,0);g.restore();
 }
 function drawBath(){
  if(time<times.land)return;const f=bathFrame(),[x,y]=cfg.poolPoint,t=clamp((time-times.land)/cfg.jump.landing),sink=time<times.bath?Math.sin(t*Math.PI)*4:0,anchor=mix(34,f.anchor[1],clamp(t*2));poseKey=f.key;g.save();polygon(cfg.poolPolygon);g.clip();g.beginPath();g.rect(0,0,W,y+2);g.clip();g.drawImage(IM[f.key],Math.round(x)-f.anchor[0],Math.round(y+sink-anchor));g.restore();
  g.save();g.globalAlpha=.28;g.drawImage(background,x-18,y,36,3,x-18,y,36,3);g.restore();
  g.strokeStyle='rgba(190,226,230,.32)';g.lineWidth=1;for(let i=0;i<2;i++){g.beginPath();g.ellipse(x,y+1,13+i*4+Math.sin(time*1.1+i)*.6,2+i,0,0,Math.PI*2);g.stroke();}
  if(time<times.land+.55){const t=(time-times.land)/.55;g.fillStyle='rgba(225,243,244,'+(1-t)+')';for(let i=0;i<7;i++){const angle=i/7*Math.PI*2;g.fillRect(Math.round(x+Math.cos(angle)*(5+t*13)),Math.round(y+Math.sin(angle)*2-14*t*(1-t)),1,2);}}
 }
 function steam(){
  // Stagger two plumes per vent so the spring always gives off steam.
  for(const [i,wisp]of cfg.steam.entries())for(let layer=0;layer<2;layer++){
   const t=(time/wisp.period+wisp.offset+layer*.5)%1,a=Math.sin(t*Math.PI),x=wisp.source[0]+Math.sin(t*5+i)*3+t*3,y=wisp.source[1]-t*35;
   g.save();g.lineCap='round';g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+6,y-7,x-6,y-15,x+2,y-23);
   g.strokeStyle='rgba(216,231,227,'+(a*.11)+')';g.lineWidth=8+t*4;g.stroke();
   g.strokeStyle='rgba(230,240,235,'+(a*.24)+')';g.lineWidth=2.5+t;g.stroke();g.restore();
  }
 }
 function draw(){prepareBackground();g.drawImage(background,0,0);riverEffects();waterEffects();steam();const open=doorAmount();doorInterior(open);doorLeaves(open);drawJump();drawBath();drawPete();drawDog();if(phase()==='entering_hut')doorLeaves(open,1);}
 function status(){const d=distance(),p=along(cfg.route,d),dog=along(dogPath,dogTravel);return{started,time,phase:phase(),settled:time>=times.bath,settledAt:times.bath,doorOpen:doorAmount(),doorPanels:doorPanels(doorAmount()).map(p=>p.target),fade:0,sounds:cues,rendering:'night_background_and_game_sprites',videoPlayback:false,pete:{x:p.x,y:p.y,hiddenInHut:time>=times.close&&time<times.jump,pose:poseKey},jump:jumpPosition(),bathPosition:[...cfg.poolPoint],dog:{x:dog.x,y:dog.y,waiting:dogTravel>=dogLength-.01,pose:dogPoseKey,activity:dogMode,restTime:dogRestTime}};}
 window.FarmSpring={begin,advance,draw,captureArrival,drawArrival,status,settle:()=>begin(true)};
})();
