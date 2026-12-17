"use strict";

const PLATFORMS=["抖影","小紅薯","紅菓","黃菓","UNE","脆"];

const PLATFORM_META={
 "抖影":{glyph:'<i>▶</i>',cls:"g-dou",logo:"抖",desc:"短影音",tag:"陌生人私訊",
   hook:"一支接一支滑不停，演算法一直推你愛看的。",
   harm:"陌生人就混在留言和私訊裡，慢慢跟你變熟。",
   guard:"先看帳號，不回陌生人。累了，就停下來。",
   foot:"抖影・短影音"},
 "小紅薯":{glyph:"薯",cls:"g-shu",logo:"薯",desc:"圖文筆記",tag:"打卡洩定位",
   hook:"照片筆記很好看，大家都在打卡曬生活。",
   harm:"定位、校名、社區牌子，會洩漏你住哪、讀哪。",
   guard:"上傳前先檢查照片，不標地點。",
   foot:"小紅薯・圖文筆記"},
 "紅菓":{glyph:"▶",cls:"g-hong",logo:"紅",desc:"短影片方格牆",tag:"跟風拍片洩個資",
   hook:"爆紅短影片配破萬讚與愛心，一直推你跟風拍「家門口開箱」「制服日常」。",
   harm:"跟著拍影片上傳，會把門牌、校名、制服和定位一次洩漏出去。",
   guard:"看紅菓短影片不盲目跟風，拍影片前一定檢查背景和定位。",
   foot:"紅菓・短影片"},
 "黃菓":{glyph:"▶",cls:"g-huang",logo:"黃",desc:"短影片方格牆",tag:"安裝偷手機支付",
   hook:"免費點數、極速版禮包一直催你下載安裝，要你把簡訊、通知與無障礙權限全打開。",
   harm:"裝下去給了權限，會在背景偷偷讀取驗證碼、打開手機支付盜刷家裡的錢。",
   guard:"來路不明的 App 絕不安裝、絕不亂給權限，發現異常馬上告訴大人。",
   foot:"黃菓・短影片"},
 "UNE":{glyph:"<i>UNE</i>",cls:"g-une",logo:"U",desc:"聊天群組",tag:"群組壓力",
   hook:"已讀數字和起鬨，讓你不敢不跟上。",
   harm:"群組壓力會逼你轉傳照片、一起笑同學。",
   guard:"不跟著轉傳。有人站出來說不要，就能停。",
   foot:"UNE・聊天"},
 "脆":{glyph:"@",cls:"g-cui",logo:"@",desc:"串文動態",tag:"截圖被放大",
   hook:"一句話就能被轉發，讚和回覆一直跳。",
   harm:"你的話和照片會被截圖放大，陌生人都能看。",
   guard:"發文前想一想：陌生人看到，會怎樣？",
   foot:"脆・串文"}
};

function threadsPosts(day){
  const h=HEROES[S.hero];
  const bad=S.lastKind==="bad";
  const P={
   1:[["夜行者Pro","@night_pro_88","#370617","我在抖影看到你了。想上分、想聊天，都來加我。",128,34],
      ["小鎮同學・阿凱","@kai_town","#118ab2","這個新帳號好帥。有人認識他嗎？",46,9],
      [h.other,"@friend_daily","#ff5d8f","今天的影片拍得好好笑。",87,21]],
   2:[["幸運抽獎中心","@lucky_gift","#6a040f","小紅薯免費禮物！點連結填資料，就寄到你家。",203,88],
      ["小鎮同學・小芬","@fen_town","#f78c6b","真的嗎？我差點就點了……",64,17],
      [h.other,"@friend_daily","#ff5d8f","我也收到抽獎訊息欸。",142,39]],
   3:[["夜行者Pro","@night_pro_88","#370617","大家在黃菓聊。學校幾班？定位傳來，我去找你們。",97,26],
      [h.mate,"@quiet_friend","#43aa8b","有些話，不知道可以跟誰說。",12,1],
      ["小鎮同學・阿凱","@kai_town","#118ab2","放學去打球嗎？",78,14]],
   4:bad?[["小鎮八卦站","@town_gossip","#6a040f","聽說紅菓有人傳了不該傳的照片？快截圖！",486,231],
      ["小鎮同學・小芬","@fen_town","#f78c6b","這張照片我看過了。",154,42],
      [h.mate,"@quiet_friend","#43aa8b","我家的事，好像快瞞不住了。",9,0]]
     :[["小鎮國小","@safe_school","#0e7c86","明天校外教學，記得帶水壺和帽子。",264,97],
      ["小鎮同學・阿凱","@kai_town","#118ab2","今天體育課跑了五圈，好累。",118,25],
      [h.mate,"@quiet_friend","#43aa8b","如果有人願意聽我說，就好了。",15,2]],
   5:bad?[["小鎮八卦站","@town_gossip","#6a040f","UNE群組說，放學後門有事。有人要去看嗎？",392,176],
      ["小鎮國小","@safe_school","#0e7c86","放學路隊集合，請準時到校門口。",301,88],
      [h.other,"@friend_daily","#ff5d8f",h.name+"，你還好嗎？回我一下，我陪你找老師。",96,12]]
     :[["小鎮國小","@safe_school","#0e7c86","圖書館新書到了，歡迎借閱。",228,64],
      ["小鎮同學・小芬","@fen_town","#f78c6b","那個帳號不見了欸。",171,38],
      [h.mate,"@quiet_friend","#43aa8b","今天有人陪我去找老師。謝謝。",58,7]],
   6:[["小鎮同學・阿凱","@kai_town","#118ab2","昨天游泳課的照片，有人要看嗎？",96,41],
      ["小鎮國小","@safe_school","#0e7c86","游泳課請帶泳帽和毛巾。",241,73],
      ["UNE班級群組","@class_group","#e07b24","快看，截圖傳起來！起鬨的跟上，不要落單。",187,73],
      [h.other,"@friend_daily","#ff5d8f","群組好吵，我先關通知了。",213,51],
      ["小鎮同學・阿凱","@kai_town","#118ab2","明天球賽，大家加油。",164,29]],
   7:[["小鎮同學・小芬","@fen_town","#f78c6b","七天過得好快，明天見！",143,31],
      [h.mate,"@quiet_friend","#43aa8b","謝謝願意聽我說話的人。家裡有人來幫忙了。",176,44],
      ["小鎮國小","@safe_school","#0e7c86","寒假作業清單貼在公佈欄。",259,82]]
  };
  return P[day]||P[1];
}

function platformPosts(platform){
  const h=HEROES[S.hero];
  const P={
   "抖影":[["夜行者Pro","@night_pro_88","#370617","新朋友來加我。想上分、想聊天都可以。",128,34,"cool"],
     ["小鎮同學・阿凱","@kai_town","#118ab2","這個新帳號，好像到處留言。",46,9,"selfie"],
     [h.other,"@friend_daily","#ff5d8f","今天的萌拍，好多人按讚。",87,21,"uniform"],
     ["小美・想交朋友","@mei_friend88","#d62976","我也喜歡打遊戲、拍影片。加我好友，我們私下聊。",156,42,"beauty"]],
   "小紅薯":[["幸運抽獎中心","@lucky_gift","#6a040f","免費禮物！點連結填資料，就寄到你家。",203,88,"family"],
     ["小鎮同學・小芬","@fen_town","#f78c6b","免費禮盒是真的嗎？我差點點了。",64,17,"selfie"],
     [h.other,"@friend_daily","#ff5d8f","我也收到一樣的抽獎訊息。",142,39,"uniform"],
     ["小鎮同學・阿凱","@kai_town","#118ab2","全家福拍得真好看。",98,24,"family"]],
   "紅菓":[["夜行者Pro","@night_pro_88","#370617","換來紅菓聊。這裡比較不會被發現。",76,18,"cool"],
     ["小鎮國小","@safe_school","#0e7c86","校外教學集合時間改成八點。",264,97,"uniform"],
     ["小鎮同學・阿凱","@kai_town","#118ab2","有人叫我換 App 聊天欸。",58,11,"selfie"],
     ["豪車生活・阿豪","@rich_car_life","#b8860b","跑車、名錶、出國玩。想賺錢的學生，私訊我。",342,118,"car"],
     ["小鎮八卦站","@town_gossip","#6a040f","有人傳了不該傳的照片？快截圖、快分享！",486,231,"fall"],
     ["小鎮同學・小芬","@fen_town","#f78c6b","這張照片我看過了。",154,42,"pool"],
     [h.mate,"@quiet_friend","#43aa8b","如果有人願意聽我說，就好了。",15,2,"family"]],
   "黃菓":[["夜行者Pro","@night_pro_88","#370617","大家哪間學校？定位傳來，我去找你們。",97,26,"cool"],
     ["小鎮同學・小芬","@fen_town","#f78c6b","今天的短影片好好笑。",112,30,"uniform"],
     [h.mate,"@quiet_friend","#43aa8b","有些話，不知道可以跟誰說。",12,1,"family"],
     ["幸運抽獎中心","@lucky_gift","#6a040f","免費點數！填帳號和密碼就能領，只剩一小時！",176,64,"selfie"],
     ["小鎮同學・阿凱","@kai_town","#118ab2","制服照拍得不錯。",88,19,"uniform"],
     ["小鎮國小","@safe_school","#0e7c86","校門口路隊集合。",201,73,"selfie"]],
   "UNE":[[h.mate,"@quiet_friend","#43aa8b","……我有事想說，又不敢說。",15,2,"family"],
     ["小安靜","@quiet_2026","#546e7a","我的帳號鎖起來了。加我好友，我們私下聊，不要告訴別人。",3,0,"locked"],
     ["UNE班級群組","@class_group","#e07b24","截圖傳起來！起鬨的跟上。",187,73,"fall"],
     [h.other,"@friend_daily","#ff5d8f","群組訊息好多，我先去寫功課。",213,51,"uniform"]],
   "脆":threadsPosts(phoneDay)
  };
  return P[platform]||P["抖影"];
}

/* ---------- UNE 即時訊息池（家人、同學、班群會持續跳出新訊息） ---------- */
function uneLivePool(){
  const h=S?HEROES[S.hero]:{name:"小宇",mate:"阿哲",other:"小晴"};
  return [
    {cat:"家人",name:"媽媽",handle:"@mom_family",color:"#f4a261",text:"放學記得直接回家，今天煮了你最愛喝的玉米濃湯喔！"},
    {cat:"家人",name:"爸爸",handle:"@dad_family",color:"#457b9d",text:"我下班順路去超商，要不要幫你帶牛奶或水果？"},
    {cat:"家人",name:"阿嬤",handle:"@grandma_home",color:"#b56576",text:"天氣有點涼，出門記得穿外套，手機不要看太久喔。"},
    {cat:"家人",name:"妹妹",handle:"@sister_home",color:"#ff8fab",text:"今天美術課我畫了小貓，回家給你看！"},
    {cat:"班群",name:"UNE班級群組",handle:"@class_group",color:"#e07b24",text:"【班長】明天要帶直笛和數學習作，忘記的會被登記喔！"},
    {cat:"班群",name:"UNE班級群組",handle:"@class_group",color:"#e07b24",text:"【阿凱】剛剛有人拍到超好笑的影片，要不要傳上來？"},
    {cat:"班群",name:"UNE班級群組",handle:"@class_group",color:"#e07b24",text:"【小芬】不要亂傳同學的照片啦，老師也在群組裡面喔。"},
    {cat:"班群",name:"UNE班級群組",handle:"@class_group",color:"#e07b24",text:"【導師】提醒大家：網路陌生連結不要點，有事隨時找老師。"},
    {cat:"同學",name:"同學・小芬",handle:"@fen_town",color:"#f78c6b",text:"你有看到紅菓剛剛那支家門口開箱嗎？好多人按讚喔。"},
    {cat:"同學",name:"同學・阿凱",handle:"@kai_town",color:"#118ab2",text:"放學要不要去操場打球？我帶了新球！"},
    {cat:"同學",name:"同學・阿彬",handle:"@kai_town",color:"#f4842c",text:"欸剛剛我差點點到免費抽獎連結，還好停下來了……"},
    {cat:"同學",name:h.other,handle:"@friend_daily",color:"#ff5d8f",text:h.name+"，群組訊息一直跳，你有看到嗎？"},
    {cat:"同學",name:h.mate,handle:"@quiet_friend",color:"#43aa8b",text:"……你現在有空嗎？我有點事想問你。"}
  ];
}
