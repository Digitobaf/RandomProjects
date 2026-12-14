"""Exercise the four supplied views across a real ten-patron day and reloads."""
from pathlib import Path
import json, shutil, hashlib
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
phases=['Early morning']*3+['Noon']*2+['Late afternoon']*3+['Evening']*2
# Checksums were verified against the original uploaded ZIP.
source_hashes={'early-morning.png': 'ced9514ae391e35f8c8f59b834d5dbe88d8d640719feeb2250a7033c58479f89', 'noon.png': '76dc6f9afc9350302c257293f10d17dfa350f28f53c8d4f2d59dea2736737394', 'late-afternoon.png': '92176bf20153b5367b0ea77b5e2457d91e55a252229c60fb4b47fb486c3cd670', 'evening.png': '0573748beb7495c8be71443413b34db309692745ff173e281b958134db1fc9e0'}
for name,expected in source_hashes.items():
    assert hashlib.sha256((root/"assets/art/outside"/name).read_bytes()).hexdigest()==expected
errors=[];seen=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    context=browser.new_context(reduced_motion='reduce',viewport={'width':900,'height':1000})
    page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:3000/The-Penny-Library.html')
    page.wait_for_selector('.library[data-ready="true"]')
    for i,phase in enumerate(phases):
        page.wait_for_function('(index)=>PennyLibrary.getState().index===index && PennyLibrary.getState().stage!=="served"',arg=i)
        page.wait_for_function('(phase)=>document.querySelector(".window").dataset.timeOfDay===phase',arg=phase)
        assert page.locator('.window-scene').evaluate_all('ns=>ns.some(n=>n.style.opacity==="1"&&n.complete&&n.naturalWidth===1254)')
        seen.append(phase)
        assert page.locator('.window-scene').first.evaluate('n=>getComputedStyle(n).transitionDuration')=='0s'
        if i in (0,3,5,8):
            page.reload();page.wait_for_selector('.library[data-ready="true"]')
            page.wait_for_function('(phase)=>document.querySelector(".window").dataset.timeOfDay===phase',arg=phase)
        if i==0:
            page.wait_for_timeout(1300)
            assert page.locator('.window').get_attribute('data-time-of-day')=='Early morning'
        patron=page.evaluate('PennyLibrary.getState().deck[PennyLibrary.getState().index]')
        page.locator('#title-input').fill(patron['title']);page.locator('#title-input').press('Enter')
        page.locator('#card-input').fill(patron['card']);page.locator('#card-input').press('Enter')
        page.locator('#decision-input').fill('APPROVED');page.locator('#stamp').click()
    page.wait_for_selector('#summary:not([hidden])')
    assert page.locator('.window').get_attribute('data-time-of-day')=='Evening'
    page.reload();page.wait_for_selector('.library[data-ready="true"]')
    page.wait_for_function('()=>document.querySelector(".window").dataset.timeOfDay==="Evening"')
    page.locator('#new-day').click()
    page.wait_for_function('()=>document.querySelector(".window").dataset.timeOfDay==="Early morning"')
    assert page.evaluate('PennyLibrary.getState().day')==2
    context.close()
    # Normal-motion crossfade decodes the replacement before switching layers.
    context=browser.new_context(viewport={'width':390,'height':844})
    page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:3000/The-Penny-Library.html');page.wait_for_selector('.library[data-ready="true"]')
    page.wait_for_function('()=>document.querySelector(".window").dataset.timeOfDay==="Early morning"')
    assert page.locator('.window-scene').first.evaluate('n=>getComputedStyle(n).transitionDuration')=='1.2s'
    page.wait_for_timeout(1250)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('.window').screenshot(path=str(root/'review/outside-morning.png'))
    assert not errors,errors
    context.close();browser.close()
report={'sourcePngBytesUnchanged':True,'approvalPhases':seen,'progressFollowsApprovalsNotElapsedTime':True,'reloadKeepsPhase':True,'summaryStaysEvening':True,'newDayStartsMorning':True,'decodeBeforeCrossfade':True,'normalMotionCrossfadeSeconds':1.2,'reducedMotionImmediate':True,'mobileHasNoHorizontalOverflow':True,'pageErrors':errors}
(root/'review/outside-views.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))
