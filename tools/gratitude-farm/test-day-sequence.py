"""End-to-end private-media check. Only the JSON result is distributable."""
from pathlib import Path
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from playwright.sync_api import sync_playwright
import hashlib,json,shutil,subprocess,tempfile,threading,time,zipfile
repo=Path(__file__).resolve().parents[2]
base=Path('/workspace/gratitude-outdoor-mockup/Gratitude-Farm-Outdoor-Mockup.html')
attachments=Path('/workspace/attachments')
packs=[str(next(attachments.glob('*/'+n)))for n in['gfarm_part1_sprites.zip','gfarm_part2_sound_title.zip','gfarm_part3_ui.zip','gfarm_part4_animals.zip','codex_handoff_hm_gratitude.zip']]
pickup=next(attachments.glob('*/btn_feeding_chicken_short.mp4'))
def data(raw):return json.loads(raw.decode().split('const DATA=',1)[1].split(';</script>',1)[0])
report={}
with tempfile.TemporaryDirectory(prefix='gratitude-day-',dir='/tmp')as tmp:
 root=Path(tmp)
 with zipfile.ZipFile(repo/'previews/Gratitude-Farm-Day-Sequence.zip')as z:z.extractall(root)
 shutil.copyfile(repo/'tools/gratitude-farm/build-local.mjs',root/'tools/gratitude-farm/build-local.mjs')
 original=root/base.name;output=root/'Gratitude-Farm.html'
 def build(ok=True,sources=packs):
  code="import {buildDaySequence} from './tools/gratitude-farm/build-day-sequence.mjs';console.log(JSON.stringify(buildDaySequence(process.cwd(),"+json.dumps({'sources':sources,'home':'/nonexistent'})+")));"
  r=subprocess.run(['node','--input-type=module','-e',code],cwd=root,text=True,capture_output=True)
  assert(r.returncode==0)==ok,(r.stdout,r.stderr)
  return json.loads(r.stdout.strip().splitlines()[-1])if ok else r
 build(False);assert not output.exists()
 original.write_text('Unknown owner version');build(False);assert original.read_text()=='Unknown owner version'
 shutil.copyfile(base,original);basehash=hashlib.sha256(original.read_bytes()).hexdigest()
 build(False);assert not output.exists()
 shutil.copyfile(pickup,root/'btn_feeding_chicken_short (1).mp4');shutil.copyfile(next(attachments.glob('*/btn_expert_pt1_13m00-13m42.mp4')),root/'btn_expert_pt1_13m00-13m42.mp4')
 for name in ['footstep_single.wav','footsteps_walk_loop.wav','footsteps_run_loop.wav','jump.wav']:shutil.copyfile(next(attachments.glob('*/'+name)),root/name)
 build(False,sources=[]);assert not output.exists()
 spec=root/'tools/gratitude-farm/day-sequence/sources.json';saved=spec.read_bytes();s=json.loads(saved);next(iter(s['audio'].values()))['sha256']='0'*64;spec.write_text(json.dumps(s));build(False);assert not output.exists();spec.write_bytes(saved)
 old_program=next(Path('/workspace/gratitude-day-sequence/preview').glob('Gratitude-Farm.html.before-revisions-*.bak'));shutil.copyfile(old_program,output)
 result=build();assert len(list(root.glob('Gratitude-Farm.html.before-revisions-*.bak')))==1;assert result['changed']and not build()['changed'];built_hash=result['sha256']
 output.rename(root/'reviewed.html');output.write_text('Owner newer program');build(False);assert output.read_text()=='Owner newer program';output.unlink();(root/'reviewed.html').rename(output)
 old=data(original.read_bytes());new=data(output.read_bytes())
 for k in['walk','motion','idleDown','idleUp','brush','fontIndices','fontPalette','charmap','titleVideo','titleProfile']:assert new[k]==old[k],k
 assert'horse'not in new['images']and'chicken_cluck'not in new['audio']and'brush_stroke'not in new['audio']
 for k,v in old['images'].items():
  if k!='horse':assert new['images'][k]==v,k
 source_app=original.read_text().rsplit('<script>',1)[1].split('</script>',1)[0];assert source_app in output.read_text()
 assert not any(k in new['animalMotion']['poses']for k in['am_cow_front_4','am_cow_front_14','am_cow_front_15','am_cow_front_19','am_sheep_front_2','am_sheep_front_3','am_sheep_front_9','am_sheep_front_10','am_sheep_front_15'])
 report.update(approvedWalkingCodeFramesAnchorsCadenceRetained=True,oldFarmRetained=True,missingOrChangedSourcesStopBeforeWrite=True,unknownOutputRetained=True,identicalRebuildNoOp=True,horseRemoved=True,roundAndWideEyedPosesExcluded=True,oldWhistleAndMilkingEffectsExcluded=True)
 class Handler(BaseHTTPRequestHandler):
  def do_GET(self):
   self.send_response(200);self.send_header('Content-Type','text/html');self.send_header('Content-Length',str(output.stat().st_size));self.end_headers()
   with output.open('rb')as f:shutil.copyfileobj(f,self.wfile)
  def log_message(self,*args):pass
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(server.server_port)+'/'
 with sync_playwright()as p:
  browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']);ctx=browser.new_context(viewport={'width':1000,'height':900});page=ctx.new_page();errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
  ctx.add_init_script("""if(!localStorage.getItem('dayTestSeeded')){localStorage.setItem('hmGratitudeOutdoorMockup.v1',JSON.stringify({joys:['Earlier preview text','',''],muted:false}));localStorage.setItem('hmGratitude.v1','OWNER OLD DIARY');localStorage.setItem('dayTestSeeded','yes');}window.dayWrites=[];window.denyDaySave=false;const write=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){dayWrites.push(k);if(window.denyDaySave&&k==='hmGratitudeFarmJournal.v1')throw new DOMException('Full','QuotaExceededError');return write.call(this,k,v);};""")
  page.goto(url,timeout=90000)
  def wait(expr,seconds=40):
   end=time.monotonic()+seconds
   while not page.evaluate(expr):
    assert time.monotonic()<end,(expr,errors,page.locator('#help').inner_text(),page.evaluate('FarmDay?.status()'));page.wait_for_timeout(60)
  wait('window.FarmDay?.status().ready',100);assert not errors,errors;print('Media ready',flush=True)
  page.get_by_role('button',name='Power on',exact=True).click();wait("FarmStartup.status().mode==='boot'");assert page.evaluate('FarmStartup.status().bootStarted');wait("FarmStartup.status().mode==='prompt'",30);assert page.evaluate('FarmStartup.status().bootCompleted');wait('OutdoorMockup.status().titlePlayback');a=page.evaluate('OutdoorMockup.status()');page.wait_for_timeout(1100);b=page.evaluate('OutdoorMockup.status()');assert b['titleTime']>a['titleTime']+.7 and b['titleAudioSource']=='original_uploaded_recording'
  cadence=page.evaluate("""new Promise(resolve=>{const v=document.querySelector('video'),start=v.getVideoPlaybackQuality().totalVideoFrames;setTimeout(()=>resolve(v.getVideoPlaybackQuality().totalVideoFrames-start),1000);})""");assert cadence>=20,cadence
  page.evaluate('video.currentTime=titleProfile.videoLoopEnd-.12');page.wait_for_timeout(650);assert page.evaluate('video.currentTime')<30
  page.get_by_role('button',name='Press Start',exact=True).click();assert page.evaluate('FarmStartup.status().mode')=='menu';page.locator('#title-controls').focus();page.keyboard.press('ArrowUp');assert page.evaluate('FarmStartup.status().selection')==0;page.keyboard.press('ArrowDown');assert page.evaluate('FarmStartup.status().selection')==1;page.get_by_role('menuitem',name='Continue',exact=True).click();wait("FarmDay.status().stage==='watering'");assert not page.evaluate('FarmDay.status().horsePresent');assert page.evaluate("FarmDay.status().joys[0]")=='Earlier preview text'
  wait("OutdoorMockup.status().audioEvents.includes('watering')");first_pose=page.evaluate('FarmDay.status().waterPose');page.wait_for_timeout(300);assert first_pose!=page.evaluate('FarmDay.status().waterPose')
  # A dog follows the actual bent walking trail, then settles behind Pete.
  page.evaluate("beginJoyForTest=()=>{};keys.clear();care=null;route=[];pendingAnimal=null;")
  page.locator('#screen').focus();page.keyboard.press('Enter');wait("FarmDay.status().stage==='joy'")
  page.evaluate("farmer.x=185;farmer.y=151;farmer.distance=0;FarmActors.placeDog(160,139);FarmActors.resetTrail();")
  moves=page.evaluate("""(()=>{const out=[],parked=animals.map(a=>[a,a.x,a.y]);animals.forEach(a=>{a.x+=2000;a.y+=2000;});for(const [key,x,y]of [['ArrowDown',181,150],['ArrowUp',257,188],['ArrowRight',190,188],['ArrowLeft',270,148]]){care=null;route=[];pendingAnimal=null;keys.clear();farmer.x=x;farmer.y=y;farmer.distance=0;keys.add(key);walk(.1);out.push({key,dx:farmer.x-x,dy:farmer.y-y,distance:farmer.distance});keys.clear();}parked.forEach(([a,x,y])=>{a.x=x;a.y=y;});farmer.x=185;farmer.y=151;farmer.distance=0;FarmActors.placeDog(160,139);FarmActors.resetTrail();return out;})()""")
  assert all(10<x['distance']<10.1 and abs(abs(x['dx'])-2*abs(x['dy']))<.001 for x in moves),moves
  page.locator('#screen').focus();page.keyboard.down('ArrowDown');page.wait_for_timeout(300);page.keyboard.up('ArrowDown');page.keyboard.down('ArrowRight');page.wait_for_timeout(300);page.keyboard.up('ArrowRight');page.wait_for_timeout(1000)
  dog_before=page.evaluate("FarmActors.status().animals.find(a=>a.id==='dog')");assert dog_before['moved']>15,dog_before;assert page.evaluate("pointInside(...Object.values(FarmActors.status().animals.find(a=>a.id==='dog')).slice(1,3))")
  page.wait_for_timeout(400);dog_after=page.evaluate("FarmActors.status().animals.find(a=>a.id==='dog')");assert abs(dog_before['x']-dog_after['x'])+abs(dog_before['y']-dog_after['y'])<1
  report.update(titleUsesOriginalRecordingAndMusic=True,titleFramesPerSecondObserved=cadence,titleLoopContinues=True,opensWithAnimatedWateringAndEffect=True,fourDirectionWalking=moves,dogFollowsAndStops=True)
  # The NPCs can cross the yard and turn to the viewer, beyond their old tether.
  page.evaluate("FarmActors.place('cow',243,143);FarmActors.place('sheep',244,181);")
  roam_start=page.evaluate('FarmActors.status()');page.wait_for_timeout(15000);roam=page.evaluate('FarmActors.status()');assert all(a['moved']>12 for a in roam['animals']if a['id']!='dog'),roam;assert page.evaluate('!!IM.am_cow_viewer')
  # Restore a normal start before completing the whole user path.
  page.evaluate('FarmDay.newEntry()');wait("FarmDay.status().stage==='joy'",10)
  joys=['A friend checked in.','A warm cup of tea.','The dog kept me company.'];hen_frames=set();hidden_while_held=False
  for i,value in enumerate(joys):
   box=page.get_by_role('textbox',name="Today's joy",exact=True);box.fill(value);box.press('Enter');end=time.monotonic()+18
   while page.evaluate('FarmDay.status().joyIndex')==i and page.evaluate('FarmDay.status().stage')!='diaryMenu':
    state=page.evaluate('FarmDay.status()')
    if state['pickupFrame']is not None:
     hen_frames.add(state['pickupFrame']);hidden_while_held=hidden_while_held or page.evaluate("animals.find(a=>a.id==='hen').carried&&IM[animals.find(a=>a.id==='hen').key].width===1")
    assert time.monotonic()<end,(i,state,errors);page.wait_for_timeout(60)
   print('Completed joy',i+1,flush=True)
  assert page.evaluate('FarmDay.status().done')==[True]*3;assert len(hen_frames)>=3 and hidden_while_held,(hen_frames,hidden_while_held);assert not page.evaluate("animals.find(a=>a.id==='hen').carried")
  # Review is read-only and has proper wrapping even for long words.
  page.locator('#screen').focus();page.keyboard.press('ArrowDown');page.keyboard.press('Enter');assert page.evaluate('FarmDay.status().stage')=='viewDiary';assert page.evaluate('FarmDay.status().entries')==[];page.keyboard.press('Escape')
  assert page.evaluate("wrap('a'.repeat(120),41).every(x=>x.length<=41)&&wrap('a'.repeat(120),41).join('').length===120")
  # Refused storage cannot pretend the day is saved or leave for the spring.
  page.evaluate('window.denyDaySave=true');page.get_by_role('button',name='Write in diary',exact=True).click();page.wait_for_timeout(1000);failed=page.evaluate('FarmDay.status()');assert failed['stage']=='diaryMenu'and failed['entries']==[]and failed['saveError']
  page.evaluate('window.denyDaySave=false');page.get_by_role('button',name='Write in diary',exact=True).click();wait("FarmDay.status().stage==='saving'");saved=page.evaluate("JSON.parse(localStorage.getItem(FarmDay.status().storageKey))");assert len(saved['entries'])==1 and saved['entries'][0]['joys']==joys
  assert page.evaluate('FarmDay.status().scene')=='farm';wait("FarmDay.status().stage==='entering'",3);wait("FarmDay.status().springTime>=7.2",7);page.locator('#screen').screenshot(path='/workspace/gratitude-day-sequence/review/revision-door.png');wait("FarmDay.status().stage==='spring'",15);page.locator('#screen').screenshot(path='/workspace/gratitude-day-sequence/review/revision-spring.png');entry=page.evaluate('FarmDay.status().savedEntry');page.wait_for_timeout(21000);assert page.evaluate('FarmDay.status().stage')=='spring';assert page.evaluate('FarmDay.status().savedEntry')==entry
  audio=page.evaluate('OutdoorMockup.status().audioEvents');required=['watering','brush_recorded','cow_moo','sheep_baa','chicken_pickup','set_down','step','menu_select','menu_cursor','door_open','door_close','water_splash'];assert all(k in audio for k in required),(audio,required);assert audio.count('brush_recorded')==2 and audio.count('chicken_pickup')==1 and not any(k in audio for k in ['chicken_cluck','brush_stroke','milk','feed'])
  sounds=page.evaluate("Object.fromEntries(['watering','chicken_pickup','set_down','step','brush_recorded'].map(k=>{const b=engine.buffers[k];let power=0;const a=b.getChannelData(0);for(const v of a)power+=v*v;return[k,{seconds:b.duration,rms:Math.sqrt(power/a.length)}];}))");assert all(v['rms']>.00001 for v in sounds.values()),sounds
  page.get_by_role('button',name='Sound on',exact=True).click();page.wait_for_timeout(600);assert page.evaluate('muted&&engine.gain.gain.value<.01'),page.evaluate('({muted,gain:engine.gain.gain.value,state:engine.ctx.state,time:engine.ctx.currentTime,button:document.querySelector("#sound").textContent})');page.get_by_role('button',name='Sound off',exact=True).click();page.wait_for_timeout(600);assert page.evaluate('!muted&&engine.gain.gain.value>.49'),page.evaluate('({muted,gain:engine.gain.gain.value,state:engine.ctx.state})')
  with page.expect_download()as download:page.get_by_role('button',name='Export diary',exact=True).click()
  exported=json.loads(Path(download.value.path()).read_text());assert exported['entries'][0]['joys']==joys
  page.get_by_role('button',name='Diary',exact=True).click();assert page.evaluate('FarmDay.status().stage')=='viewDiary';page.locator('#screen').focus();page.keyboard.press('Escape');assert page.evaluate('FarmDay.status().stage')=='spring'
  assert page.evaluate("localStorage.getItem('hmGratitude.v1')")=='OWNER OLD DIARY';assert page.evaluate("JSON.parse(localStorage.getItem('hmGratitudeOutdoorMockup.v1')).joys[0]")=='Earlier preview text';assert set(page.evaluate('dayWrites'))=={'hmGratitudeFarmJournal.v1'}
  report.update(allThreeJoysAndCareComplete=True,henHiddenOnlyWhileHeld=True,pickupFramesObserved=sorted(hen_frames),reviewDoesNotCreateHistory=True,saveFailureRetainsTextAndStopsDeparture=True,savesBeforeSpring=True,oneHistoryEntry=True,remainsBathingAfter21Seconds=True,sourceAudioEvents=audio,recordedAudioNonSilent=sounds,wholeOutputMuteWorks=True,exportContainsLoggedDay=True,diaryReturnWorks=True,oldStorageRetained=True,onlyNewJournalKeyWritten=True)
  assert page.evaluate("DATA.audio.step.startsWith('data:audio/wav;base64,')&&Math.abs(engine.buffers.step.duration-.45)<.0001")
  report.update(ps1BootPrecedesTitle=True,titleMenuHasKeyboardAndClickableChoices=True,userSuppliedFootstepRetainedAtOriginalPitch=True,animalsRoamBeyondOldTether=True,chickenHasNoFeedStage=True,springEntranceUsesDoorReference=True)
  page.get_by_role('button',name='Diary',exact=True).click();page.evaluate("document.querySelector('#spring-recording').currentTime=25.85");page.wait_for_timeout(600);assert page.evaluate('FarmDay.status().springTime')<16;page.keyboard.press('Escape')
  # A fresh page/context loads persisted journal, not test-mutated globals.
  storage=ctx.storage_state();ctx.close();ctx=browser.new_context(storage_state=storage,viewport={'width':1000,'height':900});page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url));page.goto(url,timeout=90000);wait('window.FarmDay?.status().ready',100);page.get_by_role('button',name='Power on',exact=True).click();wait("FarmStartup.status().mode==='prompt'",30);page.get_by_role('button',name='Press Start',exact=True).click();page.get_by_role('menuitem',name='Continue',exact=True).click();wait("FarmDay.status().stage==='spring'",15);assert page.evaluate('FarmDay.status().savedEntry')==entry and len(page.evaluate('FarmDay.status().entries'))==1
  page.get_by_role('button',name='New entry',exact=True).click();wait("FarmDay.status().stage==='watering'");assert len(page.evaluate('FarmDay.status().entries'))==1 and page.evaluate('FarmDay.status().joys')==['','','']
  assert not errors,errors;assert all(r==url or r.startswith('blob:')or r.startswith('data:')for r in requests),requests
  report.update(savedDayContinuesInSpringWithoutDuplicate=True,explicitNewEntryRetainsHistory=True,noPageErrors=True,noExternalRequests=True);browser.close()
 server.shutdown();assert hashlib.sha256(original.read_bytes()).hexdigest()==basehash and hashlib.sha256(output.read_bytes()).hexdigest()==built_hash
report['limitations']=['Dog and care action cutouts retain video compression and slight edge residue.','Watering is a tonal-music-suppressed recording; brushing retains prior isolation.','The uploaded texture pages for clean dog sprites were not supplied.']
(repo/'tools/gratitude-farm/DAY-SEQUENCE-VERIFICATION.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
