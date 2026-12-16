"use strict";
/* ===== 遊戲狀態、HUD、泡泡、手機動態與操作紀錄 ===== */
var TOTAL=8;
var heroGender="boy"; /* "boy" = 小宇, "girl" = 小晴 */
var started=false,userPaused=false,suggestOpen=false,acctOpen=false,photoOpen=false,advisorReading=false;

function heroName(){return heroGender==="girl"?"小晴":"小宇";}
function heroHandle(){return heroGender==="girl"?"@xiaoqing_daily":"@xiaoyu_daily";}
function heroText(s){
var str=String(s==null?"":s);
if(heroGender!=="girl")return str;
return str.replace(/小宇/g,"小晴");
}
var phase="idle"; /* idle / between / typing / resolved / ended */
var cur=null,curScene=SCENES[0],sway=50,tired=50,typedLen=0;
var likes=0,comments=0,reposts=0,shots=0,greenSpread=0;
var amplified=false,toldFromCard=false,blocked=false;
var savedCount=0,devilCount=0,eventCount=0,lastEventId=null,bag=[];
var currentAccount="flashy",foundFlags={},badges={},record=[];
var curEngines={U:0,X:0,Y:0,A:0,DI:0,pf:0};
var typeTimer=null,followTimer=null,token=0,usedChoices={};

/* 新增：Une 催促加速（含突發 99+ 轟炸）、大量重複分享、15 秒時空暫停、操作紀錄 */
var lineCount=0,uneUnread=0,viralShares=0,speedMult=1,lineHideTimer=null,toastTimer=null;
var uneBurstTimers=[];
var freezeLeft=0,freezeTimer=null;
var actionLog=[]; /* 完整時間軸操作紀錄 */
var curRec=null;  /* 當前事件的詳細行為與因果紀錄 */

function isPaused(){return userPaused||suggestOpen||acctOpen||photoOpen||advisorReading||!started||phase==="cinematic"||phase==="consequence"||phase==="ended";}

function nowStamp(){
var d=new Date();
return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")+":"+String(d.getSeconds()).padStart(2,"0");
}

function logAction(type,text){
var entry={
time:nowStamp(),
eventIndex:eventCount,
eventTitle:cur?cur.title:"系統",
type:type,
text:text
};
actionLog.push(entry);
if(curRec){
curRec.actions.push(entry);
if(curRec.firstActionSec===null&&type!=="system"&&type!=="line"&&type!=="viral"){
curRec.firstActionSec=Math.max(0.1,Math.round((Date.now()-curRec.startedAt)/100)/10);
}
}
}

function later(fn,ms){
var t=token;
setTimeout(function(){
if(t===token&&!userPaused&&!advisorReading)fn();
else if(t===token){
var iv=setInterval(function(){
if(t!==token){clearInterval(iv);return;}
if(!userPaused&&!advisorReading){clearInterval(iv);fn();}
},300);
}
},ms);
}

function renderProgress(){
var h="",core=record.filter(r=>!r.isFollowup);
for(var i=0;i<TOTAL;i++){
var cls=i<core.length?(core[i].saved?"done":"repaired"):i===core.length&&phase==="typing"?"now":"";
h+='<i class="'+cls+'"></i>';
}
$("progress").innerHTML=h;
}

function levelOf(){
if(phase==="resolved"&&sway<=30)return 2;
if(sway<=18)return 2;
if(sway<=42)return 3;
if(sway<=62)return 4;
if(sway<=84)return 5;
return 6;
}

function renderHUD(){
renderBlackStars();
var lv=levelOf();
document.querySelectorAll("#lights span").forEach(function(s){s.classList.toggle("on",+s.dataset.l===lv);});
$("swayNum").textContent=Math.round(sway)+" / 100";
$("swayBar").style.width=sway+"%";
$("tiredNum").textContent=tired+" / 100";
$("tiredBar").style.width=tired+"%";
var e=curEngines;
var rows=[
["U 日常淨值",Math.max(0,Math.min(100,50+e.U/2)),"#37b24d"],
["X 交雜擴散",Math.min(100,e.X),"#e8910c"],
["Y 圖像武器化",e.Y,"#e05252"],
["A 帳號污衊",Math.min(100,e.A),"#c2255c"],
["DI 惡魔結構",e.DI,"#7c3aed"],
["pf 立場洗版",e.pf,"#5b6480"]
];
$("engines").innerHTML=rows.map(function(r){
return '<div class="meter"><label><span>'+r[0]+'</span><span>'+Math.round(r[1])+'</span></label>'+
'<div class="bar"><i style="width:'+r[1]+'%;background:'+r[2]+'"></i></div></div>';
}).join("");
$("dangerLink").textContent=cur?cur.danger:"事件隨機發生中，先觀察城市。";
var hero=$("hero");
hero.classList.toggle("leanL",sway>=62&&phase==="typing");
hero.classList.toggle("leanR",sway<=34&&phase==="typing");
hero.classList.toggle("tempted",sway>=62&&phase==="typing"&&!hero.classList.contains("devil"));
renderSpread();
}

function renderSpread(){
$("spreadRow").innerHTML="<span>♥ 讚 <b>"+likes+"</b></span><span>留言 <b>"+comments+"</b></span>"+
"<span>↻ 轉貼 <b>"+reposts+"</b></span><span>▣ 截圖 <b>"+shots+"</b></span>"+
(uneUnread>0?"<span style='color:"+(uneUnread>99?"#e23b3b":"#06c755")+"'>Une 未讀 <b>"+(uneUnread>99?"99+（"+uneUnread+"）":uneUnread)+"</b></span>":"")+
(greenSpread>0?"<span style='color:var(--green)'>✓ 查證擴散 <b>"+greenSpread+"</b></span>":"");
$("likeCount").textContent=likes>0?("已有 "+(300+likes*3)+" 人在看"):"";
var sp=$("speedTag");
if(sp){
if(speedMult>1.05&&phase==="typing"){
sp.textContent="⚡ 發送加速 ×"+speedMult.toFixed(1);
sp.classList.add("on");
}else{
sp.textContent="";
sp.classList.remove("on");
}
}
var vp=$("viralPill");
if(vp){
if(viralShares>=1&&phase==="typing"){
vp.textContent="🔥 相同事件洗版 ×"+viralShares;
vp.classList.add("on");
}else{
vp.textContent="";
vp.classList.remove("on");
}
}
}

function setBubble(text,photoKind,label){
$("bubbleText").textContent=heroText(text);
$("bubbleMini").innerHTML=photoKind?pixHTML(photoKind):"";
$("bubbleMini").style.display=photoKind?"inline-block":"none";
$("bubbleMini").title=label||"";
var hero=$("hero");
hero.classList.add("talking");
setTimeout(function(){hero.classList.remove("talking");},1900);
}

function trimFeed(){
var feed=$("feed");
while(feed.children.length>18){
var victim=feed.querySelector(".followpost,.shotpost,.viralpost")||feed.firstChild;
if(!victim)break;
feed.removeChild(victim);
}
}

function feedParagraphs(value){
 var story=heroText(value);
 if(story.length<=37)return "<p>"+esc(story)+"</p>";
 var parts=story.split(/(?<=[。！？])(?=[^」』）】。！？\s])/u),out=[],line="";
 for(var i=0;i<parts.length;i++){
  line+=parts[i];
  if(line.length>=26||i===parts.length-1){out.push(line);line="";}
 }
 return out.map(function(x){return "<p>"+esc(x)+"</p>";}).join("");
}
function addPost(p,cls){
var d=document.createElement("div");d.className="post "+(cls||"");
d.innerHTML=avatarHTML(p.color,!!p.demon,p.name.length)+'<div class="txt">'+
(p.viralTag?'<span class="vtag">'+esc(heroText(p.viralTag))+'</span><br>':"")+
'<span class="nm">'+esc(heroText(p.name))+'</span> <span class="hd">'+esc(p.handle)+'</span>'+
feedParagraphs(p.text)+
(p.photo?photoHTML(p.photo,p.photoLabel||"方塊照片",p.photoFlaw||(cur&&cur.photo===p.photo?cur.photoFlaw:"")):"")+
'<div class="acts"><span>♥ <b>'+(p.likes||0)+'</b></span><span>留言</span><span>↻ 轉貼</span><span>▣ 截圖</span></div></div>';
$("feed").appendChild(d);trimFeed();$("feed").scrollTop=$("feed").scrollHeight;
return d;
}

function addSys(text){
var d=document.createElement("div");d.className="post sys";d.textContent=heroText(text);
$("feed").appendChild(d);trimFeed();$("feed").scrollTop=$("feed").scrollHeight;
return d;
}

/* 手機內精簡提示條（取代原本手機下方的 HUD） */
function feedback(text,kind){
var t=$("phoneToast");
if(!t)return;
t.textContent=heroText(text);
t.className="phone-toast on "+(kind||"mid");
clearTimeout(toastTimer);
toastTimer=setTimeout(function(){t.classList.remove("on");},4600);
}
