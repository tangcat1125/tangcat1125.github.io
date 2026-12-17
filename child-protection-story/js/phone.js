"use strict";

/* ---------- 查手機：六大平台桌面與動態 ---------- */
let threadsTimer=null, threadsOnClose=null;
let platformEnterAt=null, platformEnterName=null;
let seenPlatforms=new Set();
let currentPlatform="抖影", eventPlatform="抖影", phoneDay=1;
let unread={};
let uneHistory=[], unePoolIdx=0, uneToastTimer=null, uneLiveTimer=null;

function resetUnread(){
  unread={"抖影":2,"小紅薯":1,"紅菓":0,"黃菓":0,"UNE":3,"脆":5};
  uneHistory=[]; unePoolIdx=0;
}
resetUnread();
function addUnread(pf,n){if(pf&&n>0)unread[pf]=Math.min(999,(unread[pf]||0)+n);}
function badgeText(n){return n>99?"99+":String(n);}

function makeUneRowHTML(m,isFresh){
  const readNum=10+Math.floor(Math.random()*24);
  const catCls=m.cat||"私訊";
  return `<div class="chatRow${isFresh?" uneNewIn":""}">`+
    `<button type="button" class="tAvatar profileLink" data-profile="${m.handle}" style="background:${m.color}" aria-label="看${m.name}的頭貼">${m.name.slice(0,1)}</button>`+
    `<div class="chatBubble"><button type="button" class="cName profileLink" data-profile="${m.handle}"><span class="uneCat ${catCls}">${catCls}</span>${m.name}<span class="pfGoHint">看資料 ›</span></button>${isFresh?'<span class="newTag">剛剛</span>':""}${fill(m.text)}</div>`+
    `<span class="chatRead">已讀 ${readNum}</span></div>`;
}

function pushUneLiveMessage(showBanner){
  if(!S)return;
  const pool=uneLivePool();
  const msg=pool[unePoolIdx%pool.length];
  unePoolIdx++;
  const now=new Date();
  const hh=String(now.getHours()).padStart(2,"0"), mm=String(now.getMinutes()).padStart(2,"0");
  const entry=Object.assign({},msg,{time:hh+":"+mm});
  uneHistory.push(entry);
  if(uneHistory.length>24)uneHistory.shift();

  const uneOpen=!$("threadsOverlay").hidden&&!$("threadsFeed").hidden&&currentPlatform==="UNE";
  if(uneOpen){
    const room=$("threadsFeed").querySelector(".chatRoom");
    if(room){
      room.insertAdjacentHTML("beforeend",makeUneRowHTML(entry,true));
      room.querySelectorAll("[data-profile]").forEach(el=>{
        if(!el.dataset.bound){el.dataset.bound="1";el.addEventListener("click",()=>openProfile(el.dataset.profile));}
      });
      $("threadsFeed").scrollTop=$("threadsFeed").scrollHeight;
    }
    return;
  }
  addUnread("UNE",1);
  if(showBanner&&$("uneToast")&&$("introOverlay").hidden&&!window.tutorialActive&&$("sleepOverlay").hidden){
    $("utFrom").textContent=entry.name+"（"+entry.cat+"）";
    $("utText").textContent=fill(entry.text);
    $("utBadge").textContent=badgeText(unread["UNE"]||1);
    $("uneToast").hidden=false;
    clearTimeout(uneToastTimer);
    uneToastTimer=setTimeout(()=>{$("uneToast").hidden=true;},4200);
  }
}

/* 啟動 UNE 背景持續訊息：遊玩中每 9 秒跳一則通知，打開 UNE 時每 3.4 秒直接冒出新訊息 */
function startUneLiveLoop(){
  if(uneLiveTimer)clearInterval(uneLiveTimer);
  let tickCount=0;
  uneLiveTimer=setInterval(()=>{
    if(paused||!S||!$("introOverlay").hidden||window.tutorialActive)return;
    tickCount++;
    const uneOpen=!$("threadsOverlay").hidden&&!$("threadsFeed").hidden&&currentPlatform==="UNE";
    if(uneOpen){
      pushUneLiveMessage(false);
    }else if(tickCount%3===0){
      pushUneLiveMessage(true);
    }
  },3200);
}
startUneLiveLoop();

if($("uneToast")){
  $("uneToast").addEventListener("click",()=>{
    $("uneToast").hidden=true;
    if(!S||!$("introOverlay").hidden)return;
    showPhoneCheck("UNE",S.threadsDay||1,()=>{
      if(walkTarget)walkEnabled=true;
    });
    openPlatform("UNE");
  });
}

function leavePlatform(){
  if(platformEnterName&&platformEnterAt&&S&&S.log){
    const sec=(performance.now()-platformEnterAt)/1000;
    S.log.platformDwell[platformEnterName]=(S.log.platformDwell[platformEnterName]||0)+sec;
  }
  platformEnterAt=null; platformEnterName=null;
}

function statRowHTML(likes,shares){
  const hearts=Math.round(likes*.72), comments=Math.round(shares*.55)+3;
  return `<span>讚 <i class="tLike">${likes}</i></span><span class="heart">♥ <i class="tHeart">${hearts}</i></span>`+
    `<span>↗ 分享 <i class="tShare">${shares}</i></span><span>留言 <i class="tComment">${comments}</i></span>`;
}

function startCountTimer(){
  const feed=$("threadsFeed");
  clearInterval(threadsTimer);
  threadsTimer=setInterval(()=>{
    if(paused)return;
    feed.querySelectorAll(".tLike").forEach(el=>{el.textContent=+el.textContent+Math.floor(Math.random()*4);});
    feed.querySelectorAll(".tHeart").forEach(el=>{el.textContent=+el.textContent+Math.floor(Math.random()*3);});
    feed.querySelectorAll(".tShare").forEach(el=>{el.textContent=+el.textContent+Math.floor(Math.random()*2);});
    feed.querySelectorAll(".tComment").forEach(el=>{if(Math.random()<.5)el.textContent=+el.textContent+1;});
    if(Math.random()<.5)react(S.lastKind||"mid");
  },1600);
}

function newTag(platform,i){
  return (i===0&&(platform===eventPlatform||platform==="脆"))?'<span class="newTag">新訊息</span>':"";
}

function designRiskCard(platform,first){
  const m=PLATFORM_META[platform];
  const d=document.createElement("div");
  if(first){
    d.className="designRisk";
    d.innerHTML=`<div class="drTitle">事後分析：${platform}的設計怎麼勾你？</div>
      <div class="drRow"><span class="drTag hook">勾你</span><span>${m.hook}</span></div>
      <div class="drRow"><span class="drTag harm">傷你</span><span>${m.harm}</span></div>
      <div class="drRow"><span class="drTag guard">守住</span><span>${m.guard}</span></div>
      <div class="drAdvisor">被勾住不是你的錯，是設計在勾你。看懂它，你就守住自己和同學。</div>`;
  }else{
    d.className="designRisk compact";
    d.innerHTML=`<b>${platform}・${m.tag}：</b>${m.guard}`;
  }
  return d;
}

function renderPlatform(platform){
  const feed=$("threadsFeed"); feed.innerHTML=""; feed.scrollTop=0;
  const posts=platformPosts(platform);
  if(platform==="抖影"){
    posts.forEach(([name,handle,color,text,likes,shares,scene],i)=>{
      const d=document.createElement("div"); d.className="vidCard";
      d.appendChild(makePixelArt(scene||"cool",true));
      const hearts=Math.round(likes*.72), comments=Math.round(shares*.55)+3;
      d.insertAdjacentHTML("beforeend",
        `<div class="vidPlay">▶</div>
         <div class="vidRail">
           <span><b class="heart">♥</b><i class="tHeart">${hearts}</i></span>
           <span><b>讚</b><i class="tLike">${likes}</i></span>
           <span><b>留言</b><i class="tComment">${comments}</i></span>
           <span><b>↗</b>分享 <i class="tShare">${shares}</i></span>
         </div>
         <div class="vidMeta"><div class="vName"><button type="button" class="profileLink" data-profile="${handle}" aria-label="看${name}的個人資料">${name} ${handle}<span class="pfGoHint">看資料 ›</span></button>${newTag(platform,i)}</div>
           <div class="vText">${fill(text)}</div></div>
         <div class="vidBar"><i></i></div>`);
      feed.appendChild(d);
    });
  }else if(platform==="紅菓"||platform==="黃菓"){
    const head=document.createElement("div"); head.className="wallHead";
    head.textContent=platform+"短影片";
    feed.appendChild(head);
    const wall=document.createElement("div"); wall.className="tileWall";
    posts.forEach(([name,handle,color,text,likes,shares,scene],i)=>{
      const t=document.createElement("article"); t.className="vidTile";
      const media=document.createElement("div"); media.className="tileMedia";
      media.appendChild(makePixelArt(scene||"cool",false));
      media.insertAdjacentHTML("beforeend",
        `<span class="tilePlay">▶</span><span class="tileDur">0:${12+i*3}</span>`);
      t.appendChild(media);
      t.insertAdjacentHTML("beforeend",
        `<div class="tileBody"><div class="tileText">${fill(text)}${newTag(platform,i)}</div>
         <div class="tileAuthor"><button type="button" class="profileLink" data-profile="${handle}" aria-label="看${name}的個人資料">${name} ${handle}<span class="pfGoHint">看資料 ›</span></button></div>
         <div class="statRow">${statRowHTML(likes,shares)}</div></div>`);
      wall.appendChild(t);
    });
    feed.appendChild(wall);
  }else if(platform==="小紅薯"){
    const titles=["免費禮盒","差點就點了","抽獎訊息","全家福"];
    const grid=document.createElement("div"); grid.className="noteGrid";
    posts.forEach(([name,handle,color,text,likes,shares,scene],i)=>{
      const d=document.createElement("article"); d.className="noteCard";
      d.appendChild(makePixelArt(scene||"selfie",false));
      d.insertAdjacentHTML("beforeend",
        `<div class="noteBody"><div class="noteTitle">${titles[i]||"筆記"}${newTag(platform,i)}</div>
         <div class="noteText">${fill(text)}</div>
         <div class="noteFoot"><button type="button" class="profileLink" data-profile="${handle}" aria-label="看${name}的個人資料">${name}<span class="pfGoHint">看資料 ›</span></button>
           <span><span class="heart">♥</span> <i class="tHeart">${Math.round(likes*.72)}</i>・讚 <i class="tLike">${likes}</i></span></div>
         <div class="noteFoot"><span>↗ 分享 <i class="tShare">${shares}</i></span><span>留言 <i class="tComment">${Math.round(shares*.55)+3}</i></span></div>
         </div>`);
      grid.appendChild(d);
    });
    feed.appendChild(grid);
  }else if(platform==="UNE"){
    const room=document.createElement("div"); room.className="chatRoom";
    room.innerHTML='<div class="chatSys">UNE・家人、同學與班級群組（即時連線中）</div>';
    const baseCats=["同學","私訊","班群","同學"];
    posts.forEach(([name,handle,color,text],i)=>{
      room.insertAdjacentHTML("beforeend",makeUneRowHTML({
        cat:baseCats[i]||"同學",name,handle,color,text
      },false));
    });
    /* 加上本局已收到的所有家人／同學／班群即時訊息 */
    const initialList=uneHistory.length?uneHistory:uneLivePool().slice(0,3);
    initialList.forEach(m=>{
      room.insertAdjacentHTML("beforeend",makeUneRowHTML(m,false));
    });
    feed.appendChild(room);
    requestAnimationFrame(()=>{feed.scrollTop=feed.scrollHeight;});
  }else{
    posts.forEach(([name,handle,color,text,likes,shares],i)=>{
      const d=document.createElement("div"); d.className="tPost";
      d.innerHTML=`<button type="button" class="tAvatar profileLink" data-profile="${handle}" style="background:${color}" aria-label="看${name}的頭貼，開啟個人資料">${name.slice(0,1)}</button>
        <div class="tBody"><div class="tName"><button type="button" class="profileLink" data-profile="${handle}" aria-label="看${name}的個人資料">${name}<span class="pfGoHint">看資料 ›</span></button>${newTag(platform,i)}<span>${handle}・${(i+1)*7} 分鐘前</span></div>
        <div class="tText"></div>
        <div class="tActs"><span>讚 <i class="tLike">${likes}</i></span><span><b>♥</b> <i class="tHeart">${Math.round(likes*.72)}</i></span><span>↻ 轉發 <i class="tShare">${shares}</i></span><span>回覆 <i class="tComment">${Math.round(shares*.55)+3}</i></span></div></div>`;
      feed.appendChild(d);
      const tEl=d.querySelector(".tText");
      let c=0; const full=fill(text);
      const tick=()=>{ if(paused){setTimeout(tick,200);return;}
        c++; tEl.textContent=full.slice(0,c);
        if(c<full.length)setTimeout(tick,16); };
      setTimeout(tick,i*420);
    });
  }
  feed.querySelectorAll("[data-profile]").forEach(el=>
    el.addEventListener("click",()=>openProfile(el.dataset.profile)));
  startCountTimer();
}

function appGlyphHTML(pf){
  const m=PLATFORM_META[pf];
  return `<span class="appGlyph ${m.cls}">${m.glyph}</span>`;
}
function dayLabel(){return "第"+["一","二","三","四","五","六","七"][(phoneDay||1)-1]+"天";}

function showPhoneHome(){
  leavePlatform();
  clearInterval(threadsTimer); threadsTimer=null;
  $("phoneHome").hidden=false;
  $("platformTabs").hidden=true;
  $("threadsFeed").hidden=true;
  $("threadsLogo").textContent="@";
  $("threadsTitle").textContent="手機桌面";
  $("threadsSub").textContent=dayLabel()+"・點一個 App 看看";
  $("threadsFoot").textContent="";
  document.querySelector("#phoneHome .homeHint").innerHTML=
    "點一個 App 看看。<br>紅色數字是沒看的訊息。";
  const grid=$("appGrid"); grid.innerHTML="";
  PLATFORMS.forEach(pf=>{
    const n=unread[pf]||0;
    const b=document.createElement("button"); b.type="button"; b.className="appIcon";
    b.setAttribute("aria-label","打開"+pf+(n?"，未讀 "+n+" 則":""));
    b.innerHTML=appGlyphHTML(pf)+`<span>${pf}</span>`+
      (n?`<span class="appBadge${n>=20?" hot":""}" aria-hidden="true">${badgeText(n)}</span>`:"");
    b.addEventListener("click",()=>openPlatform(pf));
    grid.appendChild(b);
  });
}

function openPlatform(pf){
  leavePlatform();
  seenPlatforms.add(pf);
  currentPlatform=pf;
  platformEnterName=pf; platformEnterAt=performance.now();
  if(S&&S.log){
    S.log.platformVisits[pf]=(S.log.platformVisits[pf]||0)+1;
    if(S.ctx){S.ctx.phoneOpened=true;
      if(!S.ctx.platforms.includes(pf))S.ctx.platforms.push(pf);}
  }
  unread[pf]=0;
  const m=PLATFORM_META[pf];
  $("phoneHome").hidden=true;
  $("platformTabs").hidden=false;
  $("threadsFeed").hidden=false;
  $("threadsLogo").textContent=m.logo;
  $("threadsTitle").textContent=pf;
  $("threadsSub").textContent=dayLabel()+"・"+m.desc;
  $("threadsFoot").textContent=m.foot;
  const tabs=$("platformTabs"); tabs.innerHTML="";
  const back=document.createElement("button"); back.type="button"; back.className="homeBack";
  back.textContent="‹ 桌面";
  back.addEventListener("click",showPhoneHome);
  tabs.appendChild(back);
  PLATFORMS.forEach(p=>{
    const b=document.createElement("button"); b.type="button";
    b.className="miniApp"+(p===pf?" on":"");
    b.setAttribute("aria-label","切換到"+p+((unread[p]||0)?"，未讀 "+unread[p]+" 則":""));
    b.innerHTML=appGlyphHTML(p)+`<span>${p}</span>`+
      ((unread[p]||0)?`<span class="miniBadge" aria-hidden="true">${badgeText(unread[p])}</span>`:"");
    b.addEventListener("click",()=>openPlatform(p));
    tabs.appendChild(b);
  });
  renderPlatform(pf);
}

function showPhoneCheck(platform,day,onClose){
  if(S&&S.log){S.log.phoneOpens++;
    if(S.ctx)S.ctx.phoneOpened=true;}
  threadsOnClose=onClose||null;
  eventPlatform=platform||eventPlatform;
  currentPlatform=eventPlatform;
  phoneDay=day||S.threadsDay||1;
  $("threadsOverlay").hidden=false;
  showPhoneHome();
  $("threadsClose").focus();
  react(S.lastKind||"mid");
}

function closePhoneCheck(){
  leavePlatform();
  $("threadsOverlay").hidden=true;
  clearInterval(threadsTimer); threadsTimer=null;
  const fn=threadsOnClose; threadsOnClose=null;
  if(fn)fn();
}

$("threadsClose").addEventListener("click",closePhoneCheck);
$("threadsBtn").addEventListener("click",()=>{
  if(!S||!$("introOverlay").hidden)return;
  showPhoneCheck(eventPlatform,S.threadsDay||1,null);
});
$("phoneBtn").addEventListener("click",()=>{
  if(!S||!$("introOverlay").hidden)return;
  showPhoneCheck(eventPlatform,S.threadsDay||1,()=>{
    if(walkTarget)walkEnabled=true;
  });
});
