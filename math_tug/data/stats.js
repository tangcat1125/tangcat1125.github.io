/* 角色力量／重量的唯一數值表。
 * 逐字抄自 docs/CHARACTER_STATS.md（檔案 MD5 762db82e8ea45f5653fa9649688f7e47）。
 * 名稱與特性標籤不放這裡，請讀 MT_TEXT.profiles[id].name／.tag
 *（召喚隊友名稱在 MT_TEXT.summon.allies）。角色卡稍後里程碑才畫。
 */
window.MT_STATS = {
  baselineId: "slime_blue",
  rope: {
    resistFactor: 0.35,
    massBase: 2.5,
    deltaScale: 0.85,
    deltaMax: 0.45,
    winAbsX: 1,
    letGoSeconds: 2,
    breathBonus: 0.15
  },
  forms: {
    slime_blue:    { id: "slime_blue",    model: "01_slime_blue",           power: 1.00, weight: 1.00, kind: "line",   stage: 0 },
    slime_red:     { id: "slime_red",     model: "02_slime_red",            power: 1.35, weight: 1.25, kind: "line",   stage: 1 },
    wyvern_ground: { id: "wyvern_ground", model: "04_wyvern_ground",        power: 1.70, weight: 1.90, kind: "line",   stage: 2 },
    wyvern_fly:    { id: "wyvern_fly",    model: "03_wyvern_fly",           power: 2.15, weight: 1.50, kind: "line",   stage: 3 },
    wood_dragon:   { id: "wood_dragon",   model: "dragons/wood_dragon",     power: 2.55, weight: 2.40, kind: "dragon" },
    earth_dragon:  { id: "earth_dragon",  model: "dragons/earth_dragon",    power: 2.65, weight: 3.10, kind: "dragon" },
    ice_dragon:    { id: "ice_dragon",    model: "dragons/ice_dragon",      power: 2.80, weight: 2.55, kind: "dragon" },
    dark_dragon:   { id: "dark_dragon",   model: "dragons/dark_dragon",     power: 3.00, weight: 2.30, kind: "dragon" },
    light_dragon:  { id: "light_dragon",  model: "dragons/light_dragon",    power: 3.00, weight: 2.20, kind: "dragon" },
    fire_dragon:   { id: "fire_dragon",   model: "dragons/fire_dragon",     power: 3.40, weight: 2.85, kind: "dragon" },
    boss_fairy:    { id: "boss_fairy",    model: "08_boss_fairy",           power: 0.70, weight: 0.45, kind: "summon" },
    boss_vine:     { id: "boss_vine",     model: "09_boss_vine",            power: 0.90, weight: 1.60, kind: "summon" },
    mimic:         { id: "mimic",         model: "05_mimic",                power: 1.80, weight: 2.00, kind: "backup" },
    zombie:        { id: "zombie",        model: "06_zombie",               power: 1.55, weight: 1.45, kind: "backup" },
    skeleton:      { id: "skeleton",      model: "07_skeleton",             power: 1.55, weight: 1.45, kind: "backup" }
  },
  summonPref: {
    wood_dragon:  ["boss_vine", "boss_fairy"],
    earth_dragon: ["boss_vine", "boss_vine"],
    ice_dragon:   ["boss_fairy", "boss_fairy"],
    dark_dragon:  ["boss_fairy", "boss_fairy"],
    light_dragon: ["boss_fairy", "boss_fairy"],
    fire_dragon:  ["boss_fairy", "boss_fairy"]
  }
};
