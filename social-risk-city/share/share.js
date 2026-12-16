(()=>{"use strict";
const get=id=>document.getElementById(id), field=get("eduShareUrl"), status=get("eduShareNotice");
get("eduCopy").addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText(field.value);status.textContent="已複製遊戲連結。";}
 catch{field.hidden=false;field.focus();field.select(); status.textContent="請複製已選取的遊戲網址。";}
});
const nativeShare=get("eduNative");
if(typeof navigator.share==="function"){
 nativeShare.hidden=false;
 nativeShare.addEventListener("click",async()=>{
  try{await navigator.share({title:"小宇與小晴的社群世界",text:"學生社群安全教學｜免費、免密碼",url:field.value});}
  catch(e){if(e.name!=="AbortError"){field.hidden=false;field.focus();field.select();status.textContent="也可以複製網址再貼到其他社群。";}}
 });
}
})();