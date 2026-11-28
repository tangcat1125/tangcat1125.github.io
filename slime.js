(() => {
  const links = [...document.querySelectorAll('#projects .project-link')];
  if (!links.length) return;
  const pet = document.createElement('button');
  pet.type = 'button';
  pet.className = 'slime-pet';
  pet.innerHTML = '<i class="slime-body" aria-hidden="true"><i class="slime-mouth"></i></i><span aria-live="polite"></span>';
  const bubble = pet.querySelector('span');
  let stolen, timer, returned = false;
  function move(x, y) {
    const left = Math.max(8, Math.min(innerWidth - 84, x));
    const top = Math.max(36, Math.min(innerHeight - 76, y));
    pet.style.transform = 'translate(' + left + 'px,' + top + 'px)';
  }
  function speak(mood, words) {
    pet.dataset.mood = mood;
    bubble.textContent = words;
  }
  function giveBack() {
    if (returned) return;
    returned = true;
    clearTimeout(timer);
    stolen.style.removeProperty('visibility');
    speak('return', '噗！還給你～');
    pet.setAttribute('aria-label', '連結已歸還');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && stolen.animate)
      stolen.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'translateY(0)'}], {duration:420});
    if (document.activeElement === pet) stolen.focus({preventScroll:true});
    setTimeout(() => pet.remove(), 1200);
  }
  setTimeout(() => {
    const available = links.filter(link => link !== document.activeElement);
    stolen = available.find(link => {
      const r = link.getBoundingClientRect();
      return r.top >= 0 && r.bottom < innerHeight;
    }) || available[0];
    if (!stolen) return;
    const rect = stolen.getBoundingClientRect();
    document.body.append(pet);
    move(rect.left + rect.width / 2 - 38, rect.top - 27);
    pet.setAttribute('aria-label', '點史萊姆，拿回「' + stolen.closest('article').querySelector('h3').textContent + '」的連結');
    pet.onclick = giveBack;
    speak('eat', '啊姆！');
    timer = setTimeout(() => {
      if (document.activeElement === stolen) { giveBack(); return; }
      stolen.style.visibility = 'hidden';
      move(rect.left < innerWidth / 2 ? innerWidth - 96 : Math.max(96, innerWidth * .2), innerHeight - 100);
      timer = setTimeout(() => speak('cuddle', '摸摸我嘛 ♥'), 600);
    }, 450);
    addEventListener('resize', () => { if (!returned) move(innerWidth - 96, innerHeight - 100); });
  }, 3000);
})();