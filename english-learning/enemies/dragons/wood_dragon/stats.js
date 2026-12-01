// === 木龍（森龍）數值與召喚設定 (enemies/dragons/wood_dragon/stats.js) ===
import { DRAGON_REGISTRY } from '../../_shared/mob-builder.js';

DRAGON_REGISTRY.wood = {
  id: 'wood',
  bossName: '🌿 中魔王・中型木龍',
  summonName: '🌿 森龍（對地龍攻勢減速！）',
  hp: 30, atk: 10, xp: 100, scale: 1.50, color: '#34d399',
  fromSky: false, countersBoss: 'earth',
};
