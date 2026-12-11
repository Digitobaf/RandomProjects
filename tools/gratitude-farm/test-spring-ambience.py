"""Check the owner's loop, gapless playback, scene lifetime, mute and XP pause."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,hashlib,json,shutil

repo=Path(__file__).resolve().parents[2]
spec=json.loads((repo/'tools/gratitude-farm/day-sequence/sources.json').read_text())
record=spec['looseAudio']['spring_ambience']
raw=Path('/workspace/gratitude-day-sequence/preview/Gratitude-Farm.html').read_text()
data=json.loads(raw.split('const DATA=',1)[1].split(';</script>',1)[0])
audio=base64.b64decode(data['audio']['spring_ambience'].split(',',1)[1])
assert len(audio)==record['bytes'] and hashlib.sha256(audio).hexdigest()==record['sha256']
with sync_playwright()as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1000,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""(()=>{const d=new Date(),date=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('hmGratitudeFarmJournal.v1',JSON.stringify({version:1,entries:[],draft:{id:'ambience-test',date,joys:['A friend.','A warm drink.','A quiet evening.'],done:[true,true,true]},muted:false}));window.ambienceNodes=[];window.ambienceStops=0;const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;AudioBufferSourceNode.prototype.start=function(...args){if(window.FarmDay&&this.context===engine?.ctx&&this.buffer===engine?.buffers.spring_ambience)ambienceNodes.push(this);return start.apply(this,args);};AudioBufferSourceNode.prototype.stop=function(...args){if(ambienceNodes.includes(this))ambienceStops++;return stop.apply(this,args);};})()""")
    page.goto('http://127.0.0.1:3000/',timeout=90000)
    page.wait_for_function('()=>window.FarmDay?.status().ready',timeout=100000)
    assert page.evaluate('ambienceNodes.length')==0
    page.evaluate('OutdoorMockup.enterFarm()')
    page.get_by_role('button',name='Write in diary',exact=True).click()
    page.wait_for_function("()=>FarmDay.status().scene==='spring'",timeout=8000)
    page.wait_for_timeout(200)
    assert page.evaluate('ambienceNodes.length===1&&ambienceNodes[0].loop&&ambienceNodes[0].playbackRate.value===1&&ambienceNodes[0].detune.value===0')
    loop=page.evaluate("""async()=>{
        const b=engine.buffers.spring_ambience,rate=b.sampleRate,ctx=new OfflineAudioContext(b.numberOfChannels,Math.ceil(rate*.5),rate),s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=0;s.loopEnd=b.duration;s.connect(ctx.destination);s.start(0,b.duration-.2);const rendered=await ctx.startRendering();let error=0,energy=0;for(let ch=0;ch<b.numberOfChannels;ch++){const a=rendered.getChannelData(ch),ref=b.getChannelData(ch);for(let i=Math.round(rate*.22);i<Math.round(rate*.45);i++){const wanted=ref[i-Math.round(rate*.2)];error=Math.max(error,Math.abs(a[i]-wanted));energy+=a[i]*a[i];}}return{duration:b.duration,loopEnd:ambienceNodes[0].loopEnd,maxWrapError:error,energyAfterWrap:energy};
    }""")
    assert 140<loop['duration']<150 and loop['maxWrapError']<.001 and loop['energyAfterWrap']>0,loop
    page.get_by_role('button',name='Sound on',exact=True).click();assert page.evaluate('engine.gain.gain.value===0&&ambienceNodes.length===1')
    page.get_by_role('button',name='Sound off',exact=True).click();assert page.evaluate('engine.gain.gain.value===.5&&ambienceNodes.length===1')
    page.get_by_role('button',name='Minimize Gratitude Farm',exact=True).click();page.wait_for_timeout(200)
    assert page.evaluate("engine.ctx.state==='suspended'&&ambienceNodes.length===1")
    page.get_by_role('button',name='Restore Gratitude Farm',exact=True).click();page.wait_for_timeout(200)
    assert page.evaluate("engine.ctx.state==='running'&&ambienceNodes.length===1&&ambienceStops===0")
    page.wait_for_function("()=>FarmDay.status().stage==='spring'",timeout=10000)
    page.get_by_role('button',name='New entry',exact=True).click()
    assert page.evaluate("FarmDay.status().scene==='farm'&&ambienceStops===1")
    page.wait_for_timeout(300);assert page.evaluate('ambienceNodes.length')==1
    assert not errors,errors
    browser.close()
report={'sourceSha256':record['sha256'],'originalMp3BytesUnchanged':True,'loop':loop,'singleLoopOnSceneEntry':True,'muteUnmuteWithoutRestart':True,'xpMinimizeResumeWithoutDuplicate':True,'stopsWhenReturningToFarm':True,'noPageErrors':True}
(repo/'tools/gratitude-farm/SPRING-AMBIENCE-VERIFICATION.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))
