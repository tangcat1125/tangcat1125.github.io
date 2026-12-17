"use strict";

/* ---------- 開場選角與遊戲啟動 ---------- */
function buildIntro(){
  const pick=$("heroPick"); pick.innerHTML="";
  Object.entries(HEROES).forEach(([key,h])=>{
    const b=document.createElement("button"); b.type="button";
    b.className="heroCard"+(key===pickedHero?" sel":"");
    b.appendChild(makeChar(key,"neutral",.82));
    const t=document.createElement("div");
    t.innerHTML=`<b>${h.name}</b><span>${h.desc}</span><span>同學：${h.mate}</span>`;
    b.appendChild(t);
    b.addEventListener("click",()=>{pickedHero=key;buildIntro();});
    pick.appendChild(b);
  });
  $("startBtn").textContent="選"+HEROES[pickedHero].name+"，開始走路";
}
$("startBtn").addEventListener("click",()=>startGame(pickedHero));

/* ---------- init ---------- */
$("devilAvatar").appendChild(makeChar("devil","scared",.3));
$("teacherAvatar").appendChild(makeChar("advisor","happy",.3));
buildScene("road"); buildIntro();
bindWalkButton("leftBtn","left"); bindWalkButton("rightBtn","right");
S={hero:"yu",idx:0,events:[],B:18,shields:new Set(),learnedAdult:false,secrecy:false,helpUnlocked:false,
   evidence:false,friendSupport:false,gate:0,maxN:-99,curN:0,last:null,trustDone:false,lastKind:null,threadsDay:0,
   score:0,privacyExp:0,layerScore:{self:[0,0],mate:[0,0],family:[0,0]},guardedByLayer:{self:[],mate:[],family:[]},donkeyPts:0,goodCount:0,fastGood:0,guarded:[],segmentDay:1,segmentStart:performance.now(),segmentTimes:[],segmentDone:false,
   log:newBehaviorLog(),ctx:null,ended:false,earnedShields:null,reportAwarded:false};
hideOther(); setCast("neutral"); updateHUD(0);
$("dayLabel").textContent="小鎮的一天"; $("whoLabel").textContent="選一位主角"; $("lampName").textContent="—";
$("objText").textContent="先選一位主角";
$("objDist").textContent="選好以後，就可以開始走路";
requestAnimationFrame(loop);
