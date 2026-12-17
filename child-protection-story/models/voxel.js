"use strict";

/* ---------- DOM 立體方塊人模型 ---------- */
function cube(cls,x,y,w,h,d,c,cs,ct,front,right,top,extra){
  return `<div class="cube ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;--w:${w}px;--h:${h}px;--d:${d}px;--c:${c};--cs2:${cs};--ct:${ct};${extra||""}">`+
    `<div class="face front">${front||""}</div><div class="face right">${right||""}</div><div class="face top">${top||""}</div></div>`;
}

function headFront(st){
  let fringe='<div class="vFringe"><i></i><i></i><i></i><i></i><i></i><i></i></div>';
  if(st.kind==="cap")fringe+='<div class="vCapBrim"></div>';
  return fringe+'<span class="vEar l"></span><span class="vEar r"></span>'+
    '<span class="vBrow l"></span><span class="vBrow r"></span>'+
    '<span class="vEye l"><i class="vPupil"></i></span><span class="vEye r"><i class="vPupil"></i></span>'+
    '<span class="vNose"></span><span class="vCheek l"></span><span class="vCheek r"></span>'+
    ((st.kind==="teacher"||st.glasses)?'<span class="vGlasses"></span>':"")+
    (st.sunglasses?'<span style="position:absolute;top:56px;left:14px;right:14px;height:26px;background:#101418;box-shadow:inset -18px 0 rgba(255,255,255,.22)"></span>':"")+
    (st.mask?'<span style="position:absolute;top:88px;left:26px;right:26px;height:34px;background:#546e7a;box-shadow:inset 0 -8px rgba(0,0,0,.25),inset 0 6px rgba(255,255,255,.25)"></span>':"")+
    (st.beard?'<span style="position:absolute;top:92px;left:18px;right:18px;height:26px;background:'+st.hair+';opacity:.92;box-shadow:inset 0 -8px rgba(0,0,0,.3)"></span>':"")+
    '<span class="vMouth"><i class="vTeeth"></i></span>';
}

function hornWrap(x,y,flip){
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:44px;height:58px;transform-style:preserve-3d">`+
    cube("",flip?18:0,34,26,24,24,"#2a123f","#170a1f","#2a123f")+
    cube("",flip?10:14,16,20,20,20,"#2a123f","#170a1f","#2a123f")+
    cube("",flip?2:28,0,14,17,15,"#e23b3b","#a51f3d","#ff8fab")+'</div>';
}

function makeChar(key,expr,scale,donkey){
  const st=CHAR_STYLE[key];
  const c=document.createElement("div");
  c.className="char"+(key==="devil"?" devilChar":"")+(expr?" expr-"+expr:"");
  if(scale)c.style.setProperty("--cs",scale);
  const vars=`--hair:${st.hair};--skin:${st.skin};--skinSide:${st.skinSide};--shirt:${st.shirt};--pants:${st.pants}`;
  const longHair=["ponytail","bob","teacher","twin","long","bun"].includes(st.kind);
  const head=cube("headCube",39,26,132,118,102,st.skin,st.skinSide,st.hair,headFront(st),
    `<div class="vSideHair${longHair?" long":""}"></div>`,
    '<span class="vTuft" style="left:16px;top:14px;width:34px;height:26px"></span><span class="vTuft" style="left:66px;top:44px;width:40px;height:28px"></span>');
  let back="";
  if(st.kind==="hood")back=cube("",30,18,150,132,60,st.shirt,st.shirtSide,st.shirtTop,"","","",'transform:translateZ(-42px)');
  if(st.kind==="devil")back='<div class="vCape"></div>';
  if(st.kind==="twin")back='<div class="vPonytail" style="left:2px;top:44px;width:30px;height:118px;transform:translateZ(-12px)">'+
    cube("",0,0,26,50,24,st.hair,st.hair,st.hair)+cube("",3,46,20,44,20,st.hair,st.hair,st.hair)+cube("",6,86,15,28,15,st.shirt,st.shirtSide,st.shirtTop)+'</div>'+
    '<div class="vPonytail" style="left:178px;top:44px;width:30px;height:118px;transform:translateZ(-12px)">'+
    cube("",0,0,26,50,24,st.hair,st.hair,st.hair)+cube("",3,46,20,44,20,st.hair,st.hair,st.hair)+cube("",6,86,15,28,15,st.shirt,st.shirtSide,st.shirtTop)+'</div>';
  if(st.kind==="long")back=cube("",34,30,142,190,44,st.hair,st.hair,st.hair,"","","",'transform:translateZ(-44px)');
  if(st.kind==="ponytail")back=`<div class="vPonytail" style="left:166px;top:40px;width:34px;height:132px;transform:translateZ(-12px)">`+
    cube("",0,0,30,54,28,st.hair,"#3d2415",st.hair)+cube("",4,50,24,48,22,st.hair,"#3d2415",st.hair)+
    cube("",7,94,17,32,17,"#ff5d8f","#d63d70","#ff8fab")+'</div>';
  let donkeyExtra="";
  if(donkey>0){
    const earH=[0,34,58,78,96][donkey], earW=[0,18,22,26,30][donkey];
    const ear=(x,flip)=>cube("",x,26-earH,earW,earH+16,20,"#9aa5ad","#6e7a82","#b8c2c9",
      '<span style="position:absolute;left:4px;right:4px;top:6px;bottom:8px;background:#f4a7b9"></span>',
      "","",`transform:rotateZ(${flip?14:-14}deg);transform-origin:bottom center`);
    donkeyExtra+=ear(52,false)+ear(132,true);
    if(donkey>=2)donkeyExtra+=`<div style="position:absolute;left:34px;top:216px;width:26px;height:96px;transform:translateZ(-34px) rotateZ(12deg);transform-style:preserve-3d">`+
      cube("",6,0,14,58,14,"#8b98a1","#62707a","#aab6be")+cube("",0,54,26,42,22,"#4a3a2a","#33261a","#5d4a36")+'</div>';
    if(donkey>=3)donkeyExtra+=cube("",62,92,86,52,34,"#c3ccd2","#93a1a9","#d7dee3",
      '<span style="position:absolute;left:16px;top:16px;width:12px;height:16px;background:#37474f"></span><span style="position:absolute;right:16px;top:16px;width:12px;height:16px;background:#37474f"></span><span style="position:absolute;left:24px;right:24px;bottom:4px;height:12px;background:#fff;box-shadow:inset 0 0 0 3px #90a4ae"></span>',
      "","","transform:translateZ(58px)");
    if(donkey>=4)donkeyExtra+=cube("",44,20,122,34,104,"#8b98a1","#62707a","#aab6be");
  }
  let topExtra="";
  if(st.kind==="devil")topExtra=hornWrap(31,-26,false)+hornWrap(135,-26,true);
  if(st.kind==="teacher"||st.kind==="bun")topExtra=cube("",88,-4,36,34,34,st.hair,st.hair,st.hair);
  if(st.kind==="spiky")topExtra=cube("",52,-14,26,34,30,st.hair,st.hair,st.hair)+
    cube("",92,-22,28,42,30,st.hair,st.hair,st.hair)+cube("",132,-12,26,32,30,st.hair,st.hair,st.hair);
  if(st.kind==="cap")topExtra=cube("",45,12,120,34,104,st.capColor||"#e63946",st.capColor||"#b71c2e",st.capColor||"#ff6b7a");
  if(st.kind==="god")topExtra=cube("",62,-26,86,14,60,"#ffd83d","#d9a62e","#ffe082")+
    cube("",6,150,44,96,16,"#ffffff","#cfd8dc","#ffffff","","","",'transform:translateZ(-30px) rotateZ(18deg)')+
    cube("",160,150,44,96,16,"#ffffff","#cfd8dc","#ffffff","","","",'transform:translateZ(-30px) rotateZ(-18deg)');
  if(st.kind==="qing"||st.kind==="xiaoan")topExtra+=cube("",150,30,20,20,20,"#ffd83d","#d9a62e","#ffe082");
  const torsoFront='<span class="vCollar"></span>'+
    (st.apron?'<span style="position:absolute;top:20px;left:16px;right:16px;bottom:6px;background:#fff8e7;box-shadow:inset 0 -10px rgba(0,0,0,.12)"></span><span class="vPocket"></span>':
     st.kind==="hood"?'<span class="vZip"></span><span class="vPocket"></span>':
     st.kind==="teacher"?'<span class="vStripe"></span><span class="vBadge">✓</span><span class="vPocket"></span>':
     st.kind==="devil"?'<span class="vStripe" style="background:#e23b3b"></span><span class="vBelt"></span>':
     '<span class="vStripe"></span><span class="vBelt"></span>')+
    (st.badge?'<span class="vBadge">'+st.badge+'</span>':"");
  const armFront='<span class="vSleeve"></span><span class="vHand"></span>';
  const legFront='<span class="vPants"></span><span class="vCuff"></span>';
  const skirt=(["ponytail","bob","twin","long"].includes(st.kind))
    ? cube("",47,214,116,36,68,st.shirtSide,st.shirtSide,st.shirt,"<span class=\"vStripe\" style=\"top:8px\"></span>") : "";
  let item="";
  if(key==="yu"||key==="qing")item=cube("",164,212,36,54,11,"#17203a","#0d1327","#2b3350",
    '<span style="position:absolute;left:5px;top:6px;right:5px;height:34px;background:#cdeaff"></span><span style="position:absolute;left:8px;top:11px;width:16px;height:7px;background:#3867e8"></span><span style="position:absolute;right:8px;top:23px;width:16px;height:7px;background:#e23b3b"></span>',
    "","",'transform:translateZ(52px) rotateY(14deg)');
  if(key==="teacher")item=cube("",158,196,56,56,10,"#eafaf2","#a9e5c8","#ffffff",
    '<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:900;color:#0e7c86">✓</span>',
    "","",'transform:translateZ(50px) rotateY(12deg)');
  if(key==="devil")item=cube("",166,214,34,34,30,"#e23b3b","#a51f3d","#ff8fab",
    '<span style="position:absolute;left:12px;top:0;width:9px;height:34px;background:#ffd83d"></span><span style="position:absolute;left:0;top:12px;width:34px;height:9px;background:#ffd83d"></span>',
    "","",'transform:translateZ(48px)');
  if(key==="azhe")item=cube("",162,216,38,38,38,"#ffd166","#d9a62e","#ffe082",
    '<span style="position:absolute;left:0;right:0;top:14px;height:9px;background:#e63946"></span>','<span style="position:absolute;left:0;right:0;top:14px;height:9px;background:#e63946"></span>',"",'transform:translateZ(46px)');
  if(key==="xiaoan")item=cube("",160,208,42,52,12,"#fff3d6","#e8cf9e","#ffffff",
    '<span style="position:absolute;left:7px;top:9px;right:7px;height:7px;background:#9b5de5"></span><span style="position:absolute;left:7px;top:24px;right:14px;height:7px;background:#cdb4db"></span>',
    "","",'transform:translateZ(50px) rotateY(12deg)');
  if(st.item==="phone")item=cube("",164,212,36,54,11,"#17203a","#0d1327","#2b3350",
    '<span style="position:absolute;left:5px;top:6px;right:5px;height:34px;background:#cdeaff"></span>',
    "","",'transform:translateZ(52px) rotateY(14deg)');
  if(st.item==="book"||st.item==="clipboard")item=cube("",160,208,42,52,12,"#fff3d6","#e8cf9e","#ffffff",
    '<span style="position:absolute;left:7px;top:9px;right:7px;height:7px;background:'+st.shirt+'"></span><span style="position:absolute;left:7px;top:24px;right:14px;height:7px;background:#cdb4db"></span>',
    "","",'transform:translateZ(50px) rotateY(12deg)');
  if(st.item==="ball")item=cube("",162,216,38,38,38,"#ffffff","#cfd8dc","#ffffff",
    '<span style="position:absolute;left:0;right:0;top:14px;height:9px;background:#e63946"></span><span style="position:absolute;top:0;bottom:0;left:14px;width:9px;background:#3867e8"></span>',
    "","",'transform:translateZ(46px)');
  if(st.item==="bag")item=cube("",160,222,44,40,20,"#ffb703","#d99400","#ffd60a",
    '<span style="position:absolute;left:8px;top:-12px;width:28px;height:14px;border:6px solid #8a5a2b;border-bottom:0"></span>',
    "","",'transform:translateZ(48px)');
  if(st.item==="gift")item=cube("",160,214,42,42,36,"#e63946","#a4133c","#ff6b7a",
    '<span style="position:absolute;left:17px;top:0;width:8px;height:42px;background:#ffd83d"></span><span style="position:absolute;left:0;top:17px;width:42px;height:8px;background:#ffd83d"></span>',
    "","",'transform:translateZ(48px)');
  if(st.item==="camera")item=cube("",158,214,48,34,22,"#17203a","#0d1327","#2b3350",
    '<span style="position:absolute;left:14px;top:7px;width:20px;height:20px;border-radius:50%;background:#bfeaff;box-shadow:inset 0 0 0 5px #3867e8"></span>',
    "","",'transform:translateZ(50px)');
  if(st.item==="cane")item=cube("",178,196,10,104,10,"#8a5a2b","#5a3a1a","#a96f35",
    "","","",'transform:translateZ(44px) rotateZ(6deg)');
  c.innerHTML=`<div class="voxScale" style="${vars}"><div class="voxShadow"></div><div class="vox">`+
    back+
    cube("vLegL",62,236,38,60,44,st.pants,st.pantsSide,st.pants,legFront,legFront)+
    cube("vLegR",110,236,38,60,44,st.pants,st.pantsSide,st.pants,legFront,legFront)+
    cube("",57,290,47,21,64,st.shoes,st.shoesSide,st.shoes,'<span class="vShoeToe"></span>','<span class="vShoeToe"></span>','<span class="vLaces"></span>','transform:translateZ(9px)')+
    cube("",105,290,47,21,64,st.shoes,st.shoesSide,st.shoes,'<span class="vShoeToe"></span>','<span class="vShoeToe"></span>','<span class="vLaces"></span>','transform:translateZ(9px)')+
    cube("torsoCube",57,148,96,88,58,st.shirt,st.shirtSide,st.shirtTop,torsoFront,'<span class="vStripe"></span>')+
    skirt+
    cube("vArmL",19,152,34,90,40,st.shirt,st.shirtSide,st.shirtTop,armFront,armFront)+
    cube("vArmR",157,152,34,90,40,st.shirt,st.shirtSide,st.shirtTop,armFront,armFront)+
    head+topExtra+donkeyExtra+item+
    `</div></div>`;
  return c;
}
