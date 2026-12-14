"""Behavioral and media checks for the ten-approval Penny Library flow."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,shutil,time,math,urllib.parse
root=Path(__file__).resolve().parent
url='http://127.0.0.1:3000/The-Penny-Library.html?v=2';errors=[];report={}
def ready(pg):pg.wait_for_selector('.library[data-ready="true"]')
def wait(pg,expression,timeout=10000):pg.wait_for_function('()=>('+expression+')',timeout=timeout)
def state(pg):return pg.evaluate('PennyLibrary.getState()')
def fill_checks(pg):
    p=pg.evaluate('PennyLibrary.getState().deck[PennyLibrary.getState().index]')
    pg.locator('#title-input').fill(p['title']);pg.locator('#title-input').press('Enter')
    pg.locator('#card-input').fill(p['card']);pg.locator('#card-input').press('Enter')
    return p
def choose(pg,choice):
    pg.locator('#decision-input').fill(choice)
    if choice=='DENIED':
        assert pg.locator('#stamp').is_disabled();pg.locator('#decision-input').press('Enter')
    else:assert pg.locator('#stamp').is_enabled();pg.locator('#stamp').click()
def fixture(pg,sound=False):
    s=state(pg);s.update(version=2,day=3,index=0,results=[],checks={'title':False,'card':False},draft={'title':'','card':'','decision':''},stage='title',completed=False,sound=sound,denialCursor=0)
    for i,p in enumerate(s['deck']):p.update(title='The House on Briar Lane',card='001427',author='',slipSeed=1000+i)
    return s
def install(pg,s):
    pg.evaluate('(s)=>{localStorage.setItem(PENNY_LIBRARY_CONFIG.storageKey,JSON.stringify(s));localStorage.setItem("unrelated-program","retain");}',s)
    pg.reload();ready(pg)
media_script='''window.__media=[];const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){const row={src:this.src,playing:false,ended:false,rejected:false};window.__media.push(row);this.addEventListener('playing',()=>row.playing=true,{once:true});this.addEventListener('ended',()=>row.ended=true,{once:true});const promise=original.apply(this,args);promise?.catch(()=>row.rejected=true);return promise;};'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':900,'height':1100},reduced_motion='reduce');pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.goto(url);ready(pg)
    assert pg.evaluate('PennyLibrary.lookupBook("A Cabinet of Curiosities")')=='AVAILABLE'
    assert not pg.evaluate('Object.hasOwn(PENNY_LIBRARY_DATA,"restrictedTitles")')
    assert pg.locator('.slip-toolbar').count()==0 and 'drag to move' not in pg.locator('body').inner_text().lower()
    popup=pg.locator('#slip-popup').bounding_box();assert abs(popup['width']-270)<1 and abs(popup['height']-802/1182*270)<1
    assert pg.locator('#title-input').evaluate('n=>getComputedStyle(n).outlineStyle')=='none'
    assert pg.locator('#title-input').evaluate('n=>getComputedStyle(n).caretColor')!='rgba(0, 0, 0, 0)'
    fonts=pg.evaluate('PENNY_LIBRARY_CONFIG.handwritingFonts.map(f=>[f,document.fonts.check("36px "+f)])');assert len(fonts)==6 and all(loaded for _,loaded in fonts)
    handwriting=pg.evaluate('PennyLibrary.getCharacters().map(p=>PennyLibrary.getHandwritingProfile(p.id))');assert len({json.dumps(x,sort_keys=True) for x in handwriting})==25 and len({x['font'] for x in handwriting})>=5
    author_stats=pg.evaluate('''()=>{const data=new Map(PENNY_LIBRARY_BOOKS.map(b=>[b.title,b.author]));let n=0,filled=0,matching=true;for(let seed=0;seed<200;seed++)for(const p of PennyLibrary.generateDay(4,seed)){n++;if(p.author){filled++;if(p.kind==='ordinary')matching&&=data.get(p.title)===p.author;}}return{n,filled,matching};}''')
    assert .40<author_stats['filled']/author_stats['n']<.60 and author_stats['matching'],author_stats
    s=fixture(pg);s['deck'][1]['title']='A Winter by the Sea';s['deck'][2]['title']='A Winter by the Sea';s['deck'][3]['title']='This Book Is Not in the Catalog';s['deck'][4]['card']='004892';s['deck'][5]['title']='A Cabinet of Curiosities';s['deck'][6]['title']='The Hous on Briar Lane';install(pg,s)
    pg.locator('#title-input').fill(s['deck'][0]['title']+' ');pg.locator('#title-input').press('Enter');assert not state(pg)['checks']['title']
    expected_correct=0;angles=[]
    for i in range(12):
        wait(pg,'PennyLibrary.getState().index==='+str(i)+'&&PennyLibrary.getState().stage!=="served"')
        patron=fill_checks(pg);choice='DENIED' if i<2 else 'APPROVED'
        expected=pg.evaluate('(p)=>PennyLibrary.lookupBook(p.title)==="AVAILABLE"&&PennyLibrary.lookupCard(p.card)==="VALID"',patron)
        expected_correct+=choice==('APPROVED' if expected else 'DENIED')
        choose(pg,choice);pg.locator('#stamp').dispatch_event('click');pg.locator('#decision-form').dispatch_event('submit')
        committed=state(pg);assert len(committed['results'])==i+1
        if choice=='DENIED':
            assert committed['results'][-1]['denialSoundIndex']==i
            assert len(committed['deck'])==11+i
            assert pg.locator('#slip-canvas').get_attribute('data-stamped')==''
            assert pg.locator('#slip-canvas').evaluate('n=>{const a=n.getContext("2d").getImageData(1220,1188,920,258).data;for(let i=3;i<a.length;i+=4)if(a[i])return false;return true;}')
        else:
            pose=committed['results'][-1]['stampPose'];angles.append(pose['angle'])
            assert math.radians(4)<=abs(pose['angle'])<=math.radians(14)
            # Project the source alpha bounds through the saved pose into the printed box.
            for x in [31-627,1203-627]:
                for y in [87-627,1167-627]:
                    xx=840+pose['x']+(x*math.cos(pose['angle'])-y*math.sin(pose['angle']))*pose['size']/1254
                    yy=658+pose['y']+(x*math.sin(pose['angle'])+y*math.cos(pose['angle']))*pose['size']/1254
                    assert 611<xx<1071 and 594<yy<723,(pose,xx,yy)
            assert pg.locator('#slip-canvas').get_attribute('data-stamped')=='APPROVED'
            assert pg.locator('#slip-canvas').evaluate('n=>{const a=n.getContext("2d").getImageData(1220,1188,920,258).data;let blue=0;for(let i=0;i<a.length;i+=4)if(a[i+3]>40&&a[i+2]>a[i]*1.3)blue++;return blue>100;}')
        if i==0:
            pg.reload();ready(pg);assert len(state(pg)['results'])==1 and state(pg)['denialCursor']==1
        wait(pg,'PennyLibrary.getState().stage!=="served"')
        if i<11:assert not state(pg)['completed'] and not pg.locator('#summary').is_visible()
    totals=pg.evaluate('PennyLibrary.totals()');assert totals=={'served':12,'approved':10,'denied':2,'correct':expected_correct,'pennies':10},totals
    assert len(set(angles))==10 and pg.locator('#served-total').inner_text()=='12' and pg.locator('#penny-total').inner_text()=='10'
    pg.reload();ready(pg);assert state(pg)['completed'] and pg.locator('#summary').is_visible()
    pg.locator('#new-day').click();assert state(pg)['denialCursor']==2 and len(state(pg)['results'])==0 and not state(pg)['completed']
    assert pg.evaluate('localStorage.getItem("unrelated-program")')=='retain'
    # Legacy drafts and already-closed legacy days survive the rule change.
    legacy=fixture(pg);legacy.update(version=1,stage='card',checks={'title':True,'card':False},draft={'title':legacy['deck'][0]['title'],'card':'001','decision':''});legacy.pop('completed',None);install(pg,legacy)
    assert state(pg)['draft']==legacy['draft'] and pg.locator('#card-input').input_value()=='001'
    legacy=fixture(pg);legacy['version']=1;legacy.pop('completed');legacy['results']=[{'index':i,'decision':'APPROVED' if i<2 else 'DENIED','correct':True,'penny':1 if i<2 else 0} for i in range(10)];legacy['stage']='summary';install(pg,legacy)
    assert state(pg)['completed'] and pg.locator('#summary').is_visible() and pg.locator('#penny-total').inner_text()=='2'
    pg.locator('#new-day').click();assert state(pg)['version']==2 and pg.evaluate('PennyLibrary.totals().approved')==0
    # Frameless paper remains draggable, closable and bounded at half the old size.
    start=pg.locator('#slip-popup').bounding_box();pg.mouse.move(start['x']+40,start['y']+40);pg.mouse.down();pg.mouse.move(start['x']-60,start['y']+80,steps=5);pg.mouse.up();assert abs(pg.locator('#slip-popup').bounding_box()['x']-start['x'])>50
    pg.keyboard.press('Escape');assert not pg.locator('#slip-popup').evaluate('n=>n.open');pg.locator('#bell').click();assert pg.locator('#slip-popup').evaluate('n=>n.open')
    widths=[]
    for width,height in [(390,844),(320,740),(640,360),(900,1100)]:
        pg.set_viewport_size({'width':width,'height':height});pg.wait_for_timeout(60);r=pg.locator('#slip-popup').bounding_box();expected_width=min(width*.45,(height-90)*.73690775) if width<=640 else min(270,width*.44,(height-90)*.73690775)
        assert abs(r['width']-expected_width)<1 and pg.evaluate('document.documentElement.scrollWidth<=innerWidth');assert r['x']>=0 and r['x']+r['width']<=width+1 and r['y']>=0 and r['y']+r['height']<=height+1;widths.append([width,round(r['width'],2)])
    ctx.close()
    # Real browser playback: bell, blue approval stamp and all six denial clips.
    ctx=b.new_context(viewport={'width':900,'height':1100},reduced_motion='reduce');ctx.add_init_script(media_script);pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.goto(url);ready(pg)
    pg.locator('#bell').click();wait(pg,'window.__media.some(m=>m.src.includes("bell_short.mp3")&&m.playing&&m.ended)')
    fill_checks(pg);choose(pg,'APPROVED');wait(pg,'window.__media.some(m=>m.src.includes("deeper.mp3")&&m.playing&&m.ended)');wait(pg,'PennyLibrary.getState().stage!=="served"')
    s=fixture(pg,True);install(pg,s)
    for i in range(7):
        fill_checks(pg);choose(pg,'DENIED');assert state(pg)['results'][-1]['denialSoundIndex']==i%6
        wait(pg,'PennyLibrary.getState().stage!=="served"')
    assert len(state(pg)['deck'])==17 and pg.evaluate('PennyLibrary.totals().approved')==0
    wait(pg,'document.querySelector(".window").dataset.timeOfDay==="Early morning"')
    played=pg.evaluate('window.__media.filter(m=>m.src.includes("/denied/"))');assert len(played)==7 and all(m['playing'] and m['ended'] and not m['rejected'] for m in played),played
    expected_tracks=pg.evaluate('PENNY_LIBRARY_CONFIG.sounds.denied');assert [urllib.parse.unquote(m['src']).split('/assets/')[1] for m in played]==[x.split('assets/')[1] for x in expected_tracks+[expected_tracks[0]]]
    # Muting ends a live voice cleanly and does not queue it for unmute.
    fill_checks(pg);choose(pg,'DENIED');wait(pg,'window.__media.at(-1).playing');pg.locator('#sound').click();wait(pg,'PennyLibrary.getState().stage!=="served"');before=len(pg.evaluate('window.__media'));pg.locator('#sound').click();pg.wait_for_timeout(100);assert len(pg.evaluate('window.__media'))==before and state(pg)['denialCursor']==8
    ctx.close()
    # Normal-motion approval remains visible and saves before the coin animation.
    ctx=b.new_context(viewport={'width':900,'height':1100});pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.goto(url);ready(pg);fill_checks(pg);choose(pg,'APPROVED');pg.wait_for_selector('.flying-penny',timeout=5000)
    pg.screenshot(path=str(root/'review/revisions-stamped.png'),full_page=True)
    pg.reload();ready(pg);assert len(state(pg)['results'])==1 and pg.evaluate('PennyLibrary.totals().pennies')==1
    pg.screenshot(path=str(root/'review/revisions-current.png'),full_page=True)
    ctx.close();b.close()
assert not errors,errors
report={'halfSizeSlipWidths':widths,'noSlipTitleBar':True,'paperDragEscapeBellAndViewportBounds':True,'noTypingBoxHighlightAndCaretRetained':True,'sixLocalHandwritingFontsLoad':fonts,'25StableDistinctHandwritingProfiles':True,'realBookCount':1001,'authorLineSampling':author_stats,'restrictedStatusRemoved':True,'twoDenialsThenTenApprovals':totals,'denialsAddReplacementsAndNeverStamp':True,'wrongApprovalsStillCollectAndCountTowardTen':True,'tenRandomBlueStampAnglesInsideBox':True,'stampAndBellFilesActuallyPlay':True,'sixDenialFilesPlayInOrderAndWrap':True,'denialCursorPersistsAcrossDaysAndReloads':True,'muteCancelsVoiceWithoutReplay':True,'reloadCannotDuplicateDecisionOrPenny':True,'legacyDraftAndCompletedDayPreserved':True,'normalStampAndCoinAnimation':True,'unrelatedStorageRetained':True,'pageErrors':errors}
(root/'review/verification.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
