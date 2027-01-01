/**
 * Persistent Meta-Progression: Servers, Profile, Cosmetics Shop (Village Skins & Avatars), and Options
 */

export const SAVE_KEY = 'valdris_3d_meta_v1';

export const SERVERS = [
  { id: 'srv_101', name: 'Royaume #101 — Valdris', region: 'Europe · FR', pop: 'Élevée', ping: '18 ms', recommended: true },
  { id: 'srv_102', name: 'Royaume #102 — Sables d\'Or', region: 'Europe · FR', pop: 'Moyenne', ping: '24 ms', recommended: false },
  { id: 'srv_103', name: 'Royaume #103 — Givre & Cendres', region: 'International', pop: 'Nouveau', ping: '31 ms', recommended: false }
];

export const VILLAGE_SKINS = [
  {
    id: 'skin_azur', name: 'Azur de Valdris', price: 0,
    hex: '#2574d8', mainHex: 0x2574d8, trimHex: 0x8a877d,
    desc: 'Bannières bleues royales et pierre claire traditionnelle de Valdris.'
  },
  {
    id: 'skin_gold', name: 'Or Impérial d\'Aurelia', price: 150,
    hex: '#e0a938', mainHex: 0xd99b26, trimHex: 0xb59b5c,
    desc: 'Toitures dorées et étendards solaires dignes de la cité d\'Aurelia.'
  },
  {
    id: 'skin_crimson', name: 'Fer Pourpre', price: 200,
    hex: '#dc2626', mainHex: 0xc62828, trimHex: 0x5c4b4b,
    desc: 'Acier sombre et bannières écarlates inspirées du Bastion de Malakor.'
  },
  {
    id: 'skin_emerald', name: 'Émeraude Sylvestre', price: 250,
    hex: '#16a34a', mainHex: 0x2e8b57, trimHex: 0x6f7c66,
    desc: 'Teintes elfiques de la Forêt Émeraude et bannières verdoyantes.'
  },
  {
    id: 'skin_obsidian', name: 'Obsidienne & Braise', price: 350,
    hex: '#f97316', mainHex: 0xea580c, trimHex: 0x3b2d2c,
    desc: 'Pierre volcanique sombre et étendards incandescents de Caldeira.'
  }
];

export const PROFILE_AVATARS = [
  { id: 'av_knight',  name: 'Chevalier de Valdris', icon: '🛡', bg: 'linear-gradient(145deg,#2574d8,#132c54)', price: 0 },
  { id: 'av_archer',  name: 'Archère Sylvara',      icon: '🏹', bg: 'linear-gradient(145deg,#16a34a,#0f3d22)', price: 80 },
  { id: 'av_paladin', name: 'Paladin Solaire',      icon: '⚔', bg: 'linear-gradient(145deg,#eab308,#6b460a)', price: 120 },
  { id: 'av_dragon',  name: 'Chasseur d\'Ignis',    icon: '🐉', bg: 'linear-gradient(145deg,#ea580c,#5c1608)', price: 200 },
  { id: 'av_crown',   name: 'Empereur de Valdris',  icon: '👑', bg: 'linear-gradient(145deg,#9333ea,#3b0764)', price: 300 }
];

export function loadMetaSave() {
  const defaults = {
    playerName: 'Seigneur de Valdris',
    serverId: 'srv_101',
    gems: 180, // Starting gems (earned & saved across sessions!)
    unlockedSkins: ['skin_azur'],
    equippedSkin: 'skin_azur',
    unlockedAvatars: ['av_knight'],
    equippedAvatar: 'av_knight',
    options: {
      quality: 'mobile', // 'mobile' | 'high'
      shadows: true,
      showFps: true
    }
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      options: { ...defaults.options, ...(parsed.options || {}) },
      unlockedSkins: Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : defaults.unlockedSkins,
      unlockedAvatars: Array.isArray(parsed.unlockedAvatars) ? parsed.unlockedAvatars : defaults.unlockedAvatars
    };
  } catch {
    return defaults;
  }
}

export function persistMetaSave(meta) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}
