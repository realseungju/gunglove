import { getAbyssGatekeeper } from './abyssGatekeepers';
import { getAbyssSpecialist } from './abyssSpecialists';
import { MOVES, RING_MIN, RING_MAX } from './moves';
import { ORIGIN_DUEL_PATTERNS } from './originDuel';
import type {
  BeatHintKind,
  EnemyArchetype,
  EnemyScoutState,
  FighterState,
  LeagueId,
  MoveId,
  MutatorId,
  PlannedBeat,
} from './types';

const SHIELD_MOVES = new Set<MoveId>([
  'guard',
  'phalanx_march',
  'shoulder_roll',
  'rope_a_dope',
  'peekaboo_step',
  'mafia_guard',
  'spin_reload',
  'iron_shirt',
  'red_hare_charge',
  'heavy_plating',
  'plasma_wall',
  'booster_jump',
  'ares_aegis',
  'chrono_freeze',
  'rule_rewrite',
]);

const ADVANCE_MOVES = new Set<MoveId>([
  'step_in',
  'jab',
  'phalanx_march',
  'flow_step',
  'peekaboo_step',
  'blitz_flurry',
  'magnum_rush',
  'butterfly_sting',
  'gunkata_parry',
  'vajra_smash',
  'berserk_charge',
  'assassinate',
  'red_hare_charge',
  'musou_rampage',
  'ares_aegis',
  'war_stomp',
  'asura_wrath',
  'phoenix_dive',
  'emperor_decree',
]);

const ALPHA_CHAMPION_MOVES = new Set<MoveId>([
  'magnum_barrage', 'ricochet_shot', 'musou_rampage', 'butterfly_sting', 'omega_overdrive', 'chrono_collapse',
]);

export const ENEMIES: EnemyArchetype[] = [
  {
    id: 'rookie',
    name: '리키 "루키"',
    title: 'R1 · 스트리트 건복서',
    maxHp: 16,
    maxAmmo: 4,
    styleTip: '가드 실드는 훅으로 파쇄! 1공개·1힌트·1???를 읽으며 위빙 카운터 연습!',
    passiveDesc: '지속 실드 기본 교본 (가드 방치 금지 · 훅으로 일괄 파쇄)',
    hideOneBeat: true,
    feintChance: 0,
    patterns: [
      ['step_in', 'jab', 'cross'],
      ['jab', 'cross', 'backstep'],
      ['guard', 'jab', 'upper'],
      ['step_in', 'guard', 'hook'],
      ['jab', 'hook', 'guard'],
      ['step_in', 'upper', 'backstep'],
      ['jab', 'jab', 'cross'],
      ['step_in', 'slip', 'jab'],
    ],
  },
  {
    id: 'spartan',
    name: '레오니다스',
    title: 'R2 · 스파르타 창방패 전사',
    maxHp: 20,
    maxAmmo: 4,
    styleTip: '방패 진격은 지속 반사실드 +2! 방치하면 계속 반사되니 훅으로 즉시 파쇄!',
    passiveDesc: '호플론 지속 반사실드: 실드 유지 중 피격 -2·반사 1·넉백 버팀 (훅 일괄 파쇄) · 페인트 20%',
    hideOneBeat: true,
    feintChance: 0.2,
    patterns: [
      ['phalanx_march', 'spear_thrust', 'phalanx_march'],
      ['spear_thrust', 'phalanx_march', 'shield_bash'],
      ['step_in', 'phalanx_march', 'spear_thrust'],
      ['phalanx_march', 'shield_bash', 'spear_thrust'],
      ['step_in', 'spear_thrust', 'phalanx_march'],
      ['phalanx_march', 'phalanx_march', 'shield_bash'],
      ['backstep', 'spear_thrust', 'guard'],
      ['shield_bash', 'phalanx_march', 'spear_thrust'],
      ['phalanx_march', 'spear_thrust', 'shield_bash'],
    ],
  },
  {
    id: 'samurai',
    name: '쿠로가네',
    title: 'R3 · 발도술 사무라이 (중간보스)',
    maxHp: 22,
    maxAmmo: 4,
    styleTip: '발도 준비 때 타격 시 기 해제(훅은 파쇄 +2·적-1탄)! 페인트 발도 주의!',
    passiveDesc: '발도 축적(최대 3중첩): 준비 중 -2 · 피격 시 해제(훅 파쇄 보너스) · 페인트 25%',
    hideOneBeat: true,
    feintChance: 0.25,
    patterns: [
      ['iaido_stance', 'iaido_slash', 'iaido_stance'],
      ['iaido_stance', 'iaido_stance', 'iaido_cleave'],
      ['step_in', 'iaido_stance', 'iaido_cleave'],
      ['iaido_stance', 'iaido_cleave', 'backstep'],
      ['iaido_stance', 'iaido_stance', 'iaido_slash'],
      ['guard', 'iaido_stance', 'iaido_slash'],
    ],
  },
  {
    id: 'philosopher',
    name: '디오게네스',
    title: 'R4 · 맨손 격투 철학자',
    maxHp: 26,
    maxAmmo: 4,
    styleTip: '같은 기술 반복 금지! 흘리기·가드 변속과 페인트(30%)를 읽어 뚫으세요',
    passiveDesc: '변증법 학습(Lv1 -1 / Lv2 -2+반격, 카운터 무시) · 흘리기 반격 · 페인트 30%',
    hideOneBeat: true,
    feintChance: 0.3,
    patterns: [
      ['flow_step', 'palm_strike', 'dialectic_flurry'],
      ['step_in', 'palm_strike', 'flow_step'],
      ['palm_strike', 'dialectic_flurry', 'backstep'],
      ['flow_step', 'dialectic_flurry', 'palm_strike'],
      ['step_in', 'flow_step', 'dialectic_flurry'],
      ['guard', 'palm_strike', 'dialectic_flurry'],
      ['palm_strike', 'flow_step', 'dialectic_flurry'],
      ['dialectic_flurry', 'guard', 'palm_strike'],
      ['step_in', 'dialectic_flurry', 'flow_step'],
    ],
  },
  {
    id: 'king',
    name: '매그넘 킹',
    title: 'FINAL · 지하 격투장 챔피언',
    maxHp: 30,
    maxAmmo: 5,
    styleTip: '2페이즈 각성 시 위빙 불가 3연속 매그넘 난사! 파고들어 선공 콤보로 중단시키세요!',
    passiveDesc: '챔피언 각성(HP 50%↓ +1·풀탄·위빙 불가 3연속 탄막 난사) · 페인트 35%',
    hideOneBeat: true,
    feintChance: 0.35,
    patterns: [
      ['step_in', 'jab', 'cross'],
      ['guard', 'upper', 'backstep'],
      ['jab', 'cross', 'guard'],
      ['step_in', 'hook', 'upper'],
      ['slip', 'cross', 'guard'],
      ['guard', 'jab', 'cross'],
      ['step_in', 'slip', 'upper'],
      ['jab', 'guard', 'hook'],
    ],
    phase2Patterns: [
      ['step_in', 'magnum_rush', 'cross'],
      ['jab', 'cross', 'magnum_rush'],
      ['guard', 'magnum_rush', 'upper'],
      ['step_in', 'upper', 'magnum_rush'],
      ['slip', 'magnum_rush', 'guard'],
      ['magnum_rush', 'guard', 'cross'],
      ['guard', 'jab', 'magnum_rush'],
      ['step_in', 'slip', 'magnum_rush'],
    ],
  },
];

export const WESTERN_ENEMIES: EnemyArchetype[] = [
  {
    id: 'billy',
    name: '빌리 "식스건"',
    title: 'R6 · 서부 퀵드로우 무법자',
    maxHp: 20,
    maxAmmo: 6,
    styleTip: '6발 최속 리볼버! 탄창이 0이 되면 빈틈 재장전 턴이 오니 그때 폭딜하세요!',
    passiveDesc: '식스건 속사(⚡⚡⚡⚡) · 6발 소진 시 강제 재장전(빈틈 노출) · 페인트 20%',
    hideOneBeat: true,
    feintChance: 0.2,
    patterns: [
      ['quick_six', 'fan_hammer', 'quick_six'],
      ['quick_six', 'backstep', 'fan_hammer'],
      ['step_in', 'fan_hammer', 'quick_six'],
      ['quick_six', 'quick_six', 'backstep'],
      ['fan_hammer', 'quick_six', 'guard'],
      ['quick_six', 'slip', 'fan_hammer'],
      ['backstep', 'quick_six', 'quick_six'],
      ['step_in', 'quick_six', 'fan_hammer'],
    ],
  },
  {
    id: 'rose',
    name: '마담 로즈 "토미"',
    title: 'R7 · 금주법 마피아 보스',
    maxHp: 23,
    maxAmmo: 5,
    styleTip: '토미건 2연사 위빙 성공 시 탄창 +3 대보너스! 방탄 코트 실드는 훅으로 파쇄!',
    passiveDesc: '토미건 2연사(위빙 시 +3탄 보너스) · 방탄 코트 지속 실드 · 페인트 25%',
    hideOneBeat: true,
    feintChance: 0.25,
    patterns: [
      ['mafia_guard', 'tommy_burst', 'backstep'],
      ['tommy_burst', 'mafia_guard', 'jab'],
      ['step_in', 'tommy_burst', 'mafia_guard'],
      ['mafia_guard', 'jab', 'tommy_burst'],
      ['tommy_burst', 'backstep', 'mafia_guard'],
      ['slip', 'tommy_burst', 'mafia_guard'],
      ['jab', 'tommy_burst', 'backstep'],
      ['mafia_guard', 'tommy_burst', 'tommy_burst'],
    ],
  },
  {
    id: 'deadshot',
    name: '바실리 "데드샷"',
    title: 'R8 · 전설의 스나이퍼 (중간보스)',
    maxHp: 21,
    maxAmmo: 4,
    styleTip: '레이저 조준 중엔 위빙 불가 필중 저격! 선공 피격으로 조준 해제하거나 1칸 초근접 침투!',
    passiveDesc: '레이저 조준(피격 시 해제) · 필중 저격(느림·2~6칸·관통 3~7뎀) · 페인트 25%',
    hideOneBeat: true,
    feintChance: 0.25,
    patterns: [
      ['laser_aim', 'deadeye_snipe', 'backstep'],
      ['laser_aim', 'laser_aim', 'deadeye_snipe'],
      ['backstep', 'laser_aim', 'deadeye_snipe'],
      ['deadeye_snipe', 'backstep', 'laser_aim'],
      ['laser_aim', 'jab', 'deadeye_snipe'],
      ['guard', 'laser_aim', 'deadeye_snipe'],
      ['backstep', 'deadeye_snipe', 'laser_aim'],
      ['laser_aim', 'deadeye_snipe', 'guard'],
    ],
  },
  {
    id: 'wicks',
    name: '존 "건카타" 윅스',
    title: 'R9 · 느와르 건카타 암살자',
    maxHp: 24,
    maxAmmo: 5,
    styleTip: '건카타 흘리기 때 1~2칸 잽/훅 금지(반격+탄탈취)! 어퍼·라이트·카운터로 파훼!',
    passiveDesc: '건카타 흘리기(근접 잽·훅 반격 -2·탄 -1) · 저탄창 상대 정밀 제압 +2 · 페인트 30%',
    hideOneBeat: true,
    feintChance: 0.3,
    patterns: [
      ['gunkata_parry', 'gunkata_shot', 'pencil_counter'],
      ['step_in', 'gunkata_parry', 'pencil_counter'],
      ['gunkata_shot', 'gunkata_parry', 'backstep'],
      ['gunkata_parry', 'pencil_counter', 'gunkata_shot'],
      ['step_in', 'gunkata_shot', 'pencil_counter'],
      ['slip', 'gunkata_shot', 'gunkata_parry'],
      ['gunkata_parry', 'gunkata_shot', 'guard'],
      ['pencil_counter', 'gunkata_parry', 'gunkata_shot'],
    ],
  },
  {
    id: 'ricochet_boss',
    name: '리볼버 "리코셰"',
    title: 'R10 · 서부 도탄 마스터 (리그 보스)',
    maxHp: 30,
    maxAmmo: 6,
    styleTip: '코너/백스텝 시 벽 도탄(+2·관통) 주의! 2페이즈 러시안 룰렛 50% 공포탄 빈틈 노리기!',
    passiveDesc: '코너 도탄(+2·관통) · 2페이즈 각성(+1·풀탄·러시안 룰렛) · 페인트 35%',
    hideOneBeat: true,
    feintChance: 0.35,
    patterns: [
      ['spin_reload', 'ricochet_shot', 'quick_six'],
      ['ricochet_shot', 'spin_reload', 'ricochet_shot'],
      ['backstep', 'ricochet_shot', 'quick_six'],
      ['spin_reload', 'quick_six', 'ricochet_shot'],
      ['slip', 'ricochet_shot', 'spin_reload'],
      ['ricochet_shot', 'quick_six', 'backstep'],
      ['spin_reload', 'ricochet_shot', 'guard'],
      ['quick_six', 'spin_reload', 'ricochet_shot'],
    ],
    phase2Patterns: [
      ['spin_reload', 'russian_roulette', 'ricochet_shot'],
      ['ricochet_shot', 'russian_roulette', 'quick_six'],
      ['russian_roulette', 'spin_reload', 'ricochet_shot'],
      ['quick_six', 'russian_roulette', 'spin_reload'],
      ['spin_reload', 'ricochet_shot', 'russian_roulette'],
      ['slip', 'russian_roulette', 'ricochet_shot'],
      ['ricochet_shot', 'quick_six', 'russian_roulette'],
      ['russian_roulette', 'ricochet_shot', 'russian_roulette'],
    ],
  },
];

export const BOXING_LEGENDS_ENEMIES: EnemyArchetype[] = [
  {
    id: 'floyd',
    name: '플로이드 "머니 쉘"',
    title: 'L2-1 · 필리 쉘 디펜스 마스터',
    maxHp: 23,
    maxAmmo: 4,
    styleTip: '숄더 롤은 직선 흘리기 + 지속 실드! 훅으로 실드를 깨고 리듬을 끊으세요',
    passiveDesc: '필리 쉘(직선 감쇄·지속 실드·카운터) · 페인트 40%',
    hideOneBeat: true,
    feintChance: 0.4,
    patterns: [
      ['shoulder_roll', 'pull_counter', 'backstep'],
      ['step_in', 'shoulder_roll', 'pull_counter'],
      ['jab', 'shoulder_roll', 'pull_counter'],
      ['shoulder_roll', 'pull_counter', 'shoulder_roll'],
      ['step_in', 'pull_counter', 'shoulder_roll'],
      ['slip', 'pull_counter', 'guard'],
      ['shoulder_roll', 'jab', 'pull_counter'],
      ['pull_counter', 'shoulder_roll', 'hook'],
    ],
  },
  {
    id: 'pacman',
    name: '매니 "팩맨" 볼트',
    title: 'L2-2 · 사우스포 초속 연타',
    maxHp: 23,
    maxAmmo: 4,
    styleTip: '명중 시 +1탄 고속 연타 + 변칙 위빙/가드 낚시! 페인트 35% 주의',
    passiveDesc: '사우스포 연타(블리츠 명중 시 +1탄) · 변속 러시 · 페인트 35%',
    hideOneBeat: true,
    feintChance: 0.35,
    patterns: [
      ['blitz_flurry', 'jab', 'blitz_flurry'],
      ['step_in', 'blitz_flurry', 'hook'],
      ['blitz_flurry', 'hook', 'backstep'],
      ['jab', 'blitz_flurry', 'step_in'],
      ['step_in', 'jab', 'blitz_flurry'],
      ['slip', 'blitz_flurry', 'hook'],
      ['guard', 'blitz_flurry', 'jab'],
      ['blitz_flurry', 'slip', 'blitz_flurry'],
    ],
  },
  {
    id: 'foreman',
    name: '조지 "빅 슬래머"',
    title: 'L2-3 · 헤비급 파괴전차 (중간보스)',
    maxHp: 26,
    maxAmmo: 4,
    styleTip: '지속 실드 + 헤비급 맷집(-1)! 훅으로 실드를 깨고 느린 강타를 위빙하세요',
    passiveDesc: '슈퍼아머 · 비카운터 -1 · 지속 실드 · 넉백 3 · 페인트 45%',
    hideOneBeat: true,
    feintChance: 0.45,
    patterns: [
      ['step_in', 'heavy_cross', 'guard'],
      ['guard', 'wrecking_upper', 'heavy_cross'],
      ['step_in', 'wrecking_upper', 'heavy_cross'],
      ['heavy_cross', 'guard', 'wrecking_upper'],
      ['guard', 'heavy_cross', 'guard'],
      ['step_in', 'guard', 'wrecking_upper'],
      ['hook', 'heavy_cross', 'guard'],
      ['guard', 'hook', 'wrecking_upper'],
    ],
  },
  {
    id: 'tyson',
    name: '아이언 "마이크" 타이거',
    title: 'L2-4 · 피카부 초근접 괴물',
    maxHp: 27,
    maxAmmo: 4,
    styleTip: '2칸 돌진은 지속 실드 +1! 1칸 피카부 어퍼(25%↓ 처형)와 페인트 55% 경계!',
    passiveDesc: '피카부(2칸 실드 돌진 · 헛위빙 0 · 1칸 6뎀 처형) · 페인트 55%',
    hideOneBeat: true,
    feintChance: 0.55,
    patterns: [
      ['peekaboo_step', 'peekaboo_upper', 'hook'],
      ['peekaboo_slip', 'peekaboo_upper', 'peekaboo_step'],
      ['peekaboo_step', 'peekaboo_slip', 'peekaboo_upper'],
      ['peekaboo_slip', 'hook', 'peekaboo_upper'],
      ['peekaboo_step', 'hook', 'peekaboo_slip'],
      ['hook', 'peekaboo_slip', 'peekaboo_upper'],
      ['peekaboo_step', 'peekaboo_step', 'peekaboo_upper'],
      ['peekaboo_slip', 'peekaboo_step', 'hook'],
    ],
  },
  {
    id: 'ali',
    name: '무하마드 알리안',
    title: 'L2-FINAL · 나비와 벌의 전설',
    maxHp: 27,
    maxAmmo: 5,
    styleTip: '속도1 자동 회피 + 로프 어 도프 실드 +2! 훅으로 실드 파쇄·20%↓ 처형 경계!',
    passiveDesc: '알리 셔플(속도1 자동회피) · 로프 어 도프 실드 +2 · 20%↓ 처형 · 페인트 45%',
    hideOneBeat: true,
    feintChance: 0.45,
    patterns: [
      ['ali_shuffle', 'flicker_jab', 'butterfly_sting'],
      ['flicker_jab', 'ali_shuffle', 'butterfly_sting'],
      ['step_in', 'flicker_jab', 'ali_shuffle'],
      ['ali_shuffle', 'butterfly_sting', 'flicker_jab'],
      ['flicker_jab', 'flicker_jab', 'butterfly_sting'],
      ['step_in', 'ali_shuffle', 'butterfly_sting'],
      ['ali_shuffle', 'hook', 'flicker_jab'],
      ['flicker_jab', 'butterfly_sting', 'ali_shuffle'],
    ],
    phase2Patterns: [
      ['rope_a_dope', 'butterfly_sting', 'flicker_jab'],
      ['ali_shuffle', 'butterfly_sting', 'ali_shuffle'],
      ['rope_a_dope', 'flicker_jab', 'butterfly_sting'],
      ['flicker_jab', 'butterfly_sting', 'rope_a_dope'],
      ['rope_a_dope', 'ali_shuffle', 'butterfly_sting'],
      ['butterfly_sting', 'rope_a_dope', 'flicker_jab'],
      ['step_in', 'butterfly_sting', 'rope_a_dope'],
      ['rope_a_dope', 'hook', 'butterfly_sting'],
    ],
  },
];

export const MARTIAL_ENEMIES: EnemyArchetype[] = [
  {
    id: 'temujin',
    name: '테무진 "파르티안"',
    title: 'R16 · 몽골 궁기병 사수',
    maxHp: 25,
    maxAmmo: 5,
    styleTip: '공격마다 뒤로 2칸 자동 후퇴! 스텝인·어퍼컷으로 오른쪽 코너(6칸)까지 몰아 벽꿍으로 봉쇄!',
    passiveDesc: '파르티안 후퇴 사격(2칸 자동 후퇴) · 기마 속사(⚡⚡⚡⚡) · 페인트 35%',
    hideOneBeat: true,
    feintChance: 0.35,
    patterns: [
      ['parthian_shot', 'horse_volley', 'step_in'],
      ['horse_volley', 'parthian_shot', 'guard'],
      ['step_in', 'parthian_shot', 'horse_volley'],
      ['parthian_shot', 'backstep', 'horse_volley'],
      ['horse_volley', 'slip', 'parthian_shot'],
      ['parthian_shot', 'horse_volley', 'parthian_shot'],
      ['guard', 'parthian_shot', 'horse_volley'],
      ['step_in', 'horse_volley', 'parthian_shot'],
    ],
  },
  {
    id: 'monk',
    name: '소림 "금강" 무승',
    title: 'R17 · 철포삼 무적 권법가',
    maxHp: 26,
    maxAmmo: 4,
    styleTip: '매 턴 첫 피격 0뎀(금강불괴)! 1박자 잽으로 껍질을 벗긴 뒤 2·3박자 콤보·훅 파쇄로 폭딜!',
    passiveDesc: '금강불괴(매 턴 첫 피격 0뎀 무효화) · 철포삼 지속 실드+2 · 페인트 35%',
    hideOneBeat: true,
    feintChance: 0.35,
    patterns: [
      ['iron_shirt', 'arhat_palm', 'vajra_smash'],
      ['step_in', 'arhat_palm', 'iron_shirt'],
      ['arhat_palm', 'vajra_smash', 'iron_shirt'],
      ['iron_shirt', 'step_in', 'vajra_smash'],
      ['slip', 'arhat_palm', 'vajra_smash'],
      ['iron_shirt', 'arhat_palm', 'arhat_palm'],
      ['step_in', 'vajra_smash', 'iron_shirt'],
      ['arhat_palm', 'iron_shirt', 'vajra_smash'],
    ],
  },
  {
    id: 'ragnar',
    name: '라그나르 "버서커"',
    title: 'R18 · 바이킹 광전사 (중간보스)',
    maxHp: 29,
    maxAmmo: 4,
    styleTip: '잃은 HP 6마다 공격력 +1 영구 광폭화! 후반 끌지 말고 위빙 카운터+3연타 피니셔로 한 번에 컷!',
    passiveDesc: '피의 광폭(잃은 HP 6당 피해 +1, 최대 +3) · 발할라 함성(HP+3·빈틈) · 페인트 40%',
    hideOneBeat: true,
    feintChance: 0.4,
    patterns: [
      ['axe_throw', 'berserk_charge', 'valhalla_roar'],
      ['berserk_charge', 'axe_throw', 'step_in'],
      ['step_in', 'berserk_charge', 'berserk_charge'],
      ['axe_throw', 'valhalla_roar', 'berserk_charge'],
      ['guard', 'berserk_charge', 'axe_throw'],
      ['berserk_charge', 'valhalla_roar', 'axe_throw'],
      ['step_in', 'axe_throw', 'berserk_charge'],
      ['slip', 'berserk_charge', 'valhalla_roar'],
    ],
  },
  {
    id: 'kage',
    name: '카게 "그림자"',
    title: 'R19 · 분신 증식 닌자',
    maxHp: 25,
    maxAmmo: 6,
    styleTip: '백스텝·짤짤이로 분신 3스택 축적! 분신 시 합동 추가피해+대신 맞기 → 상단 랜덤 약점 기술로 일괄 파쇄!',
    passiveDesc: '분신 0~3스택(공격 +1~3 합동뎀 · 일반타격 대신 맞음) · 매 턴 랜덤 약점(잽/라이트/훅/어퍼/위빙카운터)으로 전량 파쇄!',
    hideOneBeat: true,
    feintChance: 0.45,
    patterns: [
      ['shadow_clone', 'backstep', 'shuriken_burst'],
      ['backstep', 'shadow_clone', 'shuriken_burst'],
      ['shuriken_burst', 'shadow_clone', 'backstep'],
      ['shadow_clone', 'shuriken_burst', 'shadow_clone'],
      ['backstep', 'shuriken_burst', 'shadow_clone'],
      ['shadow_clone', 'shuriken_burst', 'assassinate'],
      ['shuriken_burst', 'backstep', 'shuriken_burst'],
      ['slip', 'shadow_clone', 'shuriken_burst'],
    ],
  },
  {
    id: 'lubu',
    name: '여포 "무쌍"',
    title: 'R20 · 천하무쌍 불사 무신 (리그 4 보스)',
    maxHp: 26,
    maxAmmo: 5,
    styleTip: '최초 격파 시 무쌍 영혼이 강림해 HP 80% 부활 + 각성! 1~4칸 방천화극 & 2P 관통 무쌍 난무를 위빙!',
    passiveDesc: '영혼 부활(최초 KO 시 영혼 강림 → HP 80% 부활·풀탄·+1!) · 방천화극 1~4칸 · 적토마 실드 · 페인트 45%',
    hideOneBeat: true,
    feintChance: 0.45,
    patterns: [
      ['red_hare_charge', 'halberd_sweep', 'halberd_sweep'],
      ['halberd_sweep', 'red_hare_charge', 'halberd_sweep'],
      ['guard', 'halberd_sweep', 'red_hare_charge'],
      ['halberd_sweep', 'slip', 'halberd_sweep'],
      ['red_hare_charge', 'guard', 'halberd_sweep'],
      ['halberd_sweep', 'halberd_sweep', 'red_hare_charge'],
      ['step_in', 'halberd_sweep', 'guard'],
      ['red_hare_charge', 'halberd_sweep', 'slip'],
    ],
    phase2Patterns: [
      ['red_hare_charge', 'musou_rampage', 'halberd_sweep'],
      ['musou_rampage', 'red_hare_charge', 'musou_rampage'],
      ['halberd_sweep', 'musou_rampage', 'red_hare_charge'],
      ['red_hare_charge', 'halberd_sweep', 'musou_rampage'],
      ['slip', 'musou_rampage', 'halberd_sweep'],
      ['musou_rampage', 'halberd_sweep', 'red_hare_charge'],
      ['guard', 'musou_rampage', 'musou_rampage'],
      ['red_hare_charge', 'musou_rampage', 'musou_rampage'],
    ],
  },
];

export const CYBER_ENEMIES: EnemyArchetype[] = [
  {
    id: 'brutus',
    name: '"개틀링" 브루투스',
    title: 'R21 · 과열 회전포 사이보그',
    maxHp: 27,
    maxAmmo: 6,
    styleTip: '열기 0→3(2→4→6뎀)! 훅/넉백으로 식히거나, 위빙으로 3스택 과열 방열(받는 피해 +3!)을 유도해 폭딜!',
    passiveDesc: '열기 0~3(2→4→6뎀 · 3스택 과열 시 방열 빈틈 +3뎀! · 훅/넉백 냉각) · 중장갑 실드+2 · 페인트 35%',
    hideOneBeat: true,
    feintChance: 0.35,
    patterns: [
      ['heavy_plating', 'gatling_spin', 'gatling_spin'],
      ['gatling_spin', 'gatling_spin', 'gatling_spin'],
      ['step_in', 'gatling_spin', 'gatling_spin'],
      ['heavy_plating', 'gatling_spin', 'step_in'],
      ['gatling_spin', 'heavy_plating', 'gatling_spin'],
      ['gatling_spin', 'gatling_spin', 'heavy_plating'],
      ['backstep', 'gatling_spin', 'gatling_spin'],
      ['heavy_plating', 'step_in', 'gatling_spin'],
    ],
  },
  {
    id: 'tesla',
    name: '"테슬라" 쇼커',
    title: 'R22 · 플라즈마 장판 공학자',
    maxHp: 24,
    maxAmmo: 5,
    styleTip: '감전 지뢰 2칸 설치! 감전 칸에서 아크 피격 시 연쇄 번개(+2·탄-1)! 이동·어퍼·반동으로 탈출!',
    passiveDesc: '감전 지뢰(2칸 전기 장판 -2 HP · 장판 위 피격 시 연쇄번개 +2·탄-1!) · 페인트 40%',
    hideOneBeat: true,
    feintChance: 0.4,
    patterns: [
      ['shock_mine', 'arc_bolt', 'plasma_wall'],
      ['arc_bolt', 'shock_mine', 'arc_bolt'],
      ['plasma_wall', 'shock_mine', 'arc_bolt'],
      ['shock_mine', 'plasma_wall', 'arc_bolt'],
      ['backstep', 'shock_mine', 'arc_bolt'],
      ['shock_mine', 'arc_bolt', 'arc_bolt'],
      ['slip', 'shock_mine', 'arc_bolt'],
      ['arc_bolt', 'plasma_wall', 'shock_mine'],
    ],
  },
  {
    id: 'mirror09',
    name: '"미러-09"',
    title: 'R23 · EMP 해킹 안드로이드 (중간보스)',
    maxHp: 26,
    maxAmmo: 5,
    styleTip: '매 턴 내 공격 1종 EMP 잠금(🔒) + 직전 턴 내 3박자 완전 복사! 잠금 우회 콤보 & 복사 역카운터!',
    passiveDesc: 'EMP 해킹(매 턴 공격 1종 잠금🔒) + 미러 복사 AI(직전 턴 3박자 공개 복사!) · 페인트 20%',
    hideOneBeat: true,
    feintChance: 0.2,
    patterns: [
      ['jab', 'cross', 'guard'],
      ['step_in', 'upper', 'hook'],
      ['jab', 'hook', 'backstep'],
      ['guard', 'jab', 'cross'],
      ['slip', 'upper', 'jab'],
      ['step_in', 'jab', 'hook'],
      ['jab', 'upper', 'backstep'],
      ['hook', 'guard', 'cross'],
    ],
  },
  {
    id: 'valkyrie',
    name: '"발키리" 바주카',
    title: 'R24 · 공중 호버 폭격 드론',
    maxHp: 26,
    maxAmmo: 5,
    styleTip: '공중 호버 중엔 근접 훅·어퍼 회피 → 잽·라이트로 격추(추락+빈틈)! 바닥 붉은 🎯폭격 칸 탈출!',
    passiveDesc: '호버 비행(근접 회피 / 잽·라이트 격추!) + 링 2칸 🎯폭격 마커(위빙불가 5뎀!) · 페인트 40%',
    hideOneBeat: true,
    feintChance: 0.4,
    patterns: [
      ['booster_jump', 'splash_missile', 'jet_kick'],
      ['booster_jump', 'splash_missile', 'booster_jump'],
      ['jet_kick', 'booster_jump', 'splash_missile'],
      ['booster_jump', 'splash_missile', 'splash_missile'],
      ['jet_kick', 'splash_missile', 'booster_jump'],
      ['guard', 'booster_jump', 'splash_missile'],
      ['booster_jump', 'jet_kick', 'splash_missile'],
      ['splash_missile', 'booster_jump', 'jet_kick'],
    ],
  },
  {
    id: 'omega_mkx',
    name: '오메가 매그넘 MK-X',
    title: 'R25 · 3모드 프로토콜 메카 (리그 5 보스)',
    maxHp: 32,
    maxAmmo: 6,
    styleTip: '매 턴 🔴돌격(딜+1/취약+1) · 🔵저격(원거리/1칸 오류) · 🟣방벽(반사실드+2→훅파쇄 시 과부하+2뎀!) 변신!',
    passiveDesc: '매 턴 3모드 프로토콜 변신(🔴돌격·🔵저격·🟣방벽) · 2P 풀 아스널 오버드라이브 · 페인트 45%',
    hideOneBeat: true,
    feintChance: 0.45,
    patterns: [
      ['jab', 'cross', 'guard'],
      ['step_in', 'jab', 'upper'],
      ['jab', 'hook', 'upper'],
      ['guard', 'jab', 'cross'],
      ['slip', 'jab', 'upper'],
      ['step_in', 'hook', 'upper'],
      ['jab', 'cross', 'backstep'],
      ['guard', 'hook', 'cross'],
    ],
    phase2Patterns: [
      ['jab', 'omega_overdrive', 'cross'],
      ['step_in', 'jab', 'omega_overdrive'],
      ['omega_overdrive', 'guard', 'omega_overdrive'],
      ['jab', 'hook', 'omega_overdrive'],
      ['slip', 'omega_overdrive', 'upper'],
      ['guard', 'jab', 'omega_overdrive'],
      ['omega_overdrive', 'jab', 'upper'],
      ['jab', 'cross', 'omega_overdrive'],
    ],
  },
];

export const MYTHIC_ENEMIES: EnemyArchetype[] = [
  {
    id: 'reaper',
    name: '"리퍼" 데드아이',
    title: 'R26 · 저승사자 · 영혼 수확',
    maxHp: 28,
    maxAmmo: 5,
    styleTip: '💀낫질은 현재 HP 25% 수확+최대HP -2 침식, 카운트 0 선고는 현재 HP 50%!! 위빙·훅파쇄로 +1 되감기 & 역낙인(+3뎀)!',
    passiveDesc: '💀 영혼 수확(낫질 현재HP 25%+최대HP -2 침식) · 카운트 0 선고(현재HP 50% 위빙불가·관통!) · 위빙/훅파쇄로 +1 되감기 & 역낙인 +3! · 페인트 45%',
    hideOneBeat: true,
    feintChance: 0.45,
    patterns: [
      ['reaper_brand', 'soul_blink', 'death_toll'],
      ['soul_blink', 'reaper_brand', 'death_toll'],
      ['reaper_brand', 'reaper_brand', 'death_toll'],
      ['guard', 'soul_blink', 'reaper_brand'],
      ['reaper_brand', 'slip', 'death_toll'],
      ['soul_blink', 'death_toll', 'reaper_brand'],
      ['reaper_brand', 'guard', 'death_toll'],
      ['death_toll', 'soul_blink', 'reaper_brand'],
    ],
  },
  {
    id: 'ares',
    name: '"아레스" 워로드',
    title: 'R27 · 좁아지는 용암 투기장',
    maxHp: 30,
    maxAmmo: 5,
    styleTip: 'T3부터 1·2 & 6·7칸까지 용암 확대! 어퍼/라이트로 아레스를 용암에 밀면 +4뎀 & 방패 용해!',
    passiveDesc: '좁아지는 용암 링(T1~2 1·7칸 → T3+ 1·2·6·7칸!) · 아레스 용암 추락 시 +4뎀·방패 용해! · 페인트 45%',
    hideOneBeat: true,
    feintChance: 0.45,
    patterns: [
      ['ares_aegis', 'flame_lance', 'war_stomp'],
      ['flame_lance', 'ares_aegis', 'flame_lance'],
      ['ares_aegis', 'war_stomp', 'flame_lance'],
      ['step_in', 'ares_aegis', 'war_stomp'],
      ['flame_lance', 'war_stomp', 'ares_aegis'],
      ['ares_aegis', 'flame_lance', 'ares_aegis'],
      ['war_stomp', 'ares_aegis', 'flame_lance'],
      ['slip', 'flame_lance', 'war_stomp'],
    ],
  },
  {
    id: 'musashi',
    name: '"무사시" 검성',
    title: 'R28 · 이도류 천·지 태세 & 합(CLASH)',
    maxHp: 28,
    maxAmmo: 5,
    styleTip: '☀️천(원거리 반사→어퍼/훅+2!) ↔ 🌙지(근접 반사→잽/라이트+2!) · 천지양단에 동속/카운터로 ⚔️CLASH 기절!',
    passiveDesc: '☀️천·🌙지 이도류 태세(반대 계열 +2·빈틈!) + 천지양단 ⚔️CLASH 검극(기절·다음 2배!) · 페인트 50%',
    hideOneBeat: true,
    feintChance: 0.5,
    patterns: [
      ['dual_iaido', 'cross_slash', 'heaven_cleave'],
      ['step_in', 'dual_iaido', 'heaven_cleave'],
      ['dual_iaido', 'heaven_cleave', 'backstep'],
      ['guard', 'dual_iaido', 'cross_slash'],
      ['dual_iaido', 'slip', 'heaven_cleave'],
      ['cross_slash', 'dual_iaido', 'heaven_cleave'],
      ['step_in', 'cross_slash', 'heaven_cleave'],
      ['dual_iaido', 'guard', 'heaven_cleave'],
    ],
  },
  {
    id: 'old_bolt',
    name: '"올드 볼트"',
    title: 'R29 · 전설의 스승 · 3대 졸업 시험',
    maxHp: 30,
    maxAmmo: 5,
    styleTip: '내 특전 2종 역장착 + 매 턴 스승 시험 과제! 달성 시 풀탄·HP+2·스승 빈틈 / 실패 시 스승 강화!',
    passiveDesc: '플레이어 특전 2종 역장착 + 매 턴 스승 시험(원투/위빙/훅파쇄/3연타) 달성 보너스! · 페인트 50%',
    hideOneBeat: true,
    feintChance: 0.5,
    patterns: [
      ['jab', 'cross', 'slip'],
      ['jab', 'hook', 'upper'],
      ['slip', 'cross', 'jab'],
      ['step_in', 'jab', 'upper'],
      ['guard', 'jab', 'cross'],
      ['jab', 'upper', 'backstep'],
      ['hook', 'upper', 'guard'],
      ['backstep', 'jab', 'cross'],
    ],
  },
  {
    id: 'chronos',
    name: '"크로노스"',
    title: 'R30 · 시간의 신 (최종 보스 · 3P)',
    maxHp: 36,
    maxAmmo: 6,
    styleTip: 'P1 매 턴 랜덤 ⏳역전박자 → P2 66%↓ 시간역행 & ⏳과거잔상 타일 → P3 33%↓ 0탄 & B3 시간정지!',
    passiveDesc: '3막 시간 조작: P1 랜덤 ⏳속도역전 · P2 시간되감기+⏳잔상 타일 · P3 0탄 & B3 시간정지! · 페인트 55%',
    hideOneBeat: true,
    feintChance: 0.55,
    patterns: [
      ['chrono_pulse', 'time_rift', 'chrono_freeze'],
      ['chrono_pulse', 'chrono_freeze', 'time_rift'],
      ['time_rift', 'chrono_pulse', 'chrono_freeze'],
      ['chrono_pulse', 'time_rift', 'chrono_pulse'],
      ['chrono_freeze', 'chrono_pulse', 'time_rift'],
      ['chrono_pulse', 'slip', 'time_rift'],
      ['step_in', 'chrono_pulse', 'time_rift'],
      ['chrono_pulse', 'chrono_pulse', 'chrono_freeze'],
    ],
    phase2Patterns: [
      ['chrono_collapse', 'time_rift', 'chrono_freeze'],
      ['chrono_pulse', 'chrono_collapse', 'chrono_freeze'],
      ['chrono_freeze', 'chrono_collapse', 'time_rift'],
      ['time_rift', 'chrono_collapse', 'chrono_pulse'],
      ['chrono_collapse', 'chrono_freeze', 'time_rift'],
      ['slip', 'chrono_collapse', 'time_rift'],
      ['chrono_pulse', 'time_rift', 'chrono_collapse'],
      ['chrono_collapse', 'chrono_pulse', 'chrono_collapse'],
    ],
    phase3Patterns: [
      ['chrono_collapse', 'chrono_freeze', 'chrono_pulse'],
      ['chrono_pulse', 'chrono_freeze', 'chrono_collapse'],
      ['chrono_freeze', 'chrono_collapse', 'chrono_pulse'],
      ['slip', 'chrono_pulse', 'chrono_collapse'],
      ['chrono_collapse', 'slip', 'chrono_freeze'],
      ['chrono_pulse', 'chrono_collapse', 'chrono_freeze'],
      ['chrono_freeze', 'chrono_pulse', 'chrono_collapse'],
      ['chrono_collapse', 'chrono_pulse', 'slip'],
    ],
  },
];

export const LEAGUE_ORDER: LeagueId[] = [
  'arena',
  'western',
  'legends',
  'martial',
  'cyber',
  'mythic',
];

export const LEAGUES: Record<
  LeagueId,
  { id: LeagueId; name: string; shortLabel: string; subtitle: string; clearPt: number; enemies: EnemyArchetype[] }
> = {
  arena: {
    id: 'arena',
    name: '리그 1 · 이종 격투장',
    shortLabel: '리그 1',
    subtitle: 'R1~R5 · 루키·스파르타·사무라이·철학자·매그넘 킹',
    clearPt: 1,
    enemies: ENEMIES,
  },
  western: {
    id: 'western',
    name: '리그 2 · 서부 & 느와르',
    shortLabel: '서부·느와르',
    subtitle: 'R6~R10 · 식스건·마담 로즈·데드샷·존 윅스·리코셰',
    clearPt: 1,
    enemies: WESTERN_ENEMIES,
  },
  legends: {
    id: 'legends',
    name: '리그 3 · 전설 복싱 챔피언',
    shortLabel: '복싱 전설',
    subtitle: 'R11~R15 · 플로이드·팩맨·포어맨·아이언 타이거·알리안',
    clearPt: 2,
    enemies: BOXING_LEGENDS_ENEMIES,
  },
  martial: {
    id: 'martial',
    name: '리그 4 · 세계 무술 & 고대 무인',
    shortLabel: '고대 무술',
    subtitle: 'R16~R20 · 테무진·소림 무승·라그나르·카게·여포',
    clearPt: 2,
    enemies: MARTIAL_ENEMIES,
  },
  cyber: {
    id: 'cyber',
    name: '리그 5 · 사이버 중화기 & 메카',
    shortLabel: '사이버 메카',
    subtitle: 'R21~R25 · 브루투스·테슬라·미러-09·발키리·오메가 MK-X',
    clearPt: 3,
    enemies: CYBER_ENEMIES,
  },
  mythic: {
    id: 'mythic',
    name: '리그 6 · 신화 & 레전드 파이널',
    shortLabel: '신화 파이널',
    subtitle: 'R26~R30 · 리퍼·아레스·무사시·올드 볼트·크로노스',
    clearPt: 4,
    enemies: MYTHIC_ENEMIES,
  },
};

/** Reveal one opening beat without using or carrying over the in-combat scouting budget. */
export function revealOpeningMove(beats: PlannedBeat[]): boolean {
  const beat = beats.find((candidate) => candidate.hidden);
  if (!beat) return false;
  beat.hidden = false;
  beat.hintKind = undefined;
  beat.scouted = true;
  if (beat.isFeint) beat.feintRevealed = true;
  return true;
}

export function createEnemyScoutState(stageAttempts = 1): EnemyScoutState {
  return {
    seenMoves: new Set<MoveId>(),
    bonusReveals: 0,
    lastPatternKey: undefined,
    recentPlayerMoves: [],
    stageAttempts: Math.max(1, stageAttempts),
  };
}

export function recordPlayerTurnForScout(scout: EnemyScoutState, playerPlan: MoveId[]): void {
  scout.recentPlayerMoves = [...scout.recentPlayerMoves, ...playerPlan].slice(-6);
}

export function getTempoHint(moveId: MoveId): BeatHintKind {
  return MOVES[moveId].speed >= 3 ? 'fast' : 'heavy';
}

function pickFeintDisguise(move: MoveId, archetype: EnemyArchetype): MoveId | null {
  const def = MOVES[move];
  if (def.kind === 'attack') {
    if (archetype.id === 'samurai') return 'iaido_stance';
    if (archetype.id === 'spartan') return 'phalanx_march';
    if (archetype.id === 'philosopher') return 'flow_step';
    if (archetype.id === 'billy') return 'backstep';
    if (archetype.id === 'rose') return 'mafia_guard';
    if (archetype.id === 'deadshot') return 'laser_aim';
    if (archetype.id === 'wicks') return 'gunkata_parry';
    if (archetype.id === 'ricochet_boss') return 'spin_reload';
    if (archetype.id === 'temujin') return 'backstep';
    if (archetype.id === 'monk') return 'iron_shirt';
    if (archetype.id === 'ragnar') return 'valhalla_roar';
    if (archetype.id === 'kage') return 'shadow_clone';
    if (archetype.id === 'lubu') return 'red_hare_charge';
    if (archetype.id === 'brutus') return 'heavy_plating';
    if (archetype.id === 'tesla') return 'shock_mine';
    if (archetype.id === 'valkyrie') return 'booster_jump';
    if (archetype.id === 'ares') return 'ares_aegis';
    if (archetype.id === 'chronos') return 'chrono_freeze';
    if (archetype.id === 'floyd') return 'shoulder_roll';
    if (archetype.id === 'tyson') return 'peekaboo_step';
    if (archetype.id === 'ali') return 'ali_shuffle';
    if (archetype.id === 'foreman' || archetype.id === 'king') return 'guard';
    return 'step_in';
  }
  // Bait-slip feint: disguise guard/shuffle/step as a tempting attack!
  switch (archetype.id) {
    case 'spartan':
      return 'spear_thrust';
    case 'samurai':
      return 'iaido_cleave';
    case 'philosopher':
      return 'dialectic_flurry';
    case 'king':
      return 'cross';
    case 'billy':
      return 'quick_six';
    case 'rose':
      return 'tommy_burst';
    case 'deadshot':
      return 'deadeye_snipe';
    case 'wicks':
      return 'pencil_counter';
    case 'ricochet_boss':
      return 'ricochet_shot';
    case 'temujin':
      return 'parthian_shot';
    case 'monk':
      return 'vajra_smash';
    case 'ragnar':
      return 'berserk_charge';
    case 'kage':
      return 'assassinate';
    case 'lubu':
      return 'halberd_sweep';
    case 'brutus':
      return 'gatling_spin';
    case 'tesla':
      return 'arc_bolt';
    case 'valkyrie':
      return 'splash_missile';
    case 'omega_mkx':
      return 'cross';
    case 'reaper':
      return 'death_toll';
    case 'ares':
      return 'flame_lance';
    case 'musashi':
      return 'cross_slash';
    case 'old_bolt':
      return 'cross';
    case 'chronos':
      return 'time_rift';
    case 'floyd':
      return 'pull_counter';
    case 'pacman':
      return 'blitz_flurry';
    case 'foreman':
      return 'heavy_cross';
    case 'tyson':
      return 'peekaboo_upper';
    case 'ali':
      return 'butterfly_sting';
    case 'phantom_joker':
      return 'card_trick';
    case 'magnum_emperor':
      return 'golden_cylinder';
    case 'leviathan':
      return 'harpoon_pull';
    case 'asura':
      return 'asura_palm';
    case 'zero_day':
      return 'malware_spike';
    case 'prometheus':
      return 'solar_flare';
    case 'alpha_omega':
      return 'omega_genesis';
    default:
      return 'hook';
  }
}

function maybeAssignFeint(
  beats: PlannedBeat[],
  archetype: EnemyArchetype,
  turnNumber: number,
  rng: () => number,
  extraFeintBoost = 0,
): void {
  const baseChance = archetype.feintChance ?? 0;
  if (baseChance <= 0 || turnNumber < 2) return;
  const chance = Math.min(0.75, baseChance + extraFeintBoost);
  if (rng() >= chance) return;

  // Prefer disguising a revealed beat so the player faces a genuine mind-game
  const candidates: { idx: number; disguise: MoveId }[] = [];
  beats.forEach((b, idx) => {
    if (b.hidden) return;
    const disguise = pickFeintDisguise(b.move, archetype);
    if (disguise && disguise !== b.move) {
      candidates.push({ idx, disguise });
    }
  });

  if (candidates.length === 0) return;
  const pick = candidates[Math.floor(rng() * candidates.length)];
  beats[pick.idx].isFeint = true;
  beats[pick.idx].displayMove = pick.disguise;
  beats[pick.idx].feintRevealed = false;
}

function shuffleIndices(rng: () => number): number[] {
  const arr = [0, 1, 2];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Fog-of-War & Active Scouting visibility system:
 * - Turn 1: all 3 beats start hidden ('???') for an opening feel-out exchange.
 * - Turn 2+: NEVER auto-reveals all 3 beats just from seeing moves once!
 *   Base intel = 1 fully revealed beat + 1 tempo hint ('fast' 3-4 / 'heavy' 1-2) + 1 hidden '???' beat.
 * - Active play (dodging, inducing whiffs, OR shattering shield/guard with Hook) grants bonusReveals
 *   that expose hidden feints first, then upgrade hint / ??? beats to full reveals!
 */
function applyScoutVisibility(
  moves: MoveId[],
  archetype: EnemyArchetype,
  turnNumber: number,
  scoutState?: EnemyScoutState,
  rng = Math.random,
  mutators?: MutatorId[],
): PlannedBeat[] {
  if (!scoutState) {
    const beats: PlannedBeat[] = moves.map((move) => ({ move, hidden: false }));
    if (archetype.hideOneBeat) {
      const hideIdx = rng() < 0.5 ? 1 : 2;
      beats[hideIdx].hidden = true;
    }
    return beats;
  }

  const attempts = scoutState.stageAttempts ?? 1;
  const mastery = attempts >= 4 ? 2 : attempts >= 2 ? 1 : 0;

  // Gradual reveal curve scaled by turn number AND stage familiarity (repeated attempts)!
  // - Lv0 (초면 1전): T1~2 all ??? -> T3 1 hint -> T4+ 1 open + 1 hint
  // - Lv1 (관찰 2~3전): T1 all ??? -> T2 1 hint -> T3+ 1 open + 1 hint
  // - Lv2 (간파 4전+): T1 1 hint -> T2+ 1 open + 1 hint
  let openCount = 0;
  let hintCount = 0;
  if (mastery === 0) {
    if (turnNumber >= 4) {
      openCount = 1;
      hintCount = 1;
    } else if (turnNumber === 3) {
      openCount = 0;
      hintCount = 1;
    }
  } else if (mastery === 1) {
    if (turnNumber >= 3) {
      openCount = 1;
      hintCount = 1;
    } else if (turnNumber === 2) {
      openCount = 0;
      hintCount = 1;
    }
  } else {
    if (turnNumber >= 2) {
      openCount = 1;
      hintCount = 1;
    } else {
      openCount = 0;
      hintCount = 1;
    }
  }

  if (mutators?.includes('mut_fog')) {
    openCount = 0;
    hintCount = Math.min(1, hintCount);
  }

  const order = shuffleIndices(rng);
  const openSet = new Set<number>(order.slice(0, openCount));
  const hintSet = new Set<number>(order.slice(openCount, openCount + hintCount));

  const beats: PlannedBeat[] = moves.map((move, idx) => {
    if (openSet.has(idx)) {
      return { move, hidden: false, scouted: false };
    }
    if (hintSet.has(idx)) {
      return {
        move,
        hidden: true,
        hintKind: getTempoHint(move),
        scouted: false,
      };
    }
    return {
      move,
      hidden: true,
      scouted: false,
    };
  });

  // Adaptive anti-slip feint boost if player spammed Slip recently
  const recentSlips = scoutState.recentPlayerMoves.filter((m) => m === 'slip').length;
  const extraFeintBoost = recentSlips >= 2 ? 0.15 : 0;
  if (openCount > 0) {
    maybeAssignFeint(beats, archetype, turnNumber, rng, extraFeintBoost);
  }

  // Spend earned bonusReveals (from dodges / whiffs / Hook shield shatters) to pry intel open early!
  if (scoutState.bonusReveals > 0) {
    let remaining = scoutState.bonusReveals;
    // Priority 1: Expose an active feint on the open beat
    for (const beat of beats) {
      if (remaining <= 0) break;
      if (!beat.hidden && beat.isFeint && !beat.feintRevealed) {
        beat.feintRevealed = true;
        beat.scouted = true;
        remaining -= 1;
      }
    }
    // Priority 2: Upgrade the tempo-hint beat to full reveal
    for (const beat of beats) {
      if (remaining <= 0) break;
      if (beat.hidden && beat.hintKind) {
        beat.hidden = false;
        beat.hintKind = undefined;
        beat.scouted = true;
        remaining -= 1;
      }
    }
    // Priority 3: Reveal the mystery ??? beat
    for (const beat of beats) {
      if (remaining <= 0) break;
      if (beat.hidden) {
        beat.hidden = false;
        beat.hintKind = undefined;
        beat.scouted = true;
        remaining -= 1;
      }
    }
    scoutState.bonusReveals = 0;
  }

  return beats;
}

function repairAmmoForPattern(
  chosen: MoveId[],
  archetype: EnemyArchetype,
  enemy: FighterState,
  dist: number,
  rng: () => number,
): MoveId[] {
  let simAmmo = enemy.ammo;
  return chosen.map((moveId) => {
    const def = MOVES[moveId];
    if (simAmmo < def.ammoCost) {
      let fallback: MoveId;
      if (getAbyssSpecialist(archetype.id)?.role === 'artillery') {
        fallback = dist <= 2 ? 'backstep' : 'guard';
      } else if (archetype.id === 'billy') {
        fallback = 'six_reload';
      } else if (archetype.id === 'rose') {
        fallback = 'mafia_guard';
      } else if (archetype.id === 'deadshot') {
        fallback = 'laser_aim';
      } else if (archetype.id === 'wicks') {
        fallback = 'gunkata_parry';
      } else if (archetype.id === 'ricochet_boss') {
        fallback = 'spin_reload';
      } else if (archetype.id === 'monk') {
        fallback = 'iron_shirt';
      } else if (archetype.id === 'ragnar') {
        fallback = 'valhalla_roar';
      } else if (archetype.id === 'kage') {
        fallback = 'shadow_clone';
      } else if (archetype.id === 'lubu') {
        fallback = 'red_hare_charge';
      } else if (archetype.id === 'brutus') {
        fallback = 'heavy_plating';
      } else if (archetype.id === 'tesla') {
        fallback = rng() < 0.55 ? 'shock_mine' : 'plasma_wall';
      } else if (archetype.id === 'valkyrie') {
        fallback = dist <= 1 ? 'jet_kick' : 'booster_jump';
      } else if (archetype.id === 'ares') {
        fallback = 'ares_aegis';
      } else if (archetype.id === 'musashi') {
        fallback = 'dual_iaido';
      } else if (archetype.id === 'chronos') {
        fallback = 'chrono_freeze';
      } else if (archetype.id === 'phantom_joker') {
        fallback = 'joker_trap';
      } else if (archetype.id === 'zero_day') {
        fallback = 'stealth_hack';
      } else if (archetype.id === 'alpha_omega') {
        fallback = (enemy.alphaPhase ?? 1) === 1 ? 'rule_rewrite' : 'guard';
      } else if (archetype.id === 'spartan') {
        fallback = 'phalanx_march';
      } else if (archetype.id === 'philosopher') {
        fallback = rng() < 0.5 ? 'palm_strike' : 'flow_step';
      } else if (archetype.id === 'floyd') {
        fallback = rng() < 0.7 ? 'shoulder_roll' : 'backstep';
      } else if (archetype.id === 'tyson') {
        fallback = dist >= 2 ? 'peekaboo_step' : 'peekaboo_slip';
      } else if (archetype.id === 'ali') {
        fallback = enemy.enraged && rng() < 0.65 ? 'rope_a_dope' : 'ali_shuffle';
      } else if (dist >= 3) {
        fallback = rng() < 0.65 ? 'step_in' : 'guard';
      } else {
        fallback = rng() < 0.6 ? 'guard' : 'backstep';
      }
      simAmmo = Math.min(enemy.maxAmmo, simAmmo + MOVES[fallback].ammoGain);
      return fallback;
    }
    simAmmo = Math.min(enemy.maxAmmo, simAmmo - def.ammoCost + def.ammoGain);
    return moveId;
  });
}

export function revealAlphaChampionMove(beats: PlannedBeat[]): boolean {
  const beat = beats.find((candidate) => ALPHA_CHAMPION_MOVES.has(candidate.move));
  if (!beat) return false;
  beat.hidden = false;
  beat.hintKind = undefined;
  if (beat.isFeint) beat.feintRevealed = true;
  return true;
}

const ORIGIN_COUNTER_SETUPS: readonly (readonly [MoveId, MoveId])[] = [
  ['slip', 'origin_jab'],
  ['backstep', 'slip'],
  ['backstep', 'backstep'],
];

function canSpaceOriginCounter(playerPos: number, enemyPos: number, setup: readonly MoveId[]): boolean {
  // Try standing or retreating on each setup beat. The boss jab advances before a backstep.
  for (const retreat of [[false, false], [true, false], [false, true], [true, true]]) {
    let player = playerPos;
    let enemy = enemyPos;
    for (const [index, move] of setup.entries()) {
      const def = MOVES[move];
      enemy = Math.max(player + 1, Math.min(RING_MAX, enemy - def.advanceBefore + def.recoilAfter));
      if (retreat[index]) player = Math.max(RING_MIN, player - 1);
    }
    const distance = enemy - player;
    if (distance >= 3 && distance <= MOVES.cross.maxRange) return true;
  }
  return false;
}

/**
 * Generates an ammo-valid, adaptive, unpredictable 3-beat plan.
 * - Uses battlefield distance, shield state, and recent player habits (anti-slip, anti-sniper).
 * - Blocks identical back-to-back patterns and injects 30% single-beat mix-up mutations.
 */
export function planEnemyBeats(
  archetype: EnemyArchetype,
  enemy: FighterState,
  player: FighterState,
  turnNumber: number,
  rng = Math.random,
  scoutState?: EnemyScoutState,
  mutators?: MutatorId[],
): PlannedBeat[] {
  if (archetype.id === 'origin') {
    const close = Math.abs(enemy.pos - player.pos) <= 3;
    const history = scoutState?.recentPlayerMoves ?? [];
    const repeatedSlip = history.length === 6 && history.slice(0, 3).includes('slip') && history.slice(3).includes('slip');
    const lastWasCounterJab = scoutState?.lastPatternKey?.endsWith('origin_counter_jab');
    const ready = close && turnNumber > 1 && !lastWasCounterJab && !enemy.finaleOpening
      && !enemy.originCounterJabCooldown && (!enemy.originCounterJabShown || repeatedSlip);
    const setup = ready ? ORIGIN_COUNTER_SETUPS.find((candidate) => canSpaceOriginCounter(player.pos, enemy.pos, candidate)) : undefined;
    const adapt = !setup && close && turnNumber > 2 && history.filter(move => move === 'slip').length >= 2 && rng() < 0.4;
    const counterTurn = close && (turnNumber % 3 === 2 || adapt);
    const pattern: readonly MoveId[] = setup
      ? [...setup, 'origin_counter_jab']
      : counterTurn ? ORIGIN_DUEL_PATTERNS[adapt && rng() < 0.5 ? 2 : 1] : ORIGIN_DUEL_PATTERNS[0];
    const moves: readonly MoveId[] = enemy.finaleOpening === 'origin' ? ['finale_recover', ...pattern.slice(1)] : pattern;
    if (scoutState) scoutState.lastPatternKey = moves.join(',');
    return moves.map((move) => {
      const hidden = adapt && move !== 'origin_counter' && move !== 'finale_recover';
      return { move, hidden, hintKind: hidden ? getTempoHint(move) : undefined, scouted: false };
    });
  }
  if (archetype.id === 'metatron' && turnNumber === 1) {
    const opening: MoveId[] = ['halo_advance', 'judgment_ray', 'guard'];
    if (scoutState) scoutState.lastPatternKey = opening.join(',');
    return opening.map((move) => ({ move, hidden: false, scouted: false }));
  }
  const beats = planEnemyMoves(archetype, enemy, player, turnNumber, rng, scoutState, mutators);
  const specialist = getAbyssSpecialist(archetype.id);
  if (archetype.id === 'alpha_omega' && enemy.alphaPhase === 2) revealAlphaChampionMove(beats);
  const revealedMove = archetype.alwaysRevealMove ?? getAbyssGatekeeper(archetype.id)?.revealedMove ??
    (mutators?.includes('mut_fog') ? undefined : specialist?.strike);
  const telegraph = revealedMove ? beats.findIndex((beat) => beat.move === revealedMove) : -1;
  if (telegraph >= 0) {
    const revealed = archetype.alwaysRevealMove
      ? beats.filter(beat => beat.move === revealedMove)
      : [beats[telegraph]];
    for (const beat of revealed) {
      beat.hidden = false;
      beat.hintKind = undefined;
      if (beat.isFeint) beat.feintRevealed = true;
    }
  }
  if (archetype.id === 'dagon' || archetype.id === 'deep_acolyte' || specialist?.realm === 'abyss') {
    if (enemy.abyssInsight) {
      beats.forEach((beat) => {
        beat.hidden = false;
        beat.hintKind = undefined;
        beat.scouted = true;
        if (beat.isFeint) beat.feintRevealed = true;
      });
    } else {
      const visibleIndex = telegraph >= 0 ? telegraph : Math.max(0, beats.findIndex((beat) => !beat.hidden));
      beats.forEach((beat, index) => {
        beat.hidden = index !== visibleIndex;
        if (!beat.hidden) beat.hintKind = undefined;
      });
    }
  }
  if (turnNumber === 1 && enemy.openingRelicReveal) revealOpeningMove(beats);
  if (archetype.id === 'metatron' && enemy.finaleOpening === 'metatron') {
    beats[0] = { move: 'finale_recover', hidden: false, scouted: false };
  }
  return beats;
}

function planEnemyMoves(
  archetype: EnemyArchetype,
  enemy: FighterState,
  player: FighterState,
  turnNumber: number,
  rng = Math.random,
  scoutState?: EnemyScoutState,
  mutators?: MutatorId[],
): PlannedBeat[] {
  const dist = Math.abs(enemy.pos - player.pos);
  const recentPlayerMoves = scoutState?.recentPlayerMoves ?? [];
  const recentSlips = recentPlayerMoves.filter((m) => m === 'slip').length;
  const recentRange = recentPlayerMoves.filter((m) => m === 'cross' || m === 'backstep').length;

  // Special Samurai dynamic Iaido planner: unpredictable charge vs unleash + guard/step mix-ups!
  if (archetype.id === 'samurai') {
    const moves: MoveId[] = [];
    let simCharge = enemy.iaidoCharge;
    let simDist = dist;

    for (let b = 0; b < 3; b++) {
      if (simCharge === 0) {
        if (simDist >= 5 && rng() < 0.45) {
          moves.push('step_in');
          simDist = Math.max(1, simDist - 1);
        } else if (enemy.shield === 0 && b === 0 && rng() < 0.22) {
          moves.push('guard');
        } else {
          moves.push('iaido_stance');
          simCharge = Math.min(3, simCharge + 1);
        }
      } else if (simCharge >= 3) {
        const strike: MoveId = simDist <= 2 && rng() < 0.7 ? 'iaido_cleave' : 'iaido_slash';
        moves.push(strike);
        simCharge = 0;
      } else {
        const unleashChance = simCharge === 1 ? (recentSlips >= 2 ? 0.42 : 0.55) : 0.75;
        if (rng() < unleashChance) {
          const strike: MoveId =
            simDist <= 2 ? (rng() < 0.65 ? 'iaido_cleave' : 'iaido_slash') : 'iaido_slash';
          moves.push(strike);
          simCharge = 0;
        } else {
          moves.push('iaido_stance');
          simCharge = Math.min(3, simCharge + 1);
        }
      }
    }

    if (scoutState) scoutState.lastPatternKey = moves.join(',');
    return applyScoutVisibility(moves, archetype, turnNumber, scoutState, rng, mutators);
  }

  // Special Musashi dynamic Dual-Iaido planner!
  if (archetype.id === 'musashi') {
    const moves: MoveId[] = [];
    let simCharge = enemy.iaidoCharge;
    let simAmmo = enemy.ammo;
    let simDist = dist;

    for (let b = 0; b < 3; b++) {
      if (simCharge === 0) {
        if (simDist >= 4 && rng() < 0.45) {
          moves.push('step_in');
          simDist = Math.max(1, simDist - 1);
          simAmmo = Math.min(enemy.maxAmmo, simAmmo + 1);
        } else {
          moves.push('dual_iaido');
          simCharge = Math.min(3, simCharge + 1);
          simAmmo = Math.min(enemy.maxAmmo, simAmmo + 1);
        }
      } else if (simCharge >= 2 || rng() < 0.65) {
        const useHeaven = simDist <= 2 && simAmmo >= 1 && rng() < 0.6;
        const strike: MoveId = useHeaven ? 'heaven_cleave' : 'cross_slash';
        moves.push(strike);
        simCharge = 0;
        if (useHeaven) simAmmo = Math.max(0, simAmmo - 1);
      } else {
        moves.push('dual_iaido');
        simCharge = Math.min(3, simCharge + 1);
        simAmmo = Math.min(enemy.maxAmmo, simAmmo + 1);
      }
    }

    if (scoutState) scoutState.lastPatternKey = moves.join(',');
    return applyScoutVisibility(moves, archetype, turnNumber, scoutState, rng, mutators);
  }

  // Special Kage AI: aggressively stacks Shadow Clones (up to 3) via backstep + clone + shuriken pokes!
  if (archetype.id === 'kage') {
    const clones = enemy.cloneStacks ?? 0;
    const moves: MoveId[] = [];
    let simClones = clones;
    let simAmmo = enemy.ammo;
    for (let b = 0; b < 3; b++) {
      if (simClones < 3 && (b === 0 || rng() < 0.6)) {
        moves.push('shadow_clone');
        simClones = Math.min(3, simClones + 1);
        simAmmo = Math.min(enemy.maxAmmo, simAmmo + 2);
      } else if (dist <= 2 && rng() < 0.55) {
        moves.push('backstep');
        simAmmo = Math.min(enemy.maxAmmo, simAmmo + 1);
      } else if (simClones >= 3 && simAmmo >= 2 && dist <= 3 && rng() < 0.45) {
        moves.push('assassinate');
        simAmmo -= 2;
      } else if (simAmmo >= 1) {
        moves.push('shuriken_burst');
        simAmmo -= 1;
      } else {
        moves.push(rng() < 0.5 ? 'shadow_clone' : 'backstep');
        simAmmo = Math.min(enemy.maxAmmo, simAmmo + 1);
      }
    }
    if (scoutState) scoutState.lastPatternKey = moves.join(',');
    return applyScoutVisibility(moves, archetype, turnNumber, scoutState, rng, mutators);
  }

  // Special Mirror-09 Copy AI: Turn 2+ copies player's EXACT previous 3-beat plan AND reveals 2 copied beats visibly!
  if (archetype.id === 'mirror09' && turnNumber >= 2 && recentPlayerMoves.length >= 3) {
    const copied = recentPlayerMoves.slice(-3);
    const repaired = repairAmmoForPattern(copied, archetype, enemy, dist, rng);
    if (scoutState) scoutState.lastPatternKey = repaired.join(',');
    return repaired.map((move, idx) => ({
      move,
      hidden: idx === 2 && (scoutState?.bonusReveals ?? 0) === 0,
      hintKind: idx === 2 && (scoutState?.bonusReveals ?? 0) === 0 ? getTempoHint(move) : undefined,
      scouted: idx < 2,
    }));
  }

  // Special Brutus Overheated Turn: Beat 1 forced cooling vent ('guard' -> exposed cooling window!)
  if (archetype.id === 'brutus' && enemy.overheated) {
    const coolingPat: MoveId[] = ['backstep', 'heavy_plating', 'gatling_spin'];
    if (scoutState) scoutState.lastPatternKey = coolingPat.join(',');
    return coolingPat.map((move, idx) => ({
      move,
      hidden: idx === 2,
      hintKind: idx === 2 ? getTempoHint(move) : undefined,
      scouted: idx === 0,
    }));
  }

  // Special Magnum King Phase 2 signature: 3-beat Unslippable Barrage turn!
  // Fires guaranteed on the first turn after awakening, then repeats every 2 turns (fully telegraphed alarm!)
  if (archetype.id === 'king' && enemy.enraged) {
    const lastBarrage = scoutState?.lastBarrageTurn;
    if (lastBarrage === undefined || turnNumber - lastBarrage >= 2) {
      if (scoutState) {
        scoutState.lastBarrageTurn = turnNumber;
        scoutState.lastPatternKey = 'magnum_barrage,magnum_barrage,magnum_barrage';
      }
      return [
        { move: 'magnum_barrage', hidden: false, scouted: false },
        { move: 'magnum_barrage', hidden: false, scouted: false },
        { move: 'magnum_barrage', hidden: false, scouted: false },
      ];
    }
  }

  // Standard, Phase 2, and Chronos / Alpha & Omega Phase 3 patterns!
  const basePool =
    ((archetype.id === 'chronos' && (enemy.chronosPhase ?? 1) >= 3) ||
      (archetype.id === 'alpha_omega' && (enemy.alphaPhase ?? 1) >= 3)) &&
    archetype.phase3Patterns
      ? archetype.phase3Patterns
      : (archetype.id === 'king' ||
            archetype.id === 'ricochet_boss' ||
            archetype.id === 'ali' ||
            archetype.id === 'lubu' ||
            archetype.id === 'omega_mkx' ||
            archetype.id === 'chronos' ||
            archetype.id === 'alpha_omega') &&
          enemy.enraged &&
          archetype.phase2Patterns
        ? archetype.phase2Patterns
        : archetype.patterns;

  const kitHasShield = basePool.some((pat) => pat.some((m) => SHIELD_MOVES.has(m)));
  const specialist = getAbyssSpecialist(archetype.id);

  // Score every pattern dynamically against live state + player habits
  const scored = basePool.map((pat) => {
    let score = rng() * 3.8; // Controlled randomness so top patterns rotate unpredictably
    const key = pat.join(',');
    if (scoutState?.lastPatternKey && key === scoutState.lastPatternKey) {
      score -= 12;
    }

    const firstDef = MOVES[pat[0]];
    if (dist >= 4) {
      if (ADVANCE_MOVES.has(pat[0]) || (specialist?.role === 'vanguard' && firstDef.advanceBefore > 0)) score += 4.5;
      else if (firstDef.kind === 'attack' && firstDef.maxRange <= 2 && firstDef.advanceBefore === 0) {
        score -= 5;
      }
    } else if (dist <= 1) {
      if (firstDef.kind === 'attack' && firstDef.minRange >= 2) score -= 6;
      if (firstDef.kind === 'attack' && firstDef.maxRange <= 2) score += 2.5;
      if (specialist?.role === 'artillery' && pat[0] === 'backstep') score += 3;
    } else {
      score += 1;
    }

    // Anti-slip adaptation: boost defense/footwork mix-ups when player leans on Slip
    if (recentSlips >= 2) {
      const nonAttackCount = pat.filter((m) => MOVES[m].kind !== 'attack').length;
      score += nonAttackCount * 1.6;
    }

    // Anti-sniper adaptation: close distance + raise shields when player camps at range
    if (recentRange >= 2 && dist >= 3) {
      if (pat.some((m) => ADVANCE_MOVES.has(m))) score += 2.2;
      if (pat.some((m) => SHIELD_MOVES.has(m))) score += 1.5;
    }

    // Shield upkeep: if player broke our shield, actively seek to rebuild it
    if (kitHasShield && enemy.shield === 0 && pat.some((m) => SHIELD_MOVES.has(m))) {
      score += 2.4;
    }

    return { pat, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const topK = scored.slice(0, Math.min(3, scored.length));
  const chosen = [...topK[Math.floor(rng() * topK.length)].pat];

  // Dynamic single-beat mix-up mutation (30% chance from Turn 2+) so patterns never feel static
  if (turnNumber >= 2 && rng() < 0.3) {
    const kit = Array.from(new Set(basePool.flat()));
    const mutIdx = Math.floor(rng() * 3);
    const currentMove = chosen[mutIdx];
    const swapCandidates = kit.filter((m) => {
      if (m === currentMove) return false;
      const d = MOVES[m];
      if (mutIdx === 0 && dist <= 1 && d.kind === 'attack' && d.minRange >= 2) return false;
      if (mutIdx === 0 && dist >= 4 && d.kind === 'attack' && d.maxRange <= 2 && d.advanceBefore === 0) {
        return false;
      }
      return true;
    });
    if (swapCandidates.length > 0) {
      chosen[mutIdx] = swapCandidates[Math.floor(rng() * swapCandidates.length)];
    }
  }

  // Mutator: Mirror Room — Beat 3 copies player's previous Beat 1 move!
  if (mutators?.includes('mut_mirror') && turnNumber >= 2 && recentPlayerMoves.length >= 3) {
    const prevB1 = recentPlayerMoves[recentPlayerMoves.length - 3];
    if (prevB1 && MOVES[prevB1]) {
      chosen[2] = prevB1;
    }
  }

  const repaired = repairAmmoForPattern(chosen, archetype, enemy, dist, rng);
  if (archetype.id === 'alpha_omega' && enemy.alphaPhase === 2 &&
      !repaired.some((move) => ALPHA_CHAMPION_MOVES.has(move))) {
    // Reserve the final beat for the zero-cost champion move when no other signature survived ammo repair.
    repaired[repaired.length - 1] = 'magnum_barrage';
  }
  if (scoutState) scoutState.lastPatternKey = repaired.join(',');

  return applyScoutVisibility(repaired, archetype, turnNumber, scoutState, rng, mutators);
}
