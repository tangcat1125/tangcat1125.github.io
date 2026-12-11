(()=>{
 const small=matchMedia('(max-width:740px)');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 for(const group of document.querySelectorAll('#projects .works-group')){
  const grid=group.querySelector('.project-grid'), cards=Array.from(grid?.querySelectorAll(':scope > article')||[]);
  if(!grid||!cards.length)continue;
  const options=group.id==='teaching'
    ? [['','全部'],['math','數學'],['language','語文'],['social','社會・歷史'],['geo','地理'],['science','自然'],['safety','防災']]
    : [['','全部'],['strategy','策略'],['manage','經營'],['action','動作'],['story','劇情'],['explore','探索'],['casual','休閒']];
  const controls=document.createElement('div');
  controls.className='catalog-filters';controls.setAttribute('role','group');
  controls.setAttribute('aria-label',group.id==='teaching'?'依科目篩選教學作品':'依玩法篩選遊戲');
  const caption=document.createElement('span');caption.className='catalog-filter-label';caption.textContent=group.id==='teaching'?'科目':'玩法';
  controls.append(caption);grid.before(controls);
  let selected='';
  const buttons=[];
  for(const [id,label] of options){
    const n=id?cards.filter(x=>(x.dataset.facets||'').split(' ').includes(id)).length:cards.length;
    if(n===0)continue;
    const btn=document.createElement('button');btn.type='button';btn.textContent=label;
    btn.dataset.facet=id||'all';btn.setAttribute('aria-label',label+'，'+n+' 件');
    btn.onclick=()=>{if(selected!==id){selected=id;page=0;render();}};
    buttons.push([id,btn]);controls.append(btn);
  }
  const pager=document.createElement('nav');pager.className='catalog-pager';pager.setAttribute('aria-label',group.id==='teaching'?'教學篇分頁':'遊戲篇分頁');
  const prev=document.createElement('button'), next=document.createElement('button'), counter=document.createElement('span');
  prev.type=next.type='button';prev.textContent='‹ 上一批';next.textContent='下一批 ›';counter.setAttribute('aria-live','polite');
  pager.append(prev,counter,next);grid.after(pager);let page=0;
  const render=()=>{
    const matched=selected?cards.filter(c=>(c.dataset.facets||'').split(' ').includes(selected)):cards;
    const size=small.matches?2:4,count=Math.max(1,Math.ceil(matched.length/size));page=Math.max(0,Math.min(page,count-1));
    const shown=new Set(matched.slice(page*size,(page+1)*size));
    cards.forEach(c=>c.hidden=!shown.has(c));
    buttons.forEach(([id,btn])=>btn.setAttribute('aria-pressed',String(id===selected)));
    prev.disabled=page===0;next.disabled=page+1>=count;
    counter.textContent=count===1?'共 '+matched.length+' 件':'第 '+(page+1)+'／'+count+' 批 · 共 '+matched.length+' 件';
  };
  const change=delta=>{page+=delta;render();if(group.getBoundingClientRect().top<-110)group.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});};
  prev.onclick=()=>change(-1);next.onclick=()=>change(1);small.addEventListener('change',()=>{page=0;render();});render();
 }
 const panel=document.querySelector('.statement-panel'),track=panel?.querySelector('.statement-crawl');
 const view=panel?.querySelector('.statement-viewport'),button=panel?.querySelector('.statement-toggle'),hint=panel?.querySelector('.statement-hint');
 if(!panel||!track||!view||!button||!hint)return;
 let wantsMotion=!motion.matches, animated=wantsMotion, active=false;
 function draw(){
   panel.classList.toggle('is-motion',animated);
   panel.dataset.running=String(animated&&wantsMotion&&active&&!document.hidden);
   button.textContent=wantsMotion?'暫停':'播放';
   hint.textContent=wantsMotion?'文字由下往上流動':animated?'已暫停，可繼續播放':'靜態閱讀，可在框內捲動';
 }
 function measure(){const sec=Math.max(18,Math.round(track.scrollHeight/22));panel.style.setProperty('--statement-duration',sec+'s');}
 button.hidden=false;button.addEventListener('click',()=>{wantsMotion=!wantsMotion;if(wantsMotion){animated=true;view.scrollTop=0;}draw();});
 motion.addEventListener('change',e=>{wantsMotion=!e.matches;animated=wantsMotion;draw();});
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{active=entries[0].isIntersecting;draw();},{threshold:.1}).observe(view);
 else active=true;
 if('ResizeObserver'in window)new ResizeObserver(measure).observe(track);
 document.addEventListener('visibilitychange',draw);measure();draw();
})();
