(() => {
  'use strict';
  const root = document.getElementById('taiwan-christmas');
  if (!root) return;
  const clock = root.querySelector('.tw-clock');
  const values = Array.from(clock.querySelectorAll('b'));
  const label = root.querySelector('.tw-clock-label');
  const end = Date.parse(root.dataset.deadline);
  function draw() {
    const left = Math.ceil((end - Date.now()) / 1000);
    if (left <= 0) {
      clock.hidden = true;
      const [coast, dongning, rise] = root.querySelectorAll('[data-tw-game]');
      coast.textContent = '荷治台灣史・密碼入口';
      dongning.textContent = '陳永華篇・密碼入口';
      if(rise)rise.textContent = '東寧王國興衰史・密碼入口';
      const state = root.querySelector('[data-tw-state]');
      state.textContent = '活動時段已結束，仍可使用一般密碼入口。';
      root.querySelector('.tw-kicker span').textContent = '聖誕優惠已結束';
      root.querySelector('.tw-kicker small').hidden = true;
      return;
    }
    const numbers = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
    values.forEach((v, i) => { v.textContent = String(numbers[i]).padStart(2, '0'); });
    label.textContent = '首波活動截止倒數';
    clock.hidden = false;
    setTimeout(draw, 1025 - (Date.now() % 1000));
  }
  draw();
})();
