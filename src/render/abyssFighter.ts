import { getAbyssEncounter, type AbyssBody, type AbyssGear } from '../game/abyssEncounters';
import type { RealmId } from '../game/types';

type Shade = 'steel' | 'armor' | 'dark' | 'accent';
export type AbyssArmorPiece = readonly [x: number, y: number, width: number, height: number, shade: Shade];

interface BodyDesign {
  torso: readonly [width: number, height: number];
  helmet: readonly AbyssArmorPiece[];
  silhouette?: readonly AbyssArmorPiece[];
  armor?: readonly AbyssArmorPiece[];
  stance?: 'wide' | 'low' | 'hover';
}

// Each design attaches to the original head, shoulder, hips, and fist joints.
// Coordinates are in the same pixel grid as the early league fighters.
const DESIGNS: Record<AbyssBody, BodyDesign> = {
  captain: {
    torso: [10, 11],
    helmet: [[-2, -2, 11, 3, 'dark'], [0, -5, 7, 4, 'armor'], [5, 3, 2, 2, 'dark']],
    silhouette: [[-8, 0, 7, 13, 'dark'], [-9, 11, 4, 3, 'accent']],
    armor: [[3, 1, 3, 7, 'dark'], [3, 8, 5, 2, 'accent']],
  },
  knight: {
    torso: [12, 11],
    helmet: [[-1, 0, 10, 7, 'armor'], [2, -4, 4, 5, 'accent'], [5, 3, 4, 1, 'dark']],
    silhouette: [[-5, 0, 7, 5, 'steel'], [10, 0, 5, 5, 'armor']],
    armor: [[2, 4, 8, 5, 'armor'], [4, 5, 3, 1, 'accent']],
  },
  walker: {
    torso: [11, 9], stance: 'low',
    helmet: [[-1, 1, 10, 6, 'steel'], [5, -3, 2, 4, 'armor'], [6, 3, 4, 2, 'accent']],
    silhouette: [[-5, 4, 3, 11, 'steel'], [-7, 11, 4, 6, 'dark'], [12, 3, 3, 10, 'armor']],
    armor: [[0, 1, 4, 4, 'steel'], [7, 1, 4, 4, 'steel'], [4, 5, 3, 2, 'dark']],
  },
  turret: {
    torso: [14, 11], stance: 'wide',
    helmet: [[-3, -2, 12, 8, 'armor'], [5, 0, 11, 4, 'steel'], [8, 1, 7, 1, 'dark'], [4, 5, 3, 1, 'accent']],
    silhouette: [[-4, -4, 5, 14, 'dark'], [-5, -6, 5, 3, 'steel']],
    armor: [[3, 4, 8, 5, 'steel'], [5, 5, 4, 2, 'accent']],
  },
  roller: {
    torso: [16, 12], stance: 'low',
    helmet: [[-2, 0, 11, 5, 'armor'], [3, 2, 7, 2, 'dark'], [6, 2, 2, 1, 'accent']],
    silhouette: [[-4, 11, 22, 6, 'dark'], [-2, 12, 18, 2, 'steel'], [-2, 15, 18, 1, 'armor']],
    armor: [[1, 2, 14, 3, 'steel'], [2, 6, 4, 3, 'dark'], [10, 6, 4, 3, 'dark']],
  },
  hound: {
    torso: [11, 10], stance: 'low',
    helmet: [[0, -5, 3, 5, 'armor'], [5, -4, 2, 4, 'dark'], [3, 2, 9, 5, 'armor'], [9, 2, 3, 2, 'dark'], [5, 6, 6, 1, 'steel'], [4, 2, 2, 1, 'accent']],
    silhouette: [[-8, 10, 8, 3, 'armor'], [-10, 8, 4, 3, 'dark']],
    armor: [[1, 2, 7, 2, 'armor'], [2, 6, 6, 2, 'dark']],
  },
  wraith: {
    torso: [8, 12], stance: 'hover',
    helmet: [[-3, -3, 11, 4, 'dark'], [-3, 0, 3, 10, 'dark'], [7, 1, 3, 8, 'dark'], [2, 2, 5, 2, 'armor'], [5, 2, 2, 1, 'accent']],
    silhouette: [[-5, 0, 10, 21, 'dark'], [-7, 10, 4, 11, 'armor'], [-8, 16, 3, 8, 'dark']],
    armor: [[2, 1, 3, 10, 'steel'], [4, 4, 3, 3, 'accent']],
  },
  crab: {
    torso: [15, 10], stance: 'wide',
    helmet: [[-3, -2, 13, 6, 'armor'], [0, -3, 3, 3, 'dark'], [7, -3, 3, 3, 'dark'], [4, 3, 5, 1, 'accent']],
    silhouette: [[-8, -1, 8, 6, 'armor'], [-8, 3, 4, 6, 'dark'], [12, -1, 6, 6, 'armor']],
    armor: [[2, 3, 11, 4, 'armor'], [4, 4, 7, 1, 'accent']],
  },
  golem: {
    torso: [16, 14], stance: 'wide',
    helmet: [[-2, -2, 12, 9, 'armor'], [2, 2, 6, 3, 'dark'], [4, 3, 3, 1, 'accent']],
    silhouette: [[-6, -2, 8, 7, 'armor'], [12, -3, 7, 8, 'steel']],
    armor: [[1, 1, 3, 11, 'dark'], [6, 4, 5, 5, 'steel'], [7, 5, 3, 3, 'accent'], [12, 1, 3, 11, 'dark']],
  },
  obelisk: {
    torso: [10, 15],
    helmet: [[2, -8, 4, 5, 'steel'], [0, -5, 8, 5, 'armor'], [-1, -1, 10, 8, 'dark'], [3, 1, 3, 4, 'accent']],
    silhouette: [[-5, 1, 4, 18, 'armor'], [10, 1, 3, 17, 'dark']],
    armor: [[3, 1, 4, 12, 'steel'], [4, 3, 2, 2, 'accent'], [4, 8, 2, 3, 'dark']],
  },
  winged: {
    torso: [9, 10], stance: 'hover',
    helmet: [[-2, 0, 10, 5, 'steel'], [6, 3, 6, 3, 'armor'], [5, 1, 2, 2, 'accent']],
    silhouette: [[-11, -8, 6, 5, 'steel'], [-9, -5, 9, 7, 'armor'], [-11, 2, 10, 3, 'dark'], [-8, 5, 7, 3, 'steel'], [8, -6, 6, 5, 'armor']],
    armor: [[2, 2, 5, 5, 'steel'], [3, 3, 3, 2, 'accent']],
  },
  serpent: {
    torso: [9, 12], stance: 'low',
    helmet: [[-2, -1, 11, 7, 'armor'], [6, 4, 7, 3, 'dark'], [8, 5, 4, 1, 'steel'], [5, 2, 3, 1, 'accent']],
    silhouette: [[-5, 6, 6, 9, 'armor'], [-10, 12, 8, 4, 'armor'], [-14, 10, 6, 4, 'dark'], [-14, 11, 3, 1, 'accent']],
    armor: [[2, 3, 5, 2, 'steel'], [3, 6, 5, 2, 'armor'], [2, 9, 5, 2, 'steel']],
  },
  orb: {
    torso: [13, 12], stance: 'hover',
    helmet: [[0, -3, 8, 2, 'steel'], [-2, -1, 12, 8, 'armor'], [0, 7, 8, 2, 'dark'], [2, 1, 7, 4, 'dark'], [4, 2, 3, 2, 'accent']],
    silhouette: [[-4, 1, 3, 8, 'steel'], [14, 1, 3, 8, 'steel']],
    armor: [[3, 1, 7, 8, 'dark'], [5, 3, 3, 4, 'accent']],
  },
  drone: {
    torso: [8, 9], stance: 'hover',
    helmet: [[-4, 0, 16, 5, 'steel'], [-2, 2, 12, 2, 'dark'], [5, 2, 4, 1, 'accent']],
    silhouette: [[-7, -4, 7, 4, 'armor'], [-5, 0, 3, 6, 'steel'], [8, -3, 7, 4, 'armor'], [10, 1, 3, 5, 'steel']],
    armor: [[2, 2, 4, 4, 'dark'], [3, 3, 2, 2, 'accent']],
  },
  octopus: {
    torso: [10, 12], stance: 'hover',
    helmet: [[-2, -3, 11, 5, 'armor'], [0, 2, 9, 5, 'armor'], [-2, 6, 2, 6, 'dark'], [7, 6, 3, 7, 'armor'], [4, 2, 3, 2, 'accent']],
    silhouette: [[-8, 3, 8, 3, 'armor'], [-8, 6, 3, 9, 'dark'], [10, 4, 6, 3, 'armor'], [13, 7, 3, 6, 'dark']],
    armor: [[2, 1, 6, 8, 'dark'], [5, 4, 2, 3, 'accent']],
  },
  dreadnought: {
    torso: [17, 14], stance: 'wide',
    helmet: [[-6, -5, 19, 3, 'dark'], [-4, -9, 16, 5, 'armor'], [1, -7, 5, 2, 'accent'], [-2, 6, 12, 7, 'dark'], [1, 10, 2, 3, 'accent'], [7, 10, 2, 3, 'accent']],
    silhouette: [[-9, -4, 7, 18, 'armor'], [-8, 0, 7, 4, 'steel'], [12, -4, 8, 7, 'dark']],
    armor: [[1, 1, 5, 10, 'dark'], [7, 1, 8, 3, 'steel'], [9, 6, 5, 3, 'accent']],
  },
  steamLord: {
    torso: [15, 14], stance: 'wide',
    helmet: [[-4, -3, 16, 3, 'steel'], [-2, -12, 12, 8, 'dark'], [-1, -6, 10, 2, 'armor'], [6, 2, 4, 3, 'accent']],
    silhouette: [[-7, -7, 5, 15, 'armor'], [-8, -8, 6, 3, 'steel'], [12, -5, 5, 13, 'dark']],
    armor: [[2, 2, 10, 8, 'dark'], [4, 3, 6, 5, 'steel'], [6, 4, 2, 2, 'accent']],
  },
  vampire: {
    torso: [11, 13], stance: 'hover',
    helmet: [[-1, -4, 10, 4, 'dark'], [-4, 4, 4, 8, 'armor'], [7, 4, 5, 8, 'armor'], [5, 3, 3, 1, 'accent'], [7, 6, 1, 2, 'steel']],
    silhouette: [[-10, -3, 6, 17, 'dark'], [-13, 8, 10, 7, 'armor'], [-13, 15, 12, 8, 'dark'], [9, 5, 8, 14, 'armor'], [13, 16, 5, 5, 'dark']],
    armor: [[2, 1, 7, 4, 'steel'], [4, 3, 3, 7, 'accent']],
  },
  sphinx: {
    torso: [14, 13], stance: 'wide',
    helmet: [[-5, -4, 18, 5, 'armor'], [1, -8, 4, 4, 'accent'], [-5, 1, 4, 9, 'steel'], [10, 1, 4, 9, 'steel'], [1, 5, 9, 2, 'dark']],
    silhouette: [[-10, -6, 7, 12, 'steel'], [-12, 1, 8, 4, 'armor'], [12, -4, 7, 10, 'steel']],
    armor: [[0, 1, 14, 3, 'accent'], [2, 6, 10, 5, 'steel'], [5, 7, 4, 2, 'dark']],
  },
  leviathan: {
    torso: [17, 14], stance: 'wide',
    helmet: [[-4, -8, 3, 9, 'steel'], [6, -7, 3, 8, 'steel'], [-3, 0, 13, 7, 'armor'], [6, 3, 9, 4, 'dark'], [11, 5, 3, 1, 'steel'], [5, 2, 4, 1, 'accent']],
    silhouette: [[-12, -8, 4, 9, 'dark'], [-11, -3, 11, 8, 'armor'], [-12, 8, 8, 4, 'dark'], [-14, 12, 7, 4, 'armor'], [14, -6, 5, 9, 'armor']],
    armor: [[3, 2, 11, 3, 'steel'], [5, 6, 9, 2, 'armor'], [6, 9, 8, 2, 'steel']],
  },
  iceQueen: {
    torso: [11, 13], stance: 'hover',
    helmet: [[-4, -6, 4, 8, 'steel'], [2, -10, 4, 10, 'accent'], [8, -7, 3, 8, 'steel'], [-2, -1, 12, 2, 'steel']],
    silhouette: [[-7, -4, 4, 13, 'steel'], [-10, 3, 6, 14, 'armor'], [-12, 12, 9, 9, 'dark'], [11, 3, 5, 15, 'steel']],
    armor: [[1, 1, 9, 4, 'steel'], [4, 4, 3, 7, 'accent']],
  },
  roulette: {
    torso: [12, 12],
    helmet: [[-4, -2, 16, 3, 'dark'], [-1, -9, 10, 7, 'armor'], [0, -4, 8, 2, 'accent'], [4, 2, 5, 3, 'steel']],
    silhouette: [[-10, -4, 4, 13, 'armor'], [-8, -7, 9, 4, 'accent'], [-8, 9, 9, 4, 'accent'], [-8, 2, 7, 4, 'steel']],
    armor: [[3, 1, 6, 8, 'steel'], [5, 3, 2, 8, 'accent']],
  },
  deepGod: {
    torso: [16, 14], stance: 'wide',
    helmet: [[-4, -5, 15, 6, 'armor'], [-4, 0, 4, 8, 'dark'], [8, 0, 4, 9, 'dark'], [2, 4, 8, 7, 'armor'], [3, 2, 6, 2, 'accent']],
    silhouette: [[-10, -3, 10, 4, 'armor'], [-10, 0, 4, 10, 'dark'], [-9, 7, 8, 4, 'armor'], [14, -2, 6, 4, 'armor'], [17, 2, 4, 9, 'dark']],
    armor: [[2, 1, 11, 3, 'steel'], [4, 5, 8, 6, 'armor'], [7, 6, 3, 3, 'accent']],
  },
  archangel: {
    torso: [12, 13], stance: 'hover',
    helmet: [[-3, -9, 15, 2, 'accent'], [-2, -1, 12, 7, 'steel'], [2, 2, 7, 2, 'dark'], [5, 2, 2, 1, 'accent']],
    silhouette: [[-14, -8, 4, 7, 'steel'], [-11, -6, 5, 11, 'steel'], [-8, -4, 7, 14, 'armor'], [-12, 6, 8, 3, 'steel'], [12, -6, 5, 10, 'steel'], [15, -8, 4, 6, 'armor']],
    armor: [[1, 1, 10, 4, 'steel'], [4, 4, 4, 6, 'accent']],
  },
  singularity: {
    torso: [15, 14], stance: 'hover',
    helmet: [[-4, -5, 5, 7, 'armor'], [8, -5, 5, 7, 'armor'], [-1, -2, 11, 8, 'dark'], [2, 2, 8, 2, 'accent']],
    silhouette: [[-10, -4, 6, 14, 'dark'], [-9, -7, 9, 3, 'accent'], [-3, 12, 7, 3, 'accent'], [14, 0, 6, 10, 'armor'], [13, 10, 6, 3, 'steel']],
    armor: [[2, 1, 11, 11, 'dark'], [4, 2, 7, 2, 'steel'], [3, 4, 3, 5, 'accent'], [9, 4, 3, 5, 'accent'], [5, 9, 5, 2, 'steel']],
  },
};

const WEAPONS: Record<AbyssGear, readonly AbyssArmorPiece[]> = {
  cannon: [[0, -4, 11, 5, 'steel'], [8, -5, 4, 6, 'dark'], [11, -4, 2, 3, 'accent']],
  blade: [[1, -4, 4, 3, 'armor'], [4, -6, 7, 3, 'steel'], [9, -8, 3, 2, 'accent']],
  hook: [[1, -4, 5, 3, 'steel'], [5, -7, 3, 6, 'steel'], [7, -8, 3, 2, 'accent']],
  rifle: [[0, -5, 13, 3, 'steel'], [3, -7, 5, 2, 'dark'], [10, -4, 3, 1, 'accent']],
  shield: [[1, -10, 5, 12, 'armor'], [2, -7, 3, 5, 'steel'], [3, -6, 1, 2, 'accent']],
  drill: [[0, -5, 7, 5, 'armor'], [6, -4, 5, 3, 'steel'], [10, -3, 3, 1, 'accent']],
  chains: [[1, -4, 4, 3, 'steel'], [5, -2, 4, 2, 'dark'], [8, -1, 4, 3, 'steel']],
  spear: [[-1, -4, 12, 1, 'armor'], [8, -6, 5, 4, 'steel'], [12, -5, 2, 2, 'accent']],
  prism: [[2, -7, 5, 5, 'steel'], [3, -8, 3, 7, 'accent'], [4, -6, 1, 3, 'steel']],
  claws: [[1, -5, 7, 4, 'armor'], [6, -6, 4, 1, 'steel'], [6, -3, 4, 1, 'steel']],
  hammer: [[3, -8, 2, 7, 'dark'], [0, -10, 9, 5, 'steel'], [2, -9, 5, 2, 'accent']],
  saw: [[0, -5, 8, 4, 'steel'], [3, -6, 5, 1, 'accent'], [8, -5, 2, 3, 'steel']],
  crossbow: [[1, -7, 7, 2, 'steel'], [1, -3, 10, 2, 'armor'], [5, -5, 3, 2, 'accent']],
  cards: [[1, -6, 3, 5, 'steel'], [4, -7, 3, 5, 'steel'], [5, -6, 1, 2, 'accent']],
  lantern: [[2, -9, 4, 7, 'dark'], [3, -7, 2, 4, 'accent'], [2, -3, 4, 1, 'steel']],
  fan: [[0, -6, 3, 4, 'steel'], [3, -9, 4, 6, 'armor'], [5, -8, 2, 3, 'accent']],
  staff: [[4, -10, 2, 12, 'armor'], [2, -12, 6, 4, 'steel'], [4, -11, 2, 2, 'accent']],
  bell: [[2, -7, 5, 5, 'steel'], [1, -3, 7, 2, 'armor'], [4, -1, 1, 2, 'accent']],
};

const REALM_ARMOR: Record<RealmId, readonly [armor: string, highlight: string, shadow: string]> = {
  corsair: ['#314967', '#669db4', '#152038'],
  steampunk: ['#9a5a32', '#e9ac68', '#4b261c'],
  gothic: ['#64324d', '#aa5274', '#351d36'],
  pharaoh: ['#a67736', '#ecb65b', '#593923'],
  dragon: ['#a03631', '#e47146', '#541e2d'],
  frost: ['#517ea7', '#a0d6ec', '#2b406d'],
  casino: ['#833b78', '#dc75af', '#4b2157'],
  abyss: ['#286e66', '#7cb1a4', '#123c48'],
  ark: ['#a88a62', '#ebd29d', '#665250'],
  void: ['#59438b', '#a084d3', '#31234e'],
};

export function getAbyssFighterDesign(floor: number | undefined) {
  const encounter = getAbyssEncounter(floor);
  if (!encounter) return null;
  return { ...DESIGNS[encounter.body], ...encounter, weapon: WEAPONS[encounter.gear], colors: REALM_ARMOR[encounter.realm] };
}
