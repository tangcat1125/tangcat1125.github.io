"use strict";
/* Fictional app graphics, lit like stage props. All motion uses the film clock. */
const SocialStageProps=(()=>{
 const cues=[
  [4300,4700,"une",-1,0,"放學見！"],
  [6500,4600,"tiktook",1,1,"有新訊息"],
  [12000,5450,"phone",1,0],
  [14700,5300,"tablet",-1,1],
  [22000,5400,"clip",-1,0],
  [26300,5650,"clip",1,1],
  [29500,3600,"une",-1,1,"先看來源！"],
  [37100,4800,"tiktook",1,0,"這是真的嗎？"],
  [46200,3650,"phone",-1,1],
  [46900,3020,"tablet",1,0],
  [42000,1600,"une",-1,0,"等一下再傳"]
 ];
 const mix=(a,b,t)=>a+(b-a)*t;
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(n,a));
 function pose(c,t,portrait){
  const u=(t-c[0])/c[1];if(u<=0||u>=1)return null;
  const side=c[3],low=c[4];
  const arc=Math.pow(Math.sin(Math.PI*u),.78);
  const wobble=Math.sin(2*Math.PI*(u*2.2+.12))*arc;
  const nearest=portrait ? .23 : .18;
  const dist=mix(-.15,nearest,arc);
  const x=side<0?dist:1-dist;
  const y=(low?mix(.87,.78,u):mix(.29,.22,u))+wobble*.027;
  const opening=clamp(u/.15),closing=clamp((1-u)/.16);
  const scale=.64+.36*arc;
  return {x,y,z:scale,roll:side*(8-21*Math.cos(Math.PI*u))+wobble*7,
    yaw:side*mix(-24,23,u),alpha:Math.min(opening,closing)};
 }
 function build(layer,c){
  const kind=c[2],el=document.createElement("div");
  el.className="social-prop social-prop--"+kind;
  el.hidden=true;
  if(kind==="une"||kind==="tiktook"){
   const b=document.createElement("b"),m=document.createElement("span");
   b.textContent=kind==="une"?"UNE":"TikTook";m.textContent=c[5];
   el.append(b,m);
  }else if(kind==="clip"){
   el.innerHTML='<i class="sp-clip-sun"></i><i class="sp-clip-cat"><i></i></i><span class="sp-clip-play">▶</span><span class="sp-clip-track"><i></i></span>';
  }else{
   el.innerHTML='<div class="sp-screen"><div class="sp-camera"></div><div class="sp-apps"><i></i><i></i><i></i><i></i><i></i><i></i></div><span class="sp-device-bar"></span></div>';
  }
  layer.appendChild(el);
  return el;
 }
 function attach(layer,hasReducedMotion){
  layer.replaceChildren();
  const items=cues.map(c=>({cue:c,el:build(layer,c)}));
  return {render(ms){
   const w=layer.clientWidth,h=layer.clientHeight, portrait=w<h*.86;
   const reduced=hasReducedMotion();
   for(const {cue,el} of items){
    if(reduced||!w||!h||ms<=cue[0]||ms>=cue[0]+cue[1]){if(!el.hidden)el.hidden=true;continue;}
    const p=pose(cue,ms,portrait);
    el.hidden=false;
    el.style.opacity=p.alpha.toFixed(3);
    el.style.transform="translate3d("+Math.round(w*p.x)+"px,"+Math.round(h*p.y)+"px,0) translate(-50%,-50%) rotateZ("+p.roll.toFixed(2)+"deg) rotateY("+p.yaw.toFixed(2)+"deg) scale("+p.z.toFixed(3)+")";
   }
  },clear(){layer.replaceChildren();}};
 }
 return {attach,pose,cues};
})();
