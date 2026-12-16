"use strict";
/* ===== 通用工具函式與 16:9 舞台縮放 ===== */
var $=function(id){return document.getElementById(id);};

function fitStage(){
var land=window.innerWidth>=1100&&window.innerHeight>=650&&window.innerWidth>window.innerHeight,wrap=document.querySelector(".wrap");
if(!wrap)return;
document.body.classList.toggle("stage169",land);
if(land){
var s=Math.min(window.innerWidth/1280,window.innerHeight/720);
wrap.style.transform="translate(-50%,-50%) scale("+s+")";
}else{
wrap.style.transform="";
}
}

function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");}
function rnd(a,b){return a+Math.random()*(b-a);}
function ri(a,b){return Math.floor(rnd(a,b+1));}
function pick(arr){return arr[Math.floor(Math.random()*arr.length)];}
function shuffle(a){
for(var i=a.length-1;i>0;i--){
var j=Math.floor(Math.random()*(i+1));
var t=a[i];a[i]=a[j];a[j]=t;
}
return a;
}
function shade(hex,f){
var n=parseInt(hex.slice(1),16);
var r=Math.min(255,Math.round(((n>>16)&255)*f));
var g=Math.min(255,Math.round(((n>>8)&255)*f));
var b=Math.min(255,Math.round((n&255)*f));
return "rgb("+r+","+g+","+b+")";
}
