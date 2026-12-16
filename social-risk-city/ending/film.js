"use strict";
const embedded=window.parent!==window && new URLSearchParams(location.search).get("embedded")==="1";
const pulse=(type,fields={})=>{if(embedded)window.parent.postMessage({type,...fields},"*");};
const track=()=>new Audio("../music/結尾曲恰恰/社群風險-2.mp3");
const DURATION=ChaDirector.duration;
let music=null,playing=false,finished=false,paused=false,sound=true,audioBlocked=false,last=0,elapsed=0,raf=0,director=null,props=null,waves=null,storm=null,reposts=null,fading=false;
const picture=$("dancePicture"),screen=$("danceScreen"),cast=$("danceCast"),caption=$("dancePoem");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let verse=-1;
function showPoem(ms){
 const cue=socialFilmCue(ms,reduced.matches);
 caption.hidden=!cue;
 if(!cue)return;
 if(verse!==cue.index){verse=cue.index;caption.textContent=cue.lines.join("\n");}
 caption.style.opacity=cue.alpha;
 caption.style.transform="translateY("+cue.y+"px)";
}

function audioLabel(){
 const control=$("danceMusic");
 control.textContent=audioBlocked?"開啟音樂":sound?"音樂：開":"音樂：靜音";
 control.setAttribute("aria-pressed",String(sound&&!audioBlocked));
}
function regulate(){
 const off=paused||document.hidden;
 if(embedded){pulse("social-film-pause",{paused:off});return;}
 const a=music;if(!a)return;
 if(off||!sound){a.pause();return;}
 a.play().then(()=>{
  if(music!==a||!playing||!sound||paused||document.hidden)return;
  if(Math.abs(a.currentTime-elapsed/1000)>.65)a.currentTime=elapsed/1000;
 }).catch(error=>{
  if(music!==a||!playing||error?.name!=="NotAllowedError")return;
  audioBlocked=true;sound=false;audioLabel();
 });
}
function scale(){director?.layout();}
function launch(config){
 if(playing||!config)return;
 playing=true;finished=false;paused=false;audioBlocked=false;last=performance.now();elapsed=0;fading=false;
 sound=config.sound!==false;
 if(embedded)document.body.classList.add("embedded-film");
 screen.hidden=false;screen.classList.remove("hold","dim");
 const world=$("danceWorld");world.querySelectorAll(".director-shoe").forEach(n=>n.remove());world.style.transform="";
 $("danceMusic").hidden=false;audioLabel();
 $("dancePause").textContent="暫停影片";$("dancePause").setAttribute("aria-pressed","false");
 mountEndingCast(cast,false,config.gender);
 director=ChaDirector.create(picture,world,cast,()=>reduced.matches);
 props=SocialStageProps.attach($("danceProps"),()=>reduced.matches);
 waves=SocialStageWaves.mount($("danceWaves"),cast,()=>reduced.matches);
 storm=SocialMessageStorm.mount($("stormFront"),$("stormBack"),cast,()=>reduced.matches);
 reposts=LatePictureSurge.mount($("danceReposts"),()=>reduced.matches);
 verse=-1;showPoem(0);scale();
 if(embedded)pulse("social-film-started");
 else {music=track();music.volume=.52;regulate();}
 $("danceClose").focus({preventScroll:true});
 function next(now){
  if(!playing)return;
  const dt=Math.max(0,now-last);last=now;
  if(!paused&&!document.hidden)elapsed=Math.min(DURATION,elapsed+dt);
  director.render(elapsed);
  props.render(elapsed);
  waves.render(elapsed);
  storm.render(elapsed);
  reposts.render(elapsed);
  screen.classList.toggle("dim",elapsed>=58000);
  if(elapsed>=57800 && !fading){fading=true;pulse("social-film-fade");}
  if(!embedded&&music&&fading)music.volume=Math.max(0,.52*(DURATION-elapsed)/2200);
  showPoem(elapsed);
  if(elapsed<DURATION){raf=requestAnimationFrame(next);return;}
  finish(false);
 }
 raf=requestAnimationFrame(next);
}
function finish(skipped){
 if(!playing)return;
 playing=false;cancelAnimationFrame(raf);props?.clear();waves?.clear();storm?.clear();reposts?.clear();
 if(music){music.pause();music=null;}
 if(embedded){screen.hidden=true;pulse("social-film-done");return;}
 if(skipped){location.href="../index.html?certificatePreview=1";return;}
 finished=true;screen.classList.remove("dim");screen.classList.add("hold");
 $("dancePause").textContent="重播";$("dancePause").setAttribute("aria-pressed","false");
 $("danceMusic").hidden=true;
 $("filmNotice").textContent="恰恰短片播放完畢。";
}
$("danceClose").onclick=()=>{
 if(finished&&!embedded){location.href="../index.html?certificatePreview=1";return;}
 finish(true);
};
$("dancePause").onclick=function(){
 if(finished&&!embedded){launch({gender:"boy",sound});return;}
 paused=!paused;last=performance.now();screen.classList.toggle("hold",paused);
 this.textContent=paused?"繼續影片":"暫停影片";this.setAttribute("aria-pressed",String(paused));regulate();
};
$("danceMusic").onclick=function(){
 audioBlocked=false;sound=!sound;audioLabel();
 if(embedded)pulse("social-film-sound",{on:sound,paused:paused||document.hidden});
 else regulate();
};
document.addEventListener("visibilitychange",()=>{last=performance.now();if(playing)regulate();});
window.addEventListener("resize",scale);
if(embedded){
  window.addEventListener("message",e=>{
    if(e.source!==window.parent||e.data?.type!=="social-film-start")return;
    launch(e.data);
  });
  pulse("social-film-ready");
}else{
 launch({gender:"boy",sound:true});
}
