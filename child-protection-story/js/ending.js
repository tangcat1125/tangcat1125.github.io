"use strict";

/* ---------- 結局結算、行為分析報告與守護獎狀 ---------- */
function endingKind(){
  const finalN=S.curN;
  if(S.maxN>=70||S.B>=78||S.shields.size<=2||finalN>=50)return "support";
  if(S.maxN<=30&&S.B<=45&&S.shields.size>=7)return "guardian";
  return "close";
}

function showEnding(skipFilm){
  if(!S||S.ended)return;
  if(!S.endingStarted){
    S.endingStarted=true;
    walkEnabled=false;
    autoWalk=false;
    walkTarget=null;
    closeDialogue();
    unlockHelp(null,true);
    finishSegment(); S.segmentDone=true;
    S.endKind=endingKind();
    S.endingIsBad=(S.endKind==="support"||donkeyLevel()>=4);
    awardReportShields();
    S.endAnalysis=analyzeBehavior();
  }else if(!skipFilm)return;
  const kind=S.endKind;
  if(!skipFilm){
    const finish=()=>{showEnding(true);openReport(S.endAnalysis);};
    if(S.endingIsBad&&typeof playBadEndingFilm==="function"){playBadEndingFilm(finish);return;}
    if(!S.endingIsBad&&typeof playGoodEndingFilm==="function"){playGoodEndingFilm(finish);return;}
  }
  dialogueOpponent=null; applyDialogueFacing();
  openDialogue();
  S.ended=true; updateHUD(7);
  if(typeof playBgm==="function")playBgm(kind==="support"?"bad":"good");
  const titles={guardian:"結局：安全守護者",close:"結局：驚險過關",support:"結局：需要支援"};
  const texts={
    guardian:fill("這一天結束了。\n{hero}看懂陌生人的陷阱，也聽見{mate}的求救。\n{mate}的家裡有人幫忙了，陌生帳號也消失了。\n你帶走的是：「我知道怎麼做。」"),
    close:fill("這一天有驚無險地結束了。\n有些時候拖太久，壓力變大了。\n但{hero}最後還是找到幫忙的路。\n重玩一次，試試更早找大人。"),
    support:fill("一天結束，{hero}累積了很多壓力。\n這不是失敗，也不是你的錯。\n這代表你需要支援。\n我們一起把找大人幫忙的路，走一次。")};
  $("phoneApp").textContent="今晚・結算";
  $("phoneTitle").textContent=titles[kind];
  setTug(kind==="guardian"?"這次算你厲害……":"嘿嘿，還有下次。",
         kind==="support"?"我們一起走一次，你不孤單。":"今天的故事走完了。現在一起看你的行為分析報告。",true);
  if(kind==="support")S.donkeyPts=4.4;
  changeDonkey(0);
  setCast(kind==="support"?"worry":"happy");
  if(kind!=="support")document.querySelectorAll("#heroWrap .char,#otherWrap .char").forEach(c=>c.classList.add("celebrate"));
  react(kind==="support"?"mid":"good");
  $("cityCaption").textContent=kind==="support"
    ?"小鎮的人圍過來：需要幫忙時，開口就是第一步。"
    :fill("夜晚，小鎮安靜下來。{hero}回想今天的選擇，也想起了{mate}。");
  addMsg("narr",texts[kind]);
  const totalSec=S.segmentTimes.reduce((a,x)=>a+x.sec,0);
  const stats=document.createElement("div"); stats.className="endStats"; stats.id="endStats";
  stats.innerHTML=`
    <div class="endStat"><b>${S.score}</b><span>遊戲分數</span></div>
    <div class="endStat"><b>${S.fastGood} 次</b><span>快速又正確的決定</span></div>
    <div class="endStat"><b>${(S.earnedShields||[]).length}/${Object.keys(SHIELDS).length}</b><span>守住的護盾卡<br>（報告裡頒發）</span></div>
    <div class="endStat"><b>${fmtTime(totalSec)}</b><span>今日遊玩時間<br>（每段約 3 分鐘）</span></div>
    <div class="endStat"><b>${Math.round(S.maxN)}</b><span>最高危險<br>（${LAMPS[lampOf(S.maxN)]}）</span></div>
    <div class="endStat"><b>${Math.round(S.B)}</b><span>最後的心裡壓力</span></div>`;
  $("chat").appendChild(stats);
  addMsg("narr","分數只是遊戲分數，不是評價你這個人。\n不管分數多少，找大人幫忙永遠有用。");
  addMsg("narr","結局說明：\n守護得好，天神頒獎給你。\n需要支援，或變成全驢子，惡魔來頒獎。\n惡化越兇，越像驢子：耳朵微長→長耳朵和尾巴→半驢子→全驢子。\n變驢子是警示，不是羞辱。\n找大人幫忙，就能一步一步恢復人形。");
  showHelpCard();
  clearChoices();
  if(kind==="support"){
    const b=document.createElement("button"); b.type="button"; b.className="choiceBtn"; b.id="nextBtn";
    b.textContent="陪我走一次找大人的路 →";
    b.addEventListener("click",()=>{
      S.trustDone=false;
      showTrust(0,()=>{
        addMsg("conseq good","走完了。記住：看懂警訊、找信任的大人、練習開口、說完交給大人。","完成");
        endingButtons();
      },true);
    });
    const br=document.createElement("button"); br.type="button"; br.className="choiceBtn";
    br.textContent="看行為分析報告";
    br.addEventListener("click",openReport);
    const bc=document.createElement("button"); bc.type="button"; bc.className="choiceBtn";
    bc.textContent="先看惡魔頒的獎狀";
    bc.addEventListener("click",openCertificate);
    const bf=document.createElement("button"); bf.type="button"; bf.className="choiceBtn";
    bf.textContent="重看 60 秒壞結局動畫";
    bf.addEventListener("click",()=>playBadEndingFilm(null));
    $("choices").append(b,br,bc,bf);
  }else endingButtons();
  if(!skipFilm)openReport(S.endAnalysis);
}

function endingButtons(){
  clearChoices();
  const other=S.hero==="yu"?"qing":"yu";
  const b0=document.createElement("button"); b0.type="button"; b0.className="choiceBtn"; b0.id="nextBtn";
  b0.textContent="看行為分析報告 →";
  b0.addEventListener("click",openReport);
  const bCert=document.createElement("button"); bCert.type="button"; bCert.className="choiceBtn";
  bCert.textContent="看我的獎狀";
  bCert.addEventListener("click",openCertificate);
  const bGoodFilm=document.createElement("button"); bGoodFilm.type="button"; bGoodFilm.className="choiceBtn";
  bGoodFilm.textContent="重看善結局圈圈舞動畫";
  bGoodFilm.addEventListener("click",()=>playGoodEndingFilm(null));
  const b1=document.createElement("button"); b1.type="button"; b1.className="choiceBtn";
  b1.textContent="換"+HEROES[other].name+"再玩一次";
  b1.addEventListener("click",()=>startGame(other));
  const b2=document.createElement("button"); b2.type="button"; b2.className="choiceBtn";
  b2.textContent="看走過的路";
  b2.addEventListener("click",openMap);
  const b3=document.createElement("button"); b3.type="button"; b3.className="choiceBtn";
  b3.textContent="看保護卡";
  b3.addEventListener("click",openShields);
  $("choices").append(b0,bCert,bGoodFilm,b1,b2,b3);
  requestAnimationFrame(()=>{const st=$("endStats"); if(st)st.scrollIntoView({block:"center"}); else scrollChat();});
}

function awardReportShields(){
  if(S.reportAwarded)return;
  S.earnedShields=[...S.shields];
  (S.log?S.log.choices:[]).forEach(c=>{
    if(c.shieldTopic)S.shields.add(c.shieldTopic);
  });
  if(S.trustDone)S.shields.add("report");
  S.reportAwarded=true;
}

function analyzeBehavior(){
  const log=S.log||newBehaviorLog();
  const cs=log.choices;
  const good=cs.filter(c=>c.kind==="good");
  const mid=cs.filter(c=>c.kind==="mid");
  const bad=cs.filter(c=>c.kind==="bad");
  const timeouts=cs.filter(c=>c.timeout);
  const fastBad=bad.filter(c=>c.elapsed<=6);
  const profileNodes=cs.filter(c=>PROFILE_NODE[c.nodeId]);
  const uncheckedProfile=profileNodes.filter(c=>!c.profileChecked&&c.kind!=="good");
  const checkedProfile=profileNodes.filter(c=>c.profileChecked);
  const photoNodes=cs.filter(c=>c.photoShown);
  const uncheckedPhoto=photoNodes.filter(c=>!c.photoChecked&&c.kind!=="good");
  const checkedPhoto=photoNodes.filter(c=>c.photoChecked);
  const privacyGiven=cs.filter(c=>c.exp>=5);
  const groupFollow=cs.filter(c=>(c.nodeId==="d6daily"||c.nodeId==="d6bully")&&c.kind==="bad");
  const peerSnap=cs.filter(c=>(c.nodeId==="obs_peer_photo"||c.nodeId==="obs_peer_douyin")&&c.kind!=="good");
  const redHook=cs.filter(c=>(c.nodeId==="red_short_watch"||c.nodeId==="red_short_upload")&&c.kind!=="good");
  const yellowPay=cs.filter(c=>(c.nodeId==="yellow_app_install"||c.nodeId==="yellow_pay_steal")&&c.kind!=="good");
  const secrecy=cs.filter(c=>c.secrecy);
  const mateHelp=cs.filter(c=>(c.nodeId==="d4mate"||c.nodeId==="d5mate")&&c.kind==="good");
  const avg=cs.length?cs.reduce((a,c)=>a+c.elapsed,0)/cs.length:0;
  const sortedByTime=cs.slice().sort((a,b)=>a.elapsed-b.elapsed);
  const fastest=sortedByTime[0]||null;
  const slowest=sortedByTime[sortedByTime.length-1]||null;
  let paceType="穩定思考型", paceNote="你多數時候會先停下來看清楚訊息，再做出決定，這是保護自己最好的節奏。";
  if(fastBad.length>=2){
    paceType="快速衝動型";
    paceNote="遇到催促或免費誘惑時，容易在 6 秒內就按下去。下次先深呼吸倒數 5 秒，再決定要不要點！";
  }else if(timeouts.length>=2||avg>=16){
    paceType="猶豫觀望型";
    paceNote="你常常在思考或猶豫，有時甚至拖到 30 秒逾時。遇到拿不定主意的事，直接找信任的大人一起看最快！";
  }else if(avg<=9&&good.length>=Math.ceil(cs.length*0.7)){
    paceType="機警敏銳型";
    paceNote="你反應很快又準確，一眼就能抓出陌生人話術與個資陷阱，超厲害！";
  }
  const starAxes=computePlayerStarburst();
  const axVal=name=>{const f=starAxes.find(x=>x.label===name);return f?f.score:50;};
  const toLvl=sc=>sc>=75?{cls:"high",txt:"表現亮眼 ★"}:sc>=50?{cls:"mid",txt:"穩定發展 ◆"}:{cls:"low",txt:"建議加強 ▲"};
  const k108=[
    {code:"A1 身心素質與自我精進",score:Math.round((axVal("冷靜判斷")+axVal("求助意識"))/2),
     desc:"覺察壓力與情緒，面對催促或威脅時能冷靜煞車、不硬撐。"+
       (fastBad.length?" 建議練習「先停 5 秒再按」，避免衝動答應。":" 你展現了穩定的情緒調節與自我保護力。")},
    {code:"B2 科技資訊與媒體素養",score:Math.round((axVal("查證習慣")+axVal("個資防護")+axVal("支付防詐"))/3),
     desc:"辨識假帳號、識破紅菓跟風拍片與黃菓惡意權限，保護門牌、校名與行動支付。"+
       ((uncheckedProfile.length||uncheckedPhoto.length)?" 建議多使用「看個人資料」與「放大看照片」再決定。":" 你很會查證帳號與檢查照片個資。")},
    {code:"C1 道德實踐與公民意識",score:axVal("同理守護"),
     desc:"尊重同學身體界線與肖像權（不偷拍發抖影、不轉傳嘲笑照片），面對群組霸凌敢站出來說不要。"+
       (peerSnap.length||groupFollow.length?" 記得：未經同意拍同學上傳或跟著起鬨，都會造成真實傷害。":" 你是能守住界線、尊重他人的小公民。")},
    {code:"C2 人際關係與團隊合作",score:Math.round((axVal("同理守護")+axVal("求助意識"))/2),
     desc:"聽見同學受暴或受困的求救警訊，懂得區分「盲目保密」與「陪伴找老師／113」。"+
       (secrecy.length?" 提醒：當同學正在受傷時，找信任的大人不是告狀，而是救他！":" 你懂得連結大人與資源，是值得信賴的好夥伴。")}
  ].map(item=>Object.assign(item,toLvl(item.score)));
  const dwell=Object.entries(log.platformDwell)
    .map(([pf,sec])=>({pf:pf,sec:Math.round(sec*10)/10,
      visits:log.platformVisits[pf]||0}))
    .sort((a,b)=>b.sec-a.sec);
  const patterns=[], strengths=[], questions=[];
  if(fastBad.length>=2)patterns.push("快速順從：有 "+fastBad.length+
    " 次在 6 秒內就答應對方（"+fastBad.map(c=>c.title.split("：")[1]||c.title).join("、")+
    "）。對方越催，越容易先答應再想。");
  else if(fastBad.length===1)patterns.push("有 1 次很快就答應對方（"+
    (fastBad[0].title.split("：")[1]||fastBad[0].title)+"，只想了 "+fastBad[0].elapsed+" 秒）。");
  if(mid.length+timeouts.length>=3)patterns.push("拖著懸置：有 "+mid.length+
    " 次沒有處理、拖著放著"+(timeouts.length?"，其中 "+timeouts.length+" 次 30 秒逾時":"")+
    "。不回應不等於沒事，壓力會慢慢累積。");
  if(uncheckedProfile.length)patterns.push("沒查帳號就回應：有 "+uncheckedProfile.length+
    " 次沒有點開對方資料，就做了決定。帳號成立多久、好友是誰，其實都查得到。");
  if(uncheckedPhoto.length)patterns.push("沒放大照片就決定：有 "+uncheckedPhoto.length+
    " 次照片出現時沒有放大看，就傳出去或跟著轉。照片裡的路牌、校名、定位標籤，都在那裡。");
  if(privacyGiven.length>=2)patterns.push("個資交得快：有 "+privacyGiven.length+
    " 次交出比較多個資，累積暴露度 "+S.privacyExp+"。給出去的資料，收不回來。");
  if(groupFollow.length)patterns.push("群組壓力跟風：在群組起鬨時跟著轉傳或起鬨。大家都在做，不代表這樣做沒事。");
  if(peerSnap.length)patterns.push("偷拍同學上傳／發抖影：看到同學出糗或慌張時，忍不住拍照或錄影想上傳。沒經同意放上網會傷害同學，也可能侵害肖像權。");
  if(redHook.length)patterns.push("紅菓短影片帶風向：被紅菓的破萬讚短影片影響，跟著拍出門牌、校名或定位，把高風險個資交了出去。");
  if(yellowPay.length)patterns.push("黃菓權限與手機支付風險：安裝不明 App 或開放簡訊／無障礙權限，讓惡意程式有機會在背景偷刷手機支付。");
  if(secrecy.length)patterns.push("保密自己扛：答應替同學保密、自己一個人扛。保密沒有保護到同學，只讓自己壓力變大。");
  if(log.phoneOpens===0)patterns.push("幾乎不查手機：整場沒有主動打開手機檢查其他 App。訊息來了就直接回，少了停下來看的機會。");
  const topDwell=dwell[0];
  if(topDwell&&topDwell.sec>=45)patterns.push("在「"+topDwell.pf+"」停留最久（約 "+
    Math.round(topDwell.sec)+" 秒、打開 "+topDwell.visits+" 次）。停留越久，越容易被裡面的訊息牽著走。");
  if(!patterns.length)patterns.push("這次沒有明顯的風險模式：多數時候有停下來想，也守住了界線。");
  if(checkedProfile.length)strengths.push("會查帳號：有 "+checkedProfile.length+" 次先點開對方資料再決定。");
  if(checkedPhoto.length)strengths.push("會放大照片看：有 "+checkedPhoto.length+" 次先放大照片，看清楚裡面有什麼。");
  if(mateHelp.length)strengths.push("陪同學求助：同學說出真相時，選擇陪他找大人，而不是保密或傳八卦。");
  if(S.fastGood>=3)strengths.push("快速又正確：有 "+S.fastGood+" 次在 15 秒內做出守護的決定。");
  if(good.length>=8)strengths.push("守護決定多："+cs.length+" 次選擇裡，有 "+good.length+" 次守住了自己、同學或家人。");
  if(log.helpOpened>0)strengths.push("會用求助出口：「找人幫忙」出現後，有主動點開看。");
  if(!strengths.length)strengths.push("你走完今天的故事。遇到拿不定主意的事，可以找信任的大人。這就是下一次的起點。");
  if(fastBad.length)questions.push("對方催你的時候，你心裡在想什麼？如果先停 10 秒，會不一樣嗎？");
  if(uncheckedProfile.length)questions.push("點開一個陌生帳號，你會先看哪三個地方？");
  if(uncheckedPhoto.length)questions.push("一張照片傳出去之前，你會檢查照片裡的什麼？");
  if(privacyGiven.length)questions.push("哪些資料是你的個資？學校、定位、家人行程，哪些絕對不能給陌生人？");
  if(groupFollow.length)questions.push("群組大家都在轉傳的時候，第一個說「不要」的人，會發生什麼事？");
  if(peerSnap.length)questions.push("看到同學出糗或難過時，拍下來發抖影或小紅薯為什麼會傷害到他？如果是你被偷拍，你會怎麼想？");
  if(redHook.length)questions.push("紅菓上的熱門短影片都在拍家門口或制服，為什麼跟著拍會讓陌生人找到你？");
  if(yellowPay.length)questions.push("像黃菓這種免費禮包 App 要求『讀取簡訊』和『無障礙權限』，為什麼可能偷走手機支付？發現扣款要立刻找誰？");
  if(secrecy.length||mateHelp.length)questions.push("同學拜託你保密，可是他正在受傷——保密和保護，哪一個才是幫他？");
  if(mid.length>=2)questions.push("拖著不處理的時候，事情有變好嗎？壓力為什麼會變大？");
  questions.push("今天一路上，哪一次你最想找大人幫忙？你知道可以找誰嗎？");
  return {log:log,cs:cs,good:good,mid:mid,bad:bad,timeouts:timeouts,fastBad:fastBad,avg:avg,
    fastest:fastest,slowest:slowest,paceType:paceType,paceNote:paceNote,k108:k108,
    dwell:dwell,patterns:patterns,strengths:strengths,questions:questions.slice(0,6)};
}

/* ---------- 獎狀分級：金賞、銀賞、銅賞（依得分分析）＋ 惡魔特獎 ---------- */
function certAwardTier(){
  const kind=S.endKind||endingKind();
  const isDevil=(kind==="support"||donkeyLevel()>=4||S.score<200);
  if(isDevil){
    return {
      key:"devil", cls:"devilCert", isDevil:true,
      badge:"😈 惡魔特獎", title:"惡魔特獎・警訊覺醒勇者",
      seal:"惡魔特獎<br>認證", role:"深淵惡魔 親簽",
      presenter:"惡魔笑著說：「這次你差點被我抓進漩渦啦！幸好你走完反省與求助的路，這張惡魔特獎送給你——下次可別再讓我得逞！」"
    };
  }
  const total=S.log&&S.log.choices.length?S.log.choices.length:17;
  const ratio=S.goodCount/Math.max(1,total);
  if(S.score>=1200||ratio>=0.8){
    return {
      key:"gold", cls:"goldCert", isDevil:false,
      badge:"🥇 天神金賞", title:"金賞・超級兒少守護星",
      seal:"金賞<br>認證", role:"守護天使 親簽",
      presenter:"守護天使微笑說：「你冷靜、細心又勇敢，把安全、同學與家人都守得滴水不漏！這張最高榮譽的金賞送給你！」"
    };
  }
  if(S.score>=650||ratio>=0.55){
    return {
      key:"silver", cls:"silverCert", isDevil:false,
      badge:"🥈 天神銀賞", title:"銀賞・機警守護夥伴",
      seal:"銀賞<br>認證", role:"守護天使 親簽",
      presenter:"守護天使說：「你擋下了大多數的網路陷阱，也很關心身邊的人！再多留心一點細節，就能衝上金賞囉！」"
    };
  }
  return {
    key:"bronze", cls:"bronzeCert", isDevil:false,
    badge:"🥉 天神銅賞", title:"銅賞・勇敢守護新星",
    seal:"銅賞<br>認證", role:"守護天使 親簽",
    presenter:"守護天使鼓勵你：「雖然中間有幾次差點被勾住，但你還是勇敢走完今天、練習保護自己，這份銅賞肯定你的進步！」"
  };
}

function signerSignatureSVG(isDevil){
  if(isDevil){
    return '<svg viewBox="0 0 150 48" aria-label="深淵惡魔手寫簽名">' +
      '<path d="M12 34 C22 10, 34 40, 44 18 C52 38, 66 12, 78 28 C90 12, 108 38, 122 18 C130 28, 138 22, 144 14" ' +
      'fill="none" stroke="#ff8fab" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M18 42 Q76 34 138 40" fill="none" stroke="#ffd83d" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 3"/>' +
      '</svg>';
  }
  return '<svg viewBox="0 0 150 48" aria-label="守護天使手寫簽名">' +
    '<path d="M10 32 C24 8, 36 38, 52 16 C64 4, 72 40, 88 20 C100 10, 114 34, 132 16" ' +
    'fill="none" stroke="#0a5a63" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M22 40 Q82 32 138 38" fill="none" stroke="#d99400" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="138" cy="14" r="3" fill="#ffd60a"/>' +
    '</svg>';
}

function buildStudentAdvice(tier,a){
  const tips=[];
  if(tier.key==="gold"){
    tips.push("你的判斷非常成熟！可以把「查帳號、放大看照片、拒絕不明 App 權限」這些技巧分享給班上同學。");
  }else if(tier.key==="silver"){
    tips.push("你已經很有警覺心了！下次在 30 秒內，記得先點開對方個人資料或放大照片檢查細節，會更穩喔。");
  }else if(tier.key==="bronze"){
    tips.push("別小看自己，每一次停下來想都是進步！下次遇到免費禮物、跟風拍片或同學求救，記得更早找老師和家人討論。");
  }else{
    tips.push("拿到惡魔特獎不是壞事，代表你提前在安全遊戲裡看清了陷阱！現實中遇到任何讓你害怕或怪怪的事，馬上找爸媽、老師或打 113，大人一定會幫你。");
  }
  if(a.fastBad.length)tips.push("小提醒：看到「限時一小時」「大家都在拍」時，先深呼吸數 5 秒再決定，就不會中計！");
  if(a.timeouts.length)tips.push("小提醒：猶豫不決時不要自己硬撐，直接把手機拿給信任的大人一起看最安全！");
  tips.push("三句守護口訣：不給個資與權限、不偷拍轉傳同學、遇到威脅截圖找大人（113／110）。");
  return tips.join("\n");
}

function openReport(snapshot){
  if(!S)return;
  leavePlatform();
  awardReportShields();
  const a=snapshot?.log?snapshot:analyzeBehavior();
  const h=HEROES[S.hero];
  const kind=S.endKind||endingKind();
  const kindName={guardian:"安全守護者",close:"驚險過關",support:"需要支援"}[kind];
  const presenter=(kind==="support"||donkeyLevel()>=4)?"惡魔":"天神";
  const layerName={self:"守護自己",mate:"守護同學",family:"守護家人"};
  const kindLabel={good:"守住",mid:"拖著",bad:"被勾住"};
  const hooked=a.cs.filter(c=>c.kind!=="good");
  const hookedPlatforms=[...new Set(hooked.map(c=>c.platform))];
  const maxDwell=Math.max(1,...a.dwell.map(d=>d.sec));
  const shieldCards=[...S.shields].map(id=>{
    const earned=(S.earnedShields||[]).includes(id);
    return '<div class="reportShield'+(earned?"":" learned")+'"><b>'+escHtml(SHIELDS[id].name)+
      '<span class="awardTag'+(earned?"":" learned")+'">'+(earned?"已守住":"事後學到")+"</span></b>"+
      "<span>"+escHtml(SHIELDS[id].text)+"</span></div>";
  }).join("");
  const rows=a.cs.map(c=>{
    const checks=[];
    if(PROFILE_NODE[c.nodeId])checks.push(c.profileChecked?"查帳號 ✓（看了 "+c.profileFields+" 個欄位）":"查帳號 —");
    if(c.photoShown)checks.push(c.photoChecked?"放大照片 ✓":"放大照片 —");
    checks.push(c.phoneOpened?"查手機 ✓":"查手機 —");
    return '<div class="behaviorRow"><span class="bTitle">'+escHtml(c.title)+"</span>"+
      '<span class="kindTag '+c.kind+'">'+kindLabel[c.kind]+(c.timeout?"・逾時":"")+"</span>"+
      '<div class="bMeta">選擇：'+escHtml(c.label)+"・想了 "+c.elapsed+" 秒"+
      (c.exp?"・個資暴露 +"+c.exp:"")+"<br>"+checks.join("・")+"</div></div>";
  }).join("");
  const helpLine=a.log.helpUnlockDay
    ?"「找人幫忙」在第 "+a.log.helpUnlockDay+" 段出現"+
      (a.log.helpOpened?"，你點開了 "+a.log.helpOpened+" 次"+
        (a.log.helpFirstOpenedDay?"（第一次在第 "+a.log.helpFirstOpenedDay+" 段）":"")
        :"，但你沒有點開它")+"。"
    :"「找人幫忙」在結局才出現。";
  $("reportPaper").innerHTML=
    "<h2>行為分析報告</h2>"+
    '<p class="reportScope">扮演'+escHtml(h.name)+"走完今天・結局："+kindName+"・由"+presenter+
    "頒獎・現在是"+DONKEY_NAMES[donkeyLevel()]+"<br>這份紀錄只在這台裝置的這次遊戲裡，不收集真實個資、不上傳。</p>"+
    '<div class="reportStats">'+
      '<div class="reportStat"><b>'+a.good.length+" / "+a.cs.length+"</b><span>守住的選擇</span></div>"+
      '<div class="reportStat"><b>'+a.bad.length+"</b><span>被勾住</span></div>"+
      '<div class="reportStat"><b>'+a.mid.length+"</b><span>拖著沒處理</span></div>"+
      '<div class="reportStat"><b>'+a.avg.toFixed(1)+" 秒</b><span>平均思考時間</span></div>"+
      '<div class="reportStat"><b>'+S.privacyExp+"</b><span>個資暴露度（越低越好）</span></div>"+
      '<div class="reportStat"><b>'+S.score+"</b><span>遊戲分數</span></div>"+
    "</div>"+
    "<h3>今日結算・六維守護星芒圖</h3>"+
    '<div class="starburstWrap">'+buildStarburstSVG(computePlayerStarburst(),true)+"</div>"+
    "<h3>決策時間與反應節奏分析</h3>"+
    '<div class="paceBox">決策風格：<b>'+escHtml(a.paceType)+"</b>（平均 "+a.avg.toFixed(1)+" 秒・快速衝動踩雷 "+
      a.fastBad.length+" 次・30 秒逾時 "+a.timeouts.length+" 次）<br>"+
      escHtml(a.paceNote)+
      (a.fastest?"<br>最快決定："+escHtml(a.fastest.title.split("：")[1]||a.fastest.title)+"（"+a.fastest.elapsed+" 秒）":"")+
      (a.slowest?"・最猶豫題目："+escHtml(a.slowest.title.split("：")[1]||a.slowest.title)+"（"+a.slowest.elapsed+" 秒）":"")+
    "</div>"+
    "<h3>108 課綱核心素養與兒少保護學習分析</h3>"+
    '<div class="k108Grid">'+a.k108.map(k=>'<div class="k108Card"><div class="kHead"><span class="kCode">'+
      escHtml(k.code)+'</span><span class="kLvl '+k.cls+'">'+escHtml(k.txt)+"</span></div><p>"+
      escHtml(k.desc)+"</p></div>").join("")+"</div>"+
    "<h3>哪裡被勾住</h3>"+
    (hooked.length?hooked.map(c=>'<div class="behaviorRow"><span class="bTitle">'+
      escHtml(c.title)+'</span><span class="kindTag '+c.kind+'">'+kindLabel[c.kind]+"</span>"+
      '<div class="bMeta">你選了「'+escHtml(c.label)+"」（想了 "+c.elapsed+" 秒）<br>"+
      escHtml(c.conseq).replaceAll("\n","<br>")+"</div></div>").join("")
      :"<p>這次沒有被勾住。每一關都守住了。</p>")+
    '<div id="reportDesignCards"></div>'+
    "<h3>哪裡守住</h3>"+
    (a.good.length?'<ul class="patternList">'+a.good.map(c=>"<li>"+escHtml(c.title)+"——"+
      escHtml(c.label)+"（"+c.elapsed+" 秒）</li>").join("")+"</ul>"
      :"<p>這次還沒有守住的選擇。看完報告，下次從一小步開始。</p>")+
    "<h3>三層守護圈</h3>"+
    ["self","mate","family"].map(k=>"<p><b>"+layerName[k]+"（"+
      S.layerScore[k][0]+"/"+S.layerScore[k][1]+"）</b>"+
      (S.guardedByLayer[k].length?"："+S.guardedByLayer[k].map(escHtml).join("、")
        :"：這次還沒守住這一層。")+"</p>").join("")+
    "<h3>風險模式</h3><ul class=\"patternList\">"+
      a.patterns.map(t=>"<li>"+escHtml(t)+"</li>").join("")+"</ul>"+
    "<h3>你的強項</h3><ul class=\"patternList\">"+
      a.strengths.map(t=>"<li>"+escHtml(t)+"</li>").join("")+"</ul>"+
    "<h3>手機使用紀錄</h3>"+
    "<p>主動查手機 "+a.log.phoneOpens+" 次；點開個人資料 "+a.log.profileViews.length+
    " 次；放大照片 "+a.log.photoViews.filter(v=>v.checked).length+" / "+
    a.log.photoViews.length+" 張。</p>"+
    (a.dwell.length?a.dwell.map(d=>'<div class="dwellRow"><span class="dName">'+escHtml(d.pf)+
      '</span><span class="dBar"><span class="dFill" style="display:block;width:'+
      Math.round(d.sec/maxDwell*100)+'%"></span></span><span class="dSec">約 '+
      Math.round(d.sec)+" 秒・打開 "+d.visits+" 次</span></div>").join("")
      :"<p>沒有在任何 App 停留。</p>")+
    "<h3>求助時機</h3><p>"+escHtml(helpLine)+
    (S.trustDone?" 你完成了找信任大人的練習。":"")+
    "記住出口：113 保護專線（24 小時・可不說名字）、110、學校輔導室、iWIN。</p>"+
    "<h3>護盾卡（事後頒發）</h3>"+
    "<p>遊玩中沒有頒卡。現在依你的行為紀錄頒發：守住的標「已守住」，被勾住的地方標「事後學到」。</p>"+
    '<div class="reportShieldGrid">'+shieldCards+"</div>"+
    "<h3>每一次選擇的紀錄</h3>"+rows+
    "<h3>建議討論問題</h3><ul class=\"patternList\">"+
      a.questions.map(t=>"<li>"+escHtml(t)+"</li>").join("")+"</ul>"+
    "<p>分數只是遊戲分數，不是評價你這個人。被勾住不是你的錯——看懂設計怎麼勾你，下次就守得住。</p>";
  const dc=$("reportDesignCards");
  hookedPlatforms.forEach(pf=>dc.appendChild(designRiskCard(pf,true)));
  $("reportOverlay").hidden=false;
  if(typeof AwardBackdrop!=="undefined")AwardBackdrop.show();
  $("reportOverlay").querySelector(".reportSheet").scrollTop=0;
}
$("reportClose").addEventListener("click",()=>{$("reportOverlay").hidden=true;if(typeof AwardBackdrop!=="undefined")AwardBackdrop.hideIfClosed();});
$("reportCertBtn").addEventListener("click",()=>{
  $("reportOverlay").hidden=true; openCertificate();
});
$("certReportBtn").addEventListener("click",()=>{
  $("certOverlay").hidden=true; openReport();
});

function showHelpCard(){
  const d=document.createElement("div"); d.className="shieldCard";
  d.style.background="linear-gradient(135deg,#b71c2e,#6a040f)";
  d.innerHTML=`<div class="scTag">真的需要幫忙時</div><div class="scName">記住這四個出口</div>
    <div class="scText">113 保護專線（24 小時・可不說名字）・110 報警・學校輔導室・iWIN 網路內容防護機構。先告訴信任的大人。</div>`;
  $("chat").appendChild(d); $("chat").scrollTop=$("chat").scrollHeight;
}

function openCertificate(){
  const tier=certAwardTier();
  const a=analyzeBehavior();
  const devilAward=tier.isDevil;
  const h=HEROES[S.hero];
  awardReportShields();
  const shieldNames=[...S.shields].map(id=>SHIELDS[id].name);
  const cross=[];
  if(S.learnedAdult)cross.push("學會找大人後，陌生人的威脅變小了");
  if(S.evidence)cross.push("截圖保存證據，幫了自己，也幫了同學");
  if(S.friendSupport)cross.push("朋友互相陪伴，勇氣變大了");
  if(!cross.length)cross.push("每個選擇，都會影響下一步");
  const today=new Date().toLocaleDateString("zh-TW",{year:"numeric",month:"long",day:"numeric"});
  const paper=$("certPaper");
  paper.classList.remove("goldCert","silverCert","bronzeCert","devilCert");
  paper.classList.add(tier.cls);
  $("certTierBadge").textContent=tier.badge;
  $("certTitle").textContent=tier.title;
  $("certHeroLine").textContent="扮演"+h.name+"，陪"+h.mate+"走完今天";
  const layerFill=(key,listId,scoreId)=>{
    const items=S.guardedByLayer[key];
    $(listId).innerHTML=(items.length?items:["這次先練習，下次再守護"]).map(g=>`<li>✓ ${g}</li>`).join("");
    $(scoreId).textContent="（"+S.layerScore[key][0]+"/"+S.layerScore[key][1]+"）";
  };
  layerFill("self","certGuardedSelf","certLayerSelf");
  layerFill("mate","certGuardedMate","certLayerMate");
  layerFill("family","certGuardedFamily","certLayerFamily");
  $("certCross").textContent=cross.join("；")+"。";
  awardReportShields();
  const earnedNames=(S.earnedShields||[]).map(id=>SHIELDS[id].name);
  $("certShields").textContent="事後分析頒發 "+shieldNames.length+" 張："+shieldNames.join("、")+
    (earnedNames.length?"（守住 "+earnedNames.length+" 張）":"");
  $("certStats").textContent="獎項："+tier.badge+"・分數 "+S.score+" 分・平均思考 "+a.avg.toFixed(1)+" 秒・正確決定 "+S.goodCount+" 次・個資暴露度 "+S.privacyExp;
  $("certDate").textContent=today;
  $("certSeal").innerHTML=tier.seal;
  $("certPresenter").textContent=tier.presenter;
  $("certAdvice").textContent=buildStudentAdvice(tier,a);
  $("certSignerRole").textContent=tier.role;
  $("certSignerSig").innerHTML=signerSignatureSVG(devilAward);
  const sigAv=$("certSignerAvatar"); sigAv.innerHTML="";
  sigAv.appendChild(makeChar(devilAward?"devil":"god","happy",.44));
  $("certExplain").textContent="分級說明：依得分與守護表現頒發「天神金賞」「天神銀賞」「天神銅賞」；進入需要支援或全驢化結局則頒發「惡魔特獎」作為溫馨提醒。分數只是練習指標，找大人幫忙永遠有用。";
  const chars=$("certChars"); chars.innerHTML="";
  chars.appendChild(makeChar(devilAward?"devil":"god","happy",.62));
  chars.appendChild(makeChar(S.hero,"happy",.62,devilAward?Math.max(donkeyLevel(),3):donkeyLevel()));
  chars.appendChild(makeChar(S.hero==="yu"?"azhe":"xiaoan","happy",.60));
  const input=$("certNameInput");
  const sync=()=>{$("certName").textContent=input.value.trim()||h.name;};
  input.oninput=sync; sync();
  $("certOverlay").hidden=false;
  if(typeof AwardBackdrop!=="undefined")AwardBackdrop.show();
}
$("certClose").addEventListener("click",()=>{$("certOverlay").hidden=true;if(typeof AwardBackdrop!=="undefined")AwardBackdrop.hideIfClosed();});
$("certPrintBtn")?.addEventListener("click",()=>window.print());
$("reportPrintBtn")?.addEventListener("click",()=>window.print());
