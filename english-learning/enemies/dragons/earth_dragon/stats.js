// === 地龍 數值與召喚設定 (enemies/dragons/earth_dragon/stats.js) ===
import { DRAGON_REGISTRY } from '../../_shared/mob-builder.js';

DRAGON_REGISTRY.earth = {
  id: 'earth',
  bossName: '🪨 神殿主怪・地龍',
  summonName: '🪨 地龍（對冰龍攻勢減速！）',
  hp: 150, atk: 16, xp: 250, scale: 1.85, color: '#f59e0b',
  fromSky: false, countersBoss: 'ice',
};
