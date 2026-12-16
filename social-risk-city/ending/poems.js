"use strict";
// Six cues × 8.0s. The last line clears at 50.0s for a clean final ten seconds.
const SOCIAL_FILM_POEM = {
 start:2000, slot:8000, edge:650,
 verses:[
  ["我按了一下送出，","照片跑得比我快。","臉上有我的痣，","背後有我家的門牌。"],
  ["我的電話，我收好。","同學的信箱，","也不由我替他送出去。"],
  ["一句「聽說」跑進私訊，","一張截圖跑進全班。","我先查清楚，","不讓它跑到下一站。"],
  ["「你中獎了！快按！」","可我明明沒抽獎。","這個連結，我不點，","也不推給同學。"],
  ["密碼和認證碼，","是帳號的鑰匙。","有人說他是老師，","我也不從私訊交出去。"],
  ["傳錯了，還能停。","我留下訊息，找大人幫忙。","下一次，","讓手指等一等。"]
 ]
};
function socialFilmCue(ms,reduced){
 const {start,slot,edge,verses}=SOCIAL_FILM_POEM, t=ms-start;
 if(t<0||t>=slot*verses.length)return null;
 const index=Math.floor(t/slot), local=t%slot;
 const alpha=Math.min(1,local/edge,(slot-local)/edge);
 const y=local<edge?14*(1-alpha):local>slot-edge?-12*(1-alpha):0;
 return {index,lines:verses[index],alpha:reduced?1:alpha,y:reduced?0:y};
}
