"use strict";
var CHARCFG={
hero:{skin:"#ffd9a8",skinSide:"#e8b57e",hair:"#3a2c22",shirt:"#3867e8",shirtSide:"#274da8",shirtTop:"#5b86f2",pants:"#2b3350",pantsSide:"#1d2338",shoes:"#e23b3b",shoesSide:"#b02a2a",faceCls:"heroface"},
heroGirl:{skin:"#ffe4c4",skinSide:"#efb986",hair:"#5a3420",shirt:"#ff9ebb",shirtSide:"#e07798",shirtTop:"#ffb8ce",skirt:"#4c5a99",skirtSide:"#354175",skirtTop:"#6878ba",pants:"#ffe4c4",pantsSide:"#efb986",shoes:"#ff5c8a",shoesSide:"#d93d6b",faceCls:"heroface girlface",ponytail:true,hairTie:"#ff5c8a"},
advisor:{skin:"#ffe0b8",skinSide:"#edb87f",hair:"#6b3f22",shirt:"#1d9e6c",shirtSide:"#147a50",shirtTop:"#35bd84",pants:"#24506b",pantsSide:"#18384c",shoes:"#f5b301",shoesSide:"#c78f00",faceCls:"advisorface",cap:true,ponytail:true,badge:true},
demon:{skin:"#b388d9",skinSide:"#8e63b8",hair:"#24102f",shirt:"#4a2456",shirtSide:"#33173d",shirtTop:"#5f3170",pants:"#24102f",pantsSide:"#170a1f",shoes:"#17102a",shoesSide:"#0d0819",faceCls:"demonface hair-spiky",horns:true,cape:true}
};
/* ===== 立體方塊角色、小動物與頭像產生器 ===== */
function cube(cls,x,y,w,h,d,c,cs,ct,front,right,top,extra){
return '<div class="cube '+cls+'" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;'+
'--w:'+w+'px;--h:'+h+'px;--d:'+d+'px;--c:'+c+';--cs:'+cs+';--ct:'+ct+';'+(extra||"")+'">'+
'<div class="face front">'+(front||"")+'</div><div class="face right">'+(right||"")+'</div>'+
'<div class="face top">'+(top||"")+'</div></div>';
}

function headFront(cfg){
var fringe='<div class="fringe"><i></i><i></i><i></i><i></i><i></i><i></i></div>';
if(cfg.cap)fringe+='<div class="capbrim"></div>';
return fringe+'<span class="ear3 l"></span><span class="ear3 r"></span>'+
'<span class="brow3 l"></span><span class="brow3 r"></span>'+
'<span class="eye3 l"><i class="pupil"></i></span><span class="eye3 r"><i class="pupil"></i></span>'+
'<span class="nose3"></span><span class="cheek3 l"></span><span class="cheek3 r"></span>'+
'<span class="mouth3"><i class="teeth"></i></span>';
}

function hornWrap(x,y,flip,color,dark){
return '<div class="horn-wrap" style="left:'+x+'px;top:'+y+'px;width:44px;height:58px">'+
cube("",flip?18:0,34,26,24,24,color,dark,color)+
cube("",flip?10:14,16,20,20,20,color,dark,color)+
cube("",flip?2:28,0,14,17,15,color,dark,color)+'</div>';
}

function characterHTML(type){
var isHead=(type==="demonHead"),cfg=CHARCFG[isHead?"demon":type];
var vars="--hair:"+cfg.hair+";--skin:"+cfg.skin+";--skinSide:"+cfg.skinSide+";--shirt:"+cfg.shirt+";--pants:"+cfg.pants+";--cap:#147a50";
var headX=isHead?14:39,headY=isHead?34:26;
var head=cube("head-cube",headX,headY,132,118,102,cfg.skin,cfg.skinSide,cfg.hair,headFront(cfg),
'<div class="sidehair'+(cfg.ponytail?" long":"")+'"></div>',
'<span class="topTuft" style="left:16px;top:14px;width:34px;height:26px"></span><span class="topTuft" style="left:66px;top:44px;width:40px;height:28px"></span>');
var horns=(type==="advisor")?"":hornWrap(headX-8,headY-52,false,cfg.horns||isHead?"#2a123f":"#e23b3b","#170a1f")+
hornWrap(headX+96,headY-52,true,cfg.horns||isHead?"#2a123f":"#e23b3b","#170a1f");
if(isHead)return '<div class="vox head-only '+cfg.faceCls+'" style="'+vars+'">'+
'<div class="cape" style="left:6px;top:96px;width:148px;height:64px"></div>'+head+horns+
cube("",57,148,46,14,40,cfg.shirt,cfg.shirtSide,cfg.shirtTop)+'</div>';
var isHero=(type==="hero"||type==="heroGirl");
var isGirl=(type==="heroGirl");
var torsoFront='<span class="collar"></span>';
if(type==="hero")torsoFront+='<span class="zipper"></span><span class="pocket"></span>';
if(isGirl)torsoFront='<span class="girl-collar"></span><span class="girl-bow"><i></i></span><span class="girl-heart">♥</span><span class="girl-hem"></span>';
if(type==="advisor")torsoFront+='<span class="shirtstripe"></span><span class="badge3">✓</span><span class="pocket"></span>';
if(type==="demon")torsoFront+='<span class="suitV"></span><span class="shirtstripe" style="background:#e23b3b"></span>';
var armFront=isGirl?'<span class="sleeve girl-sleeve"></span><span class="hand"></span>':'<span class="sleeve"></span><span class="hand"></span>';
var legFront=isGirl?'<span class="girl-leg"></span><span class="girl-sock"></span>':'<span class="pants"></span><span class="cuff"></span>';
var skirtCube=isGirl?cube("girl-skirt",51,218,108,36,66,cfg.skirt,cfg.skirtSide,cfg.skirtTop,'<span class="pleats"></span><span class="skirt-trim"></span>','<span class="pleats"></span><span class="skirt-trim"></span>'):"";
var headBow=isGirl?'<div class="girl-headbow" style="left:112px;top:12px">'+
  cube("",0,6,18,14,12,"#ff5c8a","#d93d6b","#ff8fab")+
  cube("",26,6,18,14,12,"#ff5c8a","#d93d6b","#ff8fab")+
  cube("",16,8,12,11,14,"#ffd83d","#e59f1a","#fff3b0")+'</div>':"";
var item="";
if(isHero)item=cube("item",164,212,36,54,11,"#17203a","#0d1327","#2b3350",
'<span style="position:absolute;left:5px;top:6px;right:5px;height:34px;background:#cdeaff"></span><span style="position:absolute;left:8px;top:11px;width:16px;height:7px;background:#3867e8"></span><span style="position:absolute;right:8px;top:23px;width:16px;height:7px;background:#e23b3b"></span>',"","",'transform:translateZ(52px) rotateY(14deg)');
if(type==="advisor")item=cube("item",158,196,56,56,10,"#eafaf2","#a9e5c8","#ffffff",
'<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:900;color:#1d9e6c">✓</span>',"","",'transform:translateZ(50px) rotateY(12deg)');
if(type==="demon")item=cube("item",166,214,34,34,30,"#e23b3b","#a51f3d","#ff8fab",
'<span style="position:absolute;left:12px;top:0;width:9px;height:34px;background:#ffd83d"></span><span style="position:absolute;left:0;top:12px;width:34px;height:9px;background:#ffd83d"></span>',"","",'transform:translateZ(48px)');
var tieCol=cfg.hairTie||"#f5b301";
return '<div class="vox '+cfg.faceCls+'" style="'+vars+'">'+
(cfg.cape?'<div class="cape"></div>':isHero?'<div class="cape hero-cape"></div>':"")+
(cfg.ponytail?'<div class="ponytail" style="left:158px;top:44px;width:30px;height:120px;transform:translateZ(-34px)">'+
cube("",0,0,28,52,26,cfg.hair,"#4e2d16",cfg.hair)+cube("",4,48,22,46,20,cfg.hair,"#4e2d16",cfg.hair)+
cube("",8,90,15,30,15,tieCol,tieCol,tieCol)+'</div>':"")+
cube("leg-l",62,236,38,60,44,cfg.pants,cfg.pantsSide,cfg.pants,legFront,legFront)+
cube("leg-r",110,236,38,60,44,cfg.pants,cfg.pantsSide,cfg.pants,legFront,legFront)+
skirtCube+
cube("",57,290,47,21,64,cfg.shoes,cfg.shoesSide,cfg.shoes,'<span class="shoetoe"></span>','<span class="shoetoe"></span>',isGirl?'<span class="girl-strap"></span>':'<span class="laces"></span>','transform:translateZ(9px)')+
cube("",105,290,47,21,64,cfg.shoes,cfg.shoesSide,cfg.shoes,'<span class="shoetoe"></span>','<span class="shoetoe"></span>',isGirl?'<span class="girl-strap"></span>':'<span class="laces"></span>','transform:translateZ(9px)')+
cube("torso-cube",57,148,96,isGirl?76:88,58,cfg.shirt,cfg.shirtSide,cfg.shirtTop,torsoFront,isGirl?'<span class="girl-hem"></span>':'<span class="shirtstripe"></span>')+
cube("arm-l",19,152,34,isGirl?86:90,40,cfg.shirt,cfg.shirtSide,cfg.shirtTop,armFront,armFront)+
cube("arm-r",157,152,34,isGirl?86:90,40,cfg.shirt,cfg.shirtSide,cfg.shirtTop,armFront,armFront)+
head+headBow+horns+item+'</div>';
}

function mountCharacters(){
document.querySelectorAll("[data-char]").forEach(function(mount){
var type=mount.getAttribute("data-char"),scale=parseFloat(mount.getAttribute("data-scale")||"1");
var bw=(type==="demonHead"?160:210),bh=(type==="demonHead"?164:318);
mount.style.width=Math.round(bw*scale)+"px";mount.style.height=Math.round(bh*scale)+"px";
mount.innerHTML='<div class="vox-scale" style="width:'+bw+'px;height:'+bh+'px;transform:scale('+scale+')">'+
'<div class="vox-shadow"></div>'+characterHTML(type)+'</div>';
});
}

/* ===== 方塊小動物：程式動畫翻滾 / 搖尾 / 吐舌 / 揮爪 ===== */
function animalHTML(kind){
var isCat=kind==="cat";
var body=isCat?"#f59e42":"#c98a5e",bodyS=isCat?"#d97c26":"#a66a42",belly="#fff3e0",dark="#5b3a22";
var headFrontA='<span style="position:absolute;top:16px;left:12px;width:9px;height:12px;background:#17203a"></span>'+
'<span style="position:absolute;top:16px;right:12px;width:9px;height:12px;background:#17203a"></span>'+
'<span style="position:absolute;top:32px;left:50%;margin-left:-6px;width:12px;height:9px;background:'+(isCat?"#e64980":"#2b2119")+'"></span>'+
(isCat?'<span style="position:absolute;top:44px;left:6px;width:16px;height:3px;background:#fff"></span><span style="position:absolute;top:44px;right:6px;width:16px;height:3px;background:#fff"></span>'
:'<span class="tongue" style="position:absolute;top:44px;left:50%;margin-left:-8px;width:16px;height:22px;background:#ff8fab;border-radius:0 0 8px 8px"></span>');
var stripes=isCat?'<span style="position:absolute;left:14px;top:0;width:9px;height:26px;background:#d97c26"></span><span style="position:absolute;left:38px;top:0;width:9px;height:30px;background:#d97c26"></span><span style="position:absolute;right:14px;top:0;width:9px;height:26px;background:#d97c26"></span>'
:'<span style="position:absolute;right:10px;top:12px;width:26px;height:22px;background:#8a5a33"></span>';
return '<div class="animal-roll"><div style="position:relative;width:170px;height:150px;perspective:700px">'+
'<div style="position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(-8deg) rotateY(-24deg)">'+
'<div class="tailwag" style="position:absolute;left:8px;top:52px;width:44px;height:16px;transform-style:preserve-3d">'+
cube("",0,0,42,15,15,body,bodyS,body,"","","",'transform:rotateZ(-24deg)')+
cube("",-8,-8,16,15,15,isCat?belly:dark,bodyS,body)+'</div>'+
cube("",44,58,86,54,52,body,bodyS,body,
stripes+'<span class="bellypatch" style="position:absolute;left:16px;right:16px;bottom:4px;height:30px;background:'+belly+';border-radius:14px 14px 4px 4px"></span>')+
cube("pawwave",52,106,18,34,18,body,bodyS,belly,'<span style="position:absolute;bottom:0;left:0;right:0;height:11px;background:'+belly+'"></span>')+
cube("pawwave",104,106,18,34,18,body,bodyS,belly,'<span style="position:absolute;bottom:0;left:0;right:0;height:11px;background:'+belly+'"></span>',"","",'animation-delay:-.35s')+
cube("",104,22,60,56,48,body,bodyS,body,headFrontA)+
'<div class="earflop" style="position:absolute;left:106px;top:2px;width:20px;height:26px;transform-style:preserve-3d">'+
cube("",0,0,isCat?17:20,26,16,isCat?body:dark,bodyS,body,
isCat?'<span style="position:absolute;inset:5px;background:#ffb3c7"></span>':"")+'</div>'+
'<div class="earflop" style="position:absolute;left:142px;top:2px;width:20px;height:26px;transform-style:preserve-3d;animation-delay:-.6s">'+
cube("",0,0,isCat?17:20,26,16,isCat?body:dark,bodyS,body,
isCat?'<span style="position:absolute;inset:5px;background:#ffb3c7"></span>':"")+'</div>'+
cube("",100,72,66,11,50,isCat?"#e64980":"#e23b3b","#b02a2a","#ff8fab",
'<span style="position:absolute;left:50%;top:2px;margin-left:-5px;width:10px;height:10px;background:#ffd83d"></span>')+
'</div></div></div><span class="atag">'+(isCat?"小貓翻肚中":"小狗搖尾巴")+'</span>';
}

function showAnimal(kind){
var a=$("animal");
if(!kind){a.className="animal";a.innerHTML="";return;}
a.className="animal on "+kind;a.innerHTML=animalHTML(kind);
}

function avatarHTML(color,isDemon,seed){
var hairs=["#3a2c22","#6b3f22","#17203a","#b5651d","#c2255c","#2b8a3e"];
var hair=isDemon?"#24102f":hairs[(seed||0)%hairs.length];
var skin=isDemon?"#b388d9":"#ffd9a8";
return '<div class="avatar" style="background:'+skin+';--shirt:'+color+';--hair:'+hair+'">'+
(isDemon?'<span class="av-horn l"></span><span class="av-horn r"></span>':"")+
'<span class="av-hair"></span><span class="av-eye l"></span><span class="av-eye r"></span><span class="av-mouth"></span></div>';
}
