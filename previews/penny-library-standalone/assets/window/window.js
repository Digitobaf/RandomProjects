(()=>{'use strict';
const root=document.getElementById('penny-window'),game=document.getElementById('penny-program'),reopen=document.getElementById('penny-reopen'),dragHandle=document.getElementById('penny-drag'),resizeHandle=document.getElementById('penny-resize');let visible=true,drag=null;
const hosted=parent!==window;
function send(action,extra={}){if(hosted)parent.postMessage({type:'casey-penny-library',action,...extra},location.origin);}
function forward(action){game.contentWindow?.postMessage({type:'penny-library-host',action},location.origin);}
function hide(action){visible=false;forward('suspend');if(hosted)send(action);else{root.hidden=true;reopen.hidden=false;}}
document.getElementById('penny-minimize').addEventListener('click',()=>hide('minimize'));document.getElementById('penny-close').addEventListener('click',()=>hide('close'));
reopen.addEventListener('click',()=>{root.hidden=false;reopen.hidden=true;visible=true;forward('resume');});root.addEventListener('pointerdown',()=>send('front'),{capture:true});
for(const [handle,mode] of [[dragHandle,'move'],[resizeHandle,'resize']]){
 handle.addEventListener('pointerdown',e=>{if(e.button!==0||!hosted)return;drag={id:e.pointerId,handle};handle.setPointerCapture(e.pointerId);handle.classList.add('dragging');send('dragStart',{mode,x:e.screenX,y:e.screenY});e.preventDefault();});
 handle.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)send('dragMove',{x:e.screenX,y:e.screenY});});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(event,()=>{if(drag?.handle!==handle)return;send('dragEnd');drag=null;handle.classList.remove('dragging');});
}
dragHandle.addEventListener('dblclick',()=>send('toggleExpand'));dragHandle.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();send('toggleExpand');}});
resizeHandle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();send('resizeBy',{width:(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)*(e.shiftKey?72:24)});});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.repeat)send('restoreDesktop');});
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='casey-penny-library-host')return;if(e.data.action==='show'){visible=true;forward('resume');}else if(['minimize','close'].includes(e.data.action)){visible=false;forward('suspend');}});
game.addEventListener('load',()=>{try{const doc=game.contentDocument;doc.addEventListener('pointerdown',()=>send('front'),{capture:true});doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.repeat&&!doc.querySelector('dialog[open]')&&!doc.querySelector('.terminal.is-expanded'))send('restoreDesktop');},{capture:true});}catch{}forward(visible?'resume':'suspend');send('ready');});
})();
