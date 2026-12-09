export type Side = 'player' | 'enemy';

export type LeagueId = 'arena' | 'western' | 'legends';

export type FighterSpriteId =
  | 'player'
  | 'rookie'
  | 'spartan'
  | 'samurai'
  | 'philosopher'
  | 'king'
  // League 2: Western & Noir Gunfighters
  | 'billy'
  | 'rose'
  | 'deadshot'
  | 'wicks'
  | 'ricochet_boss'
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
  // Champion Phase 2 moves
  | 'magnum_rush'
  | 'magnum_barrage'
  // League 2: Western & Noir unique moves
  | 'quick_six'
  | 'fan_hammer'
  | 'six_reload'
  | 'tommy_burst'
  | 'mafia_guard'
  | 'laser_aim'
  | 'deadeye_snipe'
  | 'gunkata_parry'
  | 'gunkata_shot'
  | 'pencil_counter'
  | 'ricochet_shot'
  | 'spin_reload'
  | 'russian_roulette'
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
  // Sniper Build (6)
  | 'double_mark'
  | 'quick_draw'
  | 'ap_railgun'
  | 'ricochet'
  | 'hawk_eye'
  | 'mag_recycle'
  // Brawler Build (6)
  | 'dragons_breath'
  | 'hammer_hook'
  | 'guard_crusher'
  | 'infight_rush'
  | 'iron_gloves'
  | 'break_storm'
  // Technician Build (6)
  | 'counter_gloves'
  | 'phantom_backstep'
  | 'clinch_punish'
  | 'drum_mag'
  | 'bullet_time'
  | 'trap_step'
  // Combo Master Build (6)
  | 'rhythm_engine'
  | 'chaining_jab'
  | 'crush_finish'
  | 'overclock_trio'
  | 'speed_demon'
  | 'adrenaline_reload'
  // Mythic Fusions (10)
  | 'railgun_cannon'
  | 'quick_ricochet'
  | 'inferno_hammer'
  | 'shield_eater'
  | 'phantom_counter'
  | 'reaper_pursuit'
  | 'gunboxing_sonata'
  | 'flash_breaker'
  | 'deadeye_time'
  | 'iron_champ';

export type PerkBuild = 'sniper' | 'brawler' | 'tech' | 'combo' | 'mythic';

export type GymSkillId = 'jab' | 'cross' | 'upper' | 'hook' | 'step_in' | 'backstep' | 'slip';

export type GymLevels = Record<GymSkillId, number>; // 0..3 per skill

export interface GymMetaState {
  points: number;
  totalEarned: number;
  clearsByLeague: Record<LeagueId, number>;
  upgrades: GymLevels;
  pureMode: boolean;
}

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
  unslippable?: boolean; // Bullet storm: ignores Slip / Phantom Backstep completely!
  interruptible?: boolean; // Cancelled if actor is hit earlier on the same beat!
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
  isFusion?: boolean;
  ingredients?: [PerkId, PerkId];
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
  shield: number; // Persistent shield stacks (0..3) that survive across beats & turns until shattered by Hook
  shieldReflect: boolean; // True when Spartan phalanx shield is active (reflects 1 dmg while shield > 0)
  slipping: boolean;
  peekabooSlipping: boolean; // Tyson: no empty-slip whiff penalty, advances on whiff!
  shoulderRolling: boolean; // Floyd: deflects straight jab/cross & loads counter!
  flowing: boolean; // Philosopher flow_step dodge+soft-counter
  gunkataParrying?: boolean; // Wicks: deflects close jab/hook, counters 2 dmg & steals 1 ammo!
  deadshotAim?: number; // Deadshot sniper laser lock stacks (0..2)
  iaidoCharge: number; // Samurai 0..3 charge stacks!
  iaidoStanceActive: boolean; // Samurai -2 dmg & breakable this beat
  adaptedMoves: Partial<Record<MoveId, number>>; // Philosopher adaptation 0..2 per move
  enraged: boolean; // Magnum King Phase 2 (+1 all dmg)
  stepGuardActive?: boolean; // Step-in Gym Lv3: 1-hit -1 damage reduction
  backstepBonusUsed?: boolean; // Backstep Gym Lv3: once-per-turn +2 ammo reload
  breakStormReady?: boolean; // Break Storm perk: next attack speed promoted to 3
  trapStepReady?: boolean; // Trap Step perk: next attack +3 dmg after inducing whiff via step
  phantomPriority?: boolean; // Phantom Counter fusion: next attack speed promoted to 4!
  lastHitMove: MoveId | null;
  lastMove: MoveId | null;
  spriteId: FighterSpriteId;
}

export type BeatHintKind = 'fast' | 'heavy';

export interface PlannedBeat {
  move: MoveId;
  displayMove?: MoveId; // Disguised telegraph move when isFeint=true
  isFeint?: boolean;
  feintRevealed?: boolean; // True once player scouts through the feint
  hidden?: boolean;
  hintKind?: BeatHintKind; // Partial tempo hint shown on hidden beats ('fast' speed 3-4 vs 'heavy' speed 1-2)
  scouted?: boolean;
}

export interface EnemyScoutState {
  seenMoves: Set<MoveId>;
  bonusReveals: number;
  lastPatternKey?: string;
  recentPlayerMoves: MoveId[];
  lastBarrageTurn?: number;
}

export type BeatEventType =
  | 'move_step'
  | 'guard_up'
  | 'slip_ready'
  | 'slip_whiff'
  | 'iaido_charge'
  | 'iaido_broken'
  | 'barrage_broken'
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
  actorShieldAfter?: number;
  actorShieldReflectAfter?: boolean;
  targetShieldAfter?: number;
  targetShieldReflectAfter?: boolean;
  iaidoChargeAfter?: number;
  deadshotAimAfter?: number;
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
