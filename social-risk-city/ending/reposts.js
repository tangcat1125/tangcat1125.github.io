"use strict";
/* Reposted pictures use the game's fictional pixel artwork, not real posts or accounts. */
const LatePictureSurge=(()=>{
 const picks=[
  ["girl","自拍"],["school","校門照片"],["chat","對話截圖"],["gift","抽獎圖卡"],
  ["catbelly","寵物短片"],["lostdog","走失啟事"],["flood","淹水舊照"],["ufo","奇聞照片"],
  ["ticket","讓票貼文"],["food","店家貼文"],["turtle","連鎖圖卡"],["groupbuy","團購貼文"]
 ];
 // Some packets cross during the shoe shots, but those packets run along the perimeter.
 const bursts=[
  [35000,15,1680,true],[36850,19,1840,false],[38700,23,1790,false],
  [40700,23,1740,false],[42550,21,1900,false],[44320,20,1820,true]
 ];
 const last=46700;
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const mix=(a,b,u)=>a+(b-a)*u;
 const cache={};
 function thumb(id){
  if(cache[id])return cache[id];
  const art=ART[id],rows=art.rows,w=Math.max(...rows.map(r=>r.length));
  const paths={};
  rows.forEach((r,y)=>{
   const row=r.padEnd(w,".");
   for(let x=0;x<w;){
    let k=x+1;while(k<w&&row[k]===row[x])k++;
    const color=art.pal[row[x]]||"#eee";
    paths[color]=(paths[color]||"")+"M"+x+" "+y+"h"+(k-x)+"v1H"+x+"z";
    x=k;
   }
  });
  const content=Object.entries(paths).map(([fill,d])=>'<path fill="'+fill+'" d="'+d+'"/>').join("");
  return cache[id]="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+rows.length+'" shape-rendering="crispEdges">'+content+'</svg>');
 }
 function packets(ms){
  const out=[];
  for(let i=0;i<bursts.length;i++){
   const b=bursts[i];
   for(let j=0;j<b[1];j++){
    const u=(ms-b[0]-((j*59+i*33)%510))/b[2];
    if(u>0&&u<1)out.push({i,j,u,edge:b[3],asset:(i*3+j)%picks.length});
   }
  }
  return out;
 }
 function pose(b,w,h){
  const {i,j,u,edge}=b,s=(j+i)%2===0?-1:1,upper=j%5<3,d=Math.sin(Math.PI*u);
  const width=h>w*1.15 ? .69 : 1;
  const x=(s===-1?mix(-.10,1.12,u):mix(1.10,-.12,u))+s*.07*Math.sin(u*Math.PI*2+j);
  const y=edge?(upper ? .14 : .82)+Math.sin(u*Math.PI*2+j)*.065:
    mix(upper ? .18 : .86,upper ? .78 : .22,u)+Math.sin(u*Math.PI+j*.51)*(.07+(j%4)*.031);
  return {x:w*x,y:h*y,tilt:s*(39-77*u)+Math.sin(j)*21,roll:s*(30*Math.cos(u*4+j)),scale:width*(.52+(j%7)*.085+d*.17),alpha:Math.min(1,u/.13,(1-u)/.2)};
 }
 function mount(layer,reduced){
  layer.replaceChildren();
  const pool=Array.from({length:40},()=>{
   const el=document.createElement("div"),img=document.createElement("img"),tag=document.createElement("span");
   el.className="repost-pic";img.alt="";img.draggable=false;tag.textContent="";el.append(img,tag);el.hidden=true;layer.appendChild(el);
   return {el,img,tag,key:-1};
  });
  let lastFrame=-1000;
  function clear(){layer.replaceChildren();}
  function render(ms){
   if(ms<35000||ms>=last||reduced()){layer.hidden=true;lastFrame=-1000;return;}
   if(ms-lastFrame<22)return;
   lastFrame=ms;layer.hidden=false;
   const w=layer.clientWidth,h=layer.clientHeight;
   const live=packets(ms).slice(0,pool.length);
   pool.forEach((obj,index)=>{
    const b=live[index],{el,img,tag}=obj;
    if(!b){el.hidden=true;return;}
    if(obj.key!==b.asset){
     obj.key=b.asset;const [id,label]=picks[b.asset];
     img.src=thumb(id);tag.textContent="↗ "+label;
    }
    el.classList.toggle("tiktook",(b.i+b.j)%2===1);
    el.hidden=false;
    const p=pose(b,w,h);el.style.opacity=p.alpha.toFixed(2);
    el.style.transform="translate3d("+p.x.toFixed(1)+"px,"+p.y.toFixed(1)+"px,0) translate(-50%,-50%) rotateZ("+p.tilt.toFixed(1)+"deg) rotateY("+p.roll.toFixed(1)+"deg) scale("+p.scale.toFixed(2)+")";
   });
  }
  return {render,clear};
 }
 return {mount,packets,pose,picks,bursts,thumb,last};
})();
