"use strict";

/* ---------- 虛擬照片預覽與上傳卡片 ---------- */
function drawPixelPhoto(scene){
  const wrap=$("pixelPhoto"); wrap.innerHTML="";
  pixelGrid(scene).flat().forEach(c=>{const i=document.createElement("i");i.style.background=c;wrap.appendChild(i);});
}

let photoOnClose=null, photoView=null, photoOpenedAt=0, danceTimer=null;
function showPhoto(scene,onClose,nodeId,trig){
  photoOnClose=onClose||null;
  const info=PHOTO_INFO[scene];
  drawPixelPhoto(scene);
  $("photoTitle").textContent=(trig&&trig.title)||"發文";
  $("photoSub").textContent=(trig&&trig.sub)||"照片預覽";
  $("photoTag").textContent=info.tag;
  $("photoCaption").textContent=fill(info.caption);
  const clues=$("photoClues"); clues.hidden=true;
  clues.innerHTML="<b>放大後看得到：</b><br>"+info.clues.map(c=>"・"+c).join("<br>");
  const isDance=scene==="dance";
  const btn=$("photoCheckBtn"); btn.disabled=false;
  btn.textContent=isDance?"放大看影片":"放大看照片";
  const px=$("pixelPhoto");
  px.classList.toggle("dancing",isDance); px.classList.remove("frameB");
  $("beatBars").hidden=!isDance; $("danceNotes").hidden=!isDance;
  clearInterval(danceTimer); danceTimer=null;
  if(isDance)danceTimer=setInterval(()=>{if(!paused)px.classList.toggle("frameB");},280);
  $("photoFootNote").textContent="";
  photoView={nodeId:nodeId||null,scene:scene,checked:false,dwellSec:0};
  photoOpenedAt=performance.now();
  if(S&&S.log)S.log.photoViews.push(photoView);
  if(S&&S.ctx)S.ctx.photoShown=true;
  $("photoOverlay").hidden=false;
  const flash=$("photoFlash"); flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go");
  btn.focus();
}

$("photoCheckBtn").addEventListener("click",e=>{
  $("photoClues").hidden=false;
  if(photoView&&photoView.scene==="dance"){
    try{
      audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
      if(audioCtx.state==="suspended")audioCtx.resume();
      [0,.28,.56,.84].forEach(off=>{
        const o=audioCtx.createOscillator(),g=audioCtx.createGain();
        o.type="triangle"; o.frequency.value=off%0.56===0?660:880;
        g.gain.setValueAtTime(.0001,audioCtx.currentTime+off);
        g.gain.exponentialRampToValueAtTime(.035,audioCtx.currentTime+off+.03);
        g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+off+.16);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(audioCtx.currentTime+off); o.stop(audioCtx.currentTime+off+.18);
      });
    }catch(err){}
  }
  if(photoView)photoView.checked=true;
  if(S&&S.ctx)S.ctx.photoChecked=true;
  e.currentTarget.disabled=true; e.currentTarget.textContent="已放大";
});

$("photoClose").addEventListener("click",()=>{
  clearInterval(danceTimer); danceTimer=null;
  $("pixelPhoto").classList.remove("dancing","frameB");
  $("beatBars").hidden=true; $("danceNotes").hidden=true;
  if(photoView)photoView.dwellSec=Math.round((performance.now()-photoOpenedAt)/100)/10;
  $("photoOverlay").hidden=true;
  const fn=photoOnClose; photoOnClose=null; photoView=null; if(fn)fn();
});

function showUploadCard(){
  const d=document.createElement("div"); d.className="uploadCard";
  d.innerHTML='<div class="upMeta">上傳中…</div><div class="upBar"><div class="upFill"></div></div>'+
    '<div class="upMeta upLikes">♥ 0・留言 0</div>';
  $("chat").appendChild(d); $("chat").scrollTop=$("chat").scrollHeight;
  let pct=0,likes=0,comments=0;
  const fillEl=d.querySelector(".upFill"),meta=d.querySelector(".upMeta"),likeEl=d.querySelector(".upLikes");
  const iv=setInterval(()=>{
    if(paused)return;
    pct=Math.min(100,pct+9+Math.random()*10);
    fillEl.style.width=pct+"%";
    if(pct>=100){meta.textContent="上傳完成。大家都看得到了。";
      likes+=Math.floor(8+Math.random()*22);comments+=Math.floor(Math.random()*4);
      likeEl.textContent="♥ "+likes+"・留言 "+comments+"（還在增加）";
      if(likes>160)clearInterval(iv);
    }else meta.textContent="上傳中… "+Math.floor(pct)+"%";
  },260);
}
