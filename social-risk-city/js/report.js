"use strict";
/* ===== 學生行為分析報（報紙特報＋六維星芒圖＋事件因果分析） ===== */
function computeBehaviorScores(list){
var n=list.length;
if(!n){
return [
{label:"冷靜煞車",score:50},
{label:"查證習慣",score:50},
{label:"拆解話術",score:50},
{label:"放大良善",score:50},
{label:"敏捷反應",score:50},
{label:"紅線意識",score:50}
];
}
var saved=0,acctChecks=0,totalFlags=0,photoZooms=0,goodC=0,badC=0,amps=0,blocks=0,tells=0,fastCount=0,totalLine=0,totalTimeouts=0;
list.forEach(function(r){
if(r.saved)saved++;
if(r.checkedAccount)acctChecks++;
if(r.evidenceRead?.length)totalFlags+=Math.min(3,r.evidenceRead.length);
totalFlags+=r.flagsFound||0;
photoZooms+=r.photoZooms||0;
goodC+=r.goodChoices||0;
badC+=r.badChoices||0;
if(r.amplified)amps++;
if(r.blocked)blocks++;
if(r.toldFromCard)tells++;
if(r.firstActionSec!==null&&r.firstActionSec<=6.5)fastCount++;
totalLine+=r.lineMsgs||0;
totalTimeouts+=r.timeouts||0;
});

var clamp=function(v){return Math.max(12,Math.min(100,Math.round(v)));};
var sBrake=clamp((saved/n)*100 - totalTimeouts*8);
var sVerify=clamp((acctChecks/n)*55 + Math.min(45,totalFlags*8 + photoZooms*9));
var sPersuade=clamp((goodC+badC>0?(goodC/(goodC+badC))*85:30) + (saved/n)*15 - badC*10);
var sAmplify=clamp((amps/n)*90 + 10);
var sSpeed=clamp((fastCount/n)*75 + (saved/n)*25);
var sRedline=clamp(((blocks+tells)/n)*55 + (saved/n)*45);

return [
{label:"冷靜煞車",score:sBrake},
{label:"查證習慣",score:sVerify},
{label:"拆解話術",score:sPersuade},
{label:"放大良善",score:sAmplify},
{label:"敏捷反應",score:sSpeed},
{label:"紅線意識",score:sRedline}
];
}

function buildStarburstSVG(axes){
var cx=150,cy=135,R=88,N=axes.length;
var pt=function(i,ratio){
var ang=-Math.PI/2+(i*2*Math.PI/N);
return [cx+Math.cos(ang)*R*ratio,cy+Math.sin(ang)*R*ratio];
};
var svg='<svg viewBox="0 0 300 270" role="img" aria-label="六維行為星芒圖">';
/* 同心六角網格 */
[0.25,0.5,0.75,1].forEach(function(lv){
var pts=[];
for(var i=0;i<N;i++){var p=pt(i,lv);pts.push(p[0].toFixed(1)+","+p[1].toFixed(1));}
svg+='<polygon points="'+pts.join(" ")+'" fill="'+(lv===1?"#f4f7ff":"none")+'" stroke="#c9d4f2" stroke-width="'+(lv===1?"1.8":"1")+'"/>';
});
/* 放射星芒軸線 */
for(var i=0;i<N;i++){
var outer=pt(i,1);
svg+='<line x1="'+cx+'" y1="'+cy+'" x2="'+outer[0].toFixed(1)+'" y2="'+outer[1].toFixed(1)+'" stroke="#b8c6eb" stroke-width="1.2" stroke-dasharray="3 2"/>';
}
/* 玩家星芒多邊形 */
var dataPts=axes.map(function(a,idx){
var p=pt(idx,a.score/100);
return p[0].toFixed(1)+","+p[1].toFixed(1);
});
svg+='<polygon points="'+dataPts.join(" ")+'" fill="rgba(56,103,232,0.28)" stroke="#3867e8" stroke-width="2.8" stroke-linejoin="round"/>';
/* 內圈星芒高光線（強化星芒視覺） */
axes.forEach(function(a,idx){
var p=pt(idx,a.score/100);
svg+='<line x1="'+cx+'" y1="'+cy+'" x2="'+p[0].toFixed(1)+'" y2="'+p[1].toFixed(1)+'" stroke="rgba(56,103,232,0.45)" stroke-width="1.5"/>';
svg+='<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="4.5" fill="#1d9e6c" stroke="#fff" stroke-width="1.8"/>';
var lp=pt(idx,1.24);
svg+='<text x="'+lp[0].toFixed(1)+'" y="'+(lp[1]-3).toFixed(1)+'" text-anchor="middle" font-size="11.5" font-weight="800" fill="#17203a">'+esc(a.label)+'</text>';
svg+='<text x="'+lp[0].toFixed(1)+'" y="'+(lp[1]+11).toFixed(1)+'" text-anchor="middle" font-size="11" font-weight="900" fill="#3867e8">'+a.score+'分</text>';
});
svg+='</svg>';
return svg;
}

function renderCausalDetail(r){
var box=$("causalDetail");
if(!r){box.innerHTML="<p style='margin:0;color:var(--muted)'>尚無事件紀錄。</p>";return;}
var decisions=[];
if(r.evidenceRead?.length)decisions.push("比對原始線索 ×"+r.evidenceRead.length);
if(r.goodChoices>0)decisions.push("有效勸告 ×"+r.goodChoices);
if(r.badChoices>0)decisions.push("負面說教/踩雷 ×"+r.badChoices);
if(r.checkedAccount)decisions.push("檢查帳號（紅旗 "+r.flagsFound+"）");
if(r.photoZooms>0)decisions.push("放大照片查破綻 ×"+r.photoZooms);
if(r.amplified)decisions.push("放大勸告者聲音");
if(r.blocked)decisions.push("封鎖並告訴大人");
if(r.timeouts>0)decisions.push("時空暫停逾時 ×"+r.timeouts);
if(!decisions.length)decisions.push("未即時介入操作");

var reactText=r.firstActionSec!==null?(r.firstActionSec.toFixed(1)+" 秒內出手"):"全程未出手";
var resultCls=r.saved?"good":"bad";
var resultText=r.saved
?"成功攔截！草稿在發送前刪除（殘餘截圖 "+r.finalShots+" 次）。"
:"這次沒攔下。"+(r.critical==="police"?"警方介入調查。":r.critical==="missing"?"家長發出尋人貼文。":r.nextTitle?"接著出現「"+r.nextTitle+"」，當時還有機會求助。":"危險訊息仍在流傳。")+"（轉發 "+r.finalReposts+" 次、截圖 "+r.finalShots+" 次）";

var unreadLabel=(r.uneUnread||0)>99?("99+（"+r.uneUnread+"則）"):((r.uneUnread||0)+"則");
box.innerHTML=
'<div style="font-weight:900;font-size:14.5px;margin-bottom:6px">事件 '+r.index+'：'+esc(r.title)+' <span style="font-size:12px;color:var(--muted)">（'+esc(r.scene)+' · '+reactText+'）</span></div>'+
'<div class="causal-chain">'+
  '<div class="cnode"><b>① 風險誘因</b>'+esc(r.danger)+'</div>'+
  '<div class="cnode"><b>② 洗版與 Une 施壓</b>同事件洗版 ×'+r.viralShares+'<br>Une 未讀 '+unreadLabel+'<br>其他動態插播 '+(r.crossTraffic||0)+' 則<br>最高輸入加速 ×'+r.peakSpeed.toFixed(1)+'</div>'+
  '<div class="cnode"><b>③ 你的關鍵操作</b>'+esc(decisions.join("、"))+'</div>'+
  '<div class="cnode '+resultCls+'"><b>④ 事件最終因果</b>'+esc(resultText)+'</div>'+
'</div>'+
'<div style="font-size:12.5px;color:var(--muted);font-weight:700;margin-top:4px">核心觀念：'+esc(r.lesson)+'</div>';
}

function renderStudentReport(){
var list=record.slice();
var n=list.length;
var rate=n?Math.round((savedCount/n)*100):0;
var axes=computeBehaviorScores(list);

/* 同步渲染可愛大方獎狀（或惡魔頒發證書）並切換善／惡結局音樂 */
if(typeof renderCertificate==="function")renderCertificate(list);
var isDemon=(typeof getCertificateTier==="function")&&getCertificateTier(list).isDemon;
// 音樂由片尾系統在恰恰完整結束後切換。
var certBtn=$("tabCertBtn"),repBtn=$("tabReportBtn"),paneCert=$("paneCert"),paneRep=$("paneReport");
if(certBtn&&repBtn&&paneCert&&paneRep){
certBtn.textContent=isDemon?"😈 惡魔頒發證書":"🏅 榮譽獎狀證書";
certBtn.classList.add("on");certBtn.setAttribute("aria-selected","true");
repBtn.classList.remove("on");repBtn.setAttribute("aria-selected","false");
paneCert.classList.add("on");paneRep.classList.remove("on");
}

/* 報紙日期 */
var d=new Date();
$("newsDate").textContent=d.getFullYear()+"/"+(d.getMonth()+1)+"/"+d.getDate()+" · 共檢視 "+n+" 起事件";

/* 判定報紙報導類型（得獎特報 / 深度觀察 / 犯錯警示） */
var banner=$("newsBanner"),tag=$("newsTag"),title=$("endTitle"),lead=$("endText");
banner.className="news-banner";
if(n===0){
banner.classList.add("mixed");
tag.textContent="尚未完成事件";
title.textContent="觀察報空白：還沒有任何操作紀錄";
lead.textContent="尚未完成任何社群風險事件。請回到城市中體驗點擊發文、15 秒時空暫停決策與對抗 Une 催促！";
}else if(endingMode==="preview"){
banner.classList.add("mixed");tag.textContent="練習回顧";title.textContent="這一局先停在這裡";lead.textContent="下面只記錄你玩過的事件。";
}else if(endingMode==="demon"){
banner.classList.add("alert");tag.textContent="五顆黑星・惡結局";title.textContent="危險已傳出去，這一局停下了";
lead.textContent="看看最後一次發送帶來什麼後果。做錯仍能求助，現在練習下次可以怎麼做。";
}else if(devilCount===0&&rate>=100){
banner.classList.add("award");
tag.textContent="🏆 榮譽得獎特報";
title.textContent="【頭條快訊】守護者榮獲「虛擬城市數位盾牌獎」！零失誤攔截 "+savedCount+" 起社群風暴";
lead.textContent=heroText("本報訊：面對同學 Une 連環催促與同事件大量洗版，小宇的守護者展現高度冷靜與查證習慣，在 15 秒時空暫停內精準拆解假消息因果，讓所有危險貼文全數煞車，獲頒校園最高榮譽！");
}else if(rate>=65){
banner.classList.add("mixed");
tag.textContent="📰 校園觀察報導";
title.textContent="【深度追蹤】在跟風浪潮中穩住腳步：成功攔截 "+savedCount+" 件，仍有 "+devilCount+" 件誤按發送";
lead.textContent=heroText("本報訊：面對社群轉貼洪流與同學 Une 催促加速，該生在多數關鍵時刻成功阻止小宇，但在少數高壓事件中未能及時攔下發送鍵。透過下方星芒圖可看出優勢與待加強面向。");
}else{
banner.classList.add("alert");
tag.textContent="🚨 失誤警示報導";
title.textContent="【緊急特報】Une 催促下連發 "+devilCount+" 篇風險貼文！假消息截圖在城市全面擴散";
lead.textContent="本報訊：在大量重複分享與同學 Une 訊息施壓下，發送鍵頻頻加速並失控送出。這份分析報已完整記錄每次決策的因果鏈——跌倒正是學習的起點，檢視星芒圖找出突破口！";
}

/* 星芒圖 */
$("starburstBox").innerHTML=buildStarburstSVG(axes);

/* 勳章 */
$("badges").innerHTML=Object.keys(badges).map(function(b){return "<span>"+esc(b)+"</span>";}).join("")||"<span>守護者見習生</span>";

/* KPI 與診斷文字 */
var totalLine=0,reactSum=0,reactN=0;
list.forEach(function(r){
totalLine+=r.lineMsgs||0;
if(r.firstActionSec!==null){reactSum+=r.firstActionSec;reactN++;}
});
var avgReact=reactN?(reactSum/reactN).toFixed(1)+"秒":"—";
$("kpiRow").innerHTML=
'<div class="kpi"><b>'+rate+'%</b><span>成功攔截率</span></div>'+
'<div class="kpi"><b>'+avgReact+'</b><span>平均反應時間</span></div>'+
'<div class="kpi"><b>'+totalLine+'次</b><span>承受 Une 催促</span></div>';

var sorted=axes.slice().sort(function(a,b){return b.score-a.score;});
var best=sorted[0],weak=sorted[sorted.length-1];
$("diagnosisBox").innerHTML=
'<p><b>🌟 行為優勢：</b>你在「<b>'+esc(best.label)+'</b>」（'+best.score+' 分）表現最亮眼，能有效穩定'+heroName()+'的情緒或提供關鍵查證。</p>'+
'<p><b>🎯 建議加強：</b>「<b>'+esc(weak.label)+'</b>」（'+weak.score+' 分）是目前最容易被惡魔與跟風浪潮突破的缺口。下次遇到 Une 催促加速時，別忘了善用 15 秒時空暫停、點開帳號檢視卡並放大勸告者聲音。</p>';

/* 事件因果分頁 */
var tabs=$("causalTabs");tabs.innerHTML="";
if(list.length){
list.forEach(function(r,idx){
var b=document.createElement("button");
b.className=(r.saved?"saved":"failed")+(idx===0?" on":"");
b.textContent=(r.saved?"✓ ":"✕ ")+"事件"+r.index+" "+r.title.split("：").pop();
b.onclick=function(){
tabs.querySelectorAll("button").forEach(function(el){el.classList.remove("on");});
b.classList.add("on");
renderCausalDetail(r);
};
tabs.appendChild(b);
});
renderCausalDetail(list[0]);
}else{
renderCausalDetail(null);
}

/* 完整操作時間軸 */
$("opLogList").innerHTML=actionLog.length?actionLog.map(function(a){
return "<li><b>["+esc(a.time)+"]</b>（事件 "+a.eventIndex+"）"+esc(a.text)+"</li>";
}).join(""):"<li>尚無操作紀錄。</li>";
}
