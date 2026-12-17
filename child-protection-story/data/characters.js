"use strict";

const HEROES={
 yu:{name:"小宇",mate:"阿哲",other:"小晴",desc:"喜歡打遊戲。遇到事情，他常想自己扛。"},
 qing:{name:"小晴",mate:"小安",other:"小宇",desc:"心思很細。遇到事情，她會先想很多。"}
};

const CHAR_STYLE={
 yu:{skin:"#ffd9a8",skinSide:"#e8b57e",hair:"#3a2c22",shirt:"#ff8c42",shirtSide:"#d96c26",shirtTop:"#ffab6b",pants:"#2b50aa",pantsSide:"#1e3a7d",shoes:"#e23b3b",shoesSide:"#b02a2a",kind:"hood"},
 qing:{skin:"#ffe0b8",skinSide:"#edb87f",hair:"#5a3421",shirt:"#ff5d8f",shirtSide:"#d63d70",shirtTop:"#ff8fab",pants:"#5a4fcf",pantsSide:"#4238a3",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"ponytail"},
 azhe:{skin:"#f2c48d",skinSide:"#d9a05f",hair:"#20303c",shirt:"#43aa8b",shirtSide:"#2f7d63",shirtTop:"#6cc7a8",pants:"#37474f",pantsSide:"#263238",shoes:"#ffd166",shoesSide:"#d9a62e",kind:"cap"},
 xiaoan:{skin:"#ffd9a8",skinSide:"#e8b57e",hair:"#2d1b3d",shirt:"#9b5de5",shirtSide:"#7438bd",shirtTop:"#b983f2",pants:"#37474f",pantsSide:"#263238",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"bob"},
 devil:{skin:"#b388d9",skinSide:"#8e63b8",hair:"#24102f",shirt:"#4a2456",shirtSide:"#33173d",shirtTop:"#5f3170",pants:"#24102f",pantsSide:"#170a1f",shoes:"#17102a",shoesSide:"#0d0819",kind:"devil"},
 god:{skin:"#ffe8c9",skinSide:"#f2c48d",hair:"#f5b301",shirt:"#fff8e7",shirtSide:"#e8d9ae",shirtTop:"#ffffff",pants:"#f5b301",pantsSide:"#c78f00",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"god"},
 clerk:{skin:"#f2c48d",skinSide:"#d9a05f",hair:"#37474f",shirt:"#06d6a0",shirtSide:"#048a6b",shirtTop:"#3fe0bb",pants:"#263238",pantsSide:"#182227",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"bob"},
 kai:{skin:"#ffd9a8",skinSide:"#e8b57e",hair:"#20303c",shirt:"#118ab2",shirtSide:"#0b5f7a",shirtTop:"#3aa7c9",pants:"#37474f",pantsSide:"#263238",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"cap"},
 teacher:{skin:"#ffe0b8",skinSide:"#edb87f",hair:"#6b3f22",shirt:"#0e7c86",shirtSide:"#0a5a63",shirtTop:"#2aa3ad",pants:"#263238",pantsSide:"#182227",shoes:"#f5b301",shoesSide:"#c78f00",kind:"teacher"},
 /* 同學群：髮型、服裝、個性都不同 */
 fen:{skin:"#ffe0b8",skinSide:"#edb87f",hair:"#7a3b1e",shirt:"#06d6a0",shirtSide:"#048a6b",shirtTop:"#3fe0bb",pants:"#118ab2",pantsSide:"#0b5f7a",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"twin",item:"phone"},
 jun:{skin:"#f2c48d",skinSide:"#d9a05f",hair:"#17203a",shirt:"#3867e8",shirtSide:"#24449c",shirtTop:"#5b84f0",pants:"#263238",pantsSide:"#182227",shoes:"#ffd166",shoesSide:"#d9a62e",kind:"spiky",item:"ball"},
 mei:{skin:"#ffd9a8",skinSide:"#e8b57e",hair:"#3a2c22",shirt:"#ffd166",shirtSide:"#d9a62e",shirtTop:"#ffe082",pants:"#e63946",pantsSide:"#a4133c",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"bob",glasses:true,item:"book"},
 wei:{skin:"#e8b07e",skinSide:"#c98a4b",hair:"#20303c",shirt:"#57cc7a",shirtSide:"#2a9d5c",shirtTop:"#8be09a",pants:"#37474f",pantsSide:"#263238",shoes:"#e23b3b",shoesSide:"#b02a2a",kind:"cap",capColor:"#2a9d5c",item:"ball"},
 ling:{skin:"#ffe8d6",skinSide:"#f2c48d",hair:"#2d1b3d",shirt:"#9b5de5",shirtSide:"#7438bd",shirtTop:"#b983f2",pants:"#5a4fcf",pantsSide:"#4238a3",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"long",item:"book"},
 bin:{skin:"#ffd9a8",skinSide:"#e8b57e",hair:"#4a3226",shirt:"#f4842c",shirtSide:"#c25e14",shirtTop:"#ffa25e",pants:"#2b50aa",pantsSide:"#1e3a7d",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"spiky",glasses:true,item:"phone"},
 ya:{skin:"#ffe0b8",skinSide:"#edb87f",hair:"#5a3421",shirt:"#ef476f",shirtSide:"#c21847",shirtTop:"#ff7d9c",pants:"#ffd166",pantsSide:"#d9a62e",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"bun",item:"bag"},
 /* 老師群 */
 counselor:{skin:"#ffe8d6",skinSide:"#f2c48d",hair:"#4e2d16",shirt:"#cdb4db",shirtSide:"#a983c4",shirtTop:"#e2d0ee",pants:"#4a3a5e",pantsSide:"#352847",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"bun",glasses:true,item:"clipboard"},
 nurse:{skin:"#ffe0b8",skinSide:"#edb87f",hair:"#37474f",shirt:"#ffffff",shirtSide:"#cfd8dc",shirtTop:"#ffffff",pants:"#ff8fab",pantsSide:"#d63d70",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"bob",badge:"+",item:"clipboard"},
 coach:{skin:"#e8b07e",skinSide:"#c98a4b",hair:"#17203a",shirt:"#e63946",shirtSide:"#a4133c",shirtTop:"#ff6b7a",pants:"#17203a",pantsSide:"#0d1327",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"cap",capColor:"#17203a",badge:"哨",item:"ball"},
 principal:{skin:"#f2c48d",skinSide:"#d9a05f",hair:"#9aa5ad",shirt:"#2b3350",shirtSide:"#1a2038",shirtTop:"#3d476b",pants:"#1a2038",pantsSide:"#101527",shoes:"#17203a",shoesSide:"#0d1327",kind:"grey",glasses:true,badge:"校"},
 advisor:{skin:"#ffe8c9",skinSide:"#f2c48d",hair:"#0e7c86",shirt:"#eafaf2",shirtSide:"#a9e5c8",shirtTop:"#ffffff",pants:"#0a5a63",pantsSide:"#063f46",shoes:"#ffd166",shoesSide:"#d9a62e",kind:"bun",glasses:true,badge:"✓",item:"book"},
 /* 家人 */
 dad:{skin:"#f2c48d",skinSide:"#d9a05f",hair:"#2b2119",shirt:"#457b9d",shirtSide:"#2f5a78",shirtTop:"#6b9dbd",pants:"#37474f",pantsSide:"#263238",shoes:"#5b3a22",shoesSide:"#3d2615",kind:"spiky",beard:true,item:"bag"},
 mom:{skin:"#ffe0b8",skinSide:"#edb87f",hair:"#6b3f22",shirt:"#f4a261",shirtSide:"#d97e3f",shirtTop:"#ffc08a",pants:"#7a4a2b",pantsSide:"#5a3520",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"bun",apron:true,item:"bag"},
 brother:{skin:"#ffd9a8",skinSide:"#e8b57e",hair:"#3a2c22",shirt:"#ffd60a",shirtSide:"#d9b400",shirtTop:"#ffe95e",pants:"#06d6a0",pantsSide:"#048a6b",shoes:"#e23b3b",shoesSide:"#b02a2a",kind:"cap",capColor:"#3867e8",item:"ball"},
 sister:{skin:"#ffe8d6",skinSide:"#f2c48d",hair:"#7a3b1e",shirt:"#ff8fab",shirtSide:"#d63d70",shirtTop:"#ffb3c6",pants:"#9b5de5",pantsSide:"#7438bd",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"twin",item:"book"},
 grandpa:{skin:"#e8b07e",skinSide:"#c98a4b",hair:"#cfd8dc",shirt:"#8a9a5b",shirtSide:"#67763f",shirtTop:"#a9bc7d",pants:"#5b4a3a",pantsSide:"#42352a",shoes:"#37474f",shoesSide:"#263238",kind:"grey",beard:true,glasses:true,item:"cane"},
 grandma:{skin:"#ffe0b8",skinSide:"#edb87f",hair:"#e8eef2",shirt:"#b56576",shirtSide:"#8f4557",shirtTop:"#cf8a99",pants:"#6d597a",pantsSide:"#4e3f59",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"bun",glasses:true,apron:true,item:"bag"},
 /* 店員、路人、學長姐 */
 clerk2:{skin:"#e8b07e",skinSide:"#c98a4b",hair:"#17203a",shirt:"#06a77d",shirtSide:"#047a5c",shirtTop:"#2fc79e",pants:"#263238",pantsSide:"#182227",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"cap",capColor:"#06a77d",apron:true,badge:"店"},
 aunt:{skin:"#f2c48d",skinSide:"#d9a05f",hair:"#4e2d16",shirt:"#e07b24",shirtSide:"#b85c14",shirtTop:"#f49c4a",pants:"#7a4a2b",pantsSide:"#5a3520",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"bob",item:"bag"},
 uncle:{skin:"#e8b07e",skinSide:"#c98a4b",hair:"#37474f",shirt:"#6a8eae",shirtSide:"#4a6a86",shirtTop:"#8fb0c9",pants:"#37474f",pantsSide:"#263238",shoes:"#5b3a22",shoesSide:"#3d2615",kind:"grey",beard:true},
 delivery:{skin:"#f2c48d",skinSide:"#d9a05f",hair:"#17203a",shirt:"#ff8c42",shirtSide:"#d96c26",shirtTop:"#ffab6b",pants:"#263238",pantsSide:"#182227",shoes:"#17203a",shoesSide:"#0d1327",kind:"cap",capColor:"#e63946",badge:"送",item:"gift"},
 jogger:{skin:"#e8b07e",skinSide:"#c98a4b",hair:"#2d1b3d",shirt:"#25f4ee",shirtSide:"#0fb8b2",shirtTop:"#7df7f2",pants:"#17203a",pantsSide:"#0d1327",shoes:"#ff5d8f",shoesSide:"#d63d70",kind:"ponytail"},
 seniorSis:{skin:"#ffe8d6",skinSide:"#f2c48d",hair:"#3a2c22",shirt:"#ffffff",shirtSide:"#cfd8dc",shirtTop:"#ffffff",pants:"#2b50aa",pantsSide:"#1e3a7d",shoes:"#17203a",shoesSide:"#0d1327",kind:"long",badge:"姐",item:"book"},
 seniorBro:{skin:"#ffd9a8",skinSide:"#e8b57e",hair:"#17203a",shirt:"#ffffff",shirtSide:"#cfd8dc",shirtTop:"#ffffff",pants:"#263238",pantsSide:"#182227",shoes:"#ffffff",shoesSide:"#cfd8dc",kind:"spiky",badge:"哥",item:"bag"},
 /* 陌生人多種化身：帳號背後的角色 */
 handsome:{skin:"#ffe8d6",skinSide:"#f2c48d",hair:"#101418",shirt:"#17203a",shirtSide:"#0d1327",shirtTop:"#2b3350",pants:"#101418",pantsSide:"#05070a",shoes:"#101418",shoesSide:"#05070a",kind:"spiky",sunglasses:true,badge:"★",item:"phone"},
 beauty:{skin:"#ffe8d6",skinSide:"#f2c48d",hair:"#2d1b3d",shirt:"#d62976",shirtSide:"#a4133c",shirtTop:"#f0568f",pants:"#6a040f",pantsSide:"#4a030a",shoes:"#ffd166",shoesSide:"#d9a62e",kind:"long",item:"phone"},
 richman:{skin:"#f2c48d",skinSide:"#d9a05f",hair:"#101418",shirt:"#3a2c10",shirtSide:"#241a08",shirtTop:"#5a4718",pants:"#101418",pantsSide:"#05070a",shoes:"#ffd166",shoesSide:"#d9a62e",kind:"spiky",sunglasses:true,badge:"$",item:"gift"},
 lockedman:{skin:"#9aa5ad",skinSide:"#6e7a82",hair:"#263238",shirt:"#37474f",shirtSide:"#263238",shirtTop:"#546e7a",pants:"#263238",pantsSide:"#182227",shoes:"#101418",shoesSide:"#05070a",kind:"hood",mask:true,badge:"鎖"},
 giftman:{skin:"#ffd9a8",skinSide:"#e8b57e",hair:"#6a040f",shirt:"#e63946",shirtSide:"#a4133c",shirtTop:"#ff6b7a",pants:"#5a189a",pantsSide:"#3c096c",shoes:"#ffd166",shoesSide:"#d9a62e",kind:"cap",capColor:"#ffd60a",badge:"禮",item:"gift"},
 gossip:{skin:"#cdb4db",skinSide:"#a983c4",hair:"#24102f",shirt:"#4a2456",shirtSide:"#33173d",shirtTop:"#5f3170",pants:"#24102f",pantsSide:"#170a1f",shoes:"#101418",shoesSide:"#05070a",kind:"bob",mask:true,badge:"八",item:"camera"}
};

/* ---------- 擴充角色群：同學、老師、家人、路人、學長姐、化身 ---------- */
/* [id, 造型, 名字, x, 巡邏範圍, 速度, 表情, 大小, bottom, 類別, 對話泡泡] */
const CROWD=[
 ["crowdGrandma","grandma","阿嬤",105,26,16,"happy",0.92,92,"",["慢慢走喔。","回家吃飯了。"]],
 ["crowdBrother","brother","弟弟",300,52,34,"happy",0.8,92,"",["哥哥／姐姐，陪我玩！","我有乖乖寫功課。"]],
 ["crowdSister","sister","妹妹",415,44,30,"happy",0.8,92,"",["我的畫好看嗎？","今天老師誇我。"]],
 ["crowdMom","mom","媽媽",475,30,18,"neutral",0.96,92,"",["功課寫完了嗎？","晚餐快好了。"]],
 ["crowdDad","dad","爸爸",545,24,16,"neutral",0.99,92,"",["今天在學校好嗎？","下班了，回家吧。"]],
 ["crowdDevil","devil","惡魔",672,72,26,"scared",0.94,92,"",["快回他訊息……","免費的，不拿可惜……"]],
 ["crowdFen","fen","同學小芬",722,58,30,"happy",0.93,92,"",["今天的影片好好笑。","放學去買飲料嗎？"]],
 ["crowdDelivery","delivery","外送員",818,72,44,"neutral",0.96,92,"",["餐點到了！","騎車要小心。"]],
 ["crowdGossip","gossip","八卦站主・化身",882,64,28,"scared",0.94,92,"avatarGhost",["截圖傳給我……","越勁爆越好……"]],
 ["crowdJun","jun","同學阿俊",930,62,36,"happy",0.93,92,"",["打球嗎？","那個帳號好怪。"]],
 ["crowdHandsome","handsome","帥哥・化身",992,64,28,"neutral",0.94,92,"avatarGhost",["加我好友……","我帶你上分……"]],
 ["crowdSeniorSis","seniorSis","學姐",1042,54,28,"happy",0.97,92,"",["學弟妹，早安。","今天社團要集合。"]],
 ["crowdAunt","aunt","買菜阿姨",1128,48,24,"happy",0.95,92,"",["今天的菜很新鮮。","晚餐煮湯好了。"]],
 ["crowdGiftman","giftman","禮物男・化身",1258,64,28,"happy",0.94,92,"avatarGhost",["免費禮物……","只剩一小時……"]],
 ["crowdClerk2","clerk2","夜班店員",1328,36,20,"neutral",0.96,92,"",["歡迎光臨。","今天特價喔。"]],
 ["crowdBin","bin","同學阿彬",1405,56,32,"worry",0.93,92,"",["幫我填資料啦……","抽獎是真的嗎？"]],
 ["crowdMei","mei","同學小美",1572,58,30,"happy",0.93,92,"",["這本書很好看。","借你看一天。"]],
 ["crowdUncle","uncle","遛狗叔叔",1662,66,26,"happy",0.97,92,"",["小狗乖乖。","晚上散步很舒服。"]],
 ["crowdRich","richman","跑車男・化身",1722,64,28,"neutral",0.94,92,"avatarGhost",["想賺錢嗎……","跑車名錶……"]],
 ["crowdLing","ling","同學小玲",1842,52,28,"neutral",0.93,92,"",["我喜歡畫畫。","今天畫了小貓。"]],
 ["crowdCounselor","counselor","輔導老師",1928,30,16,"happy",0.96,92,"",["同學們早安。","今天輔導室有活動。"]],
 ["crowdYa","ya","同學小雅",2012,54,32,"happy",0.93,92,"",["一起去圖書館！","我借到新書了。"]],
 ["crowdBeauty","beauty","美女・化身",2078,64,28,"happy",0.94,92,"avatarGhost",["私下聊……","不要告訴別人……"]],
 ["crowdNurse","nurse","護理師",2148,30,16,"happy",0.96,92,"",["同學們早安。","今天要量身高。"]],
 ["crowdAdvisor","advisor","鄰居阿姨",2202,22,14,"happy",0.95,92,"",["今天天氣真好。","去市場買水果。"]],
 ["crowdJogger","jogger","跑步姐姐",2308,84,52,"happy",0.97,92,"",["跑起來！","運動完要喝水。"]],
 ["crowdCoach","coach","教練",2398,36,20,"neutral",0.99,92,"",["游泳課集合了。","先做暖身操。"]],
 ["crowdWei","wei","同學大偉",2538,58,34,"happy",0.93,92,"",["我跑最快！","下課來比賽。"]],
 ["crowdLocked","lockedman","鎖帳號人・化身",2602,64,28,"neutral",0.94,92,"avatarGhost",["我的帳號鎖起來了……","私下聊……"]],
 ["crowdPrincipal","principal","校長",2708,28,14,"happy",0.98,92,"",["同學們早安。","今天也要加油。"]],
 ["crowdSeniorBro","seniorBro","學長",2832,56,30,"happy",0.97,92,"",["放學一起走。","明天有球賽。"]],
 ["crowdGod","god","天神",2868,64,24,"happy",0.94,92,"",["今天的小鎮很熱鬧。","星星出來了。"]],
 ["crowdGrandpa","grandpa","阿公",2922,34,15,"happy",0.93,92,"",["慢慢走，安全第一。","孫子孫女最乖了。"]]
];

/* 事件人物輪替：不同事件換不同臉，不重複 */
const NODE_CAST={
 d1:["strangerWrap","handsome","夜行者Pro・帥哥化身","scared"],
 d1daily:["crowdFen","fen","同學小芬","happy"],
 d2:["strangerWrap","giftman","幸運抽獎中心・禮物化身","scared"],
 d2daily:["crowdMom","mom","媽媽","neutral"],
 d2dance:["crowdJun","jun","同學阿俊","happy"],
 d3info:["strangerWrap","handsome","夜行者Pro・帥哥化身","scared"],
 d3daily:["crowdBin","bin","同學阿彬","worry"],
 d4daily:["teacherWrap","teacher","老師","neutral"],
 d4photo:["strangerWrap","beauty","陌生帳號・美女化身","scared"],
 d5threat:["strangerWrap","lockedman","陌生帳號・鎖社群化身","scared"],
 d5daily:["crowdSeniorSis","seniorSis","學姐","neutral"],
 d6daily:["crowdBin","bin","同學阿彬","worry"],
 d6swim:["crowdMom","mom","媽媽","neutral"],
 d6bully:["crowdDad","dad","爸爸","worry"],
 obs_peer_photo:["crowdBin","bin","同學阿彬","scared"],
 obs_peer_douyin:["crowdFen","fen","同學小芬","worry"],
 red_short_watch:["crowdJun","jun","同學阿俊","happy"],
 red_short_upload:["strangerWrap","beauty","紅菓熱門推手・化身","scared"],
 yellow_app_install:["strangerWrap","giftman","黃菓禮包推手・化身","scared"],
 yellow_pay_steal:["crowdMom","mom","媽媽","scared"]
};
