"use strict";
/* The certificate and student-review entry, separate from the portable dance. */
function showEndingReport(sample){
 cancelDance(); phase="ended";
 var dark=endingMode==="demon",recap=$("endingRecap");recap.replaceChildren();
 var title=document.createElement("h1");
 title.textContent=sample?"示範獎狀｜還沒有遊玩紀錄":dark?"惡結局｜讓黑星停在故事裡":endingMode==="guardian"?"善結局｜你讓危險停下來":"提前結束｜這一局的回顧";
 recap.appendChild(title);
 var body=document.createElement("p");
 body.textContent=sample?"這張只供預覽。從主遊戲完成事件後，才會依照你這一局的選擇產生獎狀與分析。":dark?"這一局亮了五顆黑星。下次先停一下；如果已經傳了，也可以找大人幫忙。":endingMode==="guardian"?"你守完這一局，最後有 "+blackStars+" 顆黑星。回看關鍵選擇，下次就知道在哪裡踩煞車。":"還沒完成的事件不列入講評。";
 recap.appendChild(body);
 if(criticalEnding){var headline=document.createElement("p");headline.textContent=criticalEnding.details+" 下次可以："+criticalEnding.lesson;recap.appendChild(headline);}
 if(filmWarning){var warning=document.createElement("p");warning.setAttribute("role","status");warning.textContent=filmWarning;recap.appendChild(warning);}
 if(window.socialEndingTestRun){var note=document.createElement("p");note.textContent="教師測試：此處是模擬紀錄，不代表學生表現。";recap.appendChild(note);}
 var detail=document.createElement("details"),summary=document.createElement("summary");summary.textContent="重看這局的選擇與下一步";
 detail.appendChild(summary);endingLessons(true).forEach(function(c){detail.appendChild(makeLessonCard(c));});if(!sample)recap.appendChild(detail);
 renderStudentReport();
 if(window.socialEndingTestRun){
   var cert=$("certMount"),stamp=document.createElement("p");
   stamp.textContent="測試樣張｜非學生正式結果";stamp.className="ending-test-stamp";
   cert.prepend(stamp);
 }
 if(!sample)playBgm(dark?"bad":"good");
 $("endOverlay").classList.remove("off");$("endOverlay").querySelector(".sheet").scrollTop=0;
 title.tabIndex=-1;title.focus({preventScroll:true});
}
