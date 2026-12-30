'use strict';
const $=id=>document.getElementById(id),form=$('unlock'),input=$('password'),status=$('status'),frame=$('game'),button=form.querySelector('button');
const deadline=Date.parse('2027-01-01T15:00:00+08:00'),enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const trial=()=>Date.now()<deadline;
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));let session='',manifest=null,key=null,trialSession=false;
function sync(){const free=trial();input.hidden=free;input.disabled=free;input.required=!free;$('pass-label').hidden=free;$('trial-note').hidden=!free;button.textContent=free?'開始免費體驗':'解鎖遊戲';if(trialSession&&!free){session='';manifest=null;key=null;location.replace('../subscriber-access/?game=history-stories');}}
sync();button.disabled=false;setInterval(sync,1000);
async function get(path){const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error('fetch');return r;}
async function decrypt(k,iv,data,aad){return crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(aad)},k,data);}
navigator.serviceWorker?.addEventListener('message',async e=>{const q=e.data,p=e.ports[0];if(!p)return;
 if(q?.kind!=='history-stories-asset'||q.token!==session||!manifest||!key||(trialSession&&!trial())){p.postMessage(null);return;}
 if(!Object.hasOwn(manifest,q.path)){p.postMessage({missing:true});return;}try{const [id,type,iv]=manifest[q.path];const blob=await(await get('./data/'+id+'.bin')).arrayBuffer();const buffer=await decrypt(key,bytes(iv),blob,q.path);p.postMessage({type,buffer},[buffer]);}catch{p.postMessage(null);}
});
form.addEventListener('submit',async e=>{e.preventDefault();if(button.disabled)return;if(!crypto.subtle||!navigator.serviceWorker){status.textContent='請使用 HTTPS 與新版瀏覽器。';return;}
 const free=trial(),pass=input.value.trim();if(!free&&!pass)return;button.disabled=true;status.textContent='正在準備歷史劇場…';
 try{const meta=await(await get('./edition.json')).json();let raw;
 if(free){const t=await(await get('./trial-key.json')).json();if(!trial())throw Error('expired');raw=bytes(t.key);}
 else{const material=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);const wrap=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes(meta.salt),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
 try{raw=await decrypt(wrap,bytes(meta.iv),bytes(meta.wrapped),'history-stories:key:1');}catch{status.textContent='密碼不正確，請再試一次。';input.select();return;}}
 key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);manifest=JSON.parse(dec.decode(await decrypt(key,bytes(meta.manifestIv),await(await get('./manifest.bin')).arrayBuffer(),'history-stories:manifest:1')));
 await navigator.serviceWorker.register('./game-worker.js',{scope:'./'});await Promise.race([navigator.serviceWorker.ready,new Promise((_,r)=>setTimeout(()=>r(Error('worker')),15000))]);
 const controlled=()=>navigator.serviceWorker.controller?.scriptURL===new URL('./game-worker.js',location.href).href;
 if(!controlled())await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('worker')),7000);navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(timer);resolve();},{once:true});if(controlled()){clearTimeout(timer);resolve();}});
 if(free&&!trial())throw Error('expired');trialSession=free;session=crypto.randomUUID();const route='./play/'+session+'/index.html';const probe=await fetch(route,{cache:'no-store'});if(!probe.ok||!probe.headers.get('Content-Type')?.includes('text/html'))throw Error('worker');
 input.value='';frame.src=route;frame.hidden=false;$('gate').hidden=true;document.documentElement.classList.add('playing');
 }catch(err){manifest=null;key=null;session='';status.textContent=trial()?'無法載入，請重新整理再試。':'無法載入遊戲，請重新整理再試。';}finally{button.disabled=false;}
});