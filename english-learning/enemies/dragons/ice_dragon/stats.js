// === 冰龍 數值與召喚設定 (enemies/dragons/ice_dragon/stats.js) ===
import { DRAGON_REGISTRY } from '../../_shared/mob-builder.js';

DRAGON_REGISTRY.ice = {
  id: 'ice',
  bossName: '❄️ 海神主怪・冰龍',
  summonName: '❄️ 冰龍（極寒冰雹）',
  hp: 200, atk: 18, xp: 350, scale: 1.90, color: '#38bdf8',
  fromSky: true, countersBoss: null,
};
