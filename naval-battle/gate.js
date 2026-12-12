'use strict';
const TXT={"zh":{"badge":"貓老師遊戲工作室｜大海戰","title":"限時開放試玩","subtitle":"巨艦對峙！大和 × 密蘇里，海面上的決戰由你指揮。","trial":"台灣時間 12/11 至 12/13 免密碼。12/14 00:00 起須輸入遊玩密碼。","closed":"限時試玩已結束。請輸入遊玩密碼繼續。","go":"立即免費試玩","label":"遊玩密碼","unlock":"解鎖遊戲","facebook":"開發者臉書｜貓老師","home":"返回作品首頁","language":"語言","load":"正在載入遊戲…","wrong":"密碼不正確。","error":"暫時無法載入，請重新整理，或使用新版 Chrome／Edge。","expired":"免費試玩已結束，請輸入密碼。","back":"返回登入頁","note":"遊戲內目前為繁體中文。"},"en":{"badge":"CAT TEACHER STUDIO · NAVAL BATTLE","title":"Play free for a limited time","subtitle":"Yamato vs. Missouri. Take the helm in a clash of giants.","trial":"Play without a password Dec 11–13 (Taiwan time). A password is required from Dec 14 at 00:00 (UTC+8).","closed":"The free trial has ended. Enter your game password to continue.","go":"Play the free trial","label":"Game password","unlock":"Unlock game","facebook":"Developer on Facebook","home":"Back to the homepage","language":"Language","load":"Loading the game…","wrong":"Incorrect password.","error":"Could not load the game. Refresh or try an up-to-date Chrome or Edge browser.","expired":"The free trial has ended. Please enter the password.","back":"Back to sign-in","note":"The game itself is currently in Traditional Chinese."},"ja":{"badge":"CAT TEACHER STUDIO｜大海戦","title":"期間限定・無料体験","subtitle":"大和 vs ミズーリ。巨大戦艦が向かい合う海で、指揮を執ろう。","trial":"台湾時間 12/11～12/13 はパスワード不要。12/14 00:00（UTC+8）から必要です。","closed":"無料体験期間は終了しました。プレイ用パスワードを入力してください。","go":"無料でプレイ","label":"プレイ用パスワード","unlock":"ゲームを開く","facebook":"開発者のFacebook","home":"作品一覧へ","language":"言語","load":"ゲームを読み込んでいます…","wrong":"パスワードが正しくありません。","error":"ゲームを読み込めません。再読み込みするか、最新版のChrome／Edgeをお試しください。","expired":"無料体験は終了しました。パスワードを入力してください。","back":"ログイン画面へ","note":"ゲーム本編は現在、繁体字中国語のみです。"}};
const $=id=>document.getElementById(id);
const START=Date.parse('2026-12-11T00:00:00+08:00'),CUT=Date.parse('2026-12-14T00:00:00+08:00');
const q=new URLSearchParams(location.search),enc=new TextEncoder();
let lang=Object.hasOwn(TXT,q.get('lang')||'')?q.get('lang'):(navigator.language.toLowerCase().startsWith('ja')?'ja':navigator.language.toLowerCase().startsWith('en')?'en':'zh');
let epoch=0,epochOrigin=0,session='',files=null,isGuest=false,active=false,message='';
const now=()=>epoch?epoch+performance.now()-epochOrigin:NaN;
const isTrial=t=>t>=START&&t<CUT;
async function syncTime(){
 const r=await fetch('./clock.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(6500)});
 if(!r.ok)throw Error('clock');
 const date=Date.parse(r.headers.get('date'));
 if(!Number.isFinite(date))throw Error('clock');
 epoch=date;epochOrigin=performance.now();return date;
}
const text=(key)=>TXT[lang][key];
function draw(){
 document.documentElement.lang=lang==='zh'?'zh-Hant':lang; $('lang').value=lang;
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=text(e.dataset.t));
 const closed=Number.isFinite(now())&&now()>=CUT;
 $('title').textContent=closed?{zh:'大海戰｜密碼試玩入口',en:'Naval Battle · Password access',ja:'大海戦｜パスワードでプレイ'}[lang]:text('title');
 $('trial-note').textContent=text(closed?'closed':'trial');
 $('feedback').textContent=message?text(message):'';
 $('guest').hidden=!isTrial(now()); $('guest').disabled=active;$('unlock').disabled=active;
}
function clearPlay(expired=false){
 files=null;session='';isGuest=false;$('screen').hidden=true;$('screen').removeAttribute('src');
 $('gate').hidden=false;$('back').hidden=true;document.body.classList.remove('playing');
 if(expired)message='expired';draw();
}
$('lang').onchange=()=>{lang=$('lang').value;draw()};
$('back').onclick=()=>clearPlay();
window.setInterval(()=>{if(isGuest&&!isTrial(now()))clearPlay(true);else if(!active&&!session&&isTrial(now())===$('guest').hidden)draw()},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncTime().then(()=>{if(isGuest&&!isTrial(now()))clearPlay(true);else draw()}).catch(()=>{})});
const b64=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
navigator.serviceWorker?.addEventListener('message',e=>{
 const r=e.data,port=e.ports[0];if(!port)return;
 if(r?.kind!=='naval-asset'||!files||r.token!==session||(isGuest&&!isTrial(now()))){port.postMessage(null);return;}
 const path=r.path.endsWith('/')?r.path+'index.html':r.path;
 if(!Object.hasOwn(files,path)){port.postMessage({missing:true});return;}
 const f=files[path],buffer=b64(f[1]).buffer;
 port.postMessage({type:f[0],buffer},[buffer]);
});
async function json(path){const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error('asset');return r.json();}
async function unpack(url,key,tag){
 const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('asset');
 const raw=await r.arrayBuffer(),view=new Uint8Array(raw);
 const k=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['decrypt']);
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:view.slice(0,12),additionalData:enc.encode(tag)},k,view.slice(12));
 return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
async function workerReady(){
 await navigator.serviceWorker.register('./game-worker.js',{scope:'./'});
 if(navigator.serviceWorker.controller)return;
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{navigator.serviceWorker.removeEventListener('controllerchange',done);reject(Error('worker'));},12000);
  function done(){clearTimeout(timer);resolve();}
  navigator.serviceWorker.addEventListener('controllerchange',done,{once:true});
  if(navigator.serviceWorker.controller)done();
 });
}
async function openGame(guest,pass){
 if(active)return;
 active=true;message='load';draw();
 try{
  if(!crypto.subtle||!navigator.serviceWorker||!globalThis.DecompressionStream)throw Error('browser');
  let key,asset,tag;
  if(guest){
   if(!isTrial(await syncTime()))throw Error('expired');
   const trial=await json('./trial-key.json');key=b64(trial.key);asset='./trial.bin';tag='naval-trial-v1';
  }else{
   const e=await json('./access.json');
   const m=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
   const wrap=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(e.salt),iterations:600000,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['decrypt']);
   try{key=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(e.iv),additionalData:enc.encode('naval-wrap-v1')},wrap,b64(e.key));}catch{throw Error('wrong');}
   asset='./edition.bin';tag='naval-edition-v1';
  }
  const data=await unpack(asset,key,tag);if(!Object.hasOwn(data,'app/index.html'))throw Error('edition');
  await workerReady();
  if(guest&&!isTrial(now()))throw Error('expired');
  // Protected previews need their origin to reach the release's service worker.
  const archivePath='app/艦船模型庫.html';
  if(Object.hasOwn(data,archivePath)){
   const entry=data[archivePath];
   const source=new TextDecoder().decode(b64(entry[1]));
   const fixed=source.replace("tag.setAttribute('sandbox','allow-scripts')","tag.setAttribute('sandbox','allow-scripts allow-same-origin')");
   if(fixed!==source){
    const bytes=enc.encode(fixed);let binary='';
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    data[archivePath]=[entry[0],btoa(binary)];
   }
  }
  files=data;isGuest=guest;session=crypto.randomUUID();
  const route='./play/'+session+'/app/index.html';
  const test=await fetch(route,{cache:'no-store'});if(!test.ok||!test.headers.get('content-type')?.startsWith('text/html'))throw Error('worker');
  $('screen').src=route;$('screen').hidden=false;$('gate').hidden=true;$('back').hidden=false;document.body.classList.add('playing');message='';
 }catch(e){clearPlay();message=e.message==='wrong'?'wrong':e.message==='expired'?'expired':'error';}
 finally{active=false;draw();}
}
$('guest').onclick=()=>openGame(true,'');
$('form').onsubmit=e=>{e.preventDefault();const p=$('password').value.trim();$('password').value='';if(p)openGame(false,p)};
draw();syncTime().then(draw).catch(()=>{});
