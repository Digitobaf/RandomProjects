(()=>{'use strict';
const C=window.PENNY_LIBRARY_CONFIG,D=window.PENNY_LIBRARY_DATA,$=s=>document.querySelector(s),clone=v=>JSON.parse(JSON.stringify(v));
if(!C||!D?.cardNumbers?.length||!C.art.patrons?.length){$('#work-status').textContent='The library lists could not load.';return;}
const target=C.approvalsPerDay??C.patronsPerDay??10;
const catalog=(window.PENNY_LIBRARY_BOOKS?.length?window.PENNY_LIBRARY_BOOKS:D.bookTitles.map(title=>({title,author:D.bookAuthors?.[title]||''})));
const books=new Set([...catalog.map(b=>b.title),...(D.bookTitles||[])]),checked=new Set(D.checkedOutTitles||[]),cards=new Set(D.cardNumbers),expired=new Set(D.expiredCards||[]);
const authorOf=t=>D.bookAuthors?.[t]??catalog.find(b=>b.title===t)?.author??'';
const bookStatus=t=>!books.has(t)?'NOT IN CATALOG':checked.has(t)?'CHECKED OUT':'AVAILABLE';
const cardStatus=n=>!cards.has(n)?'NOT VALID':expired.has(n)?'EXPIRED':'VALID';
const correctDecision=p=>bookStatus(p.title)==='AVAILABLE'&&cardStatus(p.card)==='VALID'?'APPROVED':'DENIED';
function random(seed){return()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function hash(text){let h=2166136261;for(const ch of String(text))h=Math.imul(h^ch.codePointAt(0),16777619);return h>>>0;}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const pick=(a,r)=>a[Math.floor(r()*a.length)];
const characters=C.art.patrons.map((src,art)=>{const filename=decodeURIComponent(src.split('/').pop()).replace(/\.[^.]+$/,'');const id=filename.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');return{id,src,art,name:D.patronNames[art]||filename,...C.patronLayout?.[id]};});
const characterById=new Map(characters.map(p=>[p.id,p]));
function requestFor(person,r,book=pick(catalog,r),card=pick(D.cardNumbers,r),intro=false){
 let title=book.title,sourceTitle=title,kind='ordinary';
 if(!intro&&r()<.17){if(r()<.55&&title.length>4){const at=1+Math.floor(r()*(title.length-2));title=title.slice(0,at)+title.slice(at+1);kind='misspelling';}else{title=pick(D.unknownTitles?.length?D.unknownTitles:['The Uncatalogued Volume'],r);sourceTitle='';kind='unknown';}while(books.has(title))title+=' II';}
 if(intro){book=pick(catalog.filter(b=>bookStatus(b.title)==='AVAILABLE'),r);title=sourceTitle=book.title;card=pick(D.cardNumbers.filter(n=>cardStatus(n)==='VALID'),r);}
 const author=r()<(C.authorProbability??.5)?authorOf(sourceTitle):'';
 return{name:person.name,patronId:person.id,art:person.art,title,card,author,kind,slipSeed:Math.floor(r()*0xffffffff),greeting:pick(D.greetings?.length?D.greetings:['Hello. May I borrow this?'],r)};
}
function makeDay(day,seed){const r=random(seed),people=shuffle(characters,r),titles=shuffle(catalog,r),numbers=shuffle(D.cardNumbers,r);return Array.from({length:target},(_,i)=>requestFor(people[i%people.length],r,titles[i%titles.length],numbers[i%numbers.length],day===1&&i===0));}
const seed=()=>Math.floor(Math.random()*0xffffffff);
function fresh(day=1,sound=true,denialCursor=0){return{version:2,day,deck:makeDay(day,seed()),index:0,results:[],checks:{title:false,card:false},draft:{title:'',card:'',decision:''},stage:'title',sound,denialCursor,completed:false};}
let state;
try{const saved=JSON.parse(localStorage.getItem(C.storageKey));if([1,2].includes(saved?.version)&&Number.isInteger(saved.day)&&saved.day>0&&Array.isArray(saved.deck)&&saved.deck.length&&saved.deck.every(p=>p&&typeof p.name==='string'&&typeof p.title==='string'&&typeof p.card==='string')&&Array.isArray(saved.results)&&saved.results.length<=saved.deck.length&&saved.results.every((r,i)=>r.index===i&&['APPROVED','DENIED'].includes(r.decision)&&typeof r.correct==='boolean'))state=saved;}catch{}
state=state||fresh();
const oldCompleted=state.version===1&&state.stage==='summary';
state.version=2;state.index=state.results.length;state.completed=Boolean(state.completed||oldCompleted||state.results.filter(r=>r.decision==='APPROVED').length>=target);
state.denialCursor=Number.isSafeInteger(state.denialCursor)&&state.denialCursor>=0?state.denialCursor:0;
state.checks=state.checks||{title:false,card:false};state.draft=state.draft||{title:'',card:'',decision:''};state.sound=state.sound!==false;
if(state.stage==='served'){state.checks={title:false,card:false};state.draft={title:'',card:'',decision:''};state.stage='title';}
if(state.completed)state.stage='summary';else if(state.stage==='summary')state.stage='title';
// Migrate waiting portraits without changing books, card drafts or completed decisions.
{
 const used=new Set(state.deck.slice(0,state.index).map(p=>p.patronId).filter(id=>characterById.has(id)));
 const reserved=new Set(state.deck.slice(state.index).map(p=>p.patronId).filter(id=>characterById.has(id)));
 const available=shuffle(characters.filter(p=>!used.has(p.id)&&!reserved.has(p.id)),random(state.deck[0]?.slipSeed||state.day));
 for(const p of state.deck.slice(state.index)){
  let person=characterById.get(p.patronId);if(!person||used.has(person.id))person=available.shift()||characters.find(c=>!used.has(c.id))||characters[p.art%characters.length]||characters[0];
  p.patronId=person.id;p.art=person.art;p.name=person.name;used.add(person.id);
  if(!Object.hasOwn(p,'author'))p.author=random(hash('author:'+p.slipSeed))()<(C.authorProbability??.5)?authorOf(p.title):'';
 }
}
const approved=()=>state.results.filter(r=>r.decision==='APPROVED').length;
function ensureWaiting(){
 if(state.completed)return;
 while(state.deck.length-state.results.length<target-approved()){
  const r=random(hash(state.day+':'+state.deck[0].slipSeed+':'+state.deck.length)),used=new Set(state.deck.map(p=>p.patronId));
  const unused=characters.filter(p=>!used.has(p.id)),pool=unused.length?unused:characters.filter(p=>p.id!==state.deck.at(-1).patronId);
  state.deck.push(requestFor(pick(pool.length?pool:characters,r),r));
 }
}
ensureWaiting();
let busy=false,storageFailed=false;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function persist(){try{localStorage.setItem(C.storageKey,JSON.stringify(state));if(storageFailed){storageFailed=false;$('#storage-note').hidden=true;}}catch{storageFailed=true;$('#storage-note').hidden=false;$('#storage-note').textContent='Progress will stay in this window for now.';}}
class Sounds{
 constructor(){this.ctx=null;this.master=null;this.last=0;this.voices=new Map();}
 unlock(){if(!state.sound)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!this.ctx){this.ctx=new AC();this.master=this.ctx.createGain();this.master.connect(this.ctx.destination);}this.master.gain.value=1;if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});}
 play(kind,file=C.sounds?.[kind]){
  if(!state.sound)return Promise.resolve();const now=performance.now();if(kind==='key'&&now-this.last<42)return Promise.resolve();if(kind==='key')this.last=now;
  if(!file||Array.isArray(file)){if(['key','stamp','penny'].includes(kind))this.synth(kind);return Promise.resolve();}
  return new Promise(resolve=>{const voice=new Audio(file);let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);voice.pause();voice.onended=voice.onerror=null;this.voices.delete(voice);resolve();};
   const timer=setTimeout(finish,15000);if(this.voices.size>=8)this.voices.values().next().value();this.voices.set(voice,finish);voice.onended=voice.onerror=finish;voice.volume=Math.max(0,Math.min(1,C.volume??.45));voice.play().catch(finish);
  });
 }
 synth(kind){if(!state.sound)return;this.unlock();const c=this.ctx;if(!c)return;const at=c.currentTime,v=C.volume??.45,gain=c.createGain();gain.connect(this.master);gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(v*(kind==='key'?.10:kind==='stamp'?.48:.24),at+.004);gain.gain.exponentialRampToValueAtTime(.0001,at+(kind==='key'?.036:kind==='stamp'?.17:.45));
  if(kind==='penny'){for(const frequency of[1640,2734]){const o=c.createOscillator();o.type='sine';o.frequency.value=frequency;o.connect(gain);o.start(at);o.stop(at+.46);}setTimeout(()=>gain.disconnect(),650);return;}
  const length=Math.ceil(c.sampleRate*(kind==='key'?.04:.18)),buffer=c.createBuffer(1,length,c.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);const source=c.createBufferSource(),filter=c.createBiquadFilter();source.buffer=buffer;filter.type='lowpass';filter.frequency.value=kind==='key'?1300:340;source.connect(filter);filter.connect(gain);source.start(at);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
 }
 mute(){if(this.master)this.master.gain.value=0;for(const finish of [...this.voices.values()])finish();}
}
const sounds=new Sounds();document.addEventListener('pointerdown',()=>sounds.unlock(),{capture:true});document.addEventListener('keydown',e=>{sounds.unlock();if(e.target.matches('input')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key.length===1||e.key==='Backspace'))sounds.play('key');},{capture:true});
for(const image of document.querySelectorAll('[data-art]')){const value=C.art[image.dataset.art];if(value)image.src=value;image.onerror=()=>{image.style.visibility='hidden';};}
const title=$('#title-input'),card=$('#card-input'),decision=$('#decision-input'),stamp=$('#stamp'),patronArt=$('#patron-art'),slip=$('#slip-canvas'),approvalArt=$('#approval-art');
const current=()=>state.deck[state.index],totals=()=>({served:state.results.length,approved:approved(),denied:state.results.length-approved(),correct:state.results.filter(r=>r.correct).length,pennies:approved()});
const windowScenes=(C.art.windowScenes||[]).filter(s=>s&&s.src),sceneLayers=[...document.querySelectorAll('.window-scene')];let sceneRequest=0,scenePath='',sceneLayer=0;
async function renderWindowScene(){if(!windowScenes.length)return;const progress=state.completed?target:approved(),phase=windowScenes[Math.min(windowScenes.length-1,Math.floor(progress*windowScenes.length/target))];if(phase.src===scenePath)return;scenePath=phase.src;const request=++sceneRequest;
 try{const preload=new Image();preload.src=phase.src;await preload.decode();if(request!==sceneRequest)return;const nextLayer=sceneLayer===0?1:0,next=sceneLayers[nextLayer];next.src=phase.src;await next.decode();if(request!==sceneRequest)return;next.style.opacity='1';sceneLayers[sceneLayer].style.opacity='0';sceneLayer=nextLayer;$('.window').dataset.timeOfDay=phase.name;$('.window').setAttribute('aria-label','Service window · '+phase.name);}catch{if(request===sceneRequest)scenePath='';}
}
const slipPopup=$('#slip-popup');
function clampSlip(){if(!slipPopup.open)return;const r=slipPopup.getBoundingClientRect();if(r.left<4||r.right>innerWidth-4||r.top<4||r.bottom>innerHeight-4){slipPopup.style.transform='none';slipPopup.style.left=Math.max(4,Math.min(innerWidth-r.width-4,r.left))+'px';slipPopup.style.top=Math.max(4,Math.min(innerHeight-r.height-4,r.top))+'px';}}
function openSlip(){if(state.stage==='summary')return;if(!slipPopup.open)slipPopup.show();clampSlip();}
function closeSlip(){slipPopup.close();}
addEventListener('resize',clampSlip);$('#close-slip').addEventListener('click',()=>{closeSlip();focusField();});$('#read-slip').addEventListener('click',openSlip);$('#bell').addEventListener('click',()=>{sounds.play('bell');openSlip();});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(slipPopup.open){closeSlip();focusField();}else $('.terminal').classList.remove('is-expanded');}});
$('#monitor-open').addEventListener('click',()=>{closeSlip();$('.terminal').classList.add('is-expanded');focusField();});$('#terminal-close').addEventListener('click',()=>{$('.terminal').classList.remove('is-expanded');$('#monitor-open').focus();});
let slipDrag=null;
slipPopup.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.button!==0)return;const r=slipPopup.getBoundingClientRect();slipDrag={x:e.clientX-r.left,y:e.clientY-r.top};slipPopup.style.transform='none';slipPopup.style.left=r.left+'px';slipPopup.style.top=r.top+'px';slipPopup.setPointerCapture(e.pointerId);slipPopup.classList.add('dragging');e.preventDefault();});
slipPopup.addEventListener('pointermove',e=>{if(!slipDrag)return;const r=slipPopup.getBoundingClientRect();slipPopup.style.left=Math.max(4,Math.min(innerWidth-r.width-4,e.clientX-slipDrag.x))+'px';slipPopup.style.top=Math.max(4,Math.min(innerHeight-r.height-4,e.clientY-slipDrag.y))+'px';});
for(const event of ['pointerup','pointercancel','lostpointercapture'])slipPopup.addEventListener(event,()=>{slipDrag=null;slipPopup.classList.remove('dragging');});
function updateTerminal(){const stage=!state.checks.title?'title':!state.checks.card?'card':'decision';for(const name of ['title','card','decision'])$('#'+name+'-form').hidden=name!==stage;$('#terminal-history').textContent=(state.checks.title?'BOOK: '+bookStatus(current()?.title):'LOCAL CATALOG\nAwaiting request')+(state.checks.card?'\nCARD: '+cardStatus(current()?.card):'');$('.terminal-note').textContent=state.stage==='ready'?(decision.value==='APPROVED'?'CLICK THE BRASS STAMP':'ENTER TO DECLINE'):stage==='decision'?'APPROVED OR DENIED':'ENTER TO CHECK';}
function outcome(id,text,status=''){const node=$(id);node.textContent=text;node.dataset.status=status;node.classList.remove('error');}
function focusField(){if(!document.hasFocus()||state.completed||busy)return;const field=!state.checks.title?title:!state.checks.card?card:decision;if(!field.disabled)field.focus({preventScroll:true});}
function handwriting(id){const h=hash(id||'visitor'),r=random(h);return{key:h,font:(C.handwritingFonts||['PennyHand'])[h%(C.handwritingFonts?.length||1)],size:.93+r()*.15,slant:(r()-.5)*.25,spacing:.1+r()*.85,jitter:.025+r()*.055,color:['#40372e','#394047','#453329','#343b37'][Math.floor(r()*4)]};}
function inkLine(q,value,x,y,size,maxWidth,r,style){const text=String(value??'');if(!text)return;const fontSize=size*style.size;q.save();q.font=fontSize+'px '+style.font+',cursive';q.translate(x,y);q.transform(1,0,style.slant,1,0,0);q.scale(Math.min(1,maxWidth/((q.measureText(text).width+Math.max(0,text.length-1)*style.spacing)*1.07||1)),1);let xx=0;for(const char of text){q.save();q.translate(xx,(r()-.5)*1.3);q.rotate((r()-.5)*style.jitter);q.font=(fontSize*(.97+r()*.06))+'px '+style.font+',cursive';q.fillText(char,0,0);q.restore();xx+=q.measureText(char).width+style.spacing;}q.restore();}
function drawSlip(pose=null){const p=current();if(!p)return;const q=slip.getContext('2d'),r=random(p.slipSeed||1),style=handwriting(p.patronId||p.name);q.setTransform(2,0,0,2,0,0);q.clearRect(0,0,1182,802);q.letterSpacing='0px';q.fillStyle=style.color;
 inkLine(q,p.name,246,340,36,817,r,style);inkLine(q,p.card,307,384,37,755,r,style);inkLine(q,p.title,260,428,36,802,r,style);inkLine(q,p.author||'',395,472,33,667,r,style);inkLine(q,p.name,344,516,37,718,r,style);
 if(pose&&approvalArt.complete&&approvalArt.naturalWidth){q.save();q.translate(840+pose.x,658+pose.y);q.rotate(pose.angle);q.drawImage(approvalArt,-pose.size/2,-pose.size/2,pose.size,pose.size);q.restore();}
 const text=p.name+'. Book: '+p.title+'. Library card: '+p.card+'.'+(p.author?' Author: '+p.author+'.':'');slip.setAttribute('aria-label',text);slip.dataset.handwriting=String(style.key);slip.dataset.fontFamily=style.font;slip.dataset.stamped=pose?'APPROVED':'';$('#slip-text').textContent=text;$('#slip').style.transform='rotate('+((p.slipSeed%200)/100-1)+'deg)';
}
function fitCharacter(person){const size=person.size||[230,230],b=person.bounds||[0,0,...size],height=person.visibleHeight||.74,scale=523*height/(b[3]-b[1]),center=574*(person.centerX??.61)-((b[0]+b[2])/2-size[0]/2)*scale;patronArt.style.setProperty('--patron-width',(size[0]*scale/574*100)+'%');patronArt.style.setProperty('--patron-height',(size[1]*scale/523*100)+'%');patronArt.style.setProperty('--patron-bottom',(-(size[1]-b[3])*scale/523*100)+'%');patronArt.style.setProperty('--patron-x',(center/574*100)+'%');patronArt.style.clipPath=person.clip?'url(#'+person.clip+')':'none';patronArt.dataset.characterId=person.id;patronArt.dataset.visibleHeight=height;}
let portraitRequest=0,nextPortrait=null;
function showCharacter(person,name,enter){const request=++portraitRequest;patronArt.hidden=false;fitCharacter(person);patronArt.alt=name+' at the service window';patronArt.className='patron';patronArt.style.opacity=enter?'0':'';patronArt.src=person.src;const reveal=()=>{if(request!==portraitRequest)return;patronArt.style.opacity='';patronArt.className='patron'+(enter?' arriving':'');};if(enter)patronArt.decode().then(reveal,reveal);else reveal();const upcoming=state.deck[state.index+1],next=upcoming&&(characterById.get(upcoming.patronId)||characters[(upcoming.art||0)%characters.length]);if(next){nextPortrait=new Image();nextPortrait.decoding='async';nextPortrait.src=next.src;}}
function render(enter=false){renderWindowScene();const t=totals(),finished=state.completed;$('#day-label').textContent='Day '+state.day;$('#patron-count').textContent=finished?'Day complete':t.approved+' / '+target+' approved · Visitor '+(state.index+1);$('#sound').textContent=state.sound?'Sound on':'Sound off';$('#sound').setAttribute('aria-pressed',String(state.sound));$('#tin-count').textContent=t.pennies+' '+(t.pennies===1?'penny':'pennies');$('#play-area').hidden=finished;$('#summary').hidden=!finished;$('#read-slip').disabled=finished;
 if(finished){closeSlip();$('.terminal').classList.remove('is-expanded');patronArt.hidden=true;$('#greeting').hidden=true;$('#patron-name').textContent='Until tomorrow';$('#served-total').textContent=t.served;$('#correct-total').textContent=t.correct;$('#penny-total').textContent=t.pennies;return;}
 const p=current(),person=characterById.get(p.patronId)||characters[(p.art||0)%characters.length];showCharacter(person,p.name,enter);$('#patron-name').textContent=p.name;$('#greeting').hidden=false;$('#greeting').textContent=p.greeting||'Hello. May I borrow this?';title.disabled=false;title.value=state.draft.title;card.value=state.draft.card;decision.value=state.draft.decision;title.readOnly=state.checks.title;card.disabled=!state.checks.title;card.readOnly=state.checks.card;decision.disabled=!state.checks.card;stamp.disabled=!(state.checks.title&&state.checks.card&&decision.value==='APPROVED')||busy;
 outcome('#title-result',state.checks.title?bookStatus(p.title):'',state.checks.title?bookStatus(p.title).toLowerCase():'');outcome('#card-result',state.checks.card?cardStatus(p.card):'',state.checks.card?cardStatus(p.card).toLowerCase():'');outcome('#decision-result',state.stage==='ready'?(decision.value==='APPROVED'?'Ready. Stamp the slip.':'Press Enter to decline.'):'' );$('#work-status').textContent='Begin with the title on the request slip.';drawSlip();updateTerminal();if(enter){openSlip();requestAnimationFrame(focusField);}
}
function saveDraft(){state.draft={title:title.value,card:card.value,decision:decision.value};if(state.checks.card)state.stage=['APPROVED','DENIED'].includes(decision.value)?'ready':'decision';persist();stamp.disabled=!(state.checks.title&&state.checks.card&&decision.value==='APPROVED')||busy;outcome('#decision-result',state.stage==='ready'?(decision.value==='APPROVED'?'Ready. Stamp the slip.':'Press Enter to decline.'):'' );updateTerminal();if(decision.value==='APPROVED'&&state.stage==='ready'&&$('.terminal').classList.contains('is-expanded')){$('.terminal').classList.remove('is-expanded');decision.blur();}}
for(const input of[title,card,decision])input.addEventListener('input',saveDraft);
$('#title-form').addEventListener('submit',e=>{e.preventDefault();if(busy||state.completed)return;if(title.value!==current().title){outcome('#title-result','Copy the title exactly as written on the slip.');$('#title-result').classList.add('error');title.focus();return;}state.checks.title=true;state.stage='card';saveDraft();title.readOnly=true;card.disabled=false;outcome('#title-result',bookStatus(current().title),bookStatus(current().title).toLowerCase());card.focus();$('#work-status').textContent='Now check the library card.';});
$('#card-form').addEventListener('submit',e=>{e.preventDefault();if(busy||!state.checks.title)return;if(card.value!==current().card){outcome('#card-result','Copy the card number exactly from the slip.');$('#card-result').classList.add('error');card.focus();return;}state.checks.card=true;state.stage='decision';saveDraft();card.readOnly=true;decision.disabled=false;outcome('#card-result',cardStatus(current().card),cardStatus(current().card).toLowerCase());decision.focus();$('#work-status').textContent='APPROVED: click the stamp. DENIED: press Enter.';});
$('#decision-form').addEventListener('submit',e=>{e.preventDefault();if(!state.checks.card||busy)return;if(decision.value==='DENIED')serve('DENIED');else if(decision.value==='APPROVED')stamp.focus();else{outcome('#decision-result','Type APPROVED or DENIED.');decision.focus();}});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function stampMotion(pose){openSlip();if(!reduced.matches)await delay(160);const stampEnd=sounds.play('stamp');drawSlip(pose);if(!reduced.matches){await Promise.all([stampEnd,$('#slip').animate([{translate:'0 -4px'},{translate:'0 2px',offset:.3},{translate:'0 0'}],{duration:230,easing:'ease-out'}).finished]);}else await stampEnd;}
async function pennyMotion(){if(reduced.matches){sounds.play('penny');return;}const tin=$('#tin').getBoundingClientRect(),paper=$('#slip').getBoundingClientRect(),image=document.createElement('img');image.src=C.art.penny;image.alt='';image.className='flying-penny';const x=paper.left+12,y=Math.min(paper.bottom+6,tin.top+tin.height*.12),dx=tin.left+tin.width*.5-x-12,dy=tin.top+tin.height*.25-y;image.style.left=x+'px';image.style.top=y+'px';document.body.append(image);try{const a=image.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${dx*.75}px,-3px) rotate(100deg)`,offset:.6,opacity:1},{transform:`translate(${dx}px,${dy}px) rotate(170deg) scale(.75)`,opacity:0}],{duration:760,easing:'ease-in-out',fill:'forwards'});await delay(620);sounds.play('penny');await a.finished;}finally{image.remove();}}
async function serve(choice){if(busy||state.stage!=='ready'||!state.checks.title||!state.checks.card||decision.value!==choice||!['APPROVED','DENIED'].includes(choice)||state.results.some(r=>r.index===state.index))return;
 const p=current(),tracks=C.sounds?.denied||[],result={index:state.index,decision:choice,correct:choice===correctDecision(p),penny:choice==='APPROVED'?1:0};
 if(choice==='APPROVED')result.stampPose={angle:(Math.random()<.5?-1:1)*(4+Math.random()*10)*Math.PI/180,x:(Math.random()-.5)*26,y:(Math.random()-.5)*5,size:110};
 else{result.denialSoundIndex=tracks.length?state.denialCursor%tracks.length:0;state.denialCursor++;}
 busy=true;state.stage='served';state.results.push(result);if(approved()>=target)state.completed=true;ensureWaiting();persist();for(const input of[title,card,decision])input.disabled=true;stamp.disabled=true;$('#work-status').textContent='';
 try{
  if(choice==='APPROVED'){await stampMotion(result.stampPose);await pennyMotion();$('#tin-count').textContent=approved()+' '+(approved()===1?'penny':'pennies');$('#work-status').textContent='One penny received.';await delay(reduced.matches?160:1000);}
  else{closeSlip();$('.terminal').classList.remove('is-expanded');$('#work-status').textContent='The next visitor will be along shortly.';await Promise.all([sounds.play('denied',tracks[result.denialSoundIndex]),delay(reduced.matches?40:150)]);}
  patronArt.classList.remove('arriving');patronArt.classList.add('leaving');await delay(reduced.matches?1:600);
 }finally{state.index=state.results.length;state.checks={title:false,card:false};state.draft={title:'',card:'',decision:''};state.stage=state.completed?'summary':'title';busy=false;ensureWaiting();persist();render(true);if(state.completed&&document.hasFocus())$('#new-day').focus({preventScroll:true});}
}
stamp.addEventListener('click',()=>{if(!stamp.disabled)serve('APPROVED');});
$('#new-day').addEventListener('click',()=>{if(!state.completed)return;state=fresh(state.day+1,state.sound,state.denialCursor);persist();render(true);});
$('#sound').addEventListener('click',()=>{state.sound=!state.sound;if(state.sound)sounds.unlock();else sounds.mute();persist();$('#sound').textContent=state.sound?'Sound on':'Sound off';$('#sound').setAttribute('aria-pressed',String(state.sound));});
addEventListener('focus',()=>{if(document.activeElement===document.body)focusField();});
window.PennyLibrary=Object.freeze({getState:()=>clone(state),getCharacters:()=>clone(characters),getHandwritingProfile:id=>clone(handwriting(id)),generateDay:(day,seed)=>clone(makeDay(day,seed)),lookupBook:bookStatus,lookupCard:cardStatus,totals:()=>clone(totals())});
persist();const ready=()=>{render(true);$('.library').dataset.ready='true';};
Promise.allSettled([...(C.handwritingFonts||['PennyHand']).map(f=>document.fonts.load('36px '+f)),approvalArt.decode().catch(()=>{})]).then(ready);
})();
