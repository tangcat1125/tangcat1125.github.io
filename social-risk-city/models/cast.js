"use strict";
function rigDanceCharacter(m){
 function joint(model,parts,x,y,kind,side){
  var el=document.createElement("div");el.className="dance-joint "+kind+" "+side;
  el.style.left=x+"px";el.style.top=y+"px";
  parts.forEach(function(part){if(!part)return;
   part.style.left=(parseFloat(part.style.left)-x)+"px";part.style.top=(parseFloat(part.style.top)-y)+"px";el.appendChild(part);
  });
  model.prepend(el);
 }
  var shoes=Array.from(m.children).filter(function(el){return el.querySelector(".shoetoe");});
  joint(m,[m.querySelector(".arm-l")],36,155,"wing","left");
  joint(m,[m.querySelector(".arm-r")],174,155,"wing","right");
  joint(m,[m.querySelector(".leg-l"),shoes[0]],81,238,"step","left");
  joint(m,[m.querySelector(".leg-r"),shoes[1]],129,238,"step","right");
 return shoes;
}
/* Reuse the actual game meshes. Each joint keeps the native model dimensions. */
function mountEndingCast(root,isDark,heroGender){
 root.replaceChildren();root.classList.remove("in-ring","bowing");
 function node(tag,cls,parent){var el=document.createElement(tag);el.className=cls;parent.appendChild(el);return el;}
 function dancer(parent,markup,cls,i){
  var slot=node("div","dance-slot "+cls,parent),drive=node("div","dance-drive",slot);
  drive.style.setProperty("--offset",(-i*.14)+"s");
  drive.innerHTML=markup;
  return drive;
 }
 var crowd=node("div","dance-crowd",root),i=0;
 ROLES.forEach(function(role){
  for(var k=0;k<role.n;k++,i++){
   var slot=dancer(crowd,tinyHTML(role,i),"dance-neighbor tiny",i).parentNode;
   slot.style.setProperty("--grid-x",(9+(i%8)*11.7)+"%");
   slot.style.setProperty("--grid-y",(35+Math.floor(i/8)*13)+"%");
  }
 });
 var lead=node("div","dance-leads",root);
 var selected=heroGender==="girl"?"heroGirl":"hero",other=heroGender==="girl"?"hero":"heroGirl";
 ["advisor",selected,other,"demon"].forEach(function(type,i){
  var d=dancer(lead,characterHTML(type),"dance-lead "+(i===1?"lead-center hero "+(isDark?"devil":"happy"):""),i);
  d.parentNode.style.setProperty("--line-x",(17+i*22)+"%");
  if(i===1)d.parentNode.classList.add("lead-center");
  var shoes=rigDanceCharacter(d.querySelector(".vox"));
  if(i===2||i===3){d.parentNode.dataset.kicker=String(i);shoes[i===2?0:1]?.classList.add("kick-shoe");}
 });
 var pets=node("div","dance-pets",root);
 ["cat","dog"].forEach(function(k,i){dancer(pets,animalHTML(k),"dance-pet",i+1);});
}
