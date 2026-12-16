"use strict";
var consequenceTimer=null;
function closeConsequence(){
 clearTimeout(consequenceTimer);consequenceTimer=null;
 $("consequenceScene").classList.add("off");
 document.querySelector(".wrap").inert=false;
}
function showConsequence(item){
 var box=$("consequenceScene"),visual=$("consequenceVisual"),police=item.kind==="police";
 document.querySelector(".wrap").inert=true;
 visual.replaceChildren();visual.className="chain-scene "+(police?"chain-police":"chain-missing");
 $("consequenceTitle").textContent=police?"警方介入，家長陪同":"家長的尋人貼文";
 $("consequenceText").textContent=item.details;
 if(police){
  var ride=document.createElement("div"),kid=document.createElement("div");
  ride.className="chain-police-car";
  ride.innerHTML=policeCruiserHTML();
  kid.className="chain-walk-kid";
  kid.innerHTML='<div class="chain-kid-scale">'+characterHTML(heroGender==="girl"?"heroGirl":"hero")+'</div>';
  visual.append(kid,ride);
  addSys("警方已到場。監護人陪同主角接受了解，不是公開貼身分或在網路公審。");
 }else{
  var card=document.createElement("article");
  card.className="chain-parent-post";
  var tag=document.createElement("small");tag.textContent="家長 · 著急尋人";
  var copy=document.createElement("strong");copy.textContent="我的小孩不見了";
  card.append(tag,copy);visual.appendChild(card);
  addPost({name:"焦急的家長",handle:"@family_notice",color:"#6250b2",text:"我的小孩不見了",likes:0},"advisorpost");
 }
 function next(){
  if(phase!=="consequence")return;
  closeConsequence();showEnd(false);
 }
 $("consequenceNext").onclick=next;
 box.classList.remove("off");$("consequenceNext").focus({preventScroll:true});
 consequenceTimer=setTimeout(next,7100);
}
