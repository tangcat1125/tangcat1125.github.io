"use strict";
/* ===== 帳號檢視卡互動（五類帳號比對、紅旗清單、封鎖與提醒） ===== */
function openAccount(key){
currentAccount=key;acctOpen=true;ensureAudio();
if(curRec&&!curRec.checkedAccount){
curRec.checkedAccount=true;
logAction("inspect","開啟「帳號檢視卡」查證陌生帳號資料");
}
$("acct").classList.add("on");
renderAccount();
}

function closeAccount(){
acctOpen=false;
$("acct").classList.remove("on");
}

function renderAccount(){
var tabs=$("acctTabs");tabs.innerHTML="";
Object.keys(ACCOUNTS).forEach(function(k){
var b=document.createElement("button");b.textContent=ACCOUNTS[k].tab;
if(k===currentAccount)b.className="on";
b.onclick=function(){currentAccount=k;renderAccount();};
tabs.appendChild(b);
});
var a=ACCOUNTS[currentAccount];
$("acctBody").innerHTML=
'<div class="profile">'+avatarHTML(a.color,currentAccount!=="normal",a.name.length)+
'<div><div class="nm">'+esc(a.name)+'</div><div class="hd">'+esc(a.handle)+'</div></div></div>'+
'<p class="bio">'+esc(a.bio)+'</p>'+
'<div class="stats"><span>追蹤者 <b>'+a.followers+'</b></span><span>追蹤中 <b>'+a.following+'</b></span></div>'+
'<div class="meta" style="margin-top:6px">共同好友：<b>'+esc(heroText(a.common))+'</b></div>'+
'<div class="wall">'+a.wall.map(function(w){return photoHTML(w[0],w[1],w[2]);}).join("")+'</div>'+
'<div class="meta">最近活動：<b>'+esc(a.activity)+'</b><br>帳號建立：<b>'+esc(a.created)+'</b></div>';

var box=$("checkItems");box.innerHTML="";
if(!foundFlags[currentAccount])foundFlags[currentAccount]={};
a.flags.forEach(function(f,i){
var b=document.createElement("button");
var found=!!foundFlags[currentAccount][i];
b.className=found?"found":"";
b.innerHTML=esc(f)+(found?'<span class="flag">紅旗</span>':"");
b.onclick=function(){
ensureAudio();tick(1200,.06,.05);
if(!foundFlags[currentAccount][i]){
foundFlags[currentAccount][i]=true;
if(curRec)curRec.flagsFound++;
logAction("flag","找出帳號紅旗："+f);
}
b.classList.add("found");
if(!b.querySelector(".flag"))b.innerHTML=esc(f)+'<span class="flag">紅旗</span>';
$("demonHead").classList.add("sheepish");
updateFlagCount();
};
box.appendChild(b);
});
$("acctNote").textContent=a.note+"（檢查時打字會暫停——慢慢看。點照片可放大找破綻。）";
updateFlagCount();
}

function flagTotal(){
var n=0;
Object.keys(foundFlags).forEach(function(k){n+=Object.keys(foundFlags[k]).length;});
return n;
}

function updateFlagCount(){
var n=flagTotal();
$("flagCount").textContent="已找到 "+n+" 個紅旗"+(n>=3?"，可以告訴"+heroName()+"了":"（找滿 3 個就能告訴"+heroName()+"）");
$("tellBtn").disabled=n<3||toldFromCard||phase!=="typing";
}

function bindAccountCard(){
$("demonHead").onclick=function(){if(cur)openAccount(cur.account);};
$("cityDemon").onclick=function(){if(cur)openAccount(cur.account);};
$("closeAcct").onclick=closeAccount;

$("tellBtn").onclick=function(){
if(toldFromCard||phase!=="typing")return;
toldFromCard=true;badges["先檢查再互動"]=1;badges["分辨假帳號"]=1;
if(curRec)curRec.toldFromCard=true;
logAction("good","整理紅旗證據並提醒小宇「先別加好友」");
sway=Math.max(0,sway-24);
feedback("你把紅旗一條一條唸給小宇聽。他盯著帳號看了很久：「……原來破綻這麼多，我剛剛都沒看。」","good");
closeAccount();renderHUD();checkResolve();
};

$("blockBtn").onclick=function(){
if(blocked||phase!=="typing"){closeAccount();return;}
blocked=true;badges["封鎖＋告訴大人"]=1;
if(curRec)curRec.blocked=true;
logAction("good","果斷「封鎖帳號＋告訴大人」，切斷惡魔連結");
sway=Math.max(0,sway-18);
feedback("你陪小宇封鎖帳號，並告訴大人。切斷連結，惡魔就靠近不了。","good");
closeAccount();renderHUD();checkResolve();
};
}
