(()=>{'use strict';
const root=document.getElementById('penny-window'),game=document.getElementById('penny-program'),reopen=document.getElementById('penny-reopen'),dragHandle=document.getElementById('penny-drag');let visible=true,drag=null;
const hosted=parent!==window;
function send(action,extra={}){if(hosted)parent.postMessage({type:'casey-penny-library',action,...extra},location.origin);}
function forward(action){game.contentWindow?.postMessage({type:'penny-library-host',action},location.origin);}
function hide(action){visible=false;forward('suspend');if(hosted)send(action);else{root.hidden=true;reopen.hidden=false;}}
document.getElementById('penny-minimize').addEventListener('click',()=>hide('minimize'));document.getElementById('penny-close').addEventListener('click',()=>hide('close'));
reopen.addEventListener('click',()=>{root.hidden=false;reopen.hidden=true;visible=true;forward('resume');});
root.addEventListener('pointerdown',()=>send('front'),{capture:true});
dragHandle.addEventListener('pointerdown',e=>{if(e.button!==0||!hosted)return;drag=e.pointerId;dragHandle.setPointerCapture(e.pointerId);dragHandle.classList.add('dragging');send('dragStart',{x:e.screenX,y:e.screenY});e.preventDefault();});
dragHandle.addEventListener('pointermove',e=>{if(drag===e.pointerId)send('dragMove',{x:e.screenX,y:e.screenY});});
for(const event of ['pointerup','pointercancel','lostpointercapture'])dragHandle.addEventListener(event,()=>{if(drag!==null)send('dragEnd');drag=null;dragHandle.classList.remove('dragging');});
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='casey-penny-library-host')return;if(e.data.action==='show'){visible=true;forward('resume');}else if(['minimize','close'].includes(e.data.action)){visible=false;forward('suspend');}});
game.addEventListener('load',()=>{try{game.contentDocument.addEventListener('pointerdown',()=>send('front'),{capture:true});}catch{}forward(visible?'resume':'suspend');send('ready');});
})();
