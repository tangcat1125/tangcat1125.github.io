import {makeEdition,keyFromPassword,testKey} from './rise-runtime.js';
const form=document.querySelector('#unlock'),input=document.querySelector('#password'),status=document.querySelector('#status'),frame=document.querySelector('#game');
const edition=makeEdition(new URL('./',location.href));
let session='',key=null;
navigator.serviceWorker?.addEventListener('message', e=>{
  const {kind,token,path}=e.data??{}, port=e.ports[0];
  if(!port)return;
  if(kind!=='rise-fall-asset'||!session||session!==token||!key){port.postMessage(null);return;}
  edition.read(path,key).then(file=>{
    if(!file)port.postMessage({missing:true});
    else port.postMessage(file,[file.buffer]);
  }).catch(()=>port.postMessage({unavailable:true}));
});
form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(!crypto.subtle||!navigator.serviceWorker||!window.DecompressionStream){status.textContent='請用 HTTPS 網址和新版瀏覽器開啟。';return;}
  const btn=form.querySelector('button'),pass=input.value.trim();if(!pass||btn.disabled)return;
  btn.disabled=true;status.textContent='正在驗證密碼…';
  try {
    const m=await edition.manifest(), candidate=await keyFromPassword(pass,m);
    try{await testKey(m,candidate);}catch{status.textContent='密碼不正確，請再試一次。';input.select();return;}
    status.textContent='正在準備遊戲…';
    const sw=navigator.serviceWorker;
    const controlled=new Promise(resolve=>{if(sw.controller)resolve();else sw.addEventListener('controllerchange',resolve,{once:true});});
    await sw.register('./game-worker.js',{scope:'./'});
    await Promise.race([controlled,new Promise((_,reject)=>setTimeout(()=>reject(Error('worker')),10000))]);
    key=candidate; session=crypto.randomUUID();
    const route='./play/'+session+'/player.html#index.html';
    const probe=await fetch(route,{cache:'no-store'});
    if(!probe.ok||!probe.headers.get('Content-Type')?.includes('text/html'))throw Error('edition start');
    input.value='';frame.src=route;frame.hidden=false;document.querySelector('#gate').hidden=true;
    document.documentElement.classList.add('playing');
  }catch{key=null;session='';status.textContent='無法載入遊戲，請重新整理再試。';}
  finally{btn.disabled=false;}
});
