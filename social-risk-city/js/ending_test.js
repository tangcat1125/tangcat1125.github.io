"use strict";
/* Local teacher-only entry point. No change to student play or permanent records. */
(function(){
 if(new URLSearchParams(location.search).get("endingTest")!=="1")return;
 const box=document.createElement("section");
 box.className="ending-test-controls";
 const title=document.createElement("h2"),label=document.createElement("p");
 title.textContent="教師實作測試";
 label.textContent="直接試善結局或惡結局。這裡只用模擬紀錄，不影響正常遊戲。";
 box.append(title,label);
 function button(text,fn){const b=document.createElement("button");b.type="button";b.textContent=text;b.onclick=fn;box.appendChild(b);}
 function run(ending){
   if(window.socialEndingTestRun||started)return;
   window.socialEndingTestRun=true;
   ensureAudio();
   started=true;phase="between";userPaused=false;$("startOverlay").classList.add("off");
   $("againBtn").textContent="回實作測試";$("againBtn").onclick=()=>location.reload();
   if(["mule","scare","singer","stars","principal_remix","oil_batch"].includes(ending)){
    bag=[EVENTS.findIndex(e=>e.id===ending)];startEvent();return;
   }
   if(ending==="bad"){
    // The real risky-choice handler, not a shortcut straight to the report.
    bag=[EVENTS.findIndex(e=>e.id==="mule")];startEvent();
    chooseIntervention({commit:true,text:"跟著答應陌生人的邀約",kind:"bad"},cur.choices.length);
    startEvent();
    chooseIntervention({commit:true,text:"繼續照對方的話做",kind:"bad"},cur.choices.length);
    return;
   }
   const games=EVENTS.filter(e=>["photo","link","code","flood","home_photo","class_email","une_password","une_rumor"].includes(e.id));
   const now=Date.now();
   record=games.map((e,i)=>({
     index:i+1,id:e.id,title:e.title,scene:"教師測試",danger:e.danger,lesson:e.lesson,riskKeys:riskKeys(e),
     startedAt:now,firstActionSec:3,saved:true,goodChoices:1,badChoices:0,timeouts:0,checkedAccount:true,
     flagsFound:1,toldFromCard:false,blocked:false,amplified:true,photoZooms:0,lineMsgs:1,uneUnread:3,
     viralShares:1,peakSpeed:1.25,finalSway:22,finalShots:0,finalReposts:0,actions:[]
   }));
   savedCount=record.length;eventCount=record.length;
   showEnd(false);
 }
 button("測善結局",()=>run("good"));button("測惡結局",()=>run("bad"));
 button("實玩：車手邀約",()=>run("mule"));button("實玩：網路恐嚇",()=>run("scare"));
 button("實玩：歌手邀約",()=>run("singer"));button("實玩：看星星",()=>run("stars"));
 button("實玩：萊爾校長",()=>run("principal_remix"));button("實玩：毒油消息",()=>run("oil_batch"));
 $("startBtn").insertAdjacentElement("beforebegin",box);
})();
