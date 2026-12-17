"use strict";

const WORLD_W=1600;
const OTHER_CLASSROOM_X=1460, OTHER_GATE_X=1230;

const LEVELS=[
 {key:"road",title:"第一關・上學路上",sub:"早上出門，手機就響了。先看清楚，再決定。",nodes:["d1","d1daily"]},
 {key:"store",title:"第二關・超商騎樓",sub:"免費禮物、全家福和舞蹈挑戰，都在這裡等你。",nodes:["d2","d2daily","d2dance"]},
 {key:"gate",title:"第三關・學校門口",sub:"陌生人打聽你，同學也跑來找你幫忙。",nodes:["d3info","d3daily"]},
 {key:"classroom",title:"第四關・教室",sub:"同學的訊息、假媽媽、不能答應的要求。",nodes:["d3mate","d4daily","d4photo"]},
 {key:"gateOut",title:"第五關・學校門口（放學）",sub:"同學說出真相，威脅的訊息也來了。",nodes:["d4mate","d5threat","d5daily"]},
 {key:"storeHome",title:"第六關・超商騎樓（回家路上）",sub:"回家路上，同學的狀況和群組訊息追著你。",nodes:["d5mate","d6daily"]},
 {key:"homeNight",title:"第七關・晚上家裡",sub:"客廳、電視、臥室。把今天的事，跟家人說清楚。",nodes:["d6swim","d6bully"]}
];

/* 每關人物：只出該關需要的人，不跨關擠在一起。 [crowdId, x] */
const SCENE_CAST={
 road:{crowd:[["crowdGrandma",300],["crowdSeniorSis",460],["crowdFen",1210],
   ["crowdAunt",880],["crowdDevil",1420]],fixed:[],minis:[240,760,1340],dog:960},
 store:{crowd:[["crowdDelivery",300],["crowdMom",1050],["crowdJun",1370],
   ["crowdMei",1520]],fixed:[["clerkWrap",1420,"clerk","超商店員","happy",.96]],minis:[180,720,1470],dog:0},
 gate:{crowd:[["crowdPrincipal",380],["crowdSeniorBro",930],
   ["crowdBin",1210]],fixed:[["teacherWrap",1400,"teacher","導護老師","happy",.97]],minis:[260,820,1360],dog:0},
 classroom:{crowd:[["crowdLing",250],["crowdYa",900],["crowdCounselor",1180]],
   fixed:[["kaiWrap",420,"kai","同學阿凱","neutral",.93],
          ["mateWrap",710,"mate","","worry",.93],
          ["teacherWrap",1070,"teacher","老師","happy",.97]],minis:[320,1010],dog:0},
 gateOut:{crowd:[["crowdCoach",320],["crowdSeniorSis",1390],["crowdDevil",1500]],
   fixed:[["mateWrap",690,"mate","","worry",.93],
          ["teacherWrap",860,"teacher","老師","happy",.97]],minis:[220,760,1340],dog:0},
 storeHome:{crowd:[["crowdDelivery",320],["crowdAunt",540],["crowdUncle",880],
   ["crowdBin",1230],["crowdGossip",1460]],
   fixed:[["clerkWrap",1420,"clerk","超商店員","happy",.96]],minis:[200,720,1400],dog:1020},
 homeNight:{crowd:[["crowdGrandpa",280],["crowdSister",420],["crowdMom",750],
   ["crowdDevil",980],["crowdDad",1310],["crowdGrandma",1470]],fixed:[],minis:[],dog:0},
 gateMorning:{crowd:[["crowdPrincipal",380],["crowdGod",1420],["crowdSeniorSis",900]],
   fixed:[["teacherWrap",620,"teacher","老師","happy",.97]],minis:[260,820],dog:0}
};
