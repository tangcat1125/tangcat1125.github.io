"use strict";

/* ---------- 共用工具、全域狀態與驢化音效 ---------- */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function lampOf(N){return N<0?0:N<10?1:N<25?2:N<50?3:N<75?4:5;}
function escHtml(t){
  return String(t).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}

let S=null, visited={}, pickedHero="yu";
let typingTimer=null, typingDone=null, paused=false;
let audioCtx=null;

function currentRunNodes(){
  return (S&&S.runNodes&&S.runNodes.length)?S.runNodes:NODES;
}

function fill(t){
  if(!S)return t;
  const h=HEROES[S.hero];
  const run=currentRunNodes();
  const cur=run[S.idx];
  const place=(cur&&cur.runPlace)||(typeof PLACE_NAMES!=="undefined"&&PLACE_NAMES[currentScene])||"小鎮裡";
  return t.replaceAll("{hero}",h.name).replaceAll("{mate}",h.mate).replaceAll("{other}",h.other).replaceAll("{place}",place);
}

/* ---------- 行為紀錄（只存在這次遊戲、這台裝置，不上傳） ---------- */
function newBehaviorLog(){
  return {choices:[],phoneOpens:0,platformVisits:{},platformDwell:{},
    profileViews:[],photoViews:[],profileActions:[],
    helpUnlockDay:null,helpUnlockReason:null,helpOpened:0,helpFirstOpenedDay:null,
    trustChoices:[]};
}

function resetNodeCtx(node){
  if(!S)return;
  S.ctx={nodeId:node?node.id:null,profileChecked:false,profileHandles:[],profileFields:0,
    photoShown:!!(node&&PHOTO_SCENE[node.id]),photoChecked:false,
    phoneOpened:false,platforms:[]};
}

/* ---------- 皮諾丘驢化：惡化變驢，求助恢復 ---------- */
function donkeyLevel(){return S?clamp(Math.floor(S.donkeyPts||0),0,4):0;}

function bray(level){
  try{
    audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
    if(audioCtx.state==="suspended")audioCtx.resume();
    const t0=audioCtx.currentTime;
    [[620,380,0],[760,300,.28]].forEach(([f1,f2,off])=>{
      const o=audioCtx.createOscillator(),g=audioCtx.createGain();
      o.type="sawtooth";
      o.frequency.setValueAtTime(f1,t0+off);
      o.frequency.exponentialRampToValueAtTime(f2,t0+off+.24);
      g.gain.setValueAtTime(.0001,t0+off);
      g.gain.exponentialRampToValueAtTime(.045,t0+off+.05);
      g.gain.exponentialRampToValueAtTime(.0001,t0+off+.26);
      o.connect(g);g.connect(audioCtx.destination);
      o.start(t0+off);o.stop(t0+off+.28);
    });
  }catch(e){}
}

function changeDonkey(delta){
  const before=donkeyLevel();
  S.donkeyPts=clamp((S.donkeyPts||0)+delta,0,4.4);
  const after=donkeyLevel();
  const el=$("donkeyState");
  if(el)el.textContent="現在："+DONKEY_NAMES[after]+(after>0?"（找大人幫忙可以恢復）":"");
  if(after>before&&after>=2)bray(after);
  return {before,after};
}
