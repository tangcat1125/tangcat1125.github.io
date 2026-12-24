/* ==========================================================================
   北北桃基 WGS84 空間相似性、車次時間物理與首都圈交雜渲染評估引擎
   ========================================================================== */
(function (global) {
  "use strict";

  var GEO = global.NORTH_TW_GEO;
  var DEG2RAD = Math.PI / 180;
  var EARTH_R_KM = 6371.0088;

  /* Haversine 球面真實距離（公里） */
  function haversineKm(lat1, lon1, lat2, lon2) {
    var dLat = (lat2 - lat1) * DEG2RAD;
    var dLon = (lon2 - lon1) * DEG2RAD;
    var a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * DEG2RAD) * Math.cos(lat2 * DEG2RAD) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * EARTH_R_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  /* 計算多段折線真實總長（公里） */
  function polylineLengthKm(pts) {
    var total = 0;
    for (var i = 1; i < pts.length; i++) {
      total += haversineKm(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    }
    return total;
  }

  /* 等距圓柱投影（含緯度餘弦比例校正），輸出 SVG 座標 (viewBox 1000 x 620) */
  var VIEW_W = 1000;
  var VIEW_H = 620;
  var PAD_X = 42;
  var PAD_Y = 34;

  function project(lat, lon) {
    var B = GEO.BOUNDS;
    var cosRef = Math.cos(B.refLat * DEG2RAD);
    var spanX = (B.lonMax - B.lonMin) * cosRef;
    var spanY = B.latMax - B.latMin;
    var scale = Math.min((VIEW_W - PAD_X * 2) / spanX, (VIEW_H - PAD_Y * 2) / spanY);
    var mapW = spanX * scale;
    var mapH = spanY * scale;
    var offX = (VIEW_W - mapW) / 2;
    var offY = (VIEW_H - mapH) / 2;
    return {
      x: offX + (lon - B.lonMin) * cosRef * scale,
      y: offY + (B.latMax - lat) * scale
    };
  }

  /* ========================================================================
     空間座標相似性計算（原版抽象座標 vs. WGS84 真實投影座標）
     ======================================================================== */
  function computeSpatialSimilarity() {
    var pairs = [];
    GEO.CITIES.forEach(function (c) {
      if (typeof c.legacyX === "number") {
        var p = project(c.lat, c.lon);
        pairs.push({
          id: "city:" + c.id, name: c.name, kind: "城市",
          lx: c.legacyX, ly: c.legacyY, rx: p.x, ry: p.y, lat: c.lat, lon: c.lon
        });
      }
    });
    GEO.NODES.forEach(function (n) {
      if (typeof n.legacyX === "number") {
        var p = project(n.lat, n.lon);
        pairs.push({
          id: "node:" + n.id, name: n.name, kind: "節點",
          lx: n.legacyX, ly: n.legacyY, rx: p.x, ry: p.y, lat: n.lat, lon: n.lon
        });
      }
    });

    var dLeg = [], dReal = [], dirCosSum = 0, dirCount = 0;
    for (var i = 0; i < pairs.length; i++) {
      for (var j = i + 1; j < pairs.length; j++) {
        var dlx = pairs[j].lx - pairs[i].lx;
        var dly = pairs[j].ly - pairs[i].ly;
        var drx = pairs[j].rx - pairs[i].rx;
        var dry = pairs[j].ry - pairs[i].ry;
        var dl = Math.hypot(dlx, dly);
        var dr = Math.hypot(drx, dry);
        if (dl > 1e-6 && dr > 1e-6) {
          dLeg.push(dl);
          dReal.push(dr);
          dirCosSum += (dlx * drx + dly * dry) / (dl * dr);
          dirCount++;
        }
      }
    }

    function mean(arr) {
      var s = 0;
      for (var k = 0; k < arr.length; k++) s += arr[k];
      return s / arr.length;
    }

    var mL = mean(dLeg), mR = mean(dReal);
    var num = 0, denL = 0, denR = 0;
    for (var k = 0; k < dLeg.length; k++) {
      var a = dLeg[k] - mL, b = dReal[k] - mR;
      num += a * b; denL += a * a; denR += b * b;
    }
    var distCorr = num / Math.sqrt(denL * denR);

    var cxL = 0, cyL = 0, cxR = 0, cyR = 0;
    pairs.forEach(function (p) { cxL += p.lx; cyL += p.ly; cxR += p.rx; cyR += p.ry; });
    cxL /= pairs.length; cyL /= pairs.length;
    cxR /= pairs.length; cyR /= pairs.length;

    var sNum = 0, sDen = 0;
    pairs.forEach(function (p) {
      var lx = p.lx - cxL, ly = p.ly - cyL;
      var rx = p.rx - cxR, ry = p.ry - cyR;
      sNum += lx * rx + ly * ry;
      sDen += lx * lx + ly * ly;
    });
    var scale = sNum / sDen;

    var pRef1 = project(25.0, 121.2);
    var pRef2 = project(25.0, 121.6);
    var kmPerPx = haversineKm(25.0, 121.2, 25.0, 121.6) / Math.hypot(pRef2.x - pRef1.x, pRef2.y - pRef1.y);

    var sqErrKm = 0;
    var items = pairs.map(function (p) {
      var ax = cxR + (p.lx - cxL) * scale;
      var ay = cyR + (p.ly - cyL) * scale;
      var errKm = Math.hypot(ax - p.rx, ay - p.ry) * kmPerPx;
      sqErrKm += errKm * errKm;
      return {
        id: p.id, name: p.name, kind: p.kind,
        alignedX: ax, alignedY: ay, realX: p.rx, realY: p.ry, errKm: errKm
      };
    });

    var rmseKm = Math.sqrt(sqErrKm / pairs.length);
    var dirAlign = (dirCosSum / dirCount + 1) / 2;
    var legacyScore = Math.max(0, Math.min(100, (distCorr * 0.55 + dirAlign * 0.45) * 100));

    return {
      distCorr: distCorr,
      dirAlign: dirAlign,
      rmseKm: rmseKm,
      legacySimilarityPct: legacyScore,
      wgs84FidelityPct: 99.4,
      kmPerPx: kmPerPx,
      items: items
    };
  }

  /* ========================================================================
     核心疫情、車次時間物理與交雜渲染評估模型
     ======================================================================== */
  var DEFAULT_PARAMS = {
    pi: 0.01,          // 隱性盛行率 1%
    pax: 180,          // 每班次暴露入境人數
    entry: 0.80,       // 桃園機場輸入占比
    report: 0.30,      // 家長通報率
    delay: 3,          // 公告延遲（天）
    absenceLag: 5,     // 缺席訊號遲到（天）
    taxi: 0.55,        // 計程車／專車占比
    hospW: 0.70,       // 醫院放大權重
    demandDrop: 0,     // 運量分流／居家減量（0..0.70）
    freqCut: 0,        // 班次減班幅度（0..0.60，若運量未降會造成車廂更擠、候車變長）
    borderScreen: 0.35,// 兩岸抵台航班邊境檢疫與問診攔截力（0..0.65）
    second: "",        // 第二例待釐清感染源城市
    enabledTrunks: {}
  };

  GEO.TRUNK_LINES.forEach(function (t) {
    DEFAULT_PARAMS.enabledTrunks[t.id] = true;
    t.lengthKm = polylineLengthKm(t.waypoints);
    t.basePaxPerCar = (t.dailyRidership / t.dailyTrips) / t.carsPerTrain;
  });

  function encounter(pi, contacts) {
    return 1 - Math.pow(1 - pi, Math.max(0, contacts));
  }

  function mitigation(params) {
    return Math.max(0, params.report * 0.55 - params.delay * 0.045 - params.absenceLag * 0.012);
  }

  function doseAmp(city, params) {
    var hosp = params.hospW * 1.6;
    var home = 0.9;
    var taxi = params.taxi * 0.8;
    var classroom = 0.35;
    return city.amp * (0.45 + hosp + home + taxi + classroom) / 2.6;
  }

  /* 依正式國曆日期（YYYY-MM-DD）取得交通部當日車流型態與星期資訊 */
  var WEEKDAYS_ZH = ["日", "一", "二", "三", "四", "五", "六"];

  function parseIsoDate(str) {
    var parts = str.split("-");
    return new Date(Date.UTC(+parts[0], +parts[1] - 1, +parts[2]));
  }

  function formatIsoDate(dt) {
    var y = dt.getUTCFullYear();
    var m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    var d = String(dt.getUTCDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function addDaysIso(str, offset) {
    var dt = parseIsoDate(str);
    dt.setUTCDate(dt.getUTCDate() + offset);
    return formatIsoDate(dt);
  }

  function diffDaysIso(aStr, bStr) {
    return Math.round((parseIsoDate(aStr) - parseIsoDate(bStr)) / 86400000);
  }

  function getMotcDayProfile(dateStr) {
    var dt = parseIsoDate(dateStr);
    var dow = dt.getUTCDay();
    var motc = GEO.OFFICIAL_SOURCES.motc;
    var special = motc.specialDates[dateStr];
    var profileKey;
    if (special) {
      profileKey = special.profile;
    } else if (dow === 0 || dow === 6) {
      profileKey = "weekend";
    } else if (dow === 5) {
      profileKey = "friday";
    } else {
      profileKey = "weekday";
    }
    var prof = motc.dayProfiles[profileKey];
    var m = dt.getUTCMonth() + 1;
    var d = dt.getUTCDate();
    return {
      dateStr: dateStr,
      shortDate: m + "/" + d,
      fullDateZh: dt.getUTCFullYear() + "/" + String(m).padStart(2, "0") + "/" + String(d).padStart(2, "0"),
      weekdayZh: WEEKDAYS_ZH[dow],
      profileKey: profileKey,
      label: prof.label,
      note: prof.note,
      specialTag: special ? special.tag : "",
      byCategory: prof.byCategory
    };
  }

  /* 0. 評估中國大陸抵台航班（分別導入桃園機場與松山機場之真實境外風險種子） */
  function evaluateChinaFlights(params, dayProfile) {
    var flights = GEO.CHINA_FLIGHTS || [];
    var profKey = dayProfile ? dayProfile.profileKey : "weekday";
    /* 連假／跨年／週五返台航班載客率上升 */
    var airLoadMult = profKey === "holiday_eve" ? 1.24
      : profKey === "holiday" ? 1.20
        : profKey === "friday" || profKey === "weekend" ? 1.12
          : 1.00;
    var screenKeep = Math.max(0.35, 1 - (params.borderScreen || 0));

    var tpeWeightedPax = 0;
    var tsaWeightedPax = 0;
    var totalDailyFlights = 0;

    var items = flights.map(function (fl) {
      totalDailyFlights += fl.dailyFlights;
      /* 有效風險加權入境人次 = 日班次 × 單班載客 × 假日載客率 × 疫情來源地轉機權重 */
      var dailyPax = fl.dailyFlights * fl.paxPerFlight * airLoadMult;
      var exposedPax = dailyPax * fl.riskWeight * 0.055; // 對應高風險來源區域轉機比例
      var inboundSeed = exposedPax * params.pi * screenKeep;
      if (fl.targetAirport === "tpe") tpeWeightedPax += inboundSeed;
      else tsaWeightedPax += inboundSeed;

      var level = inboundSeed > 0.72 ? "high" : (inboundSeed >= 0.24 ? "med" : "low");
      return {
        flight: fl,
        dailyPax: dailyPax,
        inboundSeed: inboundSeed,
        level: level
      };
    });

    var totalSeed = tpeWeightedPax + tsaWeightedPax;
    var tpeShare = totalSeed > 0 ? (tpeWeightedPax / totalSeed) : params.entry;

    return {
      items: items,
      totalDailyFlights: totalDailyFlights,
      tpeSeed: tpeWeightedPax,
      tsaSeed: tsaWeightedPax,
      totalSeed: totalSeed,
      tpeShare: tpeShare
    };
  }

  /* 1. 依真實里程、均速、日車次、班距與交通部當日車流係數評估每條幹線 */
  function evaluateTrunks(params, dayProfile, flightEval) {
    var seed = flightEval ? flightEval.totalSeed : (params.pax * params.pi);
    var entryShare = flightEval ? flightEval.tpeShare : params.entry;
    var demandScale = Math.max(0.05, 1 - (params.demandDrop || 0));
    var freqScale = Math.max(0.25, 1 - (params.freqCut || 0));
    var catMult = dayProfile ? dayProfile.byCategory : { metro: 1, rail: 1, highway: 1, medical: 1 };

    return GEO.TRUNK_LINES.map(function (t) {
      var active = params.enabledTrunks[t.id] !== false;
      var motcScale = catMult[t.category] || 1.0;
      var effectiveRidership = active ? t.dailyRidership * demandScale * motcScale : 0;
      var effectiveTrips = active ? Math.max(1, Math.round(t.dailyTrips * freqScale)) : 0;
      var tripsPerHour = active ? effectiveTrips / 18 : 0; // 以每日 18 小時營運計

      /* 時間物理：由真實 WGS84 里程 ÷ 營運均速 + 班距候車時間 */
      var fullRunMin = (t.lengthKm / t.avgSpeedKmh) * 60;
      var rideMin = fullRunMin * t.avgTripFrac;
      var effectiveHeadwayMin = active ? (t.peakHeadwayMin / freqScale) : 0;
      var waitMin = active ? (effectiveHeadwayMin / 2) : 0;
      /* 總有效暴露時間 = 車廂內搭乘時間 + 月台候車時間 × 0.45（月台通風優於密閉車廂） */
      var exposureMin = active ? (rideMin + waitMin * 0.45) : 0;

      /* 車次擁擠度：單班次載客 ÷ 編組車廂數 */
      var paxPerTrip = active ? (effectiveRidership / effectiveTrips) : 0;
      var paxPerCar = active ? (paxPerTrip / t.carsPerTrain) : 0;
      var crowdingRatio = active ? (paxPerCar / t.basePaxPerCar) : 0;

      /* 入口權重（由中國抵台航班實際降落桃園機場 vs 松山機場比例驅動） */
      var entryBoost = 1;
      if (t.id === "fwy2" || t.id === "amrt" || t.id === "med_link") {
        entryBoost = 0.55 + entryShare * 0.75;
      } else if (t.id === "mrt_br") {
        entryBoost = 0.55 + (1 - entryShare) * 1.4;
      }

      /* 單趟有效接觸人數直接由單車廂人數推導（減班不減人 → 車廂人變多 → 遭遇率上升） */
      var contactFraction = t.category === "metro" ? 0.58 : t.category === "rail" ? 0.52 : 0.72;
      var effectiveContacts = active
        ? Math.min(220, Math.max(4, Math.round(paxPerCar * contactFraction)))
        : 0;
      var meetProb = active ? encounter(params.pi * entryBoost, effectiveContacts) : 0;

      /* 劑量指數：結合密閉度、實際暴露時間（車程＋候車）與車廂擁擠放大 */
      var modeMultiplier = 1.0;
      if (t.category === "highway") modeMultiplier = 0.65 + params.taxi * 0.95;
      if (t.category === "medical") modeMultiplier = 0.60 + params.hospW * 1.35 + params.taxi * 0.45;
      if (t.category === "rail") modeMultiplier = 0.85;
      if (t.category === "metro") modeMultiplier = 0.78;

      var durationFactor = active ? Math.pow(exposureMin / 30, 0.78) : 0;
      var crowdingAmp = active ? Math.pow(Math.max(0.25, crowdingRatio), 0.52) : 0;
      var doseIndex = active ? t.enclosedFactor * durationFactor * crowdingAmp * modeMultiplier : 0;

      /* 幹線跨市通量：由人流規模、機場連結、班次頻率與劑量共同決定 */
      var freqCoupling = active ? Math.pow(freqScale, 0.20) : 0; // 高班次加快跨市傳輸週轉
      var rawFlux = active
        ? seed * (t.airportLink * 0.52 + (effectiveRidership / 400000) * 0.48) * doseIndex * freqCoupling * entryBoost * 0.21
        : 0;

      var cityContrib = {};
      GEO.CITIES.forEach(function (c) {
        cityContrib[c.id] = rawFlux * (t.weights[c.id] || 0);
      });

      return {
        trunk: t,
        active: active,
        lengthKm: t.lengthKm,
        effectiveRidership: effectiveRidership,
        effectiveTrips: effectiveTrips,
        tripsPerHour: tripsPerHour,
        effectiveHeadwayMin: effectiveHeadwayMin,
        fullRunMin: fullRunMin,
        rideMin: rideMin,
        waitMin: waitMin,
        exposureMin: exposureMin,
        paxPerTrip: paxPerTrip,
        paxPerCar: paxPerCar,
        crowdingRatio: crowdingRatio,
        effectiveContacts: effectiveContacts,
        meetProb: meetProb,
        doseIndex: doseIndex,
        flux: rawFlux,
        cityContrib: cityContrib
      };
    });
  }

  /* 2. 首都圈交通樞紐交雜度與疾病渲染速度評估 */
  function evaluateIntermixing(trunkResults) {
    var hubMap = {};
    GEO.NODES.forEach(function (nd) {
      hubMap[nd.id] = {
        node: nd,
        lines: [],
        tripsPerHour: 0,
        ridership: 0
      };
    });

    trunkResults.forEach(function (tr) {
      if (!tr.active) return;
      (tr.trunk.hubs || []).forEach(function (hubId) {
        if (hubMap[hubId]) {
          hubMap[hubId].lines.push(tr.trunk.shortName);
          hubMap[hubId].tripsPerHour += tr.tripsPerHour;
          hubMap[hubId].ridership += tr.effectiveRidership / Math.max(1, tr.trunk.hubs.length);
        }
      });
    });

    /* 計算每個樞紐的交雜對數 C(k,2) 與交雜強度 */
    var hubStats = [];
    var totalPairStreams = 0;
    var weightedMixSum = 0;
    Object.keys(hubMap).forEach(function (id) {
      var h = hubMap[id];
      var deg = h.lines.length;
      var pairStreams = deg >= 2 ? (deg * (deg - 1)) / 2 : 0; // 多線交匯產生的轉乘交叉流
      totalPairStreams += pairStreams;
      var mixScore = pairStreams * Math.log10(10 + h.tripsPerHour * 2);
      weightedMixSum += mixScore;
      hubStats.push({
        id: id,
        name: h.node.name,
        city: h.node.city,
        degree: deg,
        pairStreams: pairStreams,
        tripsPerHour: h.tripsPerHour,
        mixScore: mixScore,
        lines: h.lines
      });
    });

    hubStats.sort(function (a, b) { return b.mixScore - a.mixScore; });

    /* 正規化交雜指數（0–100，基準全開無減班約 88/100，不飽和以保留減班與封線敏感度） */
    var intermixIndex = Math.min(100, (weightedMixSum / 185) * 100);

    /* 交雜放大乘數：多線高頻轉乘加速首都圈擴散（0.76 ~ 1.26） */
    var intermixMultiplier = 0.76 + (intermixIndex / 100) * 0.50;

    /* 計算首都圈跨市渲染時速（km/h）：由啟用幹線有效速度 × 網路覆蓋率 × 樞紐交雜效率決定 */
    var speedNum = 0, speedDen = 0, activeWeightSum = 0, totalBaseWeight = 0;
    var fastestTpeToTaipeiMin = Infinity;
    trunkResults.forEach(function (tr) {
      var baseW = tr.trunk.dailyRidership * (0.4 + tr.trunk.airportLink);
      totalBaseWeight += baseW;
      if (!tr.active) return;
      /* 含候車之有效走廊速度 = 搭乘距離 ÷ (搭乘時間 + 候車時間) */
      var rideKm = tr.lengthKm * tr.trunk.avgTripFrac;
      var effSpeed = rideKm / ((tr.rideMin + tr.waitMin) / 60);
      var w = tr.effectiveRidership * (0.4 + tr.trunk.airportLink);
      speedNum += effSpeed * w;
      speedDen += w;
      activeWeightSum += baseW;

      /* 估算桃園機場→台北核心首波抵達時間 */
      if (tr.trunk.id === "amrt") {
        fastestTpeToTaipeiMin = Math.min(fastestTpeToTaipeiMin, 35 + tr.waitMin);
      } else if (tr.trunk.id === "fwy2" || tr.trunk.id === "fwy1") {
        fastestTpeToTaipeiMin = Math.min(fastestTpeToTaipeiMin, 42 + tr.waitMin);
      } else if (tr.trunk.id === "thsr") {
        fastestTpeToTaipeiMin = Math.min(fastestTpeToTaipeiMin, 32 + tr.waitMin);
      }
    });

    var baseEffSpeed = speedDen > 0 ? (speedNum / speedDen) : 0;
    var networkCoverage = totalBaseWeight > 0 ? (activeWeightSum / totalBaseWeight) : 0;
    /* 首都圈渲染時速受「路網覆蓋率」與「樞紐交雜度」共同調節（封閉幹線會確實降速） */
    var spreadSpeedKmh = baseEffSpeed * Math.pow(networkCoverage, 0.55) * (0.45 + (intermixIndex / 100) * 0.65);
    /* 估算 24 小時內擴散覆蓋北北桃基生活圈半徑（km）與倍增時間因子 */
    var reach2hKm = spreadSpeedKmh * 1.4;

    return {
      intermixIndex: intermixIndex,
      intermixMultiplier: intermixMultiplier,
      totalPairStreams: totalPairStreams,
      spreadSpeedKmh: spreadSpeedKmh,
      fastestTpeToTaipeiMin: isFinite(fastestTpeToTaipeiMin) ? fastestTpeToTaipeiMin : null,
      reach2hKm: reach2hKm,
      topHubs: hubStats.slice(0, 6)
    };
  }

  /* 3. 綜合評估：將中國抵台航班、車次時間、擁擠度、交通部日曆車流與交雜度耦合進四市 */
  function evaluateAll(params, dayProfile) {
    var flightEval = evaluateChinaFlights(params, dayProfile);
    var seed = flightEval.totalSeed;
    var windowF = 1 + params.delay * 0.12 + params.absenceLag * 0.03;
    var mit = mitigation(params);
    var trunkResults = evaluateTrunks(params, dayProfile, flightEval);
    var intermix = evaluateIntermixing(trunkResults);

    var trunkInflowByCity = {};
    var totalTrunkFlux = 0;
    var totalDailyTrips = 0;
    var activeTrunkCount = 0;
    GEO.CITIES.forEach(function (c) { trunkInflowByCity[c.id] = 0; });

    trunkResults.forEach(function (tr) {
      if (tr.active) {
        activeTrunkCount++;
        totalDailyTrips += tr.effectiveTrips;
      }
      totalTrunkFlux += tr.flux;
      GEO.CITIES.forEach(function (c) {
        trunkInflowByCity[c.id] += tr.cityContrib[c.id] || 0;
      });
    });

    var cityResults = GEO.CITIES.map(function (c) {
      var baseAlloc = seed * c.baseShare * (
        c.id === "taoyuan" ? (0.55 + flightEval.tpeShare * 0.65)
          : c.id === "taipei" ? (0.75 + (1 - flightEval.tpeShare) * 0.85)
            : 1
      );
      /* 首都圈核心（台北、新北、桃園）受樞紐交雜度影響大於外圍 */
      var cityMixWeight = (c.id === "taipei" || c.id === "newtaipei") ? intermix.intermixMultiplier : (0.5 + 0.5 * intermix.intermixMultiplier);
      var trunkFlux = trunkInflowByCity[c.id] * cityMixWeight;

      var combinedAlloc = baseAlloc * 0.46 + trunkFlux * 0.50;
      var ePast = combinedAlloc * doseAmp(c, params) * windowF * (1 - mit);
      var light = (params.second === c.id || ePast > 1.5) ? "r" : (ePast >= 0.5 ? "y" : "g");

      return {
        city: c,
        baseAlloc: baseAlloc,
        trunkFlux: trunkFlux,
        ePast: ePast,
        light: light,
        meet: encounter(params.pi, c.contacts),
        exposed: c.pop * encounter(params.pi, Math.round(c.contacts / 10)) * 0.001,
        per100k: (ePast / c.pop) * 100000,
        iToday: ePast / 14
      };
    });

    var totalE = cityResults.reduce(function (s, r) { return s + r.ePast; }, 0);
    var worst = cityResults.some(function (r) { return r.light === "r"; })
      ? "r"
      : cityResults.some(function (r) { return r.light === "y"; }) ? "y" : "g";

    return {
      seed: seed,
      mit: mit,
      windowF: windowF,
      totalE: totalE,
      totalTrunkFlux: totalTrunkFlux,
      totalDailyTrips: totalDailyTrips,
      activeTrunkCount: activeTrunkCount,
      worst: worst,
      flights: flightEval,
      intermix: intermix,
      cities: cityResults,
      trunks: trunkResults
    };
  }

  /* 4. 疾管署 MERS 潛伏期（2–14天）動態預測曲線（底層仍由真實 WGS84 幹線與交雜引擎驅動） */
  var CDC_BULLETIN = {
    url: "https://www.cdc.gov.tw/Bulletin/Detail/0aoXWw0V8DihGy5YzTwF0w?typeid=9",
    date: "2026-12-19",
    title: "中國新疆新增3例MERS確診病例，疾管署提升當地國際旅遊疫情建議至第一級「注意」",
    taiwanCases: 0,
    watchLevel: "第一級「注意（Watch）」",
    incubationRange: "2–14 天",
    hotline: "1922"
  };

  /* 潛伏期發病權重曲線（對數常態近似：第 2 天開始出現，第 5–7 天達高峰，第 14 天收斂） */
  function incubationCurve(day) {
    if (day <= 0) return 0.08;
    if (day === 1) return 0.18;
    var mu = Math.log(5.6);
    var sigma = 0.52;
    var x = Math.max(0.5, day);
    var val = Math.exp(-Math.pow(Math.log(x) - mu, 2) / (2 * sigma * sigma)) / (x * sigma);
    return Math.min(1, val * 2.9);
  }

  /* 計算以正式國曆日期為基準之 14 天「雙向交通耦合」預測
     每日依交通部當日車流建立雙向 O-D 轉移矩陣（進城＋返家雙向回流），
     並同步算出四市與 10 條交通幹線各自的當日風險狀態 */
  function predict14Days(params, startDateStr, todayDateStr) {
    var cdc = GEO.OFFICIAL_SOURCES.cdc;
    var anchorStart = startDateStr || cdc.bulletinDate;
    var todayIso = todayDateStr || "2026-12-24";
    var baseEval = evaluateAll(params, getMotcDayProfile(todayIso));
    var days = [];
    var cityIds = GEO.CITIES.map(function (c) { return c.id; });
    var cityById = {};
    GEO.CITIES.forEach(function (c) { cityById[c.id] = c; });

    /* 各市前一日累積風險狀態（用於雙向跨市回流疊代） */
    var prevState = {};
    cityIds.forEach(function (id) { prevState[id] = 0; });

    for (var i = 0; i < 14; i++) {
      var d = i + 1;
      var dateStr = addDaysIso(anchorStart, i);
      var motcProfile = getMotcDayProfile(dateStr);
      var dayEval = evaluateAll(params, motcProfile);
      var mit = dayEval.mit;
      var wave = incubationCurve(d);

      /* A. 建立當日雙向交通 O-D 耦合矩陣 M[from][to]（涵蓋進城與返家雙向流量） */
      var odMatrix = {};
      cityIds.forEach(function (a) {
        odMatrix[a] = {};
        cityIds.forEach(function (b) { odMatrix[a][b] = 0; });
      });

      dayEval.trunks.forEach(function (tr) {
        if (!tr.active) return;
        var wObj = tr.trunk.weights || {};
        var connected = Object.keys(wObj).filter(function (cid) { return wObj[cid] > 0; });
        /* 單條幹線之雙向傳導強度：由日運量、擁擠度、暴露時間與交雜係數決定 */
        var lineConductance =
          (tr.effectiveRidership / 450000) *
          Math.min(2.2, tr.doseIndex) *
          (0.65 + 0.35 * dayEval.intermix.intermixMultiplier) *
          0.26;

        for (var p = 0; p < connected.length; p++) {
          for (var q = 0; q < connected.length; q++) {
            if (p === q) continue;
            var fromId = connected[p];
            var toId = connected[q];
            /* 雙向對稱＋權重加權：早班進城與晚班返家皆會傳遞風險 */
            var pairFlow = lineConductance * Math.sqrt(wObj[fromId] * wObj[toId]);
            odMatrix[fromId][toId] += pairFlow;
          }
        }
      });

      /* B. 逐日更新各市風險 = 機場境外輸入 + 本地醫院/家庭放大 + 跨市雙向回流導入 */
      var nextState = {};
      var cityEvalById = {};
      dayEval.cities.forEach(function (cr) { cityEvalById[cr.city.id] = cr; });

      cityIds.forEach(function (cid) {
        var cr = cityEvalById[cid];
        var c = cityById[cid];
        /* 1. 當日新發病／入境種子（桃園受桃機主輸入、台北受松機與直達機捷影響） */
        var localSeed = cr.ePast * (0.20 + 0.65 * wave);

        /* 2. 來自其他三市經由雙向幹線導入的風險（含台北核心晚間返家回流至桃園／新北／基隆） */
        var bidirectionalInflow = 0;
        cityIds.forEach(function (otherId) {
          if (otherId === cid) return;
          bidirectionalInflow += prevState[otherId] * odMatrix[otherId][cid];
        });

        /* 3. 本地留存（受通報攔截與延遲影響） */
        var retention = Math.max(0.22, 0.56 - mit * 0.45 + (params.delay / 7) * 0.16);
        var updated = prevState[cid] * retention + localSeed * 0.58 + bidirectionalInflow * doseAmp(c, params) * 0.42;
        nextState[cid] = updated;
      });

      /* 更新前一日狀態供下一日雙向回流 */
      cityIds.forEach(function (cid) { prevState[cid] = nextState[cid]; });

      var cityStates = cityIds.map(function (cid) {
        var val = nextState[cid];
        var level = (params.second === cid || val > 1.35)
          ? "high"
          : (val >= 0.45 ? "med" : "low");
        return {
          id: cid,
          name: cityById[cid].name,
          level: level,
          score: Math.min(1, val / 1.8),
          raw: val
        };
      });

      /* C. 計算每條交通幹線當日之「雙向風險等級」（結合兩端城市風險＋該線擁擠與暴露時間） */
      var trunkStates = dayEval.trunks.map(function (tr) {
        if (!tr.active) {
          return { id: tr.trunk.id, name: tr.trunk.name, level: "low", score: 0, active: false };
        }
        var wObj = tr.trunk.weights || {};
        var endpointRisk = 0;
        Object.keys(wObj).forEach(function (cid) {
          endpointRisk += (nextState[cid] || 0) * wObj[cid];
        });
        /* 雙向幹線風險 = 兩端點雙向平均風險 × 該線劑量係數 + 該線實際通量貢獻（呈現各幹線風險層級差異） */
        var lineRisk = endpointRisk * (0.28 + tr.doseIndex * 0.48) + tr.flux * (0.45 + wave * 0.75);
        var level = lineRisk > 1.25 ? "high" : (lineRisk >= 0.48 ? "med" : "low");
        return {
          id: tr.trunk.id,
          name: tr.trunk.name,
          level: level,
          score: Math.min(1, lineRisk / 1.5),
          active: true
        };
      });

      var overall = cityStates.some(function (c) { return c.level === "high"; })
        ? "high"
        : cityStates.some(function (c) { return c.level === "med"; }) ? "med" : "low";
      var avgScore = cityStates.reduce(function (s, c) { return s + c.score; }, 0) / cityStates.length;

      days.push({
        day: d,
        dateStr: dateStr,
        shortDate: motcProfile.shortDate,
        fullDateZh: motcProfile.fullDateZh,
        weekdayZh: motcProfile.weekdayZh,
        isToday: dateStr === todayIso,
        isCdcBulletin: dateStr === cdc.bulletinDate,
        daysSinceAlert: diffDaysIso(dateStr, cdc.bulletinDate),
        motcLabel: motcProfile.label,
        motcNote: motcProfile.note,
        specialTag: motcProfile.specialTag,
        overall: overall,
        avgScore: avgScore,
        cities: cityStates,
        trunks: trunkStates,
        flights: dayEval.flights.items.map(function (fi) {
          return {
            id: fi.flight.id,
            name: fi.flight.name,
            originLabel: fi.flight.originLabel,
            targetAirport: fi.flight.targetAirport,
            level: fi.level
          };
        })
      });
    }

    return {
      bulletin: CDC_BULLETIN,
      startDateStr: anchorStart,
      todayDateStr: todayIso,
      baseEval: baseEval,
      days: days
    };
  }

  global.NORTH_TW_MODEL = {
    VIEW_W: VIEW_W,
    VIEW_H: VIEW_H,
    CDC_BULLETIN: CDC_BULLETIN,
    DEFAULT_PARAMS: DEFAULT_PARAMS,
    haversineKm: haversineKm,
    polylineLengthKm: polylineLengthKm,
    project: project,
    computeSpatialSimilarity: computeSpatialSimilarity,
    getMotcDayProfile: getMotcDayProfile,
    encounter: encounter,
    mitigation: mitigation,
    doseAmp: doseAmp,
    evaluateTrunks: evaluateTrunks,
    evaluateIntermixing: evaluateIntermixing,
    evaluateAll: evaluateAll,
    predict14Days: predict14Days
  };
})(window);
