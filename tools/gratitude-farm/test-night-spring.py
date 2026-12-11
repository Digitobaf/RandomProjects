"""Test the recreated scene through saving, hut entry and persistent bathing."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import base64,hashlib,json,shutil,time
repo=Path(__file__).resolve().parents[2];spec=json.loads((repo/'tools/gratitude-farm/day-sequence/sources.json').read_text());art=spec['bundledImages']['spring_night'];raw=(repo/'tools/gratitude-farm/day-sequence'/art['path']).read_bytes();assert len(raw)==art['bytes']and hashlib.sha256(raw).hexdigest()==art['sha256']
report={'generatedNightArtSha256':art['sha256']}
with sync_playwright()as p:
 browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']);page=browser.new_page(viewport={'width':1000,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script("""(()=>{const d=new Date(),date=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('hmGratitudeFarmJournal.v1',JSON.stringify({version:1,entries:[],draft:{id:'night-entry-test',date,joys:['A friend checked in.','A warm drink.','A quiet evening.'],done:[true,true,true]},muted:false}));localStorage.setItem('other-program-sentinel','KEEP');})()""")
 page.goto('http://127.0.0.1:3000/',timeout=90000)
 def wait(expr,seconds=40):
  end=time.monotonic()+seconds
  while not page.evaluate(expr):
   assert time.monotonic()<end,(expr,errors,page.evaluate('window.FarmDay?.status()'));page.wait_for_timeout(35)
 wait('window.FarmDay?.status().ready',100);assert page.locator('#spring-recording').count()==0;assert page.evaluate("!('springVideo'in DATA)")
 brightness=page.evaluate("""(()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.drawImage(IM.spring_night,0,0,W,H);const mean=(x,y,w,h)=>{const a=q.getImageData(x,y,w,h).data;let sum=0;for(let i=0;i<a.length;i+=4)sum+=(a[i]+a[i+1]+a[i+2])/3;return sum/(w*h);};return{pool:mean(210,120,30,20),path:mean(210,230,30,20)};})()""")
 assert brightness['pool']>160 and brightness['pool']>brightness['path']*2,brightness
 page.evaluate('OutdoorMockup.enterFarm()');assert page.evaluate("FarmDay.status().stage==='diaryMenu'");page.get_by_role('button',name='Write in diary',exact=True).click();wait("FarmDay.status().stage==='saving'");assert len(page.evaluate('FarmDay.status().entries'))==1;assert page.evaluate("FarmDay.status().scene==='farm'")
 wait("FarmDay.status().stage==='entering'",4);phases=[];captured=set();walk_keys=set();inward=False;end=time.monotonic()+15
 while page.evaluate("FarmDay.status().stage!=='spring'"):
  s=page.evaluate('FarmDay.status().springScene');name=s['phase']
  if not phases or phases[-1]!=name:phases.append(name)
  if name=='entering_hut':assert s['doorOpen']==1;inward=inward or s['pete']['x']>80
  if name in ['approach','entering_hut']:walk_keys.add(s['pete']['pose'])
  if name in ['opening_doors','entering_hut','changing']and name not in captured:
   captured.add(name);page.locator('#screen').screenshot(path='/workspace/gratitude-day-sequence/review/night-'+name+'.png')
  if name=='changing':assert s['pete']['hiddenInHut'] and s['doorOpen']==0
  assert time.monotonic()<end,(s,errors);page.wait_for_timeout(20)
 assert all(name in phases for name in ['approach','opening_doors','entering_hut','closing_doors','changing','bath_transition']),phases
 assert inward and len(walk_keys)>=3,(inward,walk_keys)
 wait('FarmDay.status().springScene.time>10',8);page.locator('#screen').screenshot(path='/workspace/gratitude-day-sequence/review/night-bathing.png');first=page.evaluate('FarmDay.status()');assert first['springScene']['rendering']=='night_background_and_game_sprites'and not first['springScene']['videoPlayback']
 keys=set();positions=set();dog_positions=set();snapshot=page.locator('#screen').screenshot();end=time.monotonic()+6
 while time.monotonic()<end:
  s=page.evaluate('FarmDay.status().springScene');assert s['phase']=='bathing'and s['settled']and s['dog']['waiting'];keys.add(s['pete']['pose']);positions.add(tuple(s['bathPosition']));dog_positions.add((round(s['dog']['x'],3),round(s['dog']['y'],3)));page.wait_for_timeout(100)
 assert keys=={'day_bath1','day_bath2','day_bath7'}and len(positions)==len(dog_positions)==1,(keys,positions,dog_positions)
 assert page.locator('#screen').screenshot()!=snapshot
 underwater=page.evaluate("""(()=>{const [x,y]=DATA.springScene.poolPoint,p=g.getImageData(x-3,y+6,6,4).data;let r=0,b=0;for(let i=0;i<p.length;i+=4){r+=p[i];b+=p[i+2];}return{red:r/24,blue:b/24};})()""");assert underwater['blue']>underwater['red'],underwater
 before=page.evaluate("localStorage.getItem('hmGratitudeFarmJournal.v1')");page.evaluate('FarmSpring.advance(3600*12)');page.wait_for_timeout(100);assert page.evaluate("FarmDay.status().stage==='spring'&&FarmDay.status().springScene.phase==='bathing'");assert page.evaluate("localStorage.getItem('hmGratitudeFarmJournal.v1')")==before;assert page.evaluate("localStorage.getItem('other-program-sentinel')")=='KEEP'
 audio=page.evaluate('OutdoorMockup.status().audioEvents');assert all(audio.count(k)==1 for k in ['door_open','door_close','water_splash']),audio
 assert not errors,errors;browser.close()
report.update(brightPoolAgainstDarkSurroundings=brightness,noRecordedSceneVideo=True,savedBeforeDeparture=True,entryPhases=phases,approvedWalkingPosesObserved=sorted(walk_keys),entersOpenDoorAndDisappearsInside=True,doorsCloseBeforeBathing=True,calmBathingPosesObserved=sorted(keys),fixedBathPosition=list(positions)[0],dogWaitsOutside=list(dog_positions)[0],waterCoversLowerBody=underwater,waterAndSteamAnimate=True,stillBathingAfterTwelveSimulatedHours=True,noAnimationStorageWrites=True,doorAndSplashCuesPlayOnce=True,noPageErrors=True)
(repo/'tools/gratitude-farm/NIGHT-SPRING-VERIFICATION.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
