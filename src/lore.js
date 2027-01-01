/**
 * CHRONIQUES DE VALDRIS — LORE & DIDACTICIEL PROGRESSIF (DÉPART DE ZÉRO)
 */

export const PROLOGUE_DATA = {
  era: 'AN 412 · L\'ÈRE DES CENDRES',
  title: 'CHRONIQUES DE VALDRIS — PROLOGUE BD',
  panels: [
    {
      sceneIcon: '🌋🐉',
      speaker: 'IGNIS & LE CATACLYSME',
      bg: 'linear-gradient(135deg, #3b1814, #1e1118)',
      text: '« Lorsque le Mont Caldeira s\'est fendu, Ignis a rasé les cités royales et réveillé les 6 Béhémoths des Biomes ! »'
    },
    {
      sceneIcon: '🏰⚔️',
      speaker: 'MALAKOR [DRK] & MORWENNA [ARC]',
      bg: 'linear-gradient(135deg, #1b283f, #111927)',
      text: '« Chaque seigneur repart de zéro sur ses terres ! Hordes barbares et monstres rôdent entre chaque province… »'
    },
    {
      sceneIcon: '📜⛵',
      speaker: 'LYRA, SCRIBE DE VALDRIS',
      bg: 'linear-gradient(135deg, #183629, #10201a)',
      text: '« Rebâtis ta cité carrée, forme tes légions et débloque le Bateau de l\'Alliance pour conquérir Valdris ! »'
    }
  ]
};

export const LORE_CHAPTERS = [
  {
    id: 'ch1',
    era: 'CHRONIQUE I · LES ORIGINES',
    title: 'La Brisure du Mont Caldeira',
    unlockedBy: 'Débloqué dès le début',
    isUnlocked: () => true,
    body: 'Pendant trois siècles, le Sanctuaire de l\'Aube maintenait en sommeil les braises souterraines de Valdris. Lorsque le Sceau Solaire se brisa lors de la Nuit Rouge, Ignis jaillit du cratère volcanique. Les routes royales furent coupées, laissant les survivants rebâtir des bastions fortifiés au bord de la rivière d\'Azur.'
  },
  {
    id: 'ch2',
    era: 'CHRONIQUE II · LES TROIS MAISONS',
    title: 'Valdris, le Bastion Rouge & Aurelia',
    unlockedBy: 'Construisez votre 1er bâtiment dans le village',
    isUnlocked: (s) => s.stats.buildingsBuilt >= 1,
    body: 'Trois seigneurs revendiquent l\'héritage de la vallée : Vous, dernier héritier de la Citadelle de Valdris ; Baron Malakor [DRK], chef de la Légion de Fer qui ne respecte que l\'acier ; et Dame Morwenna [ARC], Gardienne des Tours d\'Aurelia, prête à sceller une alliance contre la menace des Béhémoths.'
  },
  {
    id: 'ch3',
    era: 'CHRONIQUE III · LA ROUTE D\'OR',
    title: 'Le Serment des Caravanes Marchandes',
    unlockedBy: 'Terminez ou lancez une Escorte de Caravane',
    isUnlocked: (s) => s.stats.caravansStarted >= 1,
    body: 'Entre la Citadelle de Valdris et la Cité d\'Aurelia serpente la Route d\'Or. Les chariots chargés de vivres et de lingots sont la survie des royaumes libres — mais les pillards gobelins guettent chaque pont et chaque bosquet. Seules des légions mobiles peuvent escorter un convoi jusqu\'à bon port.'
  },
  {
    id: 'ch4',
    era: 'CHRONIQUE IV · LES BÉHÉMOTHS',
    title: 'Mammouths Givre-Cendres & Ignis l\'Ancien',
    unlockedBy: 'Affrontez un Mammouth Géant ou le Dragon Ignis',
    isUnlocked: (s) => s.stats.mammothsSlain >= 1 || s.stats.dragonSlain >= 1 || s.stats.armiesDefeated >= 1,
    body: 'Chassés de leurs glaciers par la chaleur du volcan, les Mammouths Géants piétinent désormais les plaines du Nord — leurs défenses et leur viande nourrissent des armées entières. Mais le véritable maître du cataclysme reste Ignis, qui ne tombera que sous un Ralliement d\'armées unies.'
  }
];

export const TUTORIAL_STEPS = [
  {
    id: 'enter_village',
    stepNum: 1,
    title: 'Inspecter votre Village (Départ de zéro)',
    speaker: 'Lyra, Scribe de l\'Aube',
    text: 'Seigneur ! Notre cité a été rasée par les cendres. Il ne reste que la Citadelle Niv.1. Touchez votre village (ou le bouton rond « Mon Village » en bas à gauche) pour ouvrir le plan de construction.',
    actionLabel: 'Ouvrir Mon Village',
    actionKey: 'open_village',
    reward: { food: 250, wood: 250, gold: 150 },
    isDone: (s) => s.stats.visitedVillage >= 1
  },
  {
    id: 'build_first',
    stepNum: 2,
    title: 'Construire votre premier bâtiment 3D',
    speaker: 'Lyra, Scribe de l\'Aube',
    text: 'Dans votre plan de village, touchez une dalle lumineuse « + » (ou le bouton « Construire ») pour bâtir votre Caserne ou votre Champ de Tir. Chaque bâtiment débloque de nouvelles forces !',
    actionLabel: 'Ouvrir Construire',
    actionKey: 'open_build',
    reward: { food: 300, wood: 300, gold: 250, gems: 30 },
    isDone: (s) => s.stats.buildingsBuilt >= 1
  },
  {
    id: 'upgrade_first',
    stepNum: 3,
    title: 'Améliorer un bâtiment',
    speaker: 'Lyra, Scribe de l\'Aube',
    text: 'Parfait ! Maintenant, touchez la Citadelle (ou le bâtiment que vous venez de poser) en 3D et appuyez sur « Améliorer » pour augmenter sa puissance et la capacité de vos légions.',
    actionLabel: 'Sélectionner Citadelle',
    actionKey: 'focus_citadel',
    reward: { food: 350, wood: 350, gold: 300, gems: 40 },
    isDone: (s) => s.stats.upgradesDone >= 1
  },
  {
    id: 'train_troops',
    stepNum: 4,
    title: 'Former de nouvelles troupes',
    speaker: 'Lyra, Scribe de l\'Aube',
    text: 'Votre avant-garde est encore réduite ! Touchez votre Caserne ou Citadelle et cliquez sur « Former Troupes » pour grossir votre armée (et construire un Champ de Tir ou des Écuries débloque Archers & Cavalerie !).',
    actionLabel: 'Former des Troupes',
    actionKey: 'train_now',
    reward: { food: 400, wood: 400, gold: 350, gems: 50 },
    isDone: (s) => s.stats.troopsTrained >= 1
  },
  {
    id: 'first_battle',
    stepNum: 5,
    title: 'Sortir sur la Carte & Repousser les Pillards',
    speaker: 'Lyra, Scribe de l\'Aube',
    text: 'Retournez sur la Carte du Monde (« Carte » en bas à gauche) et lancez un assaut avec votre armée contre une Horde Barbare qui menace nos terres !',
    actionLabel: 'Aller sur la Carte',
    actionKey: 'go_world_attack',
    reward: { food: 500, wood: 500, gold: 450, gems: 60 },
    isDone: (s) => s.stats.armiesDefeated >= 1
  },
  {
    id: 'first_event',
    stepNum: 6,
    title: 'Participer à un Événement du Royaume',
    speaker: 'Lyra, Scribe de l\'Aube',
    text: 'Nos éclaireurs signalent une Caravane Marchande à escorter et une harde de Mammouths Géants ! Ouvrez « Événements » en haut à droite pour lancer votre première expédition !',
    actionLabel: 'Ouvrir Événements',
    actionKey: 'open_events',
    reward: { food: 700, wood: 700, gold: 700, gems: 120 },
    isDone: (s) => s.stats.caravansStarted >= 1 || s.stats.mammothsSlain >= 1
  }
];
