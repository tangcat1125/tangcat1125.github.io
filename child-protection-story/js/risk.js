"use strict";

/* ---------- 風險引擎、HUD、段落計時與 30 秒牌卡 ---------- */
function protection(){
  return Math.min(80, S.shields.size*8 + (S.learnedAdult?20:0) + (S.friendSupport?10:0));
}

function computeRisk(day){
  const Rraw=S.events.reduce((sum,e)=>sum+e.D*Math.exp(-(e.resolved?1.0:0.42)*(day-e.day)),0);
  const R=100*(1-Math.exp(-Rraw/120));
  const P=protection();
  let N=R-P*Math.exp(-R/50);              /* protection buffer pierced at high danger */
  if(S.gate>0)N=Math.max(N,S.gate);       /* red-line gate jump */
  return {Rraw,R,P,N};
}

function applyChoice(node,ch){
  const P0=protection();
  const k=0.20*ch.bait+0.30*ch.exp+0.26*ch.ctrl-0.02*P0-3.4;
  let D=100/(1+Math.exp(-k));             /* logistic S curve */
  let cross=1, crossNote=[];
  if(node.line==="stranger"&&S.learnedAdult){cross*=0.7;crossNote.push("已學會找大人 ×0.7");}
  if(node.line==="stranger"&&S.secrecy){cross*=1.2;crossNote.push("保密負擔中 ×1.2");}
  if(node.line==="mate"&&S.evidence){cross*=0.92;crossNote.push("截圖存證技能遷移 ×0.92");}
  if(node.id==="red_short_upload"&&S.causal&&S.causal.redShortHooked){
    cross*=1.25;crossNote.push("受紅菓短影片跟風影響 ×1.25");
  }
  if(node.id==="yellow_pay_steal"&&S.causal&&S.causal.yellowInstalled){
    cross*=1.35;crossNote.push("先前安裝黃菓背景偷手機支付 ×1.35");
  }
  D=Math.min(100,D*node.V*cross);         /* vulnerability multiplier */
  S.events.push({day:node.day,D,resolved:ch.kind==="good"});
  if(ch.shield)S.shields.add(ch.shield);
  if(ch.causalSet&&S.causal)S.causal[ch.causalSet]=true;
  if(ch.causalClear&&S.causal)S.causal[ch.causalClear]=false;
  if(ch.evidence)S.evidence=true;
  if(ch.secrecy)S.secrecy=true;
  if(ch.kind==="good"&&node.line==="mate")S.secrecy=false;
  if(ch.gate)S.gate=Math.max(S.gate,ch.gate);
  else if(ch.kind==="good"&&S.gate>0)S.gate=Math.round(S.gate*0.72);
  if(ch.kind==="good")S.B=clamp(S.B*0.82+ch.burden,0,100);
  else S.B=clamp(S.B+ch.burden,0,100);
  if(S.shields.size>=2)S.friendSupport=true;
  const r=computeRisk(node.day);
  S.maxN=Math.max(S.maxN,r.N); S.curN=r.N; S.last={k,D,V:node.V,cross,crossNote,...r,day:node.day};
  visited[node.id]=ch.kind;
  return r;
}

function updateHUD(day){
  $("dayLabel").textContent=day?("第 "+["一","二","三","四","五","六","七"][day-1]+" 天"):"小鎮七天";
  $("whoLabel").textContent=S?("扮演："+HEROES[S.hero].name):"選一位主角開始";
  const N=S?S.curN:0, lv=S?lampOf(N):1;
  const segs=$("lampSegs"); segs.innerHTML="";
  for(let i=0;i<6;i++){const s=document.createElement("span");
    s.className="seg c"+i+(i<=lv?" on":""); segs.appendChild(s);}
  $("lampName").textContent=S?(LAMPS[lv]+"（"+Math.max(0,Math.round(N))+"）"):"—";
  $("burdenFill").style.width=(S?S.B:18)+"%";
  $("burdenVal").textContent=Math.round(S?S.B:18);
  const P=S?protection():0;
  $("protFill").style.width=(P/80*100)+"%";
  $("protVal").textContent=P;
  $("helpBtn").hidden=!(S&&S.helpUnlocked);
  $("shieldCount").textContent="保護卡 "+(S?S.shields.size:0)+"/"+Object.keys(SHIELDS).length;
  const ended=!!(S&&S.ended);
  $("shieldCount").hidden=!ended;
  $("shieldBtn").hidden=!ended; $("mapBtn").hidden=!ended; $("formulaBtn").hidden=!ended;
  $("scoreChip").textContent="分數 "+(S?S.score:0);
  const dkEl=$("donkeyState"); if(dkEl)dkEl.textContent="現在："+DONKEY_NAMES[donkeyLevel()];
}

function temptation(){ return 1/(1+Math.exp(-(S.B-50)/10)); }

/* ---------- 六維玩家星芒圖（每天結束睡覺時與報告呈現） ---------- */
function computePlayerStarburst(){
  const cs=(S&&S.log)?S.log.choices:[];
  if(!cs.length){
    return [
      {label:"冷靜判斷",score:50},{label:"查證習慣",score:50},{label:"個資防護",score:50},
      {label:"同理守護",score:50},{label:"支付防詐",score:50},{label:"求助意識",score:50}
    ];
  }
  const n=cs.length;
  const good=cs.filter(c=>c.kind==="good").length;
  const timeouts=cs.filter(c=>c.timeout).length;
  const checkedProf=cs.filter(c=>c.profileChecked).length;
  const checkedPhoto=cs.filter(c=>c.photoChecked).length;
  const phoneOpens=S.log.phoneOpens||0;
  const peerCs=cs.filter(c=>c.layer==="mate"||c.nodeId==="obs_peer_photo"||c.nodeId==="obs_peer_douyin");
  const peerGood=peerCs.filter(c=>c.kind==="good").length;
  const payCs=cs.filter(c=>c.nodeId==="yellow_app_install"||c.nodeId==="yellow_pay_steal"||c.nodeId==="d2"||c.nodeId==="d4daily");
  const payGood=payCs.filter(c=>c.kind==="good").length;
  const c100=v=>clamp(Math.round(v),14,100);
  const sCalm=c100((good/n)*100 - timeouts*10);
  const sVerify=c100(32 + checkedProf*18 + checkedPhoto*16 + Math.min(20,phoneOpens*7));
  const sPrivacy=c100(100 - (S.privacyExp||0)*2.2 - (S.causal&&S.causal.redShortHooked?15:0));
  const sPeer=c100(peerCs.length?(peerGood/peerCs.length)*100:60);
  const sPay=c100((payCs.length?(payGood/payCs.length)*100:65) - (S.causal&&S.causal.yellowInstalled?22:0));
  const sHelp=c100(30 + protection()*0.75 + (S.learnedAdult?18:0) + ((S.log.helpOpened||0)>0?10:0) - (S.secrecy?18:0));
  return [
    {label:"冷靜判斷",score:sCalm},
    {label:"查證習慣",score:sVerify},
    {label:"個資防護",score:sPrivacy},
    {label:"同理守護",score:sPeer},
    {label:"支付防詐",score:sPay},
    {label:"求助意識",score:sHelp}
  ];
}

function buildStarburstSVG(axes,lightMode){
  const cx=150,cy=135,R=86,N=axes.length;
  const pt=(i,ratio)=>{
    const ang=-Math.PI/2+(i*2*Math.PI/N);
    return [cx+Math.cos(ang)*R*ratio,cy+Math.sin(ang)*R*ratio];
  };
  const gridStroke=lightMode?"#c9d4f2":"rgba(190,220,255,0.28)";
  const gridFill=lightMode?"#f4f7ff":"rgba(14,124,134,0.14)";
  const axisStroke=lightMode?"#b8c6eb":"rgba(255,214,10,0.38)";
  const polyFill=lightMode?"rgba(14,124,134,0.26)":"rgba(255,214,10,0.28)";
  const polyStroke=lightMode?"#0e7c86":"#ffd60a";
  const rayStroke=lightMode?"rgba(14,124,134,0.45)":"rgba(255,224,130,0.58)";
  const dotFill=lightMode?"#2a9d5c":"#57cc7a";
  const labelFill=lightMode?"#17324a":"#eef6ff";
  const scoreFill=lightMode?"#0e7c86":"#ffd60a";
  let svg='<svg viewBox="0 0 300 270" role="img" aria-label="六維玩家星芒圖">';
  [0.25,0.5,0.75,1].forEach(lv=>{
    const pts=[];
    for(let i=0;i<N;i++){const p=pt(i,lv);pts.push(p[0].toFixed(1)+","+p[1].toFixed(1));}
    svg+='<polygon points="'+pts.join(" ")+'" fill="'+(lv===1?gridFill:"none")+'" stroke="'+gridStroke+'" stroke-width="'+(lv===1?"1.8":"1")+'"/>';
  });
  for(let i=0;i<N;i++){
    const outer=pt(i,1);
    svg+='<line x1="'+cx+'" y1="'+cy+'" x2="'+outer[0].toFixed(1)+'" y2="'+outer[1].toFixed(1)+'" stroke="'+axisStroke+'" stroke-width="1.2" stroke-dasharray="3 2"/>';
  }
  const dataPts=axes.map((a,idx)=>{const p=pt(idx,a.score/100);return p[0].toFixed(1)+","+p[1].toFixed(1);});
  svg+='<polygon points="'+dataPts.join(" ")+'" fill="'+polyFill+'" stroke="'+polyStroke+'" stroke-width="2.8" stroke-linejoin="round"/>';
  axes.forEach((a,idx)=>{
    const p=pt(idx,a.score/100);
    svg+='<line x1="'+cx+'" y1="'+cy+'" x2="'+p[0].toFixed(1)+'" y2="'+p[1].toFixed(1)+'" stroke="'+rayStroke+'" stroke-width="1.6"/>';
    svg+='<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="4.6" fill="'+dotFill+'" stroke="#fff" stroke-width="1.8"/>';
    const lp=pt(idx,1.24);
    svg+='<text x="'+lp[0].toFixed(1)+'" y="'+(lp[1]-3).toFixed(1)+'" text-anchor="middle" font-size="11.5" font-weight="800" fill="'+labelFill+'">'+escHtml(a.label)+'</text>';
    svg+='<text x="'+lp[0].toFixed(1)+'" y="'+(lp[1]+11).toFixed(1)+'" text-anchor="middle" font-size="11" font-weight="900" fill="'+scoreFill+'">'+a.score+'分</text>';
  });
  svg+='</svg>';
  return svg;
}

/* ---------- 段落計時（每段約 3 分鐘）與 30 秒牌卡 ---------- */
function fmtTime(sec){sec=Math.max(0,Math.round(sec));return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");}
function segmentElapsed(){return S&&S.segmentStart?(performance.now()-S.segmentStart)/1000:0;}
function finishSegment(){
  if(!S||S.segmentDone)return;
  S.segmentTimes.push({day:S.segmentDay,sec:segmentElapsed()});
}
let lastSegSec=-1;
function updateSegClock(){
  if(!S)return;
  const sec=Math.floor(segmentElapsed());
  if(sec===lastSegSec)return; lastSegSec=sec;
  const el=$("segClock"); if(el)el.textContent="本段 "+fmtTime(sec)+" / 約 3 分鐘";
}

let cardTimerId=null, cardStartAt=0, cardDeadline=0;
function stopCardTimer(){if(cardTimerId){clearInterval(cardTimerId);cardTimerId=null;}}
function cardElapsed(){return clamp((performance.now()-cardStartAt)/1000,0,30);}
function startCardTimer(onTimeout){
  stopCardTimer();
  cardStartAt=performance.now(); cardDeadline=cardStartAt+30000;
  const box=document.createElement("div"); box.id="cardTimer";
  box.innerHTML='<span>選一張牌</span><span class="bar"><span class="fill" style="display:block"></span></span><span class="sec">30 秒</span>';
  $("choices").prepend(box);
  const fillEl=box.querySelector(".fill"), secEl=box.querySelector(".sec");
  cardTimerId=setInterval(()=>{
    if(paused||profileOpen||window.tutorialActive){cardDeadline+=100;cardStartAt+=100;return;}
    const remain=Math.max(0,(cardDeadline-performance.now())/1000);
    fillEl.style.width=(remain/30*100)+"%";
    secEl.textContent=Math.ceil(remain)+" 秒";
    box.classList.toggle("urgent",remain<=10);
    if(remain<=0){stopCardTimer();onTimeout&&onTimeout();}
  },100);
}
