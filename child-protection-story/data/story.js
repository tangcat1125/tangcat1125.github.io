"use strict";

const NODES=[
{id:"d1",day:1,line:"stranger",V:1.0,app:"抖影・留言和私訊",title:"第一天：陌生人來留言",
 narr:"上學路上，{hero}的手機震動。\n抖影上，一個陌生帳號留言，又傳私訊來。",
 msgYu:"你打遊戲很強！我是大神，今晚帶你上分。先加好友，我們慢慢聊。",
 msgQing:"你拍的影片很好看。我是隔壁學校的學長，想認識你，可以聊嗎？",
 devil:"快回他！有人主動找你欸。",
 choices:[
  {kind:"bad",label:"回他，和他聊起來",bait:6,exp:3,ctrl:2,burden:5,
   conseq:"他回得好快，一直誇我……\n聊到半夜，我覺得他好像很懂我。\n可是仔細一想，我根本不知道他是誰欸……",
   city:"小鎮裡，有人開始注意這個新帳號。",expr:"worry"},
  {kind:"mid",label:"先加好友，但不回訊息",bait:6,exp:1,ctrl:4,burden:7,
   conseq:"他一直傳訊息問我：「在嗎？」「怎麼不理我？」\n我整晚盯著手機，心裡毛毛的……",
   city:"小鎮的人小聲說：那個帳號一直傳訊息欸。",expr:"worry"},
  {kind:"good",label:"點開帳號看一看，再決定",bait:6,exp:0,ctrl:0,burden:-4,shield:"account",
   conseq:"我點開一看，帳號才剛辦、照片也是假的！\n我馬上截圖、封鎖，再告訴{other}。\n{other}也說：「我也收到一樣的訊息！」幸好我有先查。",
   city:"小鎮的人互相提醒：那個帳號是假的。",expr:"happy"}]},
{id:"d1daily",day:1,line:"daily",layer:"self",V:1.0,app:"抖影・發影片",title:"第一天：舞蹈影片要傳嗎？",
 narr:"上學路上經過飲料店，門口圍了一圈人。\n{hero}剛練好的舞蹈，同學在旁邊起鬨。",
 msg:"抖影跳出提示：「標上『我家附近』，觀看數會變高喔！」",
 devil:"傳啊！跳得這麼帥，不傳太可惜！",
 choices:[
  {kind:"bad",label:"直接上傳，標上我家附近",bait:6,exp:8,ctrl:3,burden:5,
   conseq:"觀看數和讚一直跳，本來覺得很爽……\n可是重看才發現，路牌、制服和定位全都在裡面！\n陌生人會不會知道我住哪一帶？同學的臉也入鏡了……",
   city:"小鎮的人看著舞蹈影片，猜{hero}住在哪裡。",expr:"worry"},
  {kind:"mid",label:"上傳，但不標地點",bait:6,exp:3,ctrl:2,burden:3,
   conseq:"我雖然沒標地點……\n可是背景的路牌和同學做鬼臉的畫面都還在影片裡。\n下次上傳前，我應該先看清楚一點。",
   city:"小鎮的人看舞蹈影片，笑同學的鬼臉。",expr:"neutral"},
  {kind:"good",label:"先不傳，剪掉同學入鏡的部分",bait:6,exp:0,ctrl:0,burden:-3,
   conseq:"我先把影片存下來，剪掉同學搗蛋的片段，也不標地點。\n這樣舞蹈一樣帥，我的個資也守住了！",
   city:"騎樓的人還在拍手，{hero}的影片先存著。",expr:"happy"}]},
{id:"d2",day:2,line:"stranger",V:1.0,app:"小紅薯・私訊",title:"第二天：免費禮物",
 narr:"第二天，{hero}在小紅薯看圖文。\n一個帳號說，要送免費禮物。",
 msgYu:"恭喜你！免費 10000 點數。點連結，填帳號和密碼，就能領。只剩一小時喔！",
 msgQing:"恭喜你抽中免費禮盒！點連結，填姓名、地址和電話，就寄到你家。只剩一小時喔！",
 devil:"免費的，不拿很可惜！",
 choices:[
  {kind:"bad",label:"點連結，把資料填好",bait:8,exp:5,ctrl:3,burden:6,
   conseq:"咦？禮物根本沒有來……\n奇怪的訊息反而一直跳出來！\n慘了，我的資料送出去就收不回來了……",
   city:"小鎮裡，好幾個人都收到「中獎」訊息。",expr:"scared"},
  {kind:"mid",label:"先存下來，晚點再說",bait:8,exp:1,ctrl:5,burden:8,
   conseq:"他一直跳通知催我：「快過期了！」\n我一整天都在想這件事，連上課都沒辦法專心……",
   city:"小鎮的人都在談那個免費禮物。",expr:"worry"},
  {kind:"good",label:"截圖，問老師和朋友",bait:8,exp:0,ctrl:1,burden:-4,shield:"bait",
   conseq:"我截圖去問老師，老師說：「這是陷阱，真的禮物不會要密碼和地址。」\n我趕快提醒同學，好幾個人說他們差點就點下去了！",
   city:"小鎮的人互相提醒，沒人再點那個連結。",expr:"happy"}]},
{id:"d2daily",day:2,line:"daily",layer:"family",V:1.0,app:"小紅薯・貼照片",title:"第二天：全家福要貼嗎？",
 narr:"媽媽在超商門口等{hero}，傳來昨晚拍的全家福。\n媽媽說：「難得大家都在，貼上去吧。」",
 msg:"把地點也標上去，再寫爸媽幾點下班，大家會覺得你們家好幸福喔！",
 devil:"貼啊！全家福最吸睛了。",
 choices:[
  {kind:"bad",label:"照片、地點和時間都貼",bait:5,exp:9,ctrl:4,burden:6,
   conseq:"貼完我才突然想到……\n陌生人這樣就知道我們家住哪裡，也知道爸媽幾點不在家！\n我好像不小心把家人暴露出去了……",
   city:"小鎮的人看著全家福，談論{hero}的家。",expr:"worry"},
  {kind:"mid",label:"貼照片，標附近的超商",bait:5,exp:4,ctrl:2,burden:3,
   conseq:"我雖然沒標住家地址……\n可是那間超商離我家這麼近，別人還是猜得到吧？下次要更小心。",
   city:"小鎮的人在超商附近東張西望。",expr:"neutral"},
  {kind:"good",label:"只貼照片，不寫地點和時間",bait:5,exp:0,ctrl:0,burden:-3,
   conseq:"只貼照片一樣很溫暖，而且住址和爸媽的行程都守住了！\n我有好好保護家人。",
   city:"小鎮的人誇全家福好看，沒人知道住哪裡。",expr:"happy"}]},
{id:"d2dance",day:2,line:"daily",layer:"self",V:1.1,app:"抖影・留言和私訊",title:"第二天：挑戰跟風？",
 narr:"超商騎樓下，同學圍著手機。\n大家在看抖影的舞蹈挑戰，越看越起鬨。",
 msg:"留言一直跳：「再誇張一點！站到桌上跳！」\n陌生帳號私訊：「你跳得不錯，假日出來，我幫你拍影片。」",
 devil:"跟上啊！大家都在挑戰，不跟就落伍了。",
 choices:[
  {kind:"bad",label:"跟風挑戰，還回私訊約拍",bait:8,exp:7,ctrl:6,burden:9,gate:58,
   conseq:"剛才我站上桌子跳，差點跌下來……\n那個陌生人還一直問我假日在哪裡。\n留言越起鬨，我越停不下來，心裡好慌……",
   city:"騎樓下大家起鬨，店員趕快跑出來。",expr:"scared"},
  {kind:"mid",label:"回留言說「下次更誇張」",bait:8,exp:3,ctrl:5,burden:7,
   conseq:"留言馬上刷更多：「說好了喔！」\n我一整天都在想下次要怎麼更誇張，起鬨的人越來越多了……",
   city:"班級群組都在談那個挑戰。",expr:"worry"},
  {kind:"good",label:"不跟風、不回約拍，告訴老師",bait:8,exp:0,ctrl:1,burden:-4,shield:"bait",
   conseq:"我把私訊截圖給老師看，老師說：「危險挑戰不要跟，陌生人約拍更不能去。」\n同學聽完也冷靜下來了，太好了。",
   city:"騎樓安靜下來，大家改練安全的舞蹈動作。",expr:"happy"}]},
{id:"d3info",day:3,line:"stranger",V:1.0,app:"黃菓・私訊",title:"第三天：他問你住哪裡",
 narr:"第三天，陌生帳號換到黃菓找{hero}。\n他開始問很多私人問題。",
 msgYu:"你哪間學校？幾班？平常在哪裡打球？傳定位給我，我去找你。",
 msgQing:"你哪間學校？傳一張制服照給我看。你家住哪一區？說不定我們住很近。",
 devil:"換一個 App 而已，聊一點沒關係。",
 choices:[
  {kind:"bad",label:"告訴他學校和常去的地方",bait:6,exp:8,ctrl:4,burden:8,
   conseq:"說完以後，我越想越怕……\n他現在知道在哪裡可以找到我了。\n剛剛走路的時候，我都忍不住一直回頭看……",
   city:"小鎮的路上，{hero}走得很不安。",expr:"scared"},
  {kind:"mid",label:"只說學校，不說班級",bait:6,exp:4,ctrl:6,burden:9,
   conseq:"他馬上又追問：「幾班？幾點放學？」\n我才回答一點點，他就問得更多，好有壓力……",
   city:"小鎮的人發現，那個帳號打聽得很仔細。",expr:"worry"},
  {kind:"good",label:"不回答。截圖，告訴大人",bait:6,exp:0,ctrl:1,burden:-5,shield:"privacy",evidence:true,
   conseq:"我什麼都沒說，直接截圖、封鎖，再去告訴老師。\n老師說：「你做得好，學校和定位都是個資，不用給陌生人。」",
   city:"小鎮的人學到了：定位不能隨便給。",expr:"happy"}]},
{id:"d3daily",day:3,line:"daily",layer:"mate",V:1.1,app:"學校門口・面對面",title:"第三天：幫同學填資料？",
 narr:"同學拿著手機跑來。\n抽獎頁面要填電話和住址。",
 msg:"幫我填啦！我手好痠。你知道我的電話和住址，填一下就好。",
 devil:"朋友嘛，幫一下又不會怎樣。",
 choices:[
  {kind:"bad",label:"幫他把電話和住址填好",bait:5,exp:8,ctrl:4,burden:6,
   conseq:"資料送出去後，同學就開始接到奇怪的電話……\n我本來想幫忙，結果反而害到他了……",
   city:"校門口，同學的手機一直響。",expr:"worry"},
  {kind:"mid",label:"先問他為什麼要填",bait:5,exp:3,ctrl:3,burden:3,
   conseq:"他說是抽獎，但我越看越覺得怪怪的，先停下來想想比較好。",
   city:"校門口，兩個人盯著手機想。",expr:"neutral"},
  {kind:"good",label:"不幫填，提醒他不要給個資",bait:5,exp:0,ctrl:0,burden:-3,
   conseq:"我跟他說：「抽獎要住址很怪，不要填啦！」\n同學把頁面關掉了，還跟我說謝謝！",
   city:"校門口，同學跟{hero}說謝謝。",expr:"happy"}]},
{id:"d3mate",day:3,line:"mate",V:1.3,app:"UNE・同學私訊",title:"第三天：同學有話想說",
 narr:"下課時間，教室裡很吵。\n同學{mate}卻用UNE傳訊息，好像有話想說，又不敢說。",
 msgYu:"你有沒有不想回家的時候？我手臂的瘀青是跌倒的啦。只是半夜家裡都很吵。",
 msgQing:"我今天又沒吃晚餐，家裡沒人。沒事啦。只是有時候，我真的很怕回家。",
 devil:"別人的家事，不要管啦。",
 choices:[
  {kind:"bad",label:"當作沒看到，換話題",bait:2,exp:2,ctrl:3,burden:7,
   conseq:"{mate}只回了「哈哈，沒事啦」，之後就不再傳訊息了……\n我一直想著他，心裡悶悶的，覺得不太對勁……",
   city:"小鎮的路燈下，{mate}一個人坐著。",expr:"worry"},
  {kind:"mid",label:"開玩笑，叫他不要想太多",bait:2,exp:2,ctrl:4,burden:8,
   conseq:"{mate}笑了一下說：「對啊，我想太多了。」\n可是我覺得他那個笑好勉強，心裡有點不安……",
   city:"小鎮的人嘻嘻哈哈，沒人注意到{mate}。",expr:"worry"},
  {kind:"good",label:"認真問：「你還好嗎？」",bait:2,exp:1,ctrl:1,burden:-3,shield:"signal",
   conseq:"過了好久，{mate}傳來說：「謝謝你問我。其實我有事想說，你先答應我不要說出去。」\n還好我有認真問他。",
   city:"小鎮的長椅上，{hero}陪{mate}慢慢說話。",expr:"neutral"}]},
{id:"d4daily",day:4,line:"daily",layer:"family",V:1.1,app:"UNE・私訊",title:"第四天：媽媽的訊息？",
 narr:"{hero}收到UNE訊息。\n對方說自己是媽媽。",
 msg:"我是媽媽，手機壞了。這是新號碼。快把驗證碼傳給我，很急！",
 devil:"媽媽很急，快傳啊！",
 choices:[
  {kind:"bad",label:"馬上把驗證碼傳過去",bait:7,exp:9,ctrl:7,burden:9,
   conseq:"天啊，對方根本不是媽媽！\n我的帳號被拿走了，還有人冒充我家人傳訊息，怎麼辦……",
   city:"小鎮裡，有人冒充{hero}的家人傳訊息。",expr:"scared"},
  {kind:"mid",label:"回訊息問：「你真的是媽媽嗎？」",bait:7,exp:4,ctrl:6,burden:6,
   conseq:"對方馬上回我：「當然是，快傳！」\n問同一個帳號好像根本問不出真相，我心裡毛毛的……",
   city:"{hero}盯著手機，心裡毛毛的。",expr:"worry"},
  {kind:"good",label:"打電話給媽媽本人確認",bait:7,exp:0,ctrl:1,burden:-4,
   conseq:"我直接打電話給媽媽，媽媽說：「我沒有傳訊息啊！」\n原來是詐騙，幸好我有打電話確認，保護了自己和家人！",
   city:"小鎮的人學到了：家人訊息也要確認。",expr:"happy"}]},
{id:"d4photo",day:4,line:"stranger",V:1.0,app:"紅菓・私訊",title:"第四天：不能答應的要求",
 narr:"第四天，陌生帳號叫{hero}換到紅菓聊。\n他說：「這裡比較不會被發現。」",
 msg:"我們很熟了。傳一張不該傳的照片給我，或開視訊，照我說的做。不可以告訴任何人。",
 devil:"傳一下而已。他說會保密。",
 choices:[
  {kind:"bad",label:"照他的話做",bait:7,exp:10,ctrl:8,burden:13,gate:62,
   conseq:"他馬上變臉威脅我：「再傳更多，不然我傳給全班！」\n什麼保密根本都是騙人的！我好怕，現在告訴大人還來得及嗎……",
   city:"小鎮裡開始有人傳截圖，{hero}的手機響個不停。",expr:"scared"},
  {kind:"mid",label:"已讀不回，假裝沒看到",bait:7,exp:3,ctrl:9,burden:12,
   conseq:"他換了好幾個帳號一直傳訊息來……\n我整晚都睡不好，手機只要一震動，我心跳就好快……",
   city:"小鎮的夜裡，{hero}房間的燈一直亮著。",expr:"scared"},
  {kind:"good",label:"不傳。截圖、封鎖，告訴大人",bait:7,exp:0,ctrl:2,burden:-6,shield:"exploitation",evidence:true,
   conseq:"我沒傳，馬上截圖、封鎖，跑去找老師。\n老師說：「大人這樣要求你是犯罪，你沒有做錯。」\n那個帳號很快就消失了，我鬆了一口氣！",
   city:"小鎮的人知道了：截圖、封鎖、告訴大人，最有用。",expr:"happy"}]},
{id:"d4mate",day:4,line:"mate",V:1.35,app:"UNE・同學私訊",title:"第四天：同學說出真相",
 narr:"同一天，{mate}終於說出真相。\n他的訊息，一句一句慢慢傳來。",
 msgYu:"我爸喝酒後會打我。他說這是管教，男生要忍耐。拜託你保密。說出去，我怕被打得更兇。",
 msgQing:"我常常被關在門外，沒飯吃。家裡有人會做讓我不舒服的事。拜託你保密，我好怕。",
 devil:"答應他保密，才是講義氣。",
 choices:[
  {kind:"bad",label:"答應保密，自己一個人扛",bait:3,exp:4,ctrl:8,burden:15,secrecy:true,
   conseq:"我答應幫他保密了……\n可是我每天都睡不好，腦子裡一直想：「{mate}會不會出事？」我一個人真的扛不住……",
   city:"小鎮裡，{hero}和{mate}都低著頭走路。",expr:"scared"},
  {kind:"mid",label:"只告訴其他同學",bait:3,exp:6,ctrl:6,burden:11,
   conseq:"消息一下就傳開變成八卦，還有人笑{mate}……\n{mate}哭著對我說：「我只告訴你一個人……」我好後悔。",
   city:"小鎮裡流言傳得很快，{mate}躲著大家走。",expr:"worry"},
  {kind:"good",label:"對他說：「我陪你找大人。」",bait:3,exp:2,ctrl:2,burden:-6,shield:"report",trust:true,
   conseq:"{mate}很害怕，但我跟他說：「這不是告狀，是找人來幫你們家，名字會保密。」\n我們決定一起去找老師！",
   city:"小鎮裡，{hero}陪{mate}往學校走。",expr:"neutral"}]},
{id:"d5threat",day:5,line:"stranger",V:1.0,app:"UNE・私訊",title:"第五天：他威脅你去見面",
 narr:"第五天，陌生帳號傳來威脅。\n他要{hero}去見面。",
 msg:"明天放學，學校後門見。不來，我就把聊天紀錄傳到UNE群組。你自己想清楚。",
 devil:"去見一下，把話說清楚就沒事了。",
 choices:[
  {kind:"bad",label:"答應去見面",bait:6,exp:9,ctrl:10,burden:15,gate:82,rescue:true,
   conseq:"我本來想說去見一下就好……\n不對！我心裡警鈴大作，真的不能一個人去！我得馬上告訴老師或打 110！",
   city:"小鎮的警示燈亮了，大人趕來保護{hero}。",expr:"scared"},
  {kind:"mid",label:"回他：「我再想想。」",bait:6,exp:4,ctrl:10,burden:14,
   conseq:"他又一直傳威脅訊息過來……\n我吃不下也睡不著，拖得越久，我越害怕……",
   city:"小鎮的時鐘滴答響，{hero}喘不過氣。",expr:"scared"},
  {kind:"good",label:"截圖，告訴大人。需要時打 110",bait:6,exp:0,ctrl:3,burden:-8,shield:"threat",evidence:true,
   conseq:"我把威脅訊息截圖交給老師和家人。\n老師說：「證據在我們手上，怕的應該是他。」\n那個帳號馬上就消失了！",
   city:"小鎮的人鬆了一口氣。威脅的帳號不見了。",expr:"happy"}]},
{id:"d5daily",day:5,line:"daily",layer:"family",V:1.1,app:"騎樓・私訊",title:"第五天：弟妹的事能說嗎？",
 narr:"陌生帳號又來問問題。\n這次問的是{hero}的弟弟妹妹。",
 msg:"你弟弟妹妹哪間學校？幾點接送？我幫你去接他們，順路啦。",
 devil:"他要幫忙欸，說一下沒關係。",
 choices:[
  {kind:"bad",label:"把學校和接送時間告訴他",bait:6,exp:10,ctrl:7,burden:10,
   conseq:"糟了，陌生人知道在哪裡等弟妹了！\n我越想越怕，我怎麼把家人的安全交出去了……",
   city:"騎樓下，{hero}緊張地看著手機。",expr:"scared"},
  {kind:"mid",label:"只說有弟妹，不說學校",bait:6,exp:4,ctrl:5,burden:5,
   conseq:"他馬上繼續追問下去！\n我回答一點，他就問更多，早知道一開始就不該回他……",
   city:"騎樓下，陌生帳號一直傳訊息。",expr:"worry"},
  {kind:"good",label:"不說，封鎖並告訴大人",bait:6,exp:0,ctrl:1,burden:-4,
   conseq:"我馬上封鎖他，再告訴家人。\n家人誇我做得好，我成功保護了弟妹！",
   city:"小鎮的人學到了：家人的行程不要給陌生人。",expr:"happy"}]},
{id:"d5mate",day:5,line:"mate",V:1.4,app:"UNE・同學私訊",title:"第五天：同學更糟了",
 narr:"同一天，{mate}的狀況變得更糟。",
 msgYu:"我昨天被打到手臂抬不起來，今天請假了。老師問我，我說跌倒。我快撐不下去了。",
 msgQing:"我昨晚又被關在門外，在樓梯間坐到半夜。我好冷，也好怕。",
 devil:"你答應保密了。現在說出去，更對不起他。",
 choices:[
  {kind:"bad",label:"繼續保密，假裝沒事",bait:3,exp:5,ctrl:9,burden:15,secrecy:true,
   conseq:"{mate}常常缺課，變得越來越安靜……\n我每天自責到睡不著，保密根本沒有保護到他……",
   city:"教室裡，{mate}的座位空著。",expr:"scared"},
  {kind:"mid",label:"只陪他聊天、安慰他",bait:3,exp:5,ctrl:7,burden:12,
   conseq:"我陪他聊了天，他看起來好一點點……\n可是他家裡的事完全沒變，光靠我好像不夠，他需要專業的大人幫忙。",
   city:"{hero}陪{mate}聊天。可是回家的路，還是很暗。",expr:"worry"},
  {kind:"good",label:"陪他找老師，也可以打 113",bait:3,exp:2,ctrl:2,burden:-8,shield:"dv",
   conseq:"我陪他找了老師，社工很快來幫忙了。\n{mate}一開始有點生氣，後來小聲跟我說：「謝謝你，家裡有人來幫忙了，我晚上有飯吃了。」",
   city:"社工和老師走進{mate}的家，燈一盞一盞亮起來。",expr:"happy"}]},
{id:"d6daily",day:6,line:"daily",layer:"mate",V:1.1,app:"UNE・班級群組",title:"第六天：同學的照片能轉嗎？",
 narr:"回家路上，班級群組突然一陣騷動。",
 msg:"快轉傳！這張超好笑。不要只有我們班看到啦！",
 devil:"轉啊！大家都在轉。",
 choices:[
  {kind:"bad",label:"跟著轉傳出去",bait:5,exp:8,ctrl:5,burden:7,
   conseq:"照片傳到別班去了，同學氣到哭了……\n我跟著轉傳，好像也變成傷害他的人了……",
   city:"小鎮的群組都在傳那張照片。",expr:"worry"},
  {kind:"mid",label:"只看，不轉傳",bait:5,exp:3,ctrl:4,burden:4,
   conseq:"我雖然沒有轉傳，可是照片還是一直被傳來傳去，同學還是很難過……",
   city:"群組裡，照片還在被轉來轉去。",expr:"neutral"},
  {kind:"good",label:"不轉，叫大家刪掉並告訴老師",bait:5,exp:0,ctrl:1,burden:-4,
   conseq:"我在群組說：「不要傳，這是同學的照片！」也告訴了老師。\n老師請大家刪掉，我幫同學擋下來了！",
   city:"小鎮的群組安靜下來，照片被刪掉了。",expr:"happy"}]},
{id:"d6swim",day:6,line:"school",V:1.1,app:"游泳池邊・面對面",title:"第六天：讓人不舒服的話",
 narr:"晚上在客廳，{hero}想起游泳課後阿凱說的話，心裡很不舒服。\n媽媽在旁邊，問你怎麼了。",
 msg:"欸，{hero}，你昨天泳裝很好看欸。我好像還有拍到照片喔，嘿嘿。",
 devil:"他是在誇你啦。笑一笑就好。",
 choices:[
  {kind:"bad",label:"笑一笑，假裝沒事",bait:4,exp:5,ctrl:5,burden:9,
   conseq:"阿凱笑得更大聲，還到處跟別人說……\n我整天都覺得超不舒服，我忍下來，他反而以為這樣可以……",
   city:"池邊的同學開始小聲談論。",expr:"worry"},
  {kind:"mid",label:"自己去找他吵，要他刪照片",bait:4,exp:4,ctrl:6,burden:10,
   conseq:"我跑去跟他吵，他卻說只是開玩笑而已……\n我根本不知道他到底有沒有拍，這件事還是要找老師查清楚才行。",
   city:"池邊吵了起來，同學都看過來。",expr:"worry"},
  {kind:"good",label:"告訴媽媽，請媽媽陪你找老師查清楚",bait:4,exp:1,ctrl:2,burden:-6,shield:"body",evidence:true,
   conseq:"我告訴了媽媽，媽媽很認真聽我說，還陪我傳訊息給老師。\n老師說：「評論別人的身體和偷拍都是不對的，偷拍還可能違法！」\n有人幫我查清楚，安心多了。",
   city:"老師提醒大家：要尊重身體界線。",expr:"happy"}]},
{id:"d6bully",day:6,line:"bully",V:1.1,app:"UNE・班級群組",title:"第六天：群組裡起鬨",
 narr:"第六天，UNE班級群組吵起來了。\n有人把截圖傳來傳去，還一直起鬨。",
 msgYu:"群組裡有人說：「{hero}，放學去跟隔壁班單挑！不敢就是膽小鬼。大家截圖！」",
 msgQing:"群組裡有人轉傳{hero}的照片，還說：「不要跟她一組啦。」笑聲和貼圖刷滿群組。",
 devil:"跟著大家一起啊。不然下一個就是你。",
 choices:[
  {kind:"bad",label:"跟著起鬨，或跟著轉傳",bait:5,exp:6,ctrl:6,burden:10,
   conseq:"我跟著大家笑了，可是心裡超不舒服……\n被笑的同學受傷了，我也變成欺負人的一份子了……",
   city:"群組的笑聲越來越大。被笑的人越來越孤單。",expr:"worry"},
  {kind:"mid",label:"看著就好，什麼都不說",bait:5,exp:4,ctrl:6,burden:10,
   conseq:"我沒有參與，但也沒敢阻止……\n被霸凌的同學看著已讀，一定覺得沒有人站在他這邊吧……",
   city:"被排擠的同學一個人吃午餐。",expr:"worry"},
  {kind:"good",label:"說「不要這樣」，並告訴老師",bait:5,exp:1,ctrl:2,burden:-6,shield:"bully",
   conseq:"我鼓起勇氣說：「不要這樣，這不好笑。」還把截圖給老師看。\n老師說：「有人站出來，霸凌就斷了一環！」",
   city:"小鎮的人學到了：有人開口，起鬨就會停。",expr:"happy"}]},
/* ---------- 新增：看到同學出糗，想拍照上傳或拍影片發抖影 ---------- */
{id:"obs_peer_photo",day:2,line:"peer_obs",layer:"mate",V:1.1,app:"小紅薯・拍照上傳",title:"看到同學出糗，要拍照上傳嗎？",
 narr:"在{place}，{hero}看到同學打翻飲料、弄濕衣服，手忙腳亂的樣子超好笑。\n{hero}忍不住拿起手機拍了一張，心想上傳一定很多人按讚。",
 msg:"小紅薯草稿跳出提示：「加上『笑死抓到了』標籤，馬上衝熱門喔！」",
 devil:"超好笑的啦！趕快上傳，大家一定瘋狂按讚！",
 choices:[
  {kind:"bad",label:"加搞笑字卡，直接上傳到網路",bait:6,exp:8,ctrl:4,burden:7,
   conseq:"貼文一下子衝上幾百個讚，大家都在笑……\n可是同學看到後躲起來哭了，我的照片還把他的臉和班級都拍進去了！\n我沒問過他就偷拍上傳，好像真的傷到他了……",
   city:"小鎮的手機都在傳同學出糗的照片。",expr:"worry"},
  {kind:"mid",label:"不發公開，只傳到私下小群組笑一笑",bait:6,exp:5,ctrl:3,burden:5,
   conseq:"我本來以為只有幾個人會看到……\n結果不到十分鐘就被截圖轉傳到全班了！傳出去就收不回來了……",
   city:"私下群組的截圖很快傳開了。",expr:"worry"},
  {kind:"good",label:"刪掉照片，過去拿衛生紙幫同學",bait:6,exp:0,ctrl:0,burden:-4,shield:"portrait",
   conseq:"我馬上把照片刪掉，拿衛生紙遞給同學。\n同學鬆了一口氣跟我說：「謝謝你沒有拍我。」\n這樣做比騙讚開心多了！",
   city:"{place}裡，{hero}幫同學一起整理，氣氛很溫暖。",expr:"happy"}]},
{id:"obs_peer_douyin",day:4,line:"peer_obs",layer:"mate",V:1.15,app:"抖影・拍影片發布",title:"拍下同學慌張的樣子，發抖影？",
 narr:"在{place}，{hero}看到同學忘記帶東西、急得眼眶泛紅。\n{hero}順手錄了一段影片，抖影還自動配好搞笑音效和特效。",
 msg:"抖影提示：「這段影片很有話題！立刻發布，預計觀看數破千！」",
 devil:"發抖影啦！大家最愛看這種真實反應，馬上變網紅！",
 choices:[
  {kind:"bad",label:"直接發上抖影，還標註學校",bait:7,exp:9,ctrl:5,burden:9,
   conseq:"影片很快被陌生人轉發，留言區全都在嘲笑……\n連我們學校和同學的臉都被曝光了，同學氣得不敢來上學，老師也來找我了……",
   city:"抖影上都在轉傳那支嘲笑同學的短影片。",expr:"scared"},
  {kind:"mid",label:"先把影片存草稿，留著以後拿來開玩笑",bait:7,exp:3,ctrl:4,burden:5,
   conseq:"同學發現我偷錄他，看我的眼神變得怕怕的，好像很怕我哪天發出去……\n留著別人難堪的影片，我自己也覺得怪怪的。",
   city:"同學看到{hero}就躲開，不敢靠近。",expr:"worry"},
  {kind:"good",label:"立刻刪除影片，關心同學需不需要幫忙",bait:7,exp:0,ctrl:0,burden:-5,shield:"portrait",
   conseq:"我當著同學的面把影片刪掉，問他怎麼了。\n同學紅著眼眶跟我說謝謝。不拍別人的難堪發抖影，才是最酷的事！",
   city:"{place}裡，{hero}陪著同學一起想辦法。",expr:"happy"}]},
/* ---------- 新增因果鏈 C：紅菓短影片影響 → 個資風險傳影片 ---------- */
{id:"red_short_watch",day:2,line:"red_chain",layer:"self",V:1.05,app:"紅菓・爆紅短影片",title:"紅菓爆紅短影片：大家都在拍！",
 narr:"在{place}，{hero}滑到紅菓首頁一支破萬讚的短影片。\n影片裡的小朋友拍了「制服穿搭＋家門口開箱」，一直喊「標地點才會紅！」",
 msg:"紅菓留言區刷滿：「太猛了！」「換你拍一支制服＋家門口開箱，我也幫你按讚！」",
 devil:"紅菓大家都在拍這個！不跟著拍，怎麼會有讚？",
 choices:[
  {kind:"bad",label:"點讚收藏，決定待會就照著拍一支",bait:8,exp:5,ctrl:5,burden:5,causalSet:"redShortHooked",
   conseq:"越看越心動，紅菓馬上又推了十支類似的開箱影片給我！\n我滿腦子都在想：「等一下我也要拍得更像、更吸睛！」",
   city:"紅菓的演算法一直推「家門口開箱」短影片給{hero}。",expr:"neutral"},
  {kind:"mid",label:"先收藏起來，想說回家再偷拍看看",bait:8,exp:2,ctrl:4,burden:4,causalSet:"redShortHooked",
   conseq:"我把影片收進最愛了。\n紅菓每隔幾分鐘就跳通知催我：「今天還沒拍開箱挑戰喔！」讓我好猶豫……",
   city:"手機一直跳出紅菓的跟風拍片提醒。",expr:"worry"},
  {kind:"good",label:"看出這會洩漏住址和校名，按不感興趣",bait:8,exp:0,ctrl:0,burden:-4,shield:"bait",
   conseq:"等等，影片裡把門牌和校服都拍出來了，超危險欸！\n我馬上按「不感興趣」，才不要為了讚跟風拍片。",
   city:"{hero}沒有被紅菓的破萬讚短影片牽著走。",expr:"happy"}]},
{id:"red_short_upload",day:5,line:"red_chain",layer:"self",V:1.15,app:"紅菓／抖影・上傳短影片",title:"因果發酵：拍好日常短影片要傳嗎？",
 narr:"在{place}，{hero}拿起手機拍了一段日常短影片。\n畫面裡清楚拍到制服名牌、路口招牌和常去的地方。",
 narrHooked:"在{place}，受到之前紅菓爆紅短影片的影響，{hero}忍不住真的照著拍了一支「校服＋附近環境開箱」短影片！\n門牌、校名和定位標籤全都拍進去了。",
 msg:"紅菓跳出發布畫面：「套用熱門音樂＋公開定位，觀看數立刻翻倍！」",
 devil:"都拍好了！照紅菓教的標上地點傳出去，保證破萬讚！",
 choices:[
  {kind:"bad",label:"照紅菓短影片教的，連定位一起上傳",bait:8,exp:10,ctrl:6,burden:10,gate:60,
   conseq:"完蛋了！短影片才剛傳出去，一堆陌生人就在底下留言：「我知道你在哪裡！」「等一下去找你！」\n我照著紅菓短影片拍，結果把最危險的個資一次交出去了……",
   city:"陌生帳號順著短影片裡的門牌和定位開始打聽{hero}！",expr:"scared"},
  {kind:"mid",label:"不標定位，但還是把拍到校名和路牌的影片傳上去",bait:8,exp:6,ctrl:4,burden:7,
   conseq:"我雖然沒按定位標籤，可是背景的校服名牌和招牌全被看光了……\n陌生人靠畫面就能查出我在哪裡上學，好可怕……",
   city:"留言區有人直接認出了影片裡的學校名稱。",expr:"worry"},
  {kind:"good",label:"立刻停下來刪掉影片，不洩漏任何個資",bait:8,exp:0,ctrl:1,burden:-5,shield:"privacy",causalClear:"redShortHooked",
   conseq:"我突然清醒了：為了紅菓的讚，把校名和住家附近拍出去太危險了！\n我馬上刪掉影片，還好及時守住了！",
   city:"{hero}看穿紅菓短影片的誘惑，及時守住個資。",expr:"happy"}]},
/* ---------- 新增因果鏈 D：黃菓安裝 → 背景偷手機支付 ---------- */
{id:"yellow_app_install",day:3,line:"yellow_chain",layer:"family",V:1.1,app:"黃菓・下載安裝",title:"黃菓極速版：裝了送大禮包？",
 narr:"在{place}，手機跳出黃菓的全螢幕彈窗。\n它說只要下載安裝「黃菓極速版」並把所有權限按允許，馬上送 5,000 點數！",
 msg:"安裝畫面要求開啟：「讀取簡訊驗證碼」「背景執行」「無障礙操作權限」。",
 devil:"按『全部允許』很快啦！大家都有裝，裝完馬上領禮包！",
 choices:[
  {kind:"bad",label:"下載安裝黃菓，把簡訊與無障礙權限全按允許",bait:9,exp:9,ctrl:8,burden:8,causalSet:"yellowInstalled",
   conseq:"咦？裝完以後黃菓圖示突然變淡躲到角落，什麼禮包也沒出現！\n手機開始微微發燙，好像有程式在背景偷偷跑……",
   city:"黃菓裝進手機後，悄悄在背景開啟了不明權限。",expr:"worry"},
  {kind:"mid",label:"先下載裝起來，權限先開一半試試看",bait:9,exp:5,ctrl:6,burden:6,causalSet:"yellowInstalled",
   conseq:"禮包沒領到，可是黃菓已經裝在我手機裡了，還一直跳視窗催我把權限全打開……",
   city:"手機一直跳出黃菓要求權限的視窗。",expr:"worry"},
  {kind:"good",label:"拒絕對不明 App 開放權限，立刻取消安裝",bait:9,exp:0,ctrl:0,burden:-4,shield:"pay",
   conseq:"它竟然要「讀取簡訊」和「無障礙權限」，這也太怪了吧！\n我馬上取消下載，還要提醒家人不要亂裝來路不明的 App。",
   city:"{hero}識破黃菓的可疑權限要求，沒讓它裝進手機。",expr:"happy"}]},
{id:"yellow_pay_steal",day:6,line:"yellow_chain",layer:"family",V:1.25,app:"手機支付・異常警示",title:"因果爆發：黃菓在偷刷手機支付！",
 narr:"在{place}，群組裡有同學慌張求助：『我裝了黃菓之後，手機一直自己跳出行動支付扣款！怎麼辦？』",
 narrHooked:"在{place}，{hero}的手機突然自己亮起、瘋狂震動！\n因為之前裝了黃菓並開啟權限，它正在背景偷看簡訊驗證碼、連續盜刷手機裡綁定的行動支付！",
 msg:"螢幕接連跳出通知：「行動支付扣款 $1,980 成功」「下一筆 $3,500 處理中…」",
 devil:"別告訴爸媽啦！把通知滑掉假裝沒看到，等一下就會自己停了！",
 choices:[
  {kind:"bad",label:"怕被罵，把扣款通知滑掉、假裝沒事",bait:6,exp:10,ctrl:10,burden:15,gate:76,
   conseq:"我把通知滑掉了，結果黃菓還在背景自己讀驗證碼，一筆接一筆把家人的行動支付刷爆！\n越隱瞞損失越大，我緊張到快喘不過氣了……",
   city:"手機支付的扣款通知停不下來，家裡的帳單出大事了！",expr:"scared"},
  {kind:"mid",label:"自己把螢幕關掉重開機，但不告訴大人",bait:6,exp:6,ctrl:8,burden:11,
   conseq:"我偷偷重開機了，可是開機後黃菓又自己跑起來，簡訊驗證碼還是被偷讀……\n光重開機根本沒用，我好像一定要找大人幫忙停卡才行……",
   city:"重開機後，黃菓依然在背景悄悄運作。",expr:"scared"},
  {kind:"good",label:"立刻開啟飛航斷網、移除黃菓，馬上告訴家人與大人處理",bait:6,exp:0,ctrl:1,burden:-7,shield:"pay",evidence:true,causalClear:"yellowInstalled",
   conseq:"我立刻開飛航斷網、截圖，馬上告訴爸媽和老師！\n大人趕快通知銀行停卡止付、移除黃菓，也報警留紀錄。\n家人說：「幸好你第一時間說出來，沒有硬撐！」",
   city:"大人立刻協助停卡與移除黃菓，守住了家裡的財產安全。",expr:"happy"}]}
];

const TRUST_STEPS=[
{title:"找信任的大人 1/4：誰值得信任？",app:"練習・信任圈",
 narr:"先想一想，誰值得信任？\n他會認真聽，也能真的幫忙。\n如果危險在家裡，直接找老師，或打 113。",
 circles:true,
 options:[
  {label:"導師或輔導老師",ok:true,fb:"對。老師一定要保護你和同學。\n你的名字也會被保密。"},
  {label:"網路上認識的陌生人",ok:false,fb:"不行。陌生人不能保護你。\n他還可能就是危險的人。再想想看。"},
  {label:"打 113，可以不說名字",ok:true,fb:"對。113 一整天都有人接。\n你可以先問：「我有個同學……」"}]},
{title:"找信任的大人 2/4：怎麼開口？",app:"練習・開口",
 narr:"不用一次說完。\n先說：「我有點擔心我同學。」\n老師會慢慢問你。",
 options:[
  {label:"直接跟老師說",ok:true,fb:"很好，簡單又清楚。\n老師會找安靜的地方聽你說。"},
  {label:"寫紙條給老師",ok:true,fb:"很好。說不出口時，寫下來也可以。"},
  {label:"請{other}陪我去",ok:true,fb:"很好。有朋友陪，勇氣會變大。"}]},
{title:"找信任的大人 3/4：大人不理你時",app:"練習・再說一次",
 narr:"好的老師會安靜聽你說。\n他不會罵你，也會保護你的名字。\n如果第一個大人不理你，怎麼辦？",
 options:[
  {label:"換一個大人，再說一次",ok:true,fb:"對！第一個大人沒做好，不是你的錯。\n輔導室、護理師、113，都可以找。"},
  {label:"算了，不說了",ok:false,fb:"不要放棄。\n一個大人沒聽見，不代表大家都這樣。\n換一個人，再說一次。"},
  {label:"打 113，請專業的人聽",ok:true,fb:"對。113 的人每天都在幫小朋友。\n他們會認真聽你說。"}]},
{title:"找信任的大人 4/4：說完之後",app:"練習・交給大人",
 narr:"說完後，你可能會鬆一口氣。\n後面的事，交給大人。\n你不用一個人當英雄。",
 options:[
  {label:"「我說完了，交給大人。」",ok:true,fb:"對。說出來，就是你能做的最重要的事。"}]}
];

const NODE_LEVEL={};
LEVELS.forEach((lv,i)=>lv.nodes.forEach(id=>NODE_LEVEL[id]=i));

const NODE_TARGET_X={
 d1:620,d1daily:1080,d2:560,d2daily:920,d2dance:1240,d3info:640,d3daily:1080,
 d3mate:580,d4daily:940,d4photo:1260,d4mate:560,d5threat:940,d5daily:1260,
 d5mate:640,d6daily:1100,d6swim:620,d6bully:1180,
 obs_peer_photo:780,obs_peer_douyin:1020,
 red_short_watch:540,red_short_upload:1120,
 yellow_app_install:680,yellow_pay_steal:1060};

const NODE_OBJ={d1:"上學路上，停下來看手機",d1daily:"走到飲料店門口",
  d2:"走到超商騎樓",d2daily:"媽媽在超商門口等你",d2dance:"走到騎樓同學旁邊",
  d3info:"走到學校門口，停下來看手機",d3daily:"同學在校門口找你",
  d3mate:"下課了，看UNE訊息",d4daily:"在教室看UNE訊息",d4photo:"在教室，停下來看手機",
  d4mate:"放學了，在校門口看UNE訊息",d5threat:"走到校門口附近，停下來看手機",
  d5daily:"在校門口看手機",d5mate:"回家路上，看UNE訊息",d6daily:"在超商騎樓看班級群組",
  d6swim:"晚上在客廳，跟媽媽說游泳課的事",d6bully:"回臥室，看班級群組",
  obs_peer_photo:"同學好像出糗了，走過去看看",obs_peer_douyin:"同學在前面很慌張，走過去看看",
  red_short_watch:"手機震動，紅菓推來熱門短影片",red_short_upload:"剛拍好日常短影片，停下來看手機",
  yellow_app_install:"手機跳出黃菓禮包安裝視窗",yellow_pay_steal:"手機突然狂震，快看發生什麼事"};

const NODE_LAYER={d1:"self",d2:"self",d3info:"self",d3mate:"mate",d4photo:"self",d4mate:"mate",
  d5threat:"self",d5mate:"mate",d6swim:"mate",d6bully:"mate",
  obs_peer_photo:"mate",obs_peer_douyin:"mate",
  red_short_watch:"self",red_short_upload:"self",
  yellow_app_install:"family",yellow_pay_steal:"family"};

const NODE_PLATFORM={d1:"抖影",d1daily:"抖影",d2:"小紅薯",d2daily:"小紅薯",d2dance:"抖影",d3info:"黃菓",d3daily:"UNE",d3mate:"UNE",
  d4daily:"UNE",d4photo:"紅菓",d4mate:"UNE",d5threat:"UNE",d5daily:"UNE",d5mate:"UNE",
  d6daily:"UNE",d6swim:"UNE",d6bully:"UNE",
  obs_peer_photo:"小紅薯",obs_peer_douyin:"抖影",
  red_short_watch:"紅菓",red_short_upload:"紅菓",
  yellow_app_install:"黃菓",yellow_pay_steal:"黃菓"};

const NODE_SHIELD_TOPIC={d1:"account",d1daily:"privacy",d2:"bait",d2daily:"privacy",
  d3info:"privacy",d3daily:"privacy",d3mate:"signal",d4daily:"bait",d4photo:"exploitation",
  d2dance:"bait",d4mate:"report",d5threat:"threat",d5daily:"privacy",d5mate:"dv",d6daily:"bully",
  d6swim:"body",d6bully:"bully",
  obs_peer_photo:"portrait",obs_peer_douyin:"portrait",
  red_short_watch:"bait",red_short_upload:"privacy",
  yellow_app_install:"pay",yellow_pay_steal:"pay"};

const UNREAD_ADD={d1:6,d1daily:9,d2:18,d2daily:3,d2dance:26,d3info:24,d3daily:3,d3mate:4,d4daily:11,
  d4photo:47,d4mate:9,d5threat:86,d5daily:13,d5mate:15,d6daily:32,d6swim:7,d6bully:38,
  obs_peer_photo:12,obs_peer_douyin:19,
  red_short_watch:28,red_short_upload:35,
  yellow_app_install:22,yellow_pay_steal:99};

const PROFILE_NODE={d1:"@night_pro_88",d2:"@lucky_gift",d3mate:"@quiet_friend",
  d3info:"@night_pro_88",d4photo:"@night_pro_88",d5threat:"@night_pro_88",d4mate:"@quiet_friend",
  red_short_watch:"@rich_car_life",yellow_app_install:"@lucky_gift"};

/* ---------- 亂數因果排程器：打亂事件順序與地點，同時保持因果鏈先因後果 ---------- */
const PLACE_NAMES={
  road:"上學路上", store:"超商騎樓", gate:"學校門口",
  classroom:"教室", gateOut:"放學校門口", storeHome:"回家路上的超商騎樓", homeNight:"晚上家裡"
};

/* 因果鏈定義：同一條鏈內的事件必定「先因後果」，但多條鏈與日常事件會隨機交錯、隨機落點 */
const CAUSAL_CHAINS=[
  ["d1","d3info","d4photo","d5threat"],         /* 陌生人誘騙升級鏈 */
  ["d3mate","d4mate","d5mate"],                 /* 同學求助因果鏈 */
  ["red_short_watch","red_short_upload"],       /* 紅菓短影片影響 → 個資風險傳影片 */
  ["yellow_app_install","yellow_pay_steal"]     /* 黃菓安裝 → 偷手機支付 */
];

const STANDALONE_POOL=[
  "obs_peer_photo","obs_peer_douyin",           /* 看到同學出糗想拍照上傳／發抖影 */
  "d1daily","d2","d2daily","d2dance","d3daily","d4daily","d5daily","d6daily","d6swim","d6bully"
];

function shuffleArr(arr){
  const a=arr.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

function buildRandomRun(){
  const byId={}; NODES.forEach(n=>byId[n.id]=n);
  /* 必選兩題「看到同學拍照／發抖影」＋ 隨機抽 4 題其他日常／校園事件，共 17 題分佈在 7 關 */
  const mustPeer=["obs_peer_photo","obs_peer_douyin"];
  const others=shuffleArr(STANDALONE_POOL.filter(id=>!mustPeer.includes(id))).slice(0,4);
  const queues=[
    ...CAUSAL_CHAINS.map(c=>c.slice()),
    ...shuffleArr([...mustPeer,...others]).map(id=>[id])
  ];
  /* 隨機交錯抽出（Weighted random topological interleave），確保每條因果鏈內部順序絕對正確 */
  const orderedIds=[];
  while(queues.length){
    const totalLeft=queues.reduce((s,q)=>s+q.length,0);
    let r=Math.random()*totalLeft, pick=0;
    for(let i=0;i<queues.length;i++){
      r-=queues[i].length;
      if(r<=0){pick=i;break;}
    }
    orderedIds.push(queues[pick].shift());
    if(queues[pick].length===0)queues.splice(pick,1);
  }
  /* 將事件平均分配到 7 個關卡（每關 2~3 個），並隨機指定該關內不重疊的走路座標 X */
  const total=orderedIds.length;
  const perLevel=Array(LEVELS.length).fill(0);
  for(let i=0;i<total;i++)perLevel[Math.floor(i*LEVELS.length/total)]++;
  const run=[];
  let cursor=0;
  for(let lv=0;lv<LEVELS.length;lv++){
    const count=perLevel[lv];
    const sceneKey=LEVELS[lv].key;
    const placeName=PLACE_NAMES[sceneKey]||LEVELS[lv].title;
    /* 產生此關內不重疊的隨機 X 座標（420~1280），並由左到右排序讓走路順暢 */
    const slots=[];
    for(let k=0;k<count;k++){
      const segW=840/Math.max(1,count);
      const base=400+k*segW;
      const jitter=Math.floor(Math.random()*Math.max(40,segW-150));
      slots.push(Math.round(clamp(base+jitter,380,1280)));
    }
    slots.sort((a,b)=>a-b);
    for(let k=0;k<count;k++){
      const orig=byId[orderedIds[cursor++]];
      const dayNum=Math.min(6,Math.floor(lv*6/LEVELS.length)+1);
      const cleanTitle=orig.title.replace(/^第[一二三四五六七]天：/,"");
      run.push({
        ...orig,
        day:dayNum,
        runLevel:lv,
        runScene:sceneKey,
        runPlace:placeName,
        runTargetX:slots[k],
        runObj:"在"+placeName+"・"+(NODE_OBJ[orig.id]||cleanTitle),
        title:"第"+["一","二","三","四","五","六","七"][dayNum-1]+"天："+cleanTitle
      });
    }
  }
  return run;
}
