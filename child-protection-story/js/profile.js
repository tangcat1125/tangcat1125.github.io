"use strict";

/* ---------- 個人資料頁 ---------- */
let profileOpen=false, pfState=null;
const pfFound=new Map(), pfCompleted=new Set(), pfFollowing=new Set(), pfBlocked=new Set();
function resetProfiles(){pfFound.clear();pfCompleted.clear();pfFollowing.clear();pfBlocked.clear();}

function pfFoundSet(handle){
  if(!pfFound.has(handle))pfFound.set(handle,new Set());
  return pfFound.get(handle);
}
function pfClueTotal(d){return Object.keys(d.clues).length;}
function pfUpdateHunt(){
  const done=$("pfDoneBtn");
  done.disabled=false;
  done.textContent="回到上一頁";
  $("pfBack").disabled=false;
}
function hidePfSheet(){$("pfSheet").hidden=true;$("pfSheet").innerHTML="";}

function showPfSheet(opt){
  const sh=$("pfSheet");
  sh.className=opt.kind==="safe"?"safe":"";
  sh.innerHTML="";
  const tag=document.createElement("span"); tag.className="pfSheetTag";
  tag.textContent=opt.tag||"看一看"; sh.appendChild(tag);
  const title=document.createElement("div"); title.className="pfSheetTitle";
  title.textContent=opt.title||""; sh.appendChild(title);
  if(opt.text){
    const t=document.createElement("p"); t.className="pfSheetText"; t.textContent=opt.text; sh.appendChild(t);
  }
  if(opt.extra)sh.appendChild(opt.extra);
  const btns=document.createElement("div"); btns.className="pfSheetBtns";
  (opt.buttons||[{label:"知道了",cls:"primary"}]).forEach(b=>{
    const btn=document.createElement("button"); btn.type="button";
    btn.textContent=b.label; if(b.cls)btn.className=b.cls;
    btn.addEventListener("click",()=>{if(b.fn)b.fn();else hidePfSheet();});
    btns.appendChild(btn);
  });
  sh.appendChild(btns);
  sh.hidden=false; sh.scrollTop=0;
}

function pfFieldText(id){
  const d=pfState.data;
  if(id==="joined"){const m=d.meta.find(x=>x[2]==="joined");return m?m[1]:"看不到";}
  if(id==="ratio"||id==="lockedStats")
    return "發文 "+d.stats.posts+"・好友 "+d.stats.friends+"\n追蹤者 "+d.stats.followers+"・追蹤中 "+d.stats.following;
  if(id==="mutual")return d.mutual.text.replace(/<[^>]+>/g,"");
  if(id==="avatar")return d.name+" "+d.handle;
  if(id==="bait"||id==="secret")return d.bio+(d.link?"\n"+d.link:"");
  if(id==="admin"){const m=d.meta.find(x=>x[2]==="admin");return m?m[1]:"";}
  if(id==="lockedPosts")return "貼文鎖住了，看不到。";
  if(d.posts&&d.posts.length)
    return d.posts.map(post=>"・"+post[1]+"（"+post[2]+"）").join("\n");
  return "沒有貼文。";
}

function pfRevealClue(id,extra){
  const d=pfState.data;
  if(!d.clues[id]&&!PF_FIELD_LABEL[id])return false;
  const found=pfFoundSet(d.handle);
  found.add(id);
  if(pfState.view&&!pfState.view.fields.includes(id))pfState.view.fields.push(id);
  if(S&&S.ctx){S.ctx.profileChecked=true;
    S.ctx.profileFields=Math.max(S.ctx.profileFields||0,found.size);}
  document.querySelectorAll('#pfScroll [data-clue="'+id+'"]').forEach(el=>el.classList.add("clueFound"));
  showPfSheet({tag:"個人資料",kind:"safe",title:PF_FIELD_LABEL[id]||"資料",
    text:pfFieldText(id),extra:extra||null});
  return true;
}

function pfInfo(title,text,extra){
  showPfSheet({tag:"個人資料",kind:"safe",title:title,text:text,extra:extra||null});
}

function renderPfGrid(){
  const d=pfState.data, grid=$("pfGrid");
  grid.innerHTML="";
  if(pfState.tab==="tagged"&&(d.danger||d.locked)){
    grid.innerHTML='<div class="pfGridEmpty">沒有被標記的貼文。</div>';
    return;
  }
  if(d.locked){
    for(let i=0;i<(d.lockedTiles||6);i++){
      const t=document.createElement("button"); t.type="button";
      t.className="pfTile pfTileEmpty"; t.dataset.clue="lockedPosts";
      t.setAttribute("aria-label","鎖住的貼文");
      t.innerHTML="<span>鎖住<br>看不到貼文</span>";
      t.addEventListener("click",()=>pfRevealClue("lockedPosts"));
      grid.appendChild(t);
    }
  }else{
    const posts=pfState.tab==="tagged"?d.posts.slice(0,1):d.posts;
    posts.forEach(post=>{
      const [scene,caption,date,likes,comments,clueId]=post;
      const t=document.createElement("button"); t.type="button"; t.className="pfTile";
      if(clueId)t.dataset.clue=clueId;
      t.setAttribute("aria-label","貼文："+caption+"，點一點看內容");
      t.appendChild(makePixelArt(scene,false));
      const st=document.createElement("span"); st.className="pfTileStats";
      st.textContent="♥ "+likes+"・留言 "+comments;
      t.appendChild(st);
      if(pfState.tab==="video"){
        const pl=document.createElement("span"); pl.className="pfTilePlay"; pl.textContent="▶";
        t.appendChild(pl);
      }
      t.addEventListener("click",()=>{
        const extra=document.createElement("div");
        const media=document.createElement("div"); media.className="pfDetailMedia";
        media.appendChild(makePixelArt(scene,false)); extra.appendChild(media);
        const meta=document.createElement("div"); meta.className="pfDetailMeta";
        meta.innerHTML="<span class='heart'>♥</span> "+likes+"・留言 "+comments+"・"+date+
          "<br>"+caption;
        extra.appendChild(meta);
        if(clueId&&d.clues[clueId])pfRevealClue(clueId,extra);
        else pfInfo(d.name+"的貼文",caption+"\n"+date,extra);
      });
      grid.appendChild(t);
    });
    if(d.emptyTile&&pfState.tab==="posts"){
      const t=document.createElement("button"); t.type="button";
      t.className="pfTile pfTileEmpty"; t.dataset.clue="nodaily";
      t.setAttribute("aria-label","貼文");
      t.innerHTML="<span>"+d.emptyTile+"</span>";
      t.addEventListener("click",()=>pfRevealClue("nodaily"));
      grid.appendChild(t);
    }
  }
  pfFoundSet(d.handle).forEach(id=>{
    grid.querySelectorAll('[data-clue="'+id+'"]').forEach(el=>el.classList.add("clueFound"));
  });
}

function pfRecordAction(action){
  const r=currentRunNodes();
  if(S&&S.log)S.log.profileActions.push({handle:pfState.data.handle,action:action,
    day:S.idx<r.length?r[S.idx].day:7,nodeId:S.ctx?S.ctx.nodeId:null});
}

function pfBlockSheet(){
  const d=pfState.data, blocked=pfBlocked.has(d.handle);
  showPfSheet({tag:"更多選項",kind:"safe",title:d.name+" "+d.handle,
    text:"",
    buttons:[
      {label:"截圖",fn:()=>{pfRecordAction("截圖");pfInfo("截圖","已截圖。");}},
      {label:blocked?"已經封鎖這個帳號":"封鎖這個帳號",cls:"danger",fn:()=>{
        pfBlocked.add(d.handle); pfRecordAction("封鎖"); pfSyncActionBtns();
        pfInfo("封鎖","已封鎖這個帳號。");}},
      {label:"檢舉這個帳號",cls:"danger",fn:()=>{
        pfRecordAction("檢舉");pfInfo("檢舉","檢舉已送出。");}},
      {label:"取消",cls:"primary"}]});
}

function pfSyncActionBtns(){
  const d=pfState.data;
  const fb=$("pfFollowBtn"), bb=$("pfBlockBtn");
  if(!fb||!bb)return;
  const following=pfFollowing.has(d.handle), blocked=pfBlocked.has(d.handle);
  fb.textContent=blocked?"已封鎖":following?"追蹤中 ✓":"追蹤";
  fb.classList.toggle("following",following||blocked);
  bb.textContent=blocked?"已封鎖 ✓":"封鎖／檢舉";
  bb.classList.toggle("blocked",blocked);
}

function openProfile(handle,opts){
  opts=opts||{};
  const d=profileData(handle);
  const r=currentRunNodes();
  const view={handle:d.handle,name:d.name,day:S&&S.idx<r.length?r[S.idx].day:7,
    nodeId:S&&S.ctx?S.ctx.nodeId:null,fields:[],dwellSec:0};
  if(S&&S.log)S.log.profileViews.push(view);
  if(S&&S.ctx){S.ctx.profileChecked=true;
    if(!S.ctx.profileHandles.includes(d.handle))S.ctx.profileHandles.push(d.handle);}
  pfState={data:d,onDone:opts.onDone||null,tab:"posts",view:view,openedAt:performance.now()};
  profileOpen=true;
  hidePfSheet();
  $("pfTopHandle").textContent=d.handle;
  $("pfTopSub").textContent="個人資料";
  const labels=d.statsLabels||{posts:"發文",friends:"好友",followers:"追蹤者",following:"追蹤中"};
  const scroll=$("pfScroll");
  scroll.className="";
  scroll.innerHTML=`
  <div class="pfCover" data-cover></div>
  <div class="pfHead">
    <div class="pfAvatarRow">
      <button type="button" class="pfAvatar" id="pfAvatarBtn" aria-label="頭貼，點一點看一看">
        <span class="pfAvatarInner" data-avatar></span>
      </button>
      <div class="pfStats">
        <button type="button" class="pfStat" data-stat="posts"><b>${d.stats.posts}</b><span>${labels.posts}</span></button>
        <button type="button" class="pfStat" data-stat="friends"><b>${d.stats.friends}</b><span>${labels.friends}</span></button>
        <button type="button" class="pfStat" data-stat="followers"><b>${d.stats.followers}</b><span>${labels.followers}</span></button>
        <button type="button" class="pfStat" data-stat="following"><b>${d.stats.following}</b><span>${labels.following}</span></button>
      </div>
    </div>
    <div class="pfName">${d.name}</div>
    <div class="pfHandleLine">${d.handle}</div>
    <div class="pfBio" id="pfBio"></div>
    ${d.link?'<button type="button" class="pfMetaRow pfLinkLine" id="pfLinkBtn">↗ '+d.link+'</button>':""}
    <div class="pfMeta" id="pfMeta"></div>
    <button type="button" class="pfMutual" id="pfMutualBtn" aria-label="共同好友，點一點看名單">
      <span class="pfMutualFaces">${d.mutual.faces.map(f=>'<i style="background:'+f[1]+'">'+f[0]+'</i>').join("")}</span>
      <span class="pfMutualText">${d.mutual.text}</span>
    </button>
    <div class="pfActions">
      <button type="button" id="pfFollowBtn">追蹤</button>
      <button type="button" id="pfMsgBtn">訊息</button>
      <button type="button" id="pfBlockBtn">封鎖／檢舉</button>
    </div>
  </div>
  <div class="pfStories" id="pfStories"></div>
  <div class="pfTabs" role="tablist">
    <button type="button" class="pfTab on" data-tab="posts">▦ 貼文</button>
    <button type="button" class="pfTab" data-tab="video">▶ 影片</button>
    <button type="button" class="pfTab" data-tab="tagged">◎ 標記</button>
  </div>
  <div class="pfGrid" id="pfGrid"></div>`;
  const cover=scroll.querySelector("[data-cover]");
  cover.appendChild(makePixelArt(d.cover,false));
  const coverTag=document.createElement("span"); coverTag.className="pfCoverTag";
  coverTag.textContent=""; coverTag.hidden=true;
  cover.appendChild(coverTag);
  scroll.querySelector("[data-avatar]").appendChild(makePixelArt(d.avatar,true));
  const bio=$("pfBio"); bio.textContent=d.bio;
  if(d.bioClue){bio.dataset.clue=d.bioClue;bio.style.cursor="pointer";
    bio.setAttribute("role","button");bio.setAttribute("tabindex","0");
    bio.addEventListener("click",()=>pfRevealClue(d.bioClue));}
  const linkBtn=$("pfLinkBtn");
  if(linkBtn){
    if(d.linkClue)linkBtn.dataset.clue=d.linkClue;
    linkBtn.addEventListener("click",()=>{
      if(d.linkClue)pfRevealClue(d.linkClue);
      else pfInfo("連結",d.link);
    });
  }
  const metaBox=$("pfMeta");
  d.meta.forEach(([icon,text,clueId])=>{
    const row=document.createElement(clueId?"button":"div");
    row.className="pfMetaRow"; if(clueId){row.type="button";row.dataset.clue=clueId;}
    row.innerHTML='<span class="pfMetaIcon">'+icon+'</span><span>'+text+'</span>';
    if(clueId)row.addEventListener("click",()=>pfRevealClue(clueId));
    metaBox.appendChild(row);
  });
  const avatarBtn=$("pfAvatarBtn");
  if(d.clues.avatar)avatarBtn.dataset.clue="avatar";
  avatarBtn.addEventListener("click",()=>{
    if(d.clues.avatar)return pfRevealClue("avatar");
    const extra=document.createElement("div"); extra.className="pfDetailMedia";
    extra.appendChild(makePixelArt(d.avatar,true));
    pfInfo(d.name+"的頭貼",d.handle,extra);
  });
  scroll.querySelectorAll("[data-stat]").forEach(btn=>{
    const key=btn.dataset.stat;
    let clueId=null;
    if(key==="following"&&d.clues.ratio)clueId="ratio";
    if(key==="posts"&&d.postsClue)clueId=d.postsClue;
    if(d.statsClue&&key!=="posts")clueId=d.statsClue;
    if(clueId)btn.dataset.clue=clueId;
    btn.addEventListener("click",()=>{
      if(clueId&&d.clues[clueId])return pfRevealClue(clueId);
      const info={posts:"發文 "+d.stats.posts+" 篇。",
        friends:"好友 "+d.stats.friends+" 人。",
        followers:"追蹤者 "+d.stats.followers+" 人。",
        following:"追蹤中 "+d.stats.following+" 人。"};
      pfInfo(labels[key],info[key]);
    });
  });
  const mutualBtn=$("pfMutualBtn");
  if(d.clues.mutual)mutualBtn.dataset.clue="mutual";
  mutualBtn.addEventListener("click",()=>{
    const extra=document.createElement("div"); extra.className="pfMutualList";
    d.mutual.list.forEach(([n,note,color])=>{
      const item=document.createElement("div"); item.className="pfMutualItem";
      item.innerHTML='<i style="background:'+color+'">'+n.slice(0,1)+'</i><span>'+n+
        '<small>'+note+'</small></span>';
      extra.appendChild(item);
    });
    if(d.clues.mutual)pfRevealClue("mutual",extra);
    else pfInfo("共同好友",d.mutual.text.replace(/<[^>]+>/g,""),extra);
  });
  $("pfFollowBtn").addEventListener("click",()=>{
    if(pfBlocked.has(d.handle))return pfInfo("封鎖","已封鎖這個帳號。");
    if(pfFollowing.has(d.handle)){pfFollowing.delete(d.handle);pfRecordAction("取消追蹤");}
    else{pfFollowing.add(d.handle);pfRecordAction("追蹤");}
    pfSyncActionBtns();
  });
  $("pfMsgBtn").addEventListener("click",()=>{
    if(pfBlocked.has(d.handle))return pfInfo("封鎖","已封鎖這個帳號。");
    pfRecordAction("點開訊息");
    pfInfo("訊息",d.name+" "+d.handle);
  });
  $("pfBlockBtn").addEventListener("click",pfBlockSheet);
  const stories=$("pfStories");
  d.stories.forEach(([label,scene,time])=>{
    const b=document.createElement("button"); b.type="button"; b.className="pfStory";
    b.setAttribute("aria-label","限時動態："+label);
    const ring=document.createElement("span"); ring.className="pfStoryRing";
    const img=document.createElement("span"); img.className="pfStoryImg";
    img.appendChild(makePixelArt(scene,true)); ring.appendChild(img);
    b.appendChild(ring);
    const lab=document.createElement("span"); lab.textContent=label; b.appendChild(lab);
    b.addEventListener("click",()=>{
      const extra=document.createElement("div"); extra.className="pfDetailMedia";
      extra.appendChild(makePixelArt(scene,true));
      pfInfo("限時動態・"+label,time,extra);
    });
    stories.appendChild(b);
  });
  scroll.querySelectorAll(".pfTab").forEach(tab=>{
    tab.addEventListener("click",()=>{
      pfState.tab=tab.dataset.tab;
      scroll.querySelectorAll(".pfTab").forEach(t=>t.classList.toggle("on",t===tab));
      renderPfGrid();
    });
  });
  renderPfGrid();
  pfFoundSet(d.handle).forEach(id=>{
    scroll.querySelectorAll('[data-clue="'+id+'"]').forEach(el=>el.classList.add("clueFound"));
  });
  pfSyncActionBtns();
  pfUpdateHunt();
  scroll.scrollTop=0;
  $("profileOverlay").hidden=false;
  $("pfDoneBtn").focus();
}

function closeProfile(){
  if(!pfState)return;
  if(pfState.view)pfState.view.dwellSec=
    Math.round((performance.now()-pfState.openedAt)/100)/10;
  const onDone=pfState.onDone;
  pfState=null; profileOpen=false;
  $("profileOverlay").hidden=true; hidePfSheet();
  if(onDone)onDone();
}
$("pfBack").addEventListener("click",closeProfile);
$("pfDoneBtn").addEventListener("click",closeProfile);
$("pfMenuBtn").addEventListener("click",()=>{if(pfState)pfBlockSheet();});

function addProfileCard(node){
  const handle=PROFILE_NODE[node.id];
  if(!handle||S.profileCardNode===node.id)return;
  S.profileCardNode=node.id;
  const d=profileData(handle);
  const card=document.createElement("button"); card.type="button";
  card.className="profileCard";
  card.setAttribute("aria-label","點開"+d.name+"的個人資料");
  const av=document.createElement("span"); av.className="pcAvatar";
  av.appendChild(makePixelArt(d.avatar,true));
  const body=document.createElement("span"); body.className="pcBody";
  const name=document.createElement("span"); name.className="pcName";
  name.textContent=d.name+" "+handle;
  const sub=document.createElement("span"); sub.className="pcSub";
  sub.textContent="個人資料";
  body.appendChild(name); body.appendChild(document.createElement("br")); body.appendChild(sub);
  const go=document.createElement("span"); go.className="pcGo"; go.textContent="看資料 ›";
  card.appendChild(av); card.appendChild(body); card.appendChild(go);
  card.addEventListener("click",()=>openProfile(handle));
  $("chat").appendChild(card); scrollChat();
}
