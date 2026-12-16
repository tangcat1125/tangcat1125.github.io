"use strict";
/* ===== 虛擬城市：大樓、星空、六種人口小人與泡泡模擬 ===== */
var people=[];
var cityMode="night";
var demonInCity=false;

function initCity(){
$("legend").innerHTML="城市人口（無知者占多數）：<br>"+ROLES.map(function(r){
return '<span><i style="background:'+r.color+'"></i>'+r.name+" "+r.pct+"%</span>";
}).join("");
var starsHtml="";
for(var i=0;i<26;i++)starsHtml+='<i style="left:'+(Math.random()*96)+'%;top:'+(Math.random()*42)+'%"></i>';
$("stars").innerHTML=starsHtml;
var bldgHtml="";
[14,20,12].forEach(function(count,bi){
bldgHtml+='<div class="bldg-wrap"><div class="roof3d"></div><div class="side3d"></div><div class="bldg'+(bi===1?" tall":"")+'"><div class="wins">';
for(var w=0;w<count;w++)bldgHtml+='<div class="win"><span class="zzz">Zzz</span></div>';
bldgHtml+="</div></div></div>";
});
$("buildings").innerHTML=bldgHtml;

var box=$("people"),idx=0;
people=[];
box.innerHTML="";
ROLES.forEach(function(role){
for(var k=0;k<role.n;k++){
var el=document.createElement("div");
el.className="tiny";
el.innerHTML=tinyHTML(role,idx);
box.appendChild(el);
people.push({
el:el,role:role.name,x:4+Math.random()*90,lane:idx%3,dir:Math.random()<.5?-1:1,
speed:.12+Math.random()*.22,homeX:8+Math.random()*84,stopped:false,bub:el.querySelector(".tbub")
});
idx++;
}
});
}

function peopleTick(){
people.forEach(function(p){
var targetY,opacity=1;
if(cityMode==="night"){
p.x+=(p.homeX-p.x)*.02;targetY=36+(p.lane*3);opacity=.12;
if(p.role==="惡魔引擎")opacity=0;
}else{
if(!p.stopped){
p.x+=p.dir*p.speed;
if(p.x>93){p.x=93;p.dir=-1;}
if(p.x<4){p.x=4;p.dir=1;}
}
targetY=52+p.lane*9;
if(p.role==="惡魔引擎"&&!demonInCity)opacity=0;
}
p.el.style.left=p.x+"%";
p.el.style.top=targetY+"%";
p.el.style.opacity=opacity;
p.el.classList.toggle("face-left",p.dir<0&&cityMode!=="night");
p.bub.setAttribute("data-align",p.x<16?"left":p.x>84?"right":"center");
});
}

function cityBubbleOne(kind,roleFilter){
var pool=people.filter(function(p){return p.role!=="惡魔引擎"&&(!roleFilter||roleFilter.indexOf(p.role)>=0);});
if(!pool.length)return null;
var p=pick(pool);
p.bub.textContent=BUBTEXT[kind]||kind;
p.bub.className="tbub show "+(kind==="heart"||kind==="like"?"heart":kind);
p.el.classList.add("excited");
if(kind==="green")p.stopped=true;
setTimeout(function(){p.bub.className="tbub";p.el.classList.remove("excited");},2400);
return p;
}

function cityBubbles(kind,count){
for(var i=0;i<count;i++){
(function(d){setTimeout(function(){cityBubbleOne(kind);},d);})(i*260);
}
}

function setWindows(mode){
document.querySelectorAll(".win").forEach(function(w,i){
w.classList.remove("lit","sleepy","redlit");
if(mode==="night"){
if(i%5===4)w.classList.add("sleepy");
else if(Math.random()<.82)w.classList.add("lit");
}
});
}

function startCityTimers(){
setInterval(peopleTick,60);
setInterval(function(){
if(cityMode==="night"&&started&&soundOn&&Math.random()<.6){
tick(1500+Math.random()*700,.04,.016);
if(Math.random()<.5)setTimeout(function(){tick(1700,.04,.013);},160);
}
},2400);
setInterval(function(){
if(cityMode!=="night")return;
var wins=document.querySelectorAll(".win:not(.sleepy):not(.redlit)");
if(!wins.length)return;
pick(Array.prototype.slice.call(wins)).classList.toggle("lit");
},900);
}
