"use strict";
/* 只有實際做出紅線行動才直接五黑星，不把查證、拒絕或不小心被催促算為惡意。 */
var RISK_LESSONS={
selfie:{group:"privacy",name:"把自己的照片交給陌生人",harm:"一張自拍會露出臉、髮型或痣。對方可能存下來，假裝是你，或拿照片嚇你。",help:"先不傳。對方一直要，就保留對話並請信任的大人幫忙。"},
location:{group:"privacy",name:"傳出家附近的照片",harm:"照片裡的門牌、路牌或店招牌，像一條條線索。別人可能拼出你住在哪裡。",help:"不要用照片證明住哪。想分享風景，先和大人檢查背景。"},
data:{group:"privacy",name:"交出自己或別人的資料",harm:"名字、地址、電話、學校和班級湊在一起，陌生人就更容易找到人。別人的資料也不是我們的。",help:"沒有必要就不填；別人的資料先問本人，遇到可疑要求找大人。"},
rumor:{group:"rumor",name:"轉發還沒查清楚的消息",harm:"十個人傳，不等於十個人查過。舊圖或剪短的截圖，也可能讓一個無辜的人被誤會。",help:"先找最早的消息和日期，問老師或看正式通知。查不到，就不轉。"},
link:{group:"link",name:"點開或分享不明抽獎連結",harm:"免費獎品可能只是誘餌。假頁面長得像真的；你轉給同學，也會把他們帶進陷阱。",help:"先不點、不填、不分享。想確認，就自己打開平常用的官方網站，或請大人看。"},
code:{group:"key",name:"私訊認證碼給別人",harm:"認證碼像只能用一次的鑰匙。把它傳出去，別人可能用你的帳號跟同學說話。",help:"認證碼誰都不給，包括自稱老師的人。用平常的方式直接問老師。"},
email:{group:"key",name:"用 Une 傳出同學的信箱",harm:"有人拿到信箱，就可能寄假通知騙同學。私訊也能被截圖，不是保險箱。",help:"不替別人交出聯絡資料；請對方透過老師或由同學自己決定。"},
password:{group:"key",name:"用 Une 告訴同學自己的密碼",harm:"密碼像家門鑰匙。就算收訊的是同學，他的帳號也可能被冒用。",help:"不把密碼傳給任何人。已傳出去就找大人陪你換密碼。"},
privateRumor:{group:"dm",name:"用私訊讓假消息傳得更遠",harm:"你傳給一個人，他可以截圖再傳給整班。私下傳，消息一樣會越傳越大。",help:"不要繼續轉。傳錯就找大人幫忙，在原來傳過的地方說清楚。"},
money:{group:"other",name:"還沒確認就答應付款",harm:"就算很多人留言說買到了，也可能是假的。錢一匯出，很難拿回來。",help:"別急著付錢，先和信任的大人查商家。"},
pileon:{group:"other",name:"跟著大家去洗版罵人",harm:"一人留一句，很多句加起來就會讓人很難受，還可能罵錯人。",help:"不跟著罵。先停下來看完整經過，有需要找大人幫忙。"}
};
var RISK_BINDINGS={
photo:["selfie","data"],flame:["rumor"],code:["code","link"],dating:["data"],link:["link","data"],
scam:["money"],dogbite:["data","rumor"],catbelly:["link","rumor"],lostpet:["data","selfie"],flood:["rumor"],
morning:["rumor","link"],groupbuy:["money"],ghost:["rumor","data"],foodqueue:["pileon"],
dogcash:["rumor","link","data"],templeoath:["rumor","data"],boba:["link","location","data"],turtle:["rumor","link"],
ufo:["rumor"],bluecat:["rumor"],sticker:["rumor"],quiz:["data","link"],idol:["selfie","data"],skincare:["data","link"],
bfffight:["privateRumor"],plush:["money"],model:["selfie","data"],stationery:["link","password","data"],
home_photo:["location"],class_email:["email"],une_password:["password"],une_rumor:["privateRumor","rumor"]
};
function riskKeys(e){return e.riskList||RISK_BINDINGS[e.id]||["rumor"];}
function isRedLine(e){return riskKeys(e).some(function(k){return RISK_LESSONS[k].group!=="other";});}
(function addUneCases(){
var byId={};EVENTS.forEach(function(e){byId[e.id]=e;});
function extra(base,id,title,photoLabel,request,draft,safe,watch,consequence,commit){
var e=Object.assign({},byId[base]);
Object.assign(e,{id:id,title:title,sub:request,thought:"Une 跳出新訊息：「"+request+"」我現在要回嗎？",photoLabel:photoLabel,
danger:"Une 私訊警訊："+watch,failText:consequence,draft:draft,commitLabel:commit,lesson:safe,
dangerWords:[draft],
feed:[{name:"Une 新訊息",handle:"@une_notice",color:"#60b98c",demon:true,text:request,likes:0}],
advisor:{name:"阿綠",handle:"@green_diary",color:"#1d9e6c",text:safe},
choices:[{text:safe,kind:"good",effect:-32,fb:"先停下來，這次沒有把風險傳出去。"},
{text:"先不要回，把訊息交給可信任的大人看。",kind:"good",effect:-30,fb:"有人跟你一起看，就不用自己猜。"},
{text:"先用平常的方式，當面問是不是他傳的。",kind:"good",effect:-27,fb:"不用那則訊息裡的連結就能先確認。"}]});
EVENTS.push(e);
}
extra("photo","home_photo","Une：陌生人要看我家附近","虛構街景","可以拍你家旁邊的店和門牌給我看嗎？只傳給我就好。","好，我把家附近的照片傳給你了。","不傳家附近的照片。背景可能讓人猜到我住哪。","拍到店招牌，也可能露出住處。","對方把照片放大，認出了路牌和轉角那家店。","傳送家附近的照片");
extra("code","class_email","Une：有人來要同學的信箱","虛構 Une 通知","我是活動小幫手。直接把小安的郵件信箱傳給我，不用問他。","我把小安的信箱傳給你了。","先不給信箱。請對方找老師，或讓小安自己決定。","沒得到同學同意，不交出他的聯絡資料。","不久，小安的信箱收到一封假活動通知。","把同學的信箱傳出去");
extra("code","une_password","Une：同學跟我借遊戲密碼","虛構遊戲通知","借我你的遊戲密碼，我替你領新造型！就私訊我，沒人會看到。","好，我把我的密碼私訊給你。","密碼不私訊給任何人。等一下當面問同學。","即使訊息看起來來自熟人，也不要分享密碼。","陌生裝置登入了帳號，用主角的名字傳訊息。","用 Une 傳出自己的密碼");
extra("flood","une_rumor","Une：把停課謠言私訊出去","虛構群組截圖","聽說明天停課，不要貼公開貼文，偷偷私訊跟大家說一定停！","明天一定停課，我私訊跟你說，你再告訴別人喔。","我先看學校的正式通知。還不確定就不轉傳。","私訊也能截圖轉傳。","同學把私訊截成圖片再轉傳，有人差點錯過上課。","私訊同學，說謠言是真的");
})();
function seedRiskBag(){
var groups=["privacy","link","key"],selected=EVENTS.map(function(e,i){return e.chainStage===1&&e.chainRoot!=="stars"?i:-1;}).filter(i=>i>=0);
var star=EVENTS.findIndex(e=>e.chainRoot==="stars");var singer=selected.findIndex(i=>EVENTS[i].chainRoot==="singer");
if(star>=0&&singer>=0&&Math.random()<.5)selected[singer]=star;
EVENTS.forEach(function(e,i){if(e.publicFeed)selected.push(i);});
groups.forEach(function(group){
 var pool=EVENTS.map(function(e,i){return {e:e,i:i};}).filter(function(x){
 return selected.indexOf(x.i)<0&&!x.e.chainStage&&!x.e.publicFeed&&RISK_LESSONS[riskKeys(x.e)[0]].group===group;
 });
 if(pool.length)selected.push(pick(pool).i);
});
var remaining=shuffle(EVENTS.map(function(_,i){return i;}).filter(function(i){return selected.indexOf(i)<0;}));
var extra=Math.max(0,8-selected.length);return remaining.slice(extra).concat(shuffle(selected.concat(remaining.slice(0,extra))));
}
