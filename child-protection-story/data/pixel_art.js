"use strict";

/* ---------- 點陣方格虛擬照片：萌拍、酷帥、制服、全家福 ---------- */
const PHOTO_SCENE={
  d1:"cool",d1daily:"dance",d2daily:"family",d2dance:"dance",d3info:"uniform",d6daily:"fall",d6swim:"pool",
  obs_peer_photo:"peer_photo",obs_peer_douyin:"peer_douyin",
  red_short_watch:"red_short",red_short_upload:"selfie",
  yellow_pay_steal:"yellow_pay"
};

const PHOTO_TRIGGER={
 d1:{afterMsg:true,title:"照片",sub:"對方傳來的照片",
   lines:["他又傳來一張照片。","「這是我本人。帥吧？」"],
   city:"手機跳出一張照片。"},
 d1daily:{afterMsg:false,title:"發文",sub:"剛拍好的舞蹈影片・濾鏡：閃亮",
   lines:["原來是學長在飲料店門口表演轉球，大家圍著看，拍手叫好。",
          "{hero}跟著音樂節拍，練起酷帥的舞蹈動作，舉起手機自拍影片。",
          "同學阿凱突然跳進鏡頭做鬼臉，大家笑成一團。","影片拍好了，正在預覽。"],
   city:"騎樓門口，音樂響起，{hero}練舞蹈，同學搗蛋入鏡。"},
 d2dance:{afterMsg:false,title:"挑戰影片",sub:"抖影・舞蹈挑戰",
   lines:["影片裡的人站到椅子上跳舞，轉圈又跳下，留言一直起鬨。",
          "同學跟著模仿，差點撞到桌子，大家又笑又叫。",
          "{hero}的手機一直震，留言和私訊一起跳出來。"],
   city:"教室裡，同學圍著看舞蹈挑戰影片。"},
 d2daily:{afterMsg:false,title:"發文",sub:"剛拍好的照片",
   lines:["媽媽把大家叫到沙發前：「來，拍一張全家福！」",
          "{hero}舉起手機，大家靠過來笑。","喀嚓——照片拍好了。"],
   city:"客廳裡，全家人靠在一起拍照。"},
 d3info:{afterMsg:true,title:"相簿",sub:"手機裡的照片",
   lines:["{hero}打開相簿。","上星期放學，家人在校門口接{hero}，拍了這張制服照。"],
   city:"相簿裡有一張校門口的照片。"},
 d6daily:{afterMsg:false,title:"照片",sub:"群組傳來的照片",
   lines:["同學小彬在教室門口跌倒了，書包裡的東西散了一地。",
          "旁邊有人舉起手機拍照，笑著傳到班級群組。","群組跳出這張照片。"],
   city:"教室門口，同學跌倒，大家圍了過去。"},
 d6swim:{afterMsg:true,title:"照片",sub:"群組傳來的照片",
   lines:["這時，班級群組跳出一張游泳池邊的照片。","照片中間被打上馬賽克。"],
   city:"游泳池邊，群組傳來一張照片。"},
 obs_peer_photo:{afterMsg:false,title:"拍照發文",sub:"剛偷拍好的照片・準備上傳",
   lines:["{hero}剛好看到同學打翻飲料、衣服濕一大片，一臉慌張。",
          "{hero}忍不住舉起手機「喀嚓」拍了下來，覺得超好笑，正準備加上字卡上傳。"],
   city:"{hero}舉起手機拍下同學出糗的瞬間。"},
 obs_peer_douyin:{afterMsg:false,title:"抖影錄影",sub:"剛拍好的短影片・準備發抖影",
   lines:["{hero}看到同學在旁邊手忙腳亂、急得快哭了，順手按了錄影。",
          "畫面套上搞笑音效和濾鏡，抖影跳出「立即發布，衝熱門！」"],
   city:"{hero}把同學慌張的樣子錄成短影片。"},
 red_short_watch:{afterMsg:true,title:"紅菓短影片",sub:"熱門推薦・破萬讚",
   lines:["紅菓首頁跳出一支超紅短影片：『跟我一起拍校服＋家門口開箱！』",
          "愛心和分享數一直在飆升，下面留言都在喊『換你拍！』"],
   city:"手機裡紅菓短影片的讚數一直往上跳。"},
 red_short_upload:{afterMsg:false,title:"紅菓／抖影上傳",sub:"剛拍好的日常開箱影片",
   lines:["{hero}照著紅菓爆紅短影片的拍法，對著鏡頭拍了一段『今天穿制服回家』。",
          "門牌、社區招牌和制服名牌全都拍進去了。"],
   city:"{hero}拍好日常短影片，手指停在上傳鍵上。"},
 yellow_pay_steal:{afterMsg:true,title:"手機異常通知",sub:"行動支付・連續扣款警示",
   lines:["手機螢幕突然自己亮起來，上方接連跳出刷卡與簡訊驗證碼通知！",
          "黃菓的圖示在背景一直閃，手機變得燙燙的。"],
   city:"{hero}的手機突然一直震動，跳出扣款通知！"}
};

const PHOTO_INFO={
 cool:{tag:"對方傳來的照片",caption:"照片裡的人戴著墨鏡，穿著潮服，站在街道旁。",
   clues:["墨鏡遮住眼睛","背景是街道和招牌","照片裡只有他一個人"]},
 selfie:{tag:"定位：我家附近",caption:"{hero}的自拍：大眼睛、比 YA，後面是騎樓。",
   clues:["定位標籤寫著「我家附近」","背景看得到路牌","書包和制服也入鏡了"]},
 dance:{tag:"定位：我家附近",caption:"舞蹈影片：{hero}跟著節拍跳舞，濾鏡閃閃發亮，同學在旁邊做鬼臉。",
   clues:["定位標籤寫著「我家附近」","背景看得到路牌和飲料店招牌","制服名牌入鏡了","同學的臉也入鏡了"]},
 family:{tag:"定位：住家社區",caption:"全家福：大家靠在一起笑，後面是客廳。",
   clues:["牆上掛著社區的牌子","家人的臉都看得很清楚","照片有拍攝時間"]},
 uniform:{tag:"學校門口",caption:"{hero}站在校門口，穿著制服。",
   clues:["校門招牌上的校名看得很清楚","制服上有名牌","背景是學校大門"]},
 fall:{tag:"班級群組",caption:"同學跌倒在教室門口，東西散了一地。",
   clues:["跌倒同學的臉看得很清楚","旁邊站著幾個同學","背景是教室和黑板"]},
 pool:{tag:"游泳池邊",caption:"游泳池邊的照片，中間打了馬賽克。",
   clues:["背景是游泳池和泳道","照片中間被馬賽克遮住","旁邊有人在笑"]},
 peer_photo:{tag:"準備上傳・小紅薯／脆",caption:"剛拍下的同學照片：衣服淋濕、表情很慌張。",
   clues:["同學的正臉拍得非常清楚","同學完全不知道自己被拍","背景看得到學校與班級號碼"]},
 peer_douyin:{tag:"抖影草稿・REC",caption:"錄影畫面：同學慌張的樣子被套上搞笑特效和標題。",
   clues:["同學的臉和聲音都在影片裡","加上了嘲笑的字卡與特效","同學沒有同意被拍、更沒同意上網"]},
 red_short:{tag:"紅菓熱門・♥ 2.4萬",caption:"爆紅短影片示範拍『制服穿搭＋家門口開箱』，鼓勵大家跟著標地點。",
   clues:["影片一直強調『標地點才會紅』","示範的人把門牌和校服都拍出來了","底下有陌生帳號在留言問『你住哪』"]},
 yellow_pay:{tag:"付款警示・背景執行中",caption:"手機支付跳出多筆陌生扣款：遊戲點數 $1,980、禮包 $3,500。",
   clues:["黃菓正在背景讀取簡訊驗證碼","行動支付綁著家人的信用卡","扣款通知一筆接一筆跳出來"]}
};

function pixelGrid(scene){
  const W=28,H=21,g=Array.from({length:H},()=>Array(W).fill("#87ceeb"));
  const rect=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(g[j]&&g[j][i]!==undefined)g[j][i]=c;};
  const disc=(cx,cy,r,c)=>{for(let j=0;j<H;j++)for(let i=0;i<W;i++)if((i-cx)**2+(j-cy)**2<=r*r)g[j][i]=c;};
  const face=(cx,cy,r,skin,hair,cool)=>{
    disc(cx,cy,r,skin); rect(cx-r,cy-r,r*2,Math.max(2,r*.55),hair);
    if(cool){rect(cx-r+1,cy-1,r*2-2,3,"#17203a");rect(cx-1,cy-1,2,2,"#ffd83d");}
    else{rect(cx-r+2,cy,2,3,"#17203a");rect(cx+r-4,cy,2,3,"#17203a");
      rect(cx-r+2,cy,1,1,"#fff");rect(cx+r-4,cy,1,1,"#fff");
      rect(cx-r+1,cy+3,3,2,"#ffab91");rect(cx+r-4,cy+3,3,2,"#ffab91");}
    rect(cx-2,cy+r-2,4,1,"#b3543f");
  };
  const body=(cx,y,w,h,shirt,pants)=>{rect(cx-w/2,y,w,h,shirt);rect(cx-w/2,y+h,w,3,pants);};
  if(scene==="cool"){
    rect(0,14,28,7,"#546e7a");rect(1,2,7,12,"#f4a261");rect(20,1,7,13,"#118ab2");
    rect(2,3,5,3,"#fff");rect(21,2,5,3,"#ffd83d");
    face(14,7,5,"#ffd9a8","#17203a",true);body(14,12,10,6,"#17203a","#37474f");
    rect(9,13,10,2,"#e63946");rect(20,10,3,6,"#ffd9a8");rect(20,8,3,3,"#ffd9a8");
    rect(11,12,6,2,"#ffd83d");
  }else if(scene==="selfie"){
    rect(0,15,28,6,"#7bc47f");rect(1,3,6,12,"#f6e3c5");rect(21,2,3,13,"#8a5a3b");
    rect(19,2,8,4,"#0e7c86");rect(20,3,6,2,"#fff");
    face(13,8,6,"#ffe0b8","#5a3421",false);body(13,14,12,5,"#ff5d8f","#5a4fcf");
    rect(21,9,2,6,"#ffe0b8");rect(20,5,2,5,"#ffe0b8");rect(23,5,2,5,"#ffe0b8");
    disc(4,4,2,"#ffd83d");disc(24,17,2,"#ff5d8f");rect(3,17,4,3,"#fff");
  }else if(scene==="family"){
    rect(0,15,28,6,"#7bc47f");rect(3,4,22,11,"#f6e3c5");rect(2,2,24,3,"#c75146");
    rect(18,6,7,4,"#0e7c86");rect(19,7,5,2,"#fff");
    face(8,10,3,"#ffd9a8","#3a2c22",false);body(8,13,6,5,"#3867e8","#2b3350");
    face(14,9,3,"#ffe0b8","#6b3f22",false);body(14,12,6,6,"#e63946","#37474f");
    face(20,11,3,"#ffe0b8","#5a3421",false);body(20,14,6,4,"#ff5d8f","#5a4fcf");
    disc(25,3,2,"#ffd83d");
  }else if(scene==="uniform"){
    rect(0,16,28,5,"#cfd8dc");rect(2,3,24,13,"#f4e3c1");rect(1,1,26,3,"#0e7c86");
    rect(8,4,12,3,"#fff");rect(10,5,8,1,"#0e7c86");
    face(14,10,4,"#ffd9a8","#3a2c22",false);body(14,14,9,5,"#fff","#2b50aa");
    rect(11,14,6,2,"#e63946");rect(17,16,3,2,"#ffd83d");
  }else if(scene==="fall"){
    rect(0,14,28,7,"#b0bec5");rect(2,2,24,12,"#e8f4fa");rect(4,4,8,5,"#14532d");
    rect(6,16,12,4,"#43aa8b");face(19,17,3,"#f2c48d","#20303c",false);
    rect(4,13,5,3,"#37474f");disc(23,10,2,"#ffd83d");disc(25,13,2,"#ffd83d");
    face(6,9,3,"#ffe0b8","#5a3421",false);body(6,12,5,4,"#ff5d8f","#5a4fcf");
  }else if(scene==="dance"){
    rect(0,16,28,5,"#546e7a");rect(0,3,6,13,"#f6e3c5");rect(22,3,6,13,"#d8f3dc");
    rect(1,4,4,3,"#e63946");rect(23,4,4,3,"#118ab2");rect(10,1,8,2,"#ffd83d");
    rect(7,4,2,6,"#ffd9a8");rect(18,3,2,6,"#ffd9a8");
    face(13,7,4,"#ffd9a8","#3a2c22",false);body(13,11,8,6,"#ff8c42","#2b50aa");
    rect(10,17,3,4,"#2b50aa");rect(15,17,3,3,"#2b50aa");
    rect(9,20,4,1,"#e23b3b");rect(15,19,4,1,"#e23b3b");
    face(23,10,3,"#f2c48d","#20303c",false);body(23,13,6,5,"#118ab2","#37474f");
    rect(22,12,2,2,"#e63946");disc(4,9,1,"#ffd83d");disc(25,8,1,"#ff5d8f");
    rect(3,12,2,2,"#ffd83d");rect(24,16,2,2,"#57cc7a");
  }else if(scene==="beauty"){
    rect(0,15,28,6,"#f8c8dc");rect(1,2,8,13,"#fff3e0");rect(19,2,8,13,"#ffe0ec");
    rect(3,4,4,5,"#bfeaff");rect(21,4,4,5,"#bfeaff");
    rect(8,2,12,15,"#2d1b3d");face(14,8,5,"#ffe8d6","#2d1b3d",false);
    rect(8,3,3,14,"#2d1b3d");rect(17,3,3,14,"#2d1b3d");
    rect(11,7,2,3,"#17203a");rect(16,7,2,3,"#17203a");
    body(14,14,11,6,"#ff5d8f","#d63d70");rect(12,14,5,2,"#fff");
    disc(4,17,2,"#ffd83d");disc(24,17,2,"#ff5d8f");rect(22,5,2,2,"#ffd83d");rect(4,6,2,2,"#ffd83d");
  }else if(scene==="car"){
    rect(0,0,28,12,"#1d3557");rect(1,3,5,9,"#457b9d");rect(22,2,5,10,"#457b9d");
    rect(2,4,3,2,"#ffd83d");rect(23,3,3,2,"#ffd83d");rect(2,8,3,2,"#fff");rect(23,7,3,2,"#fff");
    rect(0,16,28,5,"#37474f");rect(0,18,28,1,"#ffd83d");
    rect(3,12,22,4,"#e63946");rect(8,8,11,4,"#c81e2b");rect(10,9,7,3,"#bfeaff");
    rect(3,15,22,1,"#8f1020");rect(23,12,3,2,"#ffd83d");
    disc(8,16,3,"#17203a");disc(8,16,1,"#cfd8dc");disc(20,16,3,"#17203a");disc(20,16,1,"#cfd8dc");
    face(25,7,2,"#ffd9a8","#17203a",true);
  }else if(scene==="watch"){
    rect(0,0,28,21,"#241a2e");rect(9,0,10,21,"#f2c48d");
    rect(8,7,12,8,"#ffd83d");rect(10,8,8,6,"#fff8e7");rect(13,9,2,4,"#17203a");rect(14,11,3,1,"#17203a");
    disc(14,11,1,"#e63946");rect(11,2,6,5,"#b8860b");rect(11,15,6,5,"#b8860b");
    disc(4,4,2,"#ffd83d");disc(24,17,2,"#ffd83d");rect(3,15,3,3,"#57cc7a");rect(22,4,3,3,"#57cc7a");
  }else if(scene==="resort"){
    rect(0,13,28,8,"#29b6f6");rect(0,0,28,13,"#aee7ff");
    rect(8,3,12,10,"#fff8e7");rect(7,2,14,2,"#e63946");
    rect(10,5,3,3,"#bfeaff");rect(15,5,3,3,"#bfeaff");rect(12,9,4,4,"#8a5a3b");
    rect(3,8,2,7,"#8a5a3b");disc(4,6,4,"#2a9d5c");rect(23,8,2,7,"#8a5a3b");disc(24,6,4,"#2a9d5c");
    disc(25,3,2,"#ffd83d");rect(9,16,10,3,"#fff");rect(11,17,6,1,"#ff5d8f");
  }else if(scene==="locked"){
    rect(0,0,28,21,"#546e7a");rect(0,16,28,5,"#37474f");
    disc(14,8,5,"#263238");rect(7,13,14,8,"#263238");
    rect(11,12,6,6,"#ffd83d");rect(12,9,4,4,"#546e7a");rect(11,9,1,4,"#cfd8dc");rect(16,9,1,4,"#cfd8dc");
    rect(11,8,6,1,"#cfd8dc");disc(14,15,1,"#5b3a00");
  }else if(scene==="peer_photo"){
    rect(0,15,28,6,"#cfd8dc");rect(2,2,24,13,"#f4e3c1");rect(4,4,8,4,"#0e7c86");rect(5,5,6,2,"#fff");
    face(14,9,4,"#ffd9a8","#4a3226",false);body(14,13,9,5,"#f4842c","#2b50aa");
    rect(12,15,5,3,"#29b6f6");rect(10,18,8,2,"#29b6f6");
    rect(1,1,5,1,"#ffd83d");rect(1,1,1,5,"#ffd83d");rect(22,1,5,1,"#ffd83d");rect(26,1,1,5,"#ffd83d");
    rect(1,19,5,1,"#ffd83d");rect(1,15,1,5,"#ffd83d");rect(22,19,5,1,"#ffd83d");rect(26,15,1,5,"#ffd83d");
  }else if(scene==="peer_douyin"){
    rect(0,0,28,21,"#18202c");rect(2,3,24,15,"#d8f3dc");rect(2,14,24,4,"#90a4ae");
    face(13,9,4,"#ffe0b8","#5a3421",false);body(13,13,8,5,"#ef476f","#37474f");
    rect(10,11,2,2,"#29b6f6");rect(15,11,2,2,"#29b6f6");
    disc(4,4,2,"#ff2d2d");rect(7,3,6,2,"#fff");
    rect(22,6,4,3,"#ff5d8f");rect(22,10,4,3,"#25f4ee");rect(22,14,4,3,"#ffd83d");
  }else if(scene==="red_short"){
    rect(0,0,28,21,"#2a1018");rect(3,2,22,17,"#f6e3c5");rect(3,14,22,5,"#7bc47f");
    rect(5,4,6,3,"#0e7c86");rect(6,5,4,1,"#fff");
    face(14,9,4,"#ffe0b8","#3a2c22",false);body(14,13,8,5,"#ffffff","#2b50aa");
    rect(11,13,6,2,"#e63946");disc(23,5,2,"#ff2d55");disc(23,10,2,"#ffd83d");disc(23,15,2,"#25f4ee");
  }else if(scene==="yellow_pay"){
    rect(0,0,28,21,"#1c1824");rect(3,2,22,17,"#2d2438");
    rect(5,4,18,4,"#e63946");rect(7,5,14,2,"#fff");
    rect(5,10,18,4,"#ffb703");rect(7,11,10,2,"#5b3a00");
    rect(5,15,18,3,"#e63946");rect(7,16,12,1,"#fff");
    disc(22,12,2,"#ffd60a");
  }else{
    rect(0,10,28,11,"#29b6f6");
    for(let x=3;x<28;x+=6)rect(x,10,1,11,"#e3f2fd");
    rect(0,0,28,10,"#d8f3dc");rect(9,2,10,4,"#0288d1");rect(11,3,6,2,"#fff");
    rect(10,11,8,8,"#90a4ae");rect(11,12,2,2,"#eceff1");rect(15,14,2,2,"#eceff1");rect(12,16,2,2,"#eceff1");
    disc(23,5,3,"#e63946");rect(21,7,5,2,"#17203a");
  }
  return g;
}

function makePixelArt(scene,portrait){
  const g=pixelGrid(scene), d=document.createElement("div"); d.className="pxArt";
  const x0=portrait?5:0, x1=portrait?23:28, step=1;
  d.style.gridTemplateColumns="repeat("+Math.ceil((x1-x0)/step)+",1fr)";
  d.style.gridTemplateRows="repeat("+Math.ceil(g.length/step)+",1fr)";
  for(let y=0;y<g.length;y+=step)for(let x=x0;x<x1;x+=step){
    const i=document.createElement("i"); i.style.background=g[y][x]; d.appendChild(i);
  }
  return d;
}
