import { getAbyssSpecialist } from '../game/abyssSpecialists';
import { ORIGIN_DUEL_ACCENT } from '../game/originDuel';
import type { AbyssSpecialistId, FighterSpriteId, RealmId } from '../game/types';
import { getAbyssFighterDesign, type AbyssArmorPiece } from './abyssFighter';
import { tryDrawSheetFrame } from './spriteSheet';

export type { FighterSpriteId };
export type FighterPose =
  | 'idle_a'
  | 'idle_b'
  | 'windup'
  | 'jab'
  | 'cross'
  | 'upper'
  | 'hook'
  | 'slip'
  | 'guard'
  | 'hit'
  | 'ko'
  // Attacker signature KO poses
  | 'upper_crouch'
  | 'upper_jump'
  | 'upper_land'
  | 'sniper_kneel'
  | 'hook_left'
  | 'hook_right'
  | 'cool_turn'
  // Victim dedicated KO sequence poses (no paper-spin!)
  | 'ko_chin_snap'
  | 'ko_air_up'
  | 'ko_air_apex'
  | 'ko_crumple'
  | 'ko_stagger_l'
  | 'ko_stagger_r'
  | 'ko_kneel'
  | 'ko_frozen'
  | 'ko_standing_ko'
  | 'ko_spin_back'
  | 'ko_down';

export type KoPropKind = 'spartan_helm' | 'samurai_kasa' | 'king_crown';

interface FighterPalette {
  ink: string;
  skinHi: string;
  skin: string;
  skinDark: string;
  hairHi: string;
  hair: string;
  gearHi: string;
  gear: string;
  gearDark: string;
  shorts: string;
  shortsDark: string;
  trim: string;
  gloveHi: string;
  glove: string;
  gloveDark: string;
  steelHi: string;
  steel: string;
  steelDark: string;
  boots: string;
  bootsDark: string;
  eye: string;
}

type BaseFighterSpriteId = Exclude<FighterSpriteId, AbyssSpecialistId>;

const REALM_FIGHTER_BASE: Record<RealmId, BaseFighterSpriteId> = {
  corsair: 'corsair_gunner',
  steampunk: 'steam_golem',
  gothic: 'crimson_thrall',
  pharaoh: 'anubis_guard',
  dragon: 'drake_knight',
  frost: 'frost_sentinel',
  casino: 'neon_dealer',
  abyss: 'deep_acolyte',
  ark: 'ark_sentinel',
  void: 'void_weaver',
};

const PALETTES: Record<BaseFighterSpriteId, FighterPalette> = {
  player: {
    ink: '#0d0910',
    skinHi: '#ffd9b3',
    skin: '#f2b886',
    skinDark: '#c47e52',
    hairHi: '#3b4261',
    hair: '#1a1d2e',
    gearHi: '#fca5a5',
    gear: '#ef4444',
    gearDark: '#991b1b',
    shorts: '#2563eb',
    shortsDark: '#1e3a8a',
    trim: '#f5b82e',
    gloveHi: '#f87171',
    glove: '#dc2626',
    gloveDark: '#7f1d1d',
    steelHi: '#f1f5f9',
    steel: '#64748b',
    steelDark: '#334155',
    boots: '#1d4ed8',
    bootsDark: '#172554',
    eye: '#0d0910',
  },
  rookie: {
    ink: '#0d0910',
    skinHi: '#f8cc9e',
    skin: '#e0a26e',
    skinDark: '#ae6d40',
    hairHi: '#9a5220',
    hair: '#5c2c0e',
    gearHi: '#fef08a',
    gear: '#eab308',
    gearDark: '#a16207',
    shorts: '#16a34a',
    shortsDark: '#14532d',
    trim: '#facc15',
    gloveHi: '#fef08a',
    glove: '#eab308',
    gloveDark: '#854d0e',
    steelHi: '#e4e4e7',
    steel: '#71717a',
    steelDark: '#3f3f46',
    boots: '#15803d',
    bootsDark: '#052e16',
    eye: '#0d0910',
  },
  spartan: {
    ink: '#0d0910',
    skinHi: '#eab58a',
    skin: '#cf8c5c',
    skinDark: '#945732',
    hairHi: '#f87171',
    hair: '#b91c1c', // crimson helmet plume
    gearHi: '#fde68a',
    gear: '#d97706', // bronze helmet, cuirass, shield
    gearDark: '#92400e',
    shorts: '#991b1b', // crimson cape & tunic
    shortsDark: '#450a0a',
    trim: '#f59e0b',
    gloveHi: '#fcd34d',
    glove: '#b45309',
    gloveDark: '#78350f',
    steelHi: '#fef3c7',
    steel: '#d97706',
    steelDark: '#78350f',
    boots: '#78350f',
    bootsDark: '#451a03',
    eye: '#fef08a',
  },
  samurai: {
    ink: '#09070f',
    skinHi: '#f7e1d2',
    skin: '#e2c0ab',
    skinDark: '#b28b74',
    hairHi: '#fcd34d',
    hair: '#92400e', // woven straw kasa
    gearHi: '#fda4af',
    gear: '#f43f5e', // crimson obi & blade glow
    gearDark: '#9f1239',
    shorts: '#1e293b', // navy hakama & gi
    shortsDark: '#0f172a',
    trim: '#e11d48',
    gloveHi: '#94a3b8',
    glove: '#334155',
    gloveDark: '#0f172a',
    steelHi: '#ffffff',
    steel: '#cbd5e1', // katana
    steelDark: '#64748b',
    boots: '#1e293b',
    bootsDark: '#020617',
    eye: '#fb7185', // crimson glint under kasa!
  },
  philosopher: {
    ink: '#0d0910',
    skinHi: '#fbe0c7',
    skin: '#e8bf9e',
    skinDark: '#b88a68',
    hairHi: '#ffffff',
    hair: '#cbd5e1', // white hair & beard
    gearHi: '#ccfbf1',
    gear: '#2dd4bf', // zen qi
    gearDark: '#0f766e',
    shorts: '#f4ecd8', // ivory toga
    shortsDark: '#c7bda6',
    trim: '#eab308',
    gloveHi: '#fbe0c7',
    glove: '#e8bf9e',
    gloveDark: '#b88a68',
    steelHi: '#ffffff',
    steel: '#2dd4bf',
    steelDark: '#0d9488',
    boots: '#78350f',
    bootsDark: '#451a03',
    eye: '#0d0910',
  },
  king: {
    ink: '#0d0910',
    skinHi: '#f5cb9f',
    skin: '#d99e6e',
    skinDark: '#a0673d',
    hairHi: '#fef08a',
    hair: '#f5b82e', // gold crown
    gearHi: '#fef08a',
    gear: '#f5b82e',
    gearDark: '#b45309',
    shorts: '#881337', // royal crimson
    shortsDark: '#4c0519',
    trim: '#f5b82e',
    gloveHi: '#fef08a',
    glove: '#d97706',
    gloveDark: '#78350f',
    steelHi: '#ffffff',
    steel: '#f59e0b',
    steelDark: '#92400e',
    boots: '#4c0519',
    bootsDark: '#1f030b',
    eye: '#fef08a',
  },
  // === LEAGUE 2: WESTERN & NOIR GUNFIGHTERS ===
  billy: {
    ink: '#0d0910',
    skinHi: '#f8d2aa',
    skin: '#e2aa78',
    skinDark: '#ae7244',
    hairHi: '#fcd34d',
    hair: '#b45309', // tan Stetson cowboy hat
    gearHi: '#fca5a5',
    gear: '#dc2626', // crimson outlaw bandana
    gearDark: '#7f1d1d',
    shorts: '#1e3a8a', // denim jeans
    shortsDark: '#172554',
    trim: '#f59e0b', // brass belt buckle
    gloveHi: '#fdba74',
    glove: '#92400e', // leather gunfighter gloves
    gloveDark: '#451a03',
    steelHi: '#ffffff',
    steel: '#cbd5e1', // twin silver six-shooters
    steelDark: '#64748b',
    boots: '#78350f',
    bootsDark: '#451a03',
    eye: '#0d0910',
  },
  rose: {
    ink: '#0d0910',
    skinHi: '#f5d5c0',
    skin: '#deb092',
    skinDark: '#a87a60',
    hairHi: '#64748b',
    hair: '#1e293b', // charcoal mafia fedora
    gearHi: '#fda4af',
    gear: '#e11d48', // crimson rose & hatband
    gearDark: '#881337',
    shorts: '#1f2937', // pinstripe trousers
    shortsDark: '#111827',
    trim: '#cbd5e1', // chalk pinstripes
    gloveHi: '#94a3b8',
    glove: '#334155', // dark noir gloves
    gloveDark: '#0f172a',
    steelHi: '#fef08a',
    steel: '#94a3b8', // tommy drum barrel
    steelDark: '#334155',
    boots: '#111827',
    bootsDark: '#030712',
    eye: '#0d0910',
  },
  deadshot: {
    ink: '#09070f',
    skinHi: '#cbd5e1',
    skin: '#94a3b8', // masked ballistic faceplate
    skinDark: '#475569',
    hairHi: '#475569',
    hair: '#1e293b', // tactical sniper hood
    gearHi: '#fca5a5',
    gear: '#ef4444', // crimson laser visor & core
    gearDark: '#991b1b',
    shorts: '#0f172a',
    shortsDark: '#020617',
    trim: '#ef4444',
    gloveHi: '#64748b',
    glove: '#334155',
    gloveDark: '#0f172a',
    steelHi: '#fca5a5',
    steel: '#475569', // sniper rail arm
    steelDark: '#1e293b',
    boots: '#1e293b',
    bootsDark: '#020617',
    eye: '#ef4444',
  },
  wicks: {
    ink: '#09070f',
    skinHi: '#f7d8c2',
    skin: '#dfae90',
    skinDark: '#ab7a5e',
    hairHi: '#334155',
    hair: '#0f172a', // sleek noir hair & beard
    gearHi: '#7dd3fc',
    gear: '#38bdf8', // cool tactical gunkata glint
    gearDark: '#0369a1',
    shorts: '#111827', // tailored black suit
    shortsDark: '#030712',
    trim: '#f8fafc', // crisp white dress shirt
    gloveHi: '#475569',
    glove: '#1e293b',
    gloveDark: '#020617',
    steelHi: '#e2e8f0',
    steel: '#64748b',
    steelDark: '#1e293b',
    boots: '#0f172a',
    bootsDark: '#020617',
    eye: '#0d0910',
  },
  ricochet_boss: {
    ink: '#09070f',
    skinHi: '#f5d2b3',
    skin: '#d9a67e',
    skinDark: '#a0704b',
    hairHi: '#ffffff',
    hair: '#cbd5e1', // silver gunslinger hair & mustache
    gearHi: '#fca5a5',
    gear: '#dc2626', // iconic crimson scarf
    gearDark: '#7f1d1d',
    shorts: '#334155', // weathered duster coat
    shortsDark: '#1e293b',
    trim: '#f5b82e', // ornate gold revolver trim
    gloveHi: '#f87171',
    glove: '#991b1b', // crimson leather gloves
    gloveDark: '#450a0a',
    steelHi: '#fef08a',
    steel: '#f5b82e', // golden-engraved six-shooter
    steelDark: '#92400e',
    boots: '#451a03',
    bootsDark: '#270e02',
    eye: '#f5b82e',
  },
  // === BOXING LEGENDS PALETTES ===
  floyd: {
    ink: '#0d0910',
    skinHi: '#b57b52',
    skin: '#8c5835',
    skinDark: '#5e381f',
    hairHi: '#3f3f46',
    hair: '#18181b',
    gearHi: '#fef08a',
    gear: '#eab308',
    gearDark: '#854d0e',
    shorts: '#18181b', // luxury black & gold trunks
    shortsDark: '#09090b',
    trim: '#f5b82e',
    gloveHi: '#6ee7b7', // money emerald-gold gloves
    glove: '#10b981',
    gloveDark: '#065f46',
    steelHi: '#fef08a',
    steel: '#f5b82e',
    steelDark: '#92400e',
    boots: '#18181b',
    bootsDark: '#09090b',
    eye: '#0d0910',
  },
  pacman: {
    ink: '#0d0910',
    skinHi: '#ebb98d',
    skin: '#cc9162',
    skinDark: '#966139',
    hairHi: '#334155',
    hair: '#0f172a',
    gearHi: '#fef08a',
    gear: '#ef4444',
    gearDark: '#991b1b',
    shorts: '#1d4ed8', // crimson/blue/gold flame shorts
    shortsDark: '#1e3a8a',
    trim: '#facc15',
    gloveHi: '#60a5fa',
    glove: '#2563eb',
    gloveDark: '#1e3a8a',
    steelHi: '#e2e8f0',
    steel: '#64748b',
    steelDark: '#334155',
    boots: '#dc2626',
    bootsDark: '#7f1d1d',
    eye: '#0d0910',
  },
  foreman: {
    ink: '#0d0910',
    skinHi: '#a46b44',
    skin: '#7c4c2b',
    skinDark: '#523019',
    hairHi: '#3f3f46',
    hair: '#18181b',
    gearHi: '#fca5a5',
    gear: '#dc2626',
    gearDark: '#7f1d1d',
    shorts: '#b91c1c', // classic crimson heavyweight trunks
    shortsDark: '#7f1d1d',
    trim: '#f4ecd8',
    gloveHi: '#52525b',
    glove: '#27272a',
    gloveDark: '#09090b',
    steelHi: '#e4e4e7',
    steel: '#71717a',
    steelDark: '#27272a',
    boots: '#27272a',
    bootsDark: '#09090b',
    eye: '#0d0910',
  },
  tyson: {
    ink: '#0d0910',
    skinHi: '#9d6742',
    skin: '#754829',
    skinDark: '#4d2d18',
    hairHi: '#27272a',
    hair: '#09090b',
    gearHi: '#fb923c',
    gear: '#ea580c',
    gearDark: '#9a3412',
    shorts: '#111114', // iconic all-black trunks!
    shortsDark: '#050507',
    trim: '#27272a',
    gloveHi: '#f87171',
    glove: '#991b1b',
    gloveDark: '#450a0a',
    steelHi: '#fdba74',
    steel: '#ea580c',
    steelDark: '#7c2d12',
    boots: '#09090b', // iconic sockless black boots!
    bootsDark: '#020203',
    eye: '#0d0910',
  },
  ali: {
    ink: '#0d0910',
    skinHi: '#c48a5f',
    skin: '#9c6640',
    skinDark: '#6b4225',
    hairHi: '#3f3f46',
    hair: '#18181b',
    gearHi: '#fef08a',
    gear: '#f5b82e',
    gearDark: '#b45309',
    shorts: '#f8fafc', // iconic pure white trunks with black stripe!
    shortsDark: '#cbd5e1',
    trim: '#0f172a',
    gloveHi: '#f87171',
    glove: '#dc2626', // classic red boxing gloves!
    gloveDark: '#7f1d1d',
    steelHi: '#fef08a',
    steel: '#f5b82e',
    steelDark: '#b45309',
    boots: '#f8fafc', // iconic white tasseled boots!
    bootsDark: '#94a3b8',
    eye: '#0d0910',
  },
  // === LEAGUE 4: WORLD MARTIAL ARTS & ANCIENT WARRIORS ===
  temujin: {
    ink: '#0d0910',
    skinHi: '#f0c49a',
    skin: '#d49d6e',
    skinDark: '#9e6b40',
    hairHi: '#fde047',
    hair: '#a16207', // fur-trimmed Mongol helm
    gearHi: '#fde68a',
    gear: '#eab308',
    gearDark: '#854d0e',
    shorts: '#7c2d12', // steppe lamellar armor
    shortsDark: '#431407',
    trim: '#facc15',
    gloveHi: '#d97706',
    glove: '#92400e',
    gloveDark: '#451a03',
    steelHi: '#fef3c7',
    steel: '#d97706',
    steelDark: '#78350f',
    boots: '#451a03',
    bootsDark: '#270e02',
    eye: '#0d0910',
  },
  monk: {
    ink: '#0d0910',
    skinHi: '#f7cfa5',
    skin: '#dfa675',
    skinDark: '#ad7345',
    hairHi: '#fef08a',
    hair: '#f59e0b', // golden aura & prayer beads
    gearHi: '#fef08a',
    gear: '#f59e0b',
    gearDark: '#b45309',
    shorts: '#ea580c', // saffron Shaolin robe
    shortsDark: '#9a3412',
    trim: '#fde047',
    gloveHi: '#f7cfa5',
    glove: '#dfa675',
    gloveDark: '#ad7345',
    steelHi: '#fef08a',
    steel: '#f59e0b',
    steelDark: '#b45309',
    boots: '#f8fafc',
    bootsDark: '#94a3b8',
    eye: '#0d0910',
  },
  ragnar: {
    ink: '#0d0910',
    skinHi: '#fbd5b8',
    skin: '#e0a782',
    skinDark: '#ae7652',
    hairHi: '#fcd34d',
    hair: '#b45309', // braided viking beard
    gearHi: '#fca5a5',
    gear: '#dc2626', // berserk warpaint
    gearDark: '#7f1d1d',
    shorts: '#44403c', // fur & iron kilt
    shortsDark: '#1c1917',
    trim: '#d6d3d1',
    gloveHi: '#a8a29e',
    glove: '#57534e',
    gloveDark: '#292524',
    steelHi: '#f8fafc',
    steel: '#94a3b8',
    steelDark: '#475569',
    boots: '#57534e',
    bootsDark: '#292524',
    eye: '#ef4444',
  },
  kage: {
    ink: '#07050c',
    skinHi: '#f0d4c2',
    skin: '#d4ae98',
    skinDark: '#9c7864',
    hairHi: '#4f46e5',
    hair: '#1e1b4b', // midnight ninja cowl
    gearHi: '#a5b4fc',
    gear: '#6366f1', // shadow indigo scarf
    gearDark: '#312e81',
    shorts: '#0f172a',
    shortsDark: '#020617',
    trim: '#818cf8',
    gloveHi: '#6366f1',
    glove: '#312e81',
    gloveDark: '#1e1b4b',
    steelHi: '#ffffff',
    steel: '#c7d2fe',
    steelDark: '#6366f1',
    boots: '#0f172a',
    bootsDark: '#020617',
    eye: '#f43f5e',
  },
  lubu: {
    ink: '#09060a',
    skinHi: '#f6d0ab',
    skin: '#d9a479',
    skinDark: '#a06c45',
    hairHi: '#fef08a',
    hair: '#dc2626', // crimson pheasant plumes!
    gearHi: '#fde68a',
    gear: '#d97706', // ornate golden-crimson armor
    gearDark: '#7f1d1d',
    shorts: '#991b1b',
    shortsDark: '#450a0a',
    trim: '#f5b82e',
    gloveHi: '#fcd34d',
    glove: '#b91c1c',
    gloveDark: '#450a0a',
    steelHi: '#ffffff',
    steel: '#f5b82e',
    steelDark: '#991b1b',
    boots: '#450a0a',
    bootsDark: '#1f0404',
    eye: '#fef08a',
  },
  // === LEAGUE 5: CYBER HEAVY WEAPONS & MECHA ===
  brutus: {
    ink: '#09070f',
    skinHi: '#cbd5e1',
    skin: '#64748b', // heavy steel cyborg chassis
    skinDark: '#334155',
    hairHi: '#fde047',
    hair: '#f59e0b', // hazard stripes
    gearHi: '#fed7aa',
    gear: '#f97316',
    gearDark: '#9a3412',
    shorts: '#1e293b',
    shortsDark: '#0f172a',
    trim: '#f59e0b',
    gloveHi: '#fde047',
    glove: '#d97706', // rotary gatling arm
    gloveDark: '#78350f',
    steelHi: '#f8fafc',
    steel: '#94a3b8',
    steelDark: '#334155',
    boots: '#334155',
    bootsDark: '#0f172a',
    eye: '#f97316',
  },
  tesla: {
    ink: '#070a12',
    skinHi: '#e2e8f0',
    skin: '#cbd5e1',
    skinDark: '#64748b',
    hairHi: '#7dd3fc',
    hair: '#0284c7', // glowing electric coils
    gearHi: '#e0f2fe',
    gear: '#38bdf8',
    gearDark: '#0369a1',
    shorts: '#0f172a',
    shortsDark: '#020617',
    trim: '#38bdf8',
    gloveHi: '#bae6fd',
    glove: '#0ea5e9',
    gloveDark: '#0c4a6e',
    steelHi: '#ffffff',
    steel: '#38bdf8',
    steelDark: '#0369a1',
    boots: '#1e293b',
    bootsDark: '#020617',
    eye: '#38bdf8',
  },
  mirror09: {
    ink: '#090910',
    skinHi: '#ffffff',
    skin: '#cbd5e1', // mirror chrome android!
    skinDark: '#64748b',
    hairHi: '#f0abfc',
    hair: '#a855f7', // holographic visor
    gearHi: '#e0f2fe',
    gear: '#38bdf8',
    gearDark: '#1d4ed8',
    shorts: '#334155',
    shortsDark: '#0f172a',
    trim: '#e879f9',
    gloveHi: '#f8fafc',
    glove: '#94a3b8',
    gloveDark: '#334155',
    steelHi: '#ffffff',
    steel: '#e2e8f0',
    steelDark: '#64748b',
    boots: '#475569',
    bootsDark: '#1e293b',
    eye: '#e879f9',
  },
  valkyrie: {
    ink: '#09070f',
    skinHi: '#fde68a',
    skin: '#e2e8f0', // white-crimson mecha exosuit
    skinDark: '#94a3b8',
    hairHi: '#fdba74',
    hair: '#f97316',
    gearHi: '#fed7aa',
    gear: '#ea580c',
    gearDark: '#9a3412',
    shorts: '#dc2626',
    shortsDark: '#7f1d1d',
    trim: '#fef08a',
    gloveHi: '#fb923c',
    glove: '#c2410c', // rocket launcher gauntlets
    gloveDark: '#7c2d12',
    steelHi: '#ffffff',
    steel: '#94a3b8',
    steelDark: '#334155',
    boots: '#991b1b',
    bootsDark: '#450a0a',
    eye: '#fef08a',
  },
  omega_mkx: {
    ink: '#06040c',
    skinHi: '#e9d5ff',
    skin: '#4c1d95', // dark cybernetic chassis
    skinDark: '#2e1065',
    hairHi: '#fef08a',
    hair: '#a855f7', // cyber crown
    gearHi: '#f5d0fe',
    gear: '#c084fc',
    gearDark: '#6b21a8',
    shorts: '#1e1b4b',
    shortsDark: '#0f0a24',
    trim: '#f5b82e',
    gloveHi: '#e9d5ff',
    glove: '#9333ea',
    gloveDark: '#4c1d95',
    steelHi: '#ffffff',
    steel: '#c084fc',
    steelDark: '#581c87',
    boots: '#3b0764',
    bootsDark: '#1e0436',
    eye: '#fef08a',
  },
  // === LEAGUE 6: MYTHIC & LEGEND FINALE ===
  reaper: {
    ink: '#050308',
    skinHi: '#f8fafc',
    skin: '#e2e8f0', // pale skull mask
    skinDark: '#94a3b8',
    hairHi: '#581c87',
    hair: '#1e1b4b', // shadow reaper hood
    gearHi: '#e9d5ff',
    gear: '#9333ea', // soul violet glow
    gearDark: '#4c1d95',
    shorts: '#0f0a18',
    shortsDark: '#030206',
    trim: '#c084fc',
    gloveHi: '#c084fc',
    glove: '#581c87',
    gloveDark: '#2e1065',
    steelHi: '#ffffff',
    steel: '#c084fc',
    steelDark: '#581c87',
    boots: '#0f0a18',
    bootsDark: '#030206',
    eye: '#c084fc',
  },
  ares: {
    ink: '#090404',
    skinHi: '#f5b08a',
    skin: '#c26944',
    skinDark: '#7c2d12',
    hairHi: '#fef08a',
    hair: '#f97316', // flaming war plume!
    gearHi: '#fde047',
    gear: '#dc2626', // molten bronze-crimson armor
    gearDark: '#7f1d1d',
    shorts: '#7f1d1d',
    shortsDark: '#450a0a',
    trim: '#f59e0b',
    gloveHi: '#fde047',
    glove: '#b91c1c',
    gloveDark: '#450a0a',
    steelHi: '#fef08a',
    steel: '#f97316',
    steelDark: '#9a3412',
    boots: '#450a0a',
    bootsDark: '#1f0404',
    eye: '#fef08a',
  },
  musashi: {
    ink: '#09070f',
    skinHi: '#f7e1d2',
    skin: '#e2c0ab',
    skinDark: '#b28b74',
    hairHi: '#475569',
    hair: '#0f172a', // ronin topknot + red headband
    gearHi: '#fda4af',
    gear: '#e11d48',
    gearDark: '#881337',
    shorts: '#0f172a', // master black-crimson hakama
    shortsDark: '#020617',
    trim: '#f5b82e',
    gloveHi: '#f8fafc',
    glove: '#94a3b8',
    gloveDark: '#334155',
    steelHi: '#ffffff',
    steel: '#e2e8f0',
    steelDark: '#64748b',
    boots: '#0f172a',
    bootsDark: '#020617',
    eye: '#f43f5e',
  },
  old_bolt: {
    ink: '#0d0910',
    skinHi: '#f5d2b2',
    skin: '#d9a47c',
    skinDark: '#a06c48',
    hairHi: '#ffffff',
    hair: '#cbd5e1', // legendary silver hair & beard!
    gearHi: '#fef08a',
    gear: '#f5b82e', // gold mentor headband
    gearDark: '#b45309',
    shorts: '#1e3a8a', // veteran navy trunks
    shortsDark: '#172554',
    trim: '#f5b82e',
    gloveHi: '#fef08a',
    glove: '#dc2626',
    gloveDark: '#7f1d1d',
    steelHi: '#ffffff',
    steel: '#f5b82e',
    steelDark: '#92400e',
    boots: '#1e3a8a',
    bootsDark: '#0f172a',
    eye: '#38bdf8',
  },
  chronos: {
    ink: '#040a0e',
    skinHi: '#ccfbf1',
    skin: '#14b8a6', // astral teal-gold deity!
    skinDark: '#0f766e',
    hairHi: '#fef08a',
    hair: '#f5b82e', // golden time-halo crown!
    gearHi: '#99f6e4',
    gear: '#2dd4bf',
    gearDark: '#115e59',
    shorts: '#0f172a',
    shortsDark: '#020617',
    trim: '#f5b82e',
    gloveHi: '#fef08a',
    glove: '#0d9488',
    gloveDark: '#134e4a',
    steelHi: '#ffffff',
    steel: '#2dd4bf',
    steelDark: '#0f766e',
    boots: '#0f172a',
    bootsDark: '#020617',
    eye: '#fef08a',
  },
  // === R31~R100 ASCENSION TOWER TRANSCENDENT BOSSES ===
  phantom_joker: {
    ink: '#09040e',
    skinHi: '#ffffff',
    skin: '#f1f5f9', // pale porcelain mask
    skinDark: '#cbd5e1',
    hairHi: '#f0abfc',
    hair: '#a855f7', // neon violet jester hair
    gearHi: '#fde047',
    gear: '#e879f9', // trickster magenta-gold
    gearDark: '#701a75',
    shorts: '#3b0764',
    shortsDark: '#1e0436',
    trim: '#f5b82e',
    gloveHi: '#f8fafc',
    glove: '#e11d48', // crimson spade gloves
    gloveDark: '#881337',
    steelHi: '#ffffff',
    steel: '#e879f9',
    steelDark: '#6b21a8',
    boots: '#3b0764',
    bootsDark: '#1e0436',
    eye: '#e11d48',
  },
  magnum_emperor: {
    ink: '#0d0704',
    skinHi: '#f7d6b5',
    skin: '#d9a47c',
    skinDark: '#9e6b47',
    hairHi: '#ffffff',
    hair: '#fef08a',
    gearHi: '#ffffff',
    gear: '#f5b82e', // solid imperial gold
    gearDark: '#92400e',
    shorts: '#7f1d1d', // royal velvet crimson
    shortsDark: '#450a0a',
    trim: '#fde047',
    gloveHi: '#fef08a',
    glove: '#eab308',
    gloveDark: '#854d0e',
    steelHi: '#ffffff',
    steel: '#fde047',
    steelDark: '#b45309',
    boots: '#451a03',
    bootsDark: '#1f0a01',
    eye: '#fde047',
  },
  leviathan: {
    ink: '#020810',
    skinHi: '#7dd3fc',
    skin: '#0284c7', // deep-sea titanium hull
    skinDark: '#0c4a6e',
    hairHi: '#bae6fd',
    hair: '#38bdf8',
    gearHi: '#67e8f9',
    gear: '#06b6d4', // abyssal cyan pressure core
    gearDark: '#164e63',
    shorts: '#0f172a',
    shortsDark: '#020617',
    trim: '#22d3ee',
    gloveHi: '#7dd3fc',
    glove: '#0369a1',
    gloveDark: '#082f49',
    steelHi: '#e0f2fe',
    steel: '#38bdf8',
    steelDark: '#075985',
    boots: '#0f172a',
    bootsDark: '#020617',
    eye: '#67e8f9',
  },
  asura: {
    ink: '#0c0304',
    skinHi: '#fca5a5',
    skin: '#b91c1c', // blazing crimson war-deity skin
    skinDark: '#7f1d1d',
    hairHi: '#fef08a',
    hair: '#f97316', // raging flame mane
    gearHi: '#fef08a',
    gear: '#f59e0b', // sacred gold armlets
    gearDark: '#92400e',
    shorts: '#1c1917',
    shortsDark: '#09090b',
    trim: '#f59e0b',
    gloveHi: '#fde047',
    glove: '#dc2626',
    gloveDark: '#7f1d1d',
    steelHi: '#fef08a',
    steel: '#f97316',
    steelDark: '#9a3412',
    boots: '#292524',
    bootsDark: '#0c0a09',
    eye: '#fef08a',
  },
  zero_day: {
    ink: '#020804',
    skinHi: '#bbf7d0',
    skin: '#1e293b', // dark cyber hoodie mask
    skinDark: '#020617',
    hairHi: '#86efac',
    hair: '#22c55e', // matrix neon green code!
    gearHi: '#4ade80',
    gear: '#16a34a',
    gearDark: '#14532d',
    shorts: '#090d16',
    shortsDark: '#020408',
    trim: '#4ade80',
    gloveHi: '#86efac',
    glove: '#15803d',
    gloveDark: '#052e16',
    steelHi: '#bbf7d0',
    steel: '#22c55e',
    steelDark: '#14532d',
    boots: '#090d16',
    bootsDark: '#020408',
    eye: '#4ade80',
  },
  prometheus: {
    ink: '#0e0502',
    skinHi: '#fef08a',
    skin: '#f97316', // radiant solar body
    skinDark: '#c2410c',
    hairHi: '#ffffff',
    hair: '#fde047', // sunfire crown hair
    gearHi: '#ffffff',
    gear: '#facc15',
    gearDark: '#b45309',
    shorts: '#9a3412',
    shortsDark: '#431407',
    trim: '#fef08a',
    gloveHi: '#ffffff',
    glove: '#fb923c',
    gloveDark: '#9a3412',
    steelHi: '#ffffff',
    steel: '#fde047',
    steelDark: '#ca8a04',
    boots: '#7c2d12',
    bootsDark: '#431407',
    eye: '#ffffff',
  },
  alpha_omega: {
    ink: '#04020a',
    skinHi: '#ffffff',
    skin: '#e2e8f0', // cosmic alabaster entity
    skinDark: '#64748b',
    hairHi: '#ffffff',
    hair: '#c084fc', // astral violet-gold aurora
    gearHi: '#fef08a',
    gear: '#a855f7',
    gearDark: '#4c1d95',
    shorts: '#0f0a24',
    shortsDark: '#04020a',
    trim: '#fde047',
    gloveHi: '#ffffff',
    glove: '#c084fc',
    gloveDark: '#581c87',
    steelHi: '#ffffff',
    steel: '#fde047',
    steelDark: '#7e22ce',
    boots: '#1e1b4b',
    bootsDark: '#09061a',
    eye: '#fde047',
  },
  // 101F~120F Abyss Staircase Phase 1: Corsair Armada & Clockwork Steampunk
  corsair_gunner: {
    ink: '#070a12',
    skinHi: '#f3cfb3',
    skin: '#d8a47f',
    skinDark: '#8c5a3c',
    hairHi: '#38bdf8',
    hair: '#0369a1',
    gearHi: '#7dd3fc',
    gear: '#0c4a6e',
    gearDark: '#082f49',
    shorts: '#1e293b',
    shortsDark: '#0f172a',
    trim: '#f5b82e',
    gloveHi: '#fcd34d',
    glove: '#b45309',
    gloveDark: '#78350f',
    steelHi: '#e2e8f0',
    steel: '#94a3b8',
    steelDark: '#475569',
    boots: '#451a03',
    bootsDark: '#1c0a00',
    eye: '#38bdf8',
  },
  blackbeard: {
    ink: '#05040a',
    skinHi: '#e8c1a0',
    skin: '#c48f68',
    skinDark: '#7c4d32',
    hairHi: '#fb923c',
    hair: '#1e1b24',
    gearHi: '#f5b82e',
    gear: '#7f1d1d',
    gearDark: '#450a0a',
    shorts: '#111827',
    shortsDark: '#030712',
    trim: '#fbbf24',
    gloveHi: '#fef08a',
    glove: '#d97706',
    gloveDark: '#78350f',
    steelHi: '#fb923c',
    steel: '#475569',
    steelDark: '#1e293b',
    boots: '#291509',
    bootsDark: '#0d0603',
    eye: '#fb923c',
  },
  steam_golem: {
    ink: '#0d0905',
    skinHi: '#fde68a',
    skin: '#b45309',
    skinDark: '#78350f',
    hairHi: '#ffffff',
    hair: '#f59e0b',
    gearHi: '#fef08a',
    gear: '#d97706',
    gearDark: '#713f12',
    shorts: '#292524',
    shortsDark: '#1c1917',
    trim: '#38bdf8',
    gloveHi: '#fed7aa',
    glove: '#ea580c',
    gloveDark: '#7c2d12',
    steelHi: '#f5f5f4',
    steel: '#a8a29e',
    steelDark: '#57534e',
    boots: '#44403c',
    bootsDark: '#1c1917',
    eye: '#38bdf8',
  },
  count_volt: {
    ink: '#0b0704',
    skinHi: '#f5d0b5',
    skin: '#d4a373',
    skinDark: '#8b5e34',
    hairHi: '#fef08a',
    hair: '#f59e0b',
    gearHi: '#fde047',
    gear: '#92400e',
    gearDark: '#451a03',
    shorts: '#1c1917',
    shortsDark: '#0c0a09',
    trim: '#fde047',
    gloveHi: '#fef08a',
    glove: '#f59e0b',
    gloveDark: '#9a3412',
    steelHi: '#ffffff',
    steel: '#fbbf24',
    steelDark: '#78350f',
    boots: '#291a0d',
    bootsDark: '#110a04',
    eye: '#fef08a',
  },
  // Phase 2: Gothic Blood Castle, Sunken Pyramid, Dragon's Caldera
  crimson_thrall: {
    ink: '#090308',
    skinHi: '#f8fafc',
    skin: '#cbd5e1',
    skinDark: '#64748b',
    hairHi: '#f43f5e',
    hair: '#4c0519',
    gearHi: '#fb7185',
    gear: '#881337',
    gearDark: '#4c0519',
    shorts: '#1e1b24',
    shortsDark: '#09070d',
    trim: '#f43f5e',
    gloveHi: '#fda4af',
    glove: '#be123c',
    gloveDark: '#4c0519',
    steelHi: '#f8fafc',
    steel: '#94a3b8',
    steelDark: '#334155',
    boots: '#1f1018',
    bootsDark: '#090308',
    eye: '#f43f5e',
  },
  dracula: {
    ink: '#060205',
    skinHi: '#ffffff',
    skin: '#e2e8f0',
    skinDark: '#94a3b8',
    hairHi: '#ffffff',
    hair: '#cbd5e1',
    gearHi: '#f43f5e',
    gear: '#9f1239',
    gearDark: '#4c0519',
    shorts: '#0f0710',
    shortsDark: '#050206',
    trim: '#fde047',
    gloveHi: '#fecdd3',
    glove: '#e11d48',
    gloveDark: '#881337',
    steelHi: '#ffffff',
    steel: '#e2e8f0',
    steelDark: '#475569',
    boots: '#1a060e',
    bootsDark: '#060205',
    eye: '#ff1e42',
  },
  anubis_guard: {
    ink: '#0a0803',
    skinHi: '#475569',
    skin: '#1e293b',
    skinDark: '#0f172a',
    hairHi: '#fde047',
    hair: '#ca8a04',
    gearHi: '#fef08a',
    gear: '#eab308',
    gearDark: '#854d0e',
    shorts: '#fef3c7',
    shortsDark: '#a16207',
    trim: '#38bdf8',
    gloveHi: '#fef08a',
    glove: '#d97706',
    gloveDark: '#78350f',
    steelHi: '#ffffff',
    steel: '#fde047',
    steelDark: '#a16207',
    boots: '#451a03',
    bootsDark: '#1c0a00',
    eye: '#38bdf8',
  },
  ramses: {
    ink: '#090602',
    skinHi: '#f3d2a2',
    skin: '#c9975b',
    skinDark: '#7c5326',
    hairHi: '#fde047',
    hair: '#1d4ed8',
    gearHi: '#ffffff',
    gear: '#facc15',
    gearDark: '#a16207',
    shorts: '#1e3a8a',
    shortsDark: '#0f172a',
    trim: '#fde047',
    gloveHi: '#ffffff',
    glove: '#eab308',
    gloveDark: '#854d0e',
    steelHi: '#ffffff',
    steel: '#fde047',
    steelDark: '#b45309',
    boots: '#713f12',
    bootsDark: '#291504',
    eye: '#fde047',
  },
  drake_knight: {
    ink: '#0b0403',
    skinHi: '#fca5a5',
    skin: '#991b1b',
    skinDark: '#450a0a',
    hairHi: '#f97316',
    hair: '#dc2626',
    gearHi: '#fb923c',
    gear: '#7f1d1d',
    gearDark: '#2a0707',
    shorts: '#1c1917',
    shortsDark: '#0c0a09',
    trim: '#f97316',
    gloveHi: '#fde047',
    glove: '#ea580c',
    gloveDark: '#7c2d12',
    steelHi: '#fed7aa',
    steel: '#78716c',
    steelDark: '#292524',
    boots: '#291509',
    bootsDark: '#0d0603',
    eye: '#fde047',
  },
  bahamut: {
    ink: '#080202',
    skinHi: '#fb923c',
    skin: '#b91c1c',
    skinDark: '#450a0a',
    hairHi: '#fef08a',
    hair: '#f59e0b',
    gearHi: '#fde047',
    gear: '#dc2626',
    gearDark: '#450a0a',
    shorts: '#1c0a0a',
    shortsDark: '#080202',
    trim: '#fde047',
    gloveHi: '#ffffff',
    glove: '#f97316',
    gloveDark: '#991b1b',
    steelHi: '#fef08a',
    steel: '#fbbf24',
    steelDark: '#7f1d1d',
    boots: '#450a0a',
    bootsDark: '#120303',
    eye: '#ffffff',
  },
  frost_sentinel: {
    ink: '#172c52', skinHi: '#a5f3fc', skin: '#819dbc', skinDark: '#155e75',
    hairHi: '#a5f3fc', hair: '#155e75', gearHi: '#a5f3fc', gear: '#155e75', gearDark: '#172c52',
    shorts: '#155e75', shortsDark: '#172c52', trim: '#22d3ee', gloveHi: '#a5f3fc', glove: '#22d3ee', gloveDark: '#155e75',
    steelHi: '#e0f2fe', steel: '#819dbc', steelDark: '#172c52', boots: '#155e75', bootsDark: '#172c52', eye: '#a5f3fc',
  },
  freyja: {
    ink: '#0c162e',
    skinHi: '#ffffff', skin: '#e2efff', skinDark: '#93b4d8',
    hairHi: '#ffffff', hair: '#bae6fd',
    gearHi: '#e0f2fe', gear: '#1e2959', gearDark: '#0f1738',
    shorts: '#1e1b4b', shortsDark: '#0c0e28',
    trim: '#38bdf8',
    gloveHi: '#ffffff', glove: '#38bdf8', gloveDark: '#0369a1',
    steelHi: '#ffffff', steel: '#bae6fd', steelDark: '#1e3a5f',
    boots: '#1e2959', bootsDark: '#0c162e',
    eye: '#38bdf8',
  },
  neon_dealer: {
    ink: '#180c26', skinHi: '#fb7185', skin: '#aa72a1', skinDark: '#701a53',
    hairHi: '#fb7185', hair: '#701a53', gearHi: '#fb7185', gear: '#701a53', gearDark: '#180c26',
    shorts: '#701a53', shortsDark: '#180c26', trim: '#fde047', gloveHi: '#fb7185', glove: '#fde047', gloveDark: '#701a53',
    steelHi: '#ffe6a4', steel: '#aa72a1', steelDark: '#180c26', boots: '#701a53', bootsDark: '#180c26', eye: '#fb7185',
  },
  royal_flush: {
    ink: '#0d0514',
    skinHi: '#fde8d7', skin: '#e5b99b', skinDark: '#9b6b52',
    hairHi: '#f472b6', hair: '#9d174d',
    gearHi: '#f43f5e', gear: '#140c1f', gearDark: '#07040c',
    shorts: '#0f0a1a', shortsDark: '#05030a',
    trim: '#fde047',
    gloveHi: '#ffffff', glove: '#f8fafc', gloveDark: '#94a3b8',
    steelHi: '#fef08a', steel: '#f59e0b', steelDark: '#78350f',
    boots: '#140c1f', bootsDark: '#05030a',
    eye: '#fde047',
  },
  deep_acolyte: {
    ink: '#052820', skinHi: '#5eead4', skin: '#597b62', skinDark: '#235346',
    hairHi: '#5eead4', hair: '#235346', gearHi: '#5eead4', gear: '#235346', gearDark: '#052820',
    shorts: '#235346', shortsDark: '#052820', trim: '#2dd4bf', gloveHi: '#5eead4', glove: '#2dd4bf', gloveDark: '#235346',
    steelHi: '#a5f3fc', steel: '#597b62', steelDark: '#052820', boots: '#235346', bootsDark: '#052820', eye: '#5eead4',
  },
  dagon: {
    ink: '#040e14',
    skinHi: '#5eead4', skin: '#1f5e63', skinDark: '#0d3238',
    hairHi: '#c084fc', hair: '#581c87',
    gearHi: '#2dd4bf', gear: '#0c2330', gearDark: '#051018',
    shorts: '#0a1c26', shortsDark: '#040c12',
    trim: '#c084fc',
    gloveHi: '#e9d5ff', glove: '#7c3aed', gloveDark: '#3b0764',
    steelHi: '#99f6e4', steel: '#14b8a6', steelDark: '#115e59',
    boots: '#0a1c26', bootsDark: '#040c12',
    eye: '#f0abfc',
  },
  ark_sentinel: {
    ink: '#201e35', skinHi: '#fff1c7', skin: '#ad99aa', skinDark: '#5d4d71',
    hairHi: '#fff1c7', hair: '#5d4d71', gearHi: '#fff1c7', gear: '#5d4d71', gearDark: '#201e35',
    shorts: '#5d4d71', shortsDark: '#201e35', trim: '#f59e0b', gloveHi: '#fff1c7', glove: '#f59e0b', gloveDark: '#5d4d71',
    steelHi: '#fffbdc', steel: '#ad99aa', steelDark: '#201e35', boots: '#5d4d71', bootsDark: '#201e35', eye: '#fff1c7',
  },
  metatron: {
    ink: '#120e24',
    skinHi: '#ffffff', skin: '#f1f5f9', skinDark: '#94a3b8',
    hairHi: '#fef9c3', hair: '#facc15',
    gearHi: '#ffffff', gear: '#e2e8f0', gearDark: '#475569',
    shorts: '#1e1b4b', shortsDark: '#0f0d2b',
    trim: '#facc15',
    gloveHi: '#fef9c3', glove: '#eab308', gloveDark: '#854d0e',
    steelHi: '#ffffff', steel: '#38bdf8', steelDark: '#0369a1',
    boots: '#312e81', bootsDark: '#120e24',
    eye: '#38bdf8',
  },
  void_weaver: {
    ink: '#100d21', skinHi: '#d8b4fe', skin: '#71518e', skinDark: '#312056',
    hairHi: '#d8b4fe', hair: '#312056', gearHi: '#d8b4fe', gear: '#312056', gearDark: '#100d21',
    shorts: '#312056', shortsDark: '#100d21', trim: '#8b5cf6', gloveHi: '#d8b4fe', glove: '#8b5cf6', gloveDark: '#312056',
    steelHi: '#f3e8ff', steel: '#71518e', steelDark: '#100d21', boots: '#312056', bootsDark: '#100d21', eye: '#d8b4fe',
  },
  origin: {
    ink: '#090819', skinHi: '#ddd6fe', skin: '#63609b', skinDark: '#282149',
    hairHi: '#ddd6fe', hair: '#282149', gearHi: '#ddd6fe', gear: '#282149', gearDark: '#090819',
    shorts: '#282149', shortsDark: '#090819', trim: '#c084fc', gloveHi: '#ddd6fe', glove: '#c084fc', gloveDark: '#282149',
    steelHi: '#f5f3ff', steel: '#63609b', steelDark: '#090819', boots: '#282149', bootsDark: '#090819', eye: '#ddd6fe',
  },
};

/**
 * High-density articulated pose coordinates (in 1 unit = 2 screen pixels; character height ~34..38 units = 68..76px).
 * Origin (0, 0) is foot ground center; negative Y is upward.
 */
interface ArticulatedPose {
  hipX: number;
  hipY: number;
  torsoLean: number; // shoulder X offset relative to hipX
  torsoTiltY: number; // height tweak
  headX: number;
  headY: number;
  // Back leg knee & foot
  bKneeX: number;
  bKneeY: number;
  bFootX: number;
  bFootY: number;
  // Front leg knee & foot
  fKneeX: number;
  fKneeY: number;
  fFootX: number;
  fFootY: number;
  // Back & Front hands
  bHandX: number;
  bHandY: number;
  fHandX: number;
  fHandY: number;
  gunStyle: 'pistol' | 'sniper' | 'shotgun' | 'smg' | 'none';
  barrelAngle: 'flat' | 'up' | 'low';
  squashX: number;
  squashY: number;
}

const POSES: Record<FighterPose, ArticulatedPose> = {
  idle_a: {
    hipX: 0, hipY: -13, torsoLean: 1, torsoTiltY: 0, headX: 2, headY: -29,
    bKneeX: -5, bKneeY: -7, bFootX: -7, bFootY: 0,
    fKneeX: 6, fKneeY: -7, fFootX: 6, fFootY: 0,
    bHandX: 3, bHandY: -22, fHandX: 11, fHandY: -23,
    gunStyle: 'pistol', barrelAngle: 'flat', squashX: 1, squashY: 1,
  },
  idle_b: {
    hipX: 1, hipY: -12, torsoLean: 2, torsoTiltY: 1, headX: 3, headY: -27,
    bKneeX: -6, bKneeY: -6, bFootX: -8, bFootY: 0,
    fKneeX: 7, fKneeY: -6, fFootX: 7, fFootY: 0,
    bHandX: 4, bHandY: -21, fHandX: 12, fHandY: -21,
    gunStyle: 'pistol', barrelAngle: 'flat', squashX: 1.03, squashY: 0.97,
  },
  windup: {
    hipX: -3, hipY: -12, torsoLean: -3, torsoTiltY: 1, headX: -4, headY: -27,
    bKneeX: -8, bKneeY: -6, bFootX: -9, bFootY: 0,
    fKneeX: 4, fKneeY: -6, fFootX: 6, fFootY: 0,
    bHandX: -9, bHandY: -21, fHandX: 4, fHandY: -23,
    gunStyle: 'pistol', barrelAngle: 'flat', squashX: 0.94, squashY: 1.05,
  },
  jab: {
    hipX: 3, hipY: -13, torsoLean: 4, torsoTiltY: 0, headX: 6, headY: -28,
    bKneeX: -4, bKneeY: -7, bFootX: -9, bFootY: 0,
    fKneeX: 9, fKneeY: -7, fFootX: 9, fFootY: 0,
    bHandX: 0, bHandY: -22, fHandX: 21, fHandY: -24,
    gunStyle: 'pistol', barrelAngle: 'flat', squashX: 1.05, squashY: 0.97,
  },
  cross: {
    hipX: 4, hipY: -12, torsoLean: 6, torsoTiltY: 1, headX: 8, headY: -27,
    bKneeX: -4, bKneeY: -6, bFootX: -11, bFootY: 0,
    fKneeX: 10, fKneeY: -6, fFootX: 10, fFootY: 0,
    bHandX: -4, bHandY: -20, fHandX: 22, fHandY: -23,
    gunStyle: 'sniper', barrelAngle: 'flat', squashX: 1.08, squashY: 0.94,
  },
  upper: {
    hipX: 3, hipY: -15, torsoLean: 3, torsoTiltY: -2, headX: 4, headY: -32,
    bKneeX: -3, bKneeY: -8, bFootX: -6, bFootY: 0,
    fKneeX: 8, fKneeY: -8, fFootX: 6, fFootY: 0,
    bHandX: -3, bHandY: -19, fHandX: 14, fHandY: -34,
    gunStyle: 'shotgun', barrelAngle: 'up', squashX: 0.94, squashY: 1.09,
  },
  hook: {
    hipX: 3, hipY: -13, torsoLean: 4, torsoTiltY: 0, headX: 5, headY: -28,
    bKneeX: -4, bKneeY: -7, bFootX: -8, bFootY: 0,
    fKneeX: 9, fKneeY: -7, fFootX: 9, fFootY: 0,
    bHandX: 12, bHandY: -20, fHandX: 19, fHandY: -23,
    gunStyle: 'smg', barrelAngle: 'flat', squashX: 1.05, squashY: 0.97,
  },
  slip: {
    hipX: -2, hipY: -9, torsoLean: 4, torsoTiltY: 4, headX: 5, headY: -21,
    bKneeX: -8, bKneeY: -4, bFootX: -9, bFootY: 0,
    fKneeX: 8, fKneeY: -5, fFootX: 8, fFootY: 0,
    bHandX: 1, bHandY: -15, fHandX: 9, fHandY: -16,
    gunStyle: 'pistol', barrelAngle: 'low', squashX: 1.1, squashY: 0.88,
  },
  guard: {
    hipX: -1, hipY: -12, torsoLean: 0, torsoTiltY: 1, headX: 0, headY: -27,
    bKneeX: -5, bKneeY: -6, bFootX: -6, bFootY: 0,
    fKneeX: 5, fKneeY: -6, fFootX: 6, fFootY: 0,
    bHandX: 6, bHandY: -24, fHandX: 10, fHandY: -25,
    gunStyle: 'pistol', barrelAngle: 'up', squashX: 0.98, squashY: 1.0,
  },
  hit: {
    hipX: -4, hipY: -13, torsoLean: -5, torsoTiltY: 0, headX: -9, headY: -29,
    bKneeX: -8, bKneeY: -7, bFootX: -8, bFootY: 0,
    fKneeX: 4, fKneeY: -7, fFootX: 6, fFootY: 0,
    bHandX: -10, bHandY: -25, fHandX: 7, fHandY: -27,
    gunStyle: 'pistol', barrelAngle: 'up', squashX: 0.92, squashY: 1.06,
  },
  ko: {
    hipX: -6, hipY: -8, torsoLean: -6, torsoTiltY: 4, headX: -12, headY: -18,
    bKneeX: -9, bKneeY: -4, bFootX: -10, bFootY: 0,
    fKneeX: 5, fKneeY: -4, fFootX: 8, fFootY: 0,
    bHandX: -12, bHandY: -12, fHandX: 4, fHandY: -10,
    gunStyle: 'none', barrelAngle: 'flat', squashX: 1.1, squashY: 0.84,
  },
  // === Attacker Signature KO Poses ===
  upper_crouch: {
    hipX: 2, hipY: -8, torsoLean: 4, torsoTiltY: 4, headX: 7, headY: -20,
    bKneeX: -6, bKneeY: -4, bFootX: -9, bFootY: 0,
    fKneeX: 9, fKneeY: -4, fFootX: 9, fFootY: 0,
    bHandX: -2, bHandY: -15, fHandX: 8, fHandY: -12,
    gunStyle: 'shotgun', barrelAngle: 'up', squashX: 1.12, squashY: 0.86,
  },
  upper_jump: {
    hipX: 4, hipY: -18, torsoLean: 2, torsoTiltY: -4, headX: 5, headY: -36,
    bKneeX: -3, bKneeY: -8, bFootX: -5, bFootY: -2,
    fKneeX: 9, fKneeY: -14, fFootX: 7, fFootY: -7, // Shoryuken raised knee!
    bHandX: -4, bHandY: -22, fHandX: 13, fHandY: -41,
    gunStyle: 'shotgun', barrelAngle: 'up', squashX: 0.92, squashY: 1.12,
  },
  upper_land: {
    hipX: 1, hipY: -11, torsoLean: 2, torsoTiltY: 1, headX: 3, headY: -26,
    bKneeX: -6, bKneeY: -5, bFootX: -8, bFootY: 0,
    fKneeX: 7, fKneeY: -5, fFootX: 8, fFootY: 0,
    bHandX: -3, bHandY: -18, fHandX: 12, fHandY: -27,
    gunStyle: 'shotgun', barrelAngle: 'up', squashX: 1.04, squashY: 0.96,
  },
  sniper_kneel: {
    hipX: 2, hipY: -9, torsoLean: 5, torsoTiltY: 3, headX: 8, headY: -22,
    bKneeX: -5, bKneeY: -2, bFootX: -10, bFootY: 0, // Back knee down!
    fKneeX: 8, fKneeY: -6, fFootX: 9, fFootY: 0,
    bHandX: 8, bHandY: -19, fHandX: 21, fHandY: -20,
    gunStyle: 'sniper', barrelAngle: 'flat', squashX: 1.06, squashY: 0.92,
  },
  hook_left: {
    hipX: 4, hipY: -13, torsoLean: 5, torsoTiltY: 0, headX: 7, headY: -28,
    bKneeX: -4, bKneeY: -7, bFootX: -9, bFootY: 0,
    fKneeX: 9, fKneeY: -7, fFootX: 10, fFootY: 0,
    bHandX: -4, bHandY: -20, fHandX: 20, fHandY: -26,
    gunStyle: 'smg', barrelAngle: 'flat', squashX: 1.06, squashY: 0.96,
  },
  hook_right: {
    hipX: 5, hipY: -13, torsoLean: 6, torsoTiltY: 0, headX: 8, headY: -28,
    bKneeX: -3, bKneeY: -7, bFootX: -9, bFootY: 0,
    fKneeX: 10, fKneeY: -7, fFootX: 11, fFootY: 0,
    bHandX: 14, bHandY: -26, fHandX: 22, fHandY: -21,
    gunStyle: 'smg', barrelAngle: 'flat', squashX: 1.08, squashY: 0.94,
  },
  cool_turn: {
    hipX: -2, hipY: -13, torsoLean: -2, torsoTiltY: 0, headX: -3, headY: -29,
    bKneeX: -6, bKneeY: -7, bFootX: -6, bFootY: 0,
    fKneeX: 4, fKneeY: -7, fFootX: 5, fFootY: 0,
    bHandX: -9, bHandY: -14, fHandX: -3, fHandY: -13,
    gunStyle: 'pistol', barrelAngle: 'low', squashX: 0.98, squashY: 1.02,
  },
  // === Victim Dedicated KO Poses ===
  ko_chin_snap: {
    hipX: -5, hipY: -14, torsoLean: -6, torsoTiltY: -1, headX: -11, headY: -33,
    bKneeX: -8, bKneeY: -7, bFootX: -9, bFootY: 0,
    fKneeX: 4, fKneeY: -7, fFootX: 7, fFootY: 0,
    bHandX: -12, bHandY: -28, fHandX: 7, fHandY: -30,
    gunStyle: 'none', barrelAngle: 'up', squashX: 0.9, squashY: 1.1,
  },
  ko_air_up: {
    hipX: 0, hipY: -14, torsoLean: 0, torsoTiltY: 0, headX: 0, headY: -30,
    bKneeX: 0, bKneeY: 0, bFootX: 0, bFootY: 0,
    fKneeX: 0, fKneeY: 0, fFootX: 0, fFootY: 0,
    bHandX: 0, bHandY: 0, fHandX: 0, fHandY: 0,
    gunStyle: 'none', barrelAngle: 'low', squashX: 1, squashY: 1,
  },
  ko_air_apex: {
    hipX: 0, hipY: -14, torsoLean: 0, torsoTiltY: 0, headX: 0, headY: -30,
    bKneeX: 0, bKneeY: 0, bFootX: 0, bFootY: 0,
    fKneeX: 0, fKneeY: 0, fFootX: 0, fFootY: 0,
    bHandX: 0, bHandY: 0, fHandX: 0, fHandY: 0,
    gunStyle: 'none', barrelAngle: 'low', squashX: 1, squashY: 1,
  },
  ko_crumple: {
    hipX: -6, hipY: -12, torsoLean: 3, torsoTiltY: 3, headX: 4, headY: -23,
    bKneeX: -7, bKneeY: -6, bFootX: -6, bFootY: 0,
    fKneeX: 3, fKneeY: -6, fFootX: 4, fFootY: 0,
    bHandX: -1, bHandY: -15, fHandX: 6, fHandY: -16,
    gunStyle: 'none', barrelAngle: 'low', squashX: 0.96, squashY: 0.92,
  },
  ko_stagger_l: {
    hipX: -5, hipY: -13, torsoLean: -5, torsoTiltY: 0, headX: -10, headY: -29,
    bKneeX: -8, bKneeY: -7, bFootX: -9, bFootY: 0,
    fKneeX: 5, fKneeY: -7, fFootX: 7, fFootY: 0,
    bHandX: -11, bHandY: -24, fHandX: 8, fHandY: -26,
    gunStyle: 'none', barrelAngle: 'up', squashX: 0.94, squashY: 1.04,
  },
  ko_stagger_r: {
    hipX: -2, hipY: -12, torsoLean: 4, torsoTiltY: 1, headX: 6, headY: -27,
    bKneeX: -6, bKneeY: -6, bFootX: -8, bFootY: 0,
    fKneeX: 6, fKneeY: -6, fFootX: 9, fFootY: 0,
    bHandX: -7, bHandY: -25, fHandX: 11, fHandY: -22,
    gunStyle: 'none', barrelAngle: 'up', squashX: 1.04, squashY: 0.96,
  },
  ko_kneel: {
    hipX: -3, hipY: -6, torsoLean: 3, torsoTiltY: 3, headX: 5, headY: -17,
    bKneeX: -4, bKneeY: -1, bFootX: -10, bFootY: 0,
    fKneeX: 3, fKneeY: -1, fFootX: -4, fFootY: 0,
    bHandX: -3, bHandY: -7, fHandX: 8, fHandY: -6,
    gunStyle: 'none', barrelAngle: 'low', squashX: 1.06, squashY: 0.88,
  },
  ko_frozen: {
    hipX: -2, hipY: -13, torsoLean: -1, torsoTiltY: 0, headX: -2, headY: -28,
    bKneeX: -5, bKneeY: -7, bFootX: -6, bFootY: 0,
    fKneeX: 5, fKneeY: -7, fFootX: 6, fFootY: 0,
    bHandX: -4, bHandY: -15, fHandX: 6, fHandY: -15,
    gunStyle: 'none', barrelAngle: 'low', squashX: 0.98, squashY: 1.01,
  },
  ko_standing_ko: {
    hipX: -3, hipY: -13, torsoLean: -4, torsoTiltY: 0, headX: -9, headY: -31,
    bKneeX: -5, bKneeY: -7, bFootX: -6, bFootY: 0,
    fKneeX: 5, fKneeY: -7, fFootX: 6, fFootY: 0,
    bHandX: -7, bHandY: -11, fHandX: 2, fHandY: -10,
    gunStyle: 'none', barrelAngle: 'low', squashX: 0.96, squashY: 1.03,
  },
  ko_spin_back: {
    hipX: 0, hipY: -14, torsoLean: 0, torsoTiltY: 0, headX: 0, headY: -30,
    bKneeX: -6, bKneeY: -7, bFootX: -8, bFootY: 0,
    fKneeX: 6, fKneeY: -7, fFootX: 8, fFootY: 0,
    bHandX: -12, bHandY: -22, fHandX: 12, fHandY: -20,
    gunStyle: 'none', barrelAngle: 'flat', squashX: 0.96, squashY: 1.03,
  },
  ko_down: {
    hipX: 0, hipY: 0, torsoLean: 0, torsoTiltY: 0, headX: 0, headY: 0,
    bKneeX: 0, bKneeY: 0, bFootX: 0, bFootY: 0,
    fKneeX: 0, fKneeY: 0, fFootX: 0, fFootY: 0,
    bHandX: 0, bHandY: 0, fHandX: 0, fHandY: 0,
    gunStyle: 'none', barrelAngle: 'flat', squashX: 1, squashY: 1,
  },
};

function pxRect(
  ctx: CanvasRenderingContext2D,
  px: number,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x * px), Math.round(y * px), Math.round(w * px), Math.round(h * px));
}

function box3(
  ctx: CanvasRenderingContext2D,
  px: number,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  ink: string,
  hi?: string,
  dark?: string,
): void {
  pxRect(ctx, px, x - 1, y - 1, w + 2, h + 2, ink);
  pxRect(ctx, px, x, y, w, h, fill);
  if (hi && w >= 2 && h >= 2) {
    pxRect(ctx, px, x, y, w, 1, hi);
  }
  if (dark && w >= 2 && h >= 3) {
    pxRect(ctx, px, x, y + h - 1, w, 1, dark);
  }
}

function drawAbyssArmor(
  ctx: CanvasRenderingContext2D, px: number, x: number, y: number,
  pieces: readonly AbyssArmorPiece[], palette: FighterPalette, color: (hex: string) => string,
): void {
  const materials = { steel: palette.steel, armor: palette.gear, dark: palette.gearDark, accent: palette.trim };
  for (const [dx, dy, w, h, shade] of pieces) {
    const fill = color(materials[shade]);
    if (w < 3 || h < 3) {
      pxRect(ctx, px, x + dx, y + dy, w, h, fill);
    } else {
      box3(ctx, px, x + dx, y + dy, w, h, fill, color(palette.ink),
        color(shade === 'steel' ? palette.steelHi : palette.gearHi), color(palette.gearDark));
    }
  }
}

/**
 * Draws an articulated pixel limb between two joints with crisp 1px ink outline + 2-tone shading.
 */
function pxLimb(
  ctx: CanvasRenderingContext2D,
  px: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
  fill: string,
  ink: string,
  hi?: string,
): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1)));
  const half = Math.floor(thickness / 2);
  // Pass 1: ink outline
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = Math.round(x1 + (x2 - x1) * t);
    const cy = Math.round(y1 + (y2 - y1) * t);
    pxRect(ctx, px, cx - half - 1, cy - half - 1, thickness + 2, thickness + 2, ink);
  }
  // Pass 2: inner fill + top highlight
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = Math.round(x1 + (x2 - x1) * t);
    const cy = Math.round(y1 + (y2 - y1) * t);
    pxRect(ctx, px, cx - half, cy - half, thickness, thickness, fill);
    if (hi && thickness >= 3) {
      pxRect(ctx, px, cx - half, cy - half, thickness, 1, hi);
    }
  }
}

export function drawKoProp(
  ctx: CanvasRenderingContext2D,
  kind: KoPropKind,
  x: number,
  y: number,
  rot: number,
  px = 2,
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(rot);
  const ink = '#0d0910';

  if (kind === 'spartan_helm') {
    box3(ctx, px, -6, -4, 12, 8, '#d97706', ink, '#fde68a', '#92400e');
    box3(ctx, px, -8, -10, 13, 6, '#b91c1c', ink, '#f87171', '#7f1d1d');
    pxRect(ctx, px, 1, -1, 4, 3, ink); // T-visor
  } else if (kind === 'samurai_kasa') {
    box3(ctx, px, -11, -1, 22, 4, '#92400e', ink, '#fcd34d', '#78350f');
    box3(ctx, px, -7, -4, 14, 3, '#b45309', ink, '#fde68a', '#78350f');
    pxRect(ctx, px, -3, -6, 6, 2, '#92400e');
  } else if (kind === 'king_crown') {
    box3(ctx, px, -6, -4, 12, 6, '#f5b82e', ink, '#fef08a', '#b45309');
    pxRect(ctx, px, -6, -7, 3, 3, '#f5b82e');
    pxRect(ctx, px, -1, -8, 3, 4, '#fef08a');
    pxRect(ctx, px, 3, -7, 3, 3, '#f5b82e');
    pxRect(ctx, px, -1, -2, 3, 2, '#dc2626');
  }
  ctx.restore();
}

function drawKoDownLayout(
  ctx: CanvasRenderingContext2D,
  px: number,
  pal: FighterPalette,
  spriteId: FighterSpriteId,
  flashWhite: boolean,
  headgearOff: boolean,
  design?: NonNullable<ReturnType<typeof getAbyssFighterDesign>>,
  headband?: string,
): void {
  const c = (col: string) => (flashWhite ? '#ffffff' : col);
  const ink = c(pal.ink);
  const skinHi = c(pal.skinHi);
  const skin = c(pal.skin);
  const skinDark = c(pal.skinDark);
  const hair = c(pal.hair);
  const hairHi = c(pal.hairHi);
  const gearHi = c(pal.gearHi);
  const gear = c(pal.gear);
  const gearDark = c(pal.gearDark);
  const shorts = c(pal.shorts);
  const shortsDark = c(pal.shortsDark);
  const trim = c(pal.trim);
  const gloveHi = c(pal.gloveHi);
  const glove = c(pal.glove);
  const gloveDark = c(pal.gloveDark);
  const boots = c(pal.boots);
  const bootsDark = c(pal.bootsDark);

  const isSpartan = spriteId === 'spartan';
  const isSamurai = spriteId === 'samurai';
  const isPhilosopher = spriteId === 'philosopher';
  const isKing = spriteId === 'king';
  const isPlayer = spriteId === 'player';

  // Stretched-out legs & laced boxing boots (right side: +5..+22)
  pxLimb(ctx, px, 6, -5, 16, -6, 3, skinDark, ink);
  box3(ctx, px, 15, -9, 6, 5, bootsDark, ink, boots, ink);
  pxLimb(ctx, px, 6, -3, 17, -3, 4, skin, ink, skinHi);
  box3(ctx, px, 16, -6, 6, 5, boots, ink, trim, bootsDark);

  // Shorts / Hakama / Toga
  box3(ctx, px, -1, -8, 9, 7, shorts, ink, trim, shortsDark);
  pxRect(ctx, px, 0, -8, 2, 7, trim);

  // Torso lying flat on back (-12..0)
  const torsoCol = design || isSpartan ? gear : isSamurai || isPhilosopher ? shorts : skin;
  const torsoHi = design || isSpartan ? gearHi : isSamurai || isPhilosopher ? trim : skinHi;
  const torsoDk = design || isSpartan ? gearDark : isSamurai || isPhilosopher ? shortsDark : skinDark;
  box3(ctx, px, -12, -8, 12, 7, torsoCol, ink, torsoHi, torsoDk);
  if (!design && !isSpartan && !isSamurai && !isPhilosopher) {
    // Chest & ab shading on flat torso
    pxRect(ctx, px, -8, -7, 1, 5, skinDark);
    pxRect(ctx, px, -4, -6, 1, 4, skinDark);
  }
  if (isSamurai) pxRect(ctx, px, -3, -8, 3, 7, gear);

  // Sprawled arms & gloves
  pxLimb(ctx, px, -8, -8, -5, -12, 3, skin, ink, skinHi);
  box3(ctx, px, -7, -14, 6, 5, glove, ink, gloveHi, gloveDark);
  pxLimb(ctx, px, -6, -3, -2, -2, 3, skinDark, ink);
  box3(ctx, px, -3, -4, 6, 4, glove, ink, gloveHi, gloveDark);

  // Head resting flat on mat (-21..-12) with X-knocked-out eye!
  box3(ctx, px, -20, -9, 9, 8, skin, ink, skinHi, skinDark);
  // Crisp X-eye
  pxRect(ctx, px, -17, -7, 1, 1, ink);
  pxRect(ctx, px, -15, -7, 1, 1, ink);
  pxRect(ctx, px, -16, -6, 1, 1, ink);
  pxRect(ctx, px, -17, -5, 1, 1, ink);
  pxRect(ctx, px, -15, -5, 1, 1, ink);
  // Open groggy mouth
  pxRect(ctx, px, -14, -3, 2, 2, '#7f1d1d');

  if (design && !headgearOff) {
    drawAbyssArmor(ctx, px, -20, -10, design.helmet, pal, c);
  } else if (isPhilosopher) {
    box3(ctx, px, -22, -10, 7, 4, hair, ink, hairHi);
    box3(ctx, px, -14, -10, 5, 3, hair, ink, hairHi);
  } else if (isPlayer) {
    box3(ctx, px, -22, -10, 8, 4, hair, ink, hairHi);
    pxRect(ctx, px, -20, -8, 3, 2, headband ?? gear);
  } else if (isKing && !headgearOff) {
    box3(ctx, px, -22, -10, 6, 4, gear, ink, gearHi);
  } else {
    box3(ctx, px, -21, -10, 5, 4, '#241c29', ink, '#3b3042');
  }
}

function drawKoAirLayout(
  ctx: CanvasRenderingContext2D,
  px: number,
  pal: FighterPalette,
  spriteId: FighterSpriteId,
  pose: 'ko_air_up' | 'ko_air_apex',
  flashWhite: boolean,
  headgearOff: boolean,
): void {
  const c = (col: string) => (flashWhite ? '#ffffff' : col);
  const ink = c(pal.ink);
  const skinHi = c(pal.skinHi);
  const skin = c(pal.skin);
  const skinDark = c(pal.skinDark);
  const hair = c(pal.hair);
  const hairHi = c(pal.hairHi);
  const gearHi = c(pal.gearHi);
  const gear = c(pal.gear);
  const gearDark = c(pal.gearDark);
  const shorts = c(pal.shorts);
  const shortsDark = c(pal.shortsDark);
  const trim = c(pal.trim);
  const gloveHi = c(pal.gloveHi);
  const glove = c(pal.glove);
  const gloveDark = c(pal.gloveDark);
  const boots = c(pal.boots);
  const bootsDark = c(pal.bootsDark);

  const isSpartan = spriteId === 'spartan';
  const isSamurai = spriteId === 'samurai';
  const isPhilosopher = spriteId === 'philosopher';
  const torsoCol = isSpartan ? gear : isSamurai || isPhilosopher ? shorts : skin;
  const torsoHi = isSpartan ? gearHi : isSamurai || isPhilosopher ? trim : skinHi;
  const torsoDk = isSpartan ? gearDark : isSamurai || isPhilosopher ? shortsDark : skinDark;

  if (pose === 'ko_air_up') {
    // Launched skyward: chest arched up, head snapped back, legs & arms dangling below!
    pxLimb(ctx, px, -3, -12, -5, -4, 3, skinDark, ink);
    box3(ctx, px, -8, -5, 5, 4, bootsDark, ink, boots);
    pxLimb(ctx, px, 3, -12, 5, -3, 3, skin, ink, skinHi);
    box3(ctx, px, 3, -4, 5, 4, boots, ink, trim, bootsDark);

    box3(ctx, px, -6, -18, 12, 7, shorts, ink, trim, shortsDark);
    box3(ctx, px, -7, -28, 12, 11, torsoCol, ink, torsoHi, torsoDk);

    // Arms flailing limply downward/outward
    pxLimb(ctx, px, -7, -24, -13, -17, 3, skinDark, ink);
    box3(ctx, px, -16, -19, 6, 5, glove, ink, gloveHi, gloveDark);
    pxLimb(ctx, px, 5, -24, 11, -18, 3, skin, ink, skinHi);
    box3(ctx, px, 9, -20, 6, 5, glove, ink, gloveHi, gloveDark);

    // Head violently snapped backward (chin pointed skyward!)
    box3(ctx, px, -11, -37, 9, 9, skin, ink, skinHi, skinDark);
    pxRect(ctx, px, -5, -34, 3, 3, '#ffffff'); // wide shocked eye
    pxRect(ctx, px, -4, -34, 1, 1, ink);
    pxRect(ctx, px, -5, -30, 3, 2, '#7f1d1d'); // shouting mouth
    if (!headgearOff && isPhilosopher) {
      box3(ctx, px, -12, -39, 9, 4, hair, ink, hairHi);
    } else if (spriteId === 'player') {
      box3(ctx, px, -13, -39, 9, 4, hair, ink, hairHi);
      pxRect(ctx, px, -11, -36, 8, 2, gear);
    }
  } else {
    // Zero-G Apex Arch: horizontal belly-up hang, head drooping left, legs drooping right!
    pxLimb(ctx, px, 6, -17, 13, -11, 3, skinDark, ink);
    box3(ctx, px, 12, -12, 6, 5, bootsDark, ink, boots);
    pxLimb(ctx, px, 5, -15, 11, -9, 4, skin, ink, skinHi);
    box3(ctx, px, 10, -10, 6, 5, boots, ink, trim, bootsDark);

    box3(ctx, px, -1, -22, 9, 8, shorts, ink, trim, shortsDark);
    box3(ctx, px, -11, -23, 12, 9, torsoCol, ink, torsoHi, torsoDk);

    // Arms hanging limp straight down in slow motion!
    pxLimb(ctx, px, -7, -15, -8, -8, 3, skin, ink, skinHi);
    box3(ctx, px, -10, -9, 6, 5, glove, ink, gloveHi, gloveDark);
    pxLimb(ctx, px, 0, -15, 2, -8, 3, skinDark, ink);
    box3(ctx, px, 0, -9, 6, 5, glove, ink, gloveHi, gloveDark);

    // Head drooping down on left
    box3(ctx, px, -19, -19, 9, 8, skin, ink, skinHi, skinDark);
    pxRect(ctx, px, -16, -16, 3, 1, ink); // closed dizzy eye
    if (spriteId === 'player') {
      box3(ctx, px, -21, -20, 7, 4, hair, ink, hairHi);
      pxRect(ctx, px, -19, -18, 4, 2, gear);
    } else if (isPhilosopher) {
      box3(ctx, px, -20, -21, 8, 4, hair, ink, hairHi);
    }
  }
}

function drawWeaponGlove(
  ctx: CanvasRenderingContext2D,
  px: number,
  x: number,
  y: number,
  cfg: ArticulatedPose,
  pose: FighterPose,
  spriteId: FighterSpriteId,
  pal: FighterPalette,
  flashWhite: boolean,
  isFront: boolean,
  tintColor?: string,
): void {
  const c = (col: string) => (tintColor ? tintColor : flashWhite ? '#ffffff' : col);
  const ink = c(pal.ink);
  const gloveHi = c(pal.gloveHi);
  const glove = c(pal.glove);
  const gloveDark = c(pal.gloveDark);
  const steelHi = c(pal.steelHi);
  const steel = c(pal.steel);
  const steelDark = c(pal.steelDark);
  const gearHi = c(pal.gearHi);
  const gear = c(pal.gear);
  const gearDark = c(pal.gearDark);

  if (spriteId === 'philosopher') {
    // Bare martial arts palm + glowing zen qi aura!
    box3(ctx, px, x - 3, y - 3, 6, 5, c(pal.skin), ink, c(pal.skinHi), c(pal.skinDark));
    if (isFront && pose !== 'idle_a' && pose !== 'idle_b' && !pose.startsWith('ko_')) {
      pxRect(ctx, px, x + 3, y - 3, 2, 5, gear);
      pxRect(ctx, px, x + 4, y - 2, 1, 3, gearHi);
    }
    return;
  }

  if (spriteId === 'kage') {
    // Midnight Shinobi armored hand + Twin Shadow Kunai / Wakizashi Blade!
    box3(ctx, px, x - 3, y - 3, 5, 5, glove, ink, gloveHi, gloveDark);
    if (!pose.startsWith('ko_')) {
      const bladeLen = isFront && (pose === 'jab' || pose === 'cross' || pose === 'hook') ? 19 : 13;
      box3(ctx, px, x + 1, y - 1, bladeLen, 2, steel, ink, '#ffffff', steelDark);
      pxRect(ctx, px, x + 2, y - 1, bladeLen - 2, 1, '#e0e7ff');
      pxRect(ctx, px, x, y - 2, 2, 4, gear); // indigo kunai ring / hilt
      if (isFront && (pose === 'jab' || pose === 'cross' || pose === 'hook')) {
        pxRect(ctx, px, x + 4, y - 3, bladeLen - 4, 1, gearHi); // shadow slash gleam
      }
    }
    return;
  }

  if (spriteId === 'lubu') {
    // Towering Three Kingdoms Warlord Gauntlet + Giant Sky Piercer Halberd (방천화극)!
    box3(ctx, px, x - 4, y - 4, 8, 7, glove, ink, gloveHi, gloveDark);
    if (isFront && !pose.startsWith('ko_')) {
      const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
      const shaftLen = isStrike ? 30 : 22;
      // Heavy obsidian-and-gold polearm shaft
      box3(ctx, px, x - 9, y - 1, shaftLen, 3, '#1f0404', ink, '#b91c1c', '#09060a');
      // Crimson silk war tassel under the blade!
      pxRect(ctx, px, x + shaftLen - 13, y + 2, 4, 5, '#dc2626');
      pxRect(ctx, px, x + shaftLen - 12, y + 3, 2, 4, '#f87171');
      // Twin golden-steel crescent blades + piercing spear tip!
      box3(ctx, px, x + shaftLen - 11, y - 7, 5, 15, steel, ink, '#ffffff', steelDark);
      pxRect(ctx, px, x + shaftLen - 10, y - 6, 2, 13, '#fef08a');
      box3(ctx, px, x + shaftLen - 6, y - 3, 8, 6, '#f8fafc', ink, '#ffffff', '#f5b82e');
      pxRect(ctx, px, x + shaftLen + 1, y - 1, 3, 2, '#ffffff');
    }
    return;
  }

  if (spriteId === 'spartan') {
    box3(ctx, px, x - 3, y - 3, 6, 5, glove, ink, gloveHi, gloveDark);
    if (isFront && !pose.startsWith('ko_')) {
      // Bronze Spear
      const spearLen = pose === 'jab' || pose === 'cross' ? 24 : 16;
      box3(ctx, px, x - 5, y - 1, spearLen, 2, '#78350f', ink, '#b45309');
      box3(ctx, px, x + spearLen - 5, y - 2, 6, 4, steel, ink, steelHi, steelDark);
      // Circular Hoplon Shield with crimson lambda crest!
      const sx = pose === 'guard' ? x + 2 : x - 2;
      const sy = pose === 'guard' ? y - 8 : y - 6;
      box3(ctx, px, sx, sy, 6, 16, gear, ink, gearHi, gearDark);
      pxRect(ctx, px, sx + 2, sy + 5, 2, 6, '#991b1b');
      pxRect(ctx, px, sx + 1, sy + 2, 4, 1, gearHi);
    }
    return;
  }

  if (spriteId === 'samurai') {
    box3(ctx, px, x - 3, y - 3, 5, 5, glove, ink, gloveHi, gloveDark);
    if (!isFront || pose.startsWith('ko_')) return;
    if (
      pose === 'guard' ||
      pose === 'windup' ||
      pose === 'idle_a' ||
      pose === 'idle_b' ||
      pose === 'upper_crouch'
    ) {
      // Sheathed katana at waist
      box3(ctx, px, -6, -15, 16, 3, '#111827', ink, gear, '#020617');
      pxRect(ctx, px, 7, -16, 2, 5, '#f5b82e'); // tsuba guard
    } else if (pose === 'upper' || pose === 'upper_jump' || pose === 'upper_land') {
      // Sky Cleave upward blade!
      box3(ctx, px, x, y - 18, 4, 18, steel, ink, steelHi, steelDark);
      pxRect(ctx, px, x + 2, y - 18, 1, 17, '#ffffff');
      pxRect(ctx, px, x - 1, y - 1, 6, 2, '#f5b82e');
    } else {
      // Horizontal Iaido Flash blade!
      box3(ctx, px, x + 2, y - 1, 22, 3, steel, ink, steelHi, steelDark);
      pxRect(ctx, px, x + 3, y - 1, 20, 1, '#ffffff');
      pxRect(ctx, px, x + 1, y - 3, 2, 6, '#f5b82e');
    }
    return;
  }

  if (spriteId === 'brutus') {
    // Heavy Yellow-Black Hazard Industrial Mech + 6-Barrel Rotary Minigun Arm!
    box3(ctx, px, x - 5, y - 4, 8, 8, glove, ink, gloveHi, gloveDark);
    pxRect(ctx, px, x - 4, y - 3, 2, 6, '#09070f'); // hazard black stripe
    pxRect(ctx, px, x - 1, y - 3, 2, 6, '#f59e0b'); // hazard yellow stripe
    if (isFront && !pose.startsWith('ko_')) {
      const gunLen = pose === 'jab' || pose === 'cross' || pose === 'hook' ? 16 : 12;
      // 3-tier rotary barrel assembly
      box3(ctx, px, x + 2, y - 4, gunLen, 8, steelDark, ink, steel, ink);
      pxRect(ctx, px, x + 3, y - 3, gunLen - 2, 1, steelHi); // top barrel
      pxRect(ctx, px, x + 3, y - 1, gunLen - 2, 2, steel); // middle barrel
      pxRect(ctx, px, x + 3, y + 2, gunLen - 2, 1, steelHi); // bottom barrel
      // Barrel clamp bands + glowing orange heat glow!
      pxRect(ctx, px, x + 6, y - 4, 2, 8, '#f59e0b');
      pxRect(ctx, px, x + gunLen - 1, y - 3, 2, 6, pose === 'jab' || pose === 'hook' ? '#f97316' : '#f59e0b');
    }
    return;
  }

  if (spriteId === 'tesla') {
    // White-Cyan Plasma Arc Gauntlet with twin crackling conductor prongs!
    box3(ctx, px, x - 4, y - 3, 7, 6, '#e2e8f0', ink, '#ffffff', '#64748b');
    pxRect(ctx, px, x - 2, y - 2, 3, 4, '#38bdf8'); // cyan capacitor cell
    if (!pose.startsWith('ko_')) {
      const prongLen = isFront && (pose === 'jab' || pose === 'cross' || pose === 'hook') ? 13 : 8;
      box3(ctx, px, x + 2, y - 4, prongLen, 2, '#0284c7', ink, '#bae6fd', '#0c4a6e');
      box3(ctx, px, x + 2, y + 1, prongLen, 2, '#0284c7', ink, '#bae6fd', '#0c4a6e');
      // Crackling electric spark between prongs!
      pxRect(ctx, px, x + 4, y - 1, prongLen - 2, 1, '#fef08a');
      pxRect(ctx, px, x + prongLen, y - 2, 2, 3, '#e0f2fe');
    }
    return;
  }

  if (spriteId === 'mirror09') {
    // Liquid-Chrome Android Hand + Holographic Magenta Energy Blade / EMP Emitter!
    box3(ctx, px, x - 3, y - 3, 6, 5, '#e2e8f0', ink, '#ffffff', '#64748b');
    pxRect(ctx, px, x - 1, y - 2, 2, 3, '#e879f9'); // magenta holo emitter core
    if (isFront && !pose.startsWith('ko_')) {
      const holoLen = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper' ? 16 : 9;
      box3(ctx, px, x + 2, y - 2, holoLen, 3, '#a855f7', ink, '#f5d0fe', '#581c87');
      pxRect(ctx, px, x + 3, y - 1, holoLen - 2, 1, '#ffffff');
    }
    return;
  }

  if (spriteId === 'valkyrie') {
    // Crimson-White Valkyrie Twin Micro-Missile Pod Gauntlets!
    box3(ctx, px, x - 4, y - 3, 7, 6, '#e2e8f0', ink, '#ffffff', '#94a3b8');
    if (!pose.startsWith('ko_')) {
      // Overslung crimson missile pod with 2 warhead tips
      box3(ctx, px, x - 2, y - 6, 10, 5, '#dc2626', ink, '#fca5a5', '#7f1d1d');
      pxRect(ctx, px, x + 7, y - 5, 2, 1, '#fef08a'); // missile tip 1
      pxRect(ctx, px, x + 7, y - 3, 2, 1, '#f97316'); // missile tip 2
      if (isFront) {
        box3(ctx, px, x + 3, y - 1, 6, 3, '#f97316', ink, '#fef08a', '#9a3412');
      }
    }
    return;
  }

  if (spriteId === 'omega_mkx') {
    // Apex Obsidian-Violet-Gold Dual-Rail Cyber Cannon Gauntlet!
    box3(ctx, px, x - 5, y - 4, 9, 8, '#3b0764', ink, '#c084fc', '#1e0436');
    pxRect(ctx, px, x - 3, y - 2, 5, 2, '#f5b82e'); // golden apex trim
    if (isFront && !pose.startsWith('ko_')) {
      const railLen = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper' ? 17 : 12;
      box3(ctx, px, x + 3, y - 4, railLen, 3, '#4c1d95', ink, '#e9d5ff', '#1e0436');
      box3(ctx, px, x + 3, y + 1, railLen, 3, '#4c1d95', ink, '#e9d5ff', '#1e0436');
      // Glowing gold-violet plasma core between rails!
      pxRect(ctx, px, x + 4, y - 1, railLen - 1, 2, '#f5b82e');
      pxRect(ctx, px, x + railLen + 1, y - 1, 2, 2, '#ffffff');
    }
    return;
  }

  if (spriteId === 'reaper') {
    // Shadow Reaper Skeletal Gauntlet + Giant Glowing Violet Death Scythe (사신의 낫)!
    box3(ctx, px, x - 3, y - 3, 6, 5, '#2e1065', ink, '#c084fc', '#09060a');
    if (isFront && !pose.startsWith('ko_')) {
      const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
      const shaftLen = isStrike ? 28 : 21;
      box3(ctx, px, x - 8, y - 1, shaftLen, 2, '#1e1b4b', ink, '#7e22ce', '#050308');
      // Sweeping curved violet-white death scythe crescent blade!
      const bx = x + shaftLen - 10;
      box3(ctx, px, bx, y - 9, 4, 11, '#c084fc', ink, '#ffffff', '#581c87');
      box3(ctx, px, bx + 3, y - 10, 6, 4, '#f8fafc', ink, '#ffffff', '#c084fc');
      box3(ctx, px, bx + 7, y - 8, 4, 7, '#a855f7', ink, '#f5d0fe', '#4c1d95');
      pxRect(ctx, px, bx + 9, y - 2, 2, 4, '#ffffff'); // razor scythe tip
    }
    return;
  }

  if (spriteId === 'ares') {
    // War God Molten Gauntlet + Blazing Flame Lance & Spiked Molten Aegis Shield!
    box3(ctx, px, x - 4, y - 4, 7, 7, '#b91c1c', ink, '#fde047', '#450a0a');
    if (isFront && !pose.startsWith('ko_')) {
      const lanceLen = pose === 'jab' || pose === 'cross' || pose === 'hook' ? 27 : 19;
      box3(ctx, px, x - 6, y - 1, lanceLen, 3, '#7c2d12', ink, '#f97316', '#450a0a');
      box3(ctx, px, x + lanceLen - 8, y - 4, 9, 8, '#f97316', ink, '#fef08a', '#dc2626');
      pxRect(ctx, px, x + lanceLen - 5, y - 2, 6, 4, '#ffffff'); // molten spear core
      // Spiked Molten Aegis Shield
      const sx = pose === 'guard' ? x + 3 : x - 2;
      box3(ctx, px, sx, y - 9, 6, 17, '#dc2626', ink, '#f59e0b', '#450a0a');
      pxRect(ctx, px, sx + 2, y - 5, 2, 9, '#fef08a');
    }
    return;
  }

  if (spriteId === 'musashi') {
    // True Niten Ichi-ryu Dual Blades: Long Katana in front hand + Wakizashi in back hand!
    box3(ctx, px, x - 3, y - 3, 5, 5, '#334155', ink, '#e2e8f0', '#0f172a');
    if (!pose.startsWith('ko_')) {
      const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
      if (isFront) {
        const len = isStrike ? 25 : 18;
        box3(ctx, px, x + 1, y - 2, len, 3, '#e2e8f0', ink, '#ffffff', '#64748b');
        pxRect(ctx, px, x + 2, y - 2, len - 2, 1, '#ffffff');
        pxRect(ctx, px, x, y - 4, 2, 7, '#f5b82e'); // golden tsuba
        if (isStrike) pxRect(ctx, px, x + 5, y - 4, len - 5, 1, '#f43f5e'); // crimson blade aura
      } else {
        // Off-hand Wakizashi!
        const len = isStrike ? 17 : 13;
        box3(ctx, px, x + 1, y - 1, len, 2, '#cbd5e1', ink, '#ffffff', '#475569');
        pxRect(ctx, px, x, y - 3, 2, 5, '#f5b82e');
      }
    }
    return;
  }

  if (spriteId === 'old_bolt') {
    // Legendary Mentor Golden-Crimson Master Gun-Gauntlets!
    box3(ctx, px, x - 6, y - 3, 5, 6, '#1e3a8a', ink, '#f5b82e', '#0f172a');
    pxRect(ctx, px, x - 5, y - 2, 3, 2, '#fef08a');
    box3(ctx, px, x - 2, y - 4, 9, 8, '#dc2626', ink, '#fef08a', '#7f1d1d');
    pxRect(ctx, px, x, y - 3, 6, 2, '#f5b82e'); // gold championship knuckle plate
    box3(ctx, px, x + 6, y - 2, 4, 4, '#f5b82e', ink, '#ffffff', '#92400e');
    if (isFront) pxRect(ctx, px, x + 9, y - 1, 2, 2, '#38bdf8'); // cyan master core
    return;
  }

  if (spriteId === 'chronos') {
    // Astral Time-God Hourglass Chrono-Gauntlets!
    box3(ctx, px, x - 4, y - 4, 8, 8, '#0d9488', ink, '#99f6e4', '#134e4a');
    pxRect(ctx, px, x - 2, y - 3, 4, 2, '#f5b82e'); // hourglass top
    pxRect(ctx, px, x - 1, y - 1, 2, 2, '#ffffff'); // time sand nexus
    pxRect(ctx, px, x - 2, y + 1, 4, 2, '#f5b82e'); // hourglass bottom
    if (isFront && !pose.startsWith('ko_')) {
      const beamLen = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper' ? 14 : 7;
      box3(ctx, px, x + 4, y - 2, beamLen, 4, '#2dd4bf', ink, '#ffffff', '#0f766e');
      pxRect(ctx, px, x + 5, y - 1, beamLen - 1, 2, '#fef08a');
    }
    return;
  }

  // Abyss Staircase 110F–190F Bespoke Gatekeeper Weapons!
  if (spriteId === 'blackbeard') {
    const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
    // Gold-trimmed pirate cuff
    box3(ctx, px, x - 5, y - 3, 6, 7, c('#7f1d1d'), ink, c('#f5b82e'), c('#450a0a'));
    if (isFront && !pose.startsWith('ko_')) {
      // Heavy Naval Broadside Hand-Cannon Gauntlet with glowing ember bore!
      const len = isStrike ? 16 : 12;
      box3(ctx, px, x, y - 4, len, 7, c('#334155'), ink, c('#94a3b8'), c('#0f172a'));
      pxRect(ctx, px, x + 2, y - 4, 2, 7, c('#f5b82e')); // brass barrel band 1
      pxRect(ctx, px, x + len - 4, y - 4, 2, 7, c('#f5b82e')); // brass band 2
      box3(ctx, px, x + len - 2, y - 5, 4, 9, c('#1e293b'), ink, c('#fbbf24'), c('#020617')); // flared muzzle
      pxRect(ctx, px, x + len, y - 2, 2, 3, isStrike ? c('#fef08a') : c('#fb923c')); // ember bore
    } else if (!pose.startsWith('ko_')) {
      // Off-hand Curved Steel Pirate Hook!
      box3(ctx, px, x, y - 2, 5, 4, c('#94a3b8'), ink, c('#f8fafc'), c('#334155'));
      box3(ctx, px, x + 4, y - 5, 3, 6, c('#cbd5e1'), ink, c('#ffffff'), c('#475569'));
      pxRect(ctx, px, x + 2, y - 6, 4, 2, c('#f8fafc'));
    }
    return;
  }

  if (spriteId === 'count_volt') {
    const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
    box3(ctx, px, x - 4, y - 4, 8, 8, c('#b45309'), ink, c('#fde047'), c('#451a03'));
    pxRect(ctx, px, x - 2, y - 2, 3, 3, c('#38bdf8')); // cyan pressure gauge
    if (isFront && !pose.startsWith('ko_')) {
      const len = isStrike ? 16 : 11;
      box3(ctx, px, x + 3, y - 4, len, 3, c('#d97706'), ink, c('#fef08a'), c('#78350f')); // upper brass pipe
      box3(ctx, px, x + 3, y, len, 3, c('#b45309'), ink, c('#fbbf24'), c('#451a03')); // lower brass pipe
      pxRect(ctx, px, x + 4, y - 1, len - 2, 2, c('#38bdf8')); // glowing steam-arc core
      pxRect(ctx, px, x + len + 1, y - 2, 3, 4, isStrike ? c('#ffffff') : c('#bae6fd'));
    }
    return;
  }

  if (spriteId === 'dracula') {
    const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
    box3(ctx, px, x - 4, y - 3, 7, 6, c('#1a060e'), ink, c('#e11d48'), c('#060205'));
    pxRect(ctx, px, x - 2, y - 2, 4, 2, c('#fde047')); // ornate gold knuckle filigree
    if (isFront && !pose.startsWith('ko_')) {
      // Blood-Silver Rapier-Pistol Gauntlet!
      const len = isStrike ? 22 : 15;
      box3(ctx, px, x + 2, y - 5, 3, 9, c('#fde047'), ink, c('#ffffff'), c('#92400e')); // rapier basket guard
      box3(ctx, px, x + 4, y - 2, len, 3, c('#f8fafc'), ink, c('#ffffff'), c('#64748b')); // silver blade-barrel
      pxRect(ctx, px, x + 5, y, len - 2, 1, c('#ff1e42')); // crimson blood edge
      if (isStrike) pxRect(ctx, px, x + len + 1, y - 2, 3, 3, c('#ff1e42'));
    }
    return;
  }

  if (spriteId === 'ramses') {
    const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
    // Gold & Lapis Pharaoh War Gauntlet + Solar Ankh Cannon-Scepter!
    box3(ctx, px, x - 4, y - 4, 8, 8, c('#eab308'), ink, c('#ffffff'), c('#854d0e'));
    pxRect(ctx, px, x - 2, y - 2, 4, 2, c('#1d4ed8')); // lapis stripe
    if (isFront && !pose.startsWith('ko_')) {
      const len = isStrike ? 20 : 14;
      box3(ctx, px, x + 3, y - 2, len, 3, c('#facc15'), ink, c('#fef08a'), c('#a16207')); // golden shaft
      pxRect(ctx, px, x + 6, y - 2, 2, 3, c('#1d4ed8'));
      // Radiant Cyan-Gold Solar Ankh Head!
      box3(ctx, px, x + len, y - 6, 7, 11, c('#facc15'), ink, c('#ffffff'), c('#a16207'));
      pxRect(ctx, px, x + len + 2, y - 4, 3, 7, isStrike ? c('#ffffff') : c('#38bdf8'));
    }
    return;
  }

  if (spriteId === 'bahamut') {
    const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
    // Massive Molten Dragon-Jaw Flame Gauntlets!
    box3(ctx, px, x - 5, y - 5, 10, 9, c('#292524'), ink, c('#dc2626'), c('#0c0a09'));
    pxRect(ctx, px, x - 3, y - 3, 6, 3, c('#f97316')); // magma knuckle glow
    if (isFront && !pose.startsWith('ko_')) {
      const reach = isStrike ? 14 : 9;
      box3(ctx, px, x + 3, y - 6, reach, 4, c('#dc2626'), ink, c('#fde047'), c('#7f1d1d')); // upper dragon jaw
      box3(ctx, px, x + 3, y + 1, reach - 1, 3, c('#991b1b'), ink, c('#f97316'), c('#450a0a')); // lower jaw
      pxRect(ctx, px, x + 4, y - 2, reach - 1, 3, isStrike ? c('#ffffff') : c('#fef08a')); // blazing furnace throat
      pxRect(ctx, px, x + reach + 1, y - 5, 3, 2, c('#fef08a')); // fang/claw tip
      pxRect(ctx, px, x + reach + 1, y + 1, 3, 2, c('#fef08a'));
    }
    return;
  }

  if (spriteId === 'freyja') {
    const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
    // Midnight-Indigo & Glacial Crystal Prism Rail-Gauntlet!
    box3(ctx, px, x - 4, y - 3, 7, 6, c('#1e2959'), ink, c('#38bdf8'), c('#0c162e'));
    if (isFront && !pose.startsWith('ko_')) {
      const len = isStrike ? 20 : 13;
      box3(ctx, px, x + 2, y - 3, len, 5, c('#38bdf8'), ink, c('#ffffff'), c('#0369a1'));
      pxRect(ctx, px, x + 4, y - 1, len - 3, 2, c('#ffffff')); // pure glacial core
      // Levitating Crystal Prism Diamond at muzzle!
      box3(ctx, px, x + len, y - 5, 5, 9, c('#bae6fd'), ink, c('#ffffff'), c('#0284c7'));
      pxRect(ctx, px, x + len + 2, y - 3, 2, 5, c('#ffffff'));
    }
    return;
  }

  if (spriteId === 'royal_flush') {
    const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
    // Crisp White-Glove & Gold-Plated Card-Shooter Cuff!
    box3(ctx, px, x - 5, y - 3, 4, 6, c('#140c1f'), ink, c('#fde047'), c('#05030a'));
    box3(ctx, px, x - 2, y - 3, 7, 6, c('#f8fafc'), ink, c('#ffffff'), c('#94a3b8'));
    if (isFront && !pose.startsWith('ko_')) {
      // Fan of 3 Razor Luminous Playing Cards!
      const spread = isStrike ? 4 : 2;
      box3(ctx, px, x + 4, y - 7 - spread, 5, 7, c('#ffffff'), ink, c('#ffffff'), c('#cbd5e1'));
      pxRect(ctx, px, x + 6, y - 5 - spread, 2, 2, c('#f43f5e')); // red diamond
      box3(ctx, px, x + 7 + spread, y - 4, 6, 7, c('#ffffff'), ink, c('#fef08a'), c('#cbd5e1'));
      pxRect(ctx, px, x + 9 + spread, y - 2, 2, 2, c('#0d0514')); // black spade
      box3(ctx, px, x + 5, y + 1 + Math.floor(spread / 2), 5, 7, c('#f8fafc'), ink, c('#f0abfc'), c('#94a3b8'));
      pxRect(ctx, px, x + 7, y + 3 + Math.floor(spread / 2), 2, 2, c('#e879f9')); // neon heart
    }
    return;
  }

  if (spriteId === 'dagon') {
    const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
    // Abyssal Barnacle-Bronze Bell-Cannon & Bioluminescent Trident Claw!
    box3(ctx, px, x - 5, y - 4, 8, 8, c('#0c2330'), ink, c('#2dd4bf'), c('#040e14'));
    if (isFront && !pose.startsWith('ko_')) {
      const len = isStrike ? 16 : 11;
      // Sunken Brass-Teal Bell Cannon with glowing eldritch violet core!
      box3(ctx, px, x + 2, y - 6, len, 11, c('#115e59'), ink, c('#5eead4'), c('#042f2e'));
      pxRect(ctx, px, x + 4, y - 4, len - 3, 7, c('#581c87')); // eldritch inner glow
      pxRect(ctx, px, x + 6, y - 2, len - 5, 3, isStrike ? c('#ffffff') : c('#f0abfc'));
      // 3 Trident Claw Prongs!
      pxRect(ctx, px, x + len + 1, y - 6, 4, 2, c('#5eead4'));
      pxRect(ctx, px, x + len + 2, y - 1, 5, 2, c('#f0abfc'));
      pxRect(ctx, px, x + len + 1, y + 3, 4, 2, c('#5eead4'));
    }
    return;
  }

  if (spriteId === 'metatron') {
    const isStrike = pose === 'jab' || pose === 'cross' || pose === 'hook' || pose === 'upper';
    // Porcelain-White & Sacred-Gold Seraphim Halo Blade-Cannon Gauntlet!
    box3(ctx, px, x - 4, y - 4, 8, 8, c('#f8fafc'), ink, c('#ffffff'), c('#64748b'));
    pxRect(ctx, px, x - 2, y - 2, 4, 4, c('#facc15')); // gold crest
    if (isFront && !pose.startsWith('ko_')) {
      const len = isStrike ? 25 : 17;
      box3(ctx, px, x + 3, y - 6, 3, 11, c('#facc15'), ink, c('#ffffff'), c('#a16207')); // radiant crossguard
      box3(ctx, px, x + 5, y - 3, len, 5, c('#fef08a'), ink, c('#ffffff'), c('#ca8a04')); // sacred energy blade
      pxRect(ctx, px, x + 6, y - 1, len - 2, 2, isStrike ? c('#ffffff') : c('#38bdf8')); // cyan judgment core
    }
    return;
  }

  // Pure Classic Boxing Legends (Floyd / Pacman / Foreman / Tyson / Ali) — classic laced boxing gloves!
  if (
    spriteId === 'floyd' ||
    spriteId === 'pacman' ||
    spriteId === 'foreman' ||
    spriteId === 'tyson' ||
    spriteId === 'ali'
  ) {
    const gw = spriteId === 'foreman' || spriteId === 'tyson' ? 9 : 8;
    const gh = spriteId === 'foreman' || spriteId === 'tyson' ? 7 : 6;
    box3(ctx, px, x - 4, y - 2, 3, gh - 1, '#f8fafc', ink, '#ffffff', '#94a3b8'); // crisp wrist tape
    box3(ctx, px, x - 2, y - 3, gw, gh, glove, ink, gloveHi, gloveDark);
    pxRect(ctx, px, x, y - 2, gw - 3, 2, gloveHi);
    if (spriteId === 'ali' && isFront) {
      pxRect(ctx, px, x - 3, y - 1, 2, 2, '#f5b82e'); // golden championship trim
    }
    return;
  }

  // Armored Gun-Gauntlet Boxers (Player / Rookie / Magnum King) — integrated mechanical gauntlets!
  const isKing = spriteId === 'king';
  const gw = isKing ? 10 : 8;
  const gh = isKing ? 8 : 7;

  // 1. Armored Forearm Bracer + Brass Shell Chamber (both front & back hands!)
  box3(ctx, px, x - 6, y - 3, 5, gh - 1, steelDark, ink, steel, ink);
  pxRect(ctx, px, x - 5, y - 2, 3, 2, '#f5b82e'); // golden brass ammo chamber
  pxRect(ctx, px, x - 5, y + 1, 3, 1, steelHi);

  // 2. Heavy Armored Fist Plate (Flush Gun-Gauntlet — no awkward sticking-out pipe!)
  const fistH = cfg.gunStyle === 'shotgun' && isFront ? gh + 1 : gh;
  box3(ctx, px, x - 2, y - 3, gw, fistH, glove, ink, gloveHi, gloveDark);
  pxRect(ctx, px, x, y - 2, gw - 3, 2, gloveHi); // armored top bevel
  // Steel knuckle guard with flush muzzle ports!
  box3(ctx, px, x + gw - 3, y - 2, 3, fistH - 2, steel, ink, steelHi, steelDark);
  pxRect(ctx, px, x + gw - 1, y - 1, 1, 2, '#0d0910'); // recessed muzzle bore

  if (!isFront || cfg.gunStyle === 'none') return;

  if (cfg.gunStyle === 'shotgun' || cfg.barrelAngle === 'up') {
    // Shotgun Gauntlet Mode: glowing orange heat vents + reinforced upper knuckle blast plate!
    pxRect(ctx, px, x - 1, y - 3, gw - 2, 1, '#fef08a');
    pxRect(ctx, px, x + 1, y - 1, 2, 2, '#f97316'); // glowing vent 1
    pxRect(ctx, px, x + 4, y - 1, 2, 2, '#f97316'); // glowing vent 2
    box3(ctx, px, x, y - 6, 5, 3, steel, ink, '#fed7aa', steelDark); // flush top blast ports
    pxRect(ctx, px, x + 1, y - 5, 1, 1, '#f97316');
    pxRect(ctx, px, x + 3, y - 5, 1, 1, '#f97316');
  } else if (cfg.gunStyle === 'sniper') {
    // Rail-Gauntlet Sniper Mode: sleek integrated rail + cyan holo-sight (compact, no long pipe!)
    box3(ctx, px, x - 1, y - 5, 6, 2, '#38bdf8', ink, '#e0f2fe', '#0284c7'); // holo sight on top
    box3(ctx, px, x + gw - 1, y - 1, 4, 3, steel, ink, '#38bdf8', steelDark); // short rail muzzle
    pxRect(ctx, px, x + gw + 2, y, 1, 1, '#e0f2fe');
  } else if (cfg.gunStyle === 'smg') {
    // Rapid-Fire Gauntlet Mode: compact side mag under bracer + violet muzzle glow!
    box3(ctx, px, x - 4, y + 3, 3, 4, steelDark, ink, '#a78bfa', ink); // wrist mag pack
    pxRect(ctx, px, x + gw - 1, y - 1, 2, 3, '#c084fc'); // violet charged muzzle
  } else {
    // Compact Pistol Gauntlet: subtle golden chamber glint & clean iron knuckles
    pxRect(ctx, px, x + gw - 1, y, 1, 1, '#fef08a');
  }

  if (pose === 'guard') {
    // Expanded forearm blast-shield during guard!
    box3(ctx, px, x + gw - 2, y - 9, 4, 17, steel, ink, steelHi, steelDark);
    pxRect(ctx, px, x + gw - 1, y - 5, 2, 9, glove);
  }
}

export function drawFighterSprite(
  ctx: CanvasRenderingContext2D,
  fighterId: FighterSpriteId,
  pose: FighterPose,
  centerX: number,
  footY: number,
  pixelSize: number,
  facingLeft: boolean,
  flashWhite = false,
  alpha = 1,
  angleRad = 0,
  groundShadowY?: number,
  headgearOff = false,
  scaleXMult = 1,
  tintColor?: string,
  abyssFloor?: number,
): void {
  const mirror = fighterId === 'origin';
  const rawDesign = mirror ? null : getAbyssFighterDesign(abyssFloor);
  // 110F–190F Abyss Gatekeepers use bespoke boss rendering (palettes, wings/capes, headgears & weapons),
  // while the 90 regular Abyss floor encounters use the modular abyssFighter system.
  const design = rawDesign && !rawDesign.boss ? rawDesign : null;
  // High-density unit size: scale relative to legacy pixelSize (legacy 3 -> high-density 2)
  const px = Math.max(1.5, (pixelSize * 2) / 3);
  const specialist = getAbyssSpecialist(fighterId);
  const spriteId = mirror ? 'player' : specialist ? REALM_FIGHTER_BASE[specialist.realm] : fighterId as BaseFighterSpriteId;
  const basePalette = PALETTES[spriteId];
  const pal = design ? {
    ...basePalette,
    gear: design.colors[0], gearHi: design.colors[1], gearDark: design.colors[2],
    glove: design.colors[0], gloveHi: design.colors[1], gloveDark: design.colors[2],
    trim: design.accent ?? basePalette.trim,
  } : specialist ? { ...basePalette, trim: specialist.kit.accent, gearHi: specialist.kit.accent } : basePalette;
  const originalPose = POSES[pose];
  const stance = design?.stance === 'wide'
    ? { ...originalPose, fFootX: originalPose.fFootX + 2, bFootX: originalPose.bFootX - 2 }
    : design?.stance === 'low'
      ? { ...originalPose, headY: originalPose.headY + 3, torsoTiltY: originalPose.torsoTiltY + 2 }
      : originalPose;
  const idle = pose === 'idle_a' || pose === 'idle_b';
  const forwardWeapon = design?.gear === 'rifle' || design?.gear === 'cannon' || design?.gear === 'crossbow';
  const shoulderWeapon = design?.gear === 'staff' || design?.gear === 'spear';
  const cfg = design && idle ? {
    ...stance,
    fHandX: stance.fHandX + (forwardWeapon ? 4 : shoulderWeapon ? 0 : -3),
    fHandY: stance.fHandY + (forwardWeapon ? -1 : shoulderWeapon ? 2 : 6),
    bHandX: stance.bHandX - (design.stance === 'wide' ? 4 : 2),
    bHandY: stance.bHandY + 3,
  } : stance;
  const hoverBoss = spriteId === 'dracula' || spriteId === 'freyja' || spriteId === 'dagon' || spriteId === 'metatron';
  const hover = (design?.stance === 'hover' || hoverBoss) && idle ? (pose === 'idle_a' ? 2 : 3) * px : 0;

  const isSpartan = spriteId === 'spartan';
  const isSamurai = spriteId === 'samurai';
  const isPhilosopher = spriteId === 'philosopher';
  const isKing = spriteId === 'king';
  const isRookie = spriteId === 'rookie';
  const isPlayer = spriteId === 'player';
  const isBilly = spriteId === 'billy';
  const isRose = spriteId === 'rose';
  const isDeadshot = spriteId === 'deadshot';
  const isWicks = spriteId === 'wicks';
  const isRicochet = spriteId === 'ricochet_boss';
  const isHeavy =
    isKing ||
    spriteId === 'foreman' ||
    spriteId === 'tyson' ||
    spriteId === 'lubu' ||
    spriteId === 'brutus' ||
    spriteId === 'omega_mkx' ||
    spriteId === 'ares' ||
    spriteId === 'chronos' ||
    spriteId === 'blackbeard' ||
    spriteId === 'bahamut' ||
    spriteId === 'dagon';

  const shadowY = groundShadowY ?? footY;
  const airLift = Math.max(0, shadowY - footY);
  const shadowScale = Math.max(0.32, 1 - airLift / 160);

  if (!tintColor) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = `rgba(0, 0, 0, ${0.48 * shadowScale})`;
    const shadowBase = pose === 'ko_down' ? 38 : design?.boss || isHeavy || isSpartan ? 26 : 22;
    const shadowW = Math.round(shadowBase * px * shadowScale);
    ctx.fillRect(
      Math.round(centerX - shadowW / 2),
      Math.round(shadowY - px * 1.4),
      shadowW,
      Math.round(px * 3),
    );
    ctx.restore();
  }

  // Phase 2 hook: if a 64x64 sprite sheet PNG+JSON exists in public/sprites/, draw it directly!
  if (!mirror && !design && !flashWhite && !tintColor && tryDrawSheetFrame(ctx, fighterId, pose, centerX, footY, facingLeft, alpha)) {
    return;
  }

  // Dedicated non-spinning KO layouts!
  if (pose === 'ko_down' || pose === 'ko_air_up' || pose === 'ko_air_apex') {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(centerX), Math.round(footY));
    if (facingLeft) ctx.scale(-1, 1);
    if (pose === 'ko_down') {
      drawKoDownLayout(
        ctx, px, pal, spriteId, flashWhite, headgearOff, design ?? undefined,
        mirror && !flashWhite ? ORIGIN_DUEL_ACCENT : undefined,
      );
    } else {
      drawKoAirLayout(ctx, px, pal, spriteId, pose, flashWhite, headgearOff);
    }
    ctx.restore();
    return;
  }

  const c = (col: string) => (tintColor ? tintColor : flashWhite ? '#ffffff' : col);
  const ink = c(pal.ink);
  const skinHi = c(pal.skinHi);
  const skin = c(pal.skin);
  const skinDark = c(pal.skinDark);
  const hairHi = c(pal.hairHi);
  const hair = c(pal.hair);
  const gearHi = c(pal.gearHi);
  const gear = c(pal.gear);
  const gearDark = c(pal.gearDark);
  const band = mirror ? c(ORIGIN_DUEL_ACCENT) : gear;
  const bandHi = mirror ? c('#bae6fd') : gearHi;
  const bandDark = mirror ? c('#075985') : gearDark;
  const shorts = c(pal.shorts);
  const shortsDark = c(pal.shortsDark);
  const trim = c(pal.trim);
  const boots = c(pal.boots);
  const bootsDark = c(pal.bootsDark);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(Math.round(centerX), Math.round(footY - hover));
  if (angleRad !== 0) {
    ctx.translate(0, -16 * px);
    ctx.rotate(angleRad);
    ctx.translate(0, 16 * px);
  }
  if (facingLeft) ctx.scale(-1, 1);
  ctx.scale(cfg.squashX * scaleXMult, cfg.squashY);

  const hipX = cfg.hipX;
  const hipY = cfg.hipY;
  const shoulderX = hipX + cfg.torsoLean;
  const shoulderY = hipY - 10 + cfg.torsoTiltY;
  const torsoW = design?.torso[0] ?? (
    isKing ||
    spriteId === 'foreman' ||
    spriteId === 'lubu' ||
    spriteId === 'brutus' ||
    spriteId === 'omega_mkx' ||
    spriteId === 'ares' ||
    spriteId === 'magnum_emperor' ||
    spriteId === 'leviathan' ||
    spriteId === 'asura' ||
    spriteId === 'blackbeard' ||
    spriteId === 'bahamut' ||
    spriteId === 'dagon'
      ? 13
      : isSpartan || spriteId === 'tyson' || spriteId === 'chronos' || spriteId === 'prometheus' || spriteId === 'alpha_omega' || spriteId === 'count_volt' || spriteId === 'ramses' || spriteId === 'metatron'
        ? 11
        : 10);
  const torsoH = design?.torso[1] ?? (
    isKing ||
    spriteId === 'foreman' ||
    spriteId === 'lubu' ||
    spriteId === 'omega_mkx' ||
    spriteId === 'ares' ||
    spriteId === 'magnum_emperor' ||
    spriteId === 'leviathan' ||
    spriteId === 'asura' ||
    spriteId === 'blackbeard' ||
    spriteId === 'bahamut' ||
    spriteId === 'dagon'
      ? 13
      : spriteId === 'count_volt' || spriteId === 'dracula' || spriteId === 'ramses' || spriteId === 'freyja' || spriteId === 'royal_flush' || spriteId === 'metatron'
        ? 12
        : 11);
  const torsoX = Math.round((hipX + shoulderX) / 2 - torsoW / 2);
  const torsoY = shoulderY - 1;

  if (design) {
    if (design.silhouette) drawAbyssArmor(ctx, px, torsoX, torsoY, design.silhouette, pal, c);
  } else if (specialist?.role === 'vanguard') {
    box3(ctx, px, torsoX - 4, torsoY - 1, 10, 7, gear, ink, trim, gearDark);
    box3(ctx, px, torsoX + torsoW - 5, torsoY, 9, 6, gear, ink, trim, gearDark);
  } else if (specialist?.role === 'artillery') {
    box3(ctx, px, torsoX - 6, torsoY - 7, 5, 18, gearDark, ink, gearHi, ink);
    box3(ctx, px, torsoX - 8, torsoY - 11, 14, 5, gear, ink, trim, gearDark);
    pxRect(ctx, px, torsoX + 5, torsoY - 10, 2, 3, trim);
  }

  // 0. Flowing Cape / Duster / Scarf / Cyber Wings behind iconic bosses!
  if (!design && spriteId === 'valkyrie') {
    // Aerodynamic White-Crimson Jet-Pack Wings + Glowing Thruster Flames!
    const flap = pose === 'idle_b' || pose === 'upper' || pose === 'cross' ? -2 : 0;
    box3(ctx, px, torsoX - 11, torsoY - 5 + flap, 11, 5, '#e2e8f0', ink, '#ffffff', '#94a3b8');
    pxRect(ctx, px, torsoX - 10, torsoY - 4 + flap, 8, 2, '#dc2626'); // crimson wing stripe
    box3(ctx, px, torsoX - 9, torsoY + 1 + flap, 9, 4, '#dc2626', ink, '#fca5a5', '#7f1d1d');
    // Orange-gold thruster flame under jetpack!
    pxRect(ctx, px, torsoX - 8, torsoY + 5 + flap, 4, 4, '#f97316');
    pxRect(ctx, px, torsoX - 7, torsoY + 6 + flap, 2, 3, '#fef08a');
  } else if (spriteId === 'tesla') {
    // Twin High-Voltage Shoulder Tesla Coils with crackling electric orbs!
    box3(ctx, px, torsoX - 5, torsoY - 10, 4, 11, '#334155', ink, '#94a3b8', '#0f172a');
    pxRect(ctx, px, torsoX - 5, torsoY - 8, 4, 1, '#38bdf8');
    pxRect(ctx, px, torsoX - 5, torsoY - 5, 4, 1, '#38bdf8');
    box3(ctx, px, torsoX - 6, torsoY - 13, 6, 4, '#38bdf8', ink, '#ffffff', '#0284c7');
    pxRect(ctx, px, torsoX - 4, torsoY - 12, 2, 2, '#fef08a');
  } else if (spriteId === 'omega_mkx') {
    // Twin Elevated Obsidian-Gold Apex Shoulder Rail-Pods!
    box3(ctx, px, torsoX - 8, torsoY - 7, 8, 6, '#3b0764', ink, '#c084fc', '#0f0a24');
    pxRect(ctx, px, torsoX - 7, torsoY - 5, 6, 2, '#f5b82e');
    box3(ctx, px, torsoX - 6, torsoY + 1, 7, 13, '#1e1b4b', ink, '#7e22ce', '#09060a');
    pxRect(ctx, px, torsoX - 5, torsoY + 12, 5, 2, '#f5b82e');
  } else if (spriteId === 'chronos') {
    // Giant Floating Golden Clockwork Halo + Astral Shroud behind the God of Time!
    const bob = pose === 'idle_b' ? -1 : 0;
    box3(ctx, px, torsoX - 10, torsoY - 12 + bob, 16, 3, '#f5b82e', ink, '#fef08a', '#92400e');
    box3(ctx, px, torsoX - 10, torsoY - 12 + bob, 3, 16, '#f5b82e', ink, '#fef08a', '#92400e');
    pxRect(ctx, px, torsoX - 6, torsoY - 8 + bob, 8, 2, '#2dd4bf'); // glowing clock hand
    box3(ctx, px, torsoX - 7, torsoY + 1, 8, 17, '#0f172a', ink, '#2dd4bf', ink);
    pxRect(ctx, px, torsoX - 7, torsoY + 16, 8, 2, '#f5b82e');
  } else if (spriteId === 'phantom_joker') {
    // Floating Trickster Playing Cards + Violet Swallowtail Coat!
    const bob = pose === 'idle_b' ? -2 : 0;
    box3(ctx, px, torsoX - 11, torsoY - 8 + bob, 5, 7, '#f8fafc', ink, '#ffffff', '#cbd5e1');
    pxRect(ctx, px, torsoX - 9, torsoY - 5 + bob, 2, 2, '#e11d48'); // heart card!
    box3(ctx, px, torsoX - 8, torsoY + 2, 8, 16, '#3b0764', ink, '#e879f9', '#1e0436');
    pxRect(ctx, px, torsoX - 7, torsoY + 15, 6, 2, '#f5b82e');
  } else if (spriteId === 'asura') {
    // 4 Extra Blazing Spectral Arms fanned behind the Six-Armed War Deity!
    const pulse = pose === 'idle_b' ? -1 : 0;
    box3(ctx, px, torsoX - 11, torsoY - 6 + pulse, 10, 4, '#dc2626', ink, '#fde047', '#7f1d1d');
    box3(ctx, px, torsoX - 13, torsoY + 2 - pulse, 11, 4, '#f97316', ink, '#fef08a', '#9a3412');
    box3(ctx, px, torsoX + torsoW - 1, torsoY - 8 + pulse, 8, 4, '#f59e0b', ink, '#fef08a', '#92400e');
  } else if (spriteId === 'zero_day') {
    // Floating Neon-Green Matrix Glitch Panels behind the Ghost Hacker!
    const jitter = pose === 'idle_b' ? 2 : 0;
    box3(ctx, px, torsoX - 10, torsoY - 7 + jitter, 7, 10, '#052e16', ink, '#4ade80', '#020804');
    pxRect(ctx, px, torsoX - 9, torsoY - 5 + jitter, 5, 1, '#4ade80');
    pxRect(ctx, px, torsoX - 9, torsoY - 2 + jitter, 3, 1, '#86efac');
    pxRect(ctx, px, torsoX - 8, torsoY + 1 + jitter, 4, 1, '#22c55e');
  } else if (spriteId === 'prometheus') {
    // Blazing Solar Sun-Disc Halo behind the Sun God!
    const bob = pose === 'idle_b' ? -1 : 0;
    box3(ctx, px, torsoX - 9, torsoY - 12 + bob, 18, 18, '#f97316', ink, '#fef08a', '#9a3412');
    pxRect(ctx, px, torsoX - 6, torsoY - 9 + bob, 12, 12, '#fde047');
    pxRect(ctx, px, torsoX - 4, torsoY - 7 + bob, 8, 8, '#ffffff');
  } else if (spriteId === 'alpha_omega') {
    // Cosmic Creator Twin Astral Rings (Gold Alpha + Violet Omega)!
    const bob = pose === 'idle_b' ? -2 : 0;
    box3(ctx, px, torsoX - 11, torsoY - 14 + bob, 22, 4, '#fde047', ink, '#ffffff', '#b45309');
    box3(ctx, px, torsoX - 11, torsoY - 14 + bob, 4, 22, '#a855f7', ink, '#f5d0fe', '#4c1d95');
    box3(ctx, px, torsoX - 8, torsoY + 2, 9, 17, '#0f0a24', ink, '#c084fc', '#04020a');
    pxRect(ctx, px, torsoX - 7, torsoY + 16, 7, 2, '#fde047');
  } else if (spriteId === 'blackbeard') {
    // Billowing Naval Pirate Captain Coat + Rear Brass Ship Cannon & Powder Smoke!
    const wave = pose === 'idle_b' || pose === 'jab' || pose === 'cross' || pose === 'hook' ? 2 : 0;
    box3(ctx, px, torsoX - 9 - wave, torsoY + 2, 9, 17, c('#0f172a'), ink, c('#1e293b'), c('#020617'));
    pxRect(ctx, px, torsoX - 8 - wave, torsoY + 3, 3, 14, c('#991b1b')); // crimson coat lining
    pxRect(ctx, px, torsoX - 9 - wave, torsoY + 17, 9, 2, c('#f5b82e')); // gold hem
    // Rear shoulder brass mortar tube + smoke puff
    box3(ctx, px, torsoX - 7, torsoY - 7, 5, 9, c('#475569'), ink, c('#f5b82e'), c('#0f172a'));
    pxRect(ctx, px, torsoX - 8, torsoY - 10 - (wave ? 1 : 0), 4, 3, c('#cbd5e1'));
  } else if (spriteId === 'count_volt') {
    // Twin Brass Steam Boiler Exhaust Stacks + Rising Cyan-White Steam Plumes + Aristocrat Tails!
    const puff = pose === 'idle_b' || pose === 'jab' || pose === 'cross' ? -2 : 0;
    box3(ctx, px, torsoX - 9, torsoY - 10, 4, 15, c('#92400e'), ink, c('#fde047'), c('#451a03'));
    box3(ctx, px, torsoX - 4, torsoY - 8, 4, 13, c('#b45309'), ink, c('#fbbf24'), c('#451a03'));
    pxRect(ctx, px, torsoX - 10, torsoY - 14 + puff, 5, 3, c('#e0f2fe')); // rising steam puff 1
    pxRect(ctx, px, torsoX - 6, torsoY - 12 - puff, 4, 3, c('#38bdf8')); // cyan steam puff 2
    box3(ctx, px, torsoX - 7, torsoY + 4, 7, 15, c('#291408'), ink, c('#78350f'), c('#0b0704'));
    pxRect(ctx, px, torsoX - 6, torsoY + 17, 5, 2, c('#fde047'));
  } else if (spriteId === 'dracula') {
    // Sweeping Jagged Bat-Wing Crimson-Lined Vampire Cape!
    const flap = pose === 'idle_b' || pose === 'jab' || pose === 'cross' || pose === 'upper' ? -2 : 0;
    box3(ctx, px, torsoX - 13, torsoY - 6 + flap, 13, 6, c('#0f0710'), ink, c('#4c0519'), c('#050206'));
    pxRect(ctx, px, torsoX - 11, torsoY - 4 + flap, 10, 3, c('#e11d48')); // blood-crimson inner wing
    box3(ctx, px, torsoX - 11, torsoY + flap, 11, 8, c('#1a060e'), ink, c('#9f1239'), c('#060205'));
    box3(ctx, px, torsoX - 9, torsoY + 8, 9, 11, c('#0c0610'), ink, c('#be123c'), c('#050206'));
    pxRect(ctx, px, torsoX - 13, torsoY + 1 + flap, 3, 5, c('#0f0710')); // bat-wing spike tip
    pxRect(ctx, px, torsoX - 10, torsoY + 17, 3, 3, c('#9f1239')); // tattered cape tail
  } else if (spriteId === 'ramses') {
    // Floating Golden Winged Sun-Disc Halo + Royal Lapis-Gold Pharaoh Cloak!
    const bob = pose === 'idle_b' ? -2 : 0;
    box3(ctx, px, torsoX - 11, torsoY - 14 + bob, 20, 4, c('#facc15'), ink, c('#ffffff'), c('#a16207')); // golden wings
    pxRect(ctx, px, torsoX - 9, torsoY - 12 + bob, 16, 1, c('#1d4ed8')); // lapis wing inlay
    box3(ctx, px, torsoX - 4, torsoY - 17 + bob, 8, 8, c('#fde047'), ink, c('#ffffff'), c('#ca8a04')); // solar disc
    pxRect(ctx, px, torsoX - 2, torsoY - 15 + bob, 4, 4, c('#38bdf8')); // turquoise sun gem
    box3(ctx, px, torsoX - 7, torsoY + 2, 8, 17, c('#1e3a8a'), ink, c('#3b82f6'), c('#0f172a'));
    pxRect(ctx, px, torsoX - 7, torsoY + 16, 8, 2, c('#facc15'));
  } else if (spriteId === 'bahamut') {
    // Swept Multi-Tiered Obsidian & Molten-Magma Dragon Wings + Spiked Tail!
    const flap = pose === 'idle_b' || pose === 'jab' || pose === 'cross' || pose === 'upper' ? -2 : 0;
    // Upper swept wing spar + magma membrane
    box3(ctx, px, torsoX - 16, torsoY - 11 + flap, 15, 5, c('#292524'), ink, c('#dc2626'), c('#0c0a09'));
    pxRect(ctx, px, torsoX - 14, torsoY - 9 + flap, 11, 2, c('#f97316'));
    box3(ctx, px, torsoX - 13, torsoY - 6 + flap, 12, 6, c('#991b1b'), ink, c('#fb923c'), c('#450a0a'));
    pxRect(ctx, px, torsoX - 11, torsoY - 4 + flap, 8, 2, c('#fef08a')); // glowing volcanic vein
    // Curving spiked dragon tail
    box3(ctx, px, torsoX - 12, torsoY + 9, 10, 4, c('#292524'), ink, c('#dc2626'), c('#0c0a09'));
    box3(ctx, px, torsoX - 16, torsoY + 7, 5, 4, c('#dc2626'), ink, c('#fde047'), c('#7f1d1d'));
  } else if (spriteId === 'freyja') {
    // Orbiting Glacial Ice Crystal Shards + Midnight-Indigo Royal Frost Cloak!
    const bob = pose === 'idle_b' ? -2 : 0;
    box3(ctx, px, torsoX - 14, torsoY - 10 + bob, 4, 9, c('#bae6fd'), ink, c('#ffffff'), c('#0284c7')); // shard 1
    box3(ctx, px, torsoX - 9, torsoY - 14 - bob, 3, 7, c('#38bdf8'), ink, c('#ffffff'), c('#0369a1')); // shard 2
    box3(ctx, px, torsoX + torsoW + 2, torsoY - 11 + bob, 3, 7, c('#e0f2fe'), ink, c('#ffffff'), c('#0284c7')); // shard 3
    box3(ctx, px, torsoX - 8, torsoY + 2, 8, 17, c('#1e1b4b'), ink, c('#38bdf8'), c('#0c0e28'));
    pxRect(ctx, px, torsoX - 8, torsoY + 15, 8, 3, c('#bae6fd')); // crystalline frost hem
  } else if (spriteId === 'royal_flush') {
    // Orbiting Luminous Playing Cards + Neon Gold Roulette Rim + Black Tuxedo Tailcoat!
    const bob = pose === 'idle_b' ? -2 : 0;
    // Spinning neon roulette arc behind shoulders
    box3(ctx, px, torsoX - 12, torsoY - 10 + bob, 11, 11, c('#140c1f'), ink, c('#fde047'), c('#05030a'));
    pxRect(ctx, px, torsoX - 10, torsoY - 8 + bob, 3, 3, c('#f43f5e'));
    pxRect(ctx, px, torsoX - 6, torsoY - 8 + bob, 3, 3, c('#fde047'));
    pxRect(ctx, px, torsoX - 10, torsoY - 4 + bob, 3, 3, c('#e879f9'));
    // Floating Ace Card
    box3(ctx, px, torsoX + torsoW + 1, torsoY - 11 - bob, 5, 7, c('#ffffff'), ink, c('#ffffff'), c('#cbd5e1'));
    pxRect(ctx, px, torsoX + torsoW + 3, torsoY - 9 - bob, 2, 2, c('#f43f5e'));
    // Jet-black swallowtail tuxedo coat
    box3(ctx, px, torsoX - 7, torsoY + 3, 7, 16, c('#0f0a1a'), ink, c('#f43f5e'), c('#05030a'));
    pxRect(ctx, px, torsoX - 6, torsoY + 17, 5, 2, c('#fde047'));
  } else if (spriteId === 'dagon') {
    // Writhing Asymmetric Bioluminescent Abyssal Tentacles!
    const writhe = pose === 'idle_b' || pose === 'jab' || pose === 'cross' ? 2 : 0;
    // Upper curling tentacle
    box3(ctx, px, torsoX - 11, torsoY - 8 + writhe, 9, 4, c('#0d3238'), ink, c('#2dd4bf'), c('#040e14'));
    box3(ctx, px, torsoX - 15, torsoY - 12 + writhe, 5, 5, c('#115e59'), ink, c('#5eead4'), c('#040e14'));
    pxRect(ctx, px, torsoX - 13, torsoY - 10 + writhe, 2, 2, c('#f0abfc')); // bioluminescent sucker
    // Mid curling tentacle
    box3(ctx, px, torsoX - 13, torsoY + 1 - writhe, 11, 4, c('#1f5e63'), ink, c('#5eead4'), c('#040e14'));
    pxRect(ctx, px, torsoX - 11, torsoY + 2 - writhe, 2, 2, c('#c084fc'));
    pxRect(ctx, px, torsoX - 7, torsoY + 2 - writhe, 2, 2, c('#f0abfc'));
    // Lower sweeping tentacle
    box3(ctx, px, torsoX - 12, torsoY + 10 + writhe, 10, 4, c('#0c2330'), ink, c('#2dd4bf'), c('#040e14'));
    pxRect(ctx, px, torsoX - 14, torsoY + 8 + writhe, 4, 3, c('#c084fc'));
  } else if (spriteId === 'metatron') {
    // Six-Winged Mechanical Seraphim Wings (3 angled golden-white feather-blade tiers)!
    const flap = pose === 'idle_b' || pose === 'jab' || pose === 'cross' || pose === 'upper' ? -2 : 0;
    // Top seraphim wing pair
    box3(ctx, px, torsoX - 16, torsoY - 13 + flap, 14, 4, c('#f8fafc'), ink, c('#ffffff'), c('#94a3b8'));
    pxRect(ctx, px, torsoX - 15, torsoY - 12 + flap, 11, 1, c('#facc15'));
    // Mid seraphim wing pair
    box3(ctx, px, torsoX - 14, torsoY - 6 + flap, 12, 4, c('#e2e8f0'), ink, c('#ffffff'), c('#64748b'));
    pxRect(ctx, px, torsoX - 12, torsoY - 5 + flap, 9, 1, c('#38bdf8')); // cyan circuit feather
    // Lower seraphim wing pair + front shoulder wingtip
    box3(ctx, px, torsoX - 11, torsoY + 1 - flap, 10, 4, c('#f8fafc'), ink, c('#fef08a'), c('#64748b'));
    box3(ctx, px, torsoX + torsoW - 1, torsoY - 11 + flap, 9, 4, c('#f8fafc'), ink, c('#fef08a'), c('#94a3b8'));
    pxRect(ctx, px, torsoX + torsoW + 1, torsoY - 10 + flap, 6, 1, c('#facc15'));
  } else if (!design && (
    isSpartan ||
    isKing ||
    isRicochet ||
    spriteId === 'lubu' ||
    spriteId === 'reaper' ||
    spriteId === 'ares' ||
    spriteId === 'musashi' ||
    spriteId === 'kage' ||
    spriteId === 'magnum_emperor'
  )) {
    const wave = pose === 'idle_b' || pose === 'jab' || pose === 'cross' || pose === 'hook' ? 2 : 0;
    const capeCol = isRicochet || spriteId === 'kage' ? gear : shorts;
    const capeDk = isRicochet || spriteId === 'kage' ? gearDark : shortsDark;
    box3(ctx, px, torsoX - 8 - wave, torsoY + 1, 8, 17, capeDk, ink, capeCol, ink);
    pxRect(ctx, px, torsoX - 7 - wave, torsoY + 2, 5, 14, capeCol);
    pxRect(ctx, px, torsoX - 8 - wave, torsoY + 16, 8, 2, trim);
  }

  // 1. Back Leg (Thigh -> Knee -> Shin -> Laced Boot)
  pxLimb(ctx, px, hipX - 2, hipY, cfg.bKneeX, cfg.bKneeY, 4, skinDark, ink);
  pxLimb(ctx, px, cfg.bKneeX, cfg.bKneeY, cfg.bFootX, cfg.bFootY - 3, 3, skinDark, ink);
  box3(ctx, px, cfg.bFootX - 3, cfg.bFootY - 5, 6, 5, bootsDark, ink, boots, ink);
  pxRect(ctx, px, cfg.bFootX - 2, cfg.bFootY - 1, 5, 1, '#f4ecd8'); // sole

  // 2. Back Arm (Shoulder -> Elbow -> Hand/Glove)
  const bElbowX = Math.round((shoulderX - 2 + cfg.bHandX) / 2) - 2;
  const bElbowY = Math.round((shoulderY + 2 + cfg.bHandY) / 2) + 2;
  pxLimb(ctx, px, shoulderX - 2, shoulderY + 2, bElbowX, bElbowY, 3, skinDark, ink);
  pxLimb(ctx, px, bElbowX, bElbowY, cfg.bHandX, cfg.bHandY, 3, skinDark, ink);
  if (design) {
    box3(ctx, px, cfg.bHandX - 2, cfg.bHandY - 3, 5, 4, gearDark, ink, gearHi, gearDark);
  } else {
    drawWeaponGlove(ctx, px, cfg.bHandX, cfg.bHandY, cfg, pose, spriteId, pal, flashWhite, false, tintColor);
  }

  // 3. Front Leg (Thigh -> Knee -> Shin -> Laced Boot)
  pxLimb(ctx, px, hipX + 2, hipY, cfg.fKneeX, cfg.fKneeY, 4, skin, ink, skinHi);
  pxLimb(ctx, px, cfg.fKneeX, cfg.fKneeY, cfg.fFootX, cfg.fFootY - 3, 3, skin, ink, skinHi);
  box3(ctx, px, cfg.fFootX - 3, cfg.fFootY - 5, 7, 5, boots, ink, trim, bootsDark);
  pxRect(ctx, px, cfg.fFootX - 1, cfg.fFootY - 4, 2, 2, '#f4ecd8'); // laces
  pxRect(ctx, px, cfg.fFootX - 2, cfg.fFootY - 1, 6, 1, '#f4ecd8'); // sole

  // 4. Lower Outfit (Boxing Trunks / Hakama / Toga)
  if (isSamurai) {
    box3(ctx, px, hipX - 7, hipY - 3, 14, 9, shorts, ink, '#334155', shortsDark);
    pxRect(ctx, px, hipX - 2, hipY - 1, 1, 7, shortsDark); // hakama pleat
    pxRect(ctx, px, hipX + 3, hipY - 1, 1, 7, shortsDark);
  } else if (isPhilosopher) {
    box3(ctx, px, hipX - 7, hipY - 3, 14, 9, shorts, ink, '#ffffff', shortsDark);
    pxRect(ctx, px, hipX - 6, hipY + 4, 12, 1, trim);
  } else {
    box3(ctx, px, hipX - 6, hipY - 3, 12, 7, shorts, ink, trim, shortsDark);
    pxRect(ctx, px, hipX - 6, hipY - 3, 12, 2, trim); // championship waistband
    pxRect(ctx, px, hipX - 1, hipY - 3, 3, 2, '#ffffff'); // belt buckle
  }
  if (design?.body === 'roller') {
    box3(ctx, px, hipX - 9, hipY + 5, 21, 6, gearDark, ink, gearHi, gearDark);
    for (let tread = 0; tread < 4; tread++) {
      pxRect(ctx, px, hipX - 7 + tread * 5, hipY + 7, 2, 2, gear);
    }
  } else if (design?.body === 'wraith' || design?.body === 'iceQueen') {
    box3(ctx, px, hipX - 5, hipY + 2, 7, 12, gearDark, ink, gearHi, gearDark);
    pxRect(ctx, px, hipX - 2, hipY + 3, 2, 10, gear);
  }

  // 5. Torso (3-tone shaded anatomy / armor / gi)
  if (design) {
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, gear, ink, gearHi, gearDark);
    pxRect(ctx, px, torsoX + 1, torsoY + 2, 2, torsoH - 4, gearHi);
    if (design.armor) drawAbyssArmor(ctx, px, torsoX, torsoY, design.armor, pal, c);
  } else if (isSamurai) {
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, shorts, ink, '#475569', shortsDark);
    // Crossed kimono lapel + crimson obi sash
    pxRect(ctx, px, torsoX + 2, torsoY + 1, 2, 5, '#e2e8f0');
    pxRect(ctx, px, torsoX, torsoY + torsoH - 3, torsoW, 3, gear);
    pxRect(ctx, px, torsoX, torsoY + torsoH - 3, torsoW, 1, gearHi);
  } else if (isPhilosopher) {
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, shorts, ink, '#ffffff', shortsDark);
    pxRect(ctx, px, torsoX, torsoY, 4, 4, skin); // bare shoulder
    pxRect(ctx, px, torsoX + 2, torsoY + 2, torsoW - 2, 2, trim);
    pxRect(ctx, px, torsoX + 4, torsoY + 5, torsoW - 4, 2, shortsDark);
  } else if (isSpartan) {
    // Sculpted bronze muscle cuirass!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, gear, ink, gearHi, gearDark);
    pxRect(ctx, px, torsoX + 2, torsoY + 3, 3, 2, gearHi); // pec highlight
    pxRect(ctx, px, torsoX + 6, torsoY + 3, 3, 2, gearHi);
    pxRect(ctx, px, torsoX + 2, torsoY + 7, torsoW - 4, 2, gearDark);
  } else if (isRookie) {
    // Street boxer tank top
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#1e293b', ink, '#475569', '#0f172a');
    pxRect(ctx, px, torsoX + 2, torsoY + 3, torsoW - 4, 2, gear); // chest stripe
  } else if (isBilly) {
    // Western leather vest + white shirt + crimson outlaw bandana!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#78350f', ink, '#b45309', '#451a03');
    pxRect(ctx, px, torsoX + 3, torsoY + 2, 4, torsoH - 3, '#f8fafc');
    pxRect(ctx, px, torsoX + 1, torsoY, torsoW - 2, 3, gear); // crimson bandana
    pxRect(ctx, px, torsoX + 4, torsoY + 2, 3, 2, gearHi);
  } else if (isRose) {
    // Mafia pinstripe coat + white dress shirt + crimson rose lapel!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, shorts, ink, '#475569', shortsDark);
    pxRect(ctx, px, torsoX + 2, torsoY + 1, 1, torsoH - 2, '#64748b'); // pinstripe
    pxRect(ctx, px, torsoX + 7, torsoY + 1, 1, torsoH - 2, '#64748b');
    pxRect(ctx, px, torsoX + 4, torsoY + 1, 2, 5, '#f8fafc'); // shirt V
    pxRect(ctx, px, torsoX + 5, torsoY + 2, 1, 5, gear); // crimson tie
    pxRect(ctx, px, torsoX + 2, torsoY + 3, 2, 2, gear); // crimson rose lapel!
  } else if (isDeadshot) {
    // Ballistic sniper trenchcoat + glowing crimson targeting core!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#1e293b', ink, '#475569', '#020617');
    pxRect(ctx, px, torsoX + 2, torsoY + 2, torsoW - 4, 2, '#334155');
    pxRect(ctx, px, torsoX + 4, torsoY + 4, 2, 2, gear); // crimson target core
    pxRect(ctx, px, torsoX + 4, torsoY + 4, 1, 1, gearHi);
  } else if (isWicks) {
    // Sleek tailored black noir suit + crisp white shirt + black tie!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, shorts, ink, '#334155', shortsDark);
    pxRect(ctx, px, torsoX + 3, torsoY + 1, 4, 5, trim);
    pxRect(ctx, px, torsoX + 5, torsoY + 1, 1, 6, '#09070f');
  } else if (isRicochet) {
    // Silver gunslinger duster + golden bandolier + crimson scarf!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, shorts, ink, '#64748b', shortsDark);
    pxRect(ctx, px, torsoX + 1, torsoY, torsoW - 2, 3, gear); // crimson scarf
    pxRect(ctx, px, torsoX + 2, torsoY + 3, 2, 2, trim); // diagonal gold bandolier
    pxRect(ctx, px, torsoX + 4, torsoY + 5, 2, 2, trim);
    pxRect(ctx, px, torsoX + 6, torsoY + 7, 2, 2, trim);
  } else if (spriteId === 'kage') {
    // Midnight Shinobi stealth armor + indigo cross-sash + crimson ninja belt!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, shorts, ink, '#312e81', shortsDark);
    pxRect(ctx, px, torsoX + 1, torsoY, torsoW - 2, 3, gear); // high shadow collar/scarf
    pxRect(ctx, px, torsoX + 2, torsoY + 3, 2, 2, gearHi);
    pxRect(ctx, px, torsoX + 4, torsoY + 5, 2, 2, gearHi);
    pxRect(ctx, px, torsoX + 6, torsoY + 7, 2, 2, gearHi);
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, '#e11d48'); // crimson obi
  } else if (spriteId === 'lubu') {
    // Towering Three Kingdoms Crimson-Gold Warlord Armor + Spiked Golden Pauldrons!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, shorts, ink, '#dc2626', shortsDark);
    // Golden lamellar chest plates
    box3(ctx, px, torsoX + 2, torsoY + 2, torsoW - 4, 5, gear, ink, gearHi, gearDark);
    pxRect(ctx, px, torsoX + 4, torsoY + 3, 4, 2, '#fef08a');
    pxRect(ctx, px, torsoX, torsoY + torsoH - 3, torsoW, 3, trim); // golden war belt
    // Massive spiked golden warlord pauldrons on both shoulders!
    box3(ctx, px, torsoX - 4, torsoY - 3, 6, 6, gear, ink, gearHi, gearDark);
    pxRect(ctx, px, torsoX - 3, torsoY - 5, 2, 3, '#fef08a');
    box3(ctx, px, torsoX + torsoW - 2, torsoY - 2, 5, 5, gear, ink, gearHi, gearDark);
  } else if (spriteId === 'brutus') {
    // Heavy Industrial Hazard-Striped Juggernaut Mech Chassis!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#334155', ink, '#94a3b8', '#0f172a');
    // Yellow-black hazard chest stripes + glowing orange furnace core
    pxRect(ctx, px, torsoX + 1, torsoY + 1, torsoW - 2, 3, '#f59e0b');
    pxRect(ctx, px, torsoX + 3, torsoY + 1, 2, 3, '#09070f');
    pxRect(ctx, px, torsoX + 7, torsoY + 1, 2, 3, '#09070f');
    box3(ctx, px, torsoX + 4, torsoY + 5, 5, 4, '#f97316', ink, '#fef08a', '#9a3412');
    // Massive blocky yellow hazard shoulder pauldrons!
    box3(ctx, px, torsoX - 4, torsoY - 2, 6, 6, '#f59e0b', ink, '#fde047', '#92400e');
    pxRect(ctx, px, torsoX - 2, torsoY - 1, 2, 4, '#09070f');
  } else if (spriteId === 'tesla') {
    // Sleek White-Cyan High-Voltage Exosuit + Glowing Blue Chest Arc Core!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#e2e8f0', ink, '#ffffff', '#64748b');
    pxRect(ctx, px, torsoX + 1, torsoY + 1, torsoW - 2, 2, '#0284c7');
    box3(ctx, px, torsoX + 3, torsoY + 4, 4, 4, '#38bdf8', ink, '#ffffff', '#0369a1');
    pxRect(ctx, px, torsoX + 4, torsoY + 5, 2, 2, '#fef08a'); // sparking center
    // Front shoulder mini-coil
    box3(ctx, px, torsoX + torsoW - 2, torsoY - 4, 4, 5, '#0284c7', ink, '#bae6fd', '#0c4a6e');
  } else if (spriteId === 'mirror09') {
    // Liquid-Chrome Specular Android Torso + Glowing Magenta Hologram Line!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#cbd5e1', ink, '#ffffff', '#475569');
    pxRect(ctx, px, torsoX + 1, torsoY + 1, 3, torsoH - 2, '#ffffff'); // chrome mirror sheen
    pxRect(ctx, px, torsoX + 4, torsoY + 2, 2, torsoH - 4, '#e879f9'); // magenta holo spine
    pxRect(ctx, px, torsoX + 1, torsoY + 5, torsoW - 2, 1, '#38bdf8'); // cyan scan line
  } else if (spriteId === 'valkyrie') {
    // Aerodynamic White-Crimson Flight Exosuit + Golden Chest Thruster Core!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#f8fafc', ink, '#ffffff', '#94a3b8');
    pxRect(ctx, px, torsoX + 1, torsoY + 1, torsoW - 2, 3, '#dc2626'); // crimson collar plate
    pxRect(ctx, px, torsoX + 3, torsoY + 4, 4, 3, '#f97316'); // amber core
    pxRect(ctx, px, torsoX + 4, torsoY + 5, 2, 1, '#fef08a');
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, '#dc2626');
  } else if (spriteId === 'omega_mkx') {
    // Apex Obsidian-Violet-Gold Boss Mecha Armor + Glowing Golden Reactor Core!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#2e1065', ink, '#a855f7', '#0f0a24');
    // Ornate golden rib-plating + bright reactor core
    pxRect(ctx, px, torsoX + 1, torsoY + 1, torsoW - 2, 2, '#f5b82e');
    box3(ctx, px, torsoX + 4, torsoY + 4, 5, 4, '#c084fc', ink, '#ffffff', '#6b21a8');
    pxRect(ctx, px, torsoX + 5, torsoY + 5, 3, 2, '#fef08a');
    pxRect(ctx, px, torsoX, torsoY + torsoH - 3, torsoW, 3, '#f5b82e');
    box3(ctx, px, torsoX + torsoW - 3, torsoY - 3, 5, 5, '#4c1d95', ink, '#f5b82e', '#1e0436');
  } else if (spriteId === 'reaper') {
    // Spectral Obsidian Reaper Shroud + Glowing Violet Skeletal Ribcage Emblem!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#0f0a18', ink, '#581c87', '#030206');
    pxRect(ctx, px, torsoX + 2, torsoY + 2, torsoW - 4, 1, '#e9d5ff'); // rib 1
    pxRect(ctx, px, torsoX + 2, torsoY + 4, torsoW - 4, 1, '#c084fc'); // rib 2
    pxRect(ctx, px, torsoX + 3, torsoY + 6, torsoW - 6, 1, '#a855f7'); // rib 3
    pxRect(ctx, px, torsoX + 4, torsoY + 1, 2, 7, '#e9d5ff'); // sternum
  } else if (spriteId === 'ares') {
    // Molten Bronze-Crimson War God Cuirass with Glowing Lava Fissures + Flaming Pauldrons!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#7f1d1d', ink, '#dc2626', '#450a0a');
    pxRect(ctx, px, torsoX + 2, torsoY + 2, 3, 2, '#f97316'); // magma fissure left
    pxRect(ctx, px, torsoX + 7, torsoY + 2, 3, 2, '#f97316'); // magma fissure right
    pxRect(ctx, px, torsoX + 5, torsoY + 4, 3, 4, '#fef08a'); // blazing war core
    pxRect(ctx, px, torsoX, torsoY + torsoH - 3, torsoW, 3, '#f59e0b');
    box3(ctx, px, torsoX - 4, torsoY - 3, 6, 6, '#dc2626', ink, '#fde047', '#7f1d1d');
    pxRect(ctx, px, torsoX - 3, torsoY - 6, 3, 4, '#f97316'); // shoulder flame
  } else if (spriteId === 'musashi') {
    // Master Ronin Black-Crimson Haori + Crossed White Kimono + Gold Crest!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#0f172a', ink, '#334155', '#020617');
    pxRect(ctx, px, torsoX + 2, torsoY + 1, 2, 5, '#f8fafc');
    pxRect(ctx, px, torsoX + 5, torsoY + 2, 3, 3, '#e11d48'); // crimson haori lapel
    pxRect(ctx, px, torsoX, torsoY + torsoH - 3, torsoW, 3, '#f5b82e'); // golden obi
  } else if (spriteId === 'old_bolt') {
    // Legendary Mentor Navy-Gold Championship Ring Jacket!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#1e3a8a', ink, '#3b82f6', '#0f172a');
    pxRect(ctx, px, torsoX + 1, torsoY, torsoW - 2, 2, '#f5b82e'); // gold collar
    pxRect(ctx, px, torsoX + 4, torsoY + 2, 2, torsoH - 3, '#fef08a'); // gold zipper stripe
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, '#dc2626');
  } else if (spriteId === 'chronos') {
    // Astral Teal-Gold Time Deity Robe + Glowing Golden Hourglass Chest Sigil!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#0f172a', ink, '#2dd4bf', '#040a0e');
    pxRect(ctx, px, torsoX + 2, torsoY + 2, torsoW - 4, 2, '#f5b82e');
    pxRect(ctx, px, torsoX + 4, torsoY + 4, 3, 2, '#ffffff');
    pxRect(ctx, px, torsoX + 2, torsoY + 6, torsoW - 4, 2, '#f5b82e');
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, '#2dd4bf');
  } else if (spriteId === 'phantom_joker') {
    // Checkered Violet-Crimson Trickster Tuxedo + Golden Diamond Tie!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#3b0764', ink, '#a855f7', '#1e0436');
    pxRect(ctx, px, torsoX + 2, torsoY + 1, 2, 2, '#e11d48');
    pxRect(ctx, px, torsoX + 6, torsoY + 1, 2, 2, '#f8fafc');
    pxRect(ctx, px, torsoX + 4, torsoY + 3, 2, 5, '#f5b82e');
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, '#e879f9');
  } else if (spriteId === 'magnum_emperor') {
    // Solid Gold Imperial Cuirass + Crimson Royal Sash + Golden Revolver Crest!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#eab308', ink, '#fef08a', '#854d0e');
    pxRect(ctx, px, torsoX + 2, torsoY + 2, torsoW - 4, 3, '#b91c1c');
    pxRect(ctx, px, torsoX + 5, torsoY + 5, 3, 3, '#ffffff');
    box3(ctx, px, torsoX - 4, torsoY - 3, 6, 6, '#f5b82e', ink, '#ffffff', '#92400e');
  } else if (spriteId === 'leviathan') {
    // Abyssal Heavy Diving Mecha Hull + Glowing Cyan Pressure Reactor!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#0c4a6e', ink, '#38bdf8', '#020617');
    box3(ctx, px, torsoX + 3, torsoY + 3, 7, 5, '#06b6d4', ink, '#e0f2fe', '#164e63');
    pxRect(ctx, px, torsoX + 5, torsoY + 4, 3, 3, '#ffffff');
    pxRect(ctx, px, torsoX, torsoY + torsoH - 3, torsoW, 3, '#22d3ee');
  } else if (spriteId === 'zero_day') {
    // Cyber Ghost Hacker Black Hoodie + Neon-Green Circuit Ribs!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#090d16', ink, '#1e293b', '#020408');
    pxRect(ctx, px, torsoX + 2, torsoY + 2, torsoW - 4, 1, '#4ade80');
    pxRect(ctx, px, torsoX + 3, torsoY + 4, torsoW - 6, 1, '#22c55e');
    pxRect(ctx, px, torsoX + 2, torsoY + 6, torsoW - 4, 1, '#4ade80');
    pxRect(ctx, px, torsoX + 4, torsoY + 2, 2, 6, '#86efac');
  } else if (spriteId === 'alpha_omega') {
    // Cosmic Creator White-Obsidian Celestial Robe + Alpha-Omega Golden Core!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, '#1e1b4b', ink, '#c084fc', '#04020a');
    pxRect(ctx, px, torsoX + 1, torsoY + 1, torsoW - 2, 2, '#fde047');
    box3(ctx, px, torsoX + 3, torsoY + 4, 5, 4, '#ffffff', ink, '#fde047', '#a855f7');
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, '#fde047');
  } else if (spriteId === 'blackbeard') {
    // Naval Dreadnought Captain Coat + Crossed Gold Bandolier + Crimson Sash!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, c('#111827'), ink, c('#334155'), c('#030712'));
    pxRect(ctx, px, torsoX + 1, torsoY + 1, 3, torsoH - 4, c('#7f1d1d')); // crimson lapel
    pxRect(ctx, px, torsoX + 4, torsoY + 2, 2, 2, c('#f5b82e')); // diagonal gold bandolier
    pxRect(ctx, px, torsoX + 6, torsoY + 4, 2, 2, c('#f5b82e'));
    pxRect(ctx, px, torsoX + 8, torsoY + 6, 2, 2, c('#f5b82e'));
    pxRect(ctx, px, torsoX, torsoY + torsoH - 3, torsoW, 3, c('#dc2626')); // crimson sash
    pxRect(ctx, px, torsoX + 5, torsoY + torsoH - 3, 3, 2, c('#fde047')); // gold buckle
  } else if (spriteId === 'count_volt') {
    // Brass-Trimmed Steampunk Waistcoat + Glowing Cyan Steam Furnace Core!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, c('#78350f'), ink, c('#d97706'), c('#451a03'));
    pxRect(ctx, px, torsoX + 1, torsoY + 1, torsoW - 2, 2, c('#fbbf24')); // brass collar
    box3(ctx, px, torsoX + 3, torsoY + 4, 5, 4, c('#0284c7'), ink, c('#e0f2fe'), c('#082f49')); // cyan steam core
    pxRect(ctx, px, torsoX + 5, torsoY + 5, 2, 2, c('#ffffff'));
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, c('#fbbf24'));
  } else if (spriteId === 'dracula') {
    // Pitch-Black Gothic Tailcoat + Crisp Ivory Cravat + Blood-Crimson Brooch!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, c('#0f0710'), ink, c('#3b0724'), c('#050206'));
    pxRect(ctx, px, torsoX + 3, torsoY + 1, 4, 4, c('#f8fafc')); // white jabot cravat
    pxRect(ctx, px, torsoX + 4, torsoY + 3, 2, 2, c('#ff1e42')); // crimson ruby brooch
    pxRect(ctx, px, torsoX + 2, torsoY + 6, torsoW - 4, 3, c('#9f1239')); // crimson vest
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, c('#fde047')); // gold trim
  } else if (spriteId === 'ramses') {
    // Radiant Gold-Lapis Pharaoh Collar + Bronze Chest + Turquoise Solar Medallion!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, c('#c9975b'), ink, c('#f3d2a2'), c('#7c5326'));
    pxRect(ctx, px, torsoX, torsoY, torsoW, 4, c('#facc15')); // broad gold usekh collar
    pxRect(ctx, px, torsoX + 1, torsoY + 2, torsoW - 2, 1, c('#1d4ed8')); // lapis collar inlay
    pxRect(ctx, px, torsoX + 4, torsoY + 4, 3, 3, c('#38bdf8')); // turquoise sun gem
    pxRect(ctx, px, torsoX, torsoY + torsoH - 3, torsoW, 3, c('#1e3a8a')); // lapis kilt belt
    pxRect(ctx, px, torsoX + 4, torsoY + torsoH - 3, 3, 2, c('#fde047'));
  } else if (spriteId === 'bahamut') {
    // Obsidian Scaled Dragon Cuirass + Blazing Magma Furnace Ribs!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, c('#1c1917'), ink, c('#57534e'), c('#080202'));
    pxRect(ctx, px, torsoX + 2, torsoY + 2, torsoW - 4, 2, c('#dc2626')); // crimson dragon scale 1
    pxRect(ctx, px, torsoX + 4, torsoY + 4, 5, 4, c('#f97316')); // blazing magma core
    pxRect(ctx, px, torsoX + 5, torsoY + 5, 3, 2, c('#fef08a')); // white-hot heart
    pxRect(ctx, px, torsoX + 2, torsoY + 9, torsoW - 4, 2, c('#dc2626'));
    box3(ctx, px, torsoX - 3, torsoY - 2, 5, 5, c('#dc2626'), ink, c('#fde047'), c('#7f1d1d')); // horned pauldron
  } else if (spriteId === 'freyja') {
    // Midnight-Indigo Royal Frost Gown + Glacial Cyan Diamond Bodice!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, c('#1e2959'), ink, c('#3b82f6'), c('#0c162e'));
    pxRect(ctx, px, torsoX + 1, torsoY, torsoW - 2, 2, c('#e0f2fe')); // snow-fur collar
    pxRect(ctx, px, torsoX + 3, torsoY + 3, 4, 5, c('#38bdf8')); // ice crystal sternum
    pxRect(ctx, px, torsoX + 4, torsoY + 4, 2, 3, c('#ffffff'));
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, c('#bae6fd'));
  } else if (spriteId === 'royal_flush') {
    // Jet-Black High-Roller Tuxedo + Crisp White Shirt + Neon Pink Bowtie & Gold Lapels!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, c('#140c1f'), ink, c('#3b0764'), c('#05030a'));
    pxRect(ctx, px, torsoX + 3, torsoY + 1, 4, 7, c('#f8fafc')); // crisp white shirt V
    pxRect(ctx, px, torsoX + 3, torsoY + 2, 4, 2, c('#f43f5e')); // hot crimson-pink bowtie
    pxRect(ctx, px, torsoX + 2, torsoY + 4, 1, 5, c('#fde047')); // gold lapel left
    pxRect(ctx, px, torsoX + 7, torsoY + 4, 1, 5, c('#fde047')); // gold lapel right
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, c('#fde047'));
  } else if (spriteId === 'dagon') {
    // Abyssal Deep-Sea Armor + Bioluminescent Seafoam Rib-Plates & Eldritch Violet Core!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, c('#0c2330'), ink, c('#1f5e63'), c('#040e14'));
    pxRect(ctx, px, torsoX + 2, torsoY + 2, torsoW - 4, 1, c('#2dd4bf')); // glowing seafoam gill 1
    pxRect(ctx, px, torsoX + 2, torsoY + 5, torsoW - 4, 1, c('#5eead4')); // gill 2
    box3(ctx, px, torsoX + 4, torsoY + 4, 5, 5, c('#581c87'), ink, c('#f0abfc'), c('#2e1065')); // eldritch pearl core
    pxRect(ctx, px, torsoX + 6, torsoY + 6, 2, 2, c('#ffffff'));
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, c('#2dd4bf'));
  } else if (spriteId === 'metatron') {
    // Porcelain-White Seraphim Mecha Cuirass + Sacred Gold Cross & Cyan Arc Core!
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, c('#f8fafc'), ink, c('#ffffff'), c('#64748b'));
    pxRect(ctx, px, torsoX + 4, torsoY + 1, 3, torsoH - 2, c('#facc15')); // golden vertical beam
    pxRect(ctx, px, torsoX + 1, torsoY + 4, torsoW - 2, 2, c('#facc15')); // golden crossbar
    pxRect(ctx, px, torsoX + 4, torsoY + 4, 3, 2, c('#38bdf8')); // cyan judgment core
    pxRect(ctx, px, torsoX, torsoY + torsoH - 2, torsoW, 2, c('#1e1b4b')); // royal navy waist
  } else {
    // Muscular shirtless boxer torso (Player / Magnum King)
    box3(ctx, px, torsoX, torsoY, torsoW, torsoH, skin, ink, skinHi, skinDark);
    // Pecs & abs definition!
    pxRect(ctx, px, torsoX + 2, torsoY + 2, torsoW - 4, 2, skinHi);
    pxRect(ctx, px, torsoX + 2, torsoY + 5, torsoW - 4, 1, skinDark);
    pxRect(ctx, px, torsoX + torsoW - 3, torsoY + 1, 3, torsoH - 1, skinDark);
    pxRect(ctx, px, torsoX + Math.floor(torsoW / 2), torsoY + 6, 1, 4, skinDark);
    if (isKing) {
      // Golden spiked championship pauldron!
      box3(ctx, px, torsoX - 3, torsoY - 2, 5, 5, gear, ink, gearHi, gearDark);
      pxRect(ctx, px, torsoX - 2, torsoY - 4, 2, 2, gearHi);
    }
  }

  // 6. Head & Signature Genre Headgear / Expressions
  const headW = isKing || spriteId === 'lubu' ? 10 : 9;
  const headH = 9;
  const hx = Math.round(cfg.headX - headW / 2);
  const hy = Math.round(cfg.headY - headH / 2);

  if (pose === 'ko_spin_back') {
    // Dedicated rear head view during whirlwind hook spin!
    box3(ctx, px, hx, hy, headW, headH, isSpartan ? gear : hair, ink, hairHi);
    if (isPlayer) pxRect(ctx, px, hx, hy + 3, headW, 2, band);
  } else {
    box3(ctx, px, hx, hy, headW, headH, skin, ink, skinHi, skinDark);
    pxRect(ctx, px, hx, hy + headH - 2, headW, 2, skinDark); // jawline shadow

    if (isSpartan && !headgearOff) {
      // Corinthian Bronze Helmet + Tall Flowing Red Plume!
      box3(ctx, px, hx - 1, hy - 1, headW + 2, headH, gear, ink, gearHi, gearDark);
      pxRect(ctx, px, hx + 5, hy + 3, 4, 3, ink); // T-visor
      pxRect(ctx, px, hx + 6, hy + 4, 2, 1, pal.eye); // glowing eye in visor
      box3(ctx, px, hx - 3, hy - 7, headW + 3, 6, hair, ink, hairHi, '#7f1d1d');
    } else if (isSamurai && !headgearOff) {
      // Wide Straw Kasa Hat + Shadowed Face with Crimson Glint!
      pxRect(ctx, px, hx, hy + 2, headW, 4, '#181322');
      pxRect(ctx, px, hx + headW - 3, hy + 4, 2, 1, pal.eye); // fierce red eye glint!
      box3(ctx, px, hx - 6, hy - 2, headW + 12, 4, hair, ink, hairHi, '#78350f');
      box3(ctx, px, hx - 2, hy - 5, headW + 4, 3, '#b45309', ink, '#fde68a');
    } else if (isPhilosopher) {
      // Wise White Hair + Flowing Beard + Focused Eyes
      pxRect(ctx, px, hx + headW - 3, hy + 3, 2, 2, pal.eye);
      box3(ctx, px, hx - 1, hy - 3, headW + 2, 4, hair, ink, hairHi);
      box3(ctx, px, hx + 2, hy + 6, headW, 6, hair, ink, hairHi, '#94a3b8');
    } else if (isKing && !headgearOff) {
      // Stern Eyes + Tall Ruby Golden Crown!
      pxRect(ctx, px, hx + headW - 3, hy + 3, 2, 2, ink);
      pxRect(ctx, px, hx + headW - 6, hy + 3, 2, 2, ink);
      pxRect(ctx, px, hx + headW - 6, hy + 2, 6, 1, '#78350f'); // thick brow
      box3(ctx, px, hx - 1, hy - 6, headW + 2, 6, gear, ink, gearHi, gearDark);
      pxRect(ctx, px, hx + 3, hy - 3, 3, 2, '#dc2626'); // crown ruby
    } else {
      // Expressive face (focused / hit grimace / standing KO / sweat drop)
      if (pose === 'ko_standing_ko' || pose === 'ko_chin_snap' || pose === 'ko_frozen') {
        pxRect(ctx, px, hx + headW - 4, hy + 3, 3, 3, '#ffffff');
        pxRect(ctx, px, hx + headW - 3, hy + 4, 1, 1, ink);
        if (pose === 'ko_standing_ko' || pose === 'ko_frozen') {
          pxRect(ctx, px, hx - 1, hy + 2, 2, 3, '#38bdf8'); // sweat drop
        }
        pxRect(ctx, px, hx + headW - 4, hy + 7, 3, 1, '#7f1d1d');
      } else if (pose === 'hit' || pose === 'ko_stagger_l' || pose === 'ko_stagger_r') {
        pxRect(ctx, px, hx + headW - 4, hy + 3, 3, 1, ink); // wincing eye
        pxRect(ctx, px, hx + headW - 4, hy + 6, 3, 2, '#7f1d1d'); // open mouth
      } else {
        // Fierce arcade eyes + brow
        pxRect(ctx, px, hx + headW - 3, hy + 3, 2, 2, ink);
        pxRect(ctx, px, hx + headW - 6, hy + 3, 2, 2, ink);
        pxRect(ctx, px, hx + headW - 6, hy + 2, 5, 1, hair);
        pxRect(ctx, px, hx + headW - 4, hy + 6, 3, 1, skinDark);
      }

    if (design) {
      if (!headgearOff) drawAbyssArmor(ctx, px, hx, hy, design.helmet, pal, c);
    } else if (isPlayer) {
        // Spiky black hair + red ninja headband with 2 trailing tails!
        box3(ctx, px, hx - 2, hy - 3, headW + 3, 4, hair, ink, hairHi);
        pxRect(ctx, px, hx - 3, hy - 5, 3, 3, hair);
        pxRect(ctx, px, hx + 2, hy - 5, 3, 2, hairHi);
      pxRect(ctx, px, hx - 1, hy + 1, headW + 1, 2, band);
      pxRect(ctx, px, hx, hy + 1, headW - 1, 1, bandHi);
        const tw = pose === 'idle_b' || pose === 'jab' || pose === 'cross' || pose === 'upper_jump' ? 2 : 0;
      box3(ctx, px, hx - 7, hy + 1 + tw, 6, 2, band, ink, bandHi, bandDark);
      box3(ctx, px, hx - 6, hy + 3 + tw, 4, 2, bandDark, ink, band);
      } else if (isRookie) {
        // Yellow sparring headgear
        box3(ctx, px, hx - 1, hy - 2, headW + 2, 4, gear, ink, gearHi, gearDark);
        pxRect(ctx, px, hx - 1, hy + 2, 3, 5, gear);
      } else if (spriteId === 'tyson') {
        // Iconic close-cropped buzz cut + facial tribal tattoo pixel mark!
        pxRect(ctx, px, hx, hy, headW - 1, 2, hair);
        pxRect(ctx, px, hx + headW - 5, hy + 4, 2, 2, '#18181b'); // iconic eye tattoo!
      } else if (spriteId === 'ali') {
        // Iconic 60s clean fade hair + sharp brows!
        box3(ctx, px, hx - 1, hy - 2, headW + 1, 3, hair, ink, hairHi);
      } else if (spriteId === 'pacman') {
        // Thick dark hair + goatee!
        box3(ctx, px, hx - 1, hy - 3, headW + 2, 4, hair, ink, hairHi);
        pxRect(ctx, px, hx + headW - 4, hy + 7, 3, 2, hair);
      } else if (spriteId === 'floyd') {
        // Shaved head + sharp chin beard!
        pxRect(ctx, px, hx + headW - 4, hy + 7, 3, 2, hair);
      } else if (spriteId === 'foreman') {
        // Classic 70s short afro!
        box3(ctx, px, hx - 2, hy - 3, headW + 3, 4, hair, ink, hairHi);
      } else if (isBilly) {
        // Wide-brimmed Cowboy Stetson Hat + crimson hatband!
        box3(ctx, px, hx - 4, hy - 2, headW + 8, 3, hair, ink, hairHi, '#78350f');
        box3(ctx, px, hx - 1, hy - 5, headW + 2, 3, hair, ink, hairHi);
        pxRect(ctx, px, hx - 1, hy - 2, headW + 2, 1, gear);
      } else if (isRose) {
        // Classic Gangster Fedora + crimson hatband!
        box3(ctx, px, hx - 3, hy - 2, headW + 7, 2, hair, ink, hairHi);
        box3(ctx, px, hx, hy - 5, headW, 3, hair, ink, hairHi);
        pxRect(ctx, px, hx, hy - 2, headW, 1, gear);
      } else if (isDeadshot) {
        // Tactical Sniper Hood + Glowing Crimson Monocular Visor!
        box3(ctx, px, hx - 1, hy - 2, headW + 2, headH + 1, hair, ink, hairHi, '#020617');
        pxRect(ctx, px, hx + 2, hy + 2, headW - 2, 4, '#0f172a');
        pxRect(ctx, px, hx + headW - 4, hy + 3, 3, 2, gear); // crimson laser eye!
        pxRect(ctx, px, hx + headW - 3, hy + 3, 1, 1, '#ffffff');
      } else if (isWicks) {
        // Sleek noir swept-back dark hair + neat beard!
        box3(ctx, px, hx - 2, hy - 3, headW + 3, 4, hair, ink, hairHi);
        pxRect(ctx, px, hx - 2, hy + 1, 3, 5, hair); // side locks
        pxRect(ctx, px, hx + headW - 4, hy + 7, 4, 2, hair); // beard
      } else if (isRicochet) {
        // Silver gunslinger swept hair + iconic silver mustache!
        box3(ctx, px, hx - 2, hy - 3, headW + 3, 4, hair, ink, hairHi);
        pxRect(ctx, px, hx + headW - 5, hy + 6, 5, 2, hairHi); // silver mustache
      } else if (spriteId === 'temujin') {
        // Fur-trimmed Mongol steppe helm + plume
        box3(ctx, px, hx - 2, hy - 3, headW + 4, 4, hair, ink, hairHi);
        pxRect(ctx, px, hx + 2, hy - 6, 3, 3, gear);
      } else if (spriteId === 'monk') {
        // Bald Shaolin crown with 3 golden incense dots!
        pxRect(ctx, px, hx + 2, hy + 1, 1, 1, gearHi);
        pxRect(ctx, px, hx + 4, hy + 1, 1, 1, gearHi);
        pxRect(ctx, px, hx + 6, hy + 1, 1, 1, gearHi);
      } else if (spriteId === 'ragnar') {
        // Horned Viking helm + braided war beard!
        box3(ctx, px, hx - 1, hy - 3, headW + 2, 4, '#57534e', ink, '#a8a29e');
        pxRect(ctx, px, hx - 3, hy - 6, 2, 4, '#f8fafc');
        pxRect(ctx, px, hx + headW + 1, hy - 6, 2, 4, '#f8fafc');
        box3(ctx, px, hx + 2, hy + 6, headW - 1, 5, hair, ink, hairHi);
      } else if (spriteId === 'kage') {
        // Shadow Ninja Cowl + glowing crimson slit!
        box3(ctx, px, hx - 1, hy - 2, headW + 2, headH + 1, hair, ink, hairHi);
        pxRect(ctx, px, hx + 2, hy + 2, headW - 2, 3, '#020617');
        pxRect(ctx, px, hx + headW - 3, hy + 3, 2, 1, pal.eye);
      } else if (spriteId === 'lubu') {
        // Iconic Golden Crown + Twin Tall Crimson Pheasant Plumes!
        box3(ctx, px, hx - 1, hy - 4, headW + 2, 4, gear, ink, gearHi);
        pxRect(ctx, px, hx - 4, hy - 11, 2, 8, hair);
        pxRect(ctx, px, hx + 1, hy - 12, 2, 9, hair);
      } else if (spriteId === 'brutus') {
        // Heavy Industrial Juggernaut Helmet + Orange Slit Visor + Hazard Crest!
        box3(ctx, px, hx - 2, hy - 3, headW + 4, headH + 2, '#334155', ink, '#94a3b8', '#0f172a');
        pxRect(ctx, px, hx, hy - 4, headW, 2, '#f59e0b');
        pxRect(ctx, px, hx + 2, hy + 2, headW - 1, 3, '#09070f');
        pxRect(ctx, px, hx + 3, hy + 3, headW - 2, 1, '#f97316'); // burning orange slit
      } else if (spriteId === 'tesla') {
        // High-Voltage Lab Helmet + Glowing Cyan Goggles + Lightning Fin!
        box3(ctx, px, hx - 1, hy - 3, headW + 2, 5, '#e2e8f0', ink, '#ffffff', '#64748b');
        pxRect(ctx, px, hx + 3, hy - 6, 2, 4, '#38bdf8'); // head antenna
        pxRect(ctx, px, hx + 3, hy - 7, 2, 1, '#fef08a');
        box3(ctx, px, hx + 2, hy + 2, headW - 1, 3, '#0284c7', ink, '#bae6fd', '#0c4a6e');
      } else if (spriteId === 'mirror09') {
        // Smooth Liquid-Chrome Mirror Faceplate + Glowing Magenta Holo Scanline!
        box3(ctx, px, hx - 1, hy - 2, headW + 2, headH + 1, '#e2e8f0', ink, '#ffffff', '#64748b');
        pxRect(ctx, px, hx + 1, hy + 2, headW, 3, '#1e1b4b');
        pxRect(ctx, px, hx + 2, hy + 3, headW - 1, 1, '#e879f9');
        pxRect(ctx, px, hx + headW - 3, hy + 3, 2, 1, '#ffffff');
      } else if (spriteId === 'valkyrie') {
        // Sleek Crimson-White Valkyrie Aero-Helmet + Swept Wing Fins + Gold Visor!
        box3(ctx, px, hx - 1, hy - 3, headW + 2, 5, '#dc2626', ink, '#fca5a5', '#7f1d1d');
        pxRect(ctx, px, hx - 4, hy - 5, 4, 3, '#f8fafc'); // swept wing ear-fin!
        pxRect(ctx, px, hx + 2, hy + 2, headW - 1, 3, '#09070f');
        pxRect(ctx, px, hx + 3, hy + 3, headW - 2, 1, '#fef08a');
      } else if (spriteId === 'omega_mkx') {
        // Apex Obsidian Cyber-Emperor Crown Helmet + Twin Gold V-Horns + Radiant Visor!
        box3(ctx, px, hx - 1, hy - 3, headW + 2, headH + 1, '#2e1065', ink, '#a855f7', '#0f0a24');
        pxRect(ctx, px, hx - 3, hy - 7, 2, 5, '#f5b82e'); // left gold V-horn
        pxRect(ctx, px, hx + headW, hy - 7, 2, 5, '#f5b82e'); // right gold V-horn
        pxRect(ctx, px, hx + 2, hy + 2, headW - 1, 3, '#09070f');
        pxRect(ctx, px, hx + 3, hy + 3, headW - 2, 1, '#fef08a');
      } else if (spriteId === 'reaper') {
        // Shadow Hood + Glowing Violet Eyes!
        box3(ctx, px, hx - 2, hy - 3, headW + 4, 5, hair, ink, hairHi);
        pxRect(ctx, px, hx + 3, hy + 3, 2, 2, pal.eye);
        pxRect(ctx, px, hx + 6, hy + 3, 2, 2, pal.eye);
      } else if (spriteId === 'ares') {
        // Flaming War God Helmet!
        box3(ctx, px, hx - 1, hy - 2, headW + 2, 5, gear, ink, gearHi);
        box3(ctx, px, hx - 2, hy - 7, headW + 2, 5, hair, ink, hairHi);
      } else if (spriteId === 'musashi') {
        // Ronin Topknot + Crimson Headband!
        box3(ctx, px, hx - 1, hy - 3, headW + 2, 4, hair, ink, hairHi);
        pxRect(ctx, px, hx + 1, hy - 6, 4, 3, hair);
        pxRect(ctx, px, hx - 1, hy + 1, headW + 1, 2, gear);
      } else if (spriteId === 'old_bolt') {
        // Legendary Silver Spiky Hair + Golden Mentor Headband + Beard!
        box3(ctx, px, hx - 2, hy - 3, headW + 3, 4, hair, ink, hairHi);
        pxRect(ctx, px, hx - 1, hy + 1, headW + 1, 2, gear);
        pxRect(ctx, px, hx + headW - 4, hy + 7, 4, 2, hair);
      } else if (spriteId === 'chronos') {
        // Astral Time-God Halo Crown + Glowing Eyes!
        box3(ctx, px, hx - 2, hy - 6, headW + 4, 3, hair, ink, hairHi);
        pxRect(ctx, px, hx + 3, hy + 3, 2, 2, pal.eye);
        pxRect(ctx, px, hx + 6, hy + 3, 2, 2, pal.eye);
      } else if (spriteId === 'phantom_joker') {
        // Twin-Pointed Jester Crown Hat + Wicked Crimson Grin!
        box3(ctx, px, hx - 3, hy - 5, 5, 5, '#a855f7', ink, '#f0abfc');
        box3(ctx, px, hx + 5, hy - 5, 5, 5, '#e11d48', ink, '#fda4af');
        pxRect(ctx, px, hx + 2, hy + 6, 5, 2, '#e11d48');
      } else if (spriteId === 'magnum_emperor') {
        // Tall Imperial 3-Spike Gold Crown + Glowing Eyes!
        box3(ctx, px, hx - 2, hy - 7, headW + 4, 7, '#f5b82e', ink, '#ffffff', '#92400e');
        pxRect(ctx, px, hx + 3, hy - 4, 3, 3, '#dc2626');
        pxRect(ctx, px, hx + headW - 3, hy + 3, 2, 2, '#fde047');
      } else if (spriteId === 'leviathan') {
        // Deep-Sea Armored Diving Dome Helmet + Glowing Cyan Viewport!
        box3(ctx, px, hx - 2, hy - 3, headW + 4, headH + 2, '#0284c7', ink, '#7dd3fc', '#0c4a6e');
        box3(ctx, px, hx + 2, hy + 2, headW - 1, 4, '#083344', ink, '#67e8f9', '#020617');
        pxRect(ctx, px, hx + 4, hy + 3, 4, 2, '#67e8f9');
      } else if (spriteId === 'asura') {
        // Blazing Flame Crown + 3rd Eye Forehead Mark!
        box3(ctx, px, hx - 2, hy - 6, headW + 4, 5, '#f97316', ink, '#fef08a', '#9a3412');
        pxRect(ctx, px, hx + 4, hy + 1, 2, 2, '#fef08a'); // 3rd eye!
        pxRect(ctx, px, hx + 3, hy + 4, 2, 1, '#fef08a');
        pxRect(ctx, px, hx + 6, hy + 4, 2, 1, '#fef08a');
      } else if (spriteId === 'zero_day') {
        // Hacker Cyber-Hood + Glowing Neon Green Matrix Visor (`[01]`)!
        box3(ctx, px, hx - 2, hy - 3, headW + 4, headH + 2, '#0f172a', ink, '#334155', '#020408');
        pxRect(ctx, px, hx + 1, hy + 2, headW, 4, '#020617');
        pxRect(ctx, px, hx + 2, hy + 3, 3, 2, '#4ade80');
        pxRect(ctx, px, hx + 6, hy + 3, 2, 2, '#86efac');
      } else if (spriteId === 'prometheus') {
        // Radiant Solar Flare Crown + Blinding White Eyes!
        box3(ctx, px, hx - 2, hy - 7, headW + 4, 6, '#fde047', ink, '#ffffff', '#f97316');
        pxRect(ctx, px, hx + 3, hy + 3, 2, 2, '#ffffff');
        pxRect(ctx, px, hx + 6, hy + 3, 2, 2, '#ffffff');
      } else if (spriteId === 'alpha_omega') {
        // Celestial Floating Crown + Glowing Golden Third Eye!
        box3(ctx, px, hx - 3, hy - 8, headW + 6, 3, '#fde047', ink, '#ffffff', '#b45309');
        pxRect(ctx, px, hx + 2, hy + 2, headW - 2, 4, '#0f0a24');
        pxRect(ctx, px, hx + 4, hy + 3, 3, 2, '#fde047');
      } else if (spriteId === 'corsair_gunner') {
        // Pirate Bandana + Eye Patch!
        box3(ctx, px, hx - 1, hy - 3, headW + 2, 4, '#0c4a6e', ink, '#38bdf8', '#082f49');
        pxRect(ctx, px, hx + 2, hy + 2, 3, 2, '#020617'); // eyepatch
        pxRect(ctx, px, hx + 6, hy + 2, 2, 2, '#38bdf8');
      } else if (spriteId === 'blackbeard') {
        // Pirate Captain Tricorne Hat + Skull Emblem + Flickering Matchlock Beard Fuses!
        const flicker = pose === 'idle_b' || pose === 'jab' || pose === 'cross' ? 1 : 0;
        box3(ctx, px, hx - 5, hy - 6, headW + 10, 5, c('#111827'), ink, c('#f5b82e'), c('#030712'));
        pxRect(ctx, px, hx + 3, hy - 4, 3, 2, c('#f8fafc')); // white skull emblem
        box3(ctx, px, hx - 1, hy + 6, headW + 2, 5, c('#111827'), ink, c('#374151'), c('#030712')); // full beard
        pxRect(ctx, px, hx + 1, hy + 9, 2, 2 + flicker, c('#fb923c')); // lit matchlock fuse 1
        pxRect(ctx, px, hx + headW - 2, hy + 9, 2, 2 + (1 - flicker), c('#fde047')); // lit fuse 2
      } else if (spriteId === 'steam_golem') {
        // Brass Boiler Dome Head + Glowing Cyan Furnace Eye + Exhaust Pipe!
        box3(ctx, px, hx - 1, hy - 4, headW + 2, headH + 3, '#b45309', ink, '#fde68a', '#78350f');
        pxRect(ctx, px, hx + 3, hy - 7, 3, 4, '#57534e'); // chimney stack
        pxRect(ctx, px, hx + 2, hy + 2, headW - 3, 3, '#082f49');
        pxRect(ctx, px, hx + 4, hy + 2, 3, 3, '#38bdf8');
      } else if (spriteId === 'count_volt') {
        // Steampunk Brass Top Hat + Glowing Cyan/Gold Goggles + Pressure Monocle!
        box3(ctx, px, hx - 4, hy - 2, headW + 8, 2, c('#451a03'), ink, c('#fbbf24'), c('#0b0704'));
        box3(ctx, px, hx - 1, hy - 9, headW + 2, 7, c('#78350f'), ink, c('#f59e0b'), c('#451a03'));
        pxRect(ctx, px, hx, hy - 4, headW, 2, c('#fde047')); // brass hat band
        pxRect(ctx, px, hx + 1, hy - 5, 3, 3, c('#38bdf8')); // glowing cyan goggle
        pxRect(ctx, px, hx + 5, hy - 5, 3, 3, c('#fef08a')); // glowing gold goggle
        pxRect(ctx, px, hx + 5, hy + 2, 3, 2, c('#38bdf8')); // pressure monocle
      } else if (spriteId === 'crimson_thrall' || spriteId === 'dracula') {
        // Gothic Vampire Spiked Collar + Silver Hair + Crimson Eyes (+ Gold Diadem for Dracula!)
        box3(ctx, px, hx - 4, hy + 1, 4, 7, c('#881337'), ink, c('#f43f5e'), c('#4c0519'));
        box3(ctx, px, hx + headW, hy + 1, 4, 7, c('#881337'), ink, c('#f43f5e'), c('#4c0519'));
        if (spriteId === 'dracula') {
          box3(ctx, px, hx - 2, hy - 3, headW + 4, 4, c('#e2e8f0'), ink, c('#ffffff'), c('#94a3b8')); // silver hair
          box3(ctx, px, hx, hy - 7, headW, 4, c('#fde047'), ink, c('#ffffff'), c('#b45309')); // royal vampire crown
          pxRect(ctx, px, hx + 4, hy - 6, 2, 2, c('#ff1e42')); // blood ruby
        }
        pxRect(ctx, px, hx + 2, hy + 2, 2, 2, c('#ff1e42'));
        pxRect(ctx, px, hx + 6, hy + 2, 2, 2, c('#ff1e42'));
      } else if (spriteId === 'anubis_guard' || spriteId === 'ramses') {
        // Egyptian Jackal Ears (Anubis) / Gold & Lapis-Blue Striped Nemes Pharaoh Crown (Ramses)!
        if (spriteId === 'anubis_guard') {
          box3(ctx, px, hx, hy - 7, 3, 6, '#1e293b', ink, '#fde047', '#0f172a');
          box3(ctx, px, hx + headW - 3, hy - 7, 3, 6, '#1e293b', ink, '#fde047', '#0f172a');
        } else {
          box3(ctx, px, hx - 4, hy - 5, headW + 8, 9, c('#facc15'), ink, c('#ffffff'), c('#a16207'));
          pxRect(ctx, px, hx - 3, hy - 3, headW + 6, 2, c('#1d4ed8')); // bold lapis stripe 1
          pxRect(ctx, px, hx - 3, hy + 1, 3, 3, c('#1d4ed8')); // lapis side drape L
          pxRect(ctx, px, hx + headW, hy + 1, 3, 3, c('#1d4ed8')); // lapis side drape R
          box3(ctx, px, hx + 3, hy - 9, 3, 5, c('#fde047'), ink, c('#ffffff'), c('#a16207')); // Uraeus cobra crest
          pxRect(ctx, px, hx + 4, hy - 8, 1, 2, c('#38bdf8')); // cobra gem
        }
        pxRect(ctx, px, hx + 3, hy + 2, 2, 2, c('#fef08a'));
        pxRect(ctx, px, hx + 6, hy + 2, 2, 2, c('#fef08a'));
      } else if (spriteId === 'frost_sentinel' || spriteId === 'freyja') {
        const crown = spriteId === 'freyja';
        if (crown) {
          box3(ctx, px, hx - 2, hy - 1, headW + 4, 5, c('#bae6fd'), ink, c('#ffffff'), c('#38bdf8')); // silver-ice hair
        }
        box3(ctx, px, hx - 2, hy - 3, headW + 4, 3, c('#1e2959'), ink, c('#bae6fd'), c('#0c162e'));
        for (let point = 0; point < (crown ? 3 : 2); point++) {
          const height = crown && point === 1 ? 8 : 5;
          box3(ctx, px, hx + point * 3, hy - height - 2, 3, height, c('#e0f2fe'), ink, c('#ffffff'), c('#0284c7'));
        }
        pxRect(ctx, px, hx + 2, hy + 2, 2, 2, c('#38bdf8'));
        pxRect(ctx, px, hx + 6, hy + 2, 2, 2, c('#38bdf8'));
      } else if (spriteId === 'neon_dealer' || spriteId === 'royal_flush') {
        const topHat = spriteId === 'royal_flush';
        box3(ctx, px, hx - 5, hy - 2, headW + 10, 2, c('#140c1f'), ink, c('#fde047'), c('#05030a'));
        box3(ctx, px, hx - 1, hy - (topHat ? 10 : 5), headW + 2, topHat ? 8 : 3, c('#140c1f'), ink, c('#3b0764'), c('#05030a'));
        if (topHat) {
          pxRect(ctx, px, hx, hy - 4, headW, 2, c('#fde047')); // gold hatband
          box3(ctx, px, hx + headW - 2, hy - 9, 4, 5, c('#ffffff'), ink, c('#ffffff'), c('#cbd5e1')); // tucked ace card
          pxRect(ctx, px, hx + headW - 1, hy - 7, 2, 2, c('#f43f5e'));
        }
        pxRect(ctx, px, hx + 2, hy + 1, headW - 2, 3, c('#0d0514')); // dark domino visor
        pxRect(ctx, px, hx + 3, hy + 2, 2, 1, c('#fde047')); // glowing gold eyes
        pxRect(ctx, px, hx + 6, hy + 2, 2, 1, c('#f43f5e'));
      } else if (spriteId === 'deep_acolyte' || spriteId === 'dagon') {
        const tall = spriteId === 'dagon';
        // Deep-Sea Finned Crown + 3 Bioluminescent Eyes + Hanging Beard Tentacles!
        if (tall) {
          box3(ctx, px, hx - 3, hy - 7, 4, 7, c('#115e59'), ink, c('#5eead4'), c('#040e14')); // left fin
          box3(ctx, px, hx + headW - 1, hy - 7, 4, 7, c('#115e59'), ink, c('#5eead4'), c('#040e14')); // right fin
          box3(ctx, px, hx + 2, hy - 9, headW - 4, 6, c('#581c87'), ink, c('#f0abfc'), c('#040e14')); // eldritch crest
          // Hanging beard tentacles
          pxRect(ctx, px, hx + 1, hy + 7, 2, 4, c('#2dd4bf'));
          pxRect(ctx, px, hx + 4, hy + 7, 2, 5, c('#c084fc'));
          pxRect(ctx, px, hx + 7, hy + 7, 2, 4, c('#2dd4bf'));
        }
        pxRect(ctx, px, hx + 2, hy + 2, 2, 2, c('#5eead4'));
        pxRect(ctx, px, hx + 6, hy + 2, 2, 2, c('#5eead4'));
        if (tall) pxRect(ctx, px, hx + 4, hy - 1, 2, 2, c('#f0abfc')); // 3rd eldritch eye
      } else if (spriteId === 'ark_sentinel' || spriteId === 'metatron') {
        const isMeta = spriteId === 'metatron';
        const haloBob = pose === 'idle_b' ? -1 : 0;
        const haloY = hy - (isMeta ? 10 : 6) + haloBob;
        box3(ctx, px, hx - 4, haloY, headW + 8, 2, c('#facc15'), ink, c('#ffffff'), c('#a16207')); // elevated golden halo
        box3(ctx, px, hx - 2, hy - 3, headW + 4, 9, c('#f8fafc'), ink, c('#ffffff'), c('#64748b')); // porcelain seraphim helm
        pxRect(ctx, px, hx + 3, hy - 4, 3, 4, c('#facc15')); // golden brow crest
        pxRect(ctx, px, hx + 1, hy + 2, headW - 1, 3, c('#1e1b4b')); // deep navy visor
        pxRect(ctx, px, hx + 3, hy + 3, headW - 4, 1, c('#38bdf8')); // glowing cyan judgment slit
      } else if (spriteId === 'void_weaver' || spriteId === 'origin') {
        box3(ctx, px, hx - 2, hy - 4, headW + 4, 4, pal.gear, ink, pal.trim, pal.gearDark);
        const eyeWidth = spriteId === 'origin' ? headW - 2 : 4;
        pxRect(ctx, px, hx + 1, hy + 2, eyeWidth, 2, pal.eye);
        pxRect(ctx, px, hx + 3, hy - 2, 2, 2, '#ffffff');
      } else if (spriteId === 'drake_knight' || spriteId === 'bahamut') {
        // Swept Curved Ivory-Gold Dragon Horns + Obsidian Snout Helm + Blazing Eyes!
        const hornH = spriteId === 'bahamut' ? 9 : 5;
        box3(ctx, px, hx - 4, hy - hornH, 3, hornH + 2, c('#fde047'), ink, c('#ffffff'), c('#b45309'));
        box3(ctx, px, hx + headW + 1, hy - hornH, 3, hornH + 2, c('#fde047'), ink, c('#ffffff'), c('#b45309'));
        box3(ctx, px, hx - 1, hy - 2, headW + 3, 8, c('#292524'), ink, c('#dc2626'), c('#080202')); // obsidian dragon helm
        pxRect(ctx, px, hx + 2, hy + 2, 2, 2, c('#fef08a'));
        pxRect(ctx, px, hx + 6, hy + 2, 2, 2, c('#ffffff'));
      }
    }
  }

  // 7. Front Arm (Shoulder -> Elbow -> Foreground Weapon/Glove!)
  const fElbowX = Math.round((shoulderX + 2 + cfg.fHandX) / 2);
  const fElbowY = Math.round((shoulderY + 2 + cfg.fHandY) / 2) + 2;
  pxLimb(ctx, px, shoulderX + 2, shoulderY + 2, fElbowX, fElbowY, 4, skin, ink, skinHi);
  pxLimb(ctx, px, fElbowX, fElbowY, cfg.fHandX, cfg.fHandY, 3, skin, ink, skinHi);
  if (design) {
    box3(ctx, px, cfg.fHandX - 2, cfg.fHandY - 3, design.stance === 'wide' ? 7 : 5, 5, gear, ink, gearHi, gearDark);
    pxRect(ctx, px, cfg.fHandX, cfg.fHandY, 2, 1, trim);
    drawAbyssArmor(ctx, px, cfg.fHandX, cfg.fHandY, design.weapon, pal, c);
  } else {
    drawWeaponGlove(ctx, px, cfg.fHandX, cfg.fHandY, cfg, pose, spriteId, pal, flashWhite, true, tintColor);
    if (specialist?.role === 'vanguard') {
      box3(ctx, px, cfg.fHandX + 1, cfg.fHandY - 6, 8, 6, gear, ink, trim, gearDark);
      pxRect(ctx, px, cfg.fHandX + 7, cfg.fHandY - 7, 3, 3, trim);
    } else if (specialist?.role === 'artillery') {
      box3(ctx, px, cfg.fHandX + 2, cfg.fHandY - 4, 11, 4, gearDark, ink, gearHi, ink);
      pxRect(ctx, px, cfg.fHandX + 12, cfg.fHandY - 3, 2, 2, trim);
    }
  }

  ctx.restore();
}

export function moveIconSvg(moveId: string, color: string): string {
  const s = (rects: string) =>
    `<svg class="px-icon" viewBox="0 0 12 12" width="18" height="18" shape-rendering="crispEdges">${rects}</svg>`;
  switch (moveId) {
    case 'jab':
      return s(
        `<rect x="1" y="3" width="9" height="3" fill="${color}"/>` +
          `<rect x="8" y="3" width="3" height="2" fill="#f8fafc"/>` +
          `<rect x="2" y="6" width="3" height="4" fill="#94a3b8"/>`,
      );
    case 'cross':
      return s(
        `<rect x="0" y="5" width="12" height="2" fill="${color}"/>` +
          `<rect x="4" y="3" width="4" height="2" fill="#f8fafc"/>` +
          `<rect x="1" y="7" width="3" height="3" fill="#64748b"/>`,
      );
    case 'upper':
      return s(
        `<rect x="1" y="7" width="4" height="3" fill="#92400e"/>` +
          `<rect x="3" y="5" width="6" height="3" fill="${color}"/>` +
          `<rect x="6" y="2" width="4" height="3" fill="#e2e8f0"/>`,
      );
    case 'hook':
      return s(
        `<rect x="1" y="4" width="8" height="3" fill="${color}"/>` +
          `<rect x="5" y="7" width="2" height="4" fill="#e2e8f0"/>` +
          `<rect x="10" y="3" width="2" height="1" fill="#fef08a"/>` +
          `<rect x="10" y="5" width="2" height="1" fill="#fef08a"/>` +
          `<rect x="10" y="7" width="2" height="1" fill="#fef08a"/>`,
      );
    case 'slip':
      return s(
        `<rect x="2" y="2" width="3" height="7" fill="${color}"/>` +
          `<rect x="7" y="4" width="3" height="6" fill="${color}"/>`,
      );
    case 'step_in':
      return s(
        `<rect x="1" y="5" width="7" height="2" fill="${color}"/>` +
          `<rect x="6" y="3" width="2" height="6" fill="${color}"/>` +
          `<rect x="8" y="4" width="2" height="4" fill="${color}"/>`,
      );
    case 'backstep':
      return s(
        `<rect x="4" y="5" width="7" height="2" fill="${color}"/>` +
          `<rect x="4" y="3" width="2" height="6" fill="${color}"/>` +
          `<rect x="2" y="4" width="2" height="4" fill="${color}"/>`,
      );
    case 'spear_thrust':
      return s(
        `<rect x="0" y="5" width="8" height="2" fill="#b45309"/>` +
          `<rect x="7" y="4" width="3" height="4" fill="${color}"/>` +
          `<rect x="10" y="5" width="2" height="2" fill="#ffffff"/>`,
      );
    case 'phalanx_march':
    case 'shield_bash':
      return s(
        `<rect x="2" y="1" width="8" height="8" fill="${color}"/>` +
          `<rect x="3" y="9" width="6" height="2" fill="${color}"/>` +
          `<rect x="5" y="3" width="2" height="5" fill="#991b1b"/>`,
      );
    case 'iaido_stance':
      return s(
        `<rect x="1" y="7" width="10" height="2" fill="#334155"/>` +
          `<rect x="2" y="6" width="3" height="4" fill="${color}"/>` +
          `<rect x="7" y="2" width="2" height="4" fill="#fef08a"/>`,
      );
    case 'iaido_slash':
      return s(
        `<rect x="0" y="5" width="12" height="2" fill="#ffffff"/>` +
          `<rect x="2" y="4" width="8" height="1" fill="${color}"/>` +
          `<rect x="2" y="7" width="8" height="1" fill="${color}"/>`,
      );
    case 'iaido_cleave':
      return s(
        `<rect x="5" y="0" width="2" height="12" fill="#ffffff"/>` +
          `<rect x="3" y="2" width="2" height="8" fill="${color}"/>` +
          `<rect x="7" y="2" width="2" height="8" fill="${color}"/>`,
      );
    case 'palm_strike':
    case 'dialectic_flurry':
      return s(
        `<rect x="3" y="3" width="6" height="6" fill="${color}"/>` +
          `<rect x="2" y="5" width="2" height="3" fill="${color}"/>` +
          `<rect x="9" y="2" width="2" height="8" fill="#ffffff"/>`,
      );
    case 'flow_step':
      return s(
        `<rect x="2" y="3" width="6" height="2" fill="${color}"/>` +
          `<rect x="4" y="5" width="6" height="2" fill="#ffffff"/>` +
          `<rect x="2" y="7" width="6" height="2" fill="${color}"/>`,
      );
    case 'magnum_barrage':
      return s(
        `<rect x="1" y="1" width="9" height="2" fill="${color}"/>` +
          `<rect x="2" y="5" width="9" height="2" fill="#f5b82e"/>` +
          `<rect x="1" y="9" width="9" height="2" fill="${color}"/>` +
          `<rect x="9" y="1" width="2" height="2" fill="#ffffff"/>` +
          `<rect x="10" y="5" width="2" height="2" fill="#ffffff"/>` +
          `<rect x="9" y="9" width="2" height="2" fill="#ffffff"/>`,
      );
    case 'magnum_rush':
      return s(
        `<rect x="1" y="2" width="10" height="3" fill="${color}"/>` +
          `<rect x="1" y="7" width="10" height="3" fill="${color}"/>` +
          `<rect x="9" y="2" width="3" height="2" fill="#ffffff"/>` +
          `<rect x="9" y="7" width="3" height="2" fill="#ffffff"/>`,
      );
    case 'butterfly_sting':
      return s(
        `<rect x="2" y="2" width="3" height="4" fill="${color}"/>` +
          `<rect x="7" y="2" width="3" height="4" fill="${color}"/>` +
          `<rect x="5" y="4" width="2" height="6" fill="#ffffff"/>` +
          `<rect x="3" y="6" width="2" height="3" fill="#38bdf8"/>` +
          `<rect x="7" y="6" width="2" height="3" fill="#38bdf8"/>`,
      );
    case 'peekaboo_upper':
    case 'wrecking_upper':
      return s(
        `<rect x="4" y="2" width="5" height="5" fill="${color}"/>` +
          `<rect x="5" y="1" width="3" height="2" fill="#fef08a"/>` +
          `<rect x="2" y="7" width="5" height="4" fill="#7c2d12"/>`,
      );
    case 'peekaboo_step':
    case 'peekaboo_slip':
    case 'ali_shuffle':
    case 'shoulder_roll':
    case 'rope_a_dope':
      return s(
        `<rect x="2" y="3" width="8" height="2" fill="${color}"/>` +
          `<rect x="4" y="6" width="6" height="2" fill="#ffffff"/>` +
          `<rect x="2" y="9" width="8" height="2" fill="${color}"/>`,
      );
    case 'quick_six':
    case 'fan_hammer':
      return s(
        `<rect x="1" y="3" width="9" height="3" fill="${color}"/>` +
          `<rect x="4" y="2" width="3" height="2" fill="#fef08a"/>` +
          `<rect x="1" y="6" width="3" height="4" fill="#92400e"/>` +
          `<rect x="10" y="3" width="2" height="2" fill="#ffffff"/>`,
      );
    case 'six_reload':
    case 'spin_reload':
      return s(
        `<rect x="3" y="2" width="6" height="8" fill="${color}"/>` +
          `<rect x="4" y="3" width="1" height="1" fill="#0f172a"/>` +
          `<rect x="7" y="3" width="1" height="1" fill="#0f172a"/>` +
          `<rect x="4" y="7" width="1" height="1" fill="#0f172a"/>` +
          `<rect x="7" y="7" width="1" height="1" fill="#0f172a"/>` +
          `<rect x="5" y="5" width="2" height="2" fill="#fef08a"/>`,
      );
    case 'tommy_burst':
      return s(
        `<rect x="0" y="3" width="10" height="2" fill="${color}"/>` +
          `<rect x="4" y="5" width="4" height="4" fill="#f5b82e"/>` +
          `<rect x="10" y="2" width="2" height="2" fill="#ffffff"/>` +
          `<rect x="10" y="5" width="2" height="2" fill="#fef08a"/>`,
      );
    case 'mafia_guard':
      return s(
        `<rect x="2" y="2" width="8" height="8" fill="${color}"/>` +
          `<rect x="5" y="3" width="2" height="6" fill="#e11d48"/>` +
          `<rect x="3" y="2" width="6" height="2" fill="#f8fafc"/>`,
      );
    case 'laser_aim':
      return s(
        `<rect x="2" y="5" width="8" height="2" fill="${color}"/>` +
          `<rect x="5" y="2" width="2" height="8" fill="${color}"/>` +
          `<rect x="5" y="5" width="2" height="2" fill="#ffffff"/>`,
      );
    case 'deadeye_snipe':
      return s(
        `<rect x="0" y="5" width="12" height="2" fill="${color}"/>` +
          `<rect x="1" y="5" width="10" height="1" fill="#ffffff"/>` +
          `<rect x="8" y="3" width="2" height="6" fill="${color}"/>`,
      );
    case 'gunkata_parry':
      return s(
        `<rect x="2" y="2" width="3" height="8" fill="${color}"/>` +
          `<rect x="7" y="2" width="3" height="8" fill="#ffffff"/>` +
          `<rect x="4" y="5" width="4" height="2" fill="${color}"/>`,
      );
    case 'gunkata_shot':
    case 'pencil_counter':
      return s(
        `<rect x="1" y="4" width="8" height="3" fill="${color}"/>` +
          `<rect x="9" y="4" width="3" height="2" fill="#ffffff"/>` +
          `<rect x="2" y="7" width="3" height="3" fill="#334155"/>`,
      );
    case 'ricochet_shot':
      return s(
        `<rect x="1" y="8" width="4" height="2" fill="${color}"/>` +
          `<rect x="4" y="5" width="4" height="2" fill="#fef08a"/>` +
          `<rect x="7" y="2" width="4" height="2" fill="#ffffff"/>`,
      );
    case 'russian_roulette':
      return s(
        `<rect x="2" y="2" width="8" height="8" fill="${color}"/>` +
          `<rect x="4" y="4" width="4" height="4" fill="#fef08a"/>` +
          `<rect x="5" y="5" width="2" height="2" fill="#ffffff"/>`,
      );
    case 'parthian_shot':
    case 'horse_volley':
    case 'shuriken_burst':
      return s(
        `<rect x="1" y="5" width="9" height="2" fill="${color}"/>` +
          `<rect x="8" y="3" width="3" height="6" fill="#fef08a"/>` +
          `<rect x="0" y="3" width="2" height="2" fill="#ffffff"/>`,
      );
    case 'shock_mine':
    case 'arc_bolt':
      return s(
        `<rect x="5" y="1" width="3" height="4" fill="${color}"/>` +
          `<rect x="3" y="4" width="6" height="2" fill="#ffffff"/>` +
          `<rect x="4" y="6" width="3" height="5" fill="${color}"/>`,
      );
    case 'splash_missile':
    case 'omega_overdrive':
    case 'chrono_collapse':
      return s(
        `<rect x="1" y="4" width="8" height="4" fill="${color}"/>` +
          `<rect x="8" y="3" width="3" height="6" fill="#fef08a"/>` +
          `<rect x="0" y="5" width="2" height="2" fill="#ffffff"/>`,
      );
    case 'reaper_brand':
    case 'death_toll':
      return s(
        `<rect x="3" y="2" width="6" height="6" fill="${color}"/>` +
          `<rect x="4" y="4" width="1" height="1" fill="#09070f"/>` +
          `<rect x="7" y="4" width="1" height="1" fill="#09070f"/>` +
          `<rect x="4" y="8" width="4" height="2" fill="#e9d5ff"/>`,
      );
    case 'chrono_pulse':
    case 'time_rift':
    case 'chrono_freeze':
      return s(
        `<rect x="2" y="1" width="8" height="2" fill="${color}"/>` +
          `<rect x="4" y="3" width="4" height="6" fill="#fef08a"/>` +
          `<rect x="2" y="9" width="8" height="2" fill="${color}"/>`,
      );
    case 'card_trick':
    case 'joker_trap':
      return s(
        `<rect x="2" y="1" width="8" height="10" fill="#f8fafc"/>` +
          `<rect x="4" y="3" width="4" height="4" fill="${color}"/>` +
          `<rect x="5" y="7" width="2" height="2" fill="${color}"/>`,
      );
    case 'golden_cylinder':
    case 'emperor_decree':
      return s(
        `<rect x="2" y="2" width="8" height="8" fill="${color}"/>` +
          `<rect x="4" y="4" width="4" height="4" fill="#ffffff"/>` +
          `<rect x="1" y="5" width="10" height="2" fill="#fef08a"/>`,
      );
    case 'harpoon_pull':
    case 'tidal_wave':
      return s(
        `<rect x="0" y="6" width="12" height="4" fill="${color}"/>` +
          `<rect x="2" y="3" width="8" height="3" fill="#bae6fd"/>` +
          `<rect x="4" y="2" width="4" height="2" fill="#ffffff"/>`,
      );
    case 'asura_wrath':
    case 'asura_palm':
      return s(
        `<rect x="1" y="2" width="4" height="3" fill="${color}"/>` +
          `<rect x="7" y="2" width="4" height="3" fill="${color}"/>` +
          `<rect x="3" y="5" width="6" height="5" fill="#fef08a"/>`,
      );
    case 'stealth_hack':
    case 'malware_spike':
      return s(
        `<rect x="1" y="2" width="10" height="8" fill="#052e16"/>` +
          `<rect x="2" y="4" width="3" height="2" fill="${color}"/>` +
          `<rect x="6" y="4" width="4" height="1" fill="#86efac"/>` +
          `<rect x="6" y="7" width="3" height="2" fill="${color}"/>`,
      );
    case 'solar_flare':
    case 'phoenix_dive':
      return s(
        `<rect x="3" y="3" width="6" height="6" fill="${color}"/>` +
          `<rect x="5" y="1" width="2" height="10" fill="#fef08a"/>` +
          `<rect x="1" y="5" width="10" height="2" fill="#fef08a"/>`,
      );
    case 'rule_rewrite':
    case 'omega_genesis':
      return s(
        `<rect x="2" y="2" width="8" height="8" fill="${color}"/>` +
          `<rect x="4" y="4" width="4" height="4" fill="#fde047"/>` +
          `<rect x="1" y="5" width="10" height="2" fill="#ffffff"/>`,
      );
    case 'musket_volley':
    case 'cannon_blast':
      return s(
        `<rect x="1" y="4" width="7" height="4" fill="${color}"/>` +
          `<rect x="8" y="3" width="3" height="6" fill="#fef08a"/>` +
          `<rect x="2" y="8" width="4" height="2" fill="#78350f"/>`,
      );
    case 'rum_rage':
      return s(
        `<rect x="4" y="1" width="4" height="2" fill="#fde047"/>` +
          `<rect x="3" y="3" width="6" height="8" fill="${color}"/>` +
          `<rect x="4" y="5" width="4" height="3" fill="#fef08a"/>`,
      );
    case 'piston_smash':
    case 'steam_cannon':
    case 'boiler_guard':
      return s(
        `<rect x="2" y="2" width="8" height="8" fill="${color}"/>` +
          `<rect x="4" y="4" width="4" height="4" fill="#fef08a"/>` +
          `<rect x="0" y="5" width="2" height="2" fill="#e2e8f0"/>` +
          `<rect x="10" y="5" width="2" height="2" fill="#e2e8f0"/>`,
      );
    case 'blood_fang':
    case 'bat_swarm':
    case 'crimson_mist':
      return s(
        `<rect x="1" y="3" width="4" height="3" fill="${color}"/>` +
          `<rect x="7" y="3" width="4" height="3" fill="${color}"/>` +
          `<rect x="4" y="5" width="4" height="4" fill="#fecdd3"/>`,
      );
    case 'mummy_bind':
    case 'solar_obelisk':
    case 'sarcophagus_guard':
      return s(
        `<rect x="4" y="1" width="4" height="10" fill="${color}"/>` +
          `<rect x="2" y="4" width="8" height="2" fill="#fef08a"/>` +
          `<rect x="3" y="8" width="6" height="3" fill="#b45309"/>`,
      );
    case 'dragon_breath':
    case 'tail_whip':
    case 'dragon_scales':
      return s(
        `<rect x="1" y="3" width="10" height="6" fill="${color}"/>` +
          `<rect x="3" y="1" width="6" height="4" fill="#fde047"/>` +
          `<rect x="4" y="4" width="4" height="3" fill="#ffffff"/>`,
      );
    default:
      return s(
        `<rect x="2" y="2" width="8" height="6" fill="${color}"/>` +
          `<rect x="3" y="8" width="6" height="2" fill="${color}"/>`,
      );
  }
}
