"use strict";
/* ===== 核心遊戲引擎：慢速可讀滑動、大量重複分享波、同學 LINE 催促加速、15 秒時空暫停、發送即定局 ===== */
var queuedFollowup=null,criticalEnding=null;
function mainEventCount(){return record.filter(r=>!r.isFollowup).length;}
var BASE_TYPE_MS=520; /* 基礎打字速度，受 LINE 催促加速影響 */

function recalcTypeSpeed(){
clearInterval(typeTimer);
if(phase!=="typing")return;
var ms=Math.max(135,Math.round(BASE_TYPE_MS/speedMult));
typeTimer=setInterval(typeStep,ms);
}

function clearUneBurst(){
uneBurstTimers.forEach(function(id){clearTimeout(id);});
uneBurstTimers=[];
}

/* 同學透過 Une 不斷訊息這個假消息，觸發發送鍵加速（支援突發連環叮叮叮破 99+） */
function triggerLineMsg(isBurst){
if(phase!=="typing"||isPaused()||!cur)return;
lineCount++;
var addUnread=isBurst?ri(16,31):ri(4,12);
uneUnread+=addUnread;
speedMult=Math.min(3.6,1+lineCount*0.26+(uneUnread>99?0.45:0));
if(curRec){
curRec.lineMsgs=lineCount;
curRec.uneUnread=uneUnread;
curRec.peakSpeed=Math.max(curRec.peakSpeed,speedMult);
}
recalcTypeSpeed();
lineDing(!!isBurst);
var cm=pick(LINE_CLASSMATES);
var msg=heroText(pick(cm.msgs))+"（"+(cur.photoLabel||"這則貼文")+"）";
$("lineSender").textContent=cm.sender;
$("lineBoost").textContent=(uneUnread>99?"🔥 99+ 洗版加速 ×":"⚡ 發送加速 ×")+speedMult.toFixed(1);
$("lineMsg").textContent=msg;
var badge=$("uneBadge");
if(badge){
badge.textContent=uneUnread>99?"99+":String(uneUnread);
badge.classList.toggle("over99",uneUnread>99);
}
var lt=$("lineToast");
lt.classList.remove("on","burst");
void lt.offsetWidth;
lt.classList.add("on");
if(isBurst||uneUnread>99)lt.classList.add("burst");
var scr=$("screen");
scr.classList.remove("buzz");
void scr.offsetWidth;
scr.classList.add("buzz");
clearTimeout(lineHideTimer);
lineHideTimer=setTimeout(function(){lt.classList.remove("on","burst");},3800);
sway=Math.min(97,sway+(isBurst?1.8:2.4));
if(!isBurst){
logAction("line","同學 "+cm.sender+" 透過 Une 催促轉傳假消息（未讀 "+(uneUnread>99?"99+":uneUnread)+"、加速 ×"+speedMult.toFixed(1)+"）");
}
renderHUD();
if(sway>=95)failEvent();
}

/* 突發事件連環叮叮叮轟炸：連續 5~7 則 Une 快速湧入，未讀衝破 99+ */
function triggerUneBurst(waves){
clearUneBurst();
var total=waves||ri(5,7);
logAction("line","🚨 突發 Une 群組洗版轟炸！訊息連環叮叮叮湧入，發送鍵急速加快！");
for(var i=0;i<total;i++){
(function(idx){
var tid=setTimeout(function(){
if(phase!=="typing"||isPaused()||!cur)return;
triggerLineMsg(true);
},idx*380);
uneBurstTimers.push(tid);
})(i);
}
}

function layerTraffic(){
 var others=EVENTS.filter(e=>e.id!==cur.id&&e.id!==cur.chainRoot);
 var other=pick(others);if(!other)return;
 var tags=["UNE 插播","TikTook 動態","群組分享"];
 addPost({name:pick(tags),handle:"@city_feed",color:"#7868ad",viralTag:"同時發生",text:other.title+"。另一則消息也出現在動態中。",likes:ri(4,28)},"followpost");
 if(curRec)curRec.crossTraffic=(curRec.crossTraffic||0)+1;
 logAction("viral","同時有其他動態插進來："+other.title);
 sway=Math.min(97,sway+rnd(.25,1.3));
}
function followStep(){
if(!started||isPaused())return;
if(phase==="between"||phase==="resolved"){
var amb=Math.random();
if(amb<.45)cityBubbleOne("heart");else if(amb<.7)cityBubbleOne("repost");
else if(amb<.85)cityBubbleOne("shot");else cityBubbleOne("green");
return;
}
if(phase!=="typing")return;
if(Math.random()<.26)layerTraffic();
var wave=PublicFeedCases.shift(cur,curRec);
if(wave){
 addPost({...wave,viralTag:"同話題又被轉貼"},"viralpost");
 cityBubbleOne("repost");reposts+=2;curEngines.pf=Math.min(100,curEngines.pf+5);
 sway=Math.min(97,sway+.8);
 logAction("viral","不同說法同時湧進動態："+wave.name);
}

var roll=Math.random();
if(amplified&&roll<.45){
greenSpread+=ri(3,9);likes+=ri(2,8);
cityBubbleOne("green",["無知跟風者","熱心分享者","查證守護者"]);
if(Math.random()<.45){
var f=pick(FOLLOWERS);
addPost({name:f[0],handle:f[1],color:"#37b24d",text:"轉貼查證文：先等一下，查清楚再傳。✓",likes:ri(5,60)},"followpost");
}
sway=Math.max(0,sway-1.4);renderHUD();checkResolve();return;
}

/* 大量分享爆發條件：進行到中段或搖擺上升時，相同事件不斷被重複分享 + 同學 LINE 轟炸 */
var isViralSurge=(reposts>=3||sway>=56||typedLen>=6);
if(isViralSurge&&roll<.42){
viralShares++;
reposts+=ri(3,9);likes+=ri(18,65);
if(curRec)curRec.viralShares=viralShares;
var vf=pick(FOLLOWERS);
var origText=cur.feed[0]?cur.feed[0].text:cur.sub;
addPost({
name:vf[0],handle:vf[1],color:vf[2],
viralTag:"🔥 大量分享 · 相同事件連續轉貼 ×"+viralShares,
text:"↻ 轉貼同一則消息："+origText.slice(0,46)+"…… "+pick(cur.follow),
likes:ri(40,320)
},"viralpost");
cityBubbleOne("repost",["無知跟風者","無知跟風者","情緒轉貼者","帶風向者"]);
curEngines.X+=2.2;sway=Math.min(97,sway+2.0);
if(viralShares===1)logAction("viral","進入「大量分享波」，相同假消息在 Threads 連續洗版");
/* 大量分享時觸發突發 Une 連環叮叮叮轟炸（未讀破 99+），加速發送 */
if(viralShares===1||Math.random()<.55)triggerUneBurst(ri(5,7));
else triggerLineMsg(false);
renderHUD();
if(sway>=95)failEvent();
return;
}

if(roll<.38){ /* 點讚 */
likes+=ri(8,42);cityBubbleOne("heart",["無知跟風者","無知跟風者","情緒轉貼者","熱心分享者"]);
tick(2100,.03,.02);sway=Math.min(97,sway+.7);
}else if(roll<.64){ /* 跟風轉發 */
reposts+=ri(1,5);likes+=ri(4,20);
cityBubbleOne("repost",["無知跟風者","無知跟風者","情緒轉貼者","帶風向者"]);
curEngines.X+=1.4;sway=Math.min(97,sway+1.2);
if(Math.random()<.5){
var f2=pick(FOLLOWERS);
addPost({name:f2[0],handle:f2[1],color:f2[2],text:"↻ 轉貼了："+pick(cur.follow),likes:ri(3,90)},"followpost");
}
/* 偶爾同學先從 Une 丟消息過來（突發時直接連環轟炸） */
if(Math.random()<.32)triggerUneBurst(ri(4,6));
else if(Math.random()<.35)triggerLineMsg(false);
}else if(roll<.84){ /* 留言吵架 / 跟風 */
comments+=ri(1,6);likes+=ri(3,16);
cityBubbleOne(Math.random()<.6?"red":"purple");
curEngines.A+=.7;sway=Math.min(97,sway+1.0);
if(Math.random()<.55){
var f3=pick(FOLLOWERS);
addPost({name:f3[0],handle:f3[1],color:f3[2],text:pick(cur.follow),likes:ri(2,120)},"followpost");
}
}else{ /* 截圖發文：截圖重生 */
shots++;reposts+=ri(1,4);likes+=ri(6,24);
shutter();
var scr=$("screen");scr.classList.remove("flash");void scr.offsetWidth;scr.classList.add("flash");
cityBubbleOne("shot",["無知跟風者","帶風向者","情緒轉貼者"]);
curEngines.X+=2.4;sway=Math.min(97,sway+1.5);
var f4=pick(FOLLOWERS);
var d=document.createElement("div");d.className="post shotpost";
d.innerHTML=avatarHTML(f4[2],false,f4[0].length)+'<div class="txt">'+
'<span class="shotlabel">▣ 截圖發文 · 截圖重生</span><br>'+
'<span class="nm">'+esc(f4[0])+'</span> <span class="hd">'+esc(f4[1])+'</span>'+
'<p>截圖存證了！原帖刪掉也沒用，我這裡還有。'+esc(pick(cur.follow))+'</p>'+
photoHTML(cur.photo,cur.photoLabel+"（截圖）",cur.photoFlaw)+
'<div class="acts"><span>♥ <b>'+ri(10,200)+'</b></span><span>留言</span><span>↻ 轉貼</span></div></div>';
$("feed").appendChild(d);trimFeed();$("feed").scrollTop=$("feed").scrollHeight;
if(shots===1)addSys("有人截圖發文了：截圖重生，原帖刪除也還在流傳。阻止要趁早。");
}
renderHUD();
if(sway>=95)failEvent();
}

/* ===== 隨機事件抽籤與排程 ===== */
function nextFromBag(){
if(!bag.length){
bag=eventCount===0?seedRiskBag():shuffle(EVENTS.map(function(_,i){return i;}));
if(bag.length>1&&EVENTS[bag[bag.length-1]].id===lastEventId){
var t=bag[0];bag[0]=bag[bag.length-1];bag[bag.length-1]=t;
}
}
return EVENTS[bag.pop()];
}

function scheduleNext(minMs,maxMs){
phase="between";renderProgress();
$("composerLbl").textContent="城市日常中……";
$("watchText").textContent="下一個事件隨時會隨機發生，先觀察城市與手機動態。";
$("draftBox").classList.remove("clickable");
$("draft").innerHTML=heroText("（小宇在滑手機，城市裡的人也在滑。事件隨機啟動中……）");
$("pressureBar").style.width="0%";
$("pubBtn").className="pubbtn";$("pubBtn").textContent="發布";
$("lineToast").classList.remove("on");
renderSpread();
later(function(){if(started&&phase==="between")startEvent();},rnd(minMs,maxMs));
}

function startEvent(){
cur=queuedFollowup||nextFromBag();queuedFollowup=null;lastEventId=cur.id;eventCount++;
curScene=pick(SCENES);
phase="typing";amplified=false;toldFromCard=false;blocked=false;
usedChoices={};
sway=ri(46,55);tired=Math.max(15,Math.min(92,curScene.tired+ri(-8,8)));
likes=0;comments=0;reposts=0;shots=0;greenSpread=0;typedLen=0;demonInCity=false;
clearUneBurst();
lineCount=0;uneUnread=0;viralShares=0;speedMult=1;
curEngines={U:cur.engines.U,X:cur.engines.X,Y:cur.engines.Y,A:cur.engines.A,DI:cur.engines.DI,pf:cur.engines.pf};

curRec={
index:eventCount,
id:cur.id,
title:cur.title,
riskKeys:riskKeys(cur).slice(),
isFollowup:!!cur.isFollowup,chainRoot:cur.chainRoot||cur.id,
scene:curScene.cap,
danger:cur.danger,
lesson:cur.lesson,
startedAt:Date.now(),
firstActionSec:null,
saved:false,
goodChoices:0,
badChoices:0,
timeouts:0,
checkedAccount:false,
flagsFound:0,
toldFromCard:false,
blocked:false,
amplified:false,
photoZooms:0,
lineMsgs:0,
uneUnread:0,
viralShares:0,
peakSpeed:1,
finalSway:sway,
finalShots:0,
finalReposts:0,
actions:[]
};
logAction("system","事件啟動："+cur.title+"（"+curScene.cap+"）");

$("whereText").textContent=heroName()+"的社群世界";
$("stage").className="panel stage "+curScene.time;
$("city").className="panel city "+curScene.time;cityMode=curScene.time;
var baseParts=curScene.clock.split(":");
var mins=parseInt(baseParts[0],10)*60+parseInt(baseParts[1],10)+ri(-14,14);
if(mins<0)mins+=1440;mins=mins%1440;
var randClock=String(Math.floor(mins/60)).padStart(2,"0")+":"+String(mins%60).padStart(2,"0");
$("stageCap").textContent=curScene.cap;$("citySub").textContent=curScene.citySub;$("clock").textContent=randClock;
$("propsBed").classList.toggle("on",curScene.scene==="bed");
$("propsSchool").classList.toggle("on",curScene.scene==="school");
$("propsStore").classList.toggle("on",curScene.scene==="store");
setWindows(curScene.time);
people.forEach(function(p){p.stopped=false;p.el.classList.remove("stopped");});
$("hero").className="hero "+cur.face;
setBubble(cur.thought,cur.photo,cur.photoLabel);
showAnimal(cur.animal||null);
$("hud").classList.remove("on");
$("lineToast").classList.remove("on");
$("feed").innerHTML="";
addSys(cur.isFollowup?"上一則事件還有後續。現在仍可以求助，阻止事情變得更糟。":"新動態出現（"+curScene.cap+"），先仔細看內容。");
cur.feed.forEach(function(p){addPost(p,p.demon?"demonpost":"");});
var adv=addPost(cur.advisor,"advisorpost");adv.id="advisorPost";
var amp=document.createElement("button");amp.className="ampbtn";amp.id="ampBtn";
amp.textContent="覺得有幫助，置頂這則留言";amp.onclick=amplifyAdvisor;
adv.querySelector(".txt").appendChild(amp);
$("advisorBub").innerHTML='<span class="mb-who"><span>'+esc(cur.advisor.name)+'</span><i>點我放大</i></span>'+esc(cur.advisor.text);
$("cityAdvisor").classList.remove("on","amplified");
later(function(){$("cityAdvisor").classList.add("on");},1500);
var dh=$("demonHead");dh.className="demonhead";
$("cityDemon").classList.remove("on");$("walker").className="walker";
later(function(){
dh.classList.add("up");lowBoom();
var looks=["lookL","lookR","lookL",""],li=0;
var lt=setInterval(function(){
dh.classList.remove("lookL","lookR");
if(looks[li])dh.classList.add(looks[li]);
li++;
if(li>=looks.length)clearInterval(lt);
},620);
},850);
$("composerLbl").textContent=heroName()+"正在打字……";
$("watchText").textContent="點擊草稿可「時空暫停 15 秒」。送出也要留意後續，還有機會求助。";
$("tapHint").textContent="點這篇發文，暫停時空 15 秒阻止"+heroName();
$("draftBox").classList.add("clickable");
$("pubBtn").className="pubbtn hot";$("pubBtn").textContent="發布";
renderDraft();renderHUD();renderProgress();
recalcTypeSpeed();
}

function renderDraft(){
var typed=cur.draft.slice(0,typedLen),html=esc(typed);
cur.dangerWords.forEach(function(w){
var part=esc(w);
if(html.indexOf(part)>=0)html=html.replace(part,'<span class="dangerword">'+part+"</span>");
});
$("draft").innerHTML=html+'<span class="cursor"></span>';
$("pressureBar").style.width=(typedLen/cur.draft.length*100)+"%";
}

function typeStep(){
if(isPaused()||phase!=="typing")return;
if(typedLen<cur.draft.length){typedLen++;tick();renderDraft();}
else{clearInterval(typeTimer);typingDone();}
}

function typingDone(){
if(phase!=="typing")return;
if(sway<=46){
feedback("小宇打完了，卻停在發布鍵前：「……我再想一下。」你的勸告成功煞車！","good");
successEvent();
}else{
failEvent();
}
}

/* ===== 15 秒時空暫停與選項決策 ===== */
function startTimeFreeze(sec){
clearUneBurst();
stopTimeFreeze();
freezeLeft=sec;
$("stageFreeze").classList.add("on");
$("cityFreeze").classList.add("on");
updateFreezeUI();
freezeChime();
if(typeof setBgmDucked==="function")setBgmDucked(true);
freezeTimer=setInterval(function(){
if(userPaused||advisorReading||$("evidenceShelf")?.firstElementChild?.open)return;
freezeLeft=Math.max(0,freezeLeft-0.1);
updateFreezeUI();
if(freezeLeft<=0){
stopTimeFreeze();
if(suggestOpen){
closeSuggest();
if(curRec)curRec.timeouts++;
logAction("timeout","時空暫停 15 秒結束仍未決策，時間恢復流動！");
feedback("⏸ 15 秒時空暫停結束！小宇繼續打字了，快做出決定！","mid");
}
}
},100);
}

function updateFreezeUI(){
var secEl=$("freezeSec"),fillEl=$("freezeFill"),wrapEl=$("freezeBarWrap");
if(secEl)secEl.textContent=freezeLeft.toFixed(1)+" 秒";
if(fillEl)fillEl.style.width=(freezeLeft/15*100)+"%";
if(wrapEl)wrapEl.classList.toggle("urgent",freezeLeft<=4);
}

function stopTimeFreeze(){
clearInterval(freezeTimer);
freezeTimer=null;
$("stageFreeze").classList.remove("on");
$("cityFreeze").classList.remove("on");
if(typeof setBgmDucked==="function")setBgmDucked(false);
}

function openSuggest(){
if(phase!=="typing")return;
suggestOpen=true;tick(1200,.06,.05);
$("suggestTitle").textContent="你點住了這篇發文！"+heroName()+"停下來聽你說";
$("suggestSub").textContent="時空暫停 15 秒，選一句話拆掉惡魔連結——你的決策將直接改變事件因果。";
$("letGoBtn").textContent="先放開（恢復時空，他會繼續打字）";
var box=$("choiceList");box.innerHTML="";
PublicFeedCases.render(cur,$("evidenceShelf"));
if(cur.publicFeed)$("suggestSub").textContent="先想想哪些是畫面、哪些只是推測。可展開線索，不必急著選邊。";
var order=cur.choices.map(function(c,i){return {c:c,i:i};});
shuffle(order);
order.forEach(function(item){
var c=item.c,i=item.i;
var b=document.createElement("button");b.className="choice";
var used=usedChoices[i];
b.innerHTML=esc(c.text)+(c.sub?"<small>"+esc(c.sub)+"</small>":"");
if(used){b.disabled=true;b.classList.add(c.kind==="bad"?"bad":"good");}
b.onclick=function(){chooseIntervention(c,i);};
box.appendChild(b);
});
var riskChoice=document.createElement("button");riskChoice.type="button";riskChoice.className="choice red-line";
riskChoice.textContent=cur.commitLabel||("照做："+RISK_LESSONS[riskKeys(cur)[0]].name);
var safeNote=document.createElement("small");safeNote.textContent="模擬選擇，不會真的送出任何照片或資料";riskChoice.appendChild(safeNote);
riskChoice.onclick=function(){chooseIntervention({text:riskChoice.firstChild.textContent,kind:"bad",commit:true},cur.choices.length);};
box.insertBefore(riskChoice,box.children[ri(0,box.children.length)]||null);
$("suggest").classList.add("on");
startTimeFreeze(15);
}

function closeSuggest(){
suggestOpen=false;
$("evidenceShelf")?.replaceChildren();
stopTimeFreeze();
$("suggest").classList.remove("on");
}

function chooseIntervention(c,i){
if(phase!=="typing"||usedChoices[i])return;
usedChoices[i]=true;
if(c.commit || (c.kind==="bad" && isRedLine(cur) && /未查證先擴散|恐慌助推|共同好友陷阱|輕忽假消息擴散|放任連鎖信洗版|以訛傳訛|恐慌取代查證|貪小便宜踩坑|低估資料留存風險|落入假星探漏斗|免費贈品催促|輕忽群組排擠傷害/.test(c.sub||""))){
 if(curRec)curRec.badChoices++;
 logAction("bad","選擇照做："+c.text);
 failEvent(true);
 return;
}
closeSuggest();
ensureAudio();tick(c.kind==="bad"?500:980,.1,.06);
sway=Math.max(0,Math.min(97,sway+c.effect));
if(curRec){
if(c.kind==="good")curRec.goodChoices++;
else curRec.badChoices++;
}
logAction(c.kind==="bad"?"bad":"good","時空暫停決策：「"+c.text+"」（"+(c.sub||"")+"）");
feedback(c.fb,c.kind==="bad"?"bad":"good");
var hero=$("hero");hero.classList.add("talking");
setTimeout(function(){hero.classList.remove("talking");},1600);
if(c.kind==="good"){
hero.className="hero worried talking";
cityBubbles("green",2);
/* 有效勸告稍微降溫發送加速 */
speedMult=Math.max(1,speedMult-0.25);
recalcTypeSpeed();
}else{
hero.className="hero scared talking";
cityBubbles("red",3);
speedMult=Math.min(3.4,speedMult+0.35);
recalcTypeSpeed();
}
renderHUD();checkResolve();
}

function amplifyAdvisor(){
if(amplified||phase!=="typing")return;
amplified=true;ensureAudio();tick(880,.12,.07);
var b=$("ampBtn");if(b){b.disabled=true;b.textContent="這則留言已置頂";}
var ap=$("advisorPost");if(ap)ap.classList.add("amplified");
$("cityAdvisor").classList.add("amplified");
sway=Math.max(0,sway-16);badges["放大正確聲音"]=1;
if(curRec)curRec.amplified=true;
logAction("good","放大勸告者的查證聲音，帶動城市跟風者轉向查證");
feedback("勸告者的聲音變大了！城市裡幾個無知跟風者開始轉發查證文。","good");
cityBubbles("green",5);renderHUD();checkResolve();
}

function checkResolve(){
if(phase!=="typing")return;
if(sway<=30)successEvent();else if(sway>=95)failEvent();
}

function successEvent(){
if(phase!=="typing")return;
phase="resolved";clearInterval(typeTimer);clearUneBurst();savedCount++;
closeSuggest();
$("lineToast").classList.remove("on");
$("pubBtn").className="pubbtn";$("pubBtn").textContent="已阻止";
$("composerLbl").textContent=heroName()+"正在刪掉草稿……";
$("draftBox").classList.remove("clickable");
var delToken=token;
var del=setInterval(function(){
if(delToken!==token||phase!=="resolved"){clearInterval(del);return;}
if(userPaused)return;
if(typedLen>0){typedLen--;tick(900,.04,.03);renderDraft();}
else{clearInterval(del);$("draft").innerHTML="（草稿已刪除）";}
},65);
$("hero").className="hero happy";
setBubble("好險，謝謝你告訴我。差一點就傳出去了……","verify","查證");
var dh=$("demonHead");dh.classList.add("sheepish");
later(function(){dh.className="demonhead sunk";},700);
$("cityDemon").classList.remove("on");demonInCity=false;
cityBubbles("green",8);
logAction("result","成功阻止發文！草稿刪除（累計截圖 "+shots+"、Une 催促 "+lineCount+" 次）");
addSys("守護成功：惡魔縮回消失，草稿已刪除。"+(shots>0?"但已有 "+shots+" 張截圖在流傳。":""));
finishEvent(true);
}

/* 先保留本次結果，再接上可挽回或惡化的後續。 */
function failEvent(explicit){
if(phase!=="typing")return;
var outcome=SocialChains.resolve(cur,blackStars);
blackStars=outcome.stars;queuedFollowup=outcome.next;if(outcome.critical)criticalEnding=outcome.critical;
if(curRec){curRec.blackStars=blackStars;curRec.explicit=!!explicit;curRec.critical=outcome.critical?.kind||null;curRec.nextTitle=outcome.next?.title||"";}
phase="resolved";clearInterval(typeTimer);clearUneBurst();devilCount++;
closeSuggest();
$("lineToast").classList.remove("on");
$("pubBtn").className="pubbtn";$("pubBtn").textContent="已發送！";
$("composerLbl").textContent="⚠️ 貼文已發送——覆水難收！";
$("watchText").textContent="訊息已送出，請留意接下來發生的事。";
$("draftBox").classList.remove("clickable");
addPost({name:heroName(),handle:heroHandle(),color:heroGender==="girl"?"#ffe2be":"#ffd9a8",text:cur.draft,likes:likes+120,photo:cur.photo,photoLabel:cur.photoLabel,photoFlaw:cur.photoFlaw},"");
addSys(cur.failText);
feedback(cur.failText,"bad");
logAction("fail",(explicit?"你選擇照做，":"未能及時攔下，")+"模擬訊息已送出：黑星 "+blackStars+"／5。");
if(blackStars>=5){
 $("hero").className="hero devil scared";
 finishEvent(false);return;
}
demonInCity=true;$("cityDemon").classList.add("on");
cityBubbles("red",9);
if(cityMode==="night")document.querySelectorAll(".win.lit").forEach(function(w,i){if(i%3===0)w.classList.add("redlit");});
later(function(){
var wk=$("walker");wk.className="walker on";
requestAnimationFrame(function(){requestAnimationFrame(function(){wk.classList.add("go");});});
lowBoom();
},900);
later(function(){
$("hero").className="hero worried";
setBubble("我……我怎麼按下發送了？現在刪不掉了……",cur.photo,cur.photoLabel);
$("walker").className="walker";$("demonHead").className="demonhead sunk";
renderHUD();
},3200);
finishEvent(false);
}

function finishEvent(saved){
if(curRec){
curRec.saved=saved;
curRec.finalSway=Math.round(sway);
curRec.finalShots=shots;
curRec.finalReposts=reposts;
record.push(curRec);
curRec=null;
}
renderProgress();
renderHUD();
if(criticalEnding){phase="consequence";showConsequence(criticalEnding);return;}
if(blackStars>=5){showEnd(false);return;}
$("watchText").textContent=queuedFollowup?"先看剛才發生什麼。下一則是這起事件的後續。":"看一看這次的結果：想想哪一句話，能讓同學先把手指停下來。";
var followNow=!!queuedFollowup;
later(function(){
if(phase!=="resolved")return;
showAnimal(null);
document.querySelectorAll(".win.redlit").forEach(function(w){w.classList.remove("redlit");});
$("cityDemon").classList.remove("on");demonInCity=false;
if(followNow)startEvent();
else if(mainEventCount()>=TOTAL)showEnd();
else scheduleNext(420,1320);
},followNow?rnd(2100,4100):saved?rnd(1200,2550):rnd(2100,3600));
}

function showEnd(manual){
if(phase==="ended"||phase==="cinematic")return;
endingMode=blackStars>=5?"demon":mainEventCount()>=TOTAL?"guardian":"preview";
phase="cinematic";token++;clearInterval(typeTimer);clearUneBurst();clearTimeout(lineHideTimer);
userPaused=false;closeSuggest();closeAccount();closeAdvisorReader(false);
$("photoView").classList.remove("on");photoOpen=false;
$("lineToast").classList.remove("on");
if(endingMode==="guardian"&&devilCount===0)badges["全程零失誤守護"]=1;
if(endingMode==="guardian"&&devilCount===0&&record.length>=4)badges["抗壓煞車王"]=1;
renderProgress();renderBlackStars();
beginDance();
}

function resetGame(){
cancelDance();closeConsequence();queuedFollowup=null;criticalEnding=null;blackStars=0;endingMode="";
token++;clearInterval(typeTimer);
clearUneBurst();
stopTimeFreeze();
badges={};foundFlags={};savedCount=0;devilCount=0;eventCount=0;record=[];bag=[];lastEventId=null;
actionLog=[];curRec=null;lineCount=0;uneUnread=0;viralShares=0;speedMult=1;
userPaused=false;$("pauseBtn").textContent="暫停";$("pauseBtn").setAttribute("aria-pressed","false");
closeSuggest();closeAccount();closeAdvisorReader(false);
$("lineToast").classList.remove("on");
$("phoneToast").classList.remove("on");
$("endOverlay").classList.add("off");
$("hero").className="hero tired";showAnimal(null);
$("demonHead").className="demonhead";$("cityDemon").classList.remove("on");
$("cityAdvisor").classList.remove("on","amplified");$("walker").className="walker";
demonInCity=false;
$("feed").innerHTML="";
addSys("小宇的社群世界日常中：滑動節奏已調慢，請仔細閱讀。當大量分享與同學 Une 催促湧入時，發送速度會變快。送錯了，也還能停下、求助。");
setBubble("今天會發生什麼事呢……大家都在滑手機。",null);
renderProgress();renderHUD();
if(typeof playBgm==="function")playBgm("main");
scheduleNext(900,1900);
}
