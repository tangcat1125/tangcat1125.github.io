/* ==========================================================================
   北北桃基 MERS 交通風險與 14 天趨勢預測地圖（民眾友善無數值 HUD 版）
   底層由真實 WGS84 座標、車次時間物理與首都圈交雜引擎驅動，前台全白話呈現
   ========================================================================== */
(function () {
  "use strict";

  var GEO = window.NORTH_TW_GEO;
  var MODEL = window.NORTH_TW_MODEL;
  var SVG_NS = "http://www.w3.org/2000/svg";

  var $ = function (id) { return document.getElementById(id); };
  function svgEl(tag, attrs, parent) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    }
    if (parent) parent.appendChild(el);
    return el;
  }
  function ptsToPath(pts, close) {
    return pts.map(function (pt, idx) {
      var p = MODEL.project(pt[0], pt[1]);
      return (idx === 0 ? "M" : "L") + p.x.toFixed(1) + "," + p.y.toFixed(1);
    }).join(" ") + (close ? " Z" : "");
  }

  /* 民眾情境預設（背後對應真實物理與疾管署通報參數） */
  var SCENARIOS = {
    cdc_now: {
      pi: 0.0012, pax: 120, entry: 0.80, delay: 1, absenceLag: 2, taxi: 0.45, second: ""
    },
    hidden_entry: {
      pi: 0.0095, pax: 180, entry: 0.80, delay: 3, absenceLag: 4, taxi: 0.55, second: ""
    },
    peak_stress: {
      pi: 0.0180, pax: 240, entry: 0.85, delay: 5, absenceLag: 7, taxi: 0.70, second: ""
    }
  };

  var LEVEL_META = {
    low: {
      label: "安心常態",
      pill: "目前安心常態・維持日常衛生",
      color: "#2ecc71",
      advice: {
        taoyuan: "機場門戶維持正常檢疫與日常防護即可，返國民眾請自我留意身體狀況。",
        newtaipei: "跨市通勤如常運作，搭乘大眾運輸建議保持手部清潔。",
        taipei: "生活圈維持低風險，進出醫療院所可配戴口罩。",
        keelung: "通勤往返維持日常狀態，無須過度擔憂。"
      }
    },
    med: {
      label: "留意觀察",
      pill: "留意觀察・建議配戴口罩與留意症狀",
      color: "#f5b921",
      advice: {
        taoyuan: "機場與林口就醫動線交會，建議往返機場及醫療院所全程配戴口罩。",
        newtaipei: "板橋與跨市通勤轉乘人流較密集，建議尖峰時段配戴口罩並錯峰出行。",
        taipei: "北車與多線捷運交雜度高，建議密閉車廂內配戴口罩、有不適儘速就醫。",
        keelung: "往返雙北通勤族群請多留意自身呼吸道症狀。"
      }
    },
    high: {
      label: "高度警戒",
      pill: "高度警戒・建議減少尖峰移動並加強防護",
      color: "#ef4444",
      advice: {
        taoyuan: "入境門戶與醫院動線壓力較高，建議減少非必要出入醫院並主動通報旅遊史。",
        newtaipei: "多線跨市轉乘交雜，建議改採錯峰或居家辦公，搭車務必戴緊口罩。",
        taipei: "首都核心交雜擴散風險升高，建議避免擁擠場所，出現發燒咳嗽立刻就醫並告知旅遊史。",
        keelung: "跨市通勤接觸機會增加，建議配戴口罩並密切留意疾管署最新公告。"
      }
    }
  };

  /* 狀態（正式日期以疾管署公告日 2026-12-19 與系統今日 2026-12-24 錨定） */
  var TODAY_ISO = "2026-12-24";
  var CDC_ALERT_ISO = GEO.OFFICIAL_SOURCES.cdc.bulletinDate; // "2026-12-19"
  var activeAnchor = "cdc"; // "cdc" (12/19–1/1) 或 "today" (12/24–1/6)
  var activeScenario = "cdc_now";
  var currentDay = 6; // 12/19 起算第 6 天即為 2026/12/24 今日
  var isPlaying = false;
  var playTimer = null;
  var selectedTrunkId = null;
  var lastPrediction = null;
  var particles = [];
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function buildParams() {
    var base = SCENARIOS[activeScenario] || SCENARIOS.cdc_now;
    var p = JSON.parse(JSON.stringify(MODEL.DEFAULT_PARAMS));
    Object.keys(base).forEach(function (k) { p[k] = base[k]; });

    /* 生活防護開關對應底層真實參數 */
    p.borderScreen = $("chkBorderScreen").checked ? 0.50 : 0.10;
    p.demandDrop = $("chkReduceCommute").checked ? 0.45 : 0;
    p.freqCut = 0; // 維持班次不造成擁擠反效果
    p.hospW = $("chkHospitalTocc").checked ? 0.35 : 0.90;
    p.report = $("chkSelfReport").checked ? 0.70 : 0.20;
    if ($("chkSelfReport").checked) {
      p.delay = Math.max(1, p.delay - 2);
    }
    return p;
  }

  /* ========================================================================
     建立乾淨的北台灣 WGS84 線狀地圖（無經緯度格線、無數字比例尺、無偏移 HUD）
     ======================================================================== */
  var svg = $("geoSvg");
  svg.setAttribute("viewBox", "0 0 " + MODEL.VIEW_W + " " + MODEL.VIEW_H);

  var layerGeo = svgEl("g", {}, svg);
  var layerFlights = svgEl("g", {}, svg);
  var layerTrunks = svgEl("g", {}, svg);
  var layerParticles = svgEl("g", {}, svg);
  var layerPlanes = svgEl("g", {}, svg);
  var layerCities = svgEl("g", {}, svg);
  var layerNodes = svgEl("g", {}, svg);

  /* 海岸線、縣市界、河川 */
  (function buildGeoBase() {
    var M = GEO.MAP_LINES;
    svgEl("path", { d: ptsToPath(M.borders.taipei, true), class: "border-poly" }, layerGeo);
    svgEl("path", { d: ptsToPath(M.borders.keelung, true), class: "border-poly" }, layerGeo);
    svgEl("path", { d: ptsToPath(M.borders.taoyuanNewTaipei, false), class: "border-line" }, layerGeo);
    svgEl("path", { d: ptsToPath(M.borders.taoyuanSouth, false), class: "border-line" }, layerGeo);
    svgEl("path", { d: ptsToPath(M.borders.newTaipeiEast, false), class: "border-line" }, layerGeo);
    M.rivers.forEach(function (rv) {
      svgEl("path", { d: ptsToPath(rv.pts, false), class: "river-line" }, layerGeo);
    });
    svgEl("path", { d: ptsToPath(M.coastline, false), class: "coast-line" }, layerGeo);
    svgEl("path", { d: ptsToPath(M.coastlineNorth, false), class: "coast-line" }, layerGeo);
  })();

  /* 中國大陸直航／轉機抵台航線（飛往桃園機場與松山機場）與進場飛機動畫 */
  var flightPaths = {};
  var planes = [];
  (function buildChinaFlights() {
    var flights = GEO.CHINA_FLIGHTS || [];
    /* 航線來源區域標註（台灣海峽西北側） */
    var originPt = MODEL.project(25.295, 121.005);
    var lbl1 = svgEl("text", { x: originPt.x + 4, y: originPt.y, class: "flight-origin-lbl" }, layerFlights);
    lbl1.textContent = "✈ 兩岸往返班機（起降／轉機）";
    var lbl2 = svgEl("text", { x: originPt.x + 4, y: originPt.y + 14, class: "flight-sub-lbl" }, layerFlights);
    lbl2.textContent = "往返北京・上海・成都・廈門等樞紐（含烏魯木齊轉機）";

    flights.forEach(function (fl, idx) {
      /* 使用平滑二次貝茲折線串連航路點 */
      var pts = fl.waypoints.map(function (w) { return MODEL.project(w[0], w[1]); });
      var d = "M" + pts[0].x.toFixed(1) + "," + pts[0].y.toFixed(1);
      for (var i = 1; i < pts.length - 1; i++) {
        var xc = ((pts[i].x + pts[i + 1].x) / 2).toFixed(1);
        var yc = ((pts[i].y + pts[i + 1].y) / 2).toFixed(1);
        d += " Q" + pts[i].x.toFixed(1) + "," + pts[i].y.toFixed(1) + " " + xc + "," + yc;
      }
      var last = pts[pts.length - 1];
      d += " T" + last.x.toFixed(1) + "," + last.y.toFixed(1);

      var path = svgEl("path", { d: d, stroke: fl.color, class: "flight-path" }, layerFlights);
      path.addEventListener("click", function () { showFlightInfo(fl); });
      flightPaths[fl.id] = path;

      var totalLen = path.getTotalLength();
      /* 雙向起降：進場降落（dir: +1）與離場起飛（dir: -1）同時運行 */
      var pairCount = fl.targetAirport === "tpe" ? 2 : 1;
      for (var k = 0; k < pairCount * 2; k++) {
        var dir = k % 2 === 0 ? 1 : -1; // +1 降落入境（風險焦點）、-1 起飛離境
        var icon = svgEl("text", {
          class: "plane-icon",
          fill: dir === 1 ? "#e0f2fe" : "#94a3b8",
          opacity: dir === 1 ? "0.96" : "0.68"
        }, layerPlanes);
        icon.textContent = "✈";
        planes.push({
          flightId: fl.id,
          path: path,
          el: icon,
          len: totalLen,
          dir: dir,
          pos: ((idx * 0.23 + k * (1 / (pairCount * 2))) % 1) * totalLen,
          speed: (dir === 1 ? 34 : 38) + (fl.dailyFlights * 0.42)
        });
      }
    });
  })();

  /* 交通幹線與雙向對流光點（每條線皆同時有去程＋返程雙向流動） */
  var trunkPaths = {};
  var trunkHalos = {};
  GEO.TRUNK_LINES.forEach(function (t, idx) {
    var d = ptsToPath(t.waypoints, false);
    var halo = svgEl("path", { d: d, stroke: t.color, "stroke-width": 7, class: "trunk-halo" }, layerTrunks);
    var path = svgEl("path", {
      d: d, stroke: t.color, "stroke-width": t.kind === "dose" ? 3 : 2.3, class: "trunk-path"
    }, layerTrunks);
    if (t.category === "medical") path.setAttribute("stroke-dasharray", "6 4");
    path.addEventListener("click", function () { showTrunkInfo(t); });
    trunkPaths[t.id] = path;
    trunkHalos[t.id] = halo;

    var totalLen = path.getTotalLength();
    /* 建立 4 個粒子：2 個去程（dir: +1）、2 個返程（dir: -1），呈現真實雙向對流 */
    for (var k = 0; k < 4; k++) {
      var dir = k % 2 === 0 ? 1 : -1;
      var dot = svgEl("circle", {
        r: dir === 1 ? 2.8 : 2.5,
        fill: dir === 1 ? "#ffffff" : "#bae6fd",
        stroke: t.color,
        "stroke-width": 1.4,
        opacity: 0.92
      }, layerParticles);
      particles.push({
        trunkId: t.id,
        path: path,
        el: dot,
        len: totalLen,
        dir: dir,
        pos: ((idx * 0.17 + k * 0.25) % 1) * totalLen,
        speed: 18 + t.avgSpeedKmh * 0.34
      });
    }
  });

  /* 四市柔和光暈與簡潔地名（不放任何數字） */
  var cityEls = {};
  GEO.CITIES.forEach(function (c) {
    var p = MODEL.project(c.lat, c.lon);
    var g = svgEl("g", { class: "city-anchor", transform: "translate(" + p.x.toFixed(1) + "," + p.y.toFixed(1) + ")" }, layerCities);
    var glow = svgEl("circle", { r: 28, class: "city-glow", fill: LEVEL_META.low.color }, g);
    var ring = svgEl("circle", { r: 16, class: "city-ring", stroke: LEVEL_META.low.color }, g);
    var pill = svgEl("rect", { x: -34, y: -36, width: 68, height: 22, class: "city-pill", stroke: LEVEL_META.low.color }, g);
    var nm = svgEl("text", { x: 0, y: -21, "text-anchor": "middle", class: "city-name" }, g);
    nm.textContent = c.name.replace("市", "");
    g.addEventListener("click", function () { showCityInfo(c); });
    cityEls[c.id] = { glow: glow, ring: ring, pill: pill };
  });

  /* 主要機場、車站與醫療節點（精簡清楚，不造成視覺負擔） */
  var shownNodeIds = ["tpe", "tsa", "linkouHosp", "thsrTao", "banqiao", "tpeMain", "nangang", "keelungSt", "hosp"];
  var labelOffsets = {
    tpe: [-7, -10, "end"],
    tsa: [8, -6, "start"],
    linkouHosp: [-8, -8, "end"],
    thsrTao: [-8, 12, "end"],
    banqiao: [-9, 12, "end"],
    tpeMain: [9, -8, "start"],
    nangang: [8, 4, "start"],
    keelungSt: [8, -8, "start"],
    hosp: [9, 12, "start"]
  };
  var nodeEls = {};
  GEO.NODES.forEach(function (nd) {
    if (shownNodeIds.indexOf(nd.id) === -1) return;
    var p = MODEL.project(nd.lat, nd.lon);
    var g = svgEl("g", { class: "node-g", transform: "translate(" + p.x.toFixed(1) + "," + p.y.toFixed(1) + ")" }, layerNodes);
    var col = nd.type === "air" ? "#fb923c" : nd.type === "hosp" ? "#f472b6" : "#38bdf8";
    if (nd.type === "air") {
      svgEl("rect", { x: -4.5, y: -4.5, width: 9, height: 9, transform: "rotate(45)", class: "node-dot", stroke: col }, g);
    } else {
      svgEl("circle", { r: 4, class: "node-dot", stroke: col }, g);
    }
    var off = labelOffsets[nd.id] || [8, 4, "start"];
    var lbl = svgEl("text", { x: off[0], y: off[1], "text-anchor": off[2], class: "node-lbl" }, g);
    lbl.textContent = nd.name.replace(" A18", "").replace(" A8", "");
    g.addEventListener("click", function () { showNodeInfo(nd); });
    nodeEls[nd.id] = g;
  });

  /* 雙向對流粒子＋中國抵台進場飛機動畫 */
  var lastTs = 0;
  function tick(ts) {
    var dt = Math.min(50, ts - lastTs || 16) / 1000;
    lastTs = ts;
    var speedScale = $("chkReduceCommute").checked ? 0.65 : 1.0;
    particles.forEach(function (pt) {
      pt.pos = (pt.pos + pt.dir * pt.speed * speedScale * dt) % pt.len;
      if (pt.pos < 0) pt.pos += pt.len;
      var coord = pt.path.getPointAtLength(pt.pos);
      pt.el.setAttribute("cx", coord.x.toFixed(1));
      pt.el.setAttribute("cy", coord.y.toFixed(1));
    });
    planes.forEach(function (pl) {
      pl.pos = (pl.pos + pl.dir * pl.speed * dt) % pl.len;
      if (pl.pos < 0) pl.pos += pl.len;
      var p1 = pl.path.getPointAtLength(pl.pos);
      var aheadPos = pl.dir === 1 ? Math.min(pl.len, pl.pos + 2) : Math.max(0, pl.pos - 2);
      var p2 = pl.path.getPointAtLength(aheadPos);
      var deg = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
      pl.el.setAttribute("transform", "translate(" + p1.x.toFixed(1) + "," + p1.y.toFixed(1) + ") rotate(" + deg.toFixed(1) + ")");
    });
    if (!reducedMotion) requestAnimationFrame(tick);
  }

  /* ========================================================================
     白話互動提示
     ======================================================================== */
  function showFlightInfo(fl) {
    Object.keys(flightPaths).forEach(function (id) {
      flightPaths[id].classList.toggle("sel", id === fl.id);
    });
    var dayObj = lastPrediction.days[currentDay - 1];
    var fs = dayObj.flights.filter(function (x) { return x.id === fl.id; })[0];
    var meta = LEVEL_META[fs ? fs.level : "low"];
    $("mapCaption").innerHTML = "<b>" + fl.name + "（境外風險：" + meta.label + "）</b>：來源包含 " +
      fl.originLabel + "。" + fl.desc;
  }
  function showTrunkInfo(t) {
    selectedTrunkId = t.id;
    Object.keys(trunkPaths).forEach(function (id) {
      trunkPaths[id].classList.toggle("sel", id === t.id);
    });
    var dayObj = lastPrediction.days[currentDay - 1];
    var ts = dayObj.trunks.filter(function (x) { return x.id === t.id; })[0];
    var meta = LEVEL_META[ts ? ts.level : "low"];
    var cityNames = t.cities.map(function (cid) {
      var c = GEO.CITIES.filter(function (x) { return x.id === cid; })[0];
      return c ? c.name.replace("市", "") : cid;
    }).join(" ↔ ");
    var tip = ts && ts.level === "high"
      ? "目前雙向往返（進城與返家）接觸風險偏高，建議錯峰搭車並全程配戴口罩。"
      : ts && ts.level === "med"
        ? "雙向通勤與跨市轉乘人流交會，去程與返程皆建議配戴口罩並留意手部清潔。"
        : "目前雙向往返維持常態低風險，保持日常個人衛生即可。";
    $("mapCaption").innerHTML = "<b>" + t.name + "（" + cityNames + "・雙向狀態：" + meta.label + "）</b>：" + tip;
  }

  function showNodeInfo(nd) {
    Object.keys(nodeEls).forEach(function (id) {
      nodeEls[id].classList.toggle("sel", id === nd.id);
    });
    $("mapCaption").innerHTML = "<b>" + nd.name + "</b>：" + nd.role;
  }

  function showCityInfo(c) {
    var dayObj = lastPrediction.days[currentDay - 1];
    var cs = dayObj.cities.filter(function (x) { return x.id === c.id; })[0];
    var meta = LEVEL_META[cs.level];
    $("mapCaption").innerHTML = "<b>" + c.name + "（" + meta.label + "）</b>：" + meta.advice[c.id];
  }

  /* ========================================================================
     主渲染：更新 14 天預測條、地圖光暈與右側白話卡片
     ======================================================================== */
  function phaseDescription(day) {
    if (day <= 3) return { title: "入境觀察初期", sub: "潛伏期剛開始，以機場檢疫與返國留意為主" };
    if (day <= 8) return { title: "潛伏發病高峰期", sub: "疾管署提醒此階段最容易出現發燒、咳嗽症狀" };
    return { title: "自主觀察後段", sub: "持續留意至滿兩週，無症狀即可安心" };
  }

  function render() {
    var params = buildParams();
    var startIso = activeAnchor === "cdc" ? CDC_ALERT_ISO : TODAY_ISO;
    lastPrediction = MODEL.predict14Days(params, startIso, TODAY_ISO);
    var dayObj = lastPrediction.days[currentDay - 1];
    var overallMeta = LEVEL_META[dayObj.overall];

    /* 1. 頂部安心燈號 */
    var pill = $("statusPill");
    pill.className = "pill " + dayObj.overall;
    $("statusDot").style.background = overallMeta.color;
    $("statusDot").style.color = overallMeta.color;
    $("statusText").textContent = overallMeta.pill;

    /* 2. 更新正式日期時間軸與交通部當日車流標籤 */
    var badgeSuffix = dayObj.isToday
      ? "・今日"
      : dayObj.isCdcBulletin
        ? "・疾管署公告日"
        : dayObj.specialTag ? ("・" + dayObj.specialTag) : "";
    $("dayLabel").textContent = dayObj.fullDateZh + "（週" + dayObj.weekdayZh + badgeSuffix + "）";
    $("phaseLabel").textContent = "交通部基準：" + dayObj.motcLabel + "｜" + phaseDescription(currentDay).title;
    $("daySlider").value = currentDay;

    $("dayBars").innerHTML = lastPrediction.days.map(function (d) {
      var col = LEVEL_META[d.overall].color;
      var h = Math.round(28 + d.avgScore * 72);
      var tip = d.fullDateZh + "（週" + d.weekdayZh + "）" + d.motcLabel + (d.specialTag ? "・" + d.specialTag : "");
      return '<div class="dayBar' + (d.day === currentDay ? " active" : "") +
        '" data-day="' + d.day + '" style="height:' + h + '%;background:' + col + '" title="' + tip + '"></div>';
    }).join("");

    $("dayDates").innerHTML = lastPrediction.days.map(function (d) {
      var cls = d.isToday ? "today" : d.specialTag ? "special" : "";
      var txt = d.isToday ? "今日" : d.shortDate;
      return '<span class="' + cls + '">' + txt + '</span>';
    }).join("");

    Array.prototype.forEach.call(document.querySelectorAll(".dayBar"), function (bar) {
      bar.onclick = function () {
        stopPlay();
        currentDay = +bar.dataset.day;
        render();
      };
    });

    /* 2.5 更新中國抵台航線與飛機之當日境外風險顏色 */
    var flightRiskMap = {};
    (dayObj.flights || []).forEach(function (fs) {
      flightRiskMap[fs.id] = fs;
      var fPath = flightPaths[fs.id];
      if (!fPath) return;
      var col = fs.level === "high" ? LEVEL_META.high.color : fs.level === "med" ? LEVEL_META.med.color : "#38bdf8";
      fPath.setAttribute("stroke", col);
      fPath.setAttribute("opacity", fs.level === "low" ? "0.62" : "0.95");
    });
    planes.forEach(function (pl) {
      if (pl.dir !== 1) return; // 起飛離境班機維持柔和灰藍，降落入境班機依境外風險變色
      var fs = flightRiskMap[pl.flightId];
      if (!fs) return;
      var col = fs.level === "high" ? "#fecaca" : fs.level === "med" ? "#fef08a" : "#e0f2fe";
      pl.el.setAttribute("fill", col);
    });

    /* 3. 更新地圖 10 條交通幹線之當日雙向風險顏色與光暈 */
    var trunkRiskMap = {};
    dayObj.trunks.forEach(function (ts) {
      trunkRiskMap[ts.id] = ts;
      var path = trunkPaths[ts.id];
      var halo = trunkHalos[ts.id];
      var tObj = GEO.TRUNK_LINES.filter(function (x) { return x.id === ts.id; })[0];
      var riskCol = ts.level === "high" ? LEVEL_META.high.color : ts.level === "med" ? LEVEL_META.med.color : tObj.color;
      var haloCol = LEVEL_META[ts.level].color;
      var w = ts.level === "high" ? 4.2 : ts.level === "med" ? 3.2 : (tObj.kind === "dose" ? 2.6 : 2.1);
      path.setAttribute("stroke", riskCol);
      path.setAttribute("stroke-width", w.toFixed(1));
      halo.setAttribute("stroke", haloCol);
      halo.setAttribute("stroke-width", (w + (ts.level === "low" ? 4 : 8)).toFixed(1));
      halo.setAttribute("opacity", ts.level === "high" ? "0.38" : ts.level === "med" ? "0.28" : "0.12");
    });

    particles.forEach(function (pt) {
      var ts = trunkRiskMap[pt.trunkId];
      if (!ts) return;
      var col = LEVEL_META[ts.level].color;
      pt.el.setAttribute("stroke", ts.level === "low" ? "#38bdf8" : col);
    });

    /* 4. 更新地圖四市光暈顏色與脈動大小 */
    dayObj.cities.forEach(function (cs) {
      var el = cityEls[cs.id];
      var col = LEVEL_META[cs.level].color;
      var rGlow = 24 + cs.score * 26;
      var rRing = 14 + cs.score * 10;
      el.glow.setAttribute("fill", col);
      el.glow.setAttribute("r", rGlow.toFixed(1));
      el.ring.setAttribute("stroke", col);
      el.ring.setAttribute("r", rRing.toFixed(1));
      el.pill.setAttribute("stroke", col);
    });

    /* 4. 更新右側四市白話生活卡片 */
    $("cityList").innerHTML = dayObj.cities.map(function (cs) {
      var meta = LEVEL_META[cs.level];
      return '<div class="cityItem" data-city="' + cs.id + '">' +
        '<div class="cityItemTop"><b>' + cs.name + '生活圈</b>' +
        '<span class="lampTag ' + cs.level + '">' + meta.label + '</span></div>' +
        '<p>' + meta.advice[cs.id] + '</p></div>';
    }).join("");

    Array.prototype.forEach.call(document.querySelectorAll(".cityItem"), function (card) {
      card.onclick = function () {
        var c = GEO.CITIES.filter(function (x) { return x.id === card.dataset.city; })[0];
        if (c) showCityInfo(c);
      };
    });
  }

  /* 播放／暫停 14 天預測 */
  function stopPlay() {
    isPlaying = false;
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    $("btnPlay").textContent = "▶ 播放預測";
  }

  $("btnPlay").onclick = function () {
    if (isPlaying) {
      stopPlay();
      return;
    }
    isPlaying = true;
    $("btnPlay").textContent = "⏸ 暫停預測";
    playTimer = setInterval(function () {
      currentDay = (currentDay % 14) + 1;
      render();
    }, 650);
  };

  $("daySlider").addEventListener("input", function () {
    stopPlay();
    currentDay = +$("daySlider").value;
    render();
  });

  Array.prototype.forEach.call(document.querySelectorAll(".scBtn"), function (btn) {
    btn.onclick = function () {
      Array.prototype.forEach.call(document.querySelectorAll(".scBtn"), function (b) { b.classList.remove("on"); });
      btn.classList.add("on");
      activeScenario = btn.dataset.sc;
      render();
    };
  });

  ["chkBorderScreen", "chkReduceCommute", "chkHospitalTocc", "chkSelfReport"].forEach(function (id) {
    $(id).addEventListener("change", render);
  });

  Array.prototype.forEach.call(document.querySelectorAll("#anchorRow button"), function (btn) {
    btn.onclick = function () {
      stopPlay();
      Array.prototype.forEach.call(document.querySelectorAll("#anchorRow button"), function (b) { b.classList.remove("on"); });
      btn.classList.add("on");
      activeAnchor = btn.dataset.anchor;
      /* 切換起始基準日時，預設先落在「今日 2026/12/24」 */
      currentDay = activeAnchor === "cdc" ? 6 : 1;
      render();
    };
  });

  render();
  if (!reducedMotion) requestAnimationFrame(tick);
})();
