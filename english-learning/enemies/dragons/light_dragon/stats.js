// === 光龍（神龍）數值與召喚設定 (enemies/dragons/light_dragon/stats.js) ===
import { DRAGON_REGISTRY } from '../../_shared/mob-builder.js';

DRAGON_REGISTRY.light = {
  id: 'light',
  bossName: '✨ 神聖光龍',
  summonName: '✨ 光龍（不死扣血・經驗2倍・筱嵐升級2倍）',
  hp: 300, atk: 20, xp: 300, scale: 1.80, color: '#fde047',
  fromSky: true, countersBoss: null,
};
