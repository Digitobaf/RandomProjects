import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const kitRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const target='assets/apps/penny-library/assets/config.js';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
export function findCasey(start){for(let p=path.resolve(start),i=0;i<6;i++){if(fs.existsSync(path.join(p,target)))return p;const up=path.dirname(p);if(up===p)break;p=up;}const usual=path.join(os.homedir(),'Documents',"Casey's Room");if(fs.existsSync(path.join(usual,target)))return usual;throw Error("Extract into your existing Casey's Room folder. No files changed.");}
export function install(root,{payloadRoot=kitRoot,failAfterWrites=Infinity}={}){
 const spec=JSON.parse(fs.readFileSync(path.join(payloadRoot,'updates/penny-library-more-closing/manifest.json'),'utf8'));
 if(spec.version!==1||spec.target!==target||spec.assets?.length!==5)throw Error('Incomplete closing audio update. No files changed.');
 const file=path.join(root,target),before=fs.readFileSync(file),text=before.toString('utf8');
 const matches=[...text.matchAll(/"closing"\s*:\s*\{[^{}]*?"variants"\s*:\s*(\[[\s\S]*?\])/g)];
 if(matches.length!==1)throw Error('Unrecognized closing sound configuration. No files changed.');
 const match=matches[0],array=match[1],existing=JSON.parse(array);
 if(!Array.isArray(existing)||!existing.length||existing.some(x=>typeof x!=='string'||!x))throw Error('Invalid closing variant list. No files changed.');
 const add=spec.assets.map(r=>r.path.replace('assets/apps/penny-library/','')).filter(p=>!existing.includes(p));
 const eol=text.includes('\r\n')?'\r\n':'\n',tail=array.match(/\s*\]$/)[0],head=array.slice(0,-tail.length);
 const updated=add.length?head+','+eol+add.map(p=>'          '+JSON.stringify(p)).join(','+eol)+tail:array;
 const start=match.index+match[0].length-array.length,after=Buffer.from(text.slice(0,start)+updated+text.slice(start+array.length));
 const writes=[];
 function queue(relative,bytes){const f=path.join(root,relative),old=fs.existsSync(f)?fs.readFileSync(f):null;if(!old||!old.equals(bytes))writes.push({file:f,before:old,after:bytes});}
 queue(target,after);const seen=new Set();
 for(const record of spec.assets){
  if(!/^assets\/apps\/penny-library\/assets\/sounds\/closing-more\/[a-f0-9]{24}\.mp3$/.test(record.path)||seen.has(record.path))throw Error('Invalid closing audio record. No files changed.');seen.add(record.path);
  const bytes=fs.readFileSync(path.join(payloadRoot,record.path));if(bytes.length!==record.bytes||sha(bytes)!==record.sha256)throw Error('Closing recording checksum failed. No files changed.');
  const current=path.join(root,record.path);if(fs.existsSync(current)&&!fs.readFileSync(current).equals(bytes))throw Error('Conflicting closing recording. No files changed.');queue(record.path,bytes);
 }
 const manifestPath='assets/manifest.json',mf=path.join(root,manifestPath);
 if(fs.existsSync(mf)){
  const raw=fs.readFileSync(mf,'utf8'),bom=raw.startsWith('\uFEFF')?'\uFEFF':'',manifest=JSON.parse(raw.replace(/^\uFEFF/,''));if(!Array.isArray(manifest.assets))throw Error('Unrecognized manifest. No files changed.');let changed=false;
  for(const r of [{path:target,bytes:after.length,sha256:sha(after)},...spec.assets]){
   const entries=manifest.assets.filter(x=>x.path===r.path);if(entries.length>1)throw Error('Duplicate manifest entry. No files changed.');
   if(entries.length){if(entries[0].sha256!==r.sha256||entries[0].bytes!==r.bytes){Object.assign(entries[0],{sha256:r.sha256,bytes:r.bytes});changed=true;}}
   else if(seen.has(r.path)){const {sourceName,...record}=r;manifest.assets.push(record);changed=true;}
  }
  if(changed)queue(manifestPath,Buffer.from(bom+JSON.stringify(manifest,null,2)+'\n'));
 }
 const applied=[];try{for(const w of writes){fs.mkdirSync(path.dirname(w.file),{recursive:true});applied.push(w);fs.writeFileSync(w.file,w.after);if(!fs.readFileSync(w.file).equals(w.after))throw Error('Write verification failed.');if(applied.length>=failAfterWrites)throw Error('Simulated write failure.');}}
 catch(error){for(const w of applied.reverse()){if(w.before)fs.writeFileSync(w.file,w.before);else fs.rmSync(w.file,{force:true});}throw Error(error.message+' Previous files restored.');}
 return{root,changed:writes.length,added:add.length,closingVariants:existing.length+add.length,configSha256:sha(after)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const result=install(findCasey(process.argv[2]||kitRoot));console.log(JSON.stringify(result));let active;
 try{const r=await fetch('http://127.0.0.1:43187/'+target+'?closing-update-check='+Date.now(),{signal:AbortSignal.timeout(2000)});if(r.ok)active=sha(Buffer.from(await r.arrayBuffer()));}catch{}
 if(active&&active!==result.configSha256)throw Error('The running Casey serves a different folder. Run this update in the folder used by your existing launcher. Updated folder: '+result.root);
 console.log('Done. Five closing recordings added to the final rotation. Press Ctrl+F5 on the whole Casey page.');
 }catch(error){console.error(error.message);process.exitCode=1;}
}
