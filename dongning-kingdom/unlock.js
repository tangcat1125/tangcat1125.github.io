'use strict';
const form=document.getElementById('unlock'), input=document.getElementById('password'), status=document.getElementById('status'), frame=document.getElementById('game');
const encode=new TextEncoder;
let session='', files=null, work;
const bytes=s=>Uint8Array.from(atob(s), c=>c.charCodeAt(0));
function loadEdition(){
  return work ||= (async()=>{
    const response=await fetch('./edition.json',{cache:'no-cache'});
    if(!response.ok)throw Error('edition');
    const p=await response.json();
    if(p.v!==1||p.iter!==600000)throw Error('edition');
    return {salt:bytes(p.salt), iv:bytes(p.iv), ct:bytes(p.ct), iter:p.iter};
  })().catch(e=>{work=null;throw e;});
}
navigator.serviceWorker?.addEventListener('message', e=>{
  const request=e.data, port=e.ports[0];
  if(!port)return;
  if(request?.kind!=='dongning-asset'||!session||request.token!==session||!files){port.postMessage(null);return;}
  if(!Object.hasOwn(files,request.path)){port.postMessage({missing:true});return;}
  const file=files[request.path];
  const buffer=bytes(file[1]).buffer;
  port.postMessage({type:file[0],buffer},[buffer]);
});
form.addEventListener('submit', async e=>{
  e.preventDefault();
  if(!crypto.subtle||!navigator.serviceWorker){status.textContent='請用 HTTPS 網址和新版瀏覽器開啟。';return;}
  const button=form.querySelector('button'), pass=input.value.trim();
  if(!pass)return;
  button.disabled=true; status.textContent='正在解鎖…';
  try {
    const p=await loadEdition();
    const material=await crypto.subtle.importKey('raw',encode.encode(pass),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:p.salt,iterations:p.iter,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
    let clear;
    try {clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:p.iv,additionalData:encode.encode('dongning-coast:edition:1')},key,p.ct);}
    catch {status.textContent='密碼不正確，請再試一次。';input.select();return;}
    const unpacked=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(clear));
    if(!Object.hasOwn(unpacked,'index.html'))throw Error('edition');
    // This versioned patch is separately encrypted with the edition key and a fresh nonce.
    const learn=await fetch('./learning-20261215.json',{cache:'no-cache'});
    if(!learn.ok)throw Error('learning edition');
    const patch=await learn.json();
    if(patch.v!==1)throw Error('learning edition');
    const zipped=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(patch.iv),additionalData:encode.encode('dongning-coast:learning:20261215')},key,bytes(patch.ct));
    const decoded=await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
    const allowed=['js/ending_legacy.js','js/systems/behavior_report.js','js/systems/crisis_sys.js','js/systems/tribe_sys.js','js/systems/village_sys.js','chapters/ch6_ending_cinema.html','chapters/storybook_pdf.html'];
    if(Object.keys(decoded).length!==allowed.length||allowed.some(path=>!Object.hasOwn(unpacked,path)||!Object.hasOwn(decoded,path)))throw Error('learning edition');
    for(const path of allowed)unpacked[path]=decoded[path];
    status.textContent='正在準備遊戲…';
    await navigator.serviceWorker.register('./game-worker.js',{scope:'./'});
    await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('worker')),15000))]);
    if(!navigator.serviceWorker.controller){
      await new Promise((resolve,reject)=>{
        const done=()=>{clearTimeout(timer);resolve();};
        const timer=setTimeout(()=>{navigator.serviceWorker.removeEventListener('controllerchange',done);reject(Error('worker'));},6500);
        navigator.serviceWorker.addEventListener('controllerchange',done,{once:true});
        if(navigator.serviceWorker.controller){navigator.serviceWorker.removeEventListener('controllerchange',done);done();}
      });
    }
    session=crypto.randomUUID(); files=unpacked;
    const route='./play/'+session+'/index.html';
    const probe=await fetch(route,{cache:'no-store'});
    if(!probe.ok||!probe.headers.get('Content-Type')?.includes('text/html'))throw Error('worker');
    input.value='';
    frame.src=route;frame.hidden=false; document.getElementById('gate').hidden=true; document.documentElement.classList.add('playing');
  } catch {files=null;session='';status.textContent='無法載入遊戲。請確認瀏覽器沒有封鎖網站資料，再重新整理。';}
  finally {button.disabled=false;}
});
