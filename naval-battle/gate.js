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

const NAVAL_VISUAL_RELEASE = {"app/src/rendering/畫面.js":[["    s.reports.set(unit.uid, { x: unit.x, y: unit.y, angle: unit.angle, type: unit.type, z: unit.z, aiState: unit.aiState });\n  }\n\n  // 潛艦 3D 水下潛航視角（立體潛艦艦體、上方海面光束、3D 海底等高線山脊網格、氣泡尾跡、敵艦與下沉深水炸彈）\n  function underwaterSail(ctx, s, t, fleet, flag) {\n    const zScale = 0.12; // 100m 對應 12 單位 3D 高度\n    const subZ = flag.z * zScale;\n    const depthMeters = Math.max(0, -flag.z);\n    const depthFrac = Math.min(1, depthMeters / 100);\n    const zoom = s.seaZoom || 1;\n    const camera = seaCamera(flag, {\n      focal: H * 1.08,\n      centerY: H * 0.54,\n      height: subZ + 1.45 * zoom,\n      pitch: Math.max(0.06, Math.min(0.36, (s.seaPitch || 0.2) * 0.72)),\n      distance: 6.4 * zoom,\n      offset: 0.38 + (s.seaYaw || 0),\n    });\n\n    // 1. 深海漸層水體背景（隨潛深越潛越深邃）\n    const topR = Math.round(28 * (1 - depthFrac * 0.78) + 4);\n","    s.reports.set(unit.uid, { x: unit.x, y: unit.y, angle: unit.angle, type: unit.type, z: unit.z, aiState: unit.aiState });\n  }\n\n  // 水面在世界座標 z = 0；用攝影機投影波紋，而不是把亮帶貼在畫面頂端。\n  function shallowWaterCeiling(ctx, camera, depthMeters, t, mood) {\n    const visibility = 1 - smooth(4, 16, depthMeters);\n    if (visibility <= 0 || camera.lens.height >= 0) return;\n    const light = mood === \"night\" ? 0.46 : 1;\n    const horizon = camera.horizon;\n    const canopy = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizon));\n    canopy.addColorStop(0, \"rgba(138,235,241,0.76)\");\n    canopy.addColorStop(0.55, \"rgba(80,200,220,0.51)\");\n    canopy.addColorStop(1, \"rgba(54,165,193,0)\");\n    ctx.save();\n    ctx.globalAlpha = visibility * light;\n    ctx.fillStyle = canopy;\n    ctx.fillRect(0, 0, W, Math.max(0, horizon));\n    // 取海面上的短曲線，近處波紋隨上浮向畫面邊緣掠過。\n    for (let row = 0; row < 10; row++) {\n      const forward = Math.pow(1.29, row);\n      const extent = forward * (W / (2 * camera.lens.focal) + 0.26);\n      for (let stripe = -2; stripe <= 2; stripe++) {\n        ctx.beginPath();\n        let pen = false;\n        for (let j = 0; j <= 6; j++) {\n          const lateral = extent * (stripe * 0.39 + j * 0.052);\n          const ahead = forward + (0.11 + forward * 0.045) *\n            Math.sin(lateral * 2.8 + row * 1.73 + t * 0.91 + camera.x * 0.17);\n          const x = camera.x + ahead * camera.c - lateral * camera.s;\n          const y = camera.y + ahead * camera.s + lateral * camera.c;\n          const p = camera.project({ x, y }, waveHeight(x, y, t) * 0.58);\n          if (!p) { pen = false; continue; }\n          if (pen) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);\n          pen = true;\n        }\n        ctx.lineWidth = Math.max(0.7, 3.25 - row * 0.19);\n        ctx.strokeStyle = row % 3 === 0 ? \"rgba(205,250,252,.29)\" : \"rgba(117,221,234,.16)\";\n        ctx.stroke();\n      }\n    }\n    ctx.restore();\n  }\n\n  function submergedLens(state, subZ, depthMeters) {\n    const zoom = state.seaZoom || 1;\n    const shallow = 1 - smooth(5, 20, depthMeters);\n    const pitch = Math.max(0.06, Math.min(0.36, (state.seaPitch || 0.2) * 0.72));\n    return {\n      focal: H * 1.08, centerY: H * (0.54 + shallow * 0.05),\n      height: subZ + (1.45 * zoom) * (1 - shallow) + 0.22 * shallow,\n      pitch: pitch * (1 - shallow) - 0.07 * shallow,\n      distance: (6.4 - 1.35 * shallow) * zoom,\n      offset: 0.38 + (state.seaYaw || 0),\n    };\n  }\n\n  // 潛艦 3D 水下潛航視角（立體潛艦艦體、上方海面光束、3D 海底等高線山脊網格、氣泡尾跡、敵艦與下沉深水炸彈）\n  let surfaceBlendCanvas;\n  function underwaterSail(ctx, s, t, fleet, flag) {\n    const zScale = 0.12; // 100m 對應 12 單位 3D 高度\n    const subZ = flag.z * zScale;\n    const depthMeters = Math.max(0, -flag.z);\n    const depthFrac = Math.min(1, depthMeters / 100);\n    const lens = submergedLens(s, subZ, depthMeters);\n    // 先留在波峰下，最後才讓上浮畫面與水上視角接續。\n    lens.height = Math.min(-0.07, lens.height);\n    const waterCamera = seaCamera(flag, lens);\n    const above = 1 - smooth(0, 2.2, depthMeters);\n    const surfaceCamera = above > 0.001 ? shipCamera(s, flag) : null;\n    const camera = surfaceCamera ? seaCamera(flag, Object.fromEntries(\n      Object.keys(lens).map(k => [k, lens[k] + (surfaceCamera.lens[k] - lens[k]) * above])\n    )) : waterCamera;\n\n    // 1. 深海漸層水體背景（隨潛深越潛越深邃）\n    const topR = Math.round(28 * (1 - depthFrac * 0.78) + 4);\n"],["    ctx.fillStyle = bg;\n    ctx.fillRect(0, 0, W, H);\n\n    // 2. 上方海面透射的微光與斜射水下光柱（淺潛明顯、深海微弱）\n    const rayAlpha = Math.max(0.02, (1 - depthFrac * 0.88) * 0.18);\n    ctx.save();\n","    ctx.fillStyle = bg;\n    ctx.fillRect(0, 0, W, H);\n\n    shallowWaterCeiling(ctx, waterCamera, depthMeters, t, s.timeOfDay);\n\n    // 2. 上方海面透射的微光與斜射水下光柱（淺潛明顯、深海微弱）\n    const rayAlpha = Math.max(0.02, (1 - depthFrac * 0.88) * 0.18);\n    ctx.save();\n"],["      }\n    }\n\n    // 6. 繪製 3D 水下潛艦（前進並改變潛深時具備真實「縱傾仰俯角」）、淺潛（如 -3m）可見水面艦「船底與尾流（航跡）」、與下沉中的深水炸彈\n    const diveDiff = (s.targetZ ?? flag.z) - flag.z;\n    const isSubMoving = !s.silentRunning && (Math.abs(s.currentSpeed || 0) > 0.04 || Math.abs(s.throttle || 0) > 0.04 || Math.abs(s.engineOrder || 0) > 0 || s.routeRunning);\n","      }\n    }\n\n    // 只將海景接續到水面，不把艦體和文字畫兩遍。\n    if (surfaceCamera) {\n      surfaceBlendCanvas ||= document.createElement(\"canvas\");\n      if (surfaceBlendCanvas.width !== W) surfaceBlendCanvas.width = W;\n      if (surfaceBlendCanvas.height !== H) surfaceBlendCanvas.height = H;\n      const layer = surfaceBlendCanvas.getContext(\"2d\");\n      layer.clearRect(0, 0, W, H);\n      seaWater(layer, surfaceCamera, t, s.timeOfDay || \"day\");\n      ctx.save();\n      ctx.globalAlpha = above;\n      ctx.drawImage(surfaceBlendCanvas, 0, 0);\n      ctx.restore();\n    }\n\n    // 6. 繪製 3D 水下潛艦（前進並改變潛深時具備真實「縱傾仰俯角」）、淺潛（如 -3m）可見水面艦「船底與尾流（航跡）」、與下沉中的深水炸彈\n    const diveDiff = (s.targetZ ?? flag.z) - flag.z;\n    const isSubMoving = !s.silentRunning && (Math.abs(s.currentSpeed || 0) > 0.04 || Math.abs(s.throttle || 0) > 0.04 || Math.abs(s.engineOrder || 0) > 0 || s.routeRunning);\n"],["    const fleet = currentFleet(s, t * 1000), flag = fleet[0];\n    const tora = s.autoBattle ? toraCamera(s, fleet, t) : null;\n    const activeHero = tora?.hero || flag;\n    if (activeHero && activeHero.type === \"ss\" && (activeHero.z ?? 0) < -0.5) {\n      underwaterSail(ctx, s, t, fleet, activeHero);\n      return;\n    }\n","    const fleet = currentFleet(s, t * 1000), flag = fleet[0];\n    const tora = s.autoBattle ? toraCamera(s, fleet, t) : null;\n    const activeHero = tora?.hero || flag;\n    if (activeHero?.type === \"ss\" && (activeHero.z ?? 0) < 0) {\n      underwaterSail(ctx, s, t, fleet, activeHero);\n      return;\n    }\n"],["    label(ctx, bannerText, W * 0.5, 64, gs.pendingStrike ? \"#ff9b70\" : \"#ffe896\", 13);\n  }\n\n  function chart(canvas, s, t) {\n    syncCanvasSize(canvas);\n    const ctx = canvas.getContext(\"2d\");\n    // 視角旋轉前清掉上一幀，四角不保留舊機影。\n    ctx.clearRect(0, 0, W, H);\n    if (s.camera === \"parade\") victoryParade(ctx, s, t);\n    else if (s.camera === \"ground\" && s.groundSim) groundSimView(ctx, s, t);\n    else if (s.camera === \"island\" && s.island) islandTactical(ctx, s, t);\n    else if (s.camera === \"depth\") depth(ctx, s, t);\n    else if (s.camera === \"periscope\") periscope(ctx, s, t);\n    else if (s.camera === \"air\" && s.flight) air(ctx, s, t, s.flight);\n    else if (s.camera === \"recon\" && s.reconFlight) air(ctx, s, t, s.reconFlight);\n    else if (s.camera === \"sail\") sail(ctx, s, t);\n    else surface(ctx, s, t);\n  }\n\n  return { opening, openingShip, openingAir, launchHomePlane, chart, chartPos, radar, radarViewport, aircraftPreview };\n","    label(ctx, bannerText, W * 0.5, 64, gs.pendingStrike ? \"#ff9b70\" : \"#ffe896\", 13);\n  }\n\n  let lastRenderWarning = -Infinity;\n  function chart(canvas, s, t) {\n    syncCanvasSize(canvas);\n    const ctx = canvas.getContext(\"2d\");\n    // 視角旋轉前清掉上一幀，四角不保留舊機影。\n    ctx.clearRect(0, 0, W, H);\n    try {\n      if (s.camera === \"parade\") victoryParade(ctx, s, t);\n      else if (s.camera === \"ground\" && s.groundSim) groundSimView(ctx, s, t);\n      else if (s.camera === \"island\" && s.island) islandTactical(ctx, s, t);\n      else if (s.camera === \"depth\") depth(ctx, s, t);\n      else if (s.camera === \"periscope\") periscope(ctx, s, t);\n      else if (s.camera === \"air\" && s.flight) air(ctx, s, t, s.flight);\n      else if (s.camera === \"recon\" && s.reconFlight) air(ctx, s, t, s.reconFlight);\n      else if (s.camera === \"sail\") sail(ctx, s, t);\n      else surface(ctx, s, t);\n    } catch (error) {\n      // 一幀有例外時清理畫布狀態，維持動畫下一幀可重試。\n      if (typeof ctx.reset === \"function\") ctx.reset();\n      else canvas.width = canvas.width;\n      const back = canvas.getContext(\"2d\");\n      const sea = back.createLinearGradient(0, 0, 0, H);\n      sea.addColorStop(0, \"#527b96\"); sea.addColorStop(0.45, \"#adc6cf\");\n      sea.addColorStop(0.46, \"#2a6179\"); sea.addColorStop(1, \"#102b42\");\n      back.fillStyle = sea; back.fillRect(0, 0, W, H);\n      if (t < lastRenderWarning || t - lastRenderWarning >= 5) {\n        lastRenderWarning = t;\n        console.error(\"[大海戰] 單幀渲染失敗，將於下一幀重試\", s.camera, error);\n      }\n    }\n  }\n\n  return { opening, openingShip, openingAir, launchHomePlane, chart, chartPos, radar, radarViewport, aircraftPreview };\n"]],"app/src/rendering/scenery/sky-sea.js":[["    let waterTexture;\n    let skyTexture;\n    function skyBackdrop(ctx, horizon, mood = \"day\") {\n      const W = viewport.width;\n      const pal = palette(mood);\n      const hKey = `${W}x${Math.ceil(horizon)}_${mood}`;\n      if (skyTexture?.key !== hKey) {\n        const canvas = document.createElement(\"canvas\");\n        canvas.width = W; canvas.height = Math.max(4, Math.ceil(horizon) + 2);\n        const sky = canvas.getContext(\"2d\");\n        const fade = sky.createLinearGradient(0, 0, 0, horizon);\n        fade.addColorStop(0, pal.sky[0]);\n","    let waterTexture;\n    let skyTexture;\n    function skyBackdrop(ctx, horizon, mood = \"day\") {\n      const pal = palette(mood);\n      const key = Object.hasOwn(skyPalettes, mood) ? mood : \"day\";\n      if (skyTexture?.key !== key) {\n        // 地平線每幀移動，但天空圖只在時段改變時重畫，避免頻繁配置大畫布。\n        const W = 640;\n        const canvas = skyTexture?.canvas || document.createElement(\"canvas\");\n        canvas.width = W; canvas.height = 256;\n        const horizon = canvas.height;\n        const sky = canvas.getContext(\"2d\");\n        const fade = sky.createLinearGradient(0, 0, 0, horizon);\n        fade.addColorStop(0, pal.sky[0]);\n"],["            sky.fillStyle = puff; sky.beginPath(); sky.arc(0, 0, diameter, 0, Math.PI * 2); sky.fill(); sky.restore();\n          }\n        }\n        skyTexture = { key: hKey, canvas };\n      }\n      ctx.drawImage(skyTexture.canvas, 0, 0);\n    }\n\n    // 多方向非共線湧浪海面（支援黎明／正午／黃昏／霧海四種戰役時段光影，並鎖定安全地平線範圍杜絕深藍閃屏！）\n","            sky.fillStyle = puff; sky.beginPath(); sky.arc(0, 0, diameter, 0, Math.PI * 2); sky.fill(); sky.restore();\n          }\n        }\n        skyTexture = { key, canvas };\n      }\n      ctx.drawImage(skyTexture.canvas, 0, 0, viewport.width, Math.ceil(horizon) + 1);\n    }\n\n    // 多方向非共線湧浪海面（支援黎明／正午／黃昏／霧海四種戰役時段光影，並鎖定安全地平線範圍杜絕深藍閃屏！）\n"],["      skyBackdrop(ctx, horizon, mood);\n      if (!waterTexture) {\n        const canvas = document.createElement(\"canvas\");\n        canvas.width = 400; canvas.height = 170;\n        const brush = canvas.getContext(\"2d\");\n        waterTexture = { canvas, brush, pixels: brush.createImageData(canvas.width, canvas.height), updated: -1, x: Infinity, y: Infinity, c: Infinity, horizon: -1, mood: \"\" };\n      }\n","      skyBackdrop(ctx, horizon, mood);\n      if (!waterTexture) {\n        const canvas = document.createElement(\"canvas\");\n        canvas.width = 320; canvas.height = 136;\n        const brush = canvas.getContext(\"2d\");\n        waterTexture = { canvas, brush, pixels: brush.createImageData(canvas.width, canvas.height), updated: -1, x: Infinity, y: Infinity, c: Infinity, horizon: -1, mood: \"\" };\n      }\n"],["      if (t - tex.updated > 0.04 || t < tex.updated || tex.mood !== mood || Math.abs(horizon - tex.horizon) > 1 || Math.abs(camera.c - tex.c) > 0.025 || Math.hypot(camera.x - tex.x, camera.y - tex.y) > 0.15) {\n        const { width, height } = tex.canvas, data = tex.pixels.data;\n        const sunNormX = 0.74;\n        const fogFar = mood === \"mist\" ? 88 : 135;\n        for (let iy = 0; iy < height; iy++) {\n          const vNorm = (iy + 0.5) / height;\n          const sy = horizon + vNorm * (H - horizon);\n          const left = camera.waterPoint(0, sy), right = camera.waterPoint(W, sy);\n          if (!left || !right) continue;\n          const dx = (right.x - left.x) / width, dy = (right.y - left.y) / width;\n          const dist = Math.hypot((left.x + right.x) * 0.5 - camera.x, (left.y + right.y) * 0.5 - camera.y);\n          const detail = 1 - smooth(18, 95, dist);\n","      if (t - tex.updated > 0.04 || t < tex.updated || tex.mood !== mood || Math.abs(horizon - tex.horizon) > 1 || Math.abs(camera.c - tex.c) > 0.025 || Math.hypot(camera.x - tex.x, camera.y - tex.y) > 0.15) {\n        const { width, height } = tex.canvas, data = tex.pixels.data;\n        const sunNormX = 0.74;\n        const highlights = tex.highlights ||= Float32Array.from({ length: width },\n          (_, ix) => Math.exp(-Math.pow((ix / width - sunNormX) * 4.5, 2)));\n        const fogFar = mood === \"mist\" ? 88 : 135;\n        for (let iy = 0; iy < height; iy++) {\n          const vNorm = (iy + 0.5) / height;\n          const sy = horizon + vNorm * (H - horizon);\n          const left = camera.waterPoint(0, sy), right = camera.waterPoint(W, sy);\n          if (!left || !right) {\n            // 抬頭時可能沒有有效的海平面交點，不保留上一個視角的像素。\n            for (let ix = 0; ix < width; ix++) {\n              const i = (iy * width + ix) * 4;\n              data[i] = pal.water[0]; data[i + 1] = pal.water[1];\n              data[i + 2] = pal.water[2]; data[i + 3] = 255;\n            }\n            continue;\n          }\n          const dx = (right.x - left.x) / width, dy = (right.y - left.y) / width;\n          const dist = Math.hypot((left.x + right.x) * 0.5 - camera.x, (left.y + right.y) * 0.5 - camera.y);\n          const detail = 1 - smooth(18, 95, dist);\n"],["            const w5 = Math.cos(x * 5.2 + y * 3.9 - t * 3.1 + w1) * micro;\n\n            const slope = (w1 * 0.34 + w2 * 0.28 + w3 * 0.22 + w4 * 0.11 + w5 * 0.08) * detail;\n            const uNorm = ix / width;\n            const sunAlign = Math.exp(-Math.pow((uNorm - sunNormX) * 4.5, 2)) * (1 - vNorm * 0.6);\n            const sparkle = Math.max(0, slope * 0.9 + w4 * 0.45 - 0.38) * (18 + sunAlign * 95);\n            const crestFoam = Math.max(0, slope - 0.52) * 32 * micro;\n\n","            const w5 = Math.cos(x * 5.2 + y * 3.9 - t * 3.1 + w1) * micro;\n\n            const slope = (w1 * 0.34 + w2 * 0.28 + w3 * 0.22 + w4 * 0.11 + w5 * 0.08) * detail;\n            const sunAlign = highlights[ix] * (1 - vNorm * 0.6);\n            const sparkle = Math.max(0, slope * 0.9 + w4 * 0.45 - 0.38) * (18 + sunAlign * 95);\n            const crestFoam = Math.max(0, slope - 0.52) * 32 * micro;\n\n"]]};
function applyNavalVisualRelease(data) {
 const changed=[];
 for(const [path,hunks] of Object.entries(NAVAL_VISUAL_RELEASE)){
  const entry=data[path];if(!entry)return false;
  let source=new TextDecoder().decode(b64(entry[1])).replace(/\r\n/g,'\n');
  for(const [before,after] of hunks){
   const pos=source.indexOf(before);
   if(pos<0||source.indexOf(before,pos+before.length)>=0)return false;
   source=source.slice(0,pos)+after+source.slice(pos+before.length);
  }
  const bytes=enc.encode(source);
  let binary='';
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  changed.push([path,[entry[0],btoa(binary)]]);
 }
 for(const [path,entry] of changed)data[path]=entry;
 return true;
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
  if(!applyNavalVisualRelease(data))console.warn('[大海戰] 此版本的畫面檔不符，保留原版。');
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
