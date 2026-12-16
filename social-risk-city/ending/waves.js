"use strict";
/* Stage effects, not real notifications or social actions. Use one clock with the cast. */
const SocialStageWaves=(()=>{
 const mailWaves=[{at:7250,count:19,life:2350},{at:11200,count:22,life:2550}];
 const castWaves=[{at:15700,life:1630},{at:24650,life:1420},{at:29840,life:1490}];
 const icons=["like","heart","plane"];
 const shapes={
  like:'<path fill="currentColor" d="M2 9h4v12H2zM8 9l4-6c1.6-1.8 3.7-.3 3.3 1.7l-.7 4.1h4.7c1.5 0 2.5 1.3 2.2 2.6l-1.7 7.6c-.2 1-1 1.9-2.2 1.9H8z"/>',
  heart:'<path fill="currentColor" d="M12 21S1.5 15 1.5 7.9c0-4.8 6.1-6.4 10.5-2 4.4-4.4 10.5-2.8 10.5 2C22.5 15 12 21 12 21z"/>',
  plane:'<path fill="currentColor" d="M22.8 2.3 19 21.7l-6.5-4.1-3.6 3v-5.4L19 5.7 6.8 13.8 1.3 10.5z"/>',
  share:'<path fill="currentColor" d="M13 3v4C7 7.5 4 11 3 17c4-4 7.6-4 10-3.8V18l9-7.5z"/>'
 };
 const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+shapes[k]+'</svg>';
 const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
 const mix=(a,b,t)=>a+(b-a)*t;
 const ease=x=>1-Math.pow(1-x,2.4);
 function mailPose(i,u,w,h){
  const left=i%2===0;const side=left?-1:1;
  const lane=Math.floor(i/2)%5, row=i%3;
  const x=left?-12:112;
  const arc=Math.pow(Math.sin(u*Math.PI),.75);
  const nearest=w<h*.85 ? 20 : 29;
  const target=left?nearest-row*4:100-nearest+row*4;
  return {x:w*mix(x,target,arc)/100,y:h*((lane===4 ? .79 : .18+lane*.062)+side*(u-.5)*.15),
    tilt:side*(10-19*u),s:.72+arc*.28,a:Math.min(1,u/.12,(1-u)/.15)};
 }
 function actorPose(point,i,u,w,h,kind){
  const side=point.x<w/2?-1:1;
  const drift=kind==="plane" ? .19 : .087;
  const wave=Math.sin(Math.PI*2*u+i*.88);
  const x=clamp(point.x+side*w*(.025+drift*ease(u))+wave*w*.019,w*.035,w*.965);
  const y=clamp(point.y-h*(.02+ease(u)*(.13+(i%5)*.024))-wave*h*.013,h*.075,h*.92);
  return {x,y,tilt:side*(kind==="plane"?34*u:14*wave),s:.58+Math.sin(Math.PI*u)*.55,a:Math.min(1,u/.13,(1-u)/.19)};
 }
 function mount(layer,cast,reduced){
  const actors=[...cast.querySelectorAll(".dance-slot")];
  const mail=[],react=[],pp=[];
  function make(cls,list){
   const el=document.createElement("span");
   el.className="sp-wave-token "+cls;el.hidden=true;layer.appendChild(el);list.push(el);return el;
  }
  for(let i=0;i<22;i++){
   const name=i%2?"TikTook":"UNE",share=i%3===0;
   const el=make("sp-wave-mail "+(i%2?"tt":"une")+(share?" reshared":""),mail);
   const label=document.createElement("b"),copy=document.createElement("span");
   label.textContent=name;copy.textContent=share?"分享":(i%4===1?"新訊息":"轉傳");
   el.append(label,copy);
   if(share){const art=document.createElement("i");art.innerHTML=svg("share");el.appendChild(art);}
  }
  actors.forEach(()=>make("sp-wave-react",react));
  let batchedAt=-1,cachedW=0,cachedH=0;
  function hide(list){for(const el of list)if(!el.hidden)el.hidden=true;}
  function style(el,p){
   el.hidden=false;el.style.opacity=p.a.toFixed(2);
   el.style.transform="translate3d("+p.x.toFixed(1)+"px,"+p.y.toFixed(1)+"px,0) translate(-50%,-50%) rotate("+p.tilt.toFixed(1)+"deg) scale("+p.s.toFixed(2)+")";
  }
  return {render(ms){
    if(reduced()){hide(mail);hide(react);return;}
    const w=layer.clientWidth,h=layer.clientHeight;if(!w||!h)return;
    const mw=mailWaves.find(n=>ms>=n.at&&ms<n.at+n.life+1100);
    if(!mw)hide(mail);else mail.forEach((el,i)=>{
     const u=(ms-mw.at-i*48)/mw.life;
     if(i>=mw.count||u<=0||u>=1){if(!el.hidden)el.hidden=true;}else style(el,mailPose(i,u,w,h));
    });
    const ri=castWaves.findIndex(n=>ms>=n.at&&ms<n.at+n.life+780);
    if(ri<0){hide(react);return;}
    const rw=castWaves[ri];
    if(ri!==batchedAt||w!==cachedW||h!==cachedH){
      const layerRect=layer.getBoundingClientRect();
      actors.forEach((actor,i)=>{
       const icon=icons[(i+ri)%icons.length];
       const el=react[i];el.dataset.glyph=icon;el.innerHTML=svg(icon);
       const target=actor.querySelector(".dance-drive");const b=(target||actor).getBoundingClientRect();
       const isLead=actor.classList.contains("dance-lead");
       const fx=(i%2===0 ? .38 : .62);
       pp[i]={x:clamp(b.left+b.width*fx-layerRect.left,w*.09,w*.91),y:clamp(b.top+b.height*(isLead ? .65 : .32)-layerRect.top,h*.21,h*.86)};
      });
      batchedAt=ri;cachedW=w;cachedH=h;
    }
    react.forEach((el,i)=>{
     const u=(ms-rw.at-(i*137%715))/rw.life;
     if(u<=0||u>=1){if(!el.hidden)el.hidden=true;}else style(el,actorPose(pp[i],i,u,w,h,el.dataset.glyph));
    });
   },clear(){for(const el of [...mail,...react])el.remove();}};
 }
 return {mount,mailWaves,castWaves,mailPose,actorPose};
})();
