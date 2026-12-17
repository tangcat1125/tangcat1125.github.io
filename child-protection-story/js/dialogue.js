"use strict";

/* ---------- 對話流程、事件選擇與信任大人練習 ---------- */
function addMsg(cls,html,from){
  const d=document.createElement("div"); d.className="msg "+cls;
  if(from){const f=document.createElement("span");f.className="from";f.textContent=from;d.appendChild(f);}
  const body=document.createElement("span"); body.innerHTML=html; d.appendChild(body);
  $("chat").appendChild(d); $("chat").scrollTop=$("chat").scrollHeight;
  return body;
}

function typeMsg(text,from,done){
  const body=addMsg("them","",from);
  body.classList.add("typingCaret");
  let i=0; const speed=34;
  const step=()=>{
    if(paused){typingTimer=setTimeout(step,200);return;}
    i++; body.textContent=text.slice(0,i);
    $("chat").scrollTop=$("chat").scrollHeight;
    if(i<text.length)typingTimer=setTimeout(step,speed);
    else{body.classList.remove("typingCaret");typingDone=null;done&&done();}
  };
  typingDone=()=>{clearTimeout(typingTimer);body.textContent=text;body.classList.remove("typingCaret");typingDone=null;done&&done();};
  step();
}
$("chat").addEventListener("click",()=>{if(typingDone)typingDone();});

function clearChoices(){stopCardTimer();$("choices").innerHTML="";}
function scrollChat(){requestAnimationFrame(()=>{$("chat").scrollTop=$("chat").scrollHeight;});}
function nextButton(label,fn){
  clearChoices();
  const b=document.createElement("button"); b.type="button"; b.className="choiceBtn"; b.id="nextBtn";
  b.textContent=label; b.addEventListener("click",fn); $("choices").appendChild(b); scrollChat();
}

function setTug(devil,advisor,showAdvisor){
  $("devilText").textContent=fill(devil);
  $("advisorText").textContent=fill(advisor||"");
  $("advisorRow").hidden=!showAdvisor;
}

function unlockHelp(reason,silent){
  if(!S||S.helpUnlocked)return false;
  S.helpUnlocked=true;
  const run=currentRunNodes();
  if(S.log){S.log.helpUnlockDay=S.idx<run.length?run[S.idx].day:7;
    S.log.helpUnlockReason=reason||"ending";}
  const btn=$("helpBtn");
  btn.hidden=false;
  btn.classList.remove("justUnlocked"); void btn.offsetWidth; btn.classList.add("justUnlocked");
  if(silent)return true;
  const text=reason==="danger"
    ?"危險變高了，不要一個人扛。\n上面的「找人幫忙」出現了。點開看看，可以找誰幫你。"
    :reason==="trust"
    ?"你學會找信任的大人了。\n上面的「找人幫忙」出現了。需要時，隨時可以點開。"
    :"聽完同學的事，你知道了：這種事不能一個人扛。\n上面的「找人幫忙」出現了。點開看看，可以找誰幫忙。";
  $("advisorText").textContent=text.replaceAll("\n"," ");
  $("advisorRow").hidden=false;
  addMsg("narr",text,"學會了・找人幫忙");
  scrollChat();
  return true;
}

function startGame(hero){
  visited={};
  const runNodes=buildRandomRun();
  S={hero,idx:0,runNodes,causal:{redShortHooked:false,yellowInstalled:false},
     events:[],B:18,shields:new Set(),learnedAdult:false,secrecy:false,helpUnlocked:false,
     evidence:false,friendSupport:false,gate:0,maxN:-99,curN:0,last:null,trustDone:false,lastKind:null,threadsDay:0,
     score:0,privacyExp:0,layerScore:{self:[0,0],mate:[0,0],family:[0,0]},guardedByLayer:{self:[],mate:[],family:[]},donkeyPts:0,goodCount:0,fastGood:0,guarded:[],segmentDay:1,segmentStart:performance.now(),segmentTimes:[],segmentDone:false,
     log:newBehaviorLog(),ctx:null,ended:false,earnedShields:null,reportAwarded:false};
  resetNodeCtx(null);
  platformEnterAt=null; platformEnterName=null;
  $("helpBtn").hidden=true; $("helpBtn").classList.remove("justUnlocked");
  $("introOverlay").hidden=true;
  heroX=180; facing=1; dialogueOpponent=null; upcomingOpponent=null; currentLevel=-1; hideOther();
  Object.keys(npcFacing).forEach(k=>delete npcFacing[k]);
  resetUnread(); seenPlatforms=new Set(); resetProfiles(); S.profileCardNode=null;
  setCast("neutral"); updateHUD(1);
  $("chat").innerHTML="";
  setTug("嘿嘿，手機響了。","");
  if(typeof playBgm==="function")playBgm("main");
  goToNode(0);
}

function showNode(idx){
  S.idx=idx;
  const node=currentRunNodes()[idx];
  resetNodeCtx(node);
  S.threadsDay=node.day; phoneDay=node.day; eventPlatform=NODE_PLATFORM[node.id];
  if(node.day!==S.segmentDay){finishSegment();S.segmentDay=node.day;S.segmentStart=performance.now();lastSegSec=-1;}
  addUnread(NODE_PLATFORM[node.id],UNREAD_ADD[node.id]||3);
  updateHUD(node.day);
  openDialogue();
  $("phoneApp").textContent=fill(node.app);
  $("phoneTitle").textContent=node.title;
  setTug(node.devil,"");
  dialogueOpponent=opponentForNode(node); upcomingOpponent=null;
  if(currentScene==="classroom")placeOtherAt(OTHER_CLASSROOM_X);
  else hideOther();
  setCast(node.line==="mate"?"worry":"neutral");
  applyNodeCast(node);
  $("cityCaption").textContent=LEVELS[currentLevel].title+"。";
  clearChoices();
  const isHooked=(node.id==="red_short_upload"&&S.causal&&S.causal.redShortHooked)
    ||(node.id==="yellow_pay_steal"&&S.causal&&S.causal.yellowInstalled);
  addMsg("narr",fill(isHooked&&node.narrHooked?node.narrHooked:node.narr));
  const msg=node.msg||(S.hero==="yu"?node.msgYu:node.msgQing);
  const from=node.line==="mate"?HEROES[S.hero].mate
    :node.line==="bully"||node.id==="d6daily"?"班級群組"
    :node.line==="yellow_chain"?"黃菓系統通知"
    :node.line==="red_chain"?"紅菓推播"
    :node.line==="peer_obs"?"手機畫面"
    :node.line==="school"||node.id==="d3daily"?"同學":"陌生帳號";
  const trig=PHOTO_TRIGGER[node.id];
  const openPhoto=next=>{
    trig.lines.forEach(line=>addMsg("narr",fill(line)));
    if(trig.city)$("cityCaption").textContent=fill(trig.city);
    react("mid");
    showPhoto(PHOTO_SCENE[node.id],next,node.id,trig);
  };
  if(trig&&trig.afterMsg)
    typeMsg(fill(msg),from,()=>openPhoto(()=>showChoices(node)));
  else if(trig)
    openPhoto(()=>typeMsg(fill(msg),from,()=>showChoices(node)));
  else
    typeMsg(fill(msg),from,()=>showChoices(node));
}

function showChoices(node){
  clearChoices();
  addProfileCard(node);
  const rot=S.idx%3, ordered=node.choices.slice(rot).concat(node.choices.slice(0,rot));
  ordered.forEach(ch=>{
    const b=document.createElement("button"); b.type="button";
    b.className="choiceBtn";
    b.textContent=fill(ch.label);
    b.addEventListener("click",()=>choose(node,ch,cardElapsed(),false));
    $("choices").appendChild(b);
  });
  scrollChat();
  startCardTimer(()=>{
    const mid=node.choices.find(c=>c.kind==="mid")||node.choices[0];
    choose(node,mid,30,true);
  });
}

function choose(node,ch,elapsed,timeout){
  stopCardTimer();
  elapsed=(elapsed==null?cardElapsed():elapsed);
  S.lastKind=ch.kind;
  if(ch.kind==="bad")addUnread(NODE_PLATFORM[node.id],21);
  else if(ch.kind==="mid")addUnread(NODE_PLATFORM[node.id],9);
  S.privacyExp+=ch.exp;
  const layerOf=node.layer||NODE_LAYER[node.id];
  if(layerOf){S.layerScore[layerOf][1]++;if(ch.kind==="good")S.layerScore[layerOf][0]++;}
  const beforeN=S.curN;
  const r=applyChoice(node,ch);
  let delta, why;
  if(ch.kind==="good"){
    const speed=Math.round((30-elapsed)/30*50);
    const riskBonus=Math.min(30,Math.max(0,Math.round(beforeN-r.N)));
    delta=100+speed+riskBonus;
    why="答對 +100、選得快 +"+speed+"、危險下降 +"+riskBonus+"。";
  }else if(ch.kind==="mid"){
    const slow=Math.round(elapsed/30*20);
    const riskPen=Math.min(20,Math.max(0,Math.round(r.N-beforeN)));
    delta=-(30+slow+riskPen+(timeout?20:0));
    why="拖著沒處理 -30、反應慢 -"+slow+"、危險上升 -"+riskPen+(timeout?"、逾時 -20":"")+"。";
  }else{
    const slow=Math.round(elapsed/30*40);
    const riskPen=Math.min(50,Math.max(0,Math.round(r.N-beforeN)));
    delta=-(80+slow+riskPen+(ch.gate?30:0));
    why="選錯 -80、反應慢 -"+slow+"、危險上升 -"+riskPen+(ch.gate?"、踩到紅線 -30":"")+"。";
  }
  S.score+=delta;
  if(S.log){
    const ctx=S.ctx||{};
    S.log.choices.push({nodeId:node.id,day:node.day,title:node.title,platform:NODE_PLATFORM[node.id],
      layer:layerOf||null,label:fill(ch.label),kind:ch.kind,elapsed:Math.round(elapsed*10)/10,
      timeout:!!timeout,exp:ch.exp,delta:delta,shieldTopic:NODE_SHIELD_TOPIC[node.id]||null,
      profileChecked:!!ctx.profileChecked,profileFields:ctx.profileFields||0,
      photoShown:!!ctx.photoShown,photoChecked:!!ctx.photoChecked,
      phoneOpened:!!ctx.phoneOpened,platforms:(ctx.platforms||[]).slice(),
      secrecy:!!ch.secrecy,gate:!!ch.gate,conseq:fill(ch.conseq)});
  }
  if(ch.kind==="good"){
    S.goodCount++; if(elapsed<=15)S.fastGood++;
    const GUARD={d1:"查帳號，拒絕陌生人",d1daily:"舞蹈影片不洩漏定位和同學的臉",d2:"守住帳號、密碼和住址",
      d2dance:"不跟風危險挑戰，拒絕陌生人約拍",
      d2daily:"全家福不洩漏住址和行程",d3info:"個資不外洩：學校和定位",d3daily:"不幫同學填個資",
      d3mate:"聽見同學的警訊",d4daily:"辨認冒充家人的詐騙",d4photo:"守住照片界線",
      d4mate:"陪同學找信任的大人",d5threat:"拒絕見面，保存威脅證據",d5daily:"保護弟妹的學校和接送時間",
      d5mate:"陪同學求助，知道 113",d6daily:"不轉傳同學照片",
      d6swim:"守住身體界線，制止偷拍疑慮",d6bully:"站出來制止霸凌",
      obs_peer_photo:"不偷拍同學出糗上傳，尊重肖像權",
      obs_peer_douyin:"不把同學慌張錄成抖影，改去幫忙",
      red_short_watch:"不被紅菓破萬讚短影片帶風向跟拍",
      red_short_upload:"刪除含門牌與校名的短影片，守住個資",
      yellow_app_install:"拒絕安裝可疑的黃菓並保護手機權限",
      yellow_pay_steal:"斷網移除黃菓並立刻告訴大人止付"};
    if(GUARD[node.id]&&!S.guarded.includes(GUARD[node.id]))S.guarded.push(GUARD[node.id]);
    const layer=node.layer||NODE_LAYER[node.id];
    if(layer&&GUARD[node.id]&&!S.guardedByLayer[layer].includes(GUARD[node.id]))
      S.guardedByLayer[layer].push(GUARD[node.id]);
  }
  updateHUD(node.day);
  if(timeout)addMsg("narr","時間到了。你還沒選，事情就先拖著。");
  addMsg("me",fill(ch.label),"你（"+HEROES[S.hero].name+"）");
  if(PHOTO_SCENE[node.id]&&ch.kind!=="good")showUploadCard();
  addMsg("me heroSay",fill(ch.conseq),HEROES[S.hero].name+"說");
  const dk=changeDonkey(ch.kind==="bad"?(ch.gate?2:1):ch.kind==="mid"?.5:-1);
  setCast(ch.expr||"neutral");
  if(typeof showHeroBubble==="function")showHeroBubble(fill(ch.conseq));
  if(ch.kind==="good")document.querySelector("#heroWrap .char")?.classList.add("celebrate");
  react(ch.kind);
  $("cityCaption").textContent=fill(ch.city)+(dk.after>dk.before
    ?" 咿——啊——你的耳朵變長了（"+DONKEY_NAMES[dk.after]+"）。這是警示，不是羞辱。"
    :dk.after<dk.before?" 耳朵縮回一點了。找大人幫忙，正在恢復人形。":"");
  setTug(ch.kind==="good"?"嘖，怎麼這麼快就找大人……":ch.kind==="bad"?"對嘛，就是這樣，繼續。":"對，拖著就好，什麼都不用做。",
         ch.kind==="good"?"做得好。找大人幫忙，危險會變小。":ch.kind==="bad"?"還來得及。現在告訴大人，不晚。":"拖著，壓力也會變大。想想誰可以幫你？",true);
  if(node.id==="d4mate")unlockHelp("mate");
  else if(node.day>=3&&(ch.gate||r.N>=75||S.B>=72))unlockHelp("danger");
  const advance=()=>{
    if(ch.rescue)return showRescue(node);
    if(ch.trust&&!S.trustDone){
      setWalkTarget(760,fill("陪{mate}去找校門口的老師"),
        ()=>showTrust(0,()=>afterNode(node)),false);
      upcomingOpponent="teacherWrap"; refreshCrowdCast();
      return;
    }
    afterNode(node);
  };
  nextButton(ch.rescue?"繼續 →":"收起手機，繼續走 →",advance);
}

function afterNode(node){
  const next=S.idx+1;
  if(next<currentRunNodes().length)return goToNode(next);
  const toEnding=()=>showSleepStarburst(node.day||6,7,()=>{
    switchSceneNow("gateMorning");
    setWalkTarget(1080,"走到校門口，看這七天的結果",showEnding,false,OTHER_GATE_X);
    upcomingOpponent="otherWrap"; refreshCrowdCast();
  });
  if(!S.trustDone){
    switchSceneNow("classroom");
    placeOtherAt(OTHER_CLASSROOM_X);
    setWalkTarget(940,"去教室找老師",()=>showTrust(0,toEnding),false);
    upcomingOpponent="teacherWrap"; refreshCrowdCast();
    return;
  }
  toEnding();
}

function showRescue(node){
  dialogueOpponent="teacherWrap"; applyDialogueFacing();
  unlockHelp("danger",true);
  updateHUD(node.day);
  openDialogue();
  $("phoneApp").textContent="先找大人";
  $("phoneTitle").textContent="老師及時攔住你";
  setTug("可惡，就差一點……","不能去見面。現在就告訴老師，或打 110。",true);
  addMsg("narr","老師和家人及時攔住了你。\n見面沒有發生。\n你把威脅訊息截圖，交給大人。\n記住：找大人幫忙，永遠來得及。");
  S.shields.add("threat");
  S.gate=Math.round(S.gate*0.6); S.B=clamp(S.B*0.7,0,100); changeDonkey(-1);
  const r=computeRisk(node.day); S.curN=r.N; updateHUD(node.day);
  react("good");
  nextButton("收起手機，繼續走 →",()=>afterNode(node));
}

function showTrust(step,done,keepOpen){
  const st=TRUST_STEPS[step];
  if(currentScene==="classroom")placeOtherAt(OTHER_CLASSROOM_X);
  dialogueOpponent="teacherWrap"; applyDialogueFacing();
  openDialogue();
  $("phoneApp").textContent=st.app;
  $("phoneTitle").textContent=st.title;
  setTug("找大人是告狀啦，會被笑的。","找信任的大人可以練習。我們一步一步來。",true);
  clearChoices();
  const dots=document.createElement("div"); dots.id="trustDots";
  TRUST_STEPS.forEach((_,i)=>{const d=document.createElement("i");if(i<=step)d.className="on";dots.appendChild(d);});
  $("choices").appendChild(dots);
  addMsg("narr",fill(st.narr));
  if(st.circles){
    const d=document.createElement("div"); d.className="trustCircles";
    d.innerHTML=`<div class="tc outer"><span>外圈：警察・113・社工</span>
      <div class="tc middle"><span>中圈：親戚・教練・朋友的爸媽</span>
      <div class="tc inner">內圈<br>爸媽・導師<br>輔導老師・護理師</div></div></div>`;
    $("chat").appendChild(d); $("chat").scrollTop=$("chat").scrollHeight;
  }
  const curDay=()=>{const r=currentRunNodes();return S.idx<r.length?r[S.idx].day:6;};
  const startTimer=()=>startCardTimer(()=>{
    S.score-=10; updateHUD(curDay());
    addMsg("narr","時間到了，慢慢想，再選一次。");
    startTimer();
  });
  st.options.forEach(op=>{
    const b=document.createElement("button"); b.type="button"; b.className="choiceBtn";
    b.textContent=fill(op.label);
    b.addEventListener("click",()=>{
      const elapsed=cardElapsed(); stopCardTimer();
      if(S.log)S.log.trustChoices.push({step:step+1,label:fill(op.label),ok:!!op.ok,
        elapsed:Math.round(elapsed*10)/10});
      const delta=op.ok?40+Math.round((30-elapsed)/30*20):-15;
      S.score+=delta; updateHUD(curDay());
      addMsg("me",fill(op.label),"你");
      addMsg("conseq "+(op.ok?"good":"mid"),fill(op.fb),"想一想");
      if(op.ok){
        if(step+1<TRUST_STEPS.length)nextButton("下一步 →",()=>showTrust(step+1,done,keepOpen));
        else nextButton("完成練習 →",()=>{
          S.trustDone=true; S.learnedAdult=true; S.friendSupport=true;
          unlockHelp("trust");
          S.B=clamp(S.B*0.55,0,100);
          S.shields.add("report");
          if(!S.guarded.includes("學會找信任的大人"))S.guarded.push("學會找信任的大人");
          if(!S.guardedByLayer.mate.includes("學會找信任的大人"))S.guardedByLayer.mate.push("學會找信任的大人");
          changeDonkey(-1.5);
          const day=curDay();
          const r=computeRisk(day); S.curN=r.N; updateHUD(day);
          addMsg("conseq good","你學會找信任的大人了。\n保護力量變強，心裡壓力變小。\n之後陌生人再威脅你，也比較不怕。","學會了");
          react("good"); setCast("happy");
          nextButton(keepOpen?"看結局 →":"收起手機，繼續走 →",()=>{
            if(!keepOpen)closeDialogue();
            done&&done();
          });
        });
      }else{
        b.disabled=true; b.style.opacity=.55;
        startTimer();
      }
    });
    $("choices").appendChild(b);
  });
  startTimer();
}
