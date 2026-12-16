"use strict";
/* Director only: one timeline for poses, the camera, and the physical hero shoe props. */
const ChaDirector=(()=>{
 const KICKS=[{id:2,at:34750,side:-1},{id:3,at:43750,side:1}];
 const CUTS=[
  [0,"wide"],[8200,"circle"],[19300,"brow"],[23100,"double"],[24500,"circle"],[27000,"footwork"],[29700,"circle"],
  [32300,"windup"],[34750,"shoe-a"],[36700,"reaction"],[38900,"circle"],[40300,"second"],[41950,"circle"],[43750,"shoe-b"],
  [45700,"reaction-two"],[49800,"bow"]
 ];
 const duration=60000;
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const mix=(a,b,t)=>a+(b-a)*t;
 const shotAt=ms=>CUTS.reduce((s,next)=>ms>=next[0]?next[1]:s,"wide");
 function trajectory(f,t){
  const q=clamp(t/1380), landed=q>=.74, drop=clamp((q-.74)/.26);
  const fly=clamp(q/.74);
  return {x:mix(f.x,f.endX,fly),y:mix(f.y,f.endY,fly)-(landed?Math.sin(drop*Math.PI)*f.arc*.16:4*fly*(1-fly)*f.arc),
    roll:f.side*(fly*420+(landed?Math.sin(drop*Math.PI)*15:0))};
 }
 function create(picture,world,cast,reduced){
  let cams=null,nowShot="",lastMs=0,propMap=new Map(),resizeQueued=false,armed=new Set(),metrics={w:0,h:0};
  const lead=Array.from(cast.querySelectorAll(".dance-lead"));
  const crowd=Array.from(cast.querySelectorAll(".dance-neighbor"));
  const faces=lead.map(n=>n.querySelector(".vox"));
  const orbit=(el,x,y,z,tilt=0)=>{
   el.style.setProperty("--mark-x",x+"%");el.style.setProperty("--mark-y",y+"%");
   el.style.setProperty("--mark-tilt",tilt+"deg");el.style.setProperty("--mark-z",String(z));
  };
  function layout(){
   const w=picture.clientWidth,h=picture.clientHeight;
   if(!w||!h)return;
   metrics={w,h};resizeQueued=true;
   const model=Math.min(.73,w*.20/210,h*.59/318);
   picture.style.setProperty("--model-scale",model.toFixed(4));
   picture.style.setProperty("--crowd-scale",Math.min(.93,w/490,h/350).toFixed(4));
   picture.style.setProperty("--pet-scale",Math.min(.46,model*.9).toFixed(4));
   crowd.forEach((el,i)=>{
    const theta=2*Math.PI*i/crowd.length;
    const a=50+41*Math.cos(theta),b=57+30*Math.sin(theta);
    orbit(el,a,b,2+Math.round(b),-12*Math.cos(theta));
   });
   lead.forEach((el,i)=>{
     const p=[[28,54],[47,77],[68,66],[63,43]][i];
     orbit(el,...p,15+Math.round(p[1]),(i<2?14:-16));
   });
  }
  function camFor(x,y,zoom,ax=.5,ay=.53){
   const {w,h}=metrics;
   return {x:clamp(w*ax-x*zoom,w*(1-zoom),0),y:clamp(h*ay-y*zoom,h*(1-zoom),0),z:zoom};
  }
  function camera(target){
   cams=target;
   world.style.transform="translate3d("+target.x.toFixed(1)+"px,"+target.y.toFixed(1)+"px,0) scale("+target.z.toFixed(4)+")";
  }
  function locationOf(el){
   if(!el||!cams)return null;
   const worldBox=world.getBoundingClientRect(),b=el.getBoundingClientRect();
   if(!worldBox.width||!b.width)return null;
   return {x:(b.left+b.width/2-worldBox.left)/cams.z,y:(b.top+b.height/2-worldBox.top)/cams.z};
  }
  function express(shot,ms){
   faces.forEach((el,i)=>{
     if(!el)return;
     let face="grin";
     if(shot==="brow"&&i===1)face=ms<20900?"side-eye":"gasp";
     if(shot==="double")face=i===0?"gasp":i===1?"smirk":"grin";
     if(shot==="footwork"&&i===2)face="squint";
     if(shot==="windup"&&i===2||shot==="second"&&i===3)face="squint";
     if(shot==="shoe-a"||shot==="shoe-b")face="gasp";
     if(shot==="reaction")face=i===0?"gasp":i===2?"blink":"smirk";
     if(shot==="reaction-two")face=i===3?"blink":i===1?"gasp":"smirk";
     if(el.dataset.expression!==face)el.dataset.expression=face;
   });
  }
  function release(k){
   if(propMap.has(k.id)||reduced())return propMap.get(k.id);
   const slot=cast.querySelector('[data-kicker="'+k.id+'"]'),shoe=slot?.querySelector(".kick-shoe");
   const a=locationOf(shoe);
   if(!a)return null;
   const holder=document.createElement("div"),mesh=shoe.cloneNode(true);
   mesh.classList.remove("dance-shoe-missing");mesh.style.left="-23.5px";mesh.style.top="-10.5px";
   mesh.style.removeProperty("transform");
   holder.className="director-shoe";holder.setAttribute("aria-hidden","true");
   holder.appendChild(mesh);world.appendChild(holder);
   shoe.classList.add("dance-shoe-missing");
   const f={...a,el:holder,x:a.x,y:a.y,endX:metrics.w*(k.side<0 ? .13 : .87),endY:metrics.h*.87,
    arc:metrics.h*.29,side:k.side,id:k.id,scale:Math.max(.32,Number(picture.style.getPropertyValue("--model-scale"))*1.18)};
   f.el.dataset.shoe=String(k.id);propMap.set(k.id,f);return f;
  }
  function aim(index,selector,zoom,ax,ay){
   const loc=locationOf(lead[index]?.querySelector(selector));
   return loc?camFor(loc.x,loc.y,zoom,ax,ay):{x:0,y:0,z:1};
  }
  function render(ms){
   if(!metrics.w||!metrics.h)return;
   const shot=shotAt(ms),changed=shot!==nowShot;
   if(changed){picture.dataset.shot=shot;nowShot=shot;}
   const ring=ms>=8200&&ms<49800;
   cast.classList.toggle("in-ring",ring);
   express(shot,ms);
   if(ms>=49800)cast.classList.add("bowing");
   if(!cams||reduced()){camera({x:0,y:0,z:1});if(reduced())return;}
   let prop=null;
   KICKS.forEach(k=>{
    if(ms>=k.at-180&&!armed.has(k.id)){
     const joint=cast.querySelector('[data-kicker="'+k.id+'"]')?.querySelector(".kick-shoe")?.parentElement;
     if(joint){
      armed.add(k.id);joint.classList.add("dance-shoe-kick");
      joint.addEventListener("animationend",()=>joint.classList.remove("dance-shoe-kick"),{once:true});
     }
    }
    if(ms<k.at)return;
    const f=release(k);if(!f)return;
    const spot=trajectory(f,ms-k.at);
    f.el.style.transform="translate3d("+spot.x+"px,"+spot.y+"px,0) rotate("+spot.roll+"deg) scale("+f.scale+")";
    if(shot===(k.id===2?"shoe-a":"shoe-b"))prop=spot;
   });
   let target={x:0,y:0,z:1};
   switch(shot){
    case "brow": target=aim(1,".head-cube",3.65,.49,.44);break;
    case "double": target=aim(ms<24900?0:1,".head-cube",3.2,.51,.44);break;
    case "footwork": target=aim(2,".kick-shoe",2.85,.56,.64);break;
    case "windup": target=aim(2,".head-cube",2.95,.51,.44);break;
    case "second": target=aim(3,".head-cube",2.95,.51,.43);break;
    case "reaction": target=aim(ms<38500?0:2,".head-cube",3.35,.47,.43);break;
    case "reaction-two": target=aim(ms<47800?1:3,".head-cube",3.25,.50,.43);break;
    case "shoe-a":case "shoe-b":
     if(prop)target=camFor(prop.x,prop.y,2.65,.48,.53);
     break;
   }
   if(changed||resizeQueued||!lastMs)camera(target);
   else {
    const k=prop ? .43 :1-Math.pow(.72,Math.max(0,(ms-lastMs)/16.7));
    camera({x:mix(cams.x,target.x,k),y:mix(cams.y,target.y,k),z:mix(cams.z,target.z,k)});
   }
   resizeQueued=false;lastMs=ms;
  }
  return {render,layout};
 }
 return {create,shotAt,trajectory,duration};
})();
