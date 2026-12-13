"""Behavioral checks for the standalone game; no Casey files are read or changed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,shutil,time
root=Path(__file__).resolve().parent;url='http://127.0.0.1:3000/The-Penny-Library.html';errors=[];report={}
cases=[('The House on Briar Lane','001427','APPROVED',True),('A Winter by the Sea','001427','APPROVED',False),('A Cabinet of Curiosities','001427','DENIED',True),('The Smallest Garden','004892','DENIED',True),('A Book That Is Not Here','001427','DENIED',True),('The Hous on Briar Lane','001427','DENIED',True),('The Station Cat','001427','DENIED',False),('The Paper Boat','004892','DENIED',True),('The Violet Notebook','004892','DENIED',True),('Letters from the Orchard','001427','APPROVED',True)]
deck=[{'name':'Patron '+str(i+1),'title':t,'card':c,'art':i%4,'slipSeed':i*1741+1,'greeting':'A book for the evening, please.'}for i,(t,c,_,_)in enumerate(cases)]
fixture={'version':1,'day':2,'deck':deck,'index':0,'results':[],'checks':{'title':False,'card':False},'draft':{'title':'','card':'','decision':''},'stage':'title','sound':True}
def wait(expression,timeout=5000):
 deadline=time.monotonic()+timeout/1000
 while time.monotonic()<deadline:
  if pg.evaluate('()=>('+expression+')'):return
  pg.wait_for_timeout(30)
 raise AssertionError('Timed out: '+expression)

with sync_playwright()as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':900,'height':1100},reduced_motion='reduce');pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.add_init_script("if(!localStorage.getItem('__penny_fixture')){localStorage.setItem('thePennyLibrary.standalone.v1',"+json.dumps(json.dumps(fixture))+ ");localStorage.setItem('__penny_fixture','yes');localStorage.setItem('__other_program','retain');}");pg.goto(url);pg.wait_for_selector('.library[data-ready="true"]');pg.wait_for_timeout(150)
 assert pg.evaluate('PennyLibrary.getState().deck.length')==10;assert pg.evaluate('document.fonts.check("36px PennyHand")');assert pg.locator('#title-input').evaluate('n=>n===document.activeElement')
 # No clock advances a waiting request, and mismatched transcription is not a lookup.
 pg.wait_for_timeout(1200);assert pg.evaluate('PennyLibrary.getState().index')==0
 pg.locator('#title-input').fill(cases[0][0]+' ');pg.locator('#title-input').press('Enter');assert not pg.evaluate('PennyLibrary.getState().checks.title');assert pg.locator('#card-input').is_disabled()
 for i,(title,card,choice,expected)in enumerate(cases):
  wait('PennyLibrary.getState().index==='+str(i));pg.locator('#title-input').fill(title);pg.locator('#title-input').press('Enter');assert pg.locator('#card-input').evaluate('n=>n===document.activeElement')
  if i==0:
   pg.locator('#card-input').fill('000000');pg.locator('#card-input').press('Enter');assert not pg.evaluate('PennyLibrary.getState().checks.card')
  pg.locator('#card-input').fill(card);pg.locator('#card-input').press('Enter');assert pg.locator('#decision-input').evaluate('n=>n===document.activeElement')
  pg.locator('#decision-input').fill(choice.lower());assert pg.locator('#stamp').is_disabled();pg.locator('#decision-input').fill(choice);assert pg.locator('#stamp').is_enabled()
  # No extra Enter is needed between typing the register decision and clicking the stamp.
  pg.locator('#stamp').click();pg.locator('#stamp').dispatch_event('click');assert pg.evaluate('PennyLibrary.getState().results.length')==i+1
  assert pg.evaluate('PennyLibrary.getState().results.at(-1).correct')==expected
  if i==0:
   pg.reload();pg.wait_for_selector('.library[data-ready="true"]');assert pg.evaluate('PennyLibrary.getState().index')==1 and pg.evaluate('PennyLibrary.totals().pennies')==1
  else:wait("PennyLibrary.getState().stage!=='served'")
 assert pg.locator('#summary').is_visible();assert pg.locator('#served-total').inner_text()=='10';assert pg.locator('#correct-total').inner_text()=='8';assert pg.locator('#penny-total').inner_text()=='3'
 pg.screenshot(path=str(root/'review/summary.png'),full_page=True)
 pg.reload();pg.wait_for_selector('.library[data-ready="true"]');assert pg.locator('#summary').is_visible();assert pg.evaluate("localStorage.getItem('__other_program')")=='retain'
 pg.locator('#new-day').click();assert pg.evaluate('PennyLibrary.getState().day')==3 and pg.evaluate('PennyLibrary.getState().deck.length')==10 and pg.evaluate('PennyLibrary.totals().served')==0
 # Generated slips vary, remain deterministic for a seed and contain real data/misspelling wrinkles.
 gen=pg.evaluate('''()=>{let decks=[];for(let s=0;s<50;s++)decks.push(PennyLibrary.generateDay(4,s));return{same:JSON.stringify(PennyLibrary.generateDay(4,91))===JSON.stringify(PennyLibrary.generateDay(4,91)),decks}}''');assert gen['same'] and all(len(d)==10 for d in gen['decks']);assert any(p['kind']=='misspelling'for d in gen['decks']for p in d);assert any(p['kind']=='unknown'for d in gen['decks']for p in d);assert len(set(d[0]['name']for d in gen['decks']))>10
 # Portrait layouts have no horizontal overflow, and every configured image loads.
 sizes=[]
 for width,height in [(550,1000),(390,844),(320,740)]:
  pg.set_viewport_size({'width':width,'height':height});pg.wait_for_timeout(60);assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth'),width;sizes.append([width,height])
 assert pg.locator('[data-art]').evaluate_all('ns=>ns.every(n=>n.complete&&n.naturalWidth>0)')
 pg.set_viewport_size({'width':390,'height':844});pg.screenshot(path=str(root/'review/mobile.png'),full_page=True)
 ctx.close()
 # Check the normal animation path, including a penny on the counter and reload during its flight.
 ctx=b.new_context(viewport={'width':900,'height':1100});pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));requests=[];pg.on('request',lambda r:requests.append(r.url));pg.goto(url);pg.wait_for_selector('.library[data-ready="true"]');pg.wait_for_timeout(150);patron=pg.evaluate('PennyLibrary.getState().deck[0]')
 pg.locator('#title-input').press_sequentially(patron['title'],delay=2);pg.locator('#title-input').press('Enter');pg.locator('#card-input').press_sequentially(patron['card'],delay=2);pg.locator('#card-input').press('Enter');pg.locator('#decision-input').press_sequentially('APPROVED');pg.locator('#stamp').click();pg.wait_for_selector('.flying-penny',timeout=2000);pg.screenshot(path=str(root/'review/penny-in-flight.png'),full_page=True)
 pg.reload();pg.wait_for_selector('.library[data-ready="true"]');assert pg.evaluate('PennyLibrary.getState().index')==1 and pg.evaluate('PennyLibrary.totals().pennies')==1;assert pg.locator('.flying-penny').count()==0
 pg.locator('#sound').click();assert pg.locator('#sound').get_attribute('aria-pressed')=='false';pg.locator('#sound').click();assert pg.locator('#sound').get_attribute('aria-pressed')=='true'
 assert all(r.startswith('http://127.0.0.1:3000/')for r in requests),requests
 pg.screenshot(path=str(root/'review/desktop.png'),full_page=True);assert not errors,errors;ctx.close();b.close()
report={'tenPatronDay':True,'exactTitleAndCardTranscription':True,'leadingZeroCardsRetained':True,'availableCheckedOutRestrictedUnknownMisspelledAndExpiredCases':True,'registerNeedsExactUppercase':True,'noExtraEnterBeforeStamp':True,'wrongApprovalStillCollectsPenny':True,'wrongDenialCollectsNone':True,'summary':{'served':10,'correct':8,'pennies':3},'doubleStampDoesNotDoubleCharge':True,'reloadDuringStampAndCoinDoesNotDuplicate':True,'daySummaryPersists':True,'newDayResetsDailyCounts':True,'seededProceduralVariety':True,'noDeadlineWhileWaiting':True,'portraitWidths':sizes,'allArtworkAndHandwritingFontLoad':True,'soundToggle':True,'normalStampAndPennyAnimations':True,'unrelatedStorageUnchanged':True,'noExternalRuntimeRequests':True,'noPageErrors':True,'fileUrlTest':'Cloud Chromium blocks file URLs by administrator policy; no browser policy was changed.'}
(root/'review/verification.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
