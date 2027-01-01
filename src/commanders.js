/**
 * CHRONIQUES DE VALDRIS — SYSTÈME DE COMMANDANTS (STYLE RISE OF KINGDOMS / CALL OF DRAGONS)
 * - 5 Commandants (Légendaires & Épiques)
 * - Système d'Étoiles (1★ à 6★) débloquant les compétences passives & le Commandant Secondaire (3★)
 * - 4 Compétences améliorables (1/5 → 5/5) + Compétence d'Expertise (éveil 5-5-5-5)
 * - Vrai Arbre de Talents à 3 branches (15 nœuds connectés) appliqués en temps réel aux Légions 3D !
 * - Taverne (Coffres d'Or) pour gagner Sculptures, Étoiles & Tomes d'XP !
 */

export const TALENT_BRANCHES = [
  {
    id: 'war',
    name: 'Guerre & Acier',
    color: '#ef5350',
    nodes: [
      { id: 'w1', tier: 0, name: 'Lames Forgées', max: 3, req: null, stat: 'atk', perLvl: 0.06, desc: '+6% Attaque de la Légion par rang.' },
      { id: 'w2', tier: 1, name: 'Armure Lourde', max: 3, req: 'w1', stat: 'def', perLvl: 0.06, desc: '-6% dégâts subis au combat par rang.' },
      { id: 'w3', tier: 2, name: 'Formation Serrée', max: 3, req: 'w2', stat: 'cap', perLvl: 600, desc: '+600 capacité max de troupes par rang.' },
      { id: 'w4', tier: 3, name: 'Fureur de Mêlée', max: 3, req: 'w3', stat: 'atk', perLvl: 0.08, desc: '+8% Attaque supplémentaire par rang.' },
      { id: 'w5', tier: 4, name: 'Seigneur de Guerre', max: 1, req: 'w4', isMaster: true, stat: 'atk', perLvl: 0.22, desc: 'MAÎTRE : +22% Attaque globale de la Légion !' }
    ]
  },
  {
    id: 'skill',
    name: 'Compétence & Chasse',
    color: '#3ea6ff',
    nodes: [
      { id: 's1', tier: 0, name: 'Ferveur Ardente', max: 3, req: null, stat: 'rage', perLvl: 0.10, desc: '+10% gain de Rage au combat par rang.' },
      { id: 's2', tier: 1, name: 'Traqueur de Bêtes', max: 3, req: 's1', stat: 'pve', perLvl: 0.12, desc: '+12% dégâts contre Barbares, Mammouths & Ignis.' },
      { id: 's3', tier: 2, name: 'Frappe Héroïque', max: 3, req: 's2', stat: 'skillDmg', perLvl: 0.10, desc: '+10% dégâts de la Compétence Active par rang.' },
      { id: 's4', tier: 3, name: 'Source de Rage', max: 3, req: 's3', stat: 'rage', perLvl: 0.12, desc: '+12% gain de Rage additionnel par rang.' },
      { id: 's5', tier: 4, name: 'Cataclysme Runique', max: 1, req: 's4', isMaster: true, stat: 'skillDmg', perLvl: 0.35, desc: 'MAÎTRE : +35% dégâts de Compétence Active !' }
    ]
  },
  {
    id: 'mobility',
    name: 'Mobilité & Logistique',
    color: '#43cc7e',
    nodes: [
      { id: 'm1', tier: 0, name: 'Marche Forcée', max: 3, req: null, stat: 'speed', perLvl: 0.07, desc: '+7% vitesse de marche 3D sur la carte.' },
      { id: 'm2', tier: 1, name: 'Intendance Royale', max: 3, req: 'm1', stat: 'gather', perLvl: 0.18, desc: '+18% vitesse de récolte sur les filons 3D.' },
      { id: 'm3', tier: 2, name: 'Bannière Élargie', max: 3, req: 'm2', stat: 'cap', perLvl: 750, desc: '+750 capacité max de troupes par rang.' },
      { id: 'm4', tier: 3, name: 'Élan Foudroyant', max: 3, req: 'm3', stat: 'speed', perLvl: 0.08, desc: '+8% vitesse de marche 3D supplémentaire.' },
      { id: 'm5', tier: 4, name: 'Conquérant Éclair', max: 1, req: 'm4', isMaster: true, stat: 'speed', perLvl: 0.20, desc: 'MAÎTRE : +20% vitesse 3D & +25% récolte !' }
    ]
  }
];

export const COMMANDER_DEFS = [
  {
    id: 'aldric',
    name: 'Aldric le Lumineux',
    title: 'Paladin de la Couronne',
    rarity: 'legendary',
    rarityLabel: 'LÉGENDAIRE',
    specialty: ['Infanterie', 'Défense', 'Compétence'],
    unitPref: 'infantry',
    avatar: '🛡',
    color: '#f59e0b',
    unlockedByDefault: true,
    unlockCostSculptures: 0,
    lore: 'Dernier capitaine de la Garde d\'Aurore, Aldric a tenu les remparts de Valdris seul pendant la Nuit Rouge.',
    skills: [
      { name: 'Égide Solaire', type: 'ACTIVE', desc: 'Déploie un dôme protecteur et inflige de lourds dégâts sacrés (+15% par rang).', stat: 'skillDmg', perLvl: 0.15 },
      { name: 'Mur de Boucliers', type: 'PASSIVE (2★)', desc: 'Réduit tous les dégâts subis par la Légion (-5% par rang).', stat: 'def', perLvl: 0.05 },
      { name: 'Serment de Valdris', type: 'PASSIVE (3★)', desc: 'Augmente l\'Attaque de la Légion (+7% par rang).', stat: 'atk', perLvl: 0.07 },
      { name: 'Cœur Inébranlable', type: 'PASSIVE (4★)', desc: 'Augmente la capacité max de troupes (+600 par rang).', stat: 'cap', perLvl: 600 }
    ],
    expertise: { name: 'Lumière Éternelle', desc: 'ÉVEIL (5-5-5-5) : +25% Attaque & +25% dégâts de Compétence Active !' }
  },
  {
    id: 'sylvara',
    name: 'Sylvara Lame-Vent',
    title: 'Archère d\'Émeraude',
    rarity: 'legendary',
    rarityLabel: 'LÉGENDAIRE',
    specialty: ['Archers', 'Compétence', 'Chasse'],
    unitPref: 'archers',
    avatar: '🏹',
    color: '#10b981',
    unlockedByDefault: false,
    unlockCostSculptures: 8,
    lore: 'Éclaireuse légendaire des bois d\'Aurelia, ses flèches percent même les écailles volcaniques d\'Ignis.',
    skills: [
      { name: 'Pluie de Flèches', type: 'ACTIVE', desc: 'Salve massive de flèches perforantes (+18% dégâts de compétence par rang).', stat: 'skillDmg', perLvl: 0.18 },
      { name: 'Œil de Faucon', type: 'PASSIVE (2★)', desc: 'Augmente l\'Attaque de la Légion (+8% par rang).', stat: 'atk', perLvl: 0.08 },
      { name: 'Flèches de Givre', type: 'PASSIVE (3★)', desc: 'Bonus de dégâts contre Barbares, Mammouths & Ignis (+12% par rang).', stat: 'pve', perLvl: 0.12 },
      { name: 'Souffle Sylvain', type: 'PASSIVE (4★)', desc: 'Accélère le gain de Rage au combat (+10% par rang).', stat: 'rage', perLvl: 0.10 }
    ],
    expertise: { name: 'Tempête d\'Émeraude', desc: 'ÉVEIL (5-5-5-5) : +30% dégâts de Compétence & +25% Rage !' }
  },
  {
    id: 'valkor',
    name: 'Valkor Brise-Aube',
    title: 'Maréchal des Lanciers',
    rarity: 'legendary',
    rarityLabel: 'LÉGENDAIRE',
    specialty: ['Cavalerie', 'Mobilité', 'Assaut'],
    unitPref: 'cavalry',
    avatar: '🐎',
    color: '#38bdf8',
    unlockedByDefault: false,
    unlockCostSculptures: 8,
    lore: 'Vétéran des plaines du Nord, Valkor mène ses escadrons montés plus vite que l\'orage.',
    skills: [
      { name: 'Charge Foudroyante', type: 'ACTIVE', desc: 'Percée de cavalerie dévastatrice (+16% dégâts de compétence par rang).', stat: 'skillDmg', perLvl: 0.16 },
      { name: 'Éperons d\'Or', type: 'PASSIVE (2★)', desc: 'Augmente la vitesse de marche 3D (+7% par rang).', stat: 'speed', perLvl: 0.07 },
      { name: 'Lances de l\'Aube', type: 'PASSIVE (3★)', desc: 'Augmente l\'Attaque de la Légion (+8% par rang).', stat: 'atk', perLvl: 0.08 },
      { name: 'Escadron Royal', type: 'PASSIVE (4★)', desc: 'Augmente la capacité max de troupes (+650 par rang).', stat: 'cap', perLvl: 650 }
    ],
    expertise: { name: 'Tonnerre des Plaines', desc: 'ÉVEIL (5-5-5-5) : +20% Vitesse de marche & +25% Attaque !' }
  },
  {
    id: 'seraia',
    name: 'Seraïa des Flammes',
    title: 'Intendante & Mage Solaire',
    rarity: 'epic',
    rarityLabel: 'ÉPIQUE',
    specialty: ['Soutien', 'Récolte', 'Compétence'],
    unitPref: 'any',
    avatar: '🔥',
    color: '#a855f7',
    unlockedByDefault: false,
    unlockCostSculptures: 5,
    lore: 'Érudite de la Route d\'Or, Seraïa maîtrise autant la logistique des caravanes que la magie de soutien.',
    skills: [
      { name: 'Embrasement Runique', type: 'ACTIVE', desc: 'Vague arcanique amplifiant la puissance (+14% par rang).', stat: 'skillDmg', perLvl: 0.14 },
      { name: 'Maîtresse des Convois', type: 'PASSIVE (2★)', desc: 'Accélère la récolte sur les filons 3D (+22% par rang).', stat: 'gather', perLvl: 0.22 },
      { name: 'Flambeau de Rage', type: 'PASSIVE (3★)', desc: 'Accélère le gain de Rage de la Légion (+12% par rang).', stat: 'rage', perLvl: 0.12 },
      { name: 'Bénédiction d\'Or', type: 'PASSIVE (4★)', desc: 'Réduit les dégâts subis (-5% par rang).', stat: 'def', perLvl: 0.05 }
    ],
    expertise: { name: 'Flamme d\'Abondance', desc: 'ÉVEIL (5-5-5-5) : +50% Récolte & +25% Gain de Rage !' }
  },
  {
    id: 'gromm',
    name: 'Gromm Marteau-de-Givre',
    title: 'Chasseur de Mammouths',
    rarity: 'epic',
    rarityLabel: 'ÉPIQUE',
    specialty: ['Chasse', 'Infanterie', 'Barbares'],
    unitPref: 'any',
    avatar: '🪓',
    color: '#c084fc',
    unlockedByDefault: false,
    unlockCostSculptures: 5,
    lore: 'Ancien chasseur des glaciers, Gromm est redouté de tous les Mammouths Géants et chefs pillards.',
    skills: [
      { name: 'Brise-Glace', type: 'ACTIVE', desc: 'Frappe sismique au marteau (+15% par rang).', stat: 'skillDmg', perLvl: 0.15 },
      { name: 'Tueur de Béhémoths', type: 'PASSIVE (2★)', desc: 'Dégâts massifs contre Barbares, Mammouths & Ignis (+16% par rang).', stat: 'pve', perLvl: 0.16 },
      { name: 'Peau de Givre', type: 'PASSIVE (3★)', desc: 'Réduit les dégâts subis (-5% par rang).', stat: 'def', perLvl: 0.05 },
      { name: 'Trophée de Chasse', type: 'PASSIVE (4★)', desc: 'Augmente l\'Attaque globale (+6% par rang).', stat: 'atk', perLvl: 0.06 }
    ],
    expertise: { name: 'Fléau des Géants', desc: 'ÉVEIL (5-5-5-5) : +45% Dégâts contre Barbares, Mammouths & Ignis !' }
  }
];

export class CommanderSystem {
  constructor() {
    // Player's RoK-style Commander Inventory (earned via quests, battles, caravans, mammoths, Tavern!)
    this.inventory = {
      xpTomes: 12,       // Tomes d'XP (each gives +1 level & +1 Talent Point!)
      starMedals: 6,     // Étoiles Dorées ⭐ (for promoting 1★ -> 6★)
      sculptures: 10,    // Sculptures Universelles (for upgrading skills 1/5 -> 5/5 & unlocking)
      goldKeys: 3        // Clés d'Or pour la Taverne (Coffres Dorés!)
    };

    // Per-commander live state
    this.commanders = {};
    COMMANDER_DEFS.forEach((def) => {
      this.commanders[def.id] = {
        ...def,
        unlocked: !!def.unlockedByDefault,
        level: def.unlockedByDefault ? 3 : 1,
        stars: 1,                  // 1..6★
        skillLevels: [1, 0, 0, 0], // Skill 1 starts at 1/5; Skills 2-4 unlock at 2★, 3★, 4★!
        talents: {},               // nodeId -> rank (0..max)
        talentPointsSpent: 0
      };
    });

    // Legion Pairings: Primary + Secondary Commander (RoK style! Secondary unlocks when Primary >= 3★!)
    this.assignments = {
      legion_inf: { primary: 'aldric', secondary: null },
      legion_arc: { primary: 'sylvara', secondary: null },
      legion_cav: { primary: 'valkor', secondary: null }
    };
  }

  get(id) {
    return this.commanders[id] || null;
  }

  getAll() {
    return Object.values(this.commanders);
  }

  getMaxLevelForStars(stars) {
    return stars * 10; // 1★:10, 2★:20, 3★:30, 4★:40, 5★:50, 6★:60
  }

  getAvailableTalentPoints(cmd) {
    // 1 Talent point per level (starting from level 1 = 1 pt, up to level 60)
    return Math.max(0, cmd.level - cmd.talentPointsSpent);
  }

  isExpertiseAwakened(cmd) {
    return cmd.stars >= 4 && cmd.skillLevels.every((lv) => lv >= 5);
  }

  unlockCommander(id, freeUnlock = false) {
    const c = this.commanders[id];
    if (!c || c.unlocked) return { ok: false, msg: 'Déjà débloqué.' };
    if (!freeUnlock) {
      if (this.inventory.sculptures < c.unlockCostSculptures) {
        return { ok: false, msg: `Il faut ${c.unlockCostSculptures} Sculptures (vous en avez ${this.inventory.sculptures}).` };
      }
      this.inventory.sculptures -= c.unlockCostSculptures;
    }
    c.unlocked = true;
    c.level = Math.max(c.level, 3);
    c.stars = Math.max(c.stars, 1);
    c.skillLevels[0] = Math.max(1, c.skillLevels[0]);
    return { ok: true, msg: `${c.name} a rejoint votre royaume !` };
  }

  levelUpCommander(id, count = 1) {
    const c = this.commanders[id];
    if (!c || !c.unlocked) return { ok: false, msg: 'Commandant verrouillé.' };
    const maxLvl = this.getMaxLevelForStars(c.stars);
    if (c.level >= maxLvl) {
      return { ok: false, msg: `Plafond Niv.${maxLvl} atteint ! Promouvez-le à ${c.stars + 1}★ avec des Étoiles ⭐.` };
    }
    const toSpend = Math.min(count, maxLvl - c.level, this.inventory.xpTomes);
    if (toSpend <= 0) return { ok: false, msg: 'Plus de Tomes d\'XP ! Battez des Barbares ou ouvrez des Coffres d\'Or.' };
    this.inventory.xpTomes -= toSpend;
    c.level += toSpend;
    return { ok: true, gained: toSpend, msg: `${c.name} passe Niveau ${c.level} (+${toSpend} Pt de Talent) !` };
  }

  promoteStar(id) {
    const c = this.commanders[id];
    if (!c || !c.unlocked) return { ok: false, msg: 'Commandant verrouillé.' };
    if (c.stars >= 6) return { ok: false, msg: 'Déjà au rang maximum (6★) !' };
    const cost = c.stars; // 1★->2★ costs 1 star, 2★->3★ costs 2 stars, etc.
    if (this.inventory.starMedals < cost) {
      return { ok: false, msg: `Il faut ${cost} Étoile(s) ⭐ (vous en avez ${this.inventory.starMedals}).` };
    }
    this.inventory.starMedals -= cost;
    c.stars++;
    let unlockMsg = '';
    if (c.stars === 2 && c.skillLevels[1] === 0) { c.skillLevels[1] = 1; unlockMsg = ` Compétence « ${c.skills[1].name} » débloquée !`; }
    else if (c.stars === 3) {
      if (c.skillLevels[2] === 0) c.skillLevels[2] = 1;
      unlockMsg = ` Compétence « ${c.skills[2].name} » + Slot Commandant Secondaire débloqués !`;
    } else if (c.stars === 4 && c.skillLevels[3] === 0) {
      c.skillLevels[3] = 1; unlockMsg = ` Compétence « ${c.skills[3].name} » débloquée !`;
    } else if (c.stars === 5) {
      unlockMsg = ' +15% Capacité d\'Armée débloquée !';
    } else if (c.stars === 6) {
      unlockMsg = ' Rang Légendaire 6★ atteint (+20% Attaque) !';
    }
    return { ok: true, msg: `⭐ ${c.name} promu à ${c.stars}★ !${unlockMsg}` };
  }

  upgradeSkill(id, skillIdx) {
    const c = this.commanders[id];
    if (!c || !c.unlocked) return { ok: false, msg: 'Commandant verrouillé.' };
    const reqStars = skillIdx + 1;
    if (c.stars < reqStars) return { ok: false, msg: `Requiert ${reqStars}★ pour débloquer cette compétence.` };
    const curLv = c.skillLevels[skillIdx];
    if (curLv >= 5) return { ok: false, msg: 'Compétence déjà au niveau max (5/5).' };
    const cost = curLv + 1; // Lv1->2 costs 2 sculptures, Lv2->3 costs 3, etc.
    if (this.inventory.sculptures < cost) {
      return { ok: false, msg: `Il faut ${cost} Sculptures (vous en avez ${this.inventory.sculptures}).` };
    }
    this.inventory.sculptures -= cost;
    c.skillLevels[skillIdx]++;
    const awakened = this.isExpertiseAwakened(c);
    return {
      ok: true,
      msg: awakened
        ? `🌟 EXPERTISE ÉVEILLÉE : ${c.expertise.name} !`
        : `${c.skills[skillIdx].name} passe au rang ${c.skillLevels[skillIdx]}/5 !`
    };
  }

  canUpgradeTalentNode(cmd, node) {
    if (!cmd || !cmd.unlocked) return false;
    if (this.getAvailableTalentPoints(cmd) <= 0) return false;
    const cur = cmd.talents[node.id] || 0;
    if (cur >= node.max) return false;
    if (node.req && (cmd.talents[node.req] || 0) < 1) return false;
    return true;
  }

  investTalent(id, nodeId) {
    const c = this.commanders[id];
    if (!c || !c.unlocked) return { ok: false, msg: 'Commandant verrouillé.' };
    let targetNode = null;
    for (const br of TALENT_BRANCHES) {
      const found = br.nodes.find((n) => n.id === nodeId);
      if (found) { targetNode = found; break; }
    }
    if (!targetNode) return { ok: false, msg: 'Talent introuvable.' };
    if (!this.canUpgradeTalentNode(c, targetNode)) {
      return { ok: false, msg: 'Débloquez d\'abord le talent précédent ou gagnez des Points de Talent (Tomes d\'XP).' };
    }
    c.talents[nodeId] = (c.talents[nodeId] || 0) + 1;
    c.talentPointsSpent++;
    return { ok: true, msg: `Talent « ${targetNode.name} » (${c.talents[nodeId]}/${targetNode.max}) activé !` };
  }

  resetTalents(id) {
    const c = this.commanders[id];
    if (!c || c.talentPointsSpent === 0) return { ok: false, msg: 'Aucun point de talent à réinitialiser.' };
    c.talents = {};
    c.talentPointsSpent = 0;
    return { ok: true, msg: `Arbre de Talents de ${c.name} réinitialisé gratuitement !` };
  }

  assignToLegion(legionId, role, commanderId) {
    const pair = this.assignments[legionId];
    if (!pair) return { ok: false, msg: 'Légion introuvable.' };
    const c = this.commanders[commanderId];
    if (!c || !c.unlocked) return { ok: false, msg: 'Débloquez ce commandant d\'abord.' };

    if (role === 'secondary') {
      const pri = this.commanders[pair.primary];
      if (!pri || pri.stars < 3) {
        return { ok: false, msg: `Promouvez ${pri ? pri.name : 'le commandant principal'} à 3★ ⭐ pour débloquer le Commandant Secondaire !` };
      }
      if (pair.primary === commanderId) return { ok: false, msg: 'Déjà Commandant Principal de cette Légion.' };
      // Remove from other secondary slots if needed
      Object.values(this.assignments).forEach((p) => { if (p.secondary === commanderId) p.secondary = null; });
      pair.secondary = commanderId;
      return { ok: true, msg: `${c.name} assigné en Commandant Secondaire !` };
    } else {
      if (pair.secondary === commanderId) pair.secondary = null;
      pair.primary = commanderId;
      return { ok: true, msg: `${c.name} commande désormais cette Légion !` };
    }
  }

  /**
   * Opens a Golden Tavern Chest (Clé d'Or) — authentic Rise of Kingdoms Tavern gacha loot!
   */
  openGoldenChest() {
    if (this.inventory.goldKeys <= 0) return { ok: false, msg: 'Aucune Clé d\'Or ! Gagnez-en en combat ou achetez-en avec des Gemmes.' };
    this.inventory.goldKeys--;
    const xpGained = 3 + Math.floor(Math.random() * 4);
    const starsGained = 1 + Math.floor(Math.random() * 3);
    const sculpGained = 3 + Math.floor(Math.random() * 4);
    this.inventory.xpTomes += xpGained;
    this.inventory.starMedals += starsGained;
    this.inventory.sculptures += sculpGained;

    // 35% chance to directly recruit a locked Epic commander!
    let bonusHero = null;
    const lockedEpics = this.getAll().filter((c) => !c.unlocked && c.rarity === 'epic');
    if (lockedEpics.length > 0 && Math.random() < 0.45) {
      const pick = lockedEpics[Math.floor(Math.random() * lockedEpics.length)];
      this.unlockCommander(pick.id, true);
      bonusHero = pick;
    }
    return {
      ok: true,
      xpGained, starsGained, sculpGained, bonusHero,
      msg: bonusHero
        ? `🎉 COFFRE D'OR LÉGENDAIRE ! ${bonusHero.name} recruté + ${sculpGained} Sculptures, ${starsGained}⭐, ${xpGained} Tomes XP !`
        : `🎁 Coffre d'Or : +${sculpGained} Sculptures · +${starsGained} Étoiles ⭐ · +${xpGained} Tomes d'XP !`
    };
  }

  /**
   * Computes aggregated real-time combat & march bonuses for a Legion from BOTH
   * Primary Commander (Skills + Stars + Full Talent Tree) AND Secondary Commander (Skills + Expertise)!
   * (Authentic Rise of Kingdoms rule: Primary contributes Skills + Talents; Secondary contributes Skills!)
   */
  getLegionBonuses(legionId) {
    const out = { atk: 0, def: 0, skillDmg: 0, rage: 0, pve: 0, speed: 0, gather: 0, cap: 0, power: 0 };
    const pair = this.assignments[legionId];
    if (!pair) return out;

    const applySkillsAndStars = (cmd, includeTalents) => {
      if (!cmd || !cmd.unlocked) return;
      out.power += cmd.level * 120 + cmd.stars * 450 + cmd.skillLevels.reduce((s, v) => s + v, 0) * 180;
      if (cmd.stars >= 5) out.cap += 1500;
      if (cmd.stars >= 6) out.atk += 0.20;

      // 4 Commander Skills
      cmd.skills.forEach((sk, idx) => {
        const lv = cmd.skillLevels[idx] || 0;
        if (lv > 0 && out[sk.stat] !== undefined) {
          out[sk.stat] += sk.perLvl * lv;
        }
      });

      // Expertise (5-5-5-5)
      if (this.isExpertiseAwakened(cmd)) {
        out.atk += 0.25;
        out.skillDmg += 0.25;
        out.power += 2500;
      }

      // Talent Tree (Primary Commander only, authentic RoK!)
      if (includeTalents) {
        TALENT_BRANCHES.forEach((br) => {
          br.nodes.forEach((node) => {
            const rank = cmd.talents[node.id] || 0;
            if (rank > 0 && out[node.stat] !== undefined) {
              out[node.stat] += node.perLvl * rank;
              if (node.id === 'm5') out.gather += 0.25;
            }
          });
        });
      }
    };

    applySkillsAndStars(this.commanders[pair.primary], true);
    if (pair.secondary) applySkillsAndStars(this.commanders[pair.secondary], false);
    return out;
  }

  getTotalCommanderPower() {
    let tot = 0;
    this.getAll().forEach((c) => {
      if (!c.unlocked) return;
      tot += c.level * 110 + c.stars * 420 + c.skillLevels.reduce((s, v) => s + v, 0) * 160 + c.talentPointsSpent * 90;
    });
    return tot;
  }
}
