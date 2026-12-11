"""Exercise the actual crate hit targets and optional dog care without logging a joy."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,shutil,hashlib,base64
repo=Path(__file__).resolve().parents[2]
spec=json.loads((repo/'tools/gratitude-farm/day-sequence/sources.json').read_text());raw=Path('/workspace/gratitude-day-sequence/preview/Gratitude-Farm.html').read_text();data=json.loads(raw.split('const DATA=',1)[1].split(';</script>',1)[0]);video=base64.b64decode(data['dogPickupVideo'].split(',',1)[1]);assert len(video)==spec['dogPickupRecording']['bytes'] and hashlib.sha256(video).hexdigest()==spec['dogPickupRecording']['sha256'];assert 'dog_pickup' not in data['audio']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1000,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""(()=>{if(!localStorage.getItem('hmGratitudeFarmJournal.v1')){const d=new Date(),date=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('hmGratitudeFarmJournal.v1',JSON.stringify({version:1,entries:[],draft:{id:'dog-care-test',date,joys:['A kind message.','A warm drink.',''],done:[true,false,false]},muted:false}));}const connect=AudioNode.prototype.connect;window.musicNodes=[];AudioNode.prototype.connect=function(target,...args){if(this instanceof AudioBufferSourceNode&&window.FarmDay&&this.buffer===engine?.buffers.farm_theme){window.musicGain=target;musicNodes.push(this);}return connect.call(this,target,...args);};})()""")
    page.goto('http://127.0.0.1:3000/',timeout=90000);page.wait_for_function('()=>window.FarmDay?.status().ready',timeout=100000)
    frames=page.evaluate("""()=>{const frames=DATA.animalMotion.dogFrames;return frames.map(f=>{const im=IM[f.key],p=im.getContext('2d').getImageData(0,0,im.width,im.height).data;let border=0,ink=0;for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++)if(p[(y*im.width+x)*4+3]){ink++;if(x===0||y===0||x===im.width-1||y===im.height-1)border++;}return{key:f.key,size:[im.width,im.height],anchor:f.anchor_feet,ink,border};});}""")
    assert len(frames)==13 and all(f['size']==[60,65] and f['border']==0 and f['ink']>350 and f['anchor'][1]==54 for f in frames),frames
    contact=page.evaluate("""()=>{const c=document.createElement('canvas');c.width=300;c.height=195;const q=c.getContext('2d');q.fillStyle='#708090';q.fillRect(0,0,c.width,c.height);DATA.animalMotion.dogFrames.forEach((f,i)=>q.drawImage(IM[f.key],i%5*60,Math.floor(i/5)*65));return c.toDataURL();}""")
    Path('/workspace/gratitude-day-sequence/review/dog-reference-runtime.png').write_bytes(base64.b64decode(contact.split(',',1)[1]))
    assert page.locator('.farm-volume-crate:visible').count()==0
    page.evaluate('OutdoorMockup.enterFarm()');page.wait_for_function('()=>window.musicGain',timeout=10000)
    stage=page.evaluate('FarmDay.status().stage');lower=page.get_by_role('button',name='Decrease music volume',exact=False);higher=page.get_by_role('button',name='Increase music volume',exact=False)
    lower.click();page.wait_for_timeout(200)
    assert page.evaluate('FarmDay.status().bgmVolume===.9&&Math.abs(musicGain.gain.value-.9)<.01&&engine.gain.gain.value===.5&&musicNodes.length===1')
    assert page.evaluate('FarmDay.status().stage')==stage
    for i in range(12):lower.click()
    page.wait_for_timeout(200);assert page.evaluate('FarmDay.status().bgmVolume===0&&musicGain.gain.value<.001&&engine.gain.gain.value===.5')
    for i in range(12):higher.click()
    page.wait_for_timeout(200);assert page.evaluate('FarmDay.status().bgmVolume===1&&musicGain.gain.value>.999&&musicNodes.length===1')
    for i in range(4):lower.click()
    assert page.evaluate("JSON.parse(localStorage.getItem('hmGratitudeFarmJournal.v1')).bgmVolume") == .6
    # The same targets track the drawn crates in a maximized, differently scaled viewport.
    page.get_by_role('button',name='Maximize Gratitude Farm',exact=True).click();higher.click();lower.focus();page.keyboard.press('Enter')
    assert page.evaluate('FarmDay.status().bgmVolume')==.6
    b=page.locator('#screen').bounding_box();page.screenshot(path='/workspace/gratitude-day-sequence/review/volume-crates.png',clip={'x':b['x']+298*b['width']/384,'y':b['y']+73*b['height']/288,'width':48*b['width']/384,'height':40*b['height']/288})
    page.get_by_role('button',name='Restore Gratitude Farm',exact=True).click()
    page.evaluate("if(FarmDay.status().stage==='watering')document.querySelector('#start').click()")
    page.wait_for_function("()=>FarmDay.status().stage==='joy'")
    before=page.evaluate('({joys:FarmDay.status().joys,done:FarmDay.status().done,index:FarmDay.status().joyIndex,entries:FarmDay.status().entries,input:document.querySelector("#joy").value})')
    def click_dog():
        d=page.evaluate("FarmActors.status().animals.find(a=>a.id==='dog')");b=page.locator('#screen').bounding_box();page.mouse.click(b['x']+d['x']*b['width']/384,b['y']+(d['y']-10)*b['height']/288)
    click_dog();page.wait_for_function("()=>FarmDay.status().stage==='dogCare'",timeout=15000)
    page.wait_for_function('()=>FarmDay.status().dogCare?.elapsed>.8',timeout=3000)
    carried=page.evaluate("({care:FarmDay.status().dogCare,dog:FarmActors.status().animals.find(a=>a.id==='dog'),pose:FarmActors.status().petePose,farmer:[farmer.x,farmer.y]})")
    assert carried['care']['carried'] and carried['dog']['pose']=='day_empty' and carried['pose'].startswith('day_dog_pickup_'),carried
    page.locator('#screen').screenshot(path='/workspace/gratitude-day-sequence/review/dog-cuddle.png')
    page.wait_for_function("()=>FarmDay.status().stage==='dogLoved'",timeout=5000)
    assert page.evaluate("reaction?.animal.id==='dog'&&!animals.find(a=>a.id==='dog').carried&&FarmGround.clear(animals.find(a=>a.id==='dog').x,animals.find(a=>a.id==='dog').y,...FarmGround.footprint.dog)")
    page.locator('#screen').screenshot(path='/workspace/gratitude-day-sequence/review/dog-loved-crates.png')
    page.wait_for_function("()=>FarmDay.status().stage==='joy'",timeout=4000)
    after=page.evaluate('({joys:FarmDay.status().joys,done:FarmDay.status().done,index:FarmDay.status().joyIndex,entries:FarmDay.status().entries,input:document.querySelector("#joy").value})')
    assert after==before,(before,after)
    # An interrupted lift always puts the dog back; it cannot leave a hidden dog.
    click_dog();page.wait_for_function("()=>FarmDay.status().stage==='dogCare'",timeout=15000)
    page.wait_for_function('()=>FarmDay.status().dogCare?.elapsed>.5',timeout=3000);page.keyboard.press('ArrowLeft');page.wait_for_timeout(100)
    assert page.evaluate("FarmDay.status().stage==='joy'&&!animals.find(a=>a.id==='dog').carried&&FarmActors.status().animals.find(a=>a.id==='dog').pose!=='day_empty'")
    assert page.evaluate('FarmDay.status().done')==before['done']
    page.reload(timeout=90000);page.wait_for_function('()=>window.FarmDay?.status().ready',timeout=100000)
    assert page.evaluate('FarmDay.status().bgmVolume')==.6
    assert not errors,errors
    browser.close()
report={'cratesChangeOnlyBgm':True,'stepsPercent':10,'clampedAtZeroAndOneHundred':True,'oneMusicSourceWhileAdjusting':True,'scaledWindowAndKeyboardTargets':True,'volumeRestoredAfterReload':True,'ownerReferenceDogLiftHoldSetDownHeart':True,'dogReferenceSha256':spec['dogPickupRecording']['sha256'],'nativeFrameSizesAndAnchors':frames,'voiceoverNotPlayed':True,'joysProgressAndTextUnchanged':True,'interruptedLiftRestoresDog':True,'noPageErrors':True}
(repo/'tools/gratitude-farm/CRATES-DOG-VERIFICATION.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
