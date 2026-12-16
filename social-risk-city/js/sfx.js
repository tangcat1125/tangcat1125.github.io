"use strict";
/* ===== Web Audio 程式合成音效（打字聲、截圖快門、惡魔低鳴） ===== */
var audioCtx=null,soundOn=true;

function ensureAudio(){
if(!audioCtx){
try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}
}
if(audioCtx&&audioCtx.state==="suspended")audioCtx.resume();
}

function tick(freq,dur,gain){
if(!soundOn||!audioCtx)return;
var o=audioCtx.createOscillator(),g=audioCtx.createGain();
o.type="triangle";o.frequency.value=freq||1900+Math.random()*500;
g.gain.setValueAtTime(gain||.05,audioCtx.currentTime);
g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+(dur||.045));
o.connect(g);g.connect(audioCtx.destination);
o.start();o.stop(audioCtx.currentTime+(dur||.045)+.02);
}

function shutter(){
tick(2600,.03,.09);
setTimeout(function(){tick(1500,.05,.07);},55);
}

function lowBoom(){
if(!soundOn||!audioCtx)return;
var o=audioCtx.createOscillator(),g=audioCtx.createGain();
o.type="sine";o.frequency.setValueAtTime(160,audioCtx.currentTime);
o.frequency.exponentialRampToValueAtTime(55,audioCtx.currentTime+.5);
g.gain.setValueAtTime(.16,audioCtx.currentTime);
g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+.55);
o.connect(g);g.connect(audioCtx.destination);
o.start();o.stop(audioCtx.currentTime+.6);
}

/* Une 訊息經典清脆雙音提示（D6 -> G6 帶泛音鈴聲，支援突發連響微升調） */
function lineDing(urgent){
if(!soundOn||!audioCtx)return;
var now=audioCtx.currentTime;
var shift=urgent?(1+Math.random()*0.05):1;
var notes=[
{t:0,freq:1174.66*shift,dur:0.12,vol:urgent?0.15:0.13},
{t:0.068,freq:1567.98*shift,dur:0.26,vol:urgent?0.17:0.15}
];
notes.forEach(function(n){
var t0=now+n.t;
/* 主音（清脆正弦鈴聲） */
var o1=audioCtx.createOscillator(),g1=audioCtx.createGain();
o1.type="sine";o1.frequency.setValueAtTime(n.freq,t0);
g1.gain.setValueAtTime(0.0001,t0);
g1.gain.linearRampToValueAtTime(n.vol,t0+0.006);
g1.gain.exponentialRampToValueAtTime(0.0001,t0+n.dur);
o1.connect(g1);g1.connect(audioCtx.destination);
o1.start(t0);o1.stop(t0+n.dur+0.02);
/* 高頻泛音（增加清脆彈跳感） */
var o2=audioCtx.createOscillator(),g2=audioCtx.createGain();
o2.type="triangle";o2.frequency.setValueAtTime(n.freq*2,t0);
g2.gain.setValueAtTime(0.0001,t0);
g2.gain.linearRampToValueAtTime(n.vol*0.28,t0+0.004);
g2.gain.exponentialRampToValueAtTime(0.0001,t0+n.dur*0.55);
o2.connect(g2);g2.connect(audioCtx.destination);
o2.start(t0);o2.stop(t0+n.dur*0.6);
});
}

/* 時空暫停音效 */
function freezeChime(){
if(!soundOn||!audioCtx)return;
var now=audioCtx.currentTime;
var o=audioCtx.createOscillator(),g=audioCtx.createGain();
o.type="triangle";o.frequency.setValueAtTime(880,now);
o.frequency.exponentialRampToValueAtTime(440,now+.28);
g.gain.setValueAtTime(.11,now);
g.gain.exponentialRampToValueAtTime(.0001,now+.32);
o.connect(g);g.connect(audioCtx.destination);
o.start(now);o.stop(now+.34);
}

/* ===== 背景音樂系統（主遊戲 BGM ＋ 善／惡結局專屬音樂） ===== */
var BGM_TRACKS={
main:"music/社群風險.mp3",
dance:"music/結尾曲恰恰/社群風險-2.mp3",
good:"music/good/社群風險-善結局.mp3",
bad:"music/bad/社群風險-惡結局.mp3"
};
var bgmOn=true;
var bgmTargetVol=0.42;
var bgmCurrentKey=null;
var bgmAudio=null;
var bgmFadeTimer=null;

function fadeBgmTo(target,ms){
if(!bgmAudio)return;
clearInterval(bgmFadeTimer);
var start=bgmAudio.volume;
var steps=Math.max(1,Math.round((ms||450)/30));
var curStep=0;
bgmFadeTimer=setInterval(function(){
curStep++;
var ratio=curStep/steps;
var v=start+(target-start)*ratio;
if(bgmAudio)bgmAudio.volume=Math.max(0,Math.min(1,v));
if(curStep>=steps)clearInterval(bgmFadeTimer);
},30);
}

function playBgm(key){
var src=BGM_TRACKS[key];
if(!src)return;
if(bgmCurrentKey===key&&bgmAudio){
if(bgmOn&&bgmAudio.paused){
bgmAudio.volume=0.02;
var p=bgmAudio.play();if(p&&p.catch)p.catch(function(){});
fadeBgmTo(bgmTargetVol,500);
}
return;
}
stopBgm();
bgmCurrentKey=key;
var a=new Audio(src);
a.loop=key!=="dance";
a.volume=0.02;
bgmAudio=a;
if(bgmOn){
var pr=a.play();if(pr&&pr.catch)pr.catch(function(){});
fadeBgmTo(bgmTargetVol,650);
}
}

function stopBgm(){
clearInterval(bgmFadeTimer);
if(bgmAudio){
try{bgmAudio.pause();bgmAudio.currentTime=0;}catch(e){}
bgmAudio=null;
}
bgmCurrentKey=null;
}

function setBgmEnabled(on){
bgmOn=!!on;
if(!bgmAudio){
if(bgmOn&&bgmCurrentKey)playBgm(bgmCurrentKey);
return;
}
if(bgmOn){
bgmAudio.volume=0.02;
var p=bgmAudio.play();if(p&&p.catch)p.catch(function(){});
fadeBgmTo(bgmTargetVol,450);
}else{
clearInterval(bgmFadeTimer);
try{bgmAudio.pause();}catch(e){}
}
}

function setBgmDucked(ducked){
if(!bgmAudio||!bgmOn||bgmAudio.paused)return;
fadeBgmTo(ducked?0.15:bgmTargetVol,280);
}

function setBgmPaused(paused){
if(!bgmAudio||!bgmOn)return;
if(paused){
try{bgmAudio.pause();}catch(e){}
}else{
var p=bgmAudio.play();if(p&&p.catch)p.catch(function(){});
fadeBgmTo(bgmTargetVol,350);
}
}
