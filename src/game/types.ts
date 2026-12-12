export type Side = 'player' | 'enemy';

export type LeagueId = 'arena' | 'western' | 'legends' | 'martial' | 'cyber' | 'mythic';

export type RealmId =
  | 'corsair'
  | 'steampunk'
  | 'gothic'
  | 'pharaoh'
  | 'dragon'
  | 'frost'
  | 'casino'
  | 'abyss'
  | 'ark'
  | 'void';

export type AbyssSpecialistId = `${RealmId}_${'vanguard' | 'artillery'}`;
export type AbyssSpecialistMoveId = `${AbyssSpecialistId}_strike`;

export type MutatorId =
  | 'mut_tempo'
  | 'mut_lava'
  | 'mut_mines'
  | 'mut_emp'
  | 'mut_shield'
  | 'mut_roulette'
  | 'mut_wind'
  | 'mut_blood'
  | 'mut_fog'
  | 'mut_ammo'
  | 'mut_mirror'
  | 'mut_sudden'
  | 'mut_thorns'
  | 'mut_sniper_ring'
  | 'mut_giant_slayer'
  | 'mut_jab_read';

export type RelicId =
  | 'relic_king'
  | 'relic_ricochet'
  | 'relic_ali'
  | 'relic_lubu'
  | 'relic_omega'
  | 'relic_chronos'
  | 'relic_emperor'
  | 'relic_asura'
  | 'relic_creator'
  | 'relic_volt'
  | 'relic_ramses'
  | 'relic_frost'
  | 'relic_dagon'
  | 'relic_origin';

export interface RelicDef {
  id: RelicId;
  leagueId: LeagueId;
  bossName: string;
  name: string;
  icon: string;
  accent: string;
  desc: string;
}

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
  | 'ali'
  // League 4: World Martial Arts & Ancient Warriors
  | 'temujin'
  | 'monk'
  | 'ragnar'
  | 'kage'
  | 'lubu'
  // League 5: Cyber Heavy Weapons & Mecha
  | 'brutus'
  | 'tesla'
  | 'mirror09'
  | 'valkyrie'
  | 'omega_mkx'
  // League 6: Mythic & Legend Finale
  | 'reaper'
  | 'ares'
  | 'musashi'
  | 'old_bolt'
  | 'chronos'
  // R31~R100 Ascension Tower Transcendent Bosses (7)
  | 'phantom_joker'
  | 'magnum_emperor'
  | 'leviathan'
  | 'asura'
  | 'zero_day'
  | 'prometheus'
  | 'alpha_omega'
  // 101F~200F Abyss Staircase Realms — Phase 1 & 2
  | 'corsair_gunner'
  | 'blackbeard'
  | 'steam_golem'
  | 'count_volt'
  | 'crimson_thrall'
  | 'dracula'
  | 'anubis_guard'
  | 'ramses'
  | 'drake_knight'
  | 'bahamut'
  | 'frost_sentinel'
  | 'freyja'
  | 'neon_dealer'
  | 'royal_flush'
  | 'deep_acolyte'
  | 'dagon'
  | 'ark_sentinel'
  | 'metatron'
  | 'void_weaver'
  | 'origin'
  | AbyssSpecialistId;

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
  | 'butterfly_sting'
  // League 4: Martial Arts & Ancient Warriors
  | 'parthian_shot'
  | 'horse_volley'
  | 'iron_shirt'
  | 'arhat_palm'
  | 'vajra_smash'
  | 'axe_throw'
  | 'berserk_charge'
  | 'valhalla_roar'
  | 'shadow_clone'
  | 'shuriken_burst'
  | 'assassinate'
  | 'halberd_sweep'
  | 'red_hare_charge'
  | 'musou_rampage'
  // League 5: Cyber Heavy Weapons & Mecha
  | 'gatling_spin'
  | 'heavy_plating'
  | 'shock_mine'
  | 'arc_bolt'
  | 'plasma_wall'
  | 'splash_missile'
  | 'jet_kick'
  | 'booster_jump'
  | 'omega_overdrive'
  // League 6: Mythic & Legend Finale
  | 'reaper_brand'
  | 'soul_blink'
  | 'death_toll'
  | 'ares_aegis'
  | 'flame_lance'
  | 'war_stomp'
  | 'dual_iaido'
  | 'cross_slash'
  | 'heaven_cleave'
  | 'chrono_pulse'
  | 'time_rift'
  | 'chrono_freeze'
  | 'chrono_collapse'
  // R31~R100 Ascension Tower Transcendent Boss Moves
  | 'card_trick'
  | 'joker_trap'
  | 'golden_cylinder'
  | 'emperor_decree'
  | 'harpoon_pull'
  | 'tidal_wave'
  | 'asura_wrath'
  | 'asura_palm'
  | 'stealth_hack'
  | 'malware_spike'
  | 'solar_flare'
  | 'phoenix_dive'
  | 'rule_rewrite'
  | 'omega_genesis'
  // 101F~150F Abyss Staircase Phase 1 & 2 Moves
  | 'musket_volley'
  | 'cannon_blast'
  | 'rum_rage'
  | 'piston_smash'
  | 'steam_cannon'
  | 'boiler_guard'
  | 'blood_fang'
  | 'bat_swarm'
  | 'crimson_mist'
  | 'mummy_bind'
  | 'solar_obelisk'
  | 'sarcophagus_guard'
  | 'dragon_breath'
  | 'tail_whip'
  | 'dragon_scales'
  | 'ice_lance'
  | 'whiteout'
  | 'loaded_chip'
  | 'royal_showdown'
  | 'tentacle_lash'
  | 'abyssal_call'
  | 'arc_blade'
  | 'judgment_ray'
  | 'star_shard'
  | 'origin_pulse'
  | 'origin_jab'
  | 'origin_counter'
  | 'origin_counter_jab'
  | 'halo_advance'
  | 'finale_recover'
  | AbyssSpecialistMoveId;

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
  // Wildcard & Outboxing Perks (8 new!)
  | 'vamp_rounds'
  | 'pierce_scope'
  | 'shadow_step'
  | 'last_chamber'
  | 'double_nothing'
  | 'thorn_shield'
  | 'chrono_mag'
  | 'executioner'
  | 'counter_jab'
  | 'shuffle_jab'
  // Mythic Fusions (10 base + 6 Transcendent + 2 Jab = 18!)
  | 'railgun_cannon'
  | 'quick_ricochet'
  | 'inferno_hammer'
  | 'shield_eater'
  | 'phantom_counter'
  | 'reaper_pursuit'
  | 'gunboxing_sonata'
  | 'flash_breaker'
  | 'deadeye_time'
  | 'iron_champ'
  | 'blood_reaper'
  | 'jackpot_revolver'
  | 'aegis_reflector'
  | 'phase_step'
  | 'zero_nova'
  | 'godslayer_rail'
  | 'stopper_jab'
  | 'butterfly_shuffle';

export type PerkBuild = 'sniper' | 'brawler' | 'tech' | 'combo' | 'wildcard' | 'mythic';

export type GymSkillId = 'jab' | 'cross' | 'upper' | 'hook' | 'step_in' | 'backstep' | 'slip';

export type GymLevels = Record<GymSkillId, number>; // 0..3 per skill

export type TranscendentGymSkillId =
  | 'iron_heart'
  | 'power_break'
  | 'od_core'
  | 'lucky_gunslinger'
  | 'relic_resonance';

export type TranscendentGymLevels = Record<TranscendentGymSkillId, number>; // 0..5 (relic_resonance 0..1)

export type PerkResearchId = 'drum_mag' | 'vamp_rounds' | 'flash_breaker' | 'inferno_hammer';

export interface ResearchRunSetup {
  regular?: 'drum_mag' | 'vamp_rounds';
  fusion?: 'flash_breaker' | 'inferno_hammer';
  reservedPerk?: PerkId;
}

export interface ResearchBossCheckpoint {
  floor: 190 | 200;
  player: FighterState;
  enemy: FighterState;
  perks: PerkId[];
  relics: RelicId[];
  scoutOpening: boolean;
}

export interface GymMetaState {
  points: number;
  totalEarned: number;
  clearsByLeague: Record<LeagueId, number>;
  upgrades: GymLevels;
  transcendentUpgrades?: TranscendentGymLevels;
  pureMode: boolean;
  unlockedRelics: RelicId[];
  equippedRelic: RelicId | null;
  bossEncounters: Partial<Record<FighterSpriteId, number>>;
  highestTowerFloor?: number; // Highest reached Ascension/Abyss Tower floor (31..200)
  clearedTowerBossFloors?: number[]; // Tracks first-clear bonus on 110F..200F gatekeepers
  originUnassistedClear?: boolean;
  perkResearch?: PerkResearchId[];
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

export type FinaleOpening = 'metatron' | 'origin';

export interface FighterState {
  finaleOpening?: FinaleOpening;
  metatronAftershock?: true;
  originMercyUsed?: true;
  originCounterJabShown?: true;
  originCounterJabCooldown?: number;
  abyssFloor?: number;
  abyssBossOpening?: 'vent' | 'silver' | 'core';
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
  originSlipCounterReady?: boolean;
  originSlipCounteredLastTurn?: boolean;
  usedPerkResearch?: Partial<Record<PerkResearchId, true>>;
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
  goldenBodyReady?: boolean; // Shaolin Monk: nullifies first hit each turn (0 dmg)
  cloneStacks?: number; // Kage Ninja: 0..3 shadow clones (+dmg on hit, body-shield vs non-weakness)
  kageWeakness?: 'jab' | 'cross' | 'hook' | 'upper' | 'counter'; // Kage rotating random weakness!
  lubuRevived?: boolean; // Lu Bu: 1-time Soul Rebirth at 80% HP after first KO!
  spinUp?: number; // Brutus Gatling: 0..3 heat stacks (3 = Overheated cooling window!)
  overheated?: boolean; // Brutus: cooling state (+3 bonus damage taken!)
  shockTiles?: number[]; // Tesla Shocker: electric hazard tiles (0..6) on the ring!
  hackedMove?: MoveId | null; // Mirror-09 EMP Lock: locks 1 player attack button for the turn!
  airborne?: boolean; // Valkyrie: hovering in mid-air (evades melee hook/upper, shot down by jab/cross!)
  bombTiles?: number[]; // Valkyrie: red bombing target tiles on the ring!
  omegaProtocol?: 'assault' | 'sniper' | 'aegis'; // Omega MK-X active mode!
  omegaOverloadTurns?: number; // Omega MK-X takes +2 dmg after Aegis shattered!
  reaperDoom?: number; // Reaper Doom Countdown (3 -> 2 -> 1 -> 0 = Execution!)
  reaperTiles?: number[]; // Reaper purple doom line tiles on the ring
  reaperReverseBrand?: boolean; // Reaper takes +2 dmg after player rewinds doom!
  aresLavaDepth?: number; // Ares shrinking lava ring: 1 = [0,6], 2 = [0,1,5,6]!
  musashiStance?: 'heaven' | 'earth'; // Musashi dual-blade Heaven/Earth stance!
  musashiClashBroken?: boolean; // Musashi stunned after CLASH (takes 2x next hit!)
  boltTrial?: 'one_two' | 'slip_dodge' | 'hook_break' | 'combo_3'; // Old Bolt active trial!
  boltTrialBuff?: boolean; // Old Bolt buffed (+1 dmg) after player fails a trial
  copiedPerks?: PerkId[]; // Old Bolt: mirrors up to 2 of player's perks
  chronosPhase?: 1 | 2 | 3; // Chronos 3-phase boss tracker
  chronosRewindUsed?: boolean; // Chronos P2 1-time Time Rewind
  chronosEchoTiles?: number[]; // Chronos P2 past-turn echo tiles that detonate!
  tempoReversedBeat?: number; // Chronos / mut_tempo beat index where speed priority is reversed (0..2)
  // Overdrive & Ascension Tower Transcendent Boss states!
  overdrive?: number; // Player Overdrive gauge 0..100
  overdriveActive?: boolean; // Player toggled Overdrive ON for this turn!
  attackCount?: number; // Tracks player total attacks (for Relic Emperor 6th Golden Bullet!)
  phaseStepReady?: boolean; // Phase Step fusion (+4 dmg & guaranteed crit on next hit!)
  jokerBeatIndex?: number; // R40 Phantom Joker trap beat (0..2)
  cylinderChamber?: number; // R50 Magnum Emperor 1..6 golden bullet chamber!
  asuraSealedArms?: number; // R70 Asura 0..3 permanently sealed arm pairs (-1 dmg each)
  asuraAuras?: ('red' | 'blue' | 'gold')[]; // R70 Asura 3-beat color auras
  stealthGlitchTiles?: number[]; // R80 Zero-Day Hacker hidden position tiles!
  playerMoveUsage?: Partial<Record<MoveId, number>>; // R80 Zero-Day tracks most-used player attack!
  solarHeat?: number; // R90 Prometheus bidirectional player solar heat (0..4)
  solarBurstReady?: boolean; // R90 Prometheus cooled heat converted into +3 Solar Blast!
  rangeInverted?: boolean; // R100 Alpha & Omega P1: swaps close/long ranges!
  alphaPhase?: 1 | 2 | 3; // R100 Alpha & Omega 3-phase tracker!
  corsairWaveDir?: 1 | -1; // 101~110F Corsair Storm Deck alternating wave drift direction
  steamVentReady?: boolean; // 111~120F Steampunk Overpressure Boiler: footwork vented -> next attack +2 dmg & +1 ammo!
  relicVoltReady?: boolean; // Relic Volt (120F): next attack after footwork/slip +2 dmg & +1 ammo!
  sandSlowed?: boolean; // 131~140F Pharaoh Quicksand: ending turn at dist 1 slows next turn B1 speed by -1!
  frostStacks?: number;
  casinoTax?: boolean;
  abyssLockedMove?: MoveId;
  abyssInsight?: boolean;
  metatronSealStrikes?: number;
  openingRelicReveal?: boolean;
  abyssCounterReady?: boolean;
  dragonScaleLockTurns?: number; // 141~150F Dragon Caldera: Hook scale-shatter pauses Dragon Scale regen for 2 turns!
  mutatorTurnCount?: number; // Tracks turns elapsed for mut_lava / mut_sudden!
  luckyGutsUsed?: boolean; // Player: 1-per-round clutch 1HP survival trigger
  relicKingUsed?: boolean; // Relic King: 1-per-round HP<=50% refill
  relicChronosUsed?: boolean; // Relic Chronos: 1-per-round time rewind revive
  aliAutoDodgeUsed?: boolean; // Legacy per-turn flag
  aliDodgeCharges?: number; // Relic Ali: max 2 auto-evades per round
  aliDodgeCooldown?: number; // Relic Ali: 2-turn cooldown between auto-evades
  reaperMaxHpEroded?: number; // Reaper Scythe: round-temporary maxHp erosion (restored on round win)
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
  stageAttempts?: number; // Number of times player has fought this boss (unlocks faster intel!)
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
  | 'move_locked'
  | 'wall_slam'
  | 'guard_break'
  | 'phase_shift'
  | 'ko';

export interface BeatEvent {
  finaleOpening?: FinaleOpening;
  finalePunish?: FinaleOpening;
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
  spinUpAfter?: number;
  overheatedAfter?: boolean;
  cloneStacksAfter?: number;
  kageWeaknessAfter?: 'jab' | 'cross' | 'hook' | 'upper' | 'counter';
  shockTilesAfter?: number[];
  bombTilesAfter?: number[];
  airborneAfter?: boolean;
  omegaProtocolAfter?: 'assault' | 'sniper' | 'aegis';
  reaperDoomAfter?: number;
  reaperTilesAfter?: number[];
  aresLavaDepthAfter?: number;
  musashiStanceAfter?: 'heaven' | 'earth';
  isClash?: boolean;
  boltTrialAfter?: 'one_two' | 'slip_dodge' | 'hook_break' | 'combo_3';
  chronosEchoTilesAfter?: number[];
  chronosPhaseAfter?: 1 | 2 | 3;
  overdriveAfter?: number;
  stealthGlitchTilesAfter?: number[];
  cylinderChamberAfter?: number;
  solarHeatAfter?: number;
  rangeInvertedAfter?: boolean;
  isLubuSoulRebirth?: boolean;
  isLucky?: boolean;
  cutInText?: string;
  cutInColor?: string;
  isExecution?: boolean;
  wasFeint?: boolean;
  summary: string;
}

export interface EnemyArchetype {
  abyssFloor?: number;
  id: Exclude<FighterSpriteId, 'player'>;
  name: string;
  title: string;
  maxHp: number;
  maxAmmo: number;
  styleTip: string;
  passiveDesc: string;
  hideOneBeat: boolean;
  alwaysRevealMove?: MoveId;
  feintChance?: number; // 0..0.4 probability a turn includes 1 feint slot
  patterns: MoveId[][];
  phase2Patterns?: MoveId[][];
  phase3Patterns?: MoveId[][];
}

export interface ExchangeResult {
  events: BeatEvent[];
  winner: Side | null;
  player: FighterState;
  enemy: FighterState;
}
