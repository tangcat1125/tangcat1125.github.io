"use strict";
/* Two depth sheets of fixed-budget particles; captions are rendered above both. */
const SocialMessageStorm=(()=>{
 const END=50000, FIRST=7100, MAX=160, PHONE=92;
 const openings=[
   {from:17900,to:22200,index:1,body:false},
   {from:24400,to:29000,index:2,body:true},
   {from:32700,to:34500,index:2,body:false},
   {from:37100,to:41800,index:0,body:true},
   {from:45100,to:48600,index:3,body:true}
 ];
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const mix=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a));return t*t*(3-2*t);};
 const fract=x=>x-Math.floor(x);
 const dice=(i,s)=>fract(Math.sin(i*81.831+s*119.23+1.8792)*45317.1453);
 function strength(ms){
  if(ms<=FIRST||ms>=END)return 0;
  const first=.22*smooth(FIRST,14000,ms);
  const middle=.21*smooth(16300,27600,ms);
  const late=.54*smooth(30900,35300,ms);
  const pulse=ms>=35000&&ms<45500 ? .035*Math.sin((ms-35000)/570) : 0;
  return clamp(first+middle+late+pulse)*(1-smooth(45800,END,ms));
 }
 function budget(ms,compact){return Math.round((compact?PHONE:MAX)*strength(ms));}
 function pose(ms,i,w,h,leaving){
  const rng=s=>dice(i,s), near=i%3!==0;
  const t=(ms-FIRST)/1000, reverse=i%5===0?-1:1;
  // Long diagonal crossings mixed with evolving spirals instead of mirrored side-to-side lanes.
  const orbit=i%4!==0;
  const a=rng(1)*6.283+reverse*t*(.41+rng(2)*.55);
  const cx=.49+.087*Math.sin(t*.32),cy=.505+.05*Math.cos(t*.29);
  const rad=.22+rng(3)*.5+.085*Math.sin(t*.76+rng(4)*7);
  const stream=fract(rng(5)+t*(.083+rng(6)*.12));
  const x=orbit?cx+Math.cos(a)*rad+Math.sin(t*.66+i)*.076:mix(-.18,1.18,reverse>0?stream:1-stream);
  const y=orbit?cy+Math.sin(a)*rad*.89+.1*Math.sin(a*2+i):fract(rng(7)+stream*.63);
  const turn=reverse*(t*(30+rng(8)*62)+rng(9)*110)+Math.sin(t*2+i)*24;
  const z=(near ? .76 : .54)+rng(10)*(near ? .72 : .42);
  return {x:(x+leaving*(reverse>0 ? .86 : -.78))*w,y:(y-leaving*.41)*h,turn,
    yaw:Math.sin(a+t)*45,scale:z,alpha:(near ? .64 : .40)+rng(11)*.3};
 }
 function mount(front,back,cast,reduced){
  front.replaceChildren();back.replaceChildren();
  const lead=[...cast.querySelectorAll(".dance-lead")];
  const items=Array.from({length:MAX},(_,i)=>{
   const el=document.createElement("span");
   const near=i%3!==0,service=i%2?"tt":"une",share=i%6===2||i%6===5;
   el.className="storm-ticket "+service+(near?" near":" far")+(share?" turn-share":"");
   el.hidden=true;
   const b=document.createElement("b"),copy=document.createElement("small");
   b.textContent=i%2?"TikTook":"UNE";copy.textContent=share?"↗ 分享":i%5===0?"新訊息":i%3===0?"轉傳":"●";
   el.append(b,copy);
   (near?front:back).appendChild(el);
   return el;
  });
  let last=-999,lastFocus=-999,active=0,lastPose=null,revealing=null;
  function setCount(n){if(n===active)return;for(let i=0;i<items.length;i++)items[i].hidden=i>=n;active=n;}
  function uncover(c,ms,w,h){
   const slot=c&&lead[c.index],model=slot?.querySelector(".vox");
   if(model!==revealing){
    if(revealing)revealing.classList.remove("storm-emerge");
    revealing=model||null;revealing?.classList.add("storm-emerge");
    lastFocus=-999;
   }
   if(c&&slot&&ms-lastFocus>=65){
    lastFocus=ms;
    const r=(slot.querySelector(c.body?".dance-drive":".head-cube")||slot).getBoundingClientRect(),p=front.getBoundingClientRect();
    lastPose={x:clamp((r.left+r.width*.5-p.left)/w,.12,.88),y:clamp((r.top+r.height*(c.body ? .47 : .5)-p.top)/h,.10,.87)};
   }
   if(c&&lastPose){
    const fade=smooth(c.from,c.from+400,ms)*(1-smooth(c.to-530,c.to,ms));
    front.style.setProperty("--storm-open",((c.body?23:17)*fade).toFixed(1)+"vmin");
    front.style.setProperty("--storm-x",(lastPose.x*100).toFixed(1)+"%");front.style.setProperty("--storm-y",(lastPose.y*100).toFixed(1)+"%");
    front.classList.toggle("has-storm-window",fade>.01);
   }else front.classList.remove("has-storm-window");
  }
  function render(ms){
   const w=front.clientWidth,h=front.clientHeight;
   if(ms>=END||ms<=FIRST||reduced()||!w||!h){
    setCount(0);front.hidden=true;back.hidden=true;uncover(null,ms,1,1);last=-999;return;
   }
   if(ms-last<29)return;last=ms;
   const n=budget(ms,w<620||w<h*.9),leave=smooth(46500,END,ms);
   setCount(n);front.hidden=n===0;back.hidden=n===0;
   for(let i=0;i<n;i++){
    const p=pose(ms,i,w,h,leave);
    items[i].style.opacity=(p.alpha*(1-leave*.8)).toFixed(2);
    items[i].style.transform="translate3d("+Math.round(p.x)+"px,"+Math.round(p.y)+"px,0) translate(-50%,-50%) rotateZ("+Math.round(p.turn)+"deg) rotateY("+Math.round(p.yaw)+"deg) scale("+p.scale.toFixed(2)+")";
   }
   uncover(openings.find(c=>ms>=c.from&&ms<c.to),ms,w,h);
  }
  function clear(){front.replaceChildren();back.replaceChildren();front.hidden=back.hidden=true;uncover(null,END,1,1);}
  return {render,clear};
 }
 return {mount,strength,budget,pose,openings,END};
})();
