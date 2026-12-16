"use strict";
/* ===== 虛擬方塊照片渲染與放大檢視 ===== */
function pixHTML(kind){
var art=ART[kind]||ART.chat;
var w=Math.max.apply(null,art.rows.map(function(r){return r.length;}));
var cells="";
art.rows.forEach(function(row){
var r=(row+"....................").slice(0,w);
for(var i=0;i<w;i++){cells+='<i style="background:'+(art.pal[r[i]]||"#fff")+'"></i>';}
});
return '<span class="pix" style="grid-template-columns:repeat('+w+',1fr)">'+cells+'</span>';
}

function photoHTML(kind,label,flaw){
return '<button class="photo" data-photo="'+kind+'" data-label="'+esc(label)+'" data-flaw="'+esc(flaw||"")+'" aria-label="方塊照片：'+esc(label)+'，點我放大檢視">'+
pixHTML(kind)+'<span class="capbar"><span>'+esc(label)+'</span><span>點我放大</span></span></button>';
}

function bindPhotoViewer(){
document.addEventListener("click",function(e){
var ph=e.target.closest?e.target.closest(".photo"):null;
if(!ph||ph.dataset.static)return;
ensureAudio();tick(1400,.05,.05);
if(curRec){
curRec.photoZooms++;
logAction("inspect","放大檢視方塊照片：「"+ph.dataset.label+"」尋找破綻");
}
$("photoTitle").textContent="放大看："+ph.dataset.label;
$("photoBig").innerHTML='<div class="photo" data-static="1">'+pixHTML(ph.dataset.photo)+
'<span class="capbar"><span>'+esc(ph.dataset.label)+'</span><span>虛擬方塊照片</span></span></div>';
$("photoFlaw").textContent=ph.dataset.flaw||"放大看細節：背景、臉孔、手指、影子、招牌文字，有沒有不合理的地方？照片會說話，但也會說謊。";
$("photoView").classList.add("on");photoOpen=true;
});
$("photoClose").onclick=function(){$("photoView").classList.remove("on");photoOpen=false;};
}
