"use strict";
var blackStars=0,endingMode="";
var filmFrame=null,filmListen=null,filmTimeout=null,filmStarted=false,filmWarning="";
function renderBlackStars(){
 var box=$("riskHud");if(!box)return;
 box.dataset.level=blackStars;
 box.querySelector(".risk-stars").textContent="★".repeat(blackStars)+"☆".repeat(5-blackStars);
 box.querySelector(".risk-count").textContent=blackStars+"／5";
 box.setAttribute("aria-label","惡化度 "+blackStars+" 顆黑星，共五顆");
}
function endingLessons(full){
 var cards=[];
 if(endingMode==="demon")cards.push({tag:"這一刻",title:"黑星亮到第五顆",body:heroName()+"的手機一直響。危險傳出去後，影子長出了角。長角的是故事角色，不是你。"});
 else if(endingMode==="guardian")cards.push({tag:"這一刻",title:"你讓發送鍵慢了一拍",body:heroName()+"把手指移開，同學也多了一點時間想一想。現在，故事裡的朋友要上台了。"});
 else cards.push({tag:"這一刻",title:"故事先停在這裡",body:"有些事件還沒有做完。我們只回看這次真的發生的選擇，不把沒玩到的題目算成對或錯。"});
 var lastBad=record.filter(function(r){return !r.saved;}).slice(-1)[0];
 var taken=new Set();
 var order=(lastBad?[lastBad]:[]).concat(record);
 order.forEach(function(r){
  if(!full&&taken.size>=4)return;
  var key=(r.riskKeys||[]).find(function(k){return !taken.has(k);});
  if(!key||!RISK_LESSONS[key])return;
  taken.add(key);
  var info=RISK_LESSONS[key];
  cards.push({tag:(r.saved?"你有攔下":"這次沒攔下")+"｜"+r.title,title:info.name,body:info.harm,tip:info.help});
 });
 cards.push({tag:"照片裡還有什麼？",title:"臉是你，背景也是線索",body:"臉、眼睛、痣或指紋，是身體上的辨認線索。制服、校徽和窗外招牌不是身體特徵，卻可能透露你在哪裡。",tip:"傳照片前，想一想：誰會看到？照片裡還拍到了什麼？"});
 cards.push({tag:"把這句話帶回家",title:"先停、查清楚、找人幫忙",body:"已經傳錯也能求助。先停止再傳，保留對話給大人看，不把它丟進更多群組。"});
 return cards;
}
function makeLessonCard(c){
 var s=document.createElement("section");s.className="lesson-card";
 function add(tag,cls,t){var n=document.createElement(tag);n.className=cls;n.textContent=t;s.appendChild(n);}
 add("p","lesson-tag",c.tag);add("h2","lesson-heading",c.title);add("p","lesson-body",c.body);
 if(c.tip)add("p","lesson-tip",c.tip);
 return s;
}
function cancelDance(){
 clearTimeout(filmTimeout);filmTimeout=null;filmStarted=false;
 if(filmListen)window.removeEventListener("message",filmListen);
 filmListen=null;
 if(filmFrame)filmFrame.remove();
 filmFrame=null;
 document.querySelector(".wrap").inert=false;
}
function beginDance(){
 cancelDance();filmWarning="";
 document.querySelector(".wrap").inert=true;
 var frame=document.createElement("iframe");
 frame.id="endingFilmFrame";frame.title="社群城市｜結局動畫";frame.src="ending/index.html?embedded=1";filmFrame=frame;
 function send(){
  frame.contentWindow?.postMessage({type:"social-film-start",gender:heroGender,sound:bgmOn},"*");
 }
 filmListen=function(e){
  if(!filmFrame||e.source!==frame.contentWindow||!e.data||phase!=="cinematic")return;
  if(e.data.type==="social-film-ready")send();
  if(e.data.type==="social-film-started"&&!filmStarted){
   filmStarted=true;clearTimeout(filmTimeout);filmTimeout=null;
   playBgm("dance");
  }
  if(e.data.type==="social-film-pause")setBgmPaused(e.data.paused===true);
  if(e.data.type==="social-film-sound"){
    setBgmEnabled(e.data.on===true);
    if(e.data.paused===true)setBgmPaused(true);
    $("bgmBtn").textContent="音樂："+(bgmOn?"開":"靜音");
    $("bgmBtn").setAttribute("aria-pressed",String(bgmOn));
  }
  if(e.data.type==="social-film-fade")fadeBgmTo(0,2200);
  if(e.data.type==="social-film-done")showEndingReport();
 };
 window.addEventListener("message",filmListen);
 stopBgm();
 function failFilm(){if(phase==="cinematic"&&filmFrame===frame){
  filmWarning="片尾沒能載入，這局的獎狀和分析仍保留。";
  showEndingReport();
 }}
 frame.addEventListener("error",failFilm,{once:true});
 filmTimeout=setTimeout(failFilm,6500);
 document.body.appendChild(frame);
}
