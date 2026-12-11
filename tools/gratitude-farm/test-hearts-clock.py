"""Verify complete native hearts and centered dates/times in the browser's zone."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,shutil

repo=Path(__file__).resolve().parents[2]
cases=[('Asia/Manila','12 Sat','AM 2:07'),('America/Los_Angeles','11 Fri','AM 10:07')]
clocks=[]
with sync_playwright()as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for zone,day,clock in cases:
        context=browser.new_context(timezone_id=zone,viewport={'width':1000,'height':900})
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script("""(()=>{const NativeDate=Date;window.testClockTime=NativeDate.parse('2026-12-11T18:07:00Z');window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.testClockTime]));}static now(){return window.testClockTime;}};})()""")
        page.goto('http://127.0.0.1:3000/',timeout=90000)
        page.wait_for_function('()=>window.FarmDay?.status().ready&&IM.heartGlyph',timeout=100000)
        page.evaluate("""()=>{OutdoorMockup.enterFarm();window.hudCalls=[];const native=text;text=(s,x,y)=>{if(y===10||y===24)hudCalls.push({s,x,y});return native(s,x,y);};}""")
        page.wait_for_timeout(100)
        calls=page.evaluate('hudCalls.slice(-2)')
        assert [c['s']for c in calls]==[day,clock],(zone,calls)
        assert all(c['x']+len(c['s'])*4==336 for c in calls),calls
        page.evaluate('window.testClockTime+=60000');page.wait_for_timeout(100)
        assert page.evaluate('hudCalls.at(-1).s')==clock[:-2]+'08'
        clocks.append({'zone':zone,'day':day,'clock':clock,'centerX':336})
        if zone=='Asia/Manila':
            heart=page.evaluate("""()=>{
                const glyph=IM.heartGlyph,large=IM.heart,icon=document.querySelector('.farm-titlebar .farm-app-icon');
                const a=glyph.getContext('2d').getImageData(0,0,glyph.width,glyph.height).data;
                const b=large.getContext('2d').getImageData(0,0,large.width,large.height).data;
                const c=icon.getContext('2d').getImageData(0,0,icon.width,icon.height).data;
                const border=(p,w,h)=>{let n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((x===0||y===0||x===w-1||y===h-1)&&p[(y*w+x)*4+3])n++;return n;};
                let dark=0,match=true,tip=0;for(let y=0;y<glyph.height;y++)for(let x=0;x<glyph.width;x++){
                    const i=(y*glyph.width+x)*4;if(a[i+3]&&a[i]<230)dark++;if(y===glyph.height-1&&a[i+3])tip++;
                    for(let yy=0;yy<2;yy++)for(let xx=0;xx<2;xx++)for(let ch=0;ch<4;ch++){
                        if(a[i+ch]!==b[((1+y*2+yy)*large.width+1+x*2+xx)*4+ch])match=false;
                        if(a[i+ch]!==c[((2+y*2+yy)*icon.width+2+x*2+xx)*4+ch])match=false;
                    }
                }
                return{glyph:[glyph.width,glyph.height],reaction:[large.width,large.height],icon:[icon.width,icon.height],darkPixelsRetained:dark,bottomPointPixels:tip,exactNearestScaling:match,reactionBorder: border(b,large.width,large.height),iconBorder:border(c,icon.width,icon.height)};
            }""")
            assert heart['glyph']==[8,8] and heart['reaction']==[18,18] and heart['icon']==[20,20],heart
            assert heart['darkPixelsRetained']>0 and heart['bottomPointPixels']>0 and heart['exactNearestScaling'],heart
            assert heart['reactionBorder']==heart['iconBorder']==0,heart
            page.wait_for_function("()=>FarmDay.status().stage==='joy'",timeout=10000)
            page.evaluate("reaction={animal:animals.find(a=>a.id==='sheep'),at:performance.now()};drawFarm(performance.now())")
            page.locator('#screen').screenshot(path='/workspace/gratitude-day-sequence/review/clear-animal-heart.png')
            page.locator('.farm-titlebar').screenshot(path='/workspace/gratitude-day-sequence/review/clear-title-heart.png')
        assert not errors,errors
        context.close()
    browser.close()
report={'localClockCases':clocks,'updatesAtMinuteChange':True,'hudLinesCentered':True,'nativeHeart':heart,'noPageErrors':True}
(repo/'tools/gratitude-farm/HEART-CLOCK-VERIFICATION.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))
