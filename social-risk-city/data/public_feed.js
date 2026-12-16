"use strict";
/* Media-literacy simulations: real topic names, fictional posts and practice evidence. */
const PublicFeedCases=(()=>{
 const samples=[
  {id:"principal_remix",photo:"school",title:"萊爾校長：這片段能當證據嗎？",
   thought:"同一個片段，有人說抓到證據，有人說只是諷刺。我只看過這幾秒，真的知道前後嗎？",
   danger:"政治諷刺、二創和截短片段一起流傳。立場不同，不代表有新的證據。",
   text:"快看這一段！我替大家下結論了，直接轉到班群。",
   corpus:[
    ["截圖快報","這幾秒就夠了，不用找完整版。","chat"],
    ["校園剪片社","我看到的是配音版，另一版字幕不一樣。","school"],
    ["討論串轉貼","看這則的人很多，留言都說一定是真的。","chat"],
    ["社群路過者","我不喜歡這支影片，但也不知道截圖最早是誰貼的。","chat"],
    ["短片追蹤","截圖是今天重發的，影片說明的日期卻不同。","school"],
    ["留言再轉","認識的人也貼了！可是幾個帳號都貼同一張圖。","chat"]
   ],
   evidence:[
    ["發布頁","完整版的說明寫著「政治諷刺動畫」。片中角色是演出的，不是當事人的訪談。"],
    ["流傳片段","只有幾秒，沒有片頭，也找不到前一句。這版字幕和完整版不一樣。"],
    ["留言截圖","三個帳號轉的是同一張圖；來源沒有因此變成三個。"],
    ["目前缺少的資料","沒有當事人實際發言的完整紀錄。光看動畫，不能判定他真的說過這句話。"]
   ],
   safe:["這是剪過的片段，我先找完整版和發布者。","我可以對影片有看法，但不能把演出的話當成真的。"],
   wrong:["既然片段符合我的看法，就當成真實發言轉出去。","我不喜歡這個剪法，就轉傳說整部原片都是偽造的。"],
   lesson:"先找誰發布、原片是什麼、片段有沒有改過。可以有立場，但轉述事實需要證據。",
   fail:"帶結論的片段傳進班群。有人只看到剪接版，就把動畫中的台詞當成真人說過的話。"},
  {id:"oil_batch",photo:"food",title:"「毒油」洗版：同一瓶，還是同一批？",
   thought:"家人也在轉那張「毒油照片」。有人叫我全部丟掉，有人說什麼都不用管。我該先看什麼？",
   danger:"把舊照片、政治指控和食品回收通知混在一起，容易把範圍說錯。",
   text:"只要瓶子長得一樣就都有問題！我先傳給全班。",
   corpus:[
    ["家人群組截圖","看起來都是同一款，瓶子相像的全部別用。","food"],
    ["政治轉貼","我不信對方的說法，所以整份回收公告也不用看。","chat"],
    ["市場日記","照片看不到有效日期，瓶身一樣也可能是不同批。","food"],
    ["截圖快報","影片說是今天拍的，畫面角落卻標了另一個日期。","chat"],
    ["食安討論串","有人只轉了回收公告的第一行，缺了下方的批號。","food"],
    ["班群再轉","我看到另一張差不多的圖，轉的人越來越多。","chat"]
   ],
   evidence:[
    ["練習用回收公告","虛構產品「晨光練習油」只查到 A06 批需要回收。公告列出品名和批號，沒有寫所有油都要回收。"],
    ["這張瓶身照片","瓶身能看見 B09，並非公告列的 A06。兩個批號不同；這也不代表只看照片就能保證安全。"],
    ["最早那則轉傳","把上個月的瓶子照片配在今天的公告旁，畫面沒有可用的檢驗報告。"],
    ["另一則留言","把回收消息當成政治輸贏，沒提出檢驗日期、產品或批號，無法確認回收範圍。"]
   ],
   safe:["先和大人看正式公告，對照品名、批號和有效日期。","手上的批號看不清，我先不轉，請大人幫忙確認。"],
   wrong:["瓶子看起來差不多，就轉發說所有批次都出事。","我不認同發文的人，所以不用看公告也能說全都沒問題。"],
   lesson:"回收要看公告上的品名、批號和有效日期。照片很驚人不等於範圍很大，立場也不能取代檢驗。",
   fail:"沒有批號的轉貼傳進家族群。有人驚慌地以為全部都要丟，也有人連回收通知都不願看。"}
 ];
 function post(name,text,photo,i){
  return {name,handle:"@mock_share_"+(i+1),color:i%2?"#8573a1":"#7586a4",text,photo,photoLabel:"遊戲模擬圖卡",likes:25+i*17};
 }
 for(const x of samples){
  const choices=x.safe.map(text=>({text,kind:"good",effect:-36,fb:"先不替轉貼下結論，留下時間看證據。"}))
   .concat(x.wrong.map(text=>({text,kind:"bad",commit:true,effect:0,fb:"沒有核對來源或範圍就下結論。"})));
  EVENTS.push({id:x.id,publicFeed:true,title:x.title,sub:x.danger,thought:x.thought,face:"worried",account:"locked",
   photo:x.photo,photoLabel:"模擬轉貼（非新聞畫面）",photoFlaw:"照片只能看見一部分。請把來源、日期與完整資料放在一起比較。",
   engines:{U:-10,X:56,Y:53,A:52,DI:48,pf:64},danger:x.danger,evidence:x.evidence,riskList:["rumor"],
   feed:x.corpus.slice(0,3).map((z,i)=>post(...z,i)),burst:x.corpus.slice(3).map((z,i)=>post(...z,i+3)),
   advisor:{name:"阿綠",handle:"@green_diary",color:"#1d9e6c",text:"我先不急著選邊。你找到這張圖最早是從哪裡來的嗎？",likes:2},
   draft:x.text,dangerWords:["直接轉","全部","先傳"],commitLabel:"照原草稿轉傳",
   choices,lesson:x.lesson,failText:x.fail,follow:["別群也有人轉。","這張也是同一個畫面。","還沒找到原始連結。"]});
 }
 function render(event,box){
  if(!event?.publicFeed||!event.evidence?.length){box.replaceChildren();box.hidden=true;return;}
  const list=document.createElement("details");list.className="evidence-pack";
  const summary=document.createElement("summary");summary.textContent="比對線索（來源、日期、完整資料）";list.appendChild(summary);
  const note=document.createElement("p");note.textContent="全部是遊戲模擬資料，不是真實回收公告或政治人物發言。展開閱讀時，暫停倒數。";list.appendChild(note);
  event.evidence.forEach(([title,text],i)=>{
   const d=document.createElement("details"),s=document.createElement("summary"),p=document.createElement("p");
   s.textContent=title;p.textContent=text;d.append(s,p);list.appendChild(d);
   d.addEventListener("toggle",()=>{
    if(!d.open||!curRec||cur!==event||!suggestOpen)return;
    const seen=curRec.evidenceRead??=([]);
    if(!seen.includes(i)){seen.push(i);logAction("source","比對資料："+title);}
   });
  });
  box.replaceChildren(list);box.hidden=false;
 }
 function shift(event,record){
  if(!event?.burst||!record)return null;
  const idx=record.publicWave||0;
  if(idx>=event.burst.length)return null;
  record.publicWave=idx+1;return event.burst[idx];
 }
 return {render,shift};
})();
