"use strict";
/* Shared city citizen meshes (gameplay and standalone cast). */
function tinyHTML(role,idx){
var hairs=["#3a2c22","#6b3f22","#17203a","#b5651d","#7c3aed","#c2255c","#2b8a3e","#868e96"];
var skins=[["#ffd9a8","#e8b57e"],["#ffe0b8","#edb87f"],["#f0b98a","#cf8f5a"],["#c98a5e","#a66a42"]];
var pants=["#2b3350","#24506b","#5b3a6e","#386641","#7a4a2b","#343a40"];
var shoes=["#e23b3b","#f5b301","#3867e8","#ffffff","#1d9e6c"];
var hair=role.name==="惡魔引擎"?"#24102f":hairs[idx%hairs.length];
var skin=role.name==="惡魔引擎"?["#b388d9","#8e63b8"]:skins[idx%skins.length];
var style=idx%5,pant=pants[idx%pants.length],shoe=shoes[idx%shoes.length];
var delay='animation-delay:-'+(idx%7)*0.17+'s';
var headFrontH='<div class="fringe"><i></i><i></i><i></i></div>'+(style===2?'<span class="tiny-cap"></span>':"")+
'<span class="tiny-eye l"></span><span class="tiny-eye r"></span><span class="tiny-mouth"></span>';
var bodyFront='<span class="tiny-stripe"></span>'+(role.name==="查證守護者"?'<span class="tiny-badge"></span>':"");
var armF='<span class="sleeve"></span><span class="hand"></span>';
var legF='<span class="pants"></span><span class="cuff"></span>';
return '<span class="tbub"></span><div class="tiny-bob" style="'+delay+'"><div class="tiny-flip">'+
'<div class="tiny-vox" style="--hair:'+hair+';--skin:'+skin[0]+';--shirt:'+role.color+';--pants:'+pant+';--capc:'+shoe+'">'+
(style===1?'<span class="tiny-pony"></span>':"")+(style===4?'<span class="tiny-bun"></span>':"")+
(role.name==="惡魔引擎"?'<span class="tiny-horn l"></span><span class="tiny-horn r"></span>':"")+
cube("leg-l",10,35,7,11,7,pant,shade(pant,.72),pant,legF,legF,"",delay)+
cube("leg-r",19,35,7,11,7,pant,shade(pant,.72),pant,legF,legF,"",delay)+
cube("",9,44,9,4,11,shoe,shade(shoe==="#ffffff"?"#dee2e6":shoe,.72),shoe,"","","",'transform:translateZ(2px)')+
cube("",18,44,9,4,11,shoe,shade(shoe==="#ffffff"?"#dee2e6":shoe,.72),shoe,"","","",'transform:translateZ(2px)')+
cube("",9,20,18,16,12,role.color,shade(role.color,.7),shade(role.color,1.18),bodyFront,'<span class="tiny-stripe"></span>')+
cube("arm-l",3,21,6,15,7,role.color,shade(role.color,.7),role.color,armF,armF,"",delay)+
cube("arm-r",27,21,6,15,7,role.color,shade(role.color,.7),role.color,armF,armF,"",delay)+
cube("",8,2,20,18,16,skin[0],skin[1],hair,headFrontH,'<div class="sidehair'+(style===3?" long":"")+'"></div>')+
'</div></div></div>';
}
