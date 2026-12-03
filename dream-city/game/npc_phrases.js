/* ============================================================================
 * npc_phrases.js — 台北市民與網軍的對話、街頭蠢事/善行事蹟簿與厄運倒楣事件
 * ============================================================================ */
(function (root) {
  'use strict';

  const PHRASES = {
    good_call: [
      '喂～我在犬安公園散步，等下買珍奶給你！',
      '台杯今天太陽超舒服的，晚點約稀門町！',
      '剛剛看到一隻超胖的橘貓在曬太陽～',
      '你吃飽沒？永康街牛肉麵排好長喔！',
      '捷運文湖線風景真好，等下見！',
    ],
    good_text: [
      '🌸 剛剛去犬安公園獻花，心情超平靜！',
      '🧋 買一送一！幫你點微糖少冰囉～',
      '✨ 願台北今天每個人都順順利利！',
      '🐱 分享路邊遇到的小貓照片給大家看！',
    ],
    bridge_text: [
      '欸大家聚餐地點我訂好了，雖然最近新聞很煩…',
      '我把整條街的鄰居跟球友群組都拉在一起了！',
      '別刪我啦～上次只是我脾氣不好抱怨一下！',
      '大家有事都靠我幫忙牽線聯絡的！',
    ],
    ignorant_text: [
      '📰 震驚！我只看標題就立刻轉發了！大家快看！',
      '📰 聽說某國怎樣怎樣，雖然我沒去過但快分享！',
      '📰 轉發就對了！內文太長我沒點開看啦！',
      '📰 群組傳的，感覺很嚴重先狂推再說！',
    ],
    fanatic_text: [
      '🤬 連下雨都是政敵的陰謀啦！！',
      '🤬 不認同我的全都是被洗腦的！！',
      '🤬 買便當漲五塊也要扯政治！全部給我滾！',
      '🤬 每天刷二十篇文罵到你們清醒為止！！',
    ],
    toxic_text: [
      '💀 這城市沒救了啦，看什麼都不順眼！',
      '💀 路人都好笨，只有我最清醒！',
      '💀 負能量發射！誰都別想開心！',
    ],
    troll_red: [
      '🚩 [赤焰網軍] 刷一排帶風向！複製貼上衝啊！',
      '🚩 [赤焰網軍] 對方陣營全都是假帳號！出征！',
      '🚩 [赤焰網軍] 占領犬安公園留言區！洗版！',
    ],
    troll_blue: [
      '🚩 [深藍網軍] 全面反擊！免洗帳號全體開火！',
      '🚩 [深藍網軍] 標題改誇張一點，點閱率衝起來！',
      '🚩 [深藍網軍] 鍵盤司令部指令：全頻洗版！',
    ],
    troll_green: [
      '🚩 [翡翠網軍] 側翼集結！把反對聲音淹沒掉！',
      '🚩 [翡翠網軍] 網軍頭子下令，三秒內轉發一百次！',
      '🚩 [翡翠網軍] 炎上吧！越吵流量越高！',
    ],
    pinch_intro: {
      good:     ['咦呀——！不要揪我頭毛啦！', '哇啊！腳離地了！救命～'],
      bridge:   ['欸欸上帝手下留情！大家聯絡都靠我啊！', '放我下來～我認識整條街的人啦！'],
      ignorant: ['哇啊啊！我只是沒看內文就轉發而已嘛！', '放開我！那個標題真的很驚人啊！'],
      fanatic:  ['放開我！你也是對面派來的嗎？！', '可惡！就算被吊起來我也要繼續罵！！'],
      toxic:    ['喂！憑什麼揪我起來？！', '放手啦！我只是在抒發負能量！'],
      troll:    ['糟了被上帝抓包！免洗號快撤退！', '放開我！我背後有三十支手機架！！'],
    },
  };

  // Concrete street deeds (What did this idiot / good citizen actually DO?!)
  const DEEDS = {
    good: [
      '🌸 路過犬安紀念公園時停下來溫柔獻花',
      '🐱 蹲在騎樓餵路邊橘貓喝水',
      '🧋 買飲料主動分給排隊路人優惠券',
      '🤝 扶老方塊人過忠笑東路斑馬線',
    ],
    unfollow: [
      '😒 邊滑手機邊碎念「今天好倒楣」散播小低氣壓',
      '📱 走路只顧低頭滑手機差點撞到路燈',
      '🙄 在社群發了三篇無病呻吟的抱怨文',
    ],
    bridge: [
      '🔗 雖然嘴很臭又愛抱怨，但整條街的聚餐與團購全靠他牽線！（千萬別直接刪掉）',
      '📢 在群組裡狂轉吵架文，但把他消失會害五個鄰居徹底斷聯！',
    ],
    ignorant: [
      '📰 連新聞內文都沒點開，只看聳動標題就三秒轉發給 20 個鄰居',
      '🤡 把假養生謠言當成世界大事，在街頭逢人就狂推',
      '📣 明明完全不了解當地狀況，卻在紅綠燈口大聲指揮交通政策',
    ],
    toxic: [
      '💢 沒事就在街頭對無辜路人發射酸言酸語，把周圍氣氛搞超僵',
      '🗑️ 狂洗垃圾負能量訊息，路過市民都被他氣到頭頂冒煙',
      '🗯️ 在別人的開心地標留言區硬要潑冷水吵架',
    ],
    fanatic: [
      '🔥 買滷肉飯沒加蛋也要大喊是政治陰謀，在路口狂罵半小時',
      '🤬 只要路人意見不同就貼標籤開嗆，還連發三十篇洗版轟炸',
      '📢 拿著手機對天空咆哮，散發濃濃同溫層惡氣',
    ],
    troll: [
      '🚩 背著多支手機架在台北街頭到處挑起對立、故意製造炎上黑霧',
      '🤖 帶著一群半透明免洗帳號瘋狂複製貼上假留言洗版',
    ],
    r2: '🚨 【重大紅線】竟然闖進犬安紀念公園亂噴垃圾話，褻瀆紀念雕像！',
  };

  // Escalating Misfortune Punishments (Level 1 -> 2 -> 3 Explosion!)
  const MISFORTUNE_LEVELS = [
    { icon: '💩', text: '厄運 Lv.1：一腳精準踩中新鮮狗屎！' },
    { icon: '🐕', text: '厄運 Lv.2：被巷口黑狗追著跑了三條街！' },
    { icon: '🐦💥', text: '厄運 Lv.3（爆表！）：被鳥屎正中額頭＋珍奶打翻，整個人氣到爆炸！' },
  ];

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function generateUtterance(c, mode = 'text') {
    if (c.isTroll) {
      if (c.faction === 'red') return pick(PHRASES.troll_red);
      if (c.faction === 'blue') return pick(PHRASES.troll_blue);
      return pick(PHRASES.troll_green);
    }
    const tier = c.eval ? c.eval.tier : 9;
    if (tier === 4 || tier === 3) return pick(PHRASES.fanatic_text);
    if (tier === 5) return pick(PHRASES.bridge_text);
    if (tier === 6) return pick(PHRASES.ignorant_text);
    if (tier === 7) return pick(PHRASES.toxic_text);
    return mode === 'call' ? pick(PHRASES.good_call) : pick(PHRASES.good_text);
  }

  function getPinchIntro(c) {
    if (c.isTroll) return pick(PHRASES.pinch_intro.troll);
    const t = c.eval ? c.eval.tier : 9;
    if (t === 5) return pick(PHRASES.pinch_intro.bridge);
    if (t === 6) return pick(PHRASES.pinch_intro.ignorant);
    if (t === 3 || t === 4) return pick(PHRASES.pinch_intro.fanatic);
    if (t === 7) return pick(PHRASES.pinch_intro.toxic);
    return pick(PHRASES.pinch_intro.good);
  }

  function generateInitialDeeds(c) {
    const list = [];
    if (c.isTroll) { list.push(pick(DEEDS.troll)); return list; }
    const t = c.eval ? c.eval.tier : 9;
    if (t === 9) list.push(pick(DEEDS.good));
    else if (t === 8) list.push(pick(DEEDS.unfollow));
    else if (t === 5) list.push(pick(DEEDS.bridge));
    else if (t === 6) list.push(pick(DEEDS.ignorant));
    else if (t === 4 || t === 3) list.push(pick(DEEDS.fanatic));
    else list.push(pick(DEEDS.toxic));
    return list;
  }

  // Human-readable one-line summary for Satan's meeting list (ZERO formulas!)
  function getPlainSummary(c) {
    if (c.red_lines && c.red_lines.includes('R2_污染紀念空間')) return '🚨 闖進犬安紀念公園亂噴垃圾話！';
    if (c.isTroll) return '🚩 帶頭在街頭洗版互轟、製造炎上黑霧';
    const t = c.eval ? c.eval.tier : 9;
    if (t === 9) return '🌸 剛剛才在犬安公園獻花餵橘貓的善良市民';
    if (t === 8) return '😒 只是偶爾抱怨一下的普通路人';
    if (t === 5) return '🔗 雖然很吵，但全靠他維繫鄰居群組（關鍵活橋！）';
    if (t === 6) return '📰 不看內文就亂轉標題的糊塗蛋';
    if (t === 4 || t === 3) return '🔥 在路口狂罵半小時、徹底瘋狂的引戰王';
    return '💢 到處對路人發射負能量的街頭毒瘤';
  }

  root.DreamCity = root.DreamCity || {};
  root.DreamCity.Phrases = {
    PHRASES, DEEDS, MISFORTUNE_LEVELS,
    generateUtterance, getPinchIntro, generateInitialDeeds, getPlainSummary
  };
})(typeof window !== 'undefined' ? window : globalThis);
