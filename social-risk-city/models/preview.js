(() => {
"use strict";
const el=id=>document.getElementById("ml"+id);
const group=el("Group"), select=el("Model"), actor=el("Actor"), stage=el("Stage");
const angle=el("Angle"), play=el("Play");
let index=0, playing=false;
const entries={
 leads:[["小宇","hero"],["小晴","heroGirl"],["阿綠","advisor"],["陌生帳號","demon"],["陌生帳號頭像","demonHead"]].map(([name,id])=>({name,id,kind:"person"})),
 citizens:ROLES.flatMap(role=>Array.from({length:role.n},(_,i)=>({name:role.name+(role.n>1?" "+(i+1):""),role,kind:"citizen",id:index++}))),
 pets:[{name:"小貓",id:"cat",kind:"pet"},{name:"小狗",id:"dog",kind:"pet"}],
 vehicles:[{name:"白藍方塊巡邏車",kind:"vehicle"}]
};
function updateAngle(){stage.style.setProperty("--ml-angle",(-Number(angle.value))+"deg");}
function toggle(next){
 playing=next;
 stage.classList.toggle("ml-playing",playing);
 play.textContent=playing?"停止動作":"播放動作";
 play.setAttribute("aria-pressed",String(playing));
}
function render(){
 const item=entries[group.value][Number(select.value)]; if(!item) return;
 actor.dataset.kind=item.kind; actor.dataset.model=item.id||""; toggle(false);
 el("Name").textContent=item.name;
 const fixed=item.kind==="vehicle";
 angle.disabled=fixed||item.kind==="pet";
 el("AngleLabel").hidden=angle.disabled;
 play.disabled=item.id==="demonHead";
 if(item.kind==="person"){
   actor.innerHTML='<div class="ml-frame">'+characterHTML(item.id)+'</div>';
   if(item.id!=="demonHead")rigDanceCharacter(actor.querySelector(".vox"));
   actor.classList.toggle("ml-head-only",item.id==="demonHead");
 }else{
   actor.classList.remove("ml-head-only");
   if(item.kind==="citizen")actor.innerHTML='<div class="ml-frame tiny">'+tinyHTML(item.role,item.id)+'</div>';
   if(item.kind==="pet")actor.innerHTML='<div class="ml-frame">'+animalHTML(item.id)+'</div>';
   if(fixed)actor.innerHTML=policeCruiserHTML();
 }
 el("Hint").textContent=({person:item.id==="demonHead"?"可看頭像角度。":"拖動視角，或播放片尾恰恰，檢查手腳和鞋子。",citizen:"看城市居民原本的走路動作。",pet:"看原本的翻滾或搖尾動作。",vehicle:"使用遊戲場景的同一張巡邏車圖，可試看進場。"})[item.kind];
}
function list(){
 select.replaceChildren(...entries[group.value].map((item,i)=>new Option(item.name,String(i))));
 select.value="0";render();
}
group.addEventListener("change",list);select.addEventListener("change",render);
angle.addEventListener("input",updateAngle);play.addEventListener("click",()=>toggle(!playing));
updateAngle();list();
})();
