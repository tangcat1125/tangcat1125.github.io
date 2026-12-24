/* ==========================================================================
   北北桃基 WGS84 真實地理座標與交通幹線營運資料集
   含：日運量、雙向日車次、尖峰班距、營運均速、編組車廂數與交匯樞紐
   Projection reference: Northern Taiwan (24.78°N–25.33°N, 120.98°E–122.02°E)
   ========================================================================== */
(function (global) {
  "use strict";

  var GEO_BOUNDS = {
    latMin: 24.78,
    latMax: 25.33,
    lonMin: 120.98,
    lonMax: 122.02,
    refLat: 25.05
  };

  /* 海岸線與行政界線（線狀地圖基底） */
  var MAP_LINES = {
    coastline: [
      [24.985, 121.012], [25.018, 121.045], [25.048, 121.080], [25.075, 121.132],
      [25.102, 121.195], [25.115, 121.242], [25.122, 121.298], [25.142, 121.345],
      [25.156, 121.385], [25.164, 121.416]
    ],
    coastlineNorth: [
      [25.182, 121.415], [25.214, 121.435], [25.252, 121.468], [25.284, 121.519],
      [25.298, 121.537], [25.292, 121.568], [25.268, 121.612], [25.228, 121.648],
      [25.207, 121.692], [25.178, 121.691], [25.162, 121.725], [25.160, 121.763],
      [25.146, 121.801], [25.132, 121.822], [25.128, 121.878], [25.128, 121.923],
      [25.108, 121.919], [25.064, 121.928], [25.022, 121.946], [25.008, 122.002],
      [24.972, 121.955], [24.945, 121.908]
    ],
    borders: {
      taipei: [
        [25.119, 121.462], [25.152, 121.495], [25.186, 121.538], [25.172, 121.576],
        [25.122, 121.618], [25.078, 121.638], [25.048, 121.662], [25.012, 121.622],
        [24.962, 121.592], [24.982, 121.540], [25.012, 121.515], [25.040, 121.494],
        [25.072, 121.500], [25.106, 121.465], [25.119, 121.462]
      ],
      keelung: [
        [25.162, 121.725], [25.160, 121.763], [25.146, 121.801], [25.118, 121.792],
        [25.095, 121.785], [25.076, 121.735], [25.076, 121.702], [25.105, 121.678],
        [25.134, 121.695], [25.162, 121.725]
      ],
      taoyuanNewTaipei: [
        [25.120, 121.292], [25.088, 121.326], [25.064, 121.358], [25.022, 121.404],
        [24.985, 121.375], [24.952, 121.345], [24.910, 121.342], [24.872, 121.365],
        [24.825, 121.418], [24.785, 121.465]
      ],
      taoyuanSouth: [
        [24.985, 121.012], [24.938, 121.055], [24.892, 121.088], [24.855, 121.158],
        [24.832, 121.215], [24.805, 121.285], [24.785, 121.340]
      ],
      newTaipeiEast: [
        [24.785, 121.465], [24.835, 121.585], [24.885, 121.685], [24.918, 121.785],
        [24.945, 121.908]
      ]
    },
    rivers: [
      {
        name: "淡水河",
        pts: [[25.036, 121.490], [25.058, 121.506], [25.088, 121.492], [25.108, 121.472], [25.119, 121.462], [25.150, 121.438], [25.172, 121.416]]
      },
      {
        name: "基隆河",
        pts: [[25.106, 121.805], [25.098, 121.752], [25.096, 121.712], [25.068, 121.660], [25.058, 121.608], [25.065, 121.572], [25.075, 121.545], [25.092, 121.505], [25.119, 121.462]]
      },
      {
        name: "大漢溪",
        pts: [[24.885, 121.285], [24.922, 121.318], [24.952, 121.355], [24.992, 121.430], [25.018, 121.462], [25.036, 121.490]]
      },
      {
        name: "新店溪",
        pts: [[24.945, 121.545], [24.968, 121.538], [24.992, 121.534], [25.012, 121.515], [25.036, 121.490]]
      }
    ]
  };

  /* 四市核心資料（含真實市府／人口重心座標 + 原版抽象座標供相似性比較） */
  var CITIES = [
    {
      id: "taoyuan",
      name: "桃園市",
      pop: 2355106,
      density: 1929,
      lat: 24.9936,
      lon: 121.3010,
      legacyX: 19,
      legacyY: 93,
      hue: "#2dd4bf",
      baseShare: 0.20,
      contacts: 55,
      amp: 1.15
    },
    {
      id: "newtaipei",
      name: "新北市",
      pop: 4044831,
      density: 1971,
      lat: 25.0123,
      lon: 121.4657,
      legacyX: 41,
      legacyY: 85,
      hue: "#60a5fa",
      baseShare: 0.34,
      contacts: 70,
      amp: 1.25
    },
    {
      id: "taipei",
      name: "台北市",
      pop: 2439507,
      density: 8975,
      lat: 25.0478,
      lon: 121.5319,
      legacyX: 64,
      legacyY: 71,
      hue: "#a78bfa",
      baseShare: 0.38,
      contacts: 100,
      amp: 1.45
    },
    {
      id: "keelung",
      name: "基隆市",
      pop: 359836,
      density: 2710,
      lat: 25.1283,
      lon: 121.7419,
      legacyX: 86,
      legacyY: 49,
      hue: "#fb923c",
      baseShare: 0.08,
      contacts: 45,
      amp: 1.05
    }
  ];

  /* 真實 WGS84 交通與防疫關鍵節點 */
  var NODES = [
    {
      id: "tpe",
      name: "桃園機場",
      city: "taoyuan",
      lat: 25.0777,
      lon: 121.2328,
      legacyX: 8,
      legacyY: 56,
      type: "air",
      role: "主輸入門戶（國道二號＋機捷雙出口）。第一圈不求攔截，求專車名冊與就醫紀錄可追溯。"
    },
    {
      id: "tsa",
      name: "松山機場",
      city: "taipei",
      lat: 25.0694,
      lon: 121.5519,
      legacyX: 77,
      legacyY: 26,
      type: "air",
      role: "輔助輸入點，直連捷運文湖線與台北市核心商圈，距台北車站僅約 4.8 km。"
    },
    {
      id: "thsrTao",
      name: "桃園高鐵 A18",
      city: "taoyuan",
      lat: 25.0131,
      lon: 121.2149,
      legacyX: 31,
      legacyY: 97,
      type: "hub",
      role: "機捷 A18 與高鐵轉乘樞紐，入境旅客南下與進板橋／台北的高速分流點。"
    },
    {
      id: "taoMain",
      name: "桃園車站",
      city: "taoyuan",
      lat: 24.9892,
      lon: 121.3135,
      type: "hub",
      role: "台鐵縱貫線桃園核心站，承接桃園市區通勤與國道客運轉乘。"
    },
    {
      id: "zhongli",
      name: "中壢車站",
      city: "taoyuan",
      lat: 24.9537,
      lon: 121.2256,
      type: "hub",
      role: "南桃園人口與學區樞紐，銜接台鐵、國道一號與機捷老街溪延伸段。"
    },
    {
      id: "linkouHosp",
      name: "林口長庚 A8",
      city: "taoyuan",
      lat: 25.0607,
      lon: 121.3705,
      type: "hosp",
      role: "北台灣最大醫學中心之一，緊鄰國道一號林口交流道與機捷 A8，為機場入境就醫首選放大點。"
    },
    {
      id: "banqiao",
      name: "板橋車站",
      city: "newtaipei",
      lat: 25.0143,
      lon: 121.4637,
      legacyX: 45,
      legacyY: 93,
      type: "hub",
      role: "新北三鐵共構（高鐵／台鐵／板南線），跨市通勤高度交雜，匡列須以接觸網絡為單位。"
    },
    {
      id: "tpeMain",
      name: "台北車站",
      city: "taipei",
      lat: 25.0478,
      lon: 121.5170,
      legacyX: 58,
      legacyY: 78,
      type: "hub",
      role: "北台灣交通總樞紐（機捷直達＋高鐵＋台鐵＋板南／淡水線），交雜度全區最高。"
    },
    {
      id: "nangang",
      name: "南港車站",
      city: "taipei",
      lat: 25.0532,
      lon: 121.6070,
      type: "hub",
      role: "東區門戶三鐵共構，銜接汐止、基隆通勤流與國道三號南港系統。"
    },
    {
      id: "keelungSt",
      name: "基隆車站",
      city: "keelung",
      lat: 25.1318,
      lon: 121.7388,
      legacyX: 90,
      legacyY: 60,
      type: "hub",
      role: "台鐵縱貫線與國道一號北端起點，跨市通勤台北比率高，需提早監測急診就醫紀錄。"
    },
    {
      id: "hosp",
      name: "台北醫療圈",
      city: "taipei",
      lat: 25.0408,
      lon: 121.5189,
      legacyX: 72,
      legacyY: 80,
      type: "hosp",
      role: "台大／北醫／榮總急診分流主戰場：近距離飛沫＋照護接觸，MERS 院內群聚風險最高。"
    },
    {
      id: "school",
      name: "公館校園圈",
      city: "taipei",
      lat: 25.0173,
      lon: 121.5397,
      legacyX: 50,
      legacyY: 36,
      type: "school",
      role: "都會校園備援情境（通風、口罩、缺席觀察），不預設群聚；出現第二例直接升紅燈。"
    }
  ];

  /* 台灣北部主要交通幹線（真實路徑折線 + 日車次、尖峰班距、營運時速、車廂數與交匯樞紐） */
  var TRUNK_LINES = [
    {
      id: "fwy1",
      name: "國道一號（中山高）",
      shortName: "國道1號",
      category: "highway",
      kind: "dose",
      color: "#f59e0b",
      dailyRidership: 240000,
      dailyTrips: 5200,         // 國道客運＋機場巴士＋通勤共乘車次等效
      peakHeadwayMin: 5.0,
      avgSpeedKmh: 72,
      avgTripFrac: 0.45,
      carsPerTrain: 1,
      enclosedFactor: 0.72,
      airportLink: 0.45,
      hubs: ["keelungSt", "nangang", "tpeMain", "linkouHosp", "taoMain", "zhongli"],
      cities: ["keelung", "newtaipei", "taipei", "taoyuan"],
      weights: { keelung: 0.14, newtaipei: 0.30, taipei: 0.28, taoyuan: 0.28 },
      desc: "貫穿基隆—汐止—台北—五股—林口—桃園—中壢，客運與專車班次密集，直通林口長庚交流道。",
      waypoints: [
        [25.128, 121.741], [25.106, 121.725], [25.072, 121.655], [25.069, 121.588],
        [25.073, 121.525], [25.073, 121.482], [25.068, 121.430], [25.061, 121.370],
        [25.042, 121.298], [25.025, 121.258], [24.982, 121.242], [24.956, 121.215],
        [24.912, 121.150]
      ]
    },
    {
      id: "fwy2",
      name: "國道二號（機場支線）",
      shortName: "國道2號",
      category: "highway",
      kind: "dose",
      color: "#ef4444",
      dailyRidership: 115000,
      dailyTrips: 3800,
      peakHeadwayMin: 4.0,
      avgSpeedKmh: 76,
      avgTripFrac: 0.80,
      carsPerTrain: 1,
      enclosedFactor: 0.92,
      airportLink: 1.00,
      hubs: ["tpe", "taoMain"],
      cities: ["taoyuan", "newtaipei"],
      weights: { taoyuan: 0.65, newtaipei: 0.25, taipei: 0.10 },
      desc: "桃園機場最核心公路動脈，計程車、防疫專車與機場客運密集度最高，屬於高劑量密閉輸送邊。",
      waypoints: [
        [25.0777, 121.2328], [25.062, 121.224], [25.038, 121.240],
        [25.025, 121.258], [24.996, 121.288], [24.972, 121.318], [24.956, 121.335]
      ]
    },
    {
      id: "fwy3",
      name: "國道三號（福爾摩沙高）",
      shortName: "國道3號",
      category: "highway",
      kind: "dose",
      color: "#fb923c",
      dailyRidership: 185000,
      dailyTrips: 3600,
      peakHeadwayMin: 7.5,
      avgSpeedKmh: 82,
      avgTripFrac: 0.45,
      carsPerTrain: 1,
      enclosedFactor: 0.65,
      airportLink: 0.28,
      hubs: ["keelungSt", "nangang", "banqiao"],
      cities: ["keelung", "newtaipei", "taipei", "taoyuan"],
      weights: { keelung: 0.12, newtaipei: 0.45, taipei: 0.20, taoyuan: 0.23 },
      desc: "外環高速走廊，串聯基隆基金、汐止、南港、木柵、新店、中和、土城、鶯歌至大溪龍潭。",
      waypoints: [
        [25.148, 121.712], [25.105, 121.688], [25.072, 121.655], [25.038, 121.622],
        [24.996, 121.588], [24.975, 121.545], [24.985, 121.488], [24.962, 121.430],
        [24.956, 121.335], [24.902, 121.262], [24.864, 121.215]
      ]
    },
    {
      id: "amrt",
      name: "桃園機場捷運（A1–A22）",
      shortName: "機場捷運",
      category: "rail",
      kind: "meet",
      color: "#a855f7",
      dailyRidership: 118000,
      dailyTrips: 214,          // 雙向直達車＋普通車日班次
      peakHeadwayMin: 7.5,
      avgSpeedKmh: 56,
      avgTripFrac: 0.65,
      carsPerTrain: 4,
      enclosedFactor: 0.58,
      airportLink: 0.95,
      hubs: ["tpeMain", "linkouHosp", "tpe", "thsrTao", "zhongli"],
      cities: ["taoyuan", "newtaipei", "taipei"],
      weights: { taoyuan: 0.38, newtaipei: 0.24, taipei: 0.38 },
      desc: "直達＋普通雙向約 214 班／日，連通桃園機場、林口長庚 A8、高鐵 A18 與台北車站。",
      waypoints: [
        [25.0478, 121.5170], [25.055, 121.484], [25.061, 121.459], [25.0607, 121.3705],
        [25.066, 121.352], [25.086, 121.262], [25.0777, 121.2328], [25.046, 121.218],
        [25.0131, 121.2149], [24.956, 121.219]
      ]
    },
    {
      id: "thsr",
      name: "台灣高鐵（南港—桃園）",
      shortName: "台灣高鐵",
      category: "rail",
      kind: "meet",
      color: "#f97316",
      dailyRidership: 145000,
      dailyTrips: 176,          // 雙向日班次
      peakHeadwayMin: 10.0,
      avgSpeedKmh: 155,
      avgTripFrac: 0.72,
      carsPerTrain: 12,
      enclosedFactor: 0.48,
      airportLink: 0.62,
      hubs: ["nangang", "tpeMain", "banqiao", "thsrTao"],
      cities: ["taipei", "newtaipei", "taoyuan"],
      weights: { taipei: 0.44, newtaipei: 0.28, taoyuan: 0.28 },
      desc: "雙向約 176 班／日，高時速壓縮桃園—台北移動時間至 19 分，大幅加快跨市渲染速度。",
      waypoints: [
        [25.0532, 121.6070], [25.0478, 121.5170], [25.0143, 121.4637],
        [24.992, 121.382], [25.0131, 121.2149]
      ]
    },
    {
      id: "tra",
      name: "台鐵縱貫線（基隆—中壢）",
      shortName: "台鐵縱貫",
      category: "rail",
      kind: "meet",
      color: "#38bdf8",
      dailyRidership: 265000,
      dailyTrips: 310,          // 雙向區間＋對號列車日班次
      peakHeadwayMin: 8.0,
      avgSpeedKmh: 50,
      avgTripFrac: 0.42,
      carsPerTrain: 8,
      enclosedFactor: 0.52,
      airportLink: 0.30,
      hubs: ["keelungSt", "nangang", "tpeMain", "banqiao", "taoMain", "zhongli"],
      cities: ["keelung", "newtaipei", "taipei", "taoyuan"],
      weights: { keelung: 0.18, newtaipei: 0.30, taipei: 0.30, taoyuan: 0.22 },
      desc: "雙向約 310 班／日，串聯最多跨市大站（6 大樞紐交匯），是北北桃基通勤交雜核心。",
      waypoints: [
        [25.1318, 121.7388], [25.108, 121.728], [25.092, 121.714], [25.0681, 121.6612],
        [25.0532, 121.6070], [25.049, 121.578], [25.0478, 121.5170], [25.033, 121.499],
        [25.0143, 121.4637], [24.991, 121.424], [24.954, 121.355], [24.9892, 121.3135],
        [24.9537, 121.2256]
      ]
    },
    {
      id: "mrt_bl",
      name: "台北捷運板南線（BL）",
      shortName: "北捷板南",
      category: "metro",
      kind: "meet",
      color: "#3b82f6",
      dailyRidership: 560000,
      dailyTrips: 460,          // 雙向日班次
      peakHeadwayMin: 2.5,
      avgSpeedKmh: 36,
      avgTripFrac: 0.40,
      carsPerTrain: 6,
      enclosedFactor: 0.42,
      airportLink: 0.35,
      hubs: ["banqiao", "tpeMain", "nangang"],
      cities: ["newtaipei", "taipei"],
      weights: { newtaipei: 0.42, taipei: 0.58 },
      desc: "雙向約 460 班／日、尖峰 2.5 分班距，單車廂尖峰載客高，直接承接板橋與北車三鐵轉乘。",
      waypoints: [
        [24.960, 121.420], [24.996, 121.453], [25.0143, 121.4637], [25.033, 121.495],
        [25.042, 121.508], [25.0478, 121.5170], [25.041, 121.544], [25.041, 121.566],
        [25.0532, 121.6070], [25.055, 121.617]
      ]
    },
    {
      id: "mrt_br",
      name: "台北捷運文湖線（BR）",
      shortName: "北捷文湖",
      category: "metro",
      kind: "meet",
      color: "#eab308",
      dailyRidership: 215000,
      dailyTrips: 520,          // 中運量高頻班次
      peakHeadwayMin: 2.2,
      avgSpeedKmh: 34,
      avgTripFrac: 0.42,
      carsPerTrain: 4,
      enclosedFactor: 0.46,
      airportLink: 0.78,
      hubs: ["nangang", "tsa", "school"],
      cities: ["taipei"],
      weights: { taipei: 0.88, newtaipei: 0.12 },
      desc: "雙向約 520 班／日、尖峰 2.2 分班距，直通松山機場，4 節中運量車廂空間緊湊。",
      waypoints: [
        [25.055, 121.617], [25.083, 121.594], [25.080, 121.560], [25.0694, 121.5519],
        [25.052, 121.544], [25.041, 121.544], [25.033, 121.544], [25.017, 121.558],
        [24.998, 121.579]
      ]
    },
    {
      id: "mrt_r",
      name: "台北捷運淡水信義線（R）",
      shortName: "北捷淡水",
      category: "metro",
      kind: "meet",
      color: "#f43f5e",
      dailyRidership: 440000,
      dailyTrips: 420,
      peakHeadwayMin: 3.0,
      avgSpeedKmh: 35,
      avgTripFrac: 0.38,
      carsPerTrain: 6,
      enclosedFactor: 0.40,
      airportLink: 0.25,
      hubs: ["tpeMain", "hosp", "school"],
      cities: ["newtaipei", "taipei"],
      weights: { newtaipei: 0.30, taipei: 0.70 },
      desc: "雙向約 420 班／日，直連台北車站、台大醫院與公館／信義核心。",
      waypoints: [
        [25.1678, 121.4455], [25.132, 121.498], [25.095, 121.525], [25.071, 121.520],
        [25.0478, 121.5170], [25.0408, 121.5189], [25.033, 121.544], [25.033, 121.570]
      ]
    },
    {
      id: "med_link",
      name: "急診轉診與醫療專車走廊",
      shortName: "醫療走廊",
      category: "medical",
      kind: "dose",
      color: "#ec4899",
      dailyRidership: 32000,
      dailyTrips: 1400,
      peakHeadwayMin: 10.0,
      avgSpeedKmh: 46,
      avgTripFrac: 0.68,
      carsPerTrain: 1,
      enclosedFactor: 1.00,
      airportLink: 0.85,
      hubs: ["tpe", "linkouHosp", "banqiao", "hosp"],
      cities: ["taoyuan", "newtaipei", "taipei"],
      weights: { taoyuan: 0.34, newtaipei: 0.24, taipei: 0.42 },
      desc: "桃園機場→林口長庚→亞東→台大醫療圈之就醫專車動線，停留時間長且院內劑量放大最高。",
      waypoints: [
        [25.0777, 121.2328], [25.0607, 121.3705], [24.9967, 121.4525], [25.0408, 121.5189]
      ]
    }
  ];

  /* 疾管署（CDC）正式事件軸與交通部（MOTC）日曆車流型態基準 */
  var OFFICIAL_SOURCES = {
    cdc: {
      agency: "衛生福利部疾病管制署（Taiwan CDC）",
      url: "https://www.cdc.gov.tw/Bulletin/Detail/0aoXWw0V8DihGy5YzTwF0w?typeid=9",
      bulletinDate: "2026-12-19",
      onsetDate: "2026-11-30",
      confirmDate: "2026-12-17",
      watchLevel: "第一級「注意（Watch）」",
      taiwanConfirmed: 0,
      incubationDays: [2, 14],
      hotline: "1922"
    },
    motc: {
      agency: "交通部（高公局／台鐵／高鐵／桃捷／北捷營運基準）",
      url: "https://www.motc.gov.tw/",
      /* 依正式國曆日期決定當日車流／人流型態乘數（平日通勤 vs 週末旅遊 vs 跨年元旦疏運） */
      dayProfiles: {
        weekday: {
          label: "平日通勤型態",
          note: "雙北捷運與台鐵通勤尖峰密集，國道一號上班時段車流高",
          byCategory: { metro: 1.05, rail: 1.00, highway: 0.96, medical: 1.00 }
        },
        friday: {
          label: "週五返鄉尖峰",
          note: "下班通勤與跨市返鄉車流重疊，高鐵與國道南下／北上負荷上升",
          byCategory: { metro: 1.10, rail: 1.14, highway: 1.12, medical: 1.00 }
        },
        weekend: {
          label: "週末休假型態",
          note: "上班通勤捷運略降，機場出入境、高鐵與國道旅遊車流增加",
          byCategory: { metro: 0.78, rail: 1.06, highway: 1.15, medical: 0.92 }
        },
        holiday_eve: {
          label: "跨年／節慶疏運高峰",
          note: "首都圈大型集會與跨年返鄉人潮匯聚，北捷、高鐵與國道負荷顯著升高",
          byCategory: { metro: 1.38, rail: 1.30, highway: 1.26, medical: 1.08 }
        },
        holiday: {
          label: "國定連假型態",
          note: "連假旅遊與返國入境人潮集中，機場聯外與國道支線負荷偏高",
          byCategory: { metro: 0.92, rail: 1.24, highway: 1.28, medical: 0.98 }
        }
      },
      /* 台灣 2026–2027 年底至年初重要節慶／連假正式日期表 */
      specialDates: {
        "2026-12-25": { profile: "friday", tag: "行憲紀念日／聖誕週" },
        "2026-12-31": { profile: "holiday_eve", tag: "跨年夜疏運高峰" },
        "2027-01-01": { profile: "holiday", tag: "元旦國定假日" },
        "2027-01-02": { profile: "holiday", tag: "元旦連續假期" },
        "2027-01-03": { profile: "weekend", tag: "連假收假返北" }
      }
    }
  };

  /* 中國大陸直航／轉機抵台航班（分別降落桃園國際機場 TPE 與台北松山機場 TSA） */
  var CHINA_FLIGHTS = [
    {
      id: "flt_nw_tpe",
      name: "中國西北／華北轉機航線（→ 桃園機場）",
      originLabel: "烏魯木齊經北京／西安轉機",
      targetAirport: "tpe",
      targetCity: "taoyuan",
      dailyFlights: 14,
      paxPerFlight: 195,
      riskWeight: 0.48, // 含新疆出發或轉機旅客比例最高
      color: "#38bdf8",
      desc: "承接新疆烏魯木齊等西北地區經北京、西安轉機抵台之主要空中通道，降落桃園機場後進入第一圈檢疫。",
      waypoints: [
        [25.315, 120.995], [25.245, 121.080], [25.165, 121.160], [25.0777, 121.2328]
      ]
    },
    {
      id: "flt_east_tpe",
      name: "中國華東／華中樞紐航線（→ 桃園機場）",
      originLabel: "上海浦東／成都／重慶直航",
      targetAirport: "tpe",
      targetCity: "taoyuan",
      dailyFlights: 26,
      paxPerFlight: 210,
      riskWeight: 0.34,
      color: "#38bdf8",
      desc: "兩岸運量最密集之直航與轉機樞紐航線，旅客抵桃園機場後主要轉乘機捷、高鐵與國道客運進入北北桃。",
      waypoints: [
        [25.230, 120.985], [25.178, 121.065], [25.125, 121.150], [25.0777, 121.2328]
      ]
    },
    {
      id: "flt_south_tpe",
      name: "中國華南／東南轉機航線（→ 桃園機場）",
      originLabel: "廣州／深圳／廈門直航",
      targetAirport: "tpe",
      targetCity: "taoyuan",
      dailyFlights: 18,
      paxPerFlight: 185,
      riskWeight: 0.16,
      color: "#38bdf8",
      desc: "華南與東南沿海直飛桃園機場之班機，部分承接跨省轉機返台商務與探親旅客。",
      waypoints: [
        [25.115, 120.985], [25.105, 121.068], [25.092, 121.152], [25.0777, 121.2328]
      ]
    },
    {
      id: "flt_east_tsa",
      name: "中國華東／東南市區直航（→ 松山機場）",
      originLabel: "上海虹橋／廈門／福州直航",
      targetAirport: "tsa",
      targetCity: "taipei",
      dailyFlights: 12,
      paxPerFlight: 165,
      riskWeight: 0.28,
      color: "#a855f7",
      desc: "直飛台北市區松山機場之兩岸航班，下機後即銜接捷運文湖線與台北市核心商圈，距北車僅十餘分鐘。",
      waypoints: [
        [25.320, 121.140], [25.265, 121.295], [25.175, 121.435], [25.0694, 121.5519]
      ]
    }
  ];

  global.NORTH_TW_GEO = {
    BOUNDS: GEO_BOUNDS,
    MAP_LINES: MAP_LINES,
    CITIES: CITIES,
    NODES: NODES,
    TRUNK_LINES: TRUNK_LINES,
    CHINA_FLIGHTS: CHINA_FLIGHTS,
    OFFICIAL_SOURCES: OFFICIAL_SOURCES
  };
})(window);
