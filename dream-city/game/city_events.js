/* ============================================================================
 * city_events.js — 夢幻城重大街頭事件模組
 * 1. 藍/橘陣營遊街車隊：支持者圍在兩旁高喊 "It's the one! It's the one!"
 * 2. 遊街突停公審店家：拿麥克風大喊「他們不支持我們！」，群眾湧上拍照傳 Threads
 * 3. 台灣近期突發新聞事件（營養午餐、幼兒園、便當物價…）：引發不查證亂轉傳潮！
 * ============================================================================ */
(function (root) {
  'use strict';

  const BREAKING_NEWS = [
    {
      id: 'lunch',
      headline: '🍱【突發新聞】學校營養午餐菜色照瘋傳，網路掀起真假論戰！',
      rumorPost: '天啊！聽說全台營養午餐以後只剩白飯配空氣？！我沒查證來源但截圖看起來超氣人，大家快轉傳出去！！🍱🔥',
      tag: '🍱 午餐風波（未查證）',
    },
    {
      id: 'kindergarten',
      headline: '🏫【突發新聞】某幼兒園監視器烏龍傳聞曝光，家長群組炸鍋！',
      rumorPost: '剛在群組看到幼兒園出大事的截圖，雖然還沒證實是真是假，但為了安全大家先狂轉貼罵爆再說！！🏫💢',
      tag: '🏫 幼兒園傳聞（未查證）',
    },
    {
      id: 'bento',
      headline: '🥚【突發新聞】便當滷蛋與物價爭議再起，標題黨媒體搶發快報！',
      rumorPost: '震驚！買便當少半顆蛋竟然是幕後黑手操控？！標題寫得超嚇人我直接按讚分享了，快看！！🥚📰',
      tag: '🥚 物價爭議（未查證）',
    },
  ];

  const PARADE_FACTIONS = {
    blue:   { name: '藍色陣營', color: '#2563eb', light: '#93c5fd', dark: '#1e3a8a', badge: '🔵 藍色遊行車隊' },
    orange: { name: '橘色陣營', color: '#f97316', light: '#fed7aa', dark: '#9a3412', badge: '🟠 橘色遊行車隊' },
  };

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  class CityEventManager {
    constructor(cb) {
      this.cb = cb; // { onBanner, onThreadsPost, onSfx, onAddFloat, isWalkable }
      this.parade = null;
      this.paradeTimer = 46;
      this.newsTimer = 65;
      this.crashEvent = null; // Weird rogue car hits pedestrian -> crowd swarms to take photos & post Threads!
      this.crashTimer = 32;   // Spaced out nicely for 10-minute survival!
      this.flashEffects = [];
    }

    reset() {
      this.parade = null;
      this.paradeTimer = 46;
      this.newsTimer = 65;
      this.crashEvent = null;
      this.crashTimer = 32;
      this.flashEffects = [];
    }

    startParade(citizens) {
      const fKey = Math.random() < 0.5 ? 'blue' : 'orange';
      const fac = PARADE_FACTIONS[fKey];
      const roadY = pick([20, 34]); // Zhongxiao E Rd or Xinyi Rd
      const stopX = 28 + Math.floor(Math.random() * 14); // Stops near a shop block!

      // Recruit 6~8 nearby citizens as cheering supporters flanking the truck!
      const pool = citizens.filter(c => !c.deceased_confirmed && !c.removing && !c.isTroll && c.eval.tier !== 2);
      const supporters = pool.slice(0, 7);

      this.parade = {
        factionKey: fKey,
        fac,
        gx: 12,
        gy: roadY + 1.0,
        stopX,
        phase: 'marching', // 'marching' -> 'callout' -> 'swarming' -> 'leaving'
        phaseTimer: 0,
        supporterIds: supporters.map(s => s.id),
        chantTimer: 0.6,
        postedCallout: false,
      };

      // Dress supporters temporarily in blue/orange parade shirts
      for (const s of supporters) {
        s.origShirt = s.origShirt || s.shirt;
        s.shirt = fac.color;
        s.inParade = true;
      }

      this.cb.onBanner(`📢 ${fac.badge}開上台北街頭！支持者高喊「It's the one!」`, fKey === 'blue' ? 'angel' : 'gold');
    }

    triggerBreakingNews(citizens) {
      const news = pick(BREAKING_NEWS);
      this.cb.onBanner(news.headline, 'gold');

      // 2~3 gullible / low-verification citizens immediately spread unverified posts!
      const candidates = citizens.filter(c => !c.deceased_confirmed && !c.removing && !c.isTroll && c.eval.tier !== 2);
      const spreaders = candidates.sort((a, b) => (b.eval.U + b.H) - (a.eval.U + a.H)).slice(0, 2);

      for (const sp of spreaders) {
        sp.H = Math.min(1, sp.H + 0.35);
        sp.A = Math.min(1, sp.A + 0.25);
        sp.D = Math.min(1, sp.D + 0.25);
        sp.phoneState = 'text';
        sp.phoneTimer = 4.0;
        if (sp.deeds) sp.deeds.unshift(`📰 看到「${news.tag}」沒查證就直接亂轉傳！`);
        this.cb.onAddFloat(sp.gx, sp.gy, '📰 沒查證先轉傳！', '#d97706');
        this.cb.onThreadsPost(sp, 'ignorant', news.rumorPost, {
          tag: news.tag,
          metaBoost: true, // Virtual Meta algorithm pushes breaking news outrage heavily!
          special: true,
        });
      }
    }

    update(dt, citizens, isPlaying) {
      for (let i = this.flashEffects.length - 1; i >= 0; i--) {
        this.flashEffects[i].life -= dt;
        if (this.flashEffects[i].life <= 0) this.flashEffects.splice(i, 1);
      }

      if (!isPlaying) return;

      // Schedule Parades (paced for 10-minute survival!)
      if (!this.parade) {
        this.paradeTimer -= dt;
        if (this.paradeTimer <= 0) {
          this.startParade(citizens);
          this.paradeTimer = 70 + Math.random() * 25;
        }
      } else {
        this.updateParade(dt, citizens);
      }

      // Schedule Taiwan Breaking News
      this.newsTimer -= dt;
      if (this.newsTimer <= 0) {
        this.triggerBreakingNews(citizens);
        this.newsTimer = 75 + Math.random() * 30;
      }

      // Schedule Weird Car Hitting Pedestrian -> Netizens Swarm to Photo & Post Threads!
      if (!this.crashEvent) {
        this.crashTimer -= dt;
        if (this.crashTimer <= 0) {
          this.startWeirdCarCrash(citizens);
          this.crashTimer = 65 + Math.random() * 25;
        }
      } else {
        this.updateWeirdCarCrash(dt, citizens);
      }
    }

    startWeirdCarCrash(citizens) {
      // Pick a pedestrian near a main road
      const victim = citizens.find(c => !c.deceased_confirmed && !c.removing && !c.isTroll && !c.inParade && c.eval.tier !== 2);
      if (!victim) return;
      const roadY = pick([20, 34]);
      const crashX = 24 + Math.floor(Math.random() * 14);
      const crashY = roadY + 0.5;
      // Place victim safely on crosswalk / roadside
      victim.gx = crashX; victim.gy = crashY;
      victim.hitStunTimer = 8.5;

      // Recruit 6 nearby netizens to rush over, take photos & post mixed Threads!
      const crowd = citizens
        .filter(c => c.id !== victim.id && !c.deceased_confirmed && !c.removing && !c.inParade && c.eval.tier !== 2)
        .sort((a, b) => Math.hypot(a.gx - crashX, a.gy - crashY) - Math.hypot(b.gx - crashX, b.gy - crashY))
        .slice(0, 6);

      for (const n of crowd) n.inCrashCrowd = true;

      this.crashEvent = {
        gx: crashX - 7,
        gy: crashY,
        targetX: crashX - 0.8,
        victimId: victim.id,
        crowdIds: crowd.map(n => n.id),
        phase: 'approaching', // 'approaching' -> 'crashed' -> 'done'
        timer: 0,
        posted: false,
      };
    }

    updateWeirdCarCrash(dt, citizens) {
      const ev = this.crashEvent;
      const victim = citizens.find(c => c.id === ev.victimId && !c.removing);
      const crowd = ev.crowdIds.map(id => citizens.find(c => c.id === id && !c.removing)).filter(Boolean);

      if (ev.phase === 'approaching') {
        ev.gx += 7.5 * dt; // Weird speeding rogue car!
        if (ev.gx >= ev.targetX) {
          ev.gx = ev.targetX;
          ev.phase = 'crashed';
          ev.timer = 7.5;
          if (victim) {
            victim.hitStunTimer = 7.5;
            this.cb.onAddFloat(victim.gx, victim.gy, '💥 砰！被奇怪車輛擦撞了！', '#e11d48');
          }
          this.cb.onBanner('🚗💥 街頭突發：一台奇怪的車撞到路人！大批網民衝去拍照傳脆！', 'bad');
        }
      } else if (ev.phase === 'crashed') {
        ev.timer -= dt;
        // Netizen crowd rushes around the crash site (without clipping buildings!) & snaps photos!
        crowd.forEach((n, idx) => {
          const ang = (idx / Math.max(1, crowd.length)) * Math.PI * 2;
          const tx = ev.gx + 0.5 + Math.cos(ang) * 1.9;
          const ty = ev.gy + Math.sin(ang) * 1.9;
          const nx = n.gx + (tx - n.gx) * Math.min(1, dt * 3.8);
          const ny = n.gy + (ty - n.gy) * Math.min(1, dt * 3.8);
          if (!this.cb.isWalkable || this.cb.isWalkable(nx, n.gy)) n.gx = nx;
          if (!this.cb.isWalkable || this.cb.isWalkable(n.gx, ny)) n.gy = ny;
          n.phoneState = 'text'; n.phoneTimer = 2.5;
          if (Math.random() < dt * 2.4) {
            this.flashEffects.push({ gx: n.gx, gy: n.gy, life: 0.22 });
          }
        });

        // After 1.8s of photo snapping, post BOTH a careful factual report AND a chaotic rumor repost!
        if (ev.timer <= 5.7 && !ev.posted && crowd.length >= 2) {
          ev.posted = true;
          const seriousReporter = crowd.find(n => n.eval && n.eval.tier >= 8) || crowd[0];
          const chaosSpreader = crowd.find(n => n.id !== seriousReporter.id) || crowd[1];

          if (seriousReporter) {
            if (seriousReporter.deeds) seriousReporter.deeds.unshift('📋 現場目擊怪車擦撞，冷靜協助報警並認真寫下查證紀錄！');
            this.cb.onThreadsPost(seriousReporter, 'good',
              `【現場目擊查證】剛剛路口有一台怪車擦撞到 ${victim ? victim.name : '路人'}，目前已協助移到安全處並記下車牌，傷者意識清楚，請大家別亂傳未證實謠言 🙏📋`,
              { tag: '📋 認真查證報導', special: true }
            );
          }
          if (chaosSpreader) {
            chaosSpreader.H = Math.min(1, chaosSpreader.H + 0.3);
            if (chaosSpreader.deeds) chaosSpreader.deeds.unshift('📸 看到車禍馬上拍糊照誇張亂轉傳博流量！');
            this.cb.onThreadsPost(chaosSpreader, 'ignorant',
              `【超扯現場！！】剛剛路口怪車連環衝撞大爆炸？！我隨便拍了一張糊照還沒搞清楚發生啥事，大家先瘋狂轉傳衝熱度！！📸🔥`,
              { tag: '📸 車禍誇張亂轉', metaBoost: true, special: true }
            );
          }
        }

        if (ev.timer <= 0) {
          for (const n of crowd) n.inCrashCrowd = false;
          if (victim) victim.hitStunTimer = 0;
          this.crashEvent = null;
        }
      }
    }

    updateParade(dt, citizens) {
      const p = this.parade;
      const sups = p.supporterIds.map(id => citizens.find(c => c.id === id && !c.removing)).filter(Boolean);

      if (p.phase === 'marching') {
        p.gx += 2.1 * dt;
        p.chantTimer -= dt;
        // Supporters flank both sides of the parade truck chanting "It's the one!"
        sups.forEach((s, idx) => {
          const side = idx % 2 === 0 ? -1.45 : 1.45;
          const offset = -1.2 + Math.floor(idx / 2) * 1.0;
          const tx = p.gx + offset, ty = p.gy + side;
          const nx = s.gx + (tx - s.gx) * Math.min(1, dt * 4);
          const ny = s.gy + (ty - s.gy) * Math.min(1, dt * 4);
          if (!this.cb.isWalkable || this.cb.isWalkable(nx, s.gy)) s.gx = nx;
          if (!this.cb.isWalkable || this.cb.isWalkable(s.gx, ny)) s.gy = ny;
          s.bobPhase += dt * 11;
        });
        if (p.chantTimer <= 0 && sups.length) {
          p.chantTimer = 1.6;
          const chanter = pick(sups);
          this.cb.onAddFloat(chanter.gx, chanter.gy, "📣 It's the one! It's the one!", p.fac.color);
        }
        if (p.gx >= p.stopX) {
          p.phase = 'callout';
          p.phaseTimer = 4.2;
          this.cb.onBanner(`🎤 遊行車隊突然停在店家前！有人拿麥克風大喊：「他們不支持我們！」`, 'bad');
          this.cb.onAddFloat(p.gx, p.gy - 0.5, '🎤「他們不支持我們！！」', '#e11d48');
        }
      } else if (p.phase === 'callout') {
        p.phaseTimer -= dt;
        if (p.phaseTimer <= 1.8 && !p.postedCallout) {
          p.postedCallout = true;
          p.phase = 'swarming';
          p.phaseTimer = 5.5;
          // Crowd surges toward the storefront to take photos & post on Threads!
          const leader = sups[0];
          if (leader) {
            if (leader.deeds) leader.deeds.unshift('🎤 遊行突然停下，拿麥克風公審路邊店家並號召拍照上傳脆！');
            this.cb.onThreadsPost(leader, 'fanatic',
              `各位快看這家店！！我們${p.fac.name}遊行經過居然不出來搖旗，他們不支持我們！！大家快湧上去拍照發脆抵制！！📸🔥`,
              { tag: '📸 遊行公審店家', metaBoost: true, special: true }
            );
          }
        }
      } else if (p.phase === 'swarming') {
        p.phaseTimer -= dt;
        // All supporters rush toward the north sidewalk storefront & snap camera flashes!
        const shopX = p.gx + 0.5, shopY = p.gy - 2.2;
        sups.forEach((s, idx) => {
          const ang = (idx / Math.max(1, sups.length)) * Math.PI;
          const tx = shopX + Math.cos(ang) * 1.4;
          const ty = shopY + Math.sin(ang) * 0.9;
          const nx = s.gx + (tx - s.gx) * Math.min(1, dt * 4.5);
          const ny = s.gy + (ty - s.gy) * Math.min(1, dt * 4.5);
          if (!this.cb.isWalkable || this.cb.isWalkable(nx, s.gy)) s.gx = nx;
          if (!this.cb.isWalkable || this.cb.isWalkable(s.gx, ny)) s.gy = ny;
          s.phoneState = 'text';
          s.phoneTimer = 2.0;
          if (Math.random() < dt * 2.2) {
            this.flashEffects.push({ gx: s.gx, gy: s.gy, life: 0.22 });
            if (Math.random() < 0.35) this.cb.onAddFloat(s.gx, s.gy, '📸 拍到了！發脆！', '#e11d48');
          }
        });
        if (p.phaseTimer <= 0) {
          p.phase = 'leaving';
        }
      } else if (p.phase === 'leaving') {
        p.gx += 3.2 * dt;
        if (p.gx > 76) {
          // End parade & release supporters back to normal walking
          for (const s of sups) {
            s.inParade = false;
            if (s.origShirt) s.shirt = s.origShirt;
          }
          this.parade = null;
        }
      }
    }

    drawParade(ctx, V, cam) {
      // Camera shutter flashes when crowd swarms shop or crash site!
      for (const fl of this.flashEffects) {
        const fp = V.project(fl.gx, fl.gy, 1.0, cam);
        ctx.save();
        ctx.fillStyle = `rgba(255, 255, 255, ${fl.life * 4})`;
        ctx.beginPath(); ctx.arc(fp.x, fp.y - 10, 18, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Draw Weird Rogue Car during crash event!
      if (this.crashEvent) {
        const ce = this.crashEvent;
        const cp = V.project(ce.gx, ce.gy, 0.1, cam);
        ctx.save();
        ctx.translate(cp.x, cp.y);
        ctx.fillStyle = 'rgba(15,23,42,0.34)';
        ctx.beginPath(); ctx.ellipse(3, 3, 20, 11, 0, 0, Math.PI * 2); ctx.fill();
        // Weird neon-purple/hazard-striped voxel car!
        ctx.fillStyle = '#7c3aed'; ctx.fillRect(-16, -15, 32, 15);
        ctx.fillStyle = '#facc15'; ctx.fillRect(-14, -10, 28, 4);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(-10, -22, 20, 8);
        ctx.fillStyle = (Math.floor(Date.now() / 160) % 2 === 0) ? '#ef4444' : '#38bdf8';
        ctx.fillRect(-4, -26, 8, 4);
        if (ce.phase === 'crashed') {
          ctx.fillStyle = '#e11d48'; ctx.beginPath(); ctx.roundRect(-42, -46, 84, 18, 99); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('💥 怪車擦撞現場', 0, -33);
        }
        ctx.restore();
      }
      if (!this.parade) return;
      const p = this.parade;
      const pos = V.project(p.gx, p.gy, 0.1, cam);

      ctx.save();
      ctx.translate(pos.x, pos.y);
      // Big Shadow
      ctx.fillStyle = 'rgba(15,23,42,0.34)';
      ctx.beginPath(); ctx.ellipse(4, 4, 28, 15, 0, 0, Math.PI * 2); ctx.fill();

      // Voxel Campaign Parade Truck (Blue or Orange!)
      ctx.fillStyle = p.fac.dark; ctx.fillRect(-20, -22, 40, 22);
      ctx.fillStyle = p.fac.color; ctx.fillRect(-22, -24, 38, 20);
      ctx.fillStyle = p.fac.light; ctx.fillRect(-22, -28, 38, 6);
      // Giant Rooftop Megaphone Speaker + Flag!
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(-8, -38, 16, 10);
      ctx.fillStyle = '#0f172a'; ctx.fillRect(6, -37, 6, 8);
      ctx.fillStyle = p.fac.color; ctx.fillRect(-20, -48, 22, 12);

      // Speaker person holding microphone during callout!
      if (p.phase === 'callout' || p.phase === 'swarming') {
        ctx.fillStyle = '#fde2c8'; ctx.fillRect(-4, -52, 10, 10);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(6, -50, 5, 4); // Microphone!
      }

      // Floating Banner above truck
      ctx.fillStyle = p.fac.color;
      ctx.beginPath(); ctx.roundRect(-54, -68, 108, 19, 99); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10.5px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(p.phase === 'marching' ? "📣 It's the one!" : '🎤 他們不支持我們!', 0, -55);
      ctx.restore();
    }
  }

  root.DreamCity = root.DreamCity || {};
  root.DreamCity.CityEvents = CityEventManager;
})(typeof window !== 'undefined' ? window : globalThis);
