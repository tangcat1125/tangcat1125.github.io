"use strict";
/* ===== 可愛大方獎狀系統（金／銀／銅榮譽證書 ＋ 搞砸專屬「惡魔頒發證書」） ===== */
function getCertificateTier(list){
var n=list.length;
var rate=n?Math.round((savedCount/n)*100):0;
if(endingMode==="preview"){
return {tier:"bronze",colorName:"練習",certTitle:"觀察紀錄",orgZh:"小宇社群守護部",orgEn:"Practice Record",minister:"守護部",sealText:"練習",body:"這一局先停在這裡。\n只看已完成的事件，不算分數。\n下次再練習先停、查清楚、找人幫忙。",mascotImg:"models/mascots/mascot_guardian.jpg",isDemon:false};
}
if(endingMode!=="demon"&&n>0&&devilCount===0&&rate===100){
return {
tier:"gold",
colorName:"金色",
certTitle:"榮譽證書",
orgZh:"小宇社群守護部",
orgEn:"Ministry of Digital Guard",
minister:"守護部 部長",
sealText:"守護",
body:"您在社群風暴中始終冷靜查證，\n成功攔截所有假消息與惡魔陷阱。\n特頒此證書，表揚您成為\n最可靠的數位守護者！",
mascotImg:"models/mascots/mascot_guardian.jpg",
isDemon:false
};
}
if(endingMode!=="demon"&&n>0&&rate>=75){
return {
tier:"silver",
colorName:"銀色",
certTitle:"榮譽證書",
orgZh:"小宇社群守護部",
orgEn:"Ministry of Digital Guard",
minister:"守護部 部長",
sealText:"守護",
body:"您面對同學催促與洗版浪潮，\n展現穩健的查證習慣與判斷力。\n特頒此證書，期勉您持續\n守護自己與身邊朋友的數位安全。",
mascotImg:"models/mascots/mascot_guardian.jpg",
isDemon:false
};
}
if(endingMode!=="demon"&&n>0&&rate>=50){
return {
tier:"bronze",
colorName:"銅色",
certTitle:"榮譽證書",
orgZh:"小宇社群守護部",
orgEn:"Ministry of Digital Guard",
minister:"守護部 部長",
sealText:"守護",
body:"您勇於面對社群風險的考驗，\n在關鍵時刻努力拉住小宇煞車。\n特頒此證書，期勉您持續練習\n先查證再轉貼，讓思考成為日常。",
mascotImg:"models/mascots/mascot_guardian.jpg",
isDemon:false
};
}
/* 搞得特別糟（攔截率 < 50% 或 0 事件）：惡魔親自頒獎！ */
return {
tier:"demon",
colorName:"惡魔",
certTitle:"擴散證書",
orgZh:"惡魔擴散總部",
orgEn:"Ministry of Viral Chaos",
minister:"惡魔總部 部長",
sealText:"惡魔",
body:"五顆黑星讓這一局停下來。\n長角的是故事角色，不是你。\n下次先停、查證、找人幫忙，\n已經傳錯也可以求助。",
mascotImg:"models/mascots/mascot_demon.jpg",
isDemon:true
};
}

function formatRocDate(){
var d=new Date();
var roc=d.getFullYear()-1911;
return "中華民國"+roc+"年"+(d.getMonth()+1)+"月"+d.getDate()+"日";
}

function certSignatureSVG(isDemon,sealText){
var ink=isDemon?"#3a1d54":"#232b40";
var path=isDemon
?'<path d="M16 24 C28 18, 46 16, 60 20 M38 12 C34 26, 26 38, 18 48 M34 28 C44 34, 52 40, 62 46 M76 16 C86 14, 102 12, 114 16 M94 16 C92 28, 90 40, 88 50 M72 34 C86 30, 104 28, 122 32 M70 50 C88 46, 108 46, 128 50" fill="none" stroke="'+ink+'" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
:'<path d="M18 22 C30 18, 44 16, 54 18 M36 10 C34 26, 30 42, 26 52 M20 34 C34 28, 46 26, 56 34 M72 16 C84 14, 96 14, 106 16 M86 16 C84 28, 76 42, 68 50 M84 26 C96 34, 108 42, 122 46 M102 22 C110 22, 118 24, 126 22" fill="none" stroke="'+ink+'" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
return '<svg viewBox="0 0 164 60" class="cert-sig-svg" aria-label="部長手寫簽名">'+path+
'<rect x="134" y="14" width="24" height="32" rx="3" fill="none" stroke="#d93838" stroke-width="2.2"/>'+
'<text x="146" y="29" text-anchor="middle" font-size="10.5" font-weight="900" fill="#d93838">'+esc(sealText.slice(0,1))+'</text>'+
'<text x="146" y="42" text-anchor="middle" font-size="10.5" font-weight="900" fill="#d93838">'+esc(sealText.slice(1,2))+'</text>'+
'</svg>';
}

function renderCertificate(list){
var box=$("certMount");
if(!box)return;
var info=getCertificateTier(list);
var savedName="";
var prevInput=$("certNameInput");
if(prevInput)savedName=prevInput.value;

var doodles=info.isDemon
?'<span class="cd d1">😈</span><span class="cd d2">📢</span><span class="cd d3">▣</span><span class="cd d4">⚡</span><span class="cd d5">🎁</span><span class="cd d6">❗</span>'
:'<span class="cd d1">🛡️</span><span class="cd d2">🔍</span><span class="cd d3">✓</span><span class="cd d4">💬</span><span class="cd d5">⭐</span><span class="cd d6">📱</span>';

box.innerHTML=
'<div class="cert-frame tier-'+info.tier+'" id="certFrame">'+
  '<div class="cert-paper">'+
    '<span class="cert-corner tr"></span><span class="cert-corner bl"></span>'+
    doodles+
    '<div class="cert-medal">'+
      '<div class="cert-ribbon"></div>'+
      '<div class="cert-medallion">'+
        '<div class="cert-medallion-in">'+
          '<img src="'+info.mascotImg+'" alt="'+esc(info.colorName)+'獎章頭像">'+
        '</div>'+
      '</div>'+
    '</div>'+
    '<div class="cert-org"><b>'+esc(heroText(info.orgZh))+'</b><span>'+esc(info.orgEn)+'</span></div>'+
    '<div class="cert-title-block">'+
      '<div class="cert-color-word">'+
        '<i class="spark l1"></i><i class="spark l2"></i>'+
        '<span>'+esc(info.colorName)+'</span>'+
        '<i class="spark r1"></i><i class="spark r2"></i>'+
      '</div>'+
      '<div class="cert-main-word">'+esc(info.certTitle)+'</div>'+
    '</div>'+
    '<div class="cert-name-row">'+
      '<input id="certNameInput" type="text" maxlength="16" placeholder="點此輸入你的姓名" value="'+esc(savedName)+'" aria-label="獎狀得獎人姓名">'+
    '</div>'+
    '<p class="cert-body">'+esc(heroText(info.body)).replace(/\n/g,"<br>")+'</p>'+
    '<div class="cert-footer">'+
      '<div class="cert-minister">'+esc(info.minister)+'</div>'+
      '<div class="cert-sig">'+certSignatureSVG(info.isDemon,info.sealText)+'</div>'+
    '</div>'+
    '<div class="cert-date">'+esc(formatRocDate())+'</div>'+
    '<div class="cert-mascot">'+
      '<img src="'+info.mascotImg+'" alt="'+esc(info.colorName)+'吉祥物">'+
    '</div>'+
  '</div>'+
'</div>';

/* 預填臉書操作心得範本（含指定開頭標籤與標註） */
var draftEl=$("fbDraftBox");
if(draftEl){
var n=list.length;
var certFull=info.colorName+info.certTitle;
draftEl.value=
"＃貓老師開發課程遊戲\n"+
"＃使用心得分享\n"+
"＠唐宇新\n\n"+
"剛體驗完《"+heroName()+"的社群世界》（攔截 "+savedCount+" / "+n+" 件，獲得「"+certFull+"」），我的操作心得：\n";
}
var st=$("fbStatus");
if(st)st.textContent="";
}
