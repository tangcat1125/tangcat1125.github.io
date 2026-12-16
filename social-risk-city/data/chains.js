"use strict";
// In-game stories only: no real messages, payments, contact details or threat instructions.
const SocialChains=(()=>{
 const configs={
  mule:{ending:"police",root:"陌生網友說能輕鬆賺零用錢，邀你替不認識的人幫忙收款。",title:"好賺的零用錢？",follow:"對方又催你替別人處理來路不明的錢，還一直叫你別跟家長說。",followTitle:"邀約的下一步：被推去當車手",take:"答應替對方收款",keep:"繼續替陌生人處理錢",safe:"不接這份差事，把對話交給信任的大人。",risk:"有人用零用錢作誘餌，找孩子替詐騙者接手來路不明的款項。",scene:"有人報案後，警方介入調查。警車來到社區，員警請家長陪同，把主角帶回去了解情況。",photo:"cash"},
  scare:{ending:"police",root:"幾個網友轉傳一張看不出前因後果的截圖，起鬨要你跟他們一起嚇同學。",title:"群組起鬨：大家一起嚇他",follow:"同學已經說自己很害怕。網友卻說只是玩笑，還催你再傳嚇人的訊息。",followTitle:"起鬨之後：同學收到恐嚇",take:"加入網友的起鬨",keep:"跟著送出恐嚇訊息",safe:"停止轉傳、別再嚇人，請老師協助保護同學。",risk:"跟著別人傳嚇人的話，對方可能真的害怕；群組裡的起鬨不會讓傷害變小。",scene:"同學找老師求助，威嚇訊息被保留下來。警方到場，請家長陪同帶主角去了解狀況。",photo:"chat"},
  singer:{ending:"missing",root:"陌生帳號說你唱歌好聽，要介紹你去當歌手，說先保密才不會失去機會。",title:"神祕邀約：來當歌手",follow:"對方又催主角單獨出門，還說不用先讓家長知道。家人不知道這個約會。",followTitle:"試唱邀約：叫我瞞著家人赴約",take:"瞞著家長答應試唱邀約",keep:"不告訴家人，自己赴約",safe:"不單獨赴約，把邀約給家人或老師一起看。",risk:"稱讚和夢想可能是誘餌。對方要求保密、單獨見面，是需要找大人幫忙的警訊。",scene:"主角照約離開後一直沒有回家，也沒有回訊息。家長急得發出尋人貼文。",photo:"ticket"},
  stars:{ending:"missing",root:"網友傳來漂亮的星空照，邀你一起去看星星，說這是只屬於你們的秘密。",title:"神祕邀約：晚上去看星星",follow:"對方催主角獨自赴約，還要求不要讓家長知道。家人以為主角仍在家。",followTitle:"看星星邀約：要我自己出門",take:"瞞著家人答應看星星",keep:"瞞著家人，自己出門",safe:"不要自行出門。留在安全的地方，找信任的大人。",risk:"照片很好看，也不能證明對方安全。凡是要保密、單獨見面的陌生邀約，都要先拒絕。",scene:"時間越來越晚，主角沒有回家，也沒有回訊息。家長急得發出尋人貼文。",photo:"sunset"}
 };
 function choice(text){
  return {text,kind:"good",effect:-37,fb:"你先停下來，找信任的大人一起處理。危險沒有繼續往前。"};
 }
 const generalSafe=()=>choice("先不要回、不要照做，把對話給信任的大人看。");
 function make(id,conf,stage){
  const isNext=stage===2,offer=isNext?conf.follow:conf.root,source=isNext?"前一則訊息的後續":"Une 陌生私訊";
  const ended=conf.ending==="police"?"警方介入":"家長尋人";
  return {id:isNext?id+"_next":id,chainRoot:id,chainStage:stage,isFollowup:isNext,critical:isNext?conf.ending:null,
   title:isNext?conf.followTitle:conf.title,sub:offer,thought:offer,face:"worried",account:"mimic",photo:conf.photo,photoLabel:"虛構訊息圖卡",
   photoFlaw:"先看訊息是誰傳的：陌生帳號的照片和甜言蜜語不是身分證明。",engines:{U:-18,X:55,Y:35,A:38,DI:67,pf:8},danger:conf.risk,
   feed:[{name:source,handle:"@une_story",color:"#b388d9",demon:true,text:offer,likes:18,photo:conf.photo,photoLabel:"虛構情境"}],
   advisor:{name:"阿綠",handle:"@green_diary",color:"#1d9e6c",text:conf.safe,likes:2},
   draft:isNext?"我決定照對方的話做。":"我先答應對方的要求。",dangerWords:["照對方的話","先答應"],
   commitLabel:isNext?conf.keep:conf.take,choices:[choice(conf.safe),generalSafe()],
   follow:["有人又傳了一次這則訊息。","越催越急，不代表越可信。","同學問：這是真的嗎？"],
   failText:isNext?conf.scene:"你先答應了。對方把要求往前推一步，請留意接下來的訊息。",
   lesson:conf.safe,consequenceLabel:ended, riskList:[id==="mule"?"money":id==="scare"?"privateRumor":"data"]};
 }
 function recovery(cur){
  const conf=configs[cur.chainRoot];
  if(conf&&cur.chainStage===1)return make(cur.chainRoot,conf,2);
  const keys=riskKeys(cur),l=RISK_LESSONS[keys[0]];
  return {...cur,id:cur.id+"_next",title:"後續｜"+cur.title,chainRoot:cur.id,chainStage:2,isFollowup:true,critical:null,riskList:keys,
   thought:"剛才那則東西已經傳出去了，有人又傳了一次。我現在要怎麼做？",sub:"上一則訊息已送出，還可以停下、查清楚，並請大人幫忙。",
   feed:[{name:"上一則貼文的後續",handle:"@after_send",color:"#8fa3cc",text:cur.failText,likes:0}],
   advisor:{name:"阿綠",handle:"@green_diary",color:"#1d9e6c",text:l.help,likes:0},
   choices:[choice(l.help),generalSafe()],draft:"我不想停，讓這件事自己下去吧。",dangerWords:["不想停"],
   commitLabel:"不處理，讓它繼續傳",failText:"沒有人阻止，錯誤訊息繼續擴散。",lesson:l.help};
 }
 function resolve(cur,stars){
   if(!cur.isFollowup)return {stars:Math.min(4,stars+1),next:recovery(cur),critical:null};
   if(cur.critical)return {stars:5,next:null,critical:{kind:cur.critical,title:cur.title,details:cur.failText,lesson:cur.lesson}};
   return {stars:Math.min(5,stars+1),next:null,critical:null};
 }
 Object.keys(configs).forEach(k=>EVENTS.push(make(k,configs[k],1)));
 return {resolve,configs};
})();
