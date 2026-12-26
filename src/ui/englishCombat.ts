import type { BeatEvent, FighterSpriteId, MoveDef, MoveId } from '../game/types';
import { ENGLISH_ENEMIES } from './englishEnemies';

export const ENGLISH_MOVE_NAMES = {
  jab: "Jab",
  cross: "Cross",
  upper: "Uppercut",
  hook: "Hook",
  slip: "Slip",
  step_in: "Step In",
  backstep: "Backstep",
  guard: "Guard",
  phalanx_march: "Phalanx March",
  spear_thrust: "Spear Thrust",
  shield_bash: "Shield Bash",
  iaido_stance: "Iaido Stance",
  iaido_slash: "Drawing Slash",
  iaido_cleave: "Rising Slash",
  palm_strike: "Palm Strike",
  flow_step: "Flow Step",
  dialectic_flurry: "Dialectic Flurry",
  magnum_rush: "Magnum Rush",
  magnum_barrage: "Magnum Barrage",
  quick_six: "Quick Six",
  fan_hammer: "Fan the Hammer",
  six_reload: "Revolver Reload",
  tommy_burst: "Tommy Burst",
  mafia_guard: "Armored Coat",
  laser_aim: "Laser Aim",
  deadeye_snipe: "Deadeye Snipe",
  gunkata_parry: "Gunkata Parry",
  gunkata_shot: "Gunkata Shot",
  pencil_counter: "Precision Counter",
  ricochet_shot: "Corner Ricochet",
  spin_reload: "Revolver Spin",
  russian_roulette: "Russian Roulette",
  shoulder_roll: "Shoulder Roll",
  pull_counter: "Pull Counter",
  blitz_flurry: "Pacman Blitz",
  heavy_cross: "Slammer Cross",
  wrecking_upper: "Wrecking Uppercut",
  peekaboo_step: "Peekaboo Charge",
  peekaboo_slip: "Peekaboo Slip",
  peekaboo_upper: "Peekaboo Uppercut",
  ali_shuffle: "Ali Shuffle",
  flicker_jab: "Flicker Jab",
  rope_a_dope: "Rope-a-Dope",
  butterfly_sting: "Butterfly Sting",
  parthian_shot: "Parthian Shot",
  horse_volley: "Mounted Volley",
  iron_shirt: "Iron Shirt",
  arhat_palm: "Arhat Palm",
  vajra_smash: "Vajra Smash",
  axe_throw: "Axe Throw",
  berserk_charge: "Berserker Charge",
  valhalla_roar: "Valhalla Roar",
  shadow_clone: "Shadow Clones",
  shuriken_burst: "Shuriken Burst",
  assassinate: "Shadow Assassination",
  halberd_sweep: "Halberd Sweep",
  red_hare_charge: "Red Hare Charge",
  musou_rampage: "Peerless Rampage",
  gatling_spin: "Minigun Burst",
  heavy_plating: "Heavy Plating",
  shock_mine: "Shock Mine",
  arc_bolt: "Arc Bolt",
  plasma_wall: "Plasma Wall",
  splash_missile: "Missile Barrage",
  jet_kick: "Jet Kick",
  booster_jump: "Hover Lock",
  omega_overdrive: "Omega Overdrive",
  reaper_brand: "Soul Harvest",
  soul_blink: "Soul Blink",
  death_toll: "Death Sentence",
  ares_aegis: "Ares's Aegis",
  flame_lance: "Flame Lance",
  war_stomp: "Lava Stomp",
  dual_iaido: "Dual Iaido",
  cross_slash: "Cross Slash",
  heaven_cleave: "Heaven and Earth Cleave",
  chrono_pulse: "Chrono Pulse",
  time_rift: "Time Rift",
  chrono_freeze: "Time Stop Barrier",
  chrono_collapse: "Chrono Collapse",
  card_trick: "Three-Card Trick",
  joker_trap: "Joker Trap",
  golden_cylinder: "Golden Cylinder",
  emperor_decree: "Emperor's Decree",
  harpoon_pull: "Harpoon Pull",
  tidal_wave: "Tidal Wave",
  asura_wrath: "Asura's Wrath",
  asura_palm: "Thousand-Hand Palm",
  stealth_hack: "Stealth Hack",
  malware_spike: "Malware Spike",
  solar_flare: "Solar Flare",
  phoenix_dive: "Phoenix Dive",
  rule_rewrite: "Rewrite the Rules",
  omega_genesis: "Genesis Strike",
  musket_volley: "Musket Volley",
  cannon_blast: "Deck Cannon",
  rum_rage: "Rum Rage",
  piston_smash: "Piston Smash",
  steam_cannon: "Steam Cannon",
  boiler_guard: "Boiler Shield",
  blood_fang: "Blood Fang",
  bat_swarm: "Bat Swarm",
  crimson_mist: "Crimson Mist",
  mummy_bind: "Binding Pull",
  solar_obelisk: "Solar Obelisk",
  sarcophagus_guard: "Sarcophagus Shield",
  dragon_breath: "Dragon's Megaflare",
  tail_whip: "Tail Whip",
  dragon_scales: "Dragon Scales",
  ice_lance: "Ice Lance",
  whiteout: "Whiteout",
  loaded_chip: "Loaded Chip",
  royal_showdown: "Royal Flush",
  tentacle_lash: "Tentacle Lash",
  abyssal_call: "Call of the Deep",
  arc_blade: "Halo Slash",
  halo_advance: "Halo Advance",
  finale_recover: "Recover Stance",
  judgment_ray: "Final Judgment",
  star_shard: "Star Shard",
  origin_pulse: "Singularity Collapse",
  origin_jab: "Advancing Jab",
  origin_counter_jab: "Standing Counter Jab",
  origin_counter: "First Player’s Counter",
  corsair_vanguard_strike: "Rigging Hook",
  corsair_artillery_strike: "Fog Musket",
  steampunk_vanguard_strike: "Rivet Press",
  steampunk_artillery_strike: "Pressure Cannon",
  gothic_vanguard_strike: "Bloodmist Slash",
  gothic_artillery_strike: "Silver Bat Dart",
  pharaoh_vanguard_strike: "Dune Iron Hook",
  pharaoh_artillery_strike: "Focused Sunbeam",
  dragon_vanguard_strike: "Obsidian Claw",
  dragon_artillery_strike: "Crater Ember Volley",
  frost_vanguard_strike: "Frostfang Charge",
  frost_artillery_strike: "Ice Shard Barrage",
  casino_vanguard_strike: "Jackpot Chip Crush",
  casino_artillery_strike: "Neon Card Shot",
  abyss_vanguard_strike: "Coral Headbutt",
  abyss_artillery_strike: "Sunken Bell Toll",
  ark_vanguard_strike: "Sanctuary Charge",
  ark_artillery_strike: "Sky Halo Cannon",
  void_vanguard_strike: "Event Horizon Rift",
  void_artillery_strike: "Oblivion Meteor",
} satisfies Record<MoveId, string>;

export function englishFighterName(id: FighterSpriteId): string {
  return id === 'player' ? 'Kid Volt' : ENGLISH_ENEMIES[id].name;
}

const moveHints: Partial<Record<MoveId, string>> = {
  jab: 'Advance 1 tile and mark the opponent for Cross.',
  cross: 'A long-range shot with recoil. Spending a mark boosts the hit.',
  hook: 'Break guard and persistent shields.',
  upper: 'A point-blank shot that can knock the opponent into the wall.',
  step_in: 'Close the distance by 1 tile.',
  backstep: 'Retreat 1 tile and reload.',
  slip: 'Evade an attack to reload and ready a counter.',
  guard: 'Reduce incoming damage and build shield.',
  judgment_ray: 'Interrupt by hitting first within 2 tiles.',
  origin_counter_jab: 'Cannot be slipped. Stay at least 3 tiles away to force a miss and open a follow-up.',
  finale_recover: 'The boss recovers. An eligible follow-up is guaranteed to hit if it is in range and you have ammo.',
  dragon_scales: 'Grants 2 reflective shield and reloads 2 rounds. Break the scales with Hook.',
  sarcophagus_guard: 'Break the shield with Hook before Ramses can restore HP again.',
  boiler_guard: 'Break with Hook to cancel the next Steam Cannon.',
  mummy_bind: 'Against Ramses, hit first from at least 3 tiles to cut the pull.',
  laser_aim: 'Sets up an unslippable snipe. Hit first to break the aim.',
  rule_rewrite: 'Changes the ring rules.',
};

export function englishMoveHint(move: MoveDef): string {
  const special = moveHints[move.id];
  if (special) return special;
  return [
    move.advanceBefore ? 'Advances ' + move.advanceBefore + (move.advanceBefore === 1 ? ' tile before acting.' : ' tiles before acting.') : '',
    move.recoilAfter ? 'Retreats ' + move.recoilAfter + (move.recoilAfter === 1 ? ' tile afterward.' : ' tiles afterward.') : '',
    move.knockback ? 'Knocks back ' + move.knockback + (move.knockback === 1 ? ' tile.' : ' tiles.') : '',
    move.ammoCost ? 'Costs ' + move.ammoCost + ' ammo.' : '',
    move.ammoGain ? 'Reloads ' + move.ammoGain + ' ammo.' : '',
    move.unslippable ? 'Cannot be slipped.' : '',
    move.interruptible ? 'Can be interrupted by a first strike.' : '',
    move.guardPierce ? 'Pierces guard.' : '',
    move.guardBreak ? 'Breaks guard and shields.' : '',
  ].filter(Boolean).join(' ') || 'Read the speed and range for this beat.';
}

const effectLabels: readonly [RegExp, string][] = [
  [/찰나의 합 승리|찰나의 합/, 'Clash won'],
  [/훌륭하다, 제자여/, 'Well done, pupil! You passed.'],
  [/천하무쌍|무쌍 영혼/, 'Peerless Soul'],
  [/영혼 이탈/, 'Soul released'],
  [/영혼 부활|HP 80% 부활/, 'Soul restored at 80% HP'],
  [/나비 셔플/, 'Butterfly Shuffle'],
  [/피카부 위빙/, 'Peekaboo Slip'],
  [/건카타 흘리기/, 'Gun Kata Parry'],
  [/피카부 돌진/, 'Peekaboo Rush'],
  [/6발 풀장전/, 'Full reload · Exposed'],
  [/철벽 가드/, 'Iron Guard'],
  [/잔상 백스텝/, 'Phantom Backstep · +1 ammo'],
  [/잔상 간파/, 'Phantom dodge'],
  [/헛위빙/, 'Mistimed Slip'],
  [/위빙 대기/, 'Ready to Slip'],
  [/공중 호버/, 'Airborne · Bombing run incoming'],
  [/망령 도약/, 'Phantom Leap · Firing line set'],
  [/공포탄/, 'Blank round · Exposed'],
  [/찰칵.*탄 없음/, 'Click! Out of ammo'],
  [/폭격.*회피/, 'Bombing run dodged'],
  [/이도류.*반사|쌍검 반사/, 'Dual-blade reflect'],
  [/분신 대신|분신 방패/, 'Clone took the hit'],
  [/각성/, 'Awakening'],
  [/신벌.*반복|반복.*무효/, 'Law of Purity: repeated move cancelled'],
  [/두 박자.*확정/, 'Guaranteed follow-up within two beats'],
  [/광륜 과부하/, 'Halo Overload'],
  [/실드.*장전/, 'Shield raised and ammo loaded'],
  [/방어.*실드|실드.*증가/, 'Shield raised'],
  [/재도전/, 'Boss Retry'],
  [/연구.*발동/, 'Perk research triggered'],
  [/심판 봉인.*해제/, 'Critical seal broken'],
  [/심판 봉인|봉인 균열/, 'Critical seal blocks the finishing blow'],
  [/중심 무너짐|자세 회복/, 'The boss is off balance'],
  [/거리 파훼|거리 이탈|제자리.*빗나/, 'Standing jab outspaced'],
  [/견인 절단|붕대.*절단/, 'Bindings cut'],
  [/용린.*핵/, 'Dragon core exposed'],
  [/용린 폭발|용린 파쇄/, 'Dragon scales shattered'],
  [/용린 감쇄|용린.*고정/, 'Scales cap light attacks'],
  [/보일러 감압|캐논 불발/, 'Boiler vented; steam cannon cancelled'],
  [/은탄.*차단|흡혈 차단/, 'Silver Mark blocks life steal'],
  [/은탄/, 'Silver Mark'],
  [/왕관.*파쇄|왕관.*깨/, 'Ice crown shattered'],
  [/세금.*회수|세금.*제거/, 'Critical tax cleared'],
  [/세금/, 'Critical tax'],
  [/서리.*해동|해동/, 'Frost thawed'],
  [/심연 간파/, 'Abyssal Insight'],
  [/기술 봉인|시동기 봉인/, 'Move locked'],
  [/사거리 반전/, 'Ranges reversed'],
  [/사거리 정상화/, 'Normal ranges restored'],
  [/시간 정지/, 'Time stopped'],
  [/시간 되감기|시간 역행/, 'Time rewound'],
  [/모래 침식/, 'Sand erosion'],
  [/사막 조준/, 'Desert Aim'],
  [/가시.*-1/, 'Thorns'],
  [/용암 화상/, 'Lava burn'],
  [/서든데스/, 'Sudden death'],
  [/강풍 회랑/, 'Gale pushes both fighters back'],
  [/중앙.*견인|중력/, 'Gravity pulls toward the center'],
  [/시전 붕괴|시전 중단|난사 중단/, 'Cast interrupted'],
  [/페인트/, 'Feint'],
  [/원-투/, 'One-two combo'],
  [/인파이트 연타/, 'Jab–Hook combo'],
  [/바디-헤드/, 'Body–head combo'],
  [/벽꿍/, 'Wall slam'],
  [/실드 파쇄|실드 흡수/, 'Shield shattered'],
  [/가드 파괴|가드 파쇄/, 'Guard broken'],
  [/가드 관통/, 'Guard pierced'],
  [/위빙 스침/, 'Grazing hit'],
  [/위빙 불가/, 'Cannot be slipped'],
  [/잔상.*회피/, 'Phantom dodge'],
  [/끝사거리.*회피/, 'Dodged at the edge of range'],
  [/대해일 사각지대/, 'Tidal Wave blind spot'],
  [/카운터 장전/, 'Counter ready'],
  [/잽 선공 파훼/, 'Fast Jab counterplay'],
  [/사각지대|사거리 밖/, 'Out of range'],
  [/빗나감|헛격발/, 'Miss'],
  [/빈틈|노출/, 'Exposed'],
  [/표식 정화/, 'Marks cleared'],
  [/표식/, 'Marked'],
  [/과압 폭발/, 'Boiler burst'],
  [/증기 배기/, 'Steam vented'],
  [/출혈/, 'Bleed'],
  [/흡혈/, 'Life steal'],
  [/HP.*회복|체력 회복/, 'HP restored'],
  [/탄창.*충전|즉시 장전|탄창.*회수/, 'Reload'],
  [/반사/, 'Reflected'],
  [/치명타|럭키 크리/, 'Critical hit'],
  [/넉백/, 'Knockback'],
  [/압박 돌파/, 'Pressure broken'],
  [/마무리 압박/, 'Closing pressure'],
  [/탄창[^0-9]*[+-]\d|[+-]\d+탄/, 'Ammo change'],
];

const distanceTaunts: Readonly<Record<string, string>> = {
  '너무 멀다!': 'Too far!',
  '허술하군.': 'Sloppy.',
  '뻔한 궤적!': 'What a predictable shot!',
  '다 보여!': 'I saw it coming!',
  '너무 느려!': 'Too slow!',
  '간지럽군!': 'That tickled!',
  '너무 멀어!': 'Out of reach!',
  '나비처럼~': 'Float like a butterfly...',
  '총알보다 느려!': 'Slower than a bullet!',
  '신사답지 않네.': 'Hardly sporting.',
  '사거리 밖이야.': "I'm out of range.",
  '읽혔다.': 'I read you.',
  '각도가 뻔해!': 'I knew that angle!',
  '말보다 느리군!': 'Slower than my horse!',
  '헛된 일격이다.': 'A wasted blow.',
  '하하하! 빗나갔다!': 'Ha! You missed!',
  '허상을 쳤군.': 'You struck a shadow.',
  '가소롭구나!': 'Pathetic!',
  '예열 완료.': 'Warm-up complete.',
  '계산된 궤적이다.': 'Trajectory calculated.',
  '패턴 예측 완료.': 'Pattern predicted.',
  '사거리 미달!': 'Out of range!',
  '타겟 오차 감지.': 'Targeting error detected.',
  '죽음은 피할 수 없다.': 'You cannot escape death.',
  '나약한 주먹이군!': 'Such a weak punch!',
  '간격이 틀렸다.': 'You misjudged the distance.',
  '아직 멀었어, 제자!': 'You have a long way to go, pupil!',
  '시간이 어긋났다.': 'Your timing is off.',
  '하하! 꽝 카드야!': 'Ha! You drew a dud!',
  '황제에게 닿을 줄 알았나?': 'You thought you could reach the emperor?',
  '심해에 닿지 않는다!': 'You cannot reach the depths!',
  '여섯 팔이 이미 읽었다!': 'All six arms saw that coming!',
  '404: 타겟 없음.': '404: Target not found.',
  '태양을 잡을 순 없다!': 'You cannot catch the sun!',
  '법칙이 너를 거부한다.': 'The laws reject you.',
  '이걸 맞아줘?': 'You thought that would land?',
};

export function englishEffect(text: string): string {
  if (!/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(text)) return text;
  const taunt = distanceTaunts[text.replace(/^"|"$/g, '')];
  if (taunt) return `"${taunt}"`;
  const ammo = text.replace(/([+−-]\s*\d+)\s*탄!?/g, '$1 ammo');
  if (!/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(ammo)) return ammo;
  const label = effectLabels.find(([pattern]) => pattern.test(text))?.[1];
  if (!label) return '';
  const amount = text.match(/[+−-]\s*\d+/)?.[0];
  return amount ? label + ' ' + amount : label;
}

function eventAction(event: BeatEvent, actor: string, target: string): string {
  const move = ENGLISH_MOVE_NAMES[event.move];
  const damage = event.damage;
  if (event.isLubuSoulRebirth) return actor + ' returns with ' + event.actorHpAfter + ' HP and a full magazine.';
  if (event.finaleOpening === 'metatron') return 'Final Judgment interrupted. Halo Overload opens a two-beat window.';
  if (event.finaleOpening === 'origin') return 'Standing Counter Jab missed at range. The First Player is open.';
  if (event.finalePunish) return actor + ' lands the guaranteed follow-up with ' + move + ' for ' + damage + ' damage.';
  switch (event.type) {
    case 'move_step': return actor + ' uses ' + move + '.';
    case 'guard_up': return actor + ' uses ' + move + (event.actorShieldAfter == null ? '.' : ' (shield ' + event.actorShieldAfter + ').');
    case 'slip_ready': return actor + ' is ready to slip.';
    case 'slip_whiff': return actor + ' slips early and is left open.';
    case 'iaido_charge': return actor + (event.move === 'laser_aim' ? ' locks on (' + (event.deadshotAimAfter ?? 1) + '/2).' : ' charges Iaido (' + (event.iaidoChargeAfter ?? 1) + '/3).');
    case 'iaido_broken': return actor + ' loses the Iaido charge.';
    case 'barrage_broken': return actor + ' is interrupted before ' + move + '.';
    case 'attack_hit': return actor + ' uses ' + move + ' for ' + damage + ' damage.';
    case 'attack_whiff': return actor + ' misses with ' + move + '.';
    case 'attack_dodged': return target + ' dodges ' + move + '.';
    case 'no_ammo': return actor + ' cannot use ' + move + ': no ammo.';
    case 'move_locked':
      return damage > 0 ? target + ' loses ' + damage + ' HP. ' + move + ' is cancelled.' : move + ' is locked this beat.';
    case 'wall_slam': return actor + ' slams ' + target + ' into the wall for ' + damage + ' damage.';
    case 'guard_break': return actor + ' breaks the defense with ' + move + (damage ? ' for ' + damage + ' damage.' : '.');
    case 'phase_shift':
      if (event.solarHeatAfter != null) return actor + ' shifts phase. Solar Heat: ' + event.solarHeatAfter + '.';
      if (event.chronosPhaseAfter) return 'Chronos enters phase ' + event.chronosPhaseAfter + '.';
      if (event.cutInText && !/[가-힣]/.test(event.cutInText)) return event.cutInText + ' — ' + actor + ' changes phase.';
      return actor + ' changes phase (HP ' + event.actorHpAfter + ', ammo ' + event.actorAmmoAfter + ').';
    case 'ko': return target + ' is knocked out.';
  }
}

export function englishBattleLog(event: BeatEvent, enemy: FighterSpriteId): string {
  const enemyName = englishFighterName(enemy);
  const actor = event.actor === 'player' ? 'Kid Volt' : enemyName;
  const target = event.target === 'player' ? 'Kid Volt' : enemyName;
  const extras = [...new Set(event.bonusTags.map(englishEffect).filter(Boolean))];
  const action = eventAction(event, actor, target);
  return [action, ...extras].join(' · ');
}
