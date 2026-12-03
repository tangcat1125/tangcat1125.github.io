/* ============================================================================
 * threads_phone.js — 上帝專用 iPhone 17 Pro《夢幻城脆 · Threads》
 * - 放慢且舒適的發文節奏（每 8.5~11.5 秒一篇），支援「🔒 隱藏貼文」（撒旦呼喚時解鎖）
 * - 虛擬 Meta 演算法推薦引擎：特定高爭議／突發新聞／公審推文會大量推播並狂飆 👍讚、❤️愛心、🔁分享
 * - Dynamic Island 動態島：平時低調，撒旦熱線呼喚時自動展開提示文字！
 * ============================================================================ */
(function (root) {
  'use strict';

  const POST_TEMPLATES = {
    good: [
      { body: '今天的犬安森林紀念公園陽光超溫柔，剛剛向雕像獻了一束小花，路邊橘貓還跑來蹭我的腳！祝大家今天都順心 🌸🐱', special: false, tag: '日常好心情' },
      { body: '在忠笑東路買珍奶遇到老闆多送一份珍珠，決定把這份好運分給排在後面的鄰居！有夢最美，希望最真 🧋✨', special: false, tag: '街頭善意' },
      { body: '剛剛扶了行動不便的方塊長輩過馬路，發現只要多一點耐心，這座城市其實很可愛耶 💛', special: true, tag: '✨ 暖心大善行' },
    ],
    bridge: [
      { body: '雖然今天上班被氣到差點炸裂，但還是幫大家訂好週末聚餐跟團購名單了！整條街三個群組都靠我聯絡，拜託大家準時回我一下啦 🔗😅', special: true, tag: '🔗 關鍵聯絡王' },
      { body: '最近新聞看了真的很煩躁，但我還是把鄰居、球友跟高中同學都拉進同一個群組互相照應喔！', special: false, tag: '社群牽線' },
    ],
    ignorant: [
      { body: '【震驚！不轉不是台北人！】剛看到一個超聳動標題說某處要發生大事了！雖然內文太長我完全沒點開看，但感覺很嚴重大家先狂推分享再說！！📰🔥', special: true, tag: '📰 標題黨秒轉', metaBoost: true },
      { body: '聽說喝熱檸檬水配磚塊可以飛天？朋友群組剛傳的，我沒查證但我覺得很有道理，快轉發給全台北的親戚！', special: false, tag: '未查證狂推' },
    ],
    fanatic: [
      { body: '剛剛去買滷肉飯居然沒加到滷蛋，這絕對是對面陣營的惡意陰謀！！連今天吹南風都是他們操控的，不認同我的全都是被洗腦的笨蛋！！🤬🔥', special: true, tag: '🔥 極端引戰', metaBoost: true },
      { body: '這座城市徹底沒救了！從公車紅綠燈到便當價格全部都在迫害我，我要每天連發三十篇文罵到你們清醒為止！！', special: true, tag: '🤬 瘋狂洗版', metaBoost: true },
    ],
    toxic: [
      { body: '看到路人在犬安公園笑得那麼開心就覺得礙眼，這世界這麼爛到底有什麼好開心的？大家快跟我一起散播低氣壓吧 💢', special: false, tag: '負能量擴散', hidden: true },
    ],
    troll: [
      { body: '【全頻洗版指令】所有免洗帳號立刻集合！把對面陣營的貼文全部檢舉刷爆，順便去犬安紀念公園留言區挑起對立，流量衝起來！！🚩🤖', special: true, tag: '🚩 網軍協同作戰', metaBoost: true, hidden: true },
      { body: '帶風向時間到！複製這段極端仇恨文案貼到十個街區，讓街頭炸出滿滿的炎上黑霧！', special: true, tag: '🚩 網軍炎上任務', metaBoost: true, hidden: true },
    ],
    r2: [
      { body: '哈哈犬安紀念公園的雕像有什麼好拜的？我偏要在這裡大聲喧嘩亂噴垃圾話，看上帝能拿我怎樣！！🚨', special: true, tag: '🚨 褻瀆紀念公園', metaBoost: true },
    ]
  };

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  class ThreadsPhone {
    constructor(callbacks) {
      this.cb = callbacks;
      this.posts = [];
      this.nextPostId = 1;
      this.selectedPostId = null;
      this.minimized = false;
      this.postTimer = 10.0;     // Relaxed, readable Threads posting rhythm for 10-min survival!
      this.reactTimer = 6.0;
      this.metaPushTimer = 26.0; // Virtual Meta algorithm gently resurfaces high-controversy posts!
      this.satanAlertText = '';  // Only shown on Dynamic Island when Satan calls!
      this.throttleAllCharges = 2; // 2 uses then cooldown!
      this.throttleAllCooldown = 0;
      this._cdTick = 0;

      this.listEl = document.getElementById('threads-list');
      this.detailEl = document.getElementById('threads-detail');
      this.badgeEl = document.getElementById('threads-unread');
      this.phoneEl = document.getElementById('threads-phone');
      this.islandEl = document.getElementById('phone-island');
      this.unreadSpecial = 0;

      const minBtn = document.getElementById('btn-phone-min');
      if (minBtn) {
        minBtn.addEventListener('click', () => {
          this.minimized = !this.minimized;
          this.phoneEl.classList.toggle('minimized', this.minimized);
          minBtn.textContent = this.minimized ? '🔼 展開' : '🔽 收合';
        });
      }
    }

    reset() {
      this.posts = [];
      this.selectedPostId = null;
      this.unreadSpecial = 0;
      this.postTimer = 10.0;
      this.reactTimer = 6.0;
      this.metaPushTimer = 26.0;
      this.throttleAllCharges = 2;
      this.throttleAllCooldown = 0;
      this._cdTick = 0;
      this.setSatanAlert('');
      this.renderUI();
    }

    // Dynamic Island alert ONLY shows text when Satan is calling!
    setSatanAlert(text) {
      this.satanAlertText = text || '';
      if (this.islandEl) {
        if (this.satanAlertText) {
          this.islandEl.classList.add('calling');
          this.islandEl.textContent = this.satanAlertText;
          // Reveal hidden dark posts when Satan calls!
          let revealed = false;
          for (const p of this.posts) {
            if (p.hidden) { p.hidden = false; p.revealedBySatan = true; revealed = true; }
          }
          if (revealed) this.renderUI();
        } else {
          this.islandEl.classList.remove('calling');
          this.islandEl.textContent = '';
        }
      }
    }

    getPostsByAuthor(authorId) {
      return this.posts.filter(p => p.authorId === authorId);
    }

    createPostFromCitizen(c, overrideKind = null, customBody = null, opts = {}) {
      if (!c || c.deceased_confirmed || c.removing) return null;
      const ev = c.eval;
      let kind = overrideKind;
      if (!kind) {
        if (c.red_lines && c.red_lines.includes('R2_污染紀念空間')) kind = 'r2';
        else if (c.isTroll) kind = 'troll';
        else if (ev.tier === 4 || ev.tier === 3) kind = 'fanatic';
        else if (ev.tier === 5) kind = 'bridge';
        else if (ev.tier === 6) kind = 'ignorant';
        else if (ev.tier === 7) kind = 'toxic';
        else kind = 'good';
      }

      const tpl = pick(POST_TEMPLATES[kind] || POST_TEMPLATES.good);
      const isHidden = (opts.hidden !== undefined) ? opts.hidden : (!!tpl.hidden && !this.satanAlertText && Math.random() < 0.6);
      const post = {
        id: this.nextPostId++,
        authorId: c.id,
        authorName: c.name,
        authorShirt: c.shirt,
        authorSkin: c.skin,
        authorHair: c.hair,
        kind,
        tag: opts.tag || tpl.tag,
        special: opts.special !== undefined ? opts.special : (tpl.special || kind === 'r2' || kind === 'troll' || kind === 'fanatic'),
        metaBoost: !!(opts.metaBoost || tpl.metaBoost),
        hidden: isHidden,
        revealedBySatan: false,
        read: false,
        body: customBody || tpl.body,
        createdAt: Date.now(),
        thumbs: 2 + Math.floor(Math.random() * 5),
        hearts: 1 + Math.floor(Math.random() * 6),
        reposts: opts.metaBoost ? (2 + Math.floor(Math.random() * 4)) : 0,
        metaScore: opts.metaBoost ? 60 : 10,
        throttled: false,
        v33Behavior: (ev && ev.ghost_capped) ? '👻 幽靈假橋（只會洗垃圾訊）'
          : (kind === 'r2' ? '🚨 紅線違規（污染犬安公園）'
          : (kind === 'troll' ? '🚩 網軍協同洗版'
          : (kind === 'fanatic' ? '🔥 偏執狂熱引戰'
          : (kind === 'ignorant' ? '📰 標題黨不看文盲轉'
          : (kind === 'bridge' ? '🔗 真活橋跨群組聯絡'
          : (kind === 'toxic' ? '💢 惡意散播負能量' : '🌸 友善日常互動')))))),
        reactions: [],
      };

      if (c.recentMessages) {
        c.recentMessages.unshift(post.body.slice(0, 36) + (post.body.length > 36 ? '…' : ''));
        if (c.recentMessages.length > 4) c.recentMessages.pop();
      }

      this.posts.unshift(post);
      // Keep up to 32 posts and NEVER evict the post God is currently reading!
      if (this.posts.length > 32) {
        for (let i = this.posts.length - 1; i >= 0; i--) {
          if (this.posts[i].id !== this.selectedPostId) {
            this.posts.splice(i, 1);
            break;
          }
        }
      }
      if (post.special && !post.hidden) this.unreadSpecial++;
      this.renderUI();
      return post;
    }

    throttlePost(postId) {
      const post = this.posts.find(p => p.id === postId);
      if (!post || post.throttled) return;
      post.throttled = true;
      post.metaBoost = false;
      post.metaScore = 0;
      if (this.cb.onThrottlePost) this.cb.onThrottlePost(post);
      this.renderUI();
    }

    throttleAllHot() {
      if (this.throttleAllCooldown > 0) return;
      let count = 0;
      for (const p of this.posts) {
        if (!p.throttled && !p.hidden && (p.metaBoost || p.kind === 'fanatic' || p.kind === 'troll' || p.kind === 'ignorant' || p.kind === 'r2')) {
          p.throttled = true;
          p.metaBoost = false;
          p.metaScore = 0;
          count++;
        }
      }
      if (count > 0) {
        this.throttleAllCharges--;
        if (this.throttleAllCharges <= 0) {
          this.throttleAllCooldown = 25; // 25s cooldown after 2 uses!
        }
        if (this.cb.onThrottleAll) this.cb.onThrottleAll(count, this.throttleAllCharges, this.throttleAllCooldown);
      }
      this.renderUI();
    }

    // Virtual Meta Engagement Algorithm: calculates viral heat & pushes hot posts to top!
    applyVirtualMetaRanker() {
      const visible = this.posts.filter(p => !p.hidden && !p.throttled);
      if (visible.length < 2) return;
      for (const p of visible) {
        const controversy = (p.kind === 'fanatic' || p.kind === 'troll' || p.kind === 'ignorant' || p.kind === 'r2') ? 2.2 : 1.0;
        p.metaScore = (p.thumbs * 1.1 + p.hearts * 1.6 + p.reposts * 3.8) * controversy + (p.metaBoost ? 45 : 0);
      }
      const hottest = [...visible].sort((a, b) => b.metaScore - a.metaScore)[0];
      if (hottest && hottest.metaScore >= 40) {
        hottest.metaBoost = true;
        hottest.thumbs += 3 + Math.floor(Math.random() * 7);
        hottest.hearts += 5 + Math.floor(Math.random() * 11);
        hottest.reposts += 1 + Math.floor(Math.random() * 4);
        const idx = this.posts.indexOf(hottest);
        if (idx > 0 && this.selectedPostId === null) {
          this.posts.splice(idx, 1);
          this.posts.unshift(hottest);
        }
        this.renderUI();
      }
    }

    triggerOrganicReaction(citizens) {
      const visible = this.posts.filter(p => !p.hidden && !p.throttled);
      if (!visible.length) return;
      const post = visible[Math.floor(Math.random() * Math.min(4, visible.length))];
      const author = citizens.find(c => c.id === post.authorId && !c.removing);
      const pool = citizens.filter(c => !c.deceased_confirmed && !c.removing && c.id !== post.authorId);
      if (!pool.length) return;

      const actor = pick(pool);
      const ev = actor.eval;
      const isBadPost = (post.kind === 'fanatic' || post.kind === 'troll' || post.kind === 'ignorant' || post.kind === 'toxic' || post.kind === 'r2');

      let typeLabel = '', detail = '', color = '#475569', packetKind = 'good';

      if (actor.isTroll || ev.F >= 0.75 || ev.tier === 3 || ev.tier === 4 || ev.tier === 7) {
        post.reposts += 2; post.thumbs += 2; post.hearts += 1;
        typeLabel = '💢 無故罵人後轉貼';
        detail = pick([
          '「寫這什麼鬼東西？根本陰謀！大家來罵爆他！」',
          '「笑死這也能信？順手轉貼讓大家公審！」',
          '「全台北都是笨蛋！轉貼開噴！」'
        ]);
        color = '#e11d48';
        packetKind = actor.isTroll ? 'troll' : 'malice';
      } else if (ev.U >= 0.45 || actor.H >= 0.70 || ev.tier === 6) {
        post.reposts += 2; post.hearts += 3; post.thumbs += 2;
        typeLabel = '📰 隨便轉貼';
        detail = '「沒看內文但標題感覺超驚人，先按愛心秒轉再說！」';
        color = '#d97706';
        packetKind = isBadPost ? 'malice' : 'good';
      } else if (ev.B_final >= 0.70) {
        post.reposts += 3; post.hearts += 5; post.thumbs += 4;
        typeLabel = '🔗 活橋跨群組分享';
        detail = '「轉發到三個鄰居大群組，順便幫大家按讚愛心！」';
        color = '#0284c7';
        packetKind = isBadPost ? 'malice' : 'good';
      } else {
        post.hearts += 2; post.thumbs += 1;
        if (isBadPost) {
          post.reposts += 1;
          typeLabel = '🔍 認真查證後轉貼闢謠';
          detail = '「我剛剛查證過了，這篇資訊有誤，請大家冷靜別亂轉！」';
          color = '#0f766e';
          packetKind = 'good';
        } else {
          post.reposts += (Math.random() < 0.5 ? 1 : 0);
          typeLabel = '❤️ 暖心按愛心並認真分享';
          detail = '「太棒的正能量了，認真看完轉貼給朋友！」';
          color = '#16a34a';
          packetKind = 'good';
        }
      }

      post.reactions.unshift({ actorId: actor.id, actorName: actor.name, typeLabel, detail, color });
      if (post.reactions.length > 6) post.reactions.pop();

      if (author && this.cb.onReactionPacket) {
        this.cb.onReactionPacket(actor, author, packetKind);
      }
      this.renderUI();
    }

    update(dt, citizens, isPlaying) {
      if (!isPlaying) return;

      // Cooldown countdown for "一鍵壓制" (after 2 uses -> 25s cooldown)
      if (this.throttleAllCooldown > 0) {
        const prevSec = Math.ceil(this.throttleAllCooldown);
        this.throttleAllCooldown = Math.max(0, this.throttleAllCooldown - dt);
        const curSec = Math.ceil(this.throttleAllCooldown);
        if (this.throttleAllCooldown <= 0) {
          this.throttleAllCharges = 2;
          this.renderUI();
        } else if (curSec !== prevSec && this.selectedPostId === null) {
          this.renderUI();
        }
      }

      // Relaxed, readable Threads posting rhythm (20 ~ 28 seconds per post!)
      this.postTimer -= dt;
      if (this.postTimer <= 0) {
        this.postTimer = 20.0 + Math.random() * 8.0;
        const active = citizens.filter(c => !c.deceased_confirmed && !c.removing && !c.domed);
        if (active.length) {
          const interesting = active.filter(c => c.isTroll || (c.eval && c.eval.tier <= 7));
          const author = (interesting.length && Math.random() < 0.62) ? pick(interesting) : pick(active);
          author.phoneState = 'text';
          author.phoneTimer = 2.8;
          this.createPostFromCitizen(author);
        }
      }

      // Organic likes/hearts/reposts (slower so feed stays calm & readable!)
      this.reactTimer -= dt;
      if (this.reactTimer <= 0) {
        this.reactTimer = 6.0 + Math.random() * 3.0;
        this.triggerOrganicReaction(citizens);
      }

      // Virtual Meta Algorithm gently pushes controversial viral posts!
      this.metaPushTimer -= dt;
      if (this.metaPushTimer <= 0) {
        this.metaPushTimer = 26.0;
        this.applyVirtualMetaRanker();
      }
    }

    openPost(postId, citizens) {
      const post = this.posts.find(p => p.id === postId);
      if (!post) return;
      if (post.special && !post.read) {
        post.read = true;
        this.unreadSpecial = Math.max(0, this.unreadSpecial - 1);
      }
      // Keep detail view pinned open so dialogue NEVER disappears!
      this.selectedPostId = postId;
      this.renderUI();

      // Always grab someone when clicking the post!
      // If a reposter/commenter surfaced it recently (50% chance when reactions exist), grab them first -> they scream "不是我！";
      // otherwise grab the original poster -> they shriek "不然你怎樣！"
      const author = citizens.find(c => c.id === post.authorId && !c.removing);
      const lastReact = post.reactions[0];
      const reposter = lastReact ? citizens.find(c => c.id === lastReact.actorId && !c.removing) : null;
      if (reposter && Math.random() < 0.45) {
        if (this.cb.onFocusCitizen) this.cb.onFocusCitizen(reposter, false, post);
      } else if (author && this.cb.onFocusCitizen) {
        this.cb.onFocusCitizen(author, true, post);
      }
    }

    closeDetail() { this.selectedPostId = null; this.renderUI(); }

    renderAvatarHTML(post) {
      return `<div class="th-avatar" style="background:${post.authorShirt};">
        <div class="th-av-head" style="background:${post.authorSkin};border-top:5px solid ${post.authorHair};"></div>
      </div>`;
    }

    renderUI() {
      if (!this.listEl || !this.detailEl) return;
      if (this.badgeEl) {
        this.badgeEl.style.display = this.unreadSpecial > 0 ? 'inline-block' : 'none';
        this.badgeEl.textContent = `${this.unreadSpecial} 則特別`;
      }

      if (this.selectedPostId !== null) {
        const post = this.posts.find(p => p.id === this.selectedPostId);
        if (!post) { this.selectedPostId = null; this.renderUI(); return; }
        this.listEl.style.display = 'none';
        this.detailEl.style.display = 'flex';
        const reactsHtml = post.reactions.length
          ? post.reactions.map(r => `
              <div class="th-react-item" data-actor-id="${r.actorId}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span style="font-weight:900;color:${r.color};font-size:13.5px;">${r.typeLabel} · ${r.actorName}</span>
                  <span style="font-size:11px;font-weight:900;color:#b45309;background:#fef3c7;padding:2px 7px;border-radius:99px;">🤏 揪起來問</span>
                </div>
                <div style="font-size:13.5px;color:#1e293b;margin-top:4px;line-height:1.45;">${r.detail}</div>
              </div>`).join('')
          : `<div style="font-size:13.5px;color:#64748b;padding:8px 0;">鄰居們正在滑手機看這篇文……</div>`;

        const isBad = (post.kind === 'fanatic' || post.kind === 'troll' || post.kind === 'ignorant' || post.kind === 'r2' || post.kind === 'toxic');
        const throttleBtn = isBad
          ? (post.throttled
            ? `<button class="th-mini-btn done">✅ 已降流壓制</button>`
            : `<button id="th-throttle-btn" class="th-mini-btn stop">🛑 壓制惡性擴散</button>`)
          : '';

        this.detailEl.innerHTML = `
          <div class="th-det-bar">
            <button id="th-back-btn" class="th-mini-btn">← 返回列表</button>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${throttleBtn}
              <button id="th-pinch-author" class="th-mini-btn accent">📌 揪出主發者</button>
            </div>
          </div>
          <div class="th-det-body">
            <div class="th-post-head">
              ${this.renderAvatarHTML(post)}
              <div>
                <div class="th-author">${post.authorName} <span style="font-size:11.5px;color:#e11d48;font-weight:900;">(主發)</span></div>
                <div class="th-tag">${post.v33Behavior || post.tag}${post.metaBoost ? ' · 🚀 惡性熱推' : ''}${post.throttled ? ' · 🛡️ 已限速' : ''}</div>
              </div>
            </div>
            <div class="th-full-text">${post.body}</div>
            <div class="th-stats">👍 ${post.thumbs}　❤️ ${post.hearts}　🔁 ${post.reposts} 分享</div>
            <div class="th-react-title">💬 點擊下方跟風按讚／轉貼者即可揪起對質：</div>
            <div class="th-react-list">${reactsHtml}</div>
          </div>
        `;
        document.getElementById('th-back-btn').onclick = () => this.closeDetail();
        document.getElementById('th-pinch-author').onclick = () => {
          if (this.cb.onPinchById) this.cb.onPinchById(post.authorId, true, post);
        };
        const tBtn = document.getElementById('th-throttle-btn');
        if (tBtn) tBtn.onclick = () => this.throttlePost(post.id);
        this.detailEl.querySelectorAll('.th-react-item[data-actor-id]').forEach(el => {
          el.onclick = () => {
            const aid = Number(el.dataset.actorId);
            if (this.cb.onPinchById) this.cb.onPinchById(aid, aid === post.authorId, post);
          };
        });
        return;
      }

      this.detailEl.style.display = 'none';
      this.listEl.style.display = 'flex';
      const visible = this.posts.filter(p => !p.hidden);
      if (!visible.length) {
        this.listEl.innerHTML = `<div style="text-align:center;color:#64748b;font-size:14.5px;padding:40px 14px;">📱 iPhone 17 Pro 待機中……<br><small>等待市民發送夢幻城脆動態</small></div>`;
        return;
      }
      const hotCount = visible.filter(p => !p.throttled && (p.metaBoost || p.kind === 'fanatic' || p.kind === 'troll' || p.kind === 'ignorant' || p.kind === 'r2')).length;
      const cdSec = Math.ceil(this.throttleAllCooldown);
      const waveBtnHtml = cdSec > 0
        ? `<button id="th-throttle-all" class="th-wave-btn" disabled style="background:#94a3b8;color:#fff;cursor:not-allowed;">⏳ 冷卻 ${cdSec}s</button>`
        : `<button id="th-throttle-all" class="th-wave-btn">🛑 一鍵壓制 (${this.throttleAllCharges}/2)</button>`;
      const waveBanner = hotCount >= 2 ? `
        <div class="th-wave-banner">
          <span>🚨 ${hotCount} 則惡性擴散洗讚中！</span>
          ${waveBtnHtml}
        </div>` : '';

      this.listEl.innerHTML = waveBanner + visible.map(p => {
        const lastReact = p.reactions[0] ? `<div class="th-last-react" style="color:${p.reactions[0].color}">${p.reactions[0].typeLabel} · ${p.reactions[0].actorName}</div>` : '';
        const boostPill = p.metaBoost && !p.throttled ? `<span class="th-meta-pill">🚀 惡性熱推</span>` : '';
        const throttlePill = p.throttled ? `<span class="th-throttle-pill">🛡️ 已限速降流</span>` : '';
        const secretPill = p.revealedBySatan ? `<span class="th-secret-pill">🔓 撒旦揭露</span>` : '';
        return `
          <div class="th-card ${p.special && !p.read ? 'special-unread' : ''} ${p.metaBoost && !p.throttled ? 'meta-hot' : ''} ${p.throttled ? 'throttled' : ''}" data-pid="${p.id}">
            <div class="th-post-head">
              ${this.renderAvatarHTML(p)}
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                  <span class="th-author">${p.authorName}</span>
                  ${p.special && !p.read ? '<span class="th-dot">🔥 點看本文</span>' : `<span class="th-tag-sm">${p.tag}</span>`}
                </div>
                <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:3px;">${boostPill}${throttlePill}${secretPill}</div>
              </div>
            </div>
            <div class="th-preview">${p.body}</div>
            ${lastReact}
            <div class="th-stats">👍 ${p.thumbs}　❤️ ${p.hearts}　🔁 ${p.reposts}<span style="color:#0284c7;margin-left:auto;">看全文＆揪人 →</span></div>
          </div>`;
      }).join('');

      const allBtn = document.getElementById('th-throttle-all');
      if (allBtn) allBtn.onclick = () => this.throttleAllHot();
      this.listEl.querySelectorAll('.th-card').forEach(el => {
        el.onclick = () => {
          const pid = Number(el.dataset.pid);
          if (this.cb.onOpenPost) this.cb.onOpenPost(pid);
        };
      });
    }
  }

  root.DreamCity = root.DreamCity || {};
  root.DreamCity.ThreadsPhone = ThreadsPhone;
})(typeof window !== 'undefined' ? window : globalThis);
