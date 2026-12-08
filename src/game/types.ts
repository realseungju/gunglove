export type Side = 'player' | 'enemy';

export type LeagueId = 'arena' | 'legends';

export type FighterSpriteId =
  | 'player'
  | 'rookie'
  | 'spartan'
  | 'samurai'
  | 'philosopher'
  | 'king'
  // League 3: Boxing Legends
  | 'floyd'
  | 'pacman'
  | 'foreman'
  | 'tyson'
  | 'ali';

export type MoveId =
  // Player & Gun-Boxer moves
  | 'jab'
  | 'cross'
  | 'upper'
  | 'hook'
  | 'slip'
  | 'step_in'
  | 'backstep'
  | 'guard'
  // Spartan unique moves
  | 'phalanx_march'
  | 'spear_thrust'
  | 'shield_bash'
  // Samurai unique moves
  | 'iaido_stance'
  | 'iaido_slash'
  | 'iaido_cleave'
  // Philosopher unique moves
  | 'palm_strike'
  | 'flow_step'
  | 'dialectic_flurry'
  // Champion Phase 2 move
  | 'magnum_rush'
  // Boxing Legends unique moves
  | 'shoulder_roll'
  | 'pull_counter'
  | 'blitz_flurry'
  | 'heavy_cross'
  | 'wrecking_upper'
  | 'peekaboo_step'
  | 'peekaboo_slip'
  | 'peekaboo_upper'
  | 'ali_shuffle'
  | 'flicker_jab'
  | 'rope_a_dope'
  | 'butterfly_sting';

export type PerkId =
  // Sniper Build
  | 'double_mark'
  | 'quick_draw'
  | 'ap_railgun'
  | 'ricochet'
  // Brawler Build
  | 'dragons_breath'
  | 'hammer_hook'
  | 'guard_crusher'
  | 'infight_rush'
  // Technician Build
  | 'counter_gloves'
  | 'phantom_backstep'
  | 'clinch_punish'
  | 'drum_mag';

export type PerkBuild = 'sniper' | 'brawler' | 'tech';

export interface MoveDef {
  id: MoveId;
  name: string;
  gunLabel: string;
  shortLabel: string;
  kind: 'attack' | 'defense' | 'move';
  ammoCost: number;
  ammoGain: number;
  speed: number; // 4=fastest, 3=fast, 2=mid, 1=slow
  minRange: number;
  maxRange: number;
  damage: number;
  advanceBefore: number;
  recoilAfter: number;
  knockback: number;
  guardBreak?: boolean;
  guardPierce?: boolean;
  marksTarget?: boolean;
  requiresIaido?: boolean;
  executeThreshold?: number; // e.g. 0.20 => instant execution KO if target HP < 20% maxHp!
  cutInText?: string;
  cutInColor?: string;
  playerSelectable: boolean;
  accent: string;
  desc: string;
}

export interface PerkDef {
  id: PerkId;
  name: string;
  build: PerkBuild;
  tag: string;
  desc: string;
  accent: string;
}

export interface FighterState {
  side: Side;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  ammo: number;
  maxAmmo: number;
  pos: number; // 0..6
  markStacks: number; // 0..2
  exposed: boolean;
  counterReady: boolean;
  guarding: boolean;
  guardReflect: boolean; // Spartan phalanx shield reflect
  slipping: boolean;
  peekabooSlipping: boolean; // Tyson: no empty-slip whiff penalty, advances on whiff!
  shoulderRolling: boolean; // Floyd: deflects straight jab/cross & loads counter!
  flowing: boolean; // Philosopher flow_step dodge+soft-counter
  iaidoCharge: number; // Samurai 0..3 charge stacks!
  iaidoStanceActive: boolean; // Samurai -2 dmg & breakable this beat
  adaptedMoves: Partial<Record<MoveId, number>>; // Philosopher adaptation 0..2 per move
  enraged: boolean; // Magnum King Phase 2 (+1 all dmg)
  lastHitMove: MoveId | null;
  lastMove: MoveId | null;
  spriteId: FighterSpriteId;
}

export interface PlannedBeat {
  move: MoveId;
  displayMove?: MoveId; // Disguised telegraph move when isFeint=true
  isFeint?: boolean;
  feintRevealed?: boolean; // True once player scouts through the feint
  hidden?: boolean;
  scouted?: boolean;
}

export interface EnemyScoutState {
  seenMoves: Set<MoveId>;
  bonusReveals: number;
}

export type BeatEventType =
  | 'move_step'
  | 'guard_up'
  | 'slip_ready'
  | 'slip_whiff'
  | 'iaido_charge'
  | 'iaido_broken'
  | 'attack_hit'
  | 'attack_whiff'
  | 'attack_dodged'
  | 'no_ammo'
  | 'wall_slam'
  | 'guard_break'
  | 'phase_shift'
  | 'ko';

export interface BeatEvent {
  beatIndex: number;
  actor: Side;
  target: Side;
  move: MoveId;
  type: BeatEventType;
  damage: number;
  bonusTags: string[];
  actorPosBefore: number;
  actorPosAfter: number;
  targetPosBefore: number;
  targetPosAfter: number;
  actorHpAfter: number;
  targetHpAfter: number;
  actorAmmoAfter: number;
  targetAmmoAfter: number;
  iaidoChargeAfter?: number;
  cutInText?: string;
  cutInColor?: string;
  isExecution?: boolean;
  wasFeint?: boolean;
  summary: string;
}

export interface EnemyArchetype {
  id: Exclude<FighterSpriteId, 'player'>;
  name: string;
  title: string;
  maxHp: number;
  maxAmmo: number;
  styleTip: string;
  passiveDesc: string;
  hideOneBeat: boolean;
  feintChance?: number; // 0..0.4 probability a turn includes 1 feint slot
  patterns: MoveId[][];
  phase2Patterns?: MoveId[][];
}

export interface ExchangeResult {
  events: BeatEvent[];
  winner: Side | null;
  player: FighterState;
  enemy: FighterState;
}
