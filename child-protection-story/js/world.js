"use strict";

/* ---------- 橫向捲軸場景、角色走路、人群輪替與關卡轉場 ---------- */
let heroX=180, facing=1, walkEnabled=false, walkTarget=null, autoWalk=false;
let currentLevel=-1, currentScene="road", sceneAnchors=[];
let otherX=OTHER_GATE_X, otherFacing=-1, otherVisible=false;
let dialogueOpponent=null, upcomingOpponent=null;
const npcFacing={};
const keys={left:false,right:false};

function el(cls,parent,css,text){
  const d=document.createElement("div"); d.className=cls;
  if(css)d.style.cssText=css; if(text!=null)d.textContent=text;
  parent.appendChild(d); return d;
}

function zone(x,w,label){
  const z=el("zone",$("track"),`left:${x}px;width:${w}px`);
  if(label)el("zoneSign",z,"",label);
  return z;
}

function sceneBackground(t,key){
  let z;
  if(key==="road"){
    z=zone(0,1600,"上學路上");
    el("blk",z,"left:60px;bottom:0;width:380px;height:78%;background:#f6e3c5",null);
    el("blk",z,"left:40px;bottom:78%;width:420px;height:34px;background:#c75146",null);
    el("win2",z,"left:110px;bottom:46%;width:90px;height:90px",null);
    el("win2",z,"left:280px;bottom:46%;width:90px;height:90px",null);
    el("door2",z,"left:205px;bottom:0;width:82px;height:44%",null);
    el("sign2",z,"left:150px;bottom:62%;width:110px;height:40px;background:#0e7c86;font-size:16px","住家");
    el("blk",z,"left:540px;bottom:0;width:360px;height:72%;background:#d9c7a7",null);
    el("sign2",z,"left:600px;bottom:56%;width:130px;height:50px;background:#f4a261;font-size:20px","早餐店");
    el("awning2",z,"left:560px;bottom:42%;width:320px;height:28px",null);
    el("win2",z,"left:600px;bottom:10%;width:110px;height:26%",null);
    el("win2",z,"left:750px;bottom:10%;width:110px;height:26%",null);
    el("blk",z,"left:990px;bottom:0;width:470px;height:84%;background:#eaf6fb",null);
    el("sign2",z,"left:1060px;bottom:64%;width:150px;height:54px;background:#e63946;font-size:24px","飲料店");
    el("sign2",z,"left:1260px;bottom:64%;width:150px;height:54px;background:#118ab2;font-size:24px","文具店");
    el("awning2",z,"left:1010px;bottom:50%;width:430px;height:30px",null);
    [1030,1180,1330,1430].forEach(x=>el("column2",z,`left:${x}px;bottom:0;width:28px;height:50%`,null));
    el("win2",z,"left:1080px;bottom:12%;width:120px;height:28%",null);
    el("win2",z,"left:1280px;bottom:12%;width:120px;height:28%",null);
    el("tree2",z,"left:480px;bottom:0;height:110px",null);
    el("tree2",z,"left:930px;bottom:0;height:110px",null);
  }else if(key==="store"||key==="storeHome"){
    z=zone(0,1600,key==="store"?"超商騎樓":"超商騎樓・回家路上");
    el("blk",z,"left:40px;bottom:0;width:700px;height:86%;background:#d9c7a7",null);
    el("sign2",z,"left:90px;bottom:66%;width:150px;height:54px;background:#e63946;font-size:22px","飲料店");
    el("sign2",z,"left:300px;bottom:66%;width:150px;height:54px;background:#118ab2;font-size:22px","文具店");
    el("sign2",z,"left:510px;bottom:66%;width:130px;height:54px;background:#f4a261;font-size:22px","早餐");
    el("awning2",z,"left:60px;bottom:52%;width:660px;height:30px",null);
    [90,260,430,600,700].forEach(x=>el("column2",z,`left:${x}px;bottom:0;width:30px;height:52%`,null));
    el("win2",z,"left:140px;bottom:14%;width:130px;height:30%",null);
    el("win2",z,"left:360px;bottom:14%;width:130px;height:30%",null);
    el("win2",z,"left:560px;bottom:14%;width:120px;height:30%",null);
    el("blk",z,"left:820px;bottom:0;width:700px;height:82%;background:#eaf6fb",null);
    el("sign2",z,"left:820px;bottom:82%;width:700px;height:58px;background:#06a77d;font-size:32px","貓貓超商");
    el("shelf2",z,"left:870px;bottom:12%;width:140px;height:44%",null);
    el("shelf2",z,"left:1060px;bottom:12%;width:140px;height:44%",null);
    el("win2",z,"left:1300px;bottom:12%;width:160px;height:52%",null);
    el("sign2",z,"left:870px;bottom:62%;width:170px;height:42px;background:#ffb703;color:#5b3a00;font-size:17px","免費禮物？");
  }else if(key==="gate"||key==="gateOut"||key==="gateMorning"){
    z=zone(0,1600,key==="gateOut"?"學校門口・放學":"學校門口");
    el("blk",z,"left:40px;bottom:0;width:620px;height:88%;background:#f4e3c1",null);
    el("blk",z,"left:20px;bottom:88%;width:660px;height:34px;background:#c75146",null);
    [100,260,420].forEach(x=>{
      el("win2",z,`left:${x}px;bottom:58%;width:100px;height:20%`,null);
      el("win2",z,`left:${x}px;bottom:28%;width:100px;height:20%`,null);
    });
    el("door2",z,"left:300px;bottom:0;width:90px;height:36%",null);
    el("column2",z,"left:820px;bottom:0;width:48px;height:74%",null);
    el("column2",z,"left:1230px;bottom:0;width:48px;height:74%",null);
    el("sign2",z,"left:800px;bottom:74%;width:500px;height:58px;background:#0e7c86;font-size:30px","小鎮國小");
    el("blk",z,"left:868px;bottom:18%;width:362px;height:12px;background:#90a4ae",null);
    el("blk",z,"left:868px;bottom:6%;width:362px;height:12px;background:#90a4ae",null);
    if(key==="gateOut")
      el("sign2",z,"left:880px;bottom:44%;width:340px;height:46px;background:#ffb703;color:#5b3a00;font-size:20px","放學了・慢慢走");
    el("tree2",z,"left:1400px;bottom:0;height:130px",null);
    el("tree2",z,"left:700px;bottom:0;height:110px",null);
  }else if(key==="classroom"){
    z=zone(0,1600,null);
    el("blk",z,"left:0;bottom:0;width:1600px;height:100%;background:#f4e3c1",null);
    el("sign2",z,"left:60px;bottom:78%;width:150px;height:48px;background:#0e7c86;font-size:22px","教室");
    el("blk",z,"left:480px;bottom:46%;width:640px;height:38%;background:#14532d",null);
    el("sign2",z,"left:540px;bottom:60%;width:520px;height:48px;background:transparent;border:none;box-shadow:none;font-size:24px","國語・數學・社會");
    el("win2",z,"left:90px;bottom:42%;width:150px;height:34%",null);
    el("win2",z,"left:1240px;bottom:42%;width:150px;height:34%",null);
    el("shelf2",z,"left:90px;bottom:8%;width:130px;height:30%",null);
    el("door2",z,"left:1430px;bottom:0;width:90px;height:52%",null);
    el("sign2",z,"left:1240px;bottom:78%;width:150px;height:44px;background:#f4a261;font-size:17px","公佈欄");
    [300,620,940,1240].forEach(x=>
      el("blk",z,`left:${x}px;bottom:4%;width:190px;height:13%;background:#b08968`,null));
  }else if(key==="homeNight"){
    z=zone(0,1600,null);
    el("blk",z,"left:0;bottom:0;width:1600px;height:100%;background:#7a6a9e",null);
    el("column2",z,"left:540px;bottom:0;width:26px;height:100%",null);
    el("column2",z,"left:1060px;bottom:0;width:26px;height:100%",null);
    el("sign2",z,"left:70px;bottom:78%;width:140px;height:46px;background:#0e7c86;font-size:22px","客廳");
    el("win2",z,"left:300px;bottom:56%;width:150px;height:30%;background:#1d2a5e",null);
    el("blk",z,"left:390px;bottom:72%;width:36px;height:36px;background:#ffe082;border-radius:50%",null);
    el("blk",z,"left:80px;bottom:16%;width:340px;height:20%;background:#5b8db8",null);
    el("blk",z,"left:80px;bottom:6%;width:340px;height:12%;background:#4a76a0",null);
    el("sign2",z,"left:130px;bottom:40%;width:240px;height:40px;background:#118ab2;font-size:16px","全家福照片牆");
    el("sign2",z,"left:730px;bottom:82%;width:140px;height:46px;background:#6a040f;font-size:22px","電視");
    el("blk",z,"left:620px;bottom:38%;width:380px;height:36%;background:#101418",null);
    el("blk",z,"left:640px;bottom:42%;width:340px;height:28%;background:#29b6f6",null);
    el("sign2",z,"left:700px;bottom:50%;width:220px;height:42px;background:transparent;border:none;box-shadow:none;font-size:18px","晚間新聞");
    el("blk",z,"left:660px;bottom:24%;width:300px;height:10%;background:#4a3a2e",null);
    el("sign2",z,"left:1140px;bottom:78%;width:140px;height:46px;background:#9b5de5;font-size:22px","臥室");
    el("blk",z,"left:1110px;bottom:8%;width:300px;height:16%;background:#ef476f",null);
    el("blk",z,"left:1125px;bottom:20%;width:90px;height:10%;background:#ffffff",null);
    el("blk",z,"left:1440px;bottom:10%;width:130px;height:26%;background:#8a5a3b",null);
    el("blk",z,"left:1485px;bottom:38%;width:40px;height:40px;background:#ffd60a",null);
    el("sign2",z,"left:1330px;bottom:52%;width:190px;height:40px;background:#2a9d5c;font-size:16px","書桌・手機充電");
  }
}

function buildScene(key){
  currentScene=key;
  $("world").dataset.scene=key;
  const t=$("track"); t.innerHTML="";
  el("groundBand",t,"");
  sceneBackground(t,key);
  const cast=SCENE_CAST[key]||SCENE_CAST.road;
  const cloth=["#ef476f","#ffd166","#06d6a0","#118ab2"];
  const hair=["#20303c","#5a3421","#8a5a3b","#2d1b3d"];
  (cast.minis||[]).forEach((x,i)=>{
    const d=el("mini",t,`left:${x}px;bottom:calc(var(--feet) - 2px)`);
    d.style.setProperty("--wd",(6+i)+"s"); d.style.setProperty("--wx",((i%2?-1:1)*40)+"px");
    d.style.setProperty("--md",i%2?-1:1);
    d.style.setProperty("--cloth",cloth[i%4]); d.style.setProperty("--hair",hair[i%4]);
    d.innerHTML='<i class="mh"></i><i class="mb"></i><i class="ml l"></i><i class="ml r"></i>';
  });
  const mk=(id,x,cls)=>{const w=el(cls||"npcWrap",t,`left:${x}px`);w.id=id;return w;};
  sceneAnchors=[];
  (cast.fixed||[]).forEach(([id,x])=>{mk(id,x);sceneAnchors.push([id,x]);});
  mk("strangerWrap",760);
  mk("otherWrap",otherX,""); mk("heroWrap",heroX,"");
  $("strangerWrap").style.display="none";
  $("otherWrap").style.display="none"; otherVisible=false;
  buildCrowd(t,cast.crowd,cast.dog);
  (cast.fixed||[]).forEach(([id,x,charKey,name,expr,scale])=>{
    if(charKey==="mate")return;
    putChar(id,charKey,name,expr,scale);
  });
  syncPositions();
}

function unreadTotal(){
  try{return Object.values(unread).reduce((a,b)=>a+b,0);}catch(e){return 0;}
}

let sleepCb=null;
function switchSceneNow(sceneKey){
  closeDialogue();
  buildScene(sceneKey);
  heroX=180; facing=1; dialogueOpponent=null; upcomingOpponent=null;
  if(S)setCast("neutral");
  syncPositions();
}

/* 所有場景走完（到晚上家裡結束後）睡覺時，呈現六維玩家星芒圖 */
function showSleepStarburst(finishedDay,nextDay,cb){
  closeDialogue();
  $("sleepTitle").textContent="晚安・今晚的守護星芒圖";
  $("sleepSub").textContent="走完所有場景回到家了。睡覺前，看看你這一路的六維守護星芒圖。";
  $("sleepStarburst").innerHTML=buildStarburstSVG(computePlayerStarburst(),false);
  let carry="好好睡一覺，明天繼續面對新的挑戰。";
  if(S){
    if(S.causal&&S.causal.yellowInstalled)carry="你之前裝了黃菓 App，睡覺時手機還在微微發燙……";
    else if(S.causal&&S.causal.redShortHooked)carry="紅菓那支破萬讚短影片還在你腦海裡打轉……";
    else if(S.secrecy)carry="你還背著同學的秘密，晚上有點睡不好。";
    else if(S.learnedAdult)carry="你已經學會找信任的大人，今晚睡得安心多了。";
    else if(donkeyLevel()>0)carry="耳朵還長著（"+DONKEY_NAMES[donkeyLevel()]+"）。明天記得找大人幫忙，就能恢復。";
  }
  $("sleepCarry").textContent=carry;
  $("sleepBtn").textContent="睡一覺，迎接明天早上 →";
  sleepCb=cb;
  walkEnabled=false;
  $("sleepOverlay").hidden=false;
}
$("sleepBtn").addEventListener("click",()=>{
  $("sleepOverlay").hidden=true;
  const cb=sleepCb; sleepCb=null;
  if(cb)cb();
});

function enterScene(opts,cb){
  switchSceneNow(opts.scene);
  if(cb)cb();
}
function enterLevel(idx,cb){
  currentLevel=idx;
  switchSceneNow(LEVELS[idx].key);
  if(cb)cb();
}

let crowdState=[], activeCrowd=[], lastCastKey="";
function buildCrowd(t,castList,dogX){
  crowdState=[];
  const byId={}; CROWD.forEach(c=>byId[c[0]]=c);
  (castList||[]).forEach(([id,x],i)=>{
    const def=byId[id]; if(!def)return;
    const [,key,name,,range,speed,expr,scale,,cls,lines]=def;
    const w=el("crowdWrap "+cls,t,`left:${x-56}px`);
    w.id=id;
    const bubble=el("crowdBubble",w,"",lines[0]);
    const ch=makeChar(key,expr,scale,0);
    w.appendChild(ch);
    const tag=document.createElement("span"); tag.className="nameTag"; tag.textContent=name; w.appendChild(tag);
    crowdState.push({el:w,char:ch,bubble,lines,x,home:x,cls,
      range:Math.round(range*0.6),speed,dir:i%2?1:-1,phase:i*1.37});
  });
  if(dogX){
    const dog=el("dogWrap",t,`left:${dogX-36}px`);
    dog.id="dogWrap";
    dog.innerHTML='<i class="dogTail"></i><i class="dogBody"></i><i class="dogHead"></i>'+
      '<i class="dogLeg" style="left:14px"></i><i class="dogLeg" style="left:38px"></i>';
    crowdState.push({el:dog,char:null,bubble:null,lines:[],x:dogX,home:dogX,cls:"",
      range:42,speed:30,dir:1,phase:0,dog:true});
  }
  lastCastKey="";
  refreshCrowdCast();
}

function crowdHash(id,rot){
  let h=rot*97+13;
  for(let i=0;i<id.length;i++)h=(h*31+id.charCodeAt(i))>>>0;
  return ((h*2654435761)>>>0)/4294967296;
}

function refreshCrowdCast(){
  if(!crowdState.length)return;
  const viewW=$("world").clientWidth||900;
  const maxN=viewW>=1050?5:viewW>=620?4:3;
  const radius=Math.max(430,viewW*0.56);
  const spacing=viewW<620?205:235;
  const heroGap=viewW<620?140:165;
  const rot=Math.floor(performance.now()/11000);
  const forcedId=dialogueOpponent||upcomingOpponent;
  const anchors=sceneAnchors.map(([,x])=>x);
  if(otherVisible)anchors.push(otherX);
  const candidates=crowdState
    .filter(c=>Math.abs(c.x-heroX)<=radius||c.el.id===forcedId)
    .sort((a,b)=>{
      if(a.el.id===forcedId)return -1;
      if(b.el.id===forcedId)return 1;
      return crowdHash(a.el.id,rot)-crowdHash(b.el.id,rot);
    });
  const picked=[];
  let ghostCount=0, anchorNear=0;
  for(const c of candidates){
    const forced=c.el.id===forcedId;
    if(!forced){
      if(picked.length>=maxN)continue;
      if(Math.abs(c.x-heroX)<heroGap)continue;
      if(picked.some(p=>Math.abs(p.x-c.x)<spacing))continue;
      if(c.cls==="avatarGhost"&&ghostCount>=1)continue;
      if(anchors.some(x=>Math.abs(x-c.x)<150)&&anchorNear>=1)continue;
    }
    picked.push(c);
    if(c.cls==="avatarGhost")ghostCount++;
    if(anchors.some(x=>Math.abs(x-c.x)<150))anchorNear++;
  }
  activeCrowd=picked;
  crowdState.forEach(c=>{
    const off=!picked.includes(c);
    c.el.classList.toggle("crowdOff",off);
    if(off){c.el.classList.remove("walking"); if(c.bubble)c.bubble.classList.remove("show");}
  });
}
window.addEventListener("resize",()=>{lastCastKey="";});

let crowdBubbleSec=-1;
function updateCrowd(t,dt){
  if(paused)return;
  const castKey=Math.floor(t/11000)+"|"+Math.floor(heroX/200)+"|"+(dialogueOpponent||"")+"|"+(upcomingOpponent||"");
  if(castKey!==lastCastKey){lastCastKey=castKey;refreshCrowdCast();}
  crowdState.forEach(c=>{
    if(c.el.classList.contains("crowdOff"))return;
    if(c.range>0&&c.el.id!==dialogueOpponent){
      c.x+=c.dir*c.speed*dt;
      if(c.x>c.home+c.range){c.x=c.home+c.range;c.dir=-1;}
      if(c.x<c.home-c.range){c.x=c.home-c.range;c.dir=1;}
      c.el.style.left=(c.x-(c.dog?36:56))+"px";
      c.el.classList.add("walking");
      if(c.char)c.char.classList.toggle("faceRight",c.dir>0);
      if(c.dog)c.el.style.transform=c.dir>0?"scaleX(1)":"scaleX(-1)";
    }
  });
  const sec=Math.floor(t/3600);
  if(sec!==crowdBubbleSec){
    crowdBubbleSec=sec;
    let speaker=crowdState.find(c=>c.el.id===dialogueOpponent&&c.bubble)||null;
    if(!speaker){
      const talkers=activeCrowd.filter(c=>c.bubble&&c.lines.length);
      if(talkers.length)speaker=talkers[sec%talkers.length];
    }
    crowdState.forEach(c=>{
      if(!c.bubble)return;
      const show=c===speaker;
      c.bubble.classList.toggle("show",show);
      if(show&&c.el.id!==dialogueOpponent)
        c.bubble.textContent=c.lines[Math.floor(sec/3+c.phase)%c.lines.length];
    });
  }
}

function applyNodeCast(node){
  const cast=NODE_CAST[node.id];
  if(!cast)return;
  const [wrapId,key,name,expr]=cast;
  if(wrapId==="strangerWrap"){putChar(wrapId,key,name,expr,.94);return;}
  const w=$(wrapId); if(!w)return;
  const ch=w.querySelector(".char");
  if(ch){
    ch.className=ch.className.replace(/\bexpr-\w+/g,"").trim()+" expr-"+expr;
  }
  const bubble=w.querySelector(".crowdBubble");
  if(bubble){bubble.textContent=name+"在這裡。先想一想，再決定。";bubble.classList.add("show");}
  refreshCrowdCast();
}

function putChar(wrapId,key,name,expr,scale,donkey){
  const w=$(wrapId); if(!w)return; w.innerHTML="";
  const ch=makeChar(key,expr,scale,donkey||0);
  if(w.classList.contains("npcWrap"))ch.classList.toggle("faceRight",(npcFacing[wrapId]||-1)>0);
  w.appendChild(ch);
  const tag=document.createElement("span"); tag.className="nameTag"; tag.textContent=name; w.appendChild(tag);
}

let heroBubbleTimer=null;
function showHeroBubble(text){
  const hw=$("heroWrap"); if(!hw)return;
  let b=hw.querySelector(".heroBubble");
  if(!b){b=document.createElement("div");b.className="heroBubble";hw.appendChild(b);}
  const short=String(text||"").split("\n")[0];
  b.textContent=short;
  b.classList.add("show");
  clearTimeout(heroBubbleTimer);
  heroBubbleTimer=setTimeout(()=>{b.classList.remove("show");},6500);
}

function setCast(expr){
  if(!S)return;
  const h=HEROES[S.hero], mateKey=S.hero==="yu"?"azhe":"xiaoan", otherKey=S.hero==="yu"?"qing":"yu";
  putChar("heroWrap",S.hero,h.name+"（你）",expr||"neutral",.94,donkeyLevel());
  putChar("otherWrap",otherKey,h.other+"（同學）","neutral",.94);
  putChar("mateWrap",mateKey,h.mate,"worry",.93);
  putChar("strangerWrap","devil","陌生帳號","scared",.94);
  syncPositions();
  if(dialogueOpponent)applyDialogueFacing();
}

function placeOtherAt(x){
  otherX=x; otherVisible=true;
  const w=$("otherWrap"); if(w)w.style.display="";
  otherFacing=heroX>=otherX?1:-1;
  syncPositions();
  refreshCrowdCast();
}

function hideOther(){
  otherVisible=false;
  const w=$("otherWrap"); if(w)w.style.display="none";
  refreshCrowdCast();
}

function syncPositions(){
  const hw=$("heroWrap"),ow=$("otherWrap"); if(!hw||!ow)return;
  hw.style.left=(heroX-56)+"px"; ow.style.left=(otherX-56)+"px";
  const hc=hw.querySelector(".char"), oc=ow.querySelector(".char");
  if(hc)hc.classList.toggle("faceRight",facing>0);
  if(oc)oc.classList.toggle("faceRight",otherFacing>0);
  const viewW=$("world").clientWidth||900;
  const cam=clamp(heroX-viewW*.42,0,Math.max(0,WORLD_W-viewW));
  $("track").style.transform=`translateX(${-cam}px)`;
  if(walkTarget){
    $("objDist").textContent="小鎮散步中・事件隨時隨機發生";
  }
}

function wrapCenter(id){
  if(id==="heroWrap")return heroX;
  if(id==="otherWrap")return otherX;
  const w=$(id); if(!w)return heroX;
  return (parseFloat(w.style.left)||0)+56;
}

function applyDialogueFacing(){
  if(!dialogueOpponent)return;
  const oppX=wrapCenter(dialogueOpponent);
  facing=oppX>=heroX?1:-1;
  if(dialogueOpponent==="otherWrap")otherFacing=heroX>=otherX?1:-1;
  if(dialogueOpponent!=="otherWrap"){
    npcFacing[dialogueOpponent]=heroX>=oppX?1:-1;
    const oc=$(dialogueOpponent)?.querySelector(".char");
    if(oc)oc.classList.toggle("faceRight",npcFacing[dialogueOpponent]>0);
  }
  syncPositions();
}

function opponentForNode(node){
  const pick=NODE_CAST[node.id]?NODE_CAST[node.id][0]:null;
  if(pick&&$(pick))return pick;
  if(node.line==="stranger"||node.line==="red_chain"||node.line==="yellow_chain")return "strangerWrap";
  if(node.line==="mate"&&$("mateWrap"))return "mateWrap";
  if(node.line==="school"&&$("kaiWrap"))return "kaiWrap";
  if($("teacherWrap"))return "teacherWrap";
  return crowdState.length?crowdState[0].el.id:"strangerWrap";
}

function setWalkTarget(x,label,cb,showStranger,otherAt){
  dialogueOpponent=null; upcomingOpponent=null;
  closeDialogue();
  if(otherAt)placeOtherAt(otherAt); else hideOther();
  /* 不再設固定驚嘆號定點：主角自然散步，隨機經過 1.8~3.8 秒（或隨機距離）就突然觸發事件 */
  const randomDelay=window.tutorialActive?1.4:(1.8+Math.random()*2.1);
  const strollDir=(heroX>WORLD_W-420)?-1:(heroX<260?1:(Math.random()<0.65?1:-1));
  walkTarget={x,label,cb,remainSec:randomDelay,strollDir};
  walkEnabled=true; autoWalk=true;
  $("objText").textContent=PLACE_NAMES[currentScene]||"小鎮散步中";
  const sw=$("strangerWrap");
  if(sw){sw.style.display=showStranger?"":"none"; if(showStranger)sw.style.left=clamp(heroX+strollDir*260,120,WORLD_W-140)+"px";}
  $("cityCaption").textContent="小鎮裡人來人往，隨時可能有事情突然發生……";
  syncPositions();
}

function goToNode(idx){
  const run=currentRunNodes();
  const node=run[idx];
  const lv=(node.runLevel!=null)?node.runLevel:NODE_LEVEL[node.id];
  const targetX=(node.runTargetX!=null)?node.runTargetX:NODE_TARGET_X[node.id];
  const objLabel=node.runObj||NODE_OBJ[node.id]||node.title;
  const showStranger=(node.line==="stranger"||node.id==="red_short_upload"||node.id==="yellow_app_install");
  if(lv!==currentLevel)enterLevel(lv);
  setWalkTarget(targetX,fill(objLabel),()=>showNode(idx),showStranger);
  upcomingOpponent=opponentForNode(node);
  refreshCrowdCast();
}

let lastT=0, introStrollDir=1;
function loop(t){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(t-lastT)/1000||0); lastT=t;
  const onIntro=!$("introOverlay").hidden;
  const hw=$("heroWrap");
  if(onIntro&&!paused){
    /* Start 首頁：背景角色、小鎮行人與主角持續生動活動 */
    facing=introStrollDir;
    heroX=clamp(heroX+introStrollDir*95*dt,160,1180);
    if(heroX>=1180)introStrollDir=-1;
    if(heroX<=160)introStrollDir=1;
    if(hw)hw.classList.add("walking");
    updateCrowd(t,dt);
    syncPositions();
    return;
  }
  const blocked=paused||!walkEnabled||onIntro||!$("modalOverlay").hidden
    ||!$("phoneWrap").hidden||!$("threadsOverlay").hidden||!$("sleepOverlay").hidden;
  let dir=blocked?0:(keys.right?1:0)-(keys.left?1:0);
  if(!blocked&&dir===0&&walkTarget){
    dir=walkTarget.strollDir||1;
    if(heroX>=WORLD_W-160)walkTarget.strollDir=-1;
    if(heroX<=140)walkTarget.strollDir=1;
  }
  if(dir!==0){
    facing=dir;
    const spd=(keys.right||keys.left)?340:155;
    heroX=clamp(heroX+dir*spd*dt,70,WORLD_W-80);
    if(hw)hw.classList.add("walking");
  }else if(hw)hw.classList.remove("walking");
  updateCrowd(t,dt);
  syncPositions(); updateSegClock();
  if(walkTarget&&!blocked){
    walkTarget.remainSec-=dt;
    if(walkTarget.remainSec<=0){
      const cb=walkTarget.cb; walkTarget=null; walkEnabled=false; autoWalk=false;
      $("objDist").textContent="有狀況發生了！";
      if(hw)hw.classList.remove("walking");
      cb&&cb();
    }
  }
}

function bindWalkButton(id,key){
  const b=$(id); if(!b)return;
  const on=e=>{e.preventDefault();keys[key]=true;if(walkEnabled){facing=key==="right"?1:-1;heroX=clamp(heroX+facing*44,70,WORLD_W-80);syncPositions();}};
  const off=e=>{e.preventDefault();keys[key]=false;};
  b.addEventListener("pointerdown",on);
  b.addEventListener("pointerup",off);
  b.addEventListener("pointerleave",off);
  b.addEventListener("pointercancel",off);
  b.addEventListener("contextmenu",e=>e.preventDefault());
}
$("objective").addEventListener("click",()=>{if(walkEnabled&&walkTarget)autoWalk=true;});

let swipeX=null;
$("world").addEventListener("pointerdown",e=>{
  if(e.target.closest("button"))return;
  swipeX=e.clientX;
});
$("world").addEventListener("pointermove",e=>{
  if(swipeX==null||!walkEnabled)return;
  const dx=e.clientX-swipeX;
  if(Math.abs(dx)>6){
    autoWalk=false; facing=dx>0?1:-1;
    heroX=clamp(heroX+dx*1.4,70,WORLD_W-80);
    swipeX=e.clientX; syncPositions();
  }
});
["pointerup","pointercancel","pointerleave"].forEach(ev=>
  $("world").addEventListener(ev,()=>{swipeX=null;}));

document.addEventListener("keydown",e=>{
  if(e.key==="ArrowLeft"||e.key==="a"||e.key==="A"){keys.left=true;if(walkEnabled)e.preventDefault();}
  if(e.key==="ArrowRight"||e.key==="d"||e.key==="D"){keys.right=true;if(walkEnabled)e.preventDefault();}
});
document.addEventListener("keyup",e=>{
  if(e.key==="ArrowLeft"||e.key==="a"||e.key==="A")keys.left=false;
  if(e.key==="ArrowRight"||e.key==="d"||e.key==="D")keys.right=false;
});

function openDialogue(){$("phoneWrap").hidden=false;walkEnabled=false;}
function closeDialogue(){$("phoneWrap").hidden=true;}

function react(kind){
  const layer=$("reactions"); layer.innerHTML="";
  const sets={bad:["截圖！","轉傳","快看","分享","？？？"],mid:["？","小聲說","已讀","……","看著"],
              good:["♥","好棒","我也封鎖了","謝謝提醒","站出來"]};
  (sets[kind]||sets.mid).forEach((w,i)=>{
    const r=document.createElement("span"); r.className="react"; r.textContent=w;
    r.style.left=(8+i*17)+"%"; r.style.top=(30+((i*29)%28))+"%";
    r.style.animationDelay=(i*.22)+"s";
    layer.appendChild(r);
  });
  document.querySelectorAll(".mini").forEach((mi,i)=>mi.classList.toggle("gather",kind!=="mid"||i%2===0));
  setTimeout(()=>document.querySelectorAll(".mini.gather").forEach(mi=>mi.classList.remove("gather")),2800);
}
