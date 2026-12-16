"use strict";
/* ===== 教師回饋臉書連結設定 ===== */
var FEEDBACK_FB_URL="https://www.facebook.com/kemi.tang";

/* ===== 城市人口角色、場景時間、跟風者清單 ===== */
var ROLES=[
{name:"查證守護者",pct:3,color:"#1d9e6c",n:1},
{name:"熱心分享者",pct:12,color:"#37b24d",n:3},
{name:"無知跟風者",pct:55,color:"#8fa3cc",n:13},
{name:"情緒轉貼者",pct:18,color:"#e8910c",n:4},
{name:"帶風向者",pct:9,color:"#e05252",n:2},
{name:"惡魔引擎",pct:3,color:"#7c3aed",n:1}
];

var BUBTEXT={
red:"!",
green:"✓",
purple:"?",
heart:"♥",
repost:"↻ 轉貼",
shot:"▣ 截圖",
like:"♥ 讚"
};

var FOLLOWERS=[
["跟風者","@follow_wind","#8fa3cc"],
["無知跟風者","@just_passing","#8fa3cc"],
["情緒轉貼者","@angry_share","#e8910c"],
["帶風向者","@wind_maker","#e05252"],
["熱心分享者","@warm_share","#37b24d"],
["路人","@passerby_09","#8fa3cc"]
];

var LINE_CLASSMATES=[
{sender:"阿明（同班）",msgs:["欸你看了嗎？大家都在轉發這件事！快發出去啦！","班上好多人都在傳這個，你怎麼還沒按發布？","快點發啦，等一下大家都要看你的！"]},
{sender:"班群 803（28）",msgs:["[轉傳訊息] 大家快看這個！真的假的太扯了，快轉給全班！","@小宇 你剛剛不是說要發文嗎？快點發出來！","[轉傳×12] 剛剛又有人截圖了，不傳就跟不上話題！"]},
{sender:"小美（社團）",msgs:["欸小宇，剛剛社團也在傳同一個消息欸，超多人按讚！","大家都傳了，我剛剛也轉了，你快按發布啦！","這件事已經洗版了，你快回他不然會錯過！"]},
{sender:"凱文（隔壁班）",msgs:["哥你還沒發喔？剛剛我們班已經傳瘋了！","超多人轉發同一個貼文，快跟上啦！","別猶豫了啦，大家都在看，快按發布！"]}
];

var SCENES=[
{scene:"bed",time:"night",clock:"22:47",cap:"床邊 · 夜晚",citySub:"夜晚：大家回大樓了，窗戶還亮著，滴滴打字聲不停",tired:82},
{scene:"school",time:"day",clock:"12:20",cap:"學校 · 白天",citySub:"白天：小人在街道走動，去學校、逛超商、滑手機",tired:35},
{scene:"store",time:"dusk",clock:"18:05",cap:"便利超商 · 傍晚",citySub:"傍晚：排隊的人都在滑手機，城市慢慢亮起燈",tired:55},
{scene:"store",time:"day",clock:"10:15",cap:"便利超商 · 白天",citySub:"白天：超商人來人往，每個人都在滑手機",tired:30},
{scene:"school",time:"dusk",clock:"17:40",cap:"學校 · 傍晚",citySub:"傍晚：放學的人潮邊走邊滑，城市慢慢亮燈",tired:60},
{scene:"bed",time:"dusk",clock:"20:30",cap:"床邊 · 傍晚",citySub:"傍晚：大家回家了，窗戶一盞盞亮起，滴滴聲開始",tired:68}
];
