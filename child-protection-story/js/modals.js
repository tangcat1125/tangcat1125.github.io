"use strict";

/* ---------- 彈窗（保護卡、走過的路、老師分析、找人幫忙、暫停） ---------- */
function openModal(html){$("modalBody").innerHTML=html;$("modalOverlay").hidden=false;}
$("modalClose").addEventListener("click",()=>{$("modalOverlay").hidden=true;});
$("modalOverlay").addEventListener("click",e=>{if(e.target.id==="modalOverlay")$("modalOverlay").hidden=true;});

function openShields(){
  const items=Object.entries(SHIELDS).map(([id,sh])=>{
    const got=S&&S.shields.has(id);
    return `<div class="shieldItem ${got?"":"locked"}"><b>${got?"✓":"○"} ${sh.name}</b>
      <span>${got?sh.text.replaceAll("\n","<br>"):"這次沒有遇到這一題。"}</span></div>`;
  }).join("");
  openModal(`<h2>護盾卡（${S?S.shields.size:0}/${Object.keys(SHIELDS).length}）</h2>
    <p>護盾卡在結局行為分析時才頒發：守住的、和事後學到的，都在這裡。</p>
    <div class="shieldGrid">${items}</div>`);
}

function openMap(){
  const run=currentRunNodes();
  const rows=run.map(n=>{
    const hit=visited[n.id];
    const dots=["bad","mid","good"].map(k=>
      `<i class="${hit===k?"hit":""}">${hit===k?"✓":""}</i>`).join("");
    const placeTag=n.runPlace?`（${n.runPlace}）`:"";
    return `<div class="mapRow"><span class="mDay">第${["一","二","三","四","五","六","七"][(n.day||1)-1]}天</span>
      <span class="mTitle">${(n.title.split("：")[1]||n.title)+placeTag}</span><span class="mapDots">${dots}</span></div>`;
  }).join("");
  openModal(`<h2>走過的路（本場隨機因果路線）</h2>
    <p>每一場事件的順序和發生地點都會重新亂數洗牌，但因果鏈會維持「先因後果」。</p>
    ${rows}
    <p>先學會找大人，陌生人的威脅會變小。\n受紅菓爆紅短影片影響，更容易把個資拍進影片裡。\n裝了黃菓開放權限，後續就會爆發背景偷刷手機支付。\n幫同學保密自己扛，壓力會變大；截圖保存證據，自己和同學都用得上。</p>`.replaceAll("\n","<br>"));
}

function openFormula(){
  const L=S&&S.last;
  const live=L?`最近一次事件（第 ${L.day} 天）：
  k = 0.20×誘餌 + 0.30×隱私暴露 + 0.26×對方控制 − 0.02×保護 − 3.4 = ${L.k.toFixed(2)}
  D = 100 ÷ (1 + e^−k) = ${(100/(1+Math.exp(-L.k))).toFixed(1)}
  有效 D = D × 脆弱係數 ${L.V} × 交會 ${L.cross.toFixed(2)}${L.crossNote.length?"（"+L.crossNote.join("、")+"）":""} = ${L.D.toFixed(1)}
  累積 R = ${L.R.toFixed(1)}
  淨風險 N = R − P·e^−(R/50) = ${L.N.toFixed(1)} → ${LAMPS[lampOf(L.N)]}
  心裡壓力 B = ${Math.round(S.B)}，遊戲分數 = ${S.score}
  個資暴露度 = ${S.privacyExp}（每次交出個資就累積，越低越好）
  三層守護：自己 ${S.layerScore.self[0]}/${S.layerScore.self[1]}、同學 ${S.layerScore.mate[0]}/${S.layerScore.mate[1]}、家人 ${S.layerScore.family[0]}/${S.layerScore.family[1]}`
  :"還沒發生事件。做出第一個選擇後，這裡會顯示算式。";
  openModal(`<h2>老師分析：算式與行為紀錄</h2>
    <p>設計哲學：遊玩中不事前提醒、不頒卡，學生照平常直覺玩；系統紀錄選擇、反應時間、查帳號、查手機、放大照片、個資暴露、求助時機與平台停留，結局後才產生行為分析報告。紀錄只在本機當次遊戲，不收集真實個資、不上傳。</p>
    <p>危險不是慢慢加的。它會變快、會累積，也會突然跳很高。</p>
    <div class="formulaBox">${live}</div>
    <p><b>S 曲線</b>：一開始慢慢爬。對方開始要個資、要照片時，危險突然變陡。</p>
    <p><b>累積</b>：沒處理的傷害不會消失。找大人處理後，傷害退得比較快。</p>
    <p><b>紅線</b>：傳出不該傳的照片，危險直接跳高。答應見面，跳到最高，並馬上開啟找大人的路。</p>
    <p><b>脆弱係數</b>：孤單、被排擠的孩子，遇到同樣的事，危險更大。更需要被保護。</p>
    <p><b>保護有上限</b>：只靠自己小心不夠。危險太高時，一定要找大人。</p>
    <p><b>計分</b>：選對 +100，越快加越多，危險下降再加分。選錯扣更多，越慢、危險上升越多，扣得越重。30 秒沒選，事情先拖著，也會扣分。分數只是遊戲分數，不是評價學生。</p>
    <p><b>節奏</b>：每段約 3 分鐘，含走路、查手機和選牌。選牌只有 30 秒。</p>
    <p><b>三層守護圈</b>：自己（個資、照片、定位、密碼、制服學校）、同學（不轉傳照片個資、陪求助、制止霸凌）、家人（不洩漏電話住址行程、辨認冒充家人、保護弟妹）。每段至少一題日常分享，測學生對個資有沒有顧慮。</p>`);
}

function openHelp(){
  if(!S||!S.helpUnlocked)return;
  if(S.log){S.log.helpOpened++;
    if(!S.log.helpFirstOpenedDay){
      const r=currentRunNodes();
      S.log.helpFirstOpenedDay=S.idx<r.length?r[S.idx].day:7;}}
  openModal(`<h2>找人幫忙</h2>
    <p>不管遊戲裡選了什麼，真的遇到危險，永遠有出口。\n先告訴信任的大人：導師、輔導老師、家人、護理師都可以。\n如果危險在家裡，直接找老師，或打 113。</p>
    <div class="helpGrid">
      <div class="helpItem"><b>113</b><span>保護專線，24 小時。可以不說名字，先問問看。</span></div>
      <div class="helpItem"><b>110</b><span>報警。有人威脅你、要你去見面，馬上打。</span></div>
      <div class="helpItem"><b>學校輔導室</b><span>輔導老師會保護你的名字，陪你找專業的人。</span></div>
      <div class="helpItem"><b>iWIN</b><span>網路內容防護機構。網路騷擾和不當內容，可以申訴。</span></div>
    </div>
    <p>記住：錯的是傷害你的人，不是你。\n說出來以後，後面的事交給大人。</p>`.replaceAll("\n","<br>"));
}

$("shieldBtn").addEventListener("click",openShields);
$("mapBtn").addEventListener("click",openMap);
$("formulaBtn").addEventListener("click",openFormula);
$("helpBtn").addEventListener("click",openHelp);

let pauseStartAt=0;
$("pauseBtn").addEventListener("click",e=>{
  paused=!paused;
  if(paused)pauseStartAt=performance.now();
  else if(S&&pauseStartAt){const d=performance.now()-pauseStartAt;S.segmentStart+=d;pauseStartAt=0;}
  document.body.classList.toggle("paused",paused);
  if(typeof setBgmPaused==="function")setBgmPaused(paused);
  e.currentTarget.textContent=paused?"繼續":"暫停";
});
