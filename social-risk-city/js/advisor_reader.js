"use strict";
/* The on-screen label refers to reading size, not the separate in-game pin action. */
function updateAdvisorReader(){
 const b=$("advisorPin"),available=phase==="typing"&&!amplified;
 b.disabled=!available;
 b.textContent=amplified?"這則留言已置頂":available?"置頂這則留言":"本事件已結束";
 $("advisorReaderNote").textContent="閱讀時，遊戲暫停。";
}
function closeAdvisorReader(restoreFocus){
 const panel=$("advisorReader");
 const wasOpen=advisorReading;
 advisorReading=false;
 if(panel?.open)panel.close();
 if(restoreFocus!==false&&wasOpen)$("cityAdvisor").focus({preventScroll:true});
}
function openAdvisorReader(){
 const panel=$("advisorReader");
 if(!cur?.advisor||panel.open||!["typing","resolved","between"].includes(phase))return;
 $("advisorReaderTitle").textContent=heroText(cur.advisor.name);
 $("advisorReaderText").textContent=heroText(cur.advisor.text);
 updateAdvisorReader();
 advisorReading=true;
 panel.showModal();
 $("advisorReaderClose").focus({preventScroll:true});
}
function bindAdvisorReader(){
 const panel=$("advisorReader");
 $("cityAdvisor").onclick=openAdvisorReader;
 $("advisorReaderClose").onclick=()=>closeAdvisorReader();
 panel.addEventListener("cancel",e=>{e.preventDefault();closeAdvisorReader();});
 panel.addEventListener("close",()=>{if(advisorReading&&!panel.open)closeAdvisorReader();});
 panel.addEventListener("click",e=>{if(e.target!==panel)return;const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeAdvisorReader();});
 $("advisorPin").onclick=()=>{if(phase==="typing"&&!amplified)amplifyAdvisor();updateAdvisorReader();};
}
