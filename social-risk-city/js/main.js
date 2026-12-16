"use strict";
/* ===== 入口啟動與介面事件綁定 ===== */
(function initApp(){
/* 16:9 舞台自適應 */
window.addEventListener("resize",fitStage);
window.addEventListener("orientationchange",function(){setTimeout(fitStage,60);});
fitStage();

/* 掛載 3D 方塊角色與初始化城市 */
mountCharacters();
initCity();
startCityTimers();

/* 綁定照片檢視器與帳號檢視卡 */
bindPhotoViewer();
bindAccountCard();

/* 頂部功能按鈕 */
if($("bgmBtn"))$("bgmBtn").onclick=function(){
ensureAudio();
setBgmEnabled(!bgmOn);
this.textContent="音樂："+(bgmOn?"開":"靜音");
this.setAttribute("aria-pressed",bgmOn);
};

$("soundBtn").onclick=function(){
soundOn=!soundOn;ensureAudio();
this.textContent="輸入聲："+(soundOn?"開":"靜音");
this.setAttribute("aria-pressed",soundOn);
};

$("pauseBtn").onclick=function(){
userPaused=!userPaused;ensureAudio();
if(typeof setBgmPaused==="function")setBgmPaused(userPaused);
this.textContent=userPaused?"繼續":"暫停";
this.setAttribute("aria-pressed",userPaused);
if(userPaused)feedback("已暫停。城市和事件都停下來了，按「繼續」接著玩。","mid");
};

$("restartBtn").onclick=function(){if(!started)return;ensureAudio();resetGame();};
$("endBtn").onclick=function(){if(!started)return;ensureAudio();showEnd(true);};

/* 主角狀態面板 */
$("hero").onclick=function(){ensureAudio();$("hud").classList.toggle("on");renderHUD();};
$("hudClose").onclick=function(){$("hud").classList.remove("on");};

/* 手機發文草稿 / 發布 / 勸告者 / 建議 Sheet */
$("draftBox").onclick=function(){
ensureAudio();
if(phase==="typing")openSuggest();
else if(started)feedback("目前沒有正在打字的發文。下一個事件會隨機發生。","mid");
};
$("letGoBtn").onclick=function(){
logAction("system","手動放開發文草稿，時空恢復流動");
closeSuggest();
};
bindAdvisorReader();
$("pubBtn").onclick=function(){
if(phase==="typing")feedback("發布鍵是小宇的手在按！點上方的草稿框可觸發「時空暫停 15 秒」阻止他。","mid");
};

/* 主角性別切換（小宇 / 小晴） */
function applyHeroGender(g){
heroGender=(g==="girl")?"girl":"boy";
var name=heroName();
var worldTitle=name+"的社群世界";
document.title="小宇與小晴的社群世界";
if($("whereText"))$("whereText").textContent=worldTitle;
var cityCap=document.querySelector(".city .cap");
if(cityCap&&cityCap.firstChild)cityCap.firstChild.nodeValue=worldTitle;
if($("bubbleWho"))$("bubbleWho").textContent=name+"的心裡話";
if($("heroName"))$("heroName").textContent=name+"（無知跟風者）";
if($("hudWho"))$("hudWho").textContent=name+"現在的狀態";
if($("tellBtn"))$("tellBtn").textContent="告訴"+name+"：先別加";
var hm=$("heroMount");
if(hm){
hm.setAttribute("data-char",heroGender==="girl"?"heroGirl":"hero");
mountCharacters();
}
var bBoy=$("pickBoyBtn"),bGirl=$("pickGirlBtn");
if(bBoy&&bGirl){
bBoy.classList.toggle("on",heroGender==="boy");
bBoy.setAttribute("aria-checked",heroGender==="boy");
bGirl.classList.toggle("on",heroGender==="girl");
bGirl.setAttribute("aria-checked",heroGender==="girl");
}
}
if($("pickBoyBtn"))$("pickBoyBtn").onclick=function(){ensureAudio();tick(1100,.05,.04);applyHeroGender("boy");};
if($("pickGirlBtn"))$("pickGirlBtn").onclick=function(){ensureAudio();tick(1350,.05,.04);applyHeroGender("girl");};

/* 開始 / 再玩一次 */
$("startBtn").onclick=function(){
ensureAudio();started=true;
$("startOverlay").classList.add("off");
resetGame();
};
$("againBtn").onclick=function(){
ensureAudio();started=true;
resetGame();
};

/* 結算分頁切換與列印獎狀 */
function switchEndTab(which){
var isCert=(which==="cert");
$("tabCertBtn").classList.toggle("on",isCert);
$("tabCertBtn").setAttribute("aria-selected",isCert);
$("tabReportBtn").classList.toggle("on",!isCert);
$("tabReportBtn").setAttribute("aria-selected",!isCert);
$("paneCert").classList.toggle("on",isCert);
$("paneReport").classList.toggle("on",!isCert);
}
$("tabCertBtn").onclick=function(){switchEndTab("cert");};
$("tabReportBtn").onclick=function(){switchEndTab("report");};
$("goReportBtn").onclick=function(){switchEndTab("report");};
$("printCertBtn").onclick=function(){window.print();};

/* 複製心得並前往貓老師臉書 */
function copyFeedbackDraft(onDone){
var box=$("fbDraftBox");
var text=box?box.value:"";
if(navigator.clipboard&&navigator.clipboard.writeText){
navigator.clipboard.writeText(text).then(function(){onDone(true);}).catch(function(){
fallbackCopy(box,onDone);
});
}else{
fallbackCopy(box,onDone);
}
}
function fallbackCopy(box,onDone){
try{
if(box){box.focus();box.select();document.execCommand("copy");}
onDone(true);
}catch(e){onDone(false);}
}
$("fbCopyOnlyBtn").onclick=function(){
copyFeedbackDraft(function(ok){
$("fbStatus").textContent=ok?"✓ 已複製心得文字！可以隨時貼上分享。":"請手動全選上方文字複製。";
});
};
$("fbShareBtn").onclick=function(){
copyFeedbackDraft(function(ok){
$("fbStatus").textContent=ok
?"✓ 心得已複製！已開啟貓老師臉書，直接「貼上（Ctrl+V）」即可發佈！"
:"已開啟貓老師臉書，請複製上方心得文字貼上分享。";
var url=(typeof FEEDBACK_FB_URL==="string"&&FEEDBACK_FB_URL)?FEEDBACK_FB_URL:"https://www.facebook.com/kemi.tang";
window.open(url,"_blank","noopener,noreferrer");
});
};

/* 啟動城市日常與慢速可讀跟風迴圈（2.0 秒一次，不會滑太快） */
followTimer=setInterval(followStep,2000);
setWindows("night");
renderProgress();
renderHUD();
if(new URLSearchParams(location.search).get("certificatePreview")==="1"){
 endingMode="preview";
 $("startOverlay").classList.add("off");
 showEndingReport(true);
 $("againBtn").textContent="回到遊戲";
 $("againBtn").onclick=()=>location.replace("index.html");
}
})();
