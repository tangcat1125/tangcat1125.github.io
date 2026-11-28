/* 勝隊進化選單、六選一選龍（僅混合題＋隊長專屬）、8 秒自動選擇、彩紙慶祝。
   鐵則：每場勝隊恰好進化 1 隻、只升 1 階；敗隊不變；第一次進化固定隊長。 */
(function (MT) {
  'use strict';

  var CHAIN = ['slime_blue', 'slime_red', 'wyvern_ground', 'wyvern_fly'];
  var DRAGONS = ['fire_dragon', 'earth_dragon', 'ice_dragon', 'dark_dragon', 'light_dragon', 'wood_dragon'];
  var FORM_NAMES = {
    slime_blue: '藍史萊姆',
    slime_red: '紅史萊姆',
    wyvern_ground: '地面飛龍',
    wyvern_fly: '二足飛龍',
    fire_dragon: '火焰龍',
    earth_dragon: '地龍',
    ice_dragon: '冰龍',
    dark_dragon: '暗黑龍',
    light_dragon: '光龍',
    wood_dragon: '木龍'
  };

  function isDragon(formId) { return DRAGONS.indexOf(formId) !== -1; }
  function formName(formId) { return FORM_NAMES[formId] || formId; }
  function formStat(formId) {
    var f = window.MT_STATS && window.MT_STATS.forms && window.MT_STATS.forms[formId];
    return f ? { power: f.power.toFixed(2), weight: f.weight.toFixed(2) } : { power: '1.00', weight: '1.00' };
  }

  /* 取得某個槽位下一步可進化的目標；若不可進化回傳 { can: false, reason } */
  function nextStepFor(forms, slot, matchType) {
    var cur = forms[slot] || 'slime_blue';
    var hasDragon = forms.some(isDragon);
    if (isDragon(cur)) return { can: false, reason: '已經是最終型態' };
    var idx = CHAIN.indexOf(cur);
    if (idx >= 0 && idx < CHAIN.length - 1) {
      return { can: true, next: CHAIN[idx + 1], needDragonPick: false };
    }
    // cur === 'wyvern_fly'
    if (slot !== 0) return { can: false, reason: '隊員最高到二足飛龍' };
    if (matchType !== 'mix') return { can: false, reason: '混合題才可進化成龍' };
    if (hasDragon) return { can: false, reason: '每隊最多一隻龍' };
    return { can: true, next: 'dragon_pick', needDragonPick: true };
  }

  /* 8 秒未選時的自動選擇：優先隊長，其次最前面尚未滿階的隊員 */
  function autoPickSlot(forms, matchType) {
    for (var i = 0; i < 5; i++) {
      if (nextStepFor(forms, i, matchType).can) return i;
    }
    return -1;
  }

  function spawnConfetti() {
    var wrap = document.createElement('div');
    wrap.className = 'confetti-wrap no-print';
    var cols = ['#facc15', '#22c55e', '#38bdf8', '#f472b6', '#fb923c', '#a855f7'];
    for (var i = 0; i < 46; i++) {
      var p = document.createElement('i');
      p.className = 'confetti-piece';
      p.style.left = (Math.random() * 100) + '%';
      p.style.background = cols[i % cols.length];
      p.style.animationDelay = (Math.random() * 0.45) + 's';
      p.style.animationDuration = (1.3 + Math.random() * 0.9) + 's';
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap);
    setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 2500);
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var modal = null;
  var timer = null;

  function closeModal() {
    if (timer) { clearInterval(timer); timer = null; }
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    modal = null;
  }

  /* 顯示六選一選龍視窗（8 秒未選自動派木龍出戰；只寫名稱、力量、體重） */
  function openDragonPicker(teamName, onPicked) {
    closeModal();
    var ov = el('div', 'evo-overlay no-print');
    var card = el('div', 'evo-card dragon-card');
    card.appendChild(el('h3', 'evo-title', '🐉 ' + teamName + '：選擇你的龍！'));
    var sub = el('p', 'evo-sub', '一經選定，本場不可更換（8 秒內未選擇將由木龍出戰）');
    card.appendChild(sub);

    var grid = el('div', 'dragon-grid');
    var done = false;
    function choose(id) {
      if (done) return;
      done = true;
      closeModal();
      spawnConfetti();
      onPicked(id);
    }

    DRAGONS.forEach(function (id) {
      var st = formStat(id);
      var btn = el('button', 'dragon-opt');
      btn.type = 'button';
      btn.appendChild(el('div', 'd-name', formName(id)));
      btn.appendChild(el('div', 'd-stat', '力量 ' + st.power + '　體重 ' + st.weight));
      btn.addEventListener('click', function () { choose(id); });
      grid.appendChild(btn);
    });
    card.appendChild(grid);

    var leftSec = 8;
    timer = setInterval(function () {
      leftSec--;
      if (leftSec <= 0) { choose('wood_dragon'); return; }
      sub.textContent = '一經選定，本場不可更換（' + leftSec + ' 秒內未選擇將由木龍出戰）';
    }, 1000);

    ov.appendChild(card);
    document.body.appendChild(ov);
    modal = ov;
  }

  /* 勝場進化主入口：回傳透過 onDone({ evolved, slot, formId, honor }) */
  function runWinEvolution(opts, onDone) {
    var side = opts.side;
    var teamName = opts.teamName;
    var matchType = opts.matchType;
    var isAI = !!opts.isAI;
    var forms = MT.Roster.getForms(side);
    var names = MT.Roster.getDisplayNames(side, isAI);

    var firstAutoSlot = autoPickSlot(forms, matchType);
    // 全員皆已滿階 → 改發榮譽章
    if (firstAutoSlot < 0) {
      var hCount = MT.Roster.addHonor(side);
      spawnConfetti();
      onDone({ evolved: false, honor: hCount });
      return;
    }

    // 電腦隊勝出 → 自動進化，不彈人工選單
    if (isAI) {
      var aiStep = nextStepFor(forms, firstAutoSlot, matchType);
      var aiForm = aiStep.needDragonPick ? 'wood_dragon' : aiStep.next;
      MT.Roster.setForm(side, firstAutoSlot, aiForm);
      onDone({ evolved: true, slot: firstAutoSlot, formId: aiForm });
      return;
    }

    // 第一次進化：固定隊長（slot 0，藍史萊姆 → 紅史萊姆），不選人
    if (!MT.Roster.hasEvolvedOnce(side)) {
      var capStep = nextStepFor(forms, 0, matchType);
      if (capStep.can && !capStep.needDragonPick) {
        MT.Roster.setForm(side, 0, capStep.next);
        spawnConfetti();
        onDone({ evolved: true, slot: 0, formId: capStep.next, firstCaptain: true });
        return;
      }
    }

    // 之後的勝場：顯示 5 列進化選單（8 秒未選自動選、可跳過）
    closeModal();
    var ov = el('div', 'evo-overlay no-print');
    var card = el('div', 'evo-card');
    card.appendChild(el('h3', 'evo-title', '✨ ' + teamName + ' 獲勝！選擇 1 位夥伴進化'));
    var cdLine = el('p', 'evo-sub', '8 秒內未選擇將自動替隊伍進化');
    card.appendChild(cdLine);

    var list = el('div', 'evo-list');
    var finished = false;

    function pickSlot(slot) {
      if (finished) return;
      finished = true;
      var step = nextStepFor(forms, slot, matchType);
      closeModal();
      if (!step.can) { onDone({ evolved: false }); return; }
      if (step.needDragonPick) {
        openDragonPicker(teamName, function (dragonId) {
          MT.Roster.setForm(side, slot, dragonId);
          onDone({ evolved: true, slot: slot, formId: dragonId });
        });
      } else {
        MT.Roster.setForm(side, slot, step.next);
        spawnConfetti();
        onDone({ evolved: true, slot: slot, formId: step.next });
      }
    }

    for (var i = 0; i < 5; i++) {
      (function (slot) {
        var step = nextStepFor(forms, slot, matchType);
        var cur = forms[slot] || 'slime_blue';
        var curSt = formStat(cur);
        var row = el('button', 'evo-row' + (step.can ? '' : ' disabled'));
        row.type = 'button';
        row.disabled = !step.can;

        var left = el('div', 'evo-row-l');
        var role = slot === 0 ? '隊長' : ((slot + 1) + ' 號');
        left.appendChild(el('b', 'evo-who', role + '　' + names[slot]));
        var desc = step.can
          ? (formName(cur) + ' → ' + (step.needDragonPick ? '六屬性龍（六選一）' : formName(step.next)))
          : (formName(cur) + '（' + step.reason + '）');
        left.appendChild(el('span', 'evo-arrow', desc));
        row.appendChild(left);

        var right = el('div', 'evo-row-r');
        if (step.can && !step.needDragonPick) {
          var nxtSt = formStat(step.next);
          right.textContent = '力量 ' + curSt.power + '→' + nxtSt.power + '　體重 ' + curSt.weight + '→' + nxtSt.weight;
        } else if (step.can && step.needDragonPick) {
          right.textContent = '力量／體重 大幅提升';
        } else {
          right.textContent = '已達上限';
        }
        row.appendChild(right);

        if (step.can) row.addEventListener('click', function () { pickSlot(slot); });
        list.appendChild(row);
      })(i);
    }
    card.appendChild(list);

    var skipBtn = el('button', 'opt evo-skip', '先不進化，保留到下次');
    skipBtn.type = 'button';
    skipBtn.addEventListener('click', function () {
      if (finished) return;
      finished = true;
      closeModal();
      onDone({ evolved: false, skipped: true });
    });
    card.appendChild(skipBtn);

    var leftSec = 8;
    timer = setInterval(function () {
      leftSec--;
      if (leftSec <= 0) { pickSlot(firstAutoSlot); return; }
      cdLine.textContent = leftSec + ' 秒內未選擇將自動替隊伍進化';
    }, 1000);

    ov.appendChild(card);
    document.body.appendChild(ov);
    modal = ov;
  }

  var panelTimers = {};

  function clearPanelPicker(side, container) {
    if (panelTimers[side]) { clearInterval(panelTimers[side]); delete panelTimers[side]; }
    if (container) { container.innerHTML = ''; container.classList.add('hidden'); }
  }

  /* 答題中非阻塞式進化選擇（直接顯示在該隊答題框內，不干擾對手答題；8 秒未選自動進化） */
  function openInMatchPicker(container, opts, onDone) {
    var side = opts.side;
    var matchType = opts.matchType;
    var isAI = !!opts.isAI;
    var autoSec = (MT.CONFIG && MT.CONFIG.evolve && MT.CONFIG.evolve.autoPickSec) || 8;
    var forms = MT.Roster.getForms(side);
    var names = MT.Roster.getDisplayNames(side, isAI);
    var firstSlot = autoPickSlot(forms, matchType);

    clearPanelPicker(side, container);

    // 全員皆已滿階 → 直接頒發榮譽章
    if (firstSlot < 0) {
      var h = MT.Roster.addHonor(side);
      spawnConfetti();
      if (onDone) onDone({ evolved: false, honor: h });
      return;
    }

    // 電腦隊自動進化
    if (isAI) {
      var aiStep = nextStepFor(forms, firstSlot, matchType);
      var aiForm = aiStep.needDragonPick ? 'wood_dragon' : aiStep.next;
      MT.Roster.setForm(side, firstSlot, aiForm);
      if (onDone) onDone({ evolved: true, slot: firstSlot, formId: aiForm });
      return;
    }

    if (!container) return;
    container.classList.remove('hidden');
    var done = false;

    function finish(slot, formId) {
      if (done) return;
      done = true;
      clearPanelPicker(side, container);
      MT.Roster.setForm(side, slot, formId);
      spawnConfetti();
      if (onDone) onDone({ evolved: true, slot: slot, formId: formId });
    }

    function renderDragonChoices(slot) {
      container.innerHTML = '';
      var hdr = el('div', 'pevo-head', '🐉 選擇隊長的龍！（' + leftSec + 's）');
      container.appendChild(hdr);
      var grid = el('div', 'pevo-dragons');
      DRAGONS.forEach(function (did) {
        var st = formStat(did);
        var b = el('button', 'pevo-btn dragon'); b.type = 'button';
        b.textContent = formName(did) + ' 力' + st.power + '/重' + st.weight;
        b.addEventListener('pointerdown', function (ev) { ev.preventDefault(); finish(slot, did); });
        grid.appendChild(b);
      });
      container.appendChild(grid);
      return hdr;
    }

    var leftSec = autoSec;
    var header = el('div', 'pevo-head', '✨ 可進化！點選 1 隻夥伴（' + leftSec + 's）');
    container.appendChild(header);
    var list = el('div', 'pevo-list');
    var pickingDragon = false;

    for (var i = 0; i < 5; i++) {
      (function (slot) {
        var step = nextStepFor(forms, slot, matchType);
        if (!step.can) return;
        var b = el('button', 'pevo-btn'); b.type = 'button';
        var role = slot === 0 ? '隊長' : ((slot + 1) + '號');
        var nxtName = step.needDragonPick ? '六屬性龍' : formName(step.next);
        b.textContent = role + ' ' + names[slot] + ' → ' + nxtName;
        b.addEventListener('pointerdown', function (ev) {
          ev.preventDefault();
          if (step.needDragonPick) {
            pickingDragon = true;
            header = renderDragonChoices(slot);
          } else {
            finish(slot, step.next);
          }
        });
        list.appendChild(b);
      })(i);
    }
    container.appendChild(list);

    panelTimers[side] = setInterval(function () {
      leftSec--;
      if (leftSec <= 0) {
        var stAuto = nextStepFor(forms, firstSlot, matchType);
        finish(firstSlot, stAuto.needDragonPick ? 'wood_dragon' : stAuto.next);
        return;
      }
      header.textContent = pickingDragon
        ? ('🐉 選擇隊長的龍！（' + leftSec + 's）')
        : ('✨ 可進化！點選 1 隻夥伴（' + leftSec + 's）');
    }, 1000);
  }

  MT.Evolve = {
    CHAIN: CHAIN,
    DRAGONS: DRAGONS,
    formName: formName,
    nextStepFor: nextStepFor,
    runWinEvolution: runWinEvolution,
    openInMatchPicker: openInMatchPicker,
    clearPanelPicker: clearPanelPicker,
    close: closeModal
  };
})(window.MT = window.MT || {});
