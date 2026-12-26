import './style.css';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Device } from '@capacitor/device';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  ENGLISH_LEAGUES, ENGLISH_LEAGUE_SUBTITLES, ENGLISH_LEAGUE_TIERS, ENGLISH_REALMS, LANGUAGE_LABELS, UI_TEXT,
  loadAppLanguage, recommendLanguage, saveAppLanguage, type GameLanguage,
} from './ui/language';
import { ENGLISH_MOVE_NAMES, englishBattleLog, englishEffect, englishFighterName, englishMoveHint } from './ui/englishCombat';
import { ENGLISH_PERKS, ENGLISH_RELICS, ENGLISH_RESEARCH } from './ui/englishEquipment';
import { ENGLISH_BASIC_TRAINING, ENGLISH_COMBAT_GUIDE, ENGLISH_LIMIT_BREAKS } from './ui/englishTraining';
import {
  ENGLISH_ENEMIES, ENGLISH_GATEKEEPERS, ENGLISH_MUTATORS, ENGLISH_ORIGIN_ACHIEVEMENT, ENGLISH_ORIGIN_DIALOGUE,
  ENGLISH_ORIGIN_ENDING, ENGLISH_ORIGIN_OFFER, ENGLISH_REALM_RULES,
} from './ui/englishEnemies';
import { sfx } from './audio/sfx';
import { BGM_TRACKS, bgm, resolveBgmTrack } from './audio/bgm';
import { getAbyssGatekeeper, METATRON_OVERLOAD_HOOK_REACH } from './game/abyssGatekeepers';
import {
  createEnemyScoutState,
  LEAGUE_ORDER,
  LEAGUES,
  planEnemyBeats,
  recordPlayerTurnForScout,
  revealAlphaChampionMove,
  revealOpeningMove,
} from './game/enemies';
import {
  applyRoundStartEffects,
  acceptOriginMercy,
  boltTrialLabel,
  canAffordMoveAt,
  cloneFighter,
  createEnemy,
  createPlayer,
  detectPlannedCombos,
  kageWeaknessLabel,
  projectAmmoTimeline,
  resetAfterKnockout,
  resolveExchange,
} from './game/engine';
import {
  buildRoundHighlightReel,
  buildTournamentBestReel,
  evaluateTurnHighlight,
  type HighlightClip,
  type TurnRecord,
} from './game/highlights';
import {
  ALL_GYM_SKILLS,
  ALL_TRANSCENDENT_SKILLS,
  awardLeagueClearPoints,
  calcScaledHeal,
  canUpgradeSkill,
  canUpgradeTranscendentSkill,
  clearActiveRun,
  clearGymMeta,
  type CornermanChoice,
  getBossMasteryLabel,
  getCheckpointStarterMaxHp,
  getCheckpointStarterPerkCount,
  getCornermanRecovery,
  getEffectiveGymLevels,
  getEffectiveMaxActiveRelics,
  getEffectiveTranscendentLevels,
  getPlayerAttackAccuracy,
  getTotalSpentPoints,
  getTotalSpentTranscendentPoints,
  getTranscendentUpgradeCost,
  getUpgradeCost,
  ATTACK_GYM_LV4_UNLOCK_FLOOR,
  getGymAttackDamageBonus,
  getGymSkillMaxLevel,
  GYM_SKILL_DEFS,
  isAscensionTowerUnlocked,
  isLeagueUnlocked,
  isTranscendentGymUnlocked,
  isTrueEndingUnlocked,
  loadActiveRun,
  loadGymMeta,
  OPPONENT_ANALYSIS_HP_THRESHOLD,
  purchaseGymUpgrade,
  purchasePerkResearch,
  canPurchasePerkResearch,
  prepareResearchRun,
  purchaseTranscendentUpgrade,
  recordBossEncounter,
  recordOriginDuelClear,
  recordTowerProgress,
  resetGymUpgrades,
  resetTranscendentUpgrades,
  resolveActiveRelics,
  saveActiveRun,
  saveGymMeta,
  saveGymMetaWithActiveRun,
  type SavedRunSnapshot,
  TOWER_CHECKPOINTS,
  TRANSCENDENT_GYM_DEFS,
} from './game/meta';
import {
  getEffectiveMoveStats,
  MOVES,
  PLAYER_ATTACK_MOVES,
  PLAYER_FOOTWORK_MOVES,
  speedLabel,
} from './game/moves';
import {
  applyDirectFusionWithCandidate,
  FUSION_RECIPES,
  fusePerks,
  getAvailableFusions,
  getDraftableBasePerks,
  getFusionHintForCandidate,
  hasPerk,
  MAX_PERK_SLOTS,
  PERKS,
  pickRandomPerks,
  replacePerkAt,
} from './game/perks';
import {
  DRAFT_RESERVATION_COST, FUSION_RESEARCH_IDS, getAvailablePerkResearch,
  getResearchBossRetryHp, isPerkResearchId, isResearchBossFloor, PERK_RESEARCH, PERK_RESEARCH_IDS,
  REGULAR_RESEARCH_IDS, RESEARCH_START_FLOOR,
} from './game/perkResearch';
import { getRelicForLeague, RELIC_ORDER, RELICS } from './game/relics';
import {
  getOriginClosingPressure, getOriginDuelDialogue, ORIGIN_DUEL_ATTACK_BONUS, ORIGIN_DUEL_FLOOR, ORIGIN_DUEL_NAME,
  ORIGIN_DUEL_OFFER, ORIGIN_ENDING, ORIGIN_UNASSISTED_TITLE,
} from './game/originDuel';
import {
  getRealmForFloor,
  getTowerAttackBonus,
  getTowerBossRelic,
  getTowerFloorConfig,
  isLateAscensionRegularFloor,
  LATE_ASCENSION_GIANT_SLAYER_CAP,
  MAX_PLAYABLE_TOWER_FLOOR,
  MUTATORS,
} from './game/tower';
import type {
  BeatEvent,
  EnemyArchetype,
  EnemyScoutState,
  FighterState,
  GymMetaState,
  GymSkillId,
  LeagueId,
  MoveId,
  MutatorId,
  PerkId,
  PlannedBeat,
  RelicId,
  ResearchBossCheckpoint,
  ResearchRunSetup,
  Side,
  TranscendentGymSkillId,
} from './game/types';
import { RingCanvas } from './render/ringCanvas';
import { drawOriginEnding } from './render/originEnding';
import { moveIconSvg } from './render/sprites';
import { adService } from './services/adService';

type ScreenMode = 'playing' | 'resolving' | 'ko_replay' | 'perk' | 'ko' | 'origin_offer' | 'victory';

interface PlaybackSlot {
  beatIndex: number;
  actor: Side;
  move: MoveId;
  displayMove: MoveId;
  isFeint: boolean;
  revealed: boolean;
  outcome: 'pending' | 'active' | 'hit' | 'dodge' | 'whiff' | 'done' | 'skipped';
}

interface GameSession {
  leagueId: LeagueId;
  towerFloor: number | null;
  towerArchetype: EnemyArchetype | null;
  activeMutators: MutatorId[];
  roundIndex: number;
  turnNumber: number;
  player: FighterState;
  enemy: FighterState;
  enemyScout: EnemyScoutState;
  enemyPlan: PlannedBeat[];
  playerPlan: MoveId[];
  perks: PerkId[];
  relics: RelicId[];
  runAbsorbedRelics: RelicId[];
  perkChoices: PerkId[];
  cornerChoice: CornermanChoice;
  inspectedEnemyBeat: number | null;
  inspectedPerk: PerkId | null;
  inspectedRelic: RelicId | null;
  inspectedMutator: MutatorId | null;
  inspectedRealm: boolean;
  gymPopupRelic: RelicId | null;
  gymTab: 'basic' | 'transcendent' | 'research';
  researchRun?: ResearchRunSetup;
  researchBossCheckpoint?: ResearchBossCheckpoint;
  starterDraftRemaining: number;
  helpTab: 'basic' | 'combo' | 'tower';
  confirmWipeSave: boolean;
  luckyJackpotText: string | null;
  roundHighlights: HighlightClip[];
  tournamentHighlights: HighlightClip[];
  replayReel: HighlightClip[];
  replayIndex: number;
  replayStatusText: string;
  replayReturnTo: 'post_round' | 'victory';
  mode: ScreenMode;
  activeBeatIndex: number;
  playbackTimeline: PlaybackSlot[];
  activeTimelineIdx: number;
  logLine: string;
  showHelp: boolean;
  showGym: boolean;
  showFusion: boolean;
  showLeagues: boolean;
  showTrueEnding: boolean;
  showAltar: boolean;
  showOnboarding: boolean;
  toastText: string | null;
  pendingSwapPerk: PerkId | null;
  lastClearReward: { earned: number; isFirstClear: boolean; unlockedRelic: RelicId | null; achievementPt?: number } | null;
  reviveUsedThisRun: boolean;
  originSecondChanceUsed: boolean;
  perkRerolledThisRound: boolean;
  freeRerollsUsed: number;
  completedRuns: number;
  stats: {
    turns: number;
    whiffsInduced: number;
    countersLanded: number;
  };
}

function speedBolts(speed: number): string {
  const n = Math.max(1, Math.min(4, speed));
  return '⚡'.repeat(n);
}

function getTurnOrderBadge(
  mySpeed: number,
  enemyBeat?: PlannedBeat,
  reversed = false,
): { text: string; shortText: string; cls: string } {
  if (!enemyBeat || (enemyBeat.hidden && !enemyBeat.hintKind)) {
    return reversed
      ? { text: '⏳역전?', shortText: '⏳?', cls: 'ord-mid' }
      : { text: '?', shortText: '?', cls: 'ord-unk' };
  }
  if (enemyBeat.hidden && enemyBeat.hintKind === 'heavy') {
    if (reversed) {
      if (mySpeed <= 1) return { text: '⏳선공확정', shortText: '⏳선공', cls: 'ord-first' };
      return { text: '⏳후공?', shortText: '⏳후공?', cls: 'ord-second' };
    }
    if (mySpeed >= 2) return { text: '🟢선공확정', shortText: '🟢선공', cls: 'ord-first' };
    return { text: '🟡동속?', shortText: '🟡동속?', cls: 'ord-mid' };
  }
  if (enemyBeat.hidden && enemyBeat.hintKind === 'fast') {
    if (reversed) {
      if (mySpeed <= 2) return { text: '⏳선공확정', shortText: '⏳선공', cls: 'ord-first' };
      return { text: '⏳반반?', shortText: '⏳반반?', cls: 'ord-mid' };
    }
    if (mySpeed >= 4) return { text: '🟢선공확정', shortText: '🟢선공', cls: 'ord-first' };
    if (mySpeed === 3) return { text: '🟡반반?', shortText: '🟡반반?', cls: 'ord-mid' };
    return { text: '🔴후공확정', shortText: '🔴후공', cls: 'ord-second' };
  }
  const shownMove =
    enemyBeat.isFeint && !enemyBeat.feintRevealed && enemyBeat.displayMove
      ? enemyBeat.displayMove
      : enemyBeat.move;
  const eSpeed = MOVES[shownMove].speed;
  const wins = reversed ? mySpeed <= eSpeed : mySpeed >= eSpeed;
  if (wins) {
    return reversed
      ? { text: '⏳역선공', shortText: '⏳선공', cls: 'ord-first' }
      : { text: '🟢선공', shortText: '🟢선공', cls: 'ord-first' };
  }
  return reversed
    ? { text: '⏳역후공', shortText: '⏳후공', cls: 'ord-second' }
    : { text: '🔴후공', shortText: '🔴후공', cls: 'ord-second' };
}

function shortRoundTip(arch: EnemyArchetype): string {
  const gimmick = getAbyssGatekeeper(arch.id);
  if (gimmick) return `${gimmick.name} · ${gimmick.counter}`;
  switch (arch.id) {
    case 'rookie':
      return 'R1 루키 · 가드 실드는 훅 파쇄! 1공개·1힌트·1???를 읽으며 교전';
    case 'spartan':
      return 'R2 레오니다스 · 방패 진격=지속 반사실드 +2 · 훅으로 즉시 파쇄!';
    case 'samurai':
      return 'R3 쿠로가네 · 발도 준비 중 타격 시 기 해제(훅은 파쇄 보너스!)';
    case 'philosopher':
      return 'R4 디오게네스 · 기술 섞기 & 위빙 카운터 · 페인트 30% 주의';
    case 'king':
      return 'FINAL 매그넘 킹 · 2페이즈 위빙 불가 탄막 → 1~2칸 파고들어 선공 타격으로 중단!';
    case 'billy':
      return 'L2-1 빌리 더 퀵 · 최속 리볼버(⚡⚡⚡⚡) · 6발 소진 후 장전 빈틈(Exposed)을 노려라!';
    case 'rose':
      return 'L2-2 마담 로즈 · 토미건 2연사 위빙 시 +3탄 대보너스! 방탄 코트 실드는 훅 파쇄!';
    case 'deadshot':
      return 'L2-3 데드샷 0호 · 레이저 조준 시 위빙 불가 저격! 피격으로 조준 해제 & 1칸 사각지대 침투!';
    case 'wicks':
      return 'L2-4 존 윅스 · 건카타 흘리기=근접 잽·훅 반격(-2·탄-1)! 어퍼·라이트·카운터로 파훼!';
    case 'ricochet_boss':
      return 'L2-FINAL 리코셰 리볼버 · 코너/백스텝 벽 도탄 주의! 2페이즈 러시안 룰렛 50% 공포탄 빈틈!';
    case 'floyd':
      return 'L3-1 머니 쉘 · 숄더 롤=직선 흘리기+실드 · 훅으로 실드 파쇄!';
    case 'pacman':
      return 'L3-2 팩맨 · 고속 전진 연타 · 변속 위빙·페인트 35% 주의';
    case 'foreman':
      return 'L3-3 빅 슬래머 · 지속 실드 + 슈퍼아머 · 훅 파쇄 & 강타 위빙!';
    case 'tyson':
      return 'L3-4 아이언 타이거 · 2칸 실드 돌진 · 1칸 어퍼(25%↓ 처형) 회피';
    case 'ali':
      return 'L3-FINAL 무하마드 알리안 · 속도1 자동회피 · 로프 실드 훅 파쇄!';
    case 'temujin':
      return 'R16 테무진 · 사격 후 2칸 자동 후퇴! 스텝인·어퍼로 코너까지 몰아 벽꿍!';
    case 'monk':
      return 'R17 소림 무승 · 매 턴 첫 피격 0뎀(금강불괴)! 잽으로 껍질 벗기고 2·3연타!';
    case 'ragnar':
      return 'R18 라그나르 · 잃은 HP 6마다 공격력 +1 광폭화! 후반 전에 한 방에 컷!';
    case 'kage':
      return 'R19 카게 · 분신 최대 3스택(피격+스택·대신맞기)! 실시간 랜덤 약점(잽/라이트/훅/어퍼/카운터)으로 일괄 파괴!';
    case 'lubu':
      return 'R20 여포 · 최초 KO 시 영혼 강림 → HP 80% 무쌍 부활!! 2P 관통 난무는 위빙 카운터!';
    case 'brutus':
      return 'R21 개틀링 브루투스 · 미니건 열기 0→3(2→4→6뎀) 후 1턴 과열 냉각(+3뎀 찬스)! 훅/넉백 리셋 OR 과열 극딜!';
    case 'tesla':
      return 'R22 테슬라 쇼커 · 링 2칸 전기 지뢰(-2 HP) + 감전 칸 위 아크 볼트 연쇄(+2뎀·탄-1)! 안전 칸 이동!';
    case 'mirror09':
      return 'R23 미러-09 · 내 직전 2박자 복사(공개) + 매 턴 공격 버튼 1개 🔒EMP 잠금! 남은 무기로 역설계!';
    case 'valkyrie':
      return 'R24 발키리 · 공중 호버(근접 회피→잽·라이트 격추+2!) + 링 2칸 🎯폭격 예고 → 빨간 칸 벗어나면 미사일 완전 회피!';
    case 'omega_mkx':
      return 'R25 오메가 MK-X · 매 턴 3모드 전환! 🔴돌격(+1/+1) · 🔵저격(1칸 오류+2) · 🟣방벽(훅파쇄→2턴 과부하+2)!';
    case 'reaper':
      return 'R26 리퍼 · 💀사신 카운트 3→0 도달 시 위빙불가 처형! 위빙·훅파쇄·3연타로 +2 되감기 & 역낙인(+2뎀)!';
    case 'ares':
      return 'R27 아레스 · T3부터 1·2 & 6·7칸까지 용암 확대! 어퍼·라이트 넉백으로 아레스를 용암에 밀면 +4뎀 & 방패 용해!';
    case 'musashi':
      return 'R28 무사시 · ☀️천(원거리 반사→어퍼/훅+2!) ↔ 🌙지(근접 반사→잽/라이트+2!) · 천지양단에 동속/카운터로 ⚔️CLASH!';
    case 'old_bolt':
      return 'R29 올드 볼트 · 내 특전 2종 역장착 + 매 턴 스승 시험! 달성 시 HP+2·풀탄·카운터 / 실패 시 스승 강화!';
    case 'chronos':
      return 'FINAL 크로노스 · P1 랜덤 ⏳역전박자 → P2 시간역행+⏳과거잔상 타일 → P3 0탄 & B3 시간정지!';
    case 'phantom_joker':
      return '40F 팬텀 조커 · 🃏조커 트랩 박자에 공격 금지(탄0!) · 위빙/스텝으로 넘기면 역폭발(-3·빈틈)!';
    case 'magnum_emperor':
      return '50F 진·매그넘 엠퍼러 · 6발째 황금탄(위빙불가 7뎀)! 1~2칸 초근접 훅/어퍼 선공 시 역폭발(-6·탄0)!';
    case 'leviathan':
      return '60F 레비아탄 MK-Z · 매 턴 심해 해류(좌측 1칸)! 위빙불가 대해일(2~5칸)은 1칸 초근접 회피 + 카운터 장전!';
    case 'asura':
      return '70F 아수라 · 한 턴 2회 이상 정석 파훼(위빙/카운터잽/훅파쇄) 시 여섯 팔 영구 봉인(-1뎀)!';
    case 'zero_day':
      return '80F 제로데이 · 최다 사용 무기 실시간 잠금 + 시야 해킹 은신! 잽·라이트 스캔 적중 시 크래시 +3 & 해방!';
    case 'prometheus':
      return '90F 프로메테우스 · 공격마다 태양열(+1뎀·4스택 화상)! 백스텝/위빙 냉각 시 +3 태양 폭발탄 장전!';
    case 'alpha_omega':
      return `100F 알파 & 오메가 · ${arch.styleTip}`;
    case 'corsair_gunner':
      return '101~109F 🏴‍☠️ 폭풍 갑판 · 3칸↑ 원거리 명중-20%·넉백0 + 매 턴 파도 표류! 중근접 돌진!';
    case 'steam_golem':
      return '111~119F ⚙️ 과압 보일러 · 3공격 연타 시 과압 폭발(-6·탄-2)! 풋워크 섞으면 증기 배기(+2·+1탄)!';
    case 'crimson_thrall':
      return '121~129F 🦇 블러드 문 · 피격 시 적 50% 흡혈! 맞딜 금지 → 위빙 회피로 은탄 출혈(-4)!';
    case 'anubis_guard':
      return '131~139F 🏜️ 모래 늪 · 1칸 종료 시 모래 침식(-4·B1 속도-1)! 백스텝 후 3칸↑ 사막 조준(+3뎀)!';
    case 'drake_knight':
      return '141~149F 🐉 용린 갑각 · 매 턴 실드+2(잽·라이트 1뎀 고정)! 훅으로 용린 폭발(+6·2턴 봉인) 후 어퍼 강타!';
    default:
      return arch.styleTip;
  }
}

class GungloveApp {
  private root: HTMLElement;
  private ringCanvas: RingCanvas | null = null;
  private state: GameSession;
  private meta: GymMetaState;
  private replayToken = 0;
  private originEndingStep = 0;
  private lastBackPressMs = 0;
  private toastTimer: number | null = null;
  private language: GameLanguage | null;
  private savingLanguage = false;
  private recommendedLanguage = recommendLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]);
  private languageDialog: HTMLDialogElement | null = null;
  private pendingResumeNotice = false;
  private lastCombatEvent: BeatEvent | null = null;

  private get ui() {
    return UI_TEXT[this.language ?? 'ko'];
  }

  private moveLabel(id: MoveId): string {
    return this.language === 'en' ? ENGLISH_MOVE_NAMES[id] : MOVES[id].name;
  }

  private t(korean: string, english: string): string {
    return this.language === 'en' ? english : korean;
  }

  private perkCopy(id: PerkId) {
    const perk = PERKS[id];
    if (this.language !== 'en') return perk;
    const tags = { sniper: 'Sniper', brawler: 'Brawler', tech: 'Technician', combo: 'Combo', wildcard: 'Wildcard', mythic: 'Mythic Fusion' };
    const copy = ENGLISH_PERKS[id];
    const ingredients = perk.ingredients?.map(ingredient => ENGLISH_PERKS[ingredient].name).join(' and ');
    return { ...perk, ...copy, tag: tags[perk.build], desc: ingredients ? `Inherits ${ingredients}. ${copy.desc}` : copy.desc };
  }

  private relicCopy(id: RelicId) {
    const relic = RELICS[id];
    return this.language === 'en' ? { ...relic, ...ENGLISH_RELICS[id] } : relic;
  }

  private fighterLabel(fighter: FighterState): string {
    return this.language === 'en' ? englishFighterName(fighter.spriteId) : fighter.name;
  }

  private bossHint(arch: EnemyArchetype): string {
    if (this.language !== 'en') return shortRoundTip(arch);
    const enemy = ENGLISH_ENEMIES[arch.id];
    const gimmick = ENGLISH_GATEKEEPERS[arch.id];
    return gimmick ? `${gimmick.name} · ${enemy.hint}` : `${enemy.name} · ${enemy.hint}`;
  }

  private displayLog(): string {
    const s = this.state;
    if (this.language !== 'en') return s.logLine;
    if (this.lastCombatEvent?.summary === s.logLine) return englishBattleLog(this.lastCombatEvent, s.enemy.spriteId);
    if (!/[가-힣]/.test(s.logLine)) return s.logLine;
    if (s.mode === 'origin_offer') return `${englishFighterName('origin')} · ${ENGLISH_ORIGIN_OFFER}`;
    if (s.mode === 'ko') return `Knocked out · ${this.bossHint(this.getCurrentArchetype())}`;
    if (s.mode === 'victory') return s.towerFloor !== null ? `Cleared floor ${s.towerFloor}.` : 'League champion!';
    if (s.mode === 'perk') return s.starterDraftRemaining > 0 ? 'Choose your starter perks.' : 'Round cleared. Choose your recovery and next perk.';
    if (s.mode === 'ko_replay') return 'Fight replay';
    if (s.logLine.includes('오버드라이브 발동 취소')) return 'Overdrive held for a later turn.';
    if (s.logLine.includes('OVERDRIVE 발동')) return 'Overdrive active: free ammo, guaranteed hits and +3 finisher damage.';
    if (s.logLine.includes('사용 불가')) return 'That move is locked this turn. Choose another move.';
    const scouted = s.logLine.match(/적 정보 (\d+)칸 추가 공개/);
    if (scouted) return `Turn ${s.turnNumber} · Scouted enemy beats: ${scouted[1]}`;
    if (s.logLine.includes('상대 분석')) return 'Opponent Analysis · One enemy move revealed on turn one.';
    if (s.logLine.includes('안전한 정비')) return 'Safe Recovery complete · Full HP restored + 1 PT earned.';
    if (s.logLine.includes('신화 결합 완성')) return 'Mythic Fusion complete · One perk slot freed.';
    if (s.logLine.includes('세이브 초기화')) return 'Save data reset to a fresh start.';
    if (s.logLine.includes('이어하기 복원')) return `Run restored · ${this.bossHint(this.getCurrentArchetype())}`;
    return `Turn ${s.turnNumber} · ${this.bossHint(this.getCurrentArchetype())}`;
  }

  constructor(root: HTMLElement, language: GameLanguage | null) {
    this.root = root;
    this.language = language;
    this.meta = loadGymMeta();
    const restored = this.restoreSavedRun();
    this.state = restored ?? this.createFreshRun(0);
    this.mountShell();
    this.bindKeyboard();
    // Global passive unlock so Android WebView AudioContext never stays muted!
    const unlockAudio = () => {
      sfx.unlock();
      bgm.unlockAndResume();
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio, { passive: true });
    document.addEventListener('visibilitychange', () => {
      bgm.setBackgroundPaused(document.hidden);
    });
    void this.initNativeShell();
    this.syncStageBgm(false);
    this.renderUI();
    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
    this.pendingResumeNotice = Boolean(restored);
    if (this.language) {
      this.showResumeNotice();
    } else {
      this.openLanguageDialog();
      if (Capacitor.isNativePlatform()) void this.recommendDeviceLanguage();
    }
  }

  private showResumeNotice(): void {
    if (!this.pendingResumeNotice) return;
    this.pendingResumeNotice = false;
    const { towerFloor, leagueId, roundIndex } = this.state;
    const league = this.language === 'en' ? ENGLISH_LEAGUES[leagueId] : LEAGUES[leagueId].shortLabel;
    const label = towerFloor !== null ? `${this.ui.tower} ${towerFloor}F` : `${league} R${roundIndex + 1}`;
    this.showToast(`💾 ${this.ui.restored} (${label})`);
  }

  private async recommendDeviceLanguage(): Promise<void> {
    try {
      const { value } = await Device.getLanguageTag();
      if (this.language || !this.languageDialog?.open || !value) return;
      this.recommendedLanguage = recommendLanguage([value]);
      this.updateLanguageRecommendation();
    } catch {
      // The browser recommendation is already available in the picker.
    }
  }

  private updateLanguageRecommendation(): void {
    const notice = this.languageDialog?.querySelector<HTMLElement>('#language-recommendation');
    if (!notice) return;
    notice.textContent = this.recommendedLanguage === 'ko' ? '기기 언어 추천 · 한국어' : 'Recommended for your device · English';
    notice.lang = this.recommendedLanguage;
    this.languageDialog?.querySelectorAll<HTMLButtonElement>('[data-app-language]').forEach(button => {
      button.classList.toggle('is-recommended', button.dataset.appLanguage === this.recommendedLanguage);
    });
  }

  private openLanguageDialog(): void {
    const dialog = this.languageDialog;
    if (!dialog || dialog.open) return;
    const first = this.language === null;
    const title = first ? '언어 선택 / Choose language' : `${this.ui.settings} · ${this.ui.language}`;
    dialog.innerHTML = `
      <h2 class="modal-title" id="language-title">${title}</h2>
      ${first ? '<p class="modal-sub" id="language-recommendation" aria-live="polite"></p>' : ''}
      <div class="language-choices">
        ${(['ko', 'en'] as const).map(language => `
          <button type="button" class="reward-btn" data-app-language="${language}" lang="${language}"${first ? '' : ` aria-pressed="${this.language === language}"`}>${LANGUAGE_LABELS[language]}</button>
        `).join('')}
      </div>
      <p class="modal-sub" id="language-save-status" role="status" hidden></p>
      ${first ? '' : `
        <button type="button" class="icon-btn" id="btn-privacy-policy">${this.t('개인정보처리방침', 'Privacy Policy')}</button>
        <button type="button" class="icon-btn" id="btn-close-language">${this.ui.close}</button>
      `}
    `;
    if (first) this.updateLanguageRecommendation();
    dialog.showModal();
  }

  private showPrivacyPolicy(dialog: HTMLDialogElement): void {
    const title = this.t('개인정보처리방침', 'Privacy Policy');
    dialog.innerHTML = `
      <h2 class="modal-title" id="language-title">${title}</h2>
      <iframe class="privacy-policy-frame" title="${title}" src="./privacy.html${this.language === 'en' ? '#en' : ''}"
        sandbox="allow-popups allow-popups-to-escape-sandbox"></iframe>
      <button type="button" class="icon-btn" id="btn-privacy-back">${this.t('설정으로 돌아가기', 'Back to Settings')}</button>
    `;
    dialog.querySelector<HTMLButtonElement>('#btn-privacy-back')?.focus();
  }

  private async chooseLanguage(language: GameLanguage): Promise<void> {
    const dialog = this.languageDialog;
    if (!dialog || this.savingLanguage) return;

    this.savingLanguage = true;
    const buttons = dialog.querySelectorAll<HTMLButtonElement>('button');
    buttons.forEach(button => { button.disabled = true; });
    const status = dialog.querySelector<HTMLElement>('#language-save-status');
    if (status) status.hidden = true;

    const saved = await saveAppLanguage(language);
    this.savingLanguage = false;
    buttons.forEach(button => { button.disabled = false; });

    if (!saved) {
      if (status) {
        status.textContent = this.language === null
          ? '언어를 저장하지 못했습니다. 다시 시도하세요. / Could not save language. Try again.'
          : this.t('언어를 저장하지 못했습니다. 다시 시도하세요.', 'Could not save language. Try again.');
        status.hidden = false;
      }
      return;
    }

    this.language = language;
    dialog.close();
    this.renderUI();
    this.showResumeNotice();
  }

  private persistCurrentRun(s = this.state, meta?: GymMetaState): boolean {
    const originOffer = s.towerFloor === ORIGIN_DUEL_FLOOR && s.mode === 'origin_offer';
    const retryPending = (s.mode === 'ko' || s.mode === 'ko_replay')
      && s.player.hp <= 0 && s.researchBossCheckpoint?.floor === s.towerFloor;
    if (!originOffer && !retryPending
      && (s.player.hp <= 0 || (s.mode !== 'perk' && (s.mode !== 'playing' || s.enemy.hp <= 0)))) return false;
    const snapshot: SavedRunSnapshot = {
      version: 1,
      leagueId: s.leagueId,
      towerFloor: s.towerFloor,
      activeMutators: [...s.activeMutators],
      roundIndex: s.roundIndex,
      turnNumber: s.turnNumber,
      player: cloneFighter(s.player),
      enemy: cloneFighter(s.enemy),
      enemySeenMoves: Array.from(s.enemyScout.seenMoves),
      enemyBonusReveals: s.enemyScout.bonusReveals,
      enemyLastPatternKey: s.enemyScout.lastPatternKey,
      enemyRecentPlayerMoves: [...s.enemyScout.recentPlayerMoves],
      enemyLastBarrageTurn: s.enemyScout.lastBarrageTurn,
      enemyStageAttempts: s.enemyScout.stageAttempts,
      enemyPlan: s.enemyPlan.map((b) => ({ ...b })),
      perks: [...s.perks],
      runAbsorbedRelics: [...s.runAbsorbedRelics],
      reviveUsedThisRun: s.reviveUsedThisRun,
      researchRun: s.researchRun,
      researchBossCheckpoint: s.researchBossCheckpoint,
      originDuel: s.towerFloor === ORIGIN_DUEL_FLOOR
        ? originOffer ? 'offer' : s.originSecondChanceUsed ? 'revived' : 'active'
        : undefined,
      pendingReward: s.mode === 'perk' ? {
        perkChoices: [...s.perkChoices], cornerChoice: s.cornerChoice, pendingSwapPerk: s.pendingSwapPerk,
        showAltar: s.showAltar, starterDraftRemaining: s.starterDraftRemaining, luckyJackpotText: s.luckyJackpotText,
        perkRerolledThisRound: s.perkRerolledThisRound, freeRerollsUsed: s.freeRerollsUsed,
      } : undefined,
      stats: { ...s.stats },
    };
    return meta ? saveGymMetaWithActiveRun(meta, snapshot) : saveActiveRun(snapshot);
  }

  private restoreSavedRun(): GameSession | null {
    const snap = loadActiveRun();
    if (!snap) return null;
    const reward = snap.pendingReward;
    try {
      const towerCfg = snap.towerFloor !== null
        ? getTowerFloorConfig(snap.towerFloor, snap.enemy.spriteId, Boolean(snap.researchRun))
        : null;
      const arch = towerCfg
        ? towerCfg.archetype
        : LEAGUES[snap.leagueId]?.enemies[snap.roundIndex];
      if (!arch) return null;
      const legacyFinale = snap.towerFloor === ORIGIN_DUEL_FLOOR && !snap.originDuel;
      const player = cloneFighter(snap.player);
      if (snap.towerFloor === ORIGIN_DUEL_FLOOR && snap.originDuel === 'revived') player.originMercyUsed = true;
      const enemy = legacyFinale ? createEnemy(arch) : cloneFighter(snap.enemy);
      if (arch.abyssFloor !== undefined) {
        enemy.abyssFloor = arch.abyssFloor;
        enemy.name = arch.name;
      }
      const relics = snap.researchBossCheckpoint?.relics ?? resolveActiveRelics(
        this.meta.equippedRelic,
        snap.runAbsorbedRelics ?? [],
        getEffectiveMaxActiveRelics(this.meta),
      );
      let checkpoint = snap.researchBossCheckpoint;
      if (!checkpoint && snap.researchRun && isResearchBossFloor(snap.towerFloor) && !reward) {
        // Older research saves can recover a clean boss start using the saved build.
        const entry = createPlayer(snap.perks);
        entry.maxHp = player.maxHp + (player.reaperMaxHpEroded ?? 0);
        entry.hp = player.hp;
        const boss = createEnemy(arch);
        applyRoundStartEffects(entry, boss, snap.activeMutators, relics, getEffectiveTranscendentLevels(this.meta));
        checkpoint = {
          floor: snap.towerFloor, player: entry, enemy: boss, perks: [...snap.perks], relics: [...relics], scoutOpening: false,
        };
      }
      const originOffer = snap.originDuel === 'offer' && snap.towerFloor === ORIGIN_DUEL_FLOOR;
      const scout: EnemyScoutState = {
        seenMoves: new Set(snap.enemySeenMoves ?? []),
        bonusReveals: snap.enemyBonusReveals ?? 0,
        lastPatternKey: snap.enemyLastPatternKey,
        recentPlayerMoves: snap.enemyRecentPlayerMoves ?? [],
        lastBarrageTurn: snap.enemyLastBarrageTurn,
        stageAttempts: snap.enemyStageAttempts ?? 1,
      };
      const turnNumber = legacyFinale ? 1 : snap.turnNumber;
      const enemyPlan = snap.enemyPlan.map((beat) => ({ ...beat }));
      if (enemy.finaleOpening === arch.id && enemyPlan.length > 0) {
        enemyPlan[0] = { move: 'finale_recover', hidden: false, scouted: false };
      }
      const replan = legacyFinale || (
        arch.id === 'alpha_omega' && enemy.alphaPhase === 2 && !revealAlphaChampionMove(enemyPlan)
      );
      return {
        leagueId: snap.leagueId,
        towerFloor: snap.towerFloor,
        researchRun: snap.researchRun,
        researchBossCheckpoint: checkpoint,
        towerArchetype: towerCfg ? towerCfg.archetype : null,
        activeMutators: snap.activeMutators ?? [],
        roundIndex: snap.roundIndex,
        turnNumber,
        player,
        enemy,
        enemyScout: scout,
        enemyPlan: replan
          ? planEnemyBeats(arch, enemy, player, turnNumber, Math.random, scout, snap.activeMutators ?? [])
          : enemyPlan,
        playerPlan: [],
        perks: [...(snap.perks ?? [])],
        relics,
        runAbsorbedRelics: [...(snap.runAbsorbedRelics ?? [])],
        perkChoices: [...(reward?.perkChoices ?? [])],
        cornerChoice: reward?.cornerChoice ?? 'heal',
        inspectedEnemyBeat: null,
        inspectedPerk: null,
        inspectedRelic: null,
        inspectedMutator: null,
        inspectedRealm: false,
        gymPopupRelic: null,
        gymTab: 'basic',
        starterDraftRemaining: reward?.starterDraftRemaining ?? 0,
        helpTab: 'basic',
        confirmWipeSave: false,
        luckyJackpotText: reward?.luckyJackpotText ?? null,
        roundHighlights: [],
        tournamentHighlights: [],
        replayReel: [],
        replayIndex: 0,
        replayStatusText: '',
        replayReturnTo: 'post_round',
        mode: originOffer ? 'origin_offer' : reward ? 'perk' : player.hp <= 0 && checkpoint ? 'ko' : 'playing',
        activeBeatIndex: -1,
        playbackTimeline: [],
        activeTimelineIdx: -1,
        logLine: `💾 이어하기 복원 · ${shortRoundTip(arch)}`,
        showHelp: false,
        showGym: false,
        showFusion: false,
        showLeagues: false,
        showTrueEnding: false,
        showAltar: reward?.showAltar ?? false,
        showOnboarding: false,
        toastText: null,
        pendingSwapPerk: reward?.pendingSwapPerk ?? null,
        lastClearReward: null,
        reviveUsedThisRun: Boolean(snap.reviveUsedThisRun),
        originSecondChanceUsed: snap.originDuel === 'revived',
        perkRerolledThisRound: reward?.perkRerolledThisRound ?? false,
        freeRerollsUsed: reward?.freeRerollsUsed ?? 0,
        completedRuns: 0,
        stats: snap.stats ?? { turns: 0, whiffsInduced: 0, countersLanded: 0 },
      };
    } catch {
      clearActiveRun();
      return null;
    }
  }

  private showToast(msg: string): void {
    this.state.toastText = msg;
    const el = this.root.querySelector<HTMLElement>('#native-toast');
    if (el) {
      el.textContent = msg;
      el.classList.add('show');
    }
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.state.toastText = null;
      const t = this.root.querySelector<HTMLElement>('#native-toast');
      if (t) t.classList.remove('show');
    }, 2000);
  }

  private async initNativeShell(): Promise<void> {
    await adService.init();
    if (!Capacitor.isNativePlatform()) return;
    try {
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.setBackgroundColor({ color: '#120c14' });
    } catch {
      // Ignore on unsupported devices
    }
    try {
      await CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          sfx.unlock();
          bgm.setBackgroundPaused(false);
          bgm.unlockAndResume();
        } else {
          this.persistCurrentRun();
          bgm.setBackgroundPaused(true);
        }
      });
    } catch {
      // Ignore if App plugin unavailable
    }
    try {
      await CapApp.addListener('backButton', () => {
        if (this.languageDialog?.open) {
          if (this.language && !this.savingLanguage) this.languageDialog.close();
          return;
        }
        const s = this.state;
        if (s.showOnboarding) {
          this.dismissOnboarding();
          return;
        }
        if (s.gymPopupRelic) {
          s.gymPopupRelic = null;
          this.renderModal();
          return;
        }
        if (s.showTrueEnding) {
          s.showTrueEnding = false;
          this.renderUI();
          return;
        }
        if (s.showHelp || s.showGym || s.showFusion || s.showLeagues) {
          s.showHelp = false;
          s.showGym = false;
          s.showFusion = false;
          s.showLeagues = false;
          s.confirmWipeSave = false;
          this.renderUI();
          return;
        }
        if (s.inspectedEnemyBeat !== null || s.inspectedPerk || s.inspectedRelic) {
          s.inspectedEnemyBeat = null;
          s.inspectedPerk = null;
          s.inspectedRelic = null;
          this.ringCanvas?.setRangePreview(null);
          this.renderUI();
          return;
        }
        if (s.mode === 'playing' && s.playerPlan.length > 0) {
          this.popMove();
          return;
        }
        const now = Date.now();
        if (now - this.lastBackPressMs < 2000) {
          void CapApp.exitApp();
        } else {
          this.lastBackPressMs = now;
          this.showToast(this.ui.backExit);
        }
      });
    } catch {
      // Ignore if App plugin unavailable
    }
  }

  private hasSeenOnboarding(): boolean {
    try {
      return typeof window !== 'undefined' && window.localStorage?.getItem('gunglove_onboarded_v1') === '1';
    } catch {
      return true;
    }
  }

  private dismissOnboarding(): void {
    try {
      window.localStorage?.setItem('gunglove_onboarded_v1', '1');
    } catch {
      // Ignore storage errors
    }
    sfx.unlock();
    bgm.unlockAndResume();
    sfx.playRoundBell();
    this.state.showOnboarding = false;
    this.renderUI();
  }

  private getCurrentEnemies(): EnemyArchetype[] {
    return LEAGUES[this.state.leagueId].enemies;
  }

  private getCurrentArchetype(): EnemyArchetype {
    if (this.state.towerFloor !== null && this.state.towerArchetype) {
      return this.state.towerArchetype;
    }
    return LEAGUES[this.state.leagueId].enemies[this.state.roundIndex];
  }

  private createFreshRun(completedRuns: number, leagueId: LeagueId = 'arena'): GameSession {
    const perks: PerkId[] = [];
    const runAbsorbedRelics: RelicId[] = [];
    const tl = getEffectiveTranscendentLevels(this.meta);
    const relics = resolveActiveRelics(
      this.meta.equippedRelic,
      runAbsorbedRelics,
      getEffectiveMaxActiveRelics(this.meta),
    );
    const player = createPlayer(perks);
    if (tl.iron_heart > 0) {
      player.maxHp += tl.iron_heart * 4;
      player.hp = player.maxHp;
    }
    const enemyArch = LEAGUES[leagueId].enemies[0];
    this.meta = recordBossEncounter(this.meta, enemyArch.id);
    saveGymMeta(this.meta);
    const enemy = createEnemy(enemyArch);
    applyRoundStartEffects(player, enemy, [], relics, tl);
    const enemyScout = createEnemyScoutState(this.meta.bossEncounters?.[enemyArch.id] ?? 1);
    const enemyPlan = planEnemyBeats(enemyArch, enemy, player, 1, Math.random, enemyScout);

    return {
      leagueId,
      towerFloor: null,
      towerArchetype: null,
      activeMutators: [],
      roundIndex: 0,
      turnNumber: 1,
      player,
      enemy,
      enemyScout,
      enemyPlan,
      playerPlan: [],
      perks,
      relics,
      runAbsorbedRelics,
      perkChoices: [],
      cornerChoice: 'heal',
      inspectedEnemyBeat: null,
      inspectedPerk: null,
      inspectedRelic: null,
      inspectedMutator: null,
      inspectedRealm: false,
      gymPopupRelic: null,
      gymTab: 'basic',
      starterDraftRemaining: 0,
      helpTab: 'basic',
      confirmWipeSave: false,
      luckyJackpotText: null,
      roundHighlights: [],
      tournamentHighlights: [],
      replayReel: [],
      replayIndex: 0,
      replayStatusText: '',
      replayReturnTo: 'post_round',
      mode: 'playing',
      activeBeatIndex: -1,
      playbackTimeline: [],
      activeTimelineIdx: -1,
      logLine: shortRoundTip(enemyArch),
      showHelp: false,
      showGym: false,
      showFusion: false,
      showLeagues: false,
      showTrueEnding: false,
      showAltar: false,
      showOnboarding: !this.hasSeenOnboarding(),
      toastText: null,
      pendingSwapPerk: null,
      lastClearReward: null,
      reviveUsedThisRun: false,
      originSecondChanceUsed: false,
      perkRerolledThisRound: false,
      freeRerollsUsed: 0,
      completedRuns,
      stats: { turns: 0, whiffsInduced: 0, countersLanded: 0 },
    };
  }

  private mountShell(): void {
    this.root.innerHTML = `
      <div class="phone-shell">
        <header class="top-bar">
          <div class="brand">
            <span class="brand-title">GUNGLOVE</span>
            <span class="round-pill" id="round-pill">R1/5</span>
          </div>
          <div class="top-actions">
            <button class="icon-btn gym-toggle-btn" id="btn-gym" title="트레이닝 체육관">🏆 0</button>
            <button class="icon-btn league-toggle-btn" id="btn-league" title="리그 전환">복싱 전설 ▶</button>
            <button class="icon-btn" id="btn-bgm" title="배경음악">${bgm.isEnabled() ? '🎵' : '🔇'}</button>
            <button class="icon-btn" id="btn-mute" title="소리">소리 ON</button>
            <button class="icon-btn" id="btn-help" title="규칙">규칙</button>
            <button type="button" class="icon-btn" id="btn-settings" aria-haspopup="dialog">⚙</button>
          </div>
        </header>

        <section class="vs-hud" id="hud-strip">
          <div class="side-hud player">
            <div class="f-meta">
              <span class="f-name" id="p-name" style="color:var(--cyan)"></span>
              <span class="f-hp-num" id="p-hp-num"></span>
            </div>
            <div class="hp-frame">
              <div class="hp-trail" id="p-hp-trail" style="width:100%"></div>
              <div class="hp-fill player" id="p-hp-fill" style="width:100%"></div>
            </div>
            <div class="ammo-rack" id="p-ammo"></div>
          </div>
          <div class="vs-emblem">VS</div>
          <div class="side-hud enemy">
            <div class="f-meta">
              <span class="f-name" id="e-name" style="color:#fb7185"></span>
              <span class="f-hp-num" id="e-hp-num"></span>
            </div>
            <div class="hp-frame">
              <div class="hp-trail" id="e-hp-trail" style="width:100%"></div>
              <div class="hp-fill enemy" id="e-hp-fill" style="width:100%"></div>
            </div>
            <div class="ammo-rack" id="e-ammo"></div>
          </div>
        </section>

        <section class="telegraph-box" id="telegraph-box"></section>

        <section class="ring-wrap">
          <canvas id="ring-canvas"></canvas>
        </section>

        <section class="log-banner" id="log-banner"></section>

        <section class="planner" id="planner"></section>

        <div id="modal-slot"></div>
        <dialog class="modal-card language-dialog" id="language-dialog" aria-labelledby="language-title"></dialog>
        <div class="native-toast" id="native-toast"></div>
      </div>
    `;

    this.languageDialog = this.root.querySelector<HTMLDialogElement>('#language-dialog');
    this.root.querySelector('#btn-settings')?.addEventListener('click', () => this.openLanguageDialog());
    this.languageDialog?.addEventListener('cancel', (event) => {
      if (!this.language || this.savingLanguage) event.preventDefault();
    });
    this.languageDialog?.addEventListener('click', (event) => {
      if (!(event.target instanceof Element) || this.savingLanguage) return;
      const dialog = this.languageDialog;
      if (dialog && event.target.closest('#btn-privacy-policy')) {
        this.showPrivacyPolicy(dialog);
        return;
      }
      if (dialog && event.target.closest('#btn-privacy-back')) {
        dialog.close();
        this.openLanguageDialog();
        return;
      }
      if (event.target.closest('#btn-close-language')) {
        this.languageDialog?.close();
        return;
      }
      const choice = event.target.closest<HTMLButtonElement>('[data-app-language]')?.dataset.appLanguage;
      if (choice !== 'ko' && choice !== 'en') return;
      void this.chooseLanguage(choice);
    });

    const canvas = this.root.querySelector<HTMLCanvasElement>('#ring-canvas');
    if (canvas) {
      this.ringCanvas = new RingCanvas(canvas);
      canvas.addEventListener('click', () => {
        if (this.state.inspectedEnemyBeat !== null || this.state.inspectedPerk !== null) {
          this.state.inspectedEnemyBeat = null;
          this.state.inspectedPerk = null;
          this.ringCanvas?.setRangePreview(null);
          this.renderUI();
        }
      });
    }

    this.root.querySelector('#btn-gym')?.addEventListener('click', () => {
      sfx.unlock();
      sfx.playClick();
      this.state.showHelp = false;
      this.state.showLeagues = false;
      this.state.showFusion = false;
      this.state.showGym = !this.state.showGym;
      this.renderUI();
    });

    this.root.querySelector('#btn-league')?.addEventListener('click', () => {
      sfx.unlock();
      sfx.playClick();
      this.state.showHelp = false;
      this.state.showGym = false;
      this.state.showFusion = false;
      this.state.showLeagues = !this.state.showLeagues;
      this.renderUI();
    });

    this.root.querySelector('#btn-bgm')?.addEventListener('click', () => {
      sfx.unlock();
      const nextOn = !bgm.isEnabled();
      bgm.setEnabled(nextOn);
      const btn = this.root.querySelector('#btn-bgm');
      if (btn) btn.textContent = nextOn ? '🎵' : '🔇';
      const track = bgm.getCurrentTrack();
      this.showToast(nextOn ? `🎵 ${this.ui.musicOn}${track ? ` · ${track.title}` : ''}` : `🔇 ${this.ui.musicOff}`);
    });

    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      sfx.muted = !sfx.muted;
      bgm.setMasterMuted(sfx.muted);
      const btn = this.root.querySelector('#btn-mute');
      if (btn) btn.textContent = `${this.ui.sound} ${sfx.muted ? 'OFF' : 'ON'}`;
    });

    this.root.querySelector('#btn-help')?.addEventListener('click', () => {
      sfx.unlock();
      sfx.playClick();
      this.state.showGym = false;
      this.state.showLeagues = false;
      this.state.showFusion = false;
      this.state.showHelp = !this.state.showHelp;
      this.renderUI();
    });
  }

  private bindKeyboard(): void {
    const keyMap: Record<string, MoveId> = {
      '1': 'jab',
      '2': 'cross',
      '3': 'upper',
      '4': 'hook',
      '5': 'step_in',
      '6': 'backstep',
      '7': 'slip',
    };

    window.addEventListener('keydown', (e) => {
      if (this.languageDialog?.open) return;
      if (
        this.state.showHelp ||
        this.state.showGym ||
        this.state.showFusion ||
        this.state.showLeagues
      ) {
        return;
      }
      if (this.state.mode === 'ko_replay' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        void this.finishKoReplay();
        return;
      }
      if (this.state.mode !== 'playing') return;
      if (keyMap[e.key]) {
        this.queueMove(keyMap[e.key]);
      } else if (e.key === 'Backspace') {
        this.popMove();
      } else if ((e.key === 'Enter' || e.key === ' ') && this.state.playerPlan.length === 3) {
        e.preventDefault();
        void this.executeTurn();
      }
    });
  }

  private applyEnemyBeatPreview(beatIndex: number | null): void {
    if (beatIndex === null) {
      this.ringCanvas?.setRangePreview(null);
      return;
    }
    const beat = this.state.enemyPlan[beatIndex];
    if (!beat || beat.hidden) {
      this.ringCanvas?.setRangePreview(null);
      return;
    }
    const shownMove =
      beat.isFeint && !beat.feintRevealed && beat.displayMove ? beat.displayMove : beat.move;
    const def = MOVES[shownMove];
    if (def.kind === 'attack' || def.advanceBefore > 0) {
      this.ringCanvas?.setRangePreview({
        side: 'enemy',
        minRange: def.minRange,
        maxRange: def.maxRange,
        advanceBefore: def.advanceBefore,
        accent: def.accent,
        label: def.name,
      });
    } else {
      this.ringCanvas?.setRangePreview(null);
    }
  }

  private toggleInspectEnemyBeat(idx: number): void {
    if (this.state.mode !== 'playing') return;
    sfx.unlock();
    sfx.playClick();
    this.state.inspectedPerk = null;
    this.state.inspectedEnemyBeat = this.state.inspectedEnemyBeat === idx ? null : idx;
    this.applyEnemyBeatPreview(this.state.inspectedEnemyBeat);
    this.renderUI();
  }

  private toggleInspectPerk(perkId: PerkId): void {
    if (this.state.mode !== 'playing') return;
    sfx.unlock();
    sfx.playClick();
    this.state.inspectedEnemyBeat = null;
    this.ringCanvas?.setRangePreview(null);
    this.state.inspectedPerk = this.state.inspectedPerk === perkId ? null : perkId;
    this.renderUI();
  }

  private queueMove(moveId: MoveId): void {
    if (this.state.mode !== 'playing') return;
    if (this.state.playerPlan.length >= 3) return;
    if (this.state.enemy.hackedMove === moveId || this.state.enemy.abyssLockedMove === moveId) {
      sfx.unlock();
      sfx.playClick();
      this.state.logLine = `🔒 이번 턴 [${MOVES[moveId].name}] 사용 불가 · 다른 기술로 대응하세요!`;
      this.renderUI();
      return;
    }
    if (
      !canAffordMoveAt(
        this.state.player.ammo,
        this.state.player.maxAmmo,
        this.state.playerPlan,
        moveId,
        this.state.enemyPlan,
        getEffectiveGymLevels(this.meta),
        Boolean(this.state.player.overdriveActive && (this.state.player.overdrive ?? 0) >= 100),
        this.getReadyPerkResearch(),
      )
    ) {
      return;
    }
    sfx.unlock();
    sfx.playClick();
    this.state.inspectedEnemyBeat = null;
    this.state.inspectedPerk = null;
    this.ringCanvas?.setRangePreview(null);
    this.state.playerPlan.push(moveId);
    this.renderUI();
  }

  private removeMoveAt(idx: number): void {
    if (this.state.mode !== 'playing') return;
    if (idx < 0 || idx >= this.state.playerPlan.length) return;
    sfx.playClick();
    this.state.playerPlan = this.state.playerPlan.slice(0, idx);
    this.renderUI();
  }

  private popMove(): void {
    if (this.state.mode !== 'playing' || this.state.playerPlan.length === 0) return;
    sfx.playClick();
    this.state.playerPlan.pop();
    this.renderUI();
  }

  private applyEventToSim(ev: BeatEvent, simPlayer: FighterState, simEnemy: FighterState): void {
    if (ev.actor === 'player') {
      simPlayer.pos = ev.actorPosAfter;
      simPlayer.hp = ev.actorHpAfter;
      simPlayer.ammo = ev.actorAmmoAfter;
      simEnemy.pos = ev.targetPosAfter;
      simEnemy.hp = ev.targetHpAfter;
      simEnemy.ammo = ev.targetAmmoAfter;
      if (ev.actorShieldAfter !== undefined) simPlayer.shield = ev.actorShieldAfter;
      if (ev.actorShieldReflectAfter !== undefined) simPlayer.shieldReflect = ev.actorShieldReflectAfter;
      if (ev.targetShieldAfter !== undefined) simEnemy.shield = ev.targetShieldAfter;
      if (ev.targetShieldReflectAfter !== undefined) simEnemy.shieldReflect = ev.targetShieldReflectAfter;
      if (ev.bonusTags.some((t) => t.startsWith('표식'))) {
        simEnemy.markStacks = Math.min(2, simEnemy.markStacks + 1);
      }
      if (ev.bonusTags.some((t) => t.includes('원-투'))) {
        simEnemy.markStacks = hasPerk(this.state.perks, 'quick_ricochet') ? 1 : 0;
      }
      if (ev.iaidoChargeAfter !== undefined) simEnemy.iaidoCharge = ev.iaidoChargeAfter;
      if (ev.deadshotAimAfter !== undefined) simEnemy.deadshotAim = ev.deadshotAimAfter;
      if (ev.spinUpAfter !== undefined) simEnemy.spinUp = ev.spinUpAfter;
      if (ev.overheatedAfter !== undefined) simEnemy.overheated = ev.overheatedAfter;
      if (ev.cloneStacksAfter !== undefined) simEnemy.cloneStacks = ev.cloneStacksAfter;
      if (ev.kageWeaknessAfter !== undefined) simEnemy.kageWeakness = ev.kageWeaknessAfter;
      if (ev.shockTilesAfter !== undefined) simEnemy.shockTiles = [...ev.shockTilesAfter];
      if (ev.bombTilesAfter !== undefined) simEnemy.bombTiles = [...ev.bombTilesAfter];
      if (ev.airborneAfter !== undefined) simEnemy.airborne = ev.airborneAfter;
      if (ev.omegaProtocolAfter !== undefined) simEnemy.omegaProtocol = ev.omegaProtocolAfter;
      if (ev.reaperDoomAfter !== undefined) simEnemy.reaperDoom = ev.reaperDoomAfter;
      if (ev.reaperTilesAfter !== undefined) simEnemy.reaperTiles = [...ev.reaperTilesAfter];
      if (ev.musashiStanceAfter !== undefined) simEnemy.musashiStance = ev.musashiStanceAfter;
      if (ev.chronosEchoTilesAfter !== undefined) simEnemy.chronosEchoTiles = [...ev.chronosEchoTilesAfter];
      if (ev.chronosPhaseAfter !== undefined) simEnemy.chronosPhase = ev.chronosPhaseAfter;
      if (ev.overdriveAfter !== undefined) simPlayer.overdrive = ev.overdriveAfter;
      if (ev.stealthGlitchTilesAfter !== undefined) simEnemy.stealthGlitchTiles = [...ev.stealthGlitchTilesAfter];
      if (ev.cylinderChamberAfter !== undefined) simEnemy.cylinderChamber = ev.cylinderChamberAfter;
      if (ev.solarHeatAfter !== undefined) simPlayer.solarHeat = ev.solarHeatAfter;
      if (ev.rangeInvertedAfter !== undefined) simEnemy.rangeInverted = ev.rangeInvertedAfter;
      if (ev.bonusTags.some((t) => t.includes('금강불괴'))) simEnemy.goldenBodyReady = false;
    } else {
      simEnemy.pos = ev.actorPosAfter;
      simEnemy.hp = ev.actorHpAfter;
      simEnemy.ammo = ev.actorAmmoAfter;
      simPlayer.pos = ev.targetPosAfter;
      simPlayer.hp = ev.targetHpAfter;
      simPlayer.ammo = ev.targetAmmoAfter;
      if (ev.actorShieldAfter !== undefined) simEnemy.shield = ev.actorShieldAfter;
      if (ev.actorShieldReflectAfter !== undefined) simEnemy.shieldReflect = ev.actorShieldReflectAfter;
      if (ev.targetShieldAfter !== undefined) simPlayer.shield = ev.targetShieldAfter;
      if (ev.targetShieldReflectAfter !== undefined) simPlayer.shieldReflect = ev.targetShieldReflectAfter;
      if (ev.bonusTags.some((t) => t.startsWith('표식'))) {
        simPlayer.markStacks = Math.min(2, simPlayer.markStacks + 1);
      }
      if (ev.bonusTags.some((t) => t.includes('표식 정화'))) {
        simPlayer.markStacks = Math.max(0, simPlayer.markStacks - 1);
      }
      if (ev.bonusTags.some((t) => t.includes('원-투') || t.includes('그림자 암살'))) {
        simPlayer.markStacks = 0;
      }
      if (ev.iaidoChargeAfter !== undefined) simEnemy.iaidoCharge = ev.iaidoChargeAfter;
      if (ev.deadshotAimAfter !== undefined) simEnemy.deadshotAim = ev.deadshotAimAfter;
      if (ev.spinUpAfter !== undefined) simEnemy.spinUp = ev.spinUpAfter;
      if (ev.overheatedAfter !== undefined) simEnemy.overheated = ev.overheatedAfter;
      if (ev.cloneStacksAfter !== undefined) simEnemy.cloneStacks = ev.cloneStacksAfter;
      if (ev.kageWeaknessAfter !== undefined) simEnemy.kageWeakness = ev.kageWeaknessAfter;
      if (ev.shockTilesAfter !== undefined) simEnemy.shockTiles = [...ev.shockTilesAfter];
      if (ev.bombTilesAfter !== undefined) simEnemy.bombTiles = [...ev.bombTilesAfter];
      if (ev.airborneAfter !== undefined) simEnemy.airborne = ev.airborneAfter;
      if (ev.omegaProtocolAfter !== undefined) simEnemy.omegaProtocol = ev.omegaProtocolAfter;
      if (ev.reaperDoomAfter !== undefined) simEnemy.reaperDoom = ev.reaperDoomAfter;
      if (ev.reaperTilesAfter !== undefined) simEnemy.reaperTiles = [...ev.reaperTilesAfter];
      if (ev.musashiStanceAfter !== undefined) simEnemy.musashiStance = ev.musashiStanceAfter;
      if (ev.chronosEchoTilesAfter !== undefined) simEnemy.chronosEchoTiles = [...ev.chronosEchoTilesAfter];
      if (ev.chronosPhaseAfter !== undefined) simEnemy.chronosPhase = ev.chronosPhaseAfter;
      if (ev.overdriveAfter !== undefined) simPlayer.overdrive = ev.overdriveAfter;
      if (ev.stealthGlitchTilesAfter !== undefined) simEnemy.stealthGlitchTiles = [...ev.stealthGlitchTilesAfter];
      if (ev.cylinderChamberAfter !== undefined) simEnemy.cylinderChamber = ev.cylinderChamberAfter;
      if (ev.solarHeatAfter !== undefined) simPlayer.solarHeat = ev.solarHeatAfter;
      if (ev.rangeInvertedAfter !== undefined) simEnemy.rangeInverted = ev.rangeInvertedAfter;
      if (ev.type === 'phase_shift') {
        simEnemy.enraged = true;
        if (ev.isLubuSoulRebirth) simEnemy.lubuRevived = true;
      }
    }
  }

  private getReadyPerkResearch() {
    const s = this.state;
    return getAvailablePerkResearch(this.meta.pureMode ? undefined : s.researchRun, s.perks, s.player.usedPerkResearch);
  }

  private async executeTurn(): Promise<void> {
    if (this.state.mode !== 'playing' || this.state.playerPlan.length !== 3) return;
    sfx.unlock();
    this.state.mode = 'resolving';
    this.state.inspectedEnemyBeat = null;
    this.state.inspectedPerk = null;
    this.state.stats.turns += 1;
    this.ringCanvas?.setRangePreview(null);

    const turnPrePlayer = cloneFighter(this.state.player);
    const turnPreEnemy = cloneFighter(this.state.enemy);
    const preEnemyPlan = this.state.enemyPlan.map((b) => ({ ...b }));
    const enemyMoves = preEnemyPlan.map((b) => b.move);
    const enemyFeintFlags = preEnemyPlan.map((b) => Boolean(b.isFeint));

    const result = resolveExchange(
      this.state.player,
      this.state.enemy,
      this.state.playerPlan,
      enemyMoves,
      this.state.perks,
      enemyFeintFlags,
      Math.random,
      getEffectiveGymLevels(this.meta),
      this.state.relics,
      this.state.activeMutators,
      this.state.towerFloor,
      getEffectiveTranscendentLevels(this.meta),
      this.getReadyPerkResearch(),
    );

    // Build exact 6-slot playback order (2 actions per beat, ordered by actual turn execution!)
    const timeline: PlaybackSlot[] = [];
    for (let bIdx = 0; bIdx < 3; bIdx++) {
      const beatOrder: Side[] = [];
      for (const ev of result.events) {
        if (ev.beatIndex !== bIdx) continue;
        if (ev.type === 'ko' || ev.type === 'phase_shift' || ev.type === 'slip_whiff') continue;
        if (!beatOrder.includes(ev.actor)) beatOrder.push(ev.actor);
      }
      const executedActors = new Set(beatOrder);
      if (beatOrder.length === 0) {
        beatOrder.push('player', 'enemy');
      } else if (beatOrder.length === 1) {
        beatOrder.push(beatOrder[0] === 'player' ? 'enemy' : 'player');
      }

      for (const actor of beatOrder) {
        const isSkipped = !executedActors.has(actor);
        if (actor === 'player') {
          const mv = this.state.playerPlan[bIdx] ?? 'jab';
          timeline.push({
            beatIndex: bIdx,
            actor: 'player',
            move: mv,
            displayMove: mv,
            isFeint: false,
            revealed: true,
            outcome: isSkipped ? 'skipped' : 'pending',
          });
        } else {
          const planBeat = preEnemyPlan[bIdx];
          const actualMv = planBeat?.move ?? 'jab';
          const isFeint = Boolean(planBeat?.isFeint);
          const displayMv =
            isFeint && !planBeat?.feintRevealed && planBeat?.displayMove
              ? planBeat.displayMove
              : actualMv;
          timeline.push({
            beatIndex: bIdx,
            actor: 'enemy',
            move: actualMv,
            displayMove: displayMv,
            isFeint,
            revealed: !isFeint || Boolean(planBeat?.feintRevealed),
            outcome: isSkipped ? 'skipped' : 'pending',
          });
        }
      }
    }
    this.state.playbackTimeline = timeline;
    this.state.activeTimelineIdx = -1;
    this.state.enemyPlan = preEnemyPlan.map((b) => ({
      ...b,
      hidden: false,
      feintRevealed: true,
    }));
    // Brief pre-read beat so the player can scan the 6-slot turn order before B1 fires!
    const quote = this.state.towerFloor === ORIGIN_DUEL_FLOOR
      ? (this.language === 'en' ? ENGLISH_ORIGIN_DIALOGUE[this.state.turnNumber] : getOriginDuelDialogue(this.state.turnNumber))
      : undefined;
    if (quote) {
      this.state.logLine = `${this.fighterLabel(this.state.enemy)} · ${quote}`;
      this.ringCanvas?.showOriginDialogue(quote);
    }
    this.renderUI();
    await this.sleep(quote ? 1350 : 260);

    const simPlayer = cloneFighter(turnPrePlayer);
    if (hasPerk(this.state.perks, 'aegis_reflector')) {
      simPlayer.shield = Math.min(3, simPlayer.shield + 2);
      simPlayer.shieldReflect = true;
    } else if (hasPerk(this.state.perks, 'iron_gloves')) {
      simPlayer.shield = Math.min(2, simPlayer.shield + 1);
    }
    const simEnemy = cloneFighter(turnPreEnemy);
    if (this.state.activeMutators.includes('mut_shield')) {
      simEnemy.shield = Math.min(3, simEnemy.shield + 1);
    }
    let turnEvades = 0;
    let turnShieldBreaks = 0;
    let prevSlotIdx = -1;

    for (let idx = 0; idx < result.events.length; idx++) {
      const ev = result.events[idx];
      const nextEv = result.events[idx + 1];
      const isFatalBlow = ev.type !== 'ko' && nextEv?.type === 'ko';

      this.state.activeBeatIndex = ev.beatIndex;
      const matchedSlotIdx = timeline.findIndex(
        (sl) => sl.beatIndex === ev.beatIndex && sl.actor === ev.actor,
      );
      if (matchedSlotIdx >= 0 && ev.type !== 'ko' && ev.type !== 'phase_shift') {
        if (prevSlotIdx >= 0 && prevSlotIdx !== matchedSlotIdx && timeline[prevSlotIdx].outcome === 'active') {
          timeline[prevSlotIdx].outcome = 'done';
        }
        this.state.activeTimelineIdx = matchedSlotIdx;
        timeline[matchedSlotIdx].outcome = 'active';
        if (ev.actor === 'enemy' && timeline[matchedSlotIdx].isFeint) {
          timeline[matchedSlotIdx].revealed = true;
        }
        prevSlotIdx = matchedSlotIdx;
      }
      this.renderUI();

      if (
        !isFatalBlow &&
        (ev.type === 'attack_hit' ||
          ev.type === 'attack_whiff' ||
          ev.type === 'attack_dodged' ||
          ev.type === 'wall_slam' ||
          ev.type === 'guard_break')
      ) {
        const targetMarked =
          ev.actor === 'player' ? simEnemy.markStacks > 0 : simPlayer.markStacks > 0;
        if (ev.move === 'cross' || ev.move === 'upper' || ev.move === 'iaido_cleave') {
          this.ringCanvas?.playWindup(ev.actor, ev.move, targetMarked);
          sfx.playWindup(ev.move, targetMarked);
          const isQuickDraw =
            ev.actor === 'player' &&
            ev.move === 'cross' &&
            targetMarked &&
            hasPerk(this.state.perks, 'quick_draw');
          await this.sleep(isQuickDraw ? 120 : targetMarked && ev.move === 'cross' ? 250 : 210);
        } else {
          this.ringCanvas?.playWindup(ev.actor, ev.move, targetMarked);
          await this.sleep(135);
        }
      } else if (
        !isFatalBlow &&
        ev.type !== 'ko' &&
        ev.type !== 'phase_shift' &&
        ev.type !== 'slip_whiff'
      ) {
        // Short visual lead-in so non-attack footwork/guard/slip boxes clearly light up before acting
        await this.sleep(120);
      }

      this.lastCombatEvent = ev;
      this.state.logLine = ev.summary;
      this.applyEventToSim(ev, simPlayer, simEnemy);

      if (ev.actor === 'enemy') {
        this.state.enemyScout.seenMoves.add(ev.move);
        if (ev.type === 'attack_whiff' || ev.type === 'attack_dodged') {
          this.state.stats.whiffsInduced += 1;
          turnEvades += 1;
        }
      }
      if (ev.actor === 'player' && ev.bonusTags.some((t) => t.startsWith('COUNTER'))) {
        this.state.stats.countersLanded += 1;
      }
      if (ev.actor === 'player' && ev.type === 'guard_break') {
        turnShieldBreaks += 1;
      }

      this.state.player = cloneFighter(simPlayer);
      this.state.enemy = cloneFighter(simEnemy);
      this.ringCanvas?.playBeatEvent(ev, simPlayer, simEnemy, {
        isFatalBlow,
        playerPerks: this.state.perks,
      });
      if (ev.type === 'ko' || isFatalBlow) {
        bgm.duck(0.16, 2.2);
      } else if (ev.type === 'phase_shift') {
        bgm.setIntensity(2);
      }
      if (!isFatalBlow) sfx.playEvent(ev);
      this.renderUI();

      // Seamless jump straight into 4-act KO choreography without firing in place first!
      if (isFatalBlow) continue;

      const pauseMs =
        ev.type === 'ko'
          ? ev.move === 'upper' ||
            ev.move === 'iaido_cleave' ||
            ev.move === 'peekaboo_upper' ||
            ev.move === 'wrecking_upper'
            ? 2800
            : 2450
          : ev.type === 'phase_shift'
            ? ev.isLubuSoulRebirth
              ? 1950
              : 1100
            : ev.cutInText
              ? 1150
              : ev.type === 'attack_dodged'
                ? 820
                : ev.type === 'wall_slam' || ev.type === 'guard_break' || ev.damage >= 6
                  ? 780
                  : ev.wasFeint
                    ? 760
                    : 620;
      await this.sleep(pauseMs);

      // Stamp finished outcome onto the active 6-slot timeline box
      if (
        prevSlotIdx >= 0 &&
        ev.type !== 'ko' &&
        ev.type !== 'phase_shift' &&
        ev.type !== 'slip_whiff' &&
        timeline[prevSlotIdx]
      ) {
        timeline[prevSlotIdx].outcome =
          ev.type === 'attack_hit' || ev.type === 'wall_slam' || ev.type === 'guard_break'
            ? 'hit'
            : ev.type === 'attack_dodged'
              ? 'dodge'
              : ev.type === 'attack_whiff' ||
                  ev.type === 'no_ammo' ||
                  ev.type === 'iaido_broken' ||
                  ev.type === 'barrage_broken'
                ? 'whiff'
                : 'done';
      }
    }

    if (!result.winner) {
      this.state.activeTimelineIdx = -1;
      this.renderUI();
      await this.sleep(240);
    }

    // Record player's 3-beat plan for adaptive enemy AI + grant scout reveals on dodges/whiffs/shield shatters!
    recordPlayerTurnForScout(this.state.enemyScout, this.state.playerPlan);
    this.state.enemyScout.bonusReveals = Math.min(2, turnEvades + turnShieldBreaks);

    this.state.player = result.player;
    this.state.enemy = result.enemy;
    this.state.activeBeatIndex = -1;
    this.state.activeTimelineIdx = -1;
    this.state.playbackTimeline = [];
    this.state.playerPlan = [];

    if (result.winner && this.state.towerFloor === ORIGIN_DUEL_FLOOR) {
      if (result.winner === 'player') {
        this.completeOriginDuel();
      } else if (this.state.originSecondChanceUsed) {
        this.declineOriginOffer();
      } else {
        this.state.mode = 'origin_offer';
        this.state.logLine = `${ORIGIN_DUEL_NAME} · ${ORIGIN_DUEL_OFFER}`;
        this.persistCurrentRun();
        this.ringCanvas?.showOriginDialogue(this.t(ORIGIN_DUEL_OFFER, ENGLISH_ORIGIN_OFFER));
        this.renderUI();
      }
      return;
    }

    const archNow = this.getCurrentArchetype();
    const turnRec: TurnRecord = {
      roundIndex: this.state.towerFloor !== null ? this.state.towerFloor - 1 : this.state.roundIndex,
      enemyName: archNow.name,
      turnNumber: this.state.turnNumber,
      prePlayer: turnPrePlayer,
      preEnemy: turnPreEnemy,
      result,
    };

    if (result.winner) {
      const reel = buildRoundHighlightReel(this.state.roundHighlights, turnRec);
      if (result.winner === 'player') {
        const bestNonKo = reel.find((c) => !c.isKo);
        const koClip = reel[reel.length - 1];
        if (bestNonKo) this.state.tournamentHighlights.push(bestNonKo);
        if (koClip) this.state.tournamentHighlights.push(koClip);
      }

      this.state.replayReel = reel;
      this.state.replayIndex = 0;
      this.state.replayReturnTo = 'post_round';
      this.state.mode = 'ko_replay';
      this.state.logLine =
        result.winner === 'player'
          ? reel.length > 1
            ? `하이라이트 ${reel.length}장면 재생 중! (탭으로 장면 선택)`
            : 'K.O. 슬로모션 리플레이 재생 중!'
          : '다운 리플레이 재생 중!';
      if (result.winner === 'enemy' && this.state.researchBossCheckpoint) this.persistCurrentRun();
      this.renderUI();
      void this.runHighlightReel(0, true);
      return;
    }

    // Record noteworthy non-KO play for end-of-round highlight reel!
    const highlight = evaluateTurnHighlight(turnRec);
    if (highlight) {
      this.state.roundHighlights.push(highlight);
    }

    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, false);
    this.state.turnNumber += 1;
    const arch = this.getCurrentArchetype();
    this.state.enemyPlan = planEnemyBeats(
      arch,
      this.state.enemy,
      this.state.player,
      this.state.turnNumber,
      Math.random,
      this.state.enemyScout,
      this.state.activeMutators,
    );
    const newlyScouted = this.state.enemyPlan.filter((b) => b.scouted).length;
    this.state.mode = 'playing';
    this.state.logLine =
      newlyScouted > 0
        ? `턴 ${this.state.turnNumber} · 회피·파쇄 간파로 적 정보 ${newlyScouted}칸 추가 공개!`
        : `턴 ${this.state.turnNumber} · ${shortRoundTip(arch)}`;
    this.syncStageBgm(false);
    this.persistCurrentRun();
    this.renderUI();
  }

  private async runHighlightReel(startIndex: number, autoAdvance: boolean): Promise<void> {
    const token = ++this.replayToken;
    const reel = this.state.replayReel;
    if (reel.length === 0) return;

    const endIndex = autoAdvance ? reel.length - 1 : startIndex;
    for (let cIdx = startIndex; cIdx <= endIndex; cIdx++) {
      if (token !== this.replayToken || this.state.mode !== 'ko_replay') return;
      const clip = reel[cIdx];
      this.state.replayIndex = cIdx;
      const prefix =
        this.state.replayReturnTo === 'victory'
          ? `BEST ${cIdx + 1}/${reel.length}`
          : clip.isKo
            ? `FINAL K.O. ${cIdx + 1}/${reel.length}`
            : `HIGHLIGHT ${cIdx + 1}/${reel.length}`;
      this.state.replayStatusText = `${prefix} · ${clip.badge}`;
      this.ringCanvas?.setReplayBadge(
        `${prefix} · ${clip.badge}`,
        clip.isKo ? 'SLOW-MO' : 'HIGHLIGHT',
      );
      this.ringCanvas?.resetForReplay(clip.prePlayer, clip.preEnemy);

      const simPlayer = cloneFighter(clip.prePlayer);
      const simEnemy = cloneFighter(clip.preEnemy);
      this.state.player = cloneFighter(simPlayer);
      this.state.enemy = cloneFighter(simEnemy);
      this.renderUI();

      await this.sleep(340);
      if (token !== this.replayToken || this.state.mode !== 'ko_replay') return;

      for (let eIdx = 0; eIdx < clip.events.length; eIdx++) {
        if (token !== this.replayToken || this.state.mode !== 'ko_replay') return;
        const ev = clip.events[eIdx];
        const nextEv = clip.events[eIdx + 1];
        const isFatalBlow = ev.type !== 'ko' && nextEv?.type === 'ko';

        if (
          !isFatalBlow &&
          (ev.type === 'attack_hit' ||
            ev.type === 'attack_whiff' ||
            ev.type === 'attack_dodged' ||
            ev.type === 'wall_slam' ||
            ev.type === 'guard_break')
        ) {
          const targetMarked =
            ev.actor === 'player' ? simEnemy.markStacks > 0 : simPlayer.markStacks > 0;
          this.ringCanvas?.playWindup(ev.actor, ev.move, targetMarked);
          if (ev.move === 'cross' || ev.move === 'upper') {
            sfx.playWindup(ev.move, targetMarked);
          }
          await this.sleep(95);
          if (token !== this.replayToken || this.state.mode !== 'ko_replay') return;
        }

        this.applyEventToSim(ev, simPlayer, simEnemy);
        this.state.player = cloneFighter(simPlayer);
        this.state.enemy = cloneFighter(simEnemy);
        this.ringCanvas?.playBeatEvent(ev, simPlayer, simEnemy, {
          isFatalBlow,
          highlightSlowMo: !clip.isKo,
          playerPerks: this.state.perks,
        });
        if (ev.type === 'ko' || isFatalBlow) {
        bgm.duck(0.16, 2.2);
      } else if (ev.type === 'phase_shift') {
        bgm.setIntensity(2);
      }
      if (!isFatalBlow) sfx.playEvent(ev);
        this.renderUI();

        if (isFatalBlow) continue;

        const pauseMs =
          ev.type === 'ko'
            ? ev.move === 'upper' || ev.move === 'iaido_cleave'
              ? 2850
              : 2450
            : ev.type === 'attack_dodged'
              ? 560
              : ev.type === 'wall_slam' || ev.type === 'guard_break' || ev.damage >= 6
                ? 540
                : 340;
        await this.sleep(pauseMs);
      }

      if (cIdx < endIndex) {
        await this.sleep(420);
      }
    }

    if (token === this.replayToken && this.state.mode === 'ko_replay') {
      this.state.replayStatusText = '재생 완료 (탭하여 다시 보기)';
      this.ringCanvas?.setReplayBadge('REPLAY COMPLETE', 'DONE');
      this.renderUI();
    }
  }

  private async finishKoReplay(): Promise<void> {
    const reel = this.state.replayReel;
    const lastClip = reel[reel.length - 1];
    this.replayToken++;
    this.ringCanvas?.setReplayBadge(null);
    sfx.playClick();

    if (this.state.replayReturnTo === 'victory') {
      this.state.mode = 'victory';
      this.state.logLine = '챔피언 등극! 이종 격투장 5명의 전설을 모두 K.O. 시켰습니다!';
      this.renderUI();
      return;
    }

    const winner = lastClip?.winner ?? null;
    const currentEnemies = this.getCurrentEnemies();
    if (winner === 'player') {
      if (this.state.towerFloor !== null) {
        const clearedFloor = this.state.towerFloor;
        this.state.researchBossCheckpoint = undefined;
        const bossRelic = getTowerBossRelic(clearedFloor);
        const researchRun = Boolean(this.state.researchRun);
        const towerProg = recordTowerProgress(this.meta, clearedFloor, bossRelic, researchRun);
        this.meta = towerProg.nextMeta;
        const earnedPt = towerProg.earnedPt;
        if (!researchRun) saveGymMeta(this.meta);
        if (bossRelic && !this.state.runAbsorbedRelics.includes(bossRelic)) {
          const maxRelicCap = getEffectiveMaxActiveRelics(this.meta);
          const prevActiveCount = this.state.relics.length;
          this.state.runAbsorbedRelics.push(bossRelic);
          this.state.relics = resolveActiveRelics(
            this.meta.equippedRelic,
            this.state.runAbsorbedRelics,
            maxRelicCap,
          );
          if (prevActiveCount >= maxRelicCap) {
            const overflowHeal = calcScaledHeal(this.state.player.maxHp, 0.25, 6);
            this.state.player.hp = Math.min(this.state.player.maxHp, this.state.player.hp + overflowHeal);
            this.meta = {
              ...this.meta,
              points: this.meta.points + 1,
              totalEarned: this.meta.totalEarned + 1,
            };
            if (!researchRun) saveGymMeta(this.meta);
            this.showToast(
        this.t(
          `✨ 유물 ${maxRelicCap}슬롯 공명 교체! 초과 보너스 HP +${overflowHeal} · 🏆 +1 PT!`,
          `✨ ${maxRelicCap}-slot Relic Resonance swap! Overflow bonus: +${overflowHeal} HP · 🏆 +1 PT!`,
        ),
      );
          }
        }
        if (clearedFloor === 100) {
          clearActiveRun();
          this.state.completedRuns += 1;
          this.state.lastClearReward = { earned: earnedPt, isFirstClear: earnedPt !== 3, unlockedRelic: bossRelic };
          this.state.mode = 'victory';
          this.state.logLine = `👑 초월의 탑 100층 완전 정복!! 🏆 +${earnedPt} PT · 초월 체육관 & 101F 🏴‍☠️ 심연의 해적선 해금!!`;
          bgm.duck(0.18, 1.6);
          sfx.playVictoryFanfare();
          await adService.maybeShowInterstitial(this.state.completedRuns);
        } else if (clearedFloor % 10 === 5) {
          this.state.showAltar = true;
          this.state.mode = 'perk';
          this.state.perkChoices = pickRandomPerks(this.state.perks, 3);
          this.state.cornerChoice = 'heal';
          this.state.perkRerolledThisRound = false;
          this.state.freeRerollsUsed = 0;
          this.state.logLine = `⛩️ ${clearedFloor}F 비밀의 제단 발견! 피의 거래로 신화 결합 재료를 노려보세요!`;
        } else {
          this.state.perkChoices = pickRandomPerks(this.state.perks, 3);
          this.state.cornerChoice = 'heal';
          this.state.perkRerolledThisRound = false;
          this.state.freeRerollsUsed = 0;
          const bossMsg =
            earnedPt > 0
              ? `👑 ${clearedFloor}F 수문장 보스 격파!! 🏆 +${earnedPt} PT${bossRelic ? ` · ${RELICS[bossRelic].icon} ${this.relicCopy(bossRelic).name} 해금!` : ''}`
              : null;
          this.state.luckyJackpotText = bossMsg;
          this.state.mode = 'perk';
          this.state.logLine = bossMsg ?? `${clearedFloor}F 클리어! 다음 층(${clearedFloor + 1}F) 정비 & 탄종 개조`;
        }
      } else if (this.state.roundIndex >= currentEnemies.length - 1) {
        clearActiveRun();
        this.state.completedRuns += 1;
        const reward = awardLeagueClearPoints(this.meta, this.state.leagueId);
        this.meta = reward.nextMeta;
        saveGymMeta(this.meta);
        const leagueRelic = getRelicForLeague(this.state.leagueId);
        this.state.relics = resolveActiveRelics(
          this.meta.equippedRelic,
          this.state.runAbsorbedRelics,
        );
        this.state.lastClearReward = {
          earned: reward.earned,
          isFirstClear: reward.isFirstClear,
          unlockedRelic: reward.unlockedRelic,
        };
        this.state.mode = 'victory';
        this.state.logLine = `${LEAGUES[this.state.leagueId].name} 제패! 🏆 +${reward.earned} PT · ${RELICS[leagueRelic].icon} ${this.relicCopy(leagueRelic).name} 흡수!`;
        bgm.duck(0.18, 1.6);
        sfx.playVictoryFanfare();
        await adService.maybeShowInterstitial(this.state.completedRuns);
      } else {
        this.state.perkChoices = pickRandomPerks(this.state.perks, 3);
        this.state.cornerChoice = 'heal';
        this.state.perkRerolledThisRound = false;
        // 10% Round Clear Lucky Jackpot (+1 PT & +4 bonus heal!)
        if (Math.random() < 0.1) {
          this.meta = {
            ...this.meta,
            points: this.meta.points + 1,
            totalEarned: this.meta.totalEarned + 1,
          };
          saveGymMeta(this.meta);
          const jackpotHeal = calcScaledHeal(
            this.state.player.maxHp + (this.state.player.reaperMaxHpEroded ?? 0),
            0.15,
            4,
          );
          this.state.luckyJackpotText = this.t(
        `🎰 럭키 잭팟 발동!! 보너스 🏆 +1 PT & 추가 HP +${jackpotHeal}(15%) 회복!`,
        `🎰 Lucky Jackpot! Bonus 🏆 +1 PT & extra +${jackpotHeal} HP (15%) recovered!`,
      );
        } else {
          this.state.luckyJackpotText = null;
        }
        this.state.mode = 'perk';
        this.state.logLine = this.state.luckyJackpotText ?? '승리! 코너맨 정비 & 탄종 개조를 고르세요.';
      }
    } else {
      if (!this.state.researchBossCheckpoint) clearActiveRun();
      this.state.mode = 'ko';
      if (this.state.researchBossCheckpoint) this.state.player.hp = 0;
      this.state.logLine = '다운! 다시 일어나거나 새 경기를 시작하세요.';
    }
    this.persistCurrentRun(this.state, this.state.researchRun ? this.meta : undefined);
    this.renderUI();
  }

  private openTournamentBestReel(): void {
    const best = buildTournamentBestReel(this.state.tournamentHighlights);
    if (best.length === 0) return;
    sfx.unlock();
    sfx.playClick();
    this.state.replayReel = best;
    this.state.replayIndex = 0;
    this.state.replayReturnTo = 'victory';
    this.state.mode = 'ko_replay';
    this.state.logLine = `토너먼트 베스트 ${best.length}장면 재생 중!`;
    this.renderUI();
    void this.runHighlightReel(0, true);
  }

  private advanceRoundWithPerks(): void {
    this.state.pendingSwapPerk = null;
    this.state.showAltar = false;
    this.state.turnNumber = 1;
    this.state.roundHighlights = [];
    this.state.inspectedEnemyBeat = null;
    this.state.inspectedPerk = null;

    let arch: EnemyArchetype;
    let nextMutators: MutatorId[] = [];
    if (this.state.towerFloor !== null) {
      this.state.towerFloor = Math.min(MAX_PLAYABLE_TOWER_FLOOR, this.state.towerFloor + 1);
      if (this.state.towerFloor === ORIGIN_DUEL_FLOOR) this.state.originSecondChanceUsed = false;
      const cfg = getTowerFloorConfig(this.state.towerFloor, undefined, Boolean(this.state.researchRun));
      arch = cfg.archetype;
      nextMutators = cfg.mutators;
      this.state.towerArchetype = arch;
      this.state.activeMutators = nextMutators;
    } else {
      this.state.roundIndex += 1;
      arch = this.getCurrentEnemies()[this.state.roundIndex];
      this.state.activeMutators = [];
    }

    const tl = getEffectiveTranscendentLevels(this.meta);
    const nextMaxAmmo = hasPerk(this.state.perks, 'drum_mag') ? 6 : 4;
    const restoredBaseMaxHp = this.state.player.maxHp + (this.state.player.reaperMaxHpEroded ?? 0);
    const recovery = getCornermanRecovery(this.state.cornerChoice, restoredBaseMaxHp, tl.iron_heart);
    const nextMaxHp = recovery.maxHp;
    const luckyBonusHeal =
      this.state.luckyJackpotText?.includes('럭키 잭팟') || this.state.luckyJackpotText?.includes('Lucky Jackpot')
      ? calcScaledHeal(nextMaxHp, 0.15, 4)
      : 0;
    this.state.luckyJackpotText = null;
    const healAmount = recovery.healing + luckyBonusHeal;

    this.state.player = {
      ...createPlayer(this.state.perks),
      maxHp: nextMaxHp,
      hp: Math.min(nextMaxHp, this.state.player.hp + healAmount),
      maxAmmo: nextMaxAmmo,
      ammo: nextMaxAmmo,
      overdrive: Math.min(100, this.state.player.overdrive ?? 0),
      reaperMaxHpEroded: 0,
    };
    this.state.enemy = createEnemy(arch);
    applyRoundStartEffects(this.state.player, this.state.enemy, nextMutators, this.state.relics, tl);
    this.meta = recordBossEncounter(this.meta, arch.id);
    saveGymMeta(this.meta);
    this.state.enemyScout = createEnemyScoutState(this.meta.bossEncounters?.[arch.id] ?? 1);
    this.state.enemyPlan = planEnemyBeats(
      arch,
      this.state.enemy,
      this.state.player,
      1,
      Math.random,
      this.state.enemyScout,
      nextMutators,
    );
    const scoutOpening = this.state.cornerChoice === 'scout';
    const openingScouted = scoutOpening && revealOpeningMove(this.state.enemyPlan);
    const floor = this.state.towerFloor;
    if (this.state.researchRun && isResearchBossFloor(floor)) {
      this.state.researchBossCheckpoint = {
        floor,
        player: cloneFighter(this.state.player),
        enemy: cloneFighter(this.state.enemy),
        perks: [...this.state.perks],
        relics: [...this.state.relics],
        scoutOpening,
      };
    }
    this.state.playerPlan = [];
    this.state.mode = 'playing';
    this.state.logLine = openingScouted ? '🔍 상대 분석 · 첫 턴 상대 행동 1개 공개!' : shortRoundTip(arch);
    this.ringCanvas?.clearRoundFloor();
    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
    sfx.playRoundBell();
    this.syncStageBgm(true);
    this.persistCurrentRun();
    this.renderUI();
  }

  private choosePerk(perkId: PerkId): void {
    sfx.playClick();
    if (this.state.starterDraftRemaining > 0) {
      this.state.perks.push(perkId);
      const nextMaxAmmo = hasPerk(this.state.perks, 'drum_mag') ? 6 : 4;
      this.state.player.maxAmmo = nextMaxAmmo;
      this.state.player.ammo = nextMaxAmmo;
      this.state.starterDraftRemaining -= 1;
      if (this.state.starterDraftRemaining > 0) {
        this.state.perkChoices = pickRandomPerks(this.state.perks, 3);
        this.persistCurrentRun();
        this.renderModal();
        return;
      }
      this.state.mode = 'playing';
      this.state.logLine = `🗼 ${this.state.towerFloor}F 스타터 특전 정비 완료! ${shortRoundTip(this.getCurrentArchetype())}`;
      this.persistCurrentRun();
      this.renderUI();
      return;
    }
    if (this.state.perks.length >= MAX_PERK_SLOTS) {
      const direct = applyDirectFusionWithCandidate(this.state.perks, perkId);
      if (direct) {
        this.state.perks = direct.nextPerks;
        this.showToast(
        this.t(
          `✨ 5슬롯 즉시 신화 결합 완성! [${this.perkCopy(direct.fusedResult).name}]`,
          `✨ Instant 5-slot Mythic Fusion! [${this.perkCopy(direct.fusedResult).name}]`,
        ),
      );
        this.advanceRoundWithPerks();
        return;
      }
      this.state.pendingSwapPerk = perkId;
      this.persistCurrentRun();
      this.renderModal();
      return;
    }
    this.state.perks.push(perkId);
    this.advanceRoundWithPerks();
  }

  private confirmSwapPerk(replaceIdx: number): void {
    if (!this.state.pendingSwapPerk) return;
    sfx.playClick();
    this.state.perks = replacePerkAt(this.state.perks, replaceIdx, this.state.pendingSwapPerk);
    this.advanceRoundWithPerks();
  }

  private applyFusion(fusionId: PerkId): void {
    const next = fusePerks(this.state.perks, fusionId);
    if (next === this.state.perks) return;
    sfx.unlock();
    bgm.unlockAndResume();
    sfx.playRoundBell();
    this.state.perks = next;
    this.state.inspectedPerk = null;
    this.state.pendingSwapPerk = null;
    const nextMaxAmmo = hasPerk(this.state.perks, 'drum_mag') ? 6 : 4;
    this.state.player.maxAmmo = nextMaxAmmo;
    this.state.player.ammo = Math.min(nextMaxAmmo, this.state.player.ammo);
    this.state.logLine = `✨ 신화 결합 완성! [${this.perkCopy(fusionId).name}] (빈 슬롯 1칸 확보!)`;
    if (getAvailableFusions(this.state.perks).length === 0 && this.state.mode === 'perk') {
      this.state.showFusion = false;
    }
    this.persistCurrentRun();
    this.renderUI();
  }

  private getFreeRerollQuota(): number {
    const lv = getEffectiveTranscendentLevels(this.meta).lucky_gunslinger;
    return lv >= 5 ? 2 : lv >= 3 ? 1 : 0;
  }

  private async handleRerollPerks(): Promise<void> {
    const freeQuota = this.getFreeRerollQuota();
    if (this.state.freeRerollsUsed < freeQuota) {
      sfx.playClick();
      this.state.freeRerollsUsed += 1;
      this.state.perkChoices = pickRandomPerks(this.state.perks, 3);
      this.persistCurrentRun();
      this.renderUI();
      return;
    }
    if (this.state.perkRerolledThisRound) return;
    const ok = await adService.showRewarded('perk_reroll');
    if (!ok) return;
    sfx.playClick();
    this.state.perkRerolledThisRound = true;
    this.state.perkChoices = pickRandomPerks(this.state.perks, 3);
    this.persistCurrentRun();
    this.renderUI();
  }

  private async handleRevive(): Promise<void> {
    if (this.state.reviveUsedThisRun || this.state.towerFloor === ORIGIN_DUEL_FLOOR) return;
    const ok = await adService.showRewarded('revive');
    if (!ok) return;
    sfx.playClick();
    this.state.reviveUsedThisRun = true;
    resetAfterKnockout(this.state.player, this.state.enemy);
    this.resumeAfterKnockout('기적의 재기! 탄창 풀장전 완료!');
  }

  private acceptOriginOffer(): void {
    const s = this.state;
    if (s.mode !== 'origin_offer' || s.towerFloor !== ORIGIN_DUEL_FLOOR || s.originSecondChanceUsed) return;
    s.originSecondChanceUsed = true;
    acceptOriginMercy(s.player, s.enemy);
    sfx.playRoundBell();
    this.resumeAfterKnockout('마지막 기회 · HP 절반 회복, 탄창 재장전');
  }

  private declineOriginOffer(): void {
    this.state.mode = 'ko';
    this.state.logLine = '200층 결투 종료';
    if (this.state.researchBossCheckpoint) this.persistCurrentRun();
    else clearActiveRun();
    this.renderUI();
  }

  private retryResearchBoss(): void {
    const s = this.state;
    const checkpoint = s.researchBossCheckpoint;
    if (s.mode !== 'ko' || !s.researchRun || !checkpoint || checkpoint.floor !== s.towerFloor) return;

    const arch = this.getCurrentArchetype();
    const player = cloneFighter(checkpoint.player);
    player.hp = getResearchBossRetryHp(player);
    const enemy = cloneFighter(checkpoint.enemy);
    const meta = recordBossEncounter(this.meta, arch.id);
    const enemyScout = createEnemyScoutState(meta.bossEncounters[arch.id] ?? 1);
    const enemyPlan = planEnemyBeats(arch, enemy, player, 1, Math.random, enemyScout, s.activeMutators);
    if (checkpoint.scoutOpening) revealOpeningMove(enemyPlan);
    const next: GameSession = {
      ...s,
      player, enemy, enemyScout, enemyPlan,
      perks: [...checkpoint.perks],
      relics: [...checkpoint.relics],
      turnNumber: 1,
      playerPlan: [],
      roundHighlights: [],
      replayReel: [],
      replayIndex: 0,
      replayStatusText: '',
      inspectedEnemyBeat: null,
      inspectedPerk: null,
      originSecondChanceUsed: false,
      mode: 'playing',
      logLine: checkpoint.floor + '층 재도전 · 시작 HP ' + player.hp,
    };
    if (!this.persistCurrentRun(next, meta)) {
      this.showToast(this.t('재도전을 저장할 수 없습니다.', 'Could not save boss retry.'));
      return;
    }
    this.meta = meta;
    this.state = next;
    sfx.playRoundBell();
    this.ringCanvas?.clearRoundFloor();
    this.ringCanvas?.syncFighters(player, enemy, true);
    this.renderUI();
  }

  private completeOriginDuel(): void {
    const s = this.state;
    const isFirstClear = !isTrueEndingUnlocked(this.meta);
    const unassisted = !s.researchRun && !s.originSecondChanceUsed && !s.player.relicChronosUsed;
    const reward = recordOriginDuelClear(this.meta, unassisted);
    this.meta = reward.nextMeta;
    if (s.researchRun) {
      saveGymMetaWithActiveRun(this.meta, null);
    } else {
      saveGymMeta(this.meta);
      clearActiveRun();
    }
    s.completedRuns++;
    s.lastClearReward = {
      earned: reward.earnedPt,
      isFirstClear,
      unlockedRelic: 'relic_origin',
      achievementPt: reward.achievementPt,
    };
    s.mode = 'victory';
    s.logLine = `${ORIGIN_DUEL_NAME} 격파 · 200층 정복`;
    bgm.duck(0.18, 1.6);
    sfx.playVictoryFanfare();
    if (s.researchRun) this.renderUI();
    else this.openOriginEnding();
  }

  private openOriginEnding(): void {
    this.originEndingStep = 0;
    this.state.showTrueEnding = true;
    this.renderUI();
  }

  private resumeAfterKnockout(logLine: string): void {
    this.state.turnNumber += 1;
    const arch = this.getCurrentArchetype();
    this.state.enemyPlan = planEnemyBeats(
      arch,
      this.state.enemy,
      this.state.player,
      this.state.turnNumber,
      Math.random,
      this.state.enemyScout,
      this.state.activeMutators,
    );
    this.state.mode = 'playing';
    this.state.logLine = logLine;
    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
    this.persistCurrentRun();
    this.renderUI();
  }

  private switchLeague(leagueId: LeagueId, carryOverPerks: boolean): void {
    sfx.unlock();
    bgm.unlockAndResume();
    sfx.playRoundBell();
    this.replayToken++;
    this.ringCanvas?.setReplayBadge(null);

    if (carryOverPerks) {
      const perks = [...this.state.perks];
      const clearedRelic = getRelicForLeague(this.state.leagueId);
      const prevActiveCount = this.state.relics.length;
      const wasNewRelic = !this.state.runAbsorbedRelics.includes(clearedRelic);
      const runAbsorbedRelics = wasNewRelic
        ? [...this.state.runAbsorbedRelics, clearedRelic]
        : [...this.state.runAbsorbedRelics];
      const maxRelicCap = getEffectiveMaxActiveRelics(this.meta);
      const relics = resolveActiveRelics(this.meta.equippedRelic, runAbsorbedRelics, maxRelicCap);
      if (wasNewRelic && prevActiveCount >= maxRelicCap) {
        this.meta = {
          ...this.meta,
          points: this.meta.points + 1,
          totalEarned: this.meta.totalEarned + 1,
        };
        saveGymMeta(this.meta);
        this.showToast(
        this.t(
          `✨ 유물 ${maxRelicCap}슬롯 공명 교체! 초과 보너스 🏆 +1 PT!`,
          `✨ ${maxRelicCap}-slot Relic Resonance swap! Overflow bonus: 🏆 +1 PT!`,
        ),
      );
      }
      const nextMaxAmmo = hasPerk(perks, 'drum_mag') ? 6 : 4;
      const restoredMaxHp = this.state.player.maxHp + (this.state.player.reaperMaxHpEroded ?? 0);
      const arch = LEAGUES[leagueId].enemies[0];
      const player = {
        ...createPlayer(perks),
        maxHp: restoredMaxHp,
        hp: restoredMaxHp,
        maxAmmo: nextMaxAmmo,
        ammo: nextMaxAmmo,
      };
      const enemy = createEnemy(arch);
      const enemyScout = createEnemyScoutState((this.meta.bossEncounters?.[arch.id] ?? 0) + 1);
      this.state = {
        ...this.createFreshRun(this.state.completedRuns, leagueId),
        player,
        enemy,
        enemyScout,
        enemyPlan: planEnemyBeats(arch, enemy, player, 1, Math.random, enemyScout),
        perks,
        relics,
        runAbsorbedRelics,
        tournamentHighlights: [...this.state.tournamentHighlights],
        stats: { ...this.state.stats },
      };
    } else {
      this.state = this.createFreshRun(this.state.completedRuns, leagueId);
    }

    this.ringCanvas?.clearRoundFloor();
    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
    this.syncStageBgm(true);
    this.persistCurrentRun();
    this.renderUI();
  }

  private syncStageBgm(announceBoss: boolean): void {
    const arch = this.getCurrentArchetype();
    const trackId = resolveBgmTrack(this.state.leagueId, arch.id, this.state.towerFloor);
    const e = this.state.enemy;
    const isHighIntensity =
      e.enraged ||
      (e.chronosPhase ?? 1) >= 2 ||
      (e.alphaPhase ?? 1) >= 2 ||
      e.hp <= Math.ceil(e.maxHp * 0.45) ||
      Boolean(this.state.player.overdriveActive);
    const changed = bgm.playTrack(trackId, isHighIntensity ? 2 : 1);
    if (changed && announceBoss && bgm.isEnabled() && !sfx.muted) {
      const spec = BGM_TRACKS[trackId];
      if (spec.isBoss) {
        this.showToast(`🎵 BOSS BGM: ${spec.title} — ${spec.subtitle}`);
      }
    }
  }

  private startTowerRun(startFloor: number, carryOverPerks = false, researchRun?: ResearchRunSetup): void {
    const launchMeta = researchRun ? prepareResearchRun(loadGymMeta(), researchRun) : this.meta;
    if (!launchMeta) {
      this.showToast(this.t('연구 연전 조건 또는 잔여 PT를 확인하세요.', 'Check the Research Run requirements and your remaining PT.'));
      return;
    }

    sfx.unlock();
    bgm.unlockAndResume();
    sfx.playRoundBell();
    this.replayToken++;
    this.ringCanvas?.setReplayBadge(null);

    const floor = Math.max(31, Math.min(MAX_PLAYABLE_TOWER_FLOOR, startFloor));
    const cfg = getTowerFloorConfig(floor, undefined, Boolean(researchRun));
    const tl = getEffectiveTranscendentLevels(launchMeta);
    const perks: PerkId[] = carryOverPerks ? [...this.state.perks] : [];
    const runAbsorbedRelics: RelicId[] = carryOverPerks ? [...this.state.runAbsorbedRelics] : [];
    const relics = resolveActiveRelics(
      launchMeta.equippedRelic,
      runAbsorbedRelics,
      getEffectiveMaxActiveRelics(launchMeta),
    );
    const nextMaxAmmo = hasPerk(perks, 'drum_mag') ? 6 : 4;
    const baseMaxHp = carryOverPerks
      ? this.state.player.maxHp
      : getCheckpointStarterMaxHp(floor) + tl.iron_heart * 4;
    const player: FighterState = {
      ...createPlayer(perks),
      maxHp: baseMaxHp,
      hp: baseMaxHp,
      maxAmmo: nextMaxAmmo,
      ammo: nextMaxAmmo,
    };
    const enemy = createEnemy(cfg.archetype);
    applyRoundStartEffects(player, enemy, cfg.mutators, relics, tl);
    const nextMeta = recordBossEncounter(launchMeta, cfg.archetype.id);
    const enemyScout = createEnemyScoutState(nextMeta.bossEncounters?.[cfg.archetype.id] ?? 1);
    const enemyPlan = planEnemyBeats(
      cfg.archetype,
      enemy,
      player,
      1,
      Math.random,
      enemyScout,
      cfg.mutators,
    );
    const starterDraftCount = carryOverPerks ? 0 : getCheckpointStarterPerkCount(floor);

    const nextState: GameSession = {
      ...this.createFreshRun(this.state.completedRuns, 'mythic'),
      towerFloor: floor,
      researchRun,
      towerArchetype: cfg.archetype,
      activeMutators: cfg.mutators,
      player,
      enemy,
      enemyScout,
      enemyPlan,
      perks,
      relics,
      runAbsorbedRelics,
      showLeagues: false,
      showAltar: false,
      starterDraftRemaining: starterDraftCount,
      perkChoices: starterDraftCount > 0 ? pickRandomPerks(perks, 3, Math.random, researchRun?.reservedPerk) : [],
      mode: starterDraftCount > 0 ? 'perk' : 'playing',
      logLine:
        starterDraftCount > 0
          ? `🗼 ${floor}F 체크포인트 진입! 스타터 특전 ${starterDraftCount}종을 먼저 고르세요!`
          : `🗼 초월의 탑 ${floor}F 입장! ${shortRoundTip(cfg.archetype)}`,
    };
    if (researchRun && !this.persistCurrentRun(nextState, nextMeta)) {
      this.showToast(this.t('연구 연전을 저장할 수 없습니다. 브라우저 저장 공간을 확인하세요.', 'Could not save the Research Run. Check your browser storage.'));
      return;
    }
    this.meta = nextMeta;
    this.state = nextState;
    if (!researchRun) saveGymMeta(this.meta);
    this.ringCanvas?.clearRoundFloor();
    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
    this.syncStageBgm(true);
    if (!researchRun) this.persistCurrentRun();
    this.renderUI();
  }

  private restartRun(): void {
    if (this.state.researchRun && !this.meta.pureMode) {
      const { regular, fusion } = this.state.researchRun;
      this.startTowerRun(RESEARCH_START_FLOOR, false, { regular, fusion });
    } else if (this.state.towerFloor !== null) {
      const checkpoint =
        [...TOWER_CHECKPOINTS].reverse().find((cp) => cp <= (this.state.towerFloor ?? 31)) ?? 31;
      this.startTowerRun(checkpoint, false);
    } else {
      this.switchLeague(this.state.leagueId, false);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }

  private renderAmmoIcons(current: number, max: number, projected?: number): string {
    let html = '';
    for (let i = 0; i < max; i++) {
      let cls = 'bullet';
      if (projected !== undefined) {
        if (i < projected) cls += ' full';
        else if (i < current) cls += ' projected';
      } else if (i < current) {
        cls += ' full';
      }
      html += `<span class="${cls}"></span>`;
    }
    return html;
  }

  private englishBossBadge(): string {
    const { enemy, towerFloor, player, enemyScout } = this.state;
    const realm = getRealmForFloor(towerFloor)?.id;
    const shield = enemy.shield > 0 ? `🛡 ${enemy.shield} shield · break with Hook | ` : '';
    if (enemy.abyssBossOpening === 'vent') return shield + 'Boiler vented · next Steam Cannon fails';
    if (enemy.abyssBossOpening === 'silver') return shield + 'Silver Mark · next hit cannot steal HP';
    if (enemy.abyssBossOpening === 'core') return shield + 'Dragon core exposed · next Uppercut +4';
    if (enemy.spriteId === 'metatron') {
      if (enemy.finaleOpening === 'metatron') return shield + 'Halo Overload · follow up within 2 beats · Hook reaches 3 tiles';
      if (enemy.metatronAftershock) return shield + 'Halo Overload · follow up on beat 1 · Hook reaches 3 tiles';
      return shield + `Critical hit to finish · Seal cracks ${enemy.metatronSealStrikes ?? 0}/2`;
    }
    if (enemy.spriteId === 'origin') {
      if (enemy.finaleOpening === 'origin') return 'Off balance · the first follow-up is guaranteed to hit';
      const visible = this.state.enemyPlan.filter(beat => !beat.hidden);
      if (visible.some(beat => beat.move === 'origin_counter_jab')) return 'Unlimited ammo · Stay 3+ tiles away from Standing Counter Jab';
      if (enemy.originSlipCounterReady) return 'Slip pattern read · Watch for the delayed counter';
      if (enemy.counterReady || visible.some(beat => beat.move === 'origin_counter')) return 'Unlimited ammo · Guard-piercing counter ready';
      return 'Unlimited ammo · Advancing Jabs';
    }
    if (realm === 'frost') return shield + `Frost ${player.frostStacks ?? 0}/2 · Uppercut to thaw`;
    if (realm === 'casino') return shield + `Critical tax ${enemy.casinoTax ? 'ready · break shield with Hook' : 'inactive'}`;
    if (realm === 'abyss') {
      const locked = enemy.abyssLockedMove ? this.moveLabel(enemy.abyssLockedMove) : 'none';
      const insight = enemy.abyssInsight ? ' · Abyssal Insight' : '';
      return shield + `Locked move: ${locked}${insight}`;
    }
    if (enemy.spriteId === 'alpha_omega') {
      if (enemy.alphaPhase === 3) return 'Act III · 10 HP each · Final duel';
      if (enemy.alphaPhase === 2) return 'Act II · Six Champions · One signature move revealed each turn';
      return enemy.rangeInverted ? 'Act I · Ranges reversed' : 'Act I · Normal ranges';
    }
    if (enemy.tempoReversedBeat !== undefined) return shield + `Speed reversed on beat ${enemy.tempoReversedBeat + 1}`;
    if (enemy.hackedMove) return shield + `Locked: ${this.moveLabel(enemy.hackedMove)}`;
    const rule = ENGLISH_GATEKEEPERS[enemy.spriteId];
    return shield + (rule?.name ?? `Scouted moves: ${enemyScout.seenMoves.size}`);
  }

  private getCompactBossBadge(): string {
    const e = this.state.enemy;
    const seen = this.state.enemyScout.seenMoves.size;
    const masteryTag = getBossMasteryLabel(this.state.enemyScout.stageAttempts);
    const shieldPrefix =
      e.shield > 0
        ? `🛡 실드 x${e.shield}${e.shieldReflect ? '(반사)' : ''} · 훅 파쇄! | `
        : '';
    const realm = getRealmForFloor(this.state.towerFloor)?.id;
    const gimmick = getAbyssGatekeeper(e.spriteId);
    if (e.abyssBossOpening === 'vent') return `${shieldPrefix}보일러 감압 · 다음 캐논 불발`;
    if (e.abyssBossOpening === 'silver') return `${shieldPrefix}은탄 낙인 · 다음 적중 흡혈 차단`;
    if (e.abyssBossOpening === 'core') return `${shieldPrefix}용린 핵 노출 · 다음 어퍼컷 +4`;
    if (realm === 'frost') {
      return `${shieldPrefix}❄️ 서리 ${this.state.player.frostStacks ?? 0}/2 · ${gimmick ? '어퍼로 왕관 파쇄' : '어퍼·전진으로 해동'}`;
    }
    if (realm === 'casino') {
      return `${shieldPrefix}🎰 딜러 세금 ${e.casinoTax ? '다음 피격 +2' : '대기'}${gimmick ? ' · 훅 파쇄로 회수' : ''}`;
    }
    if (realm === 'abyss') {
      const locked = e.abyssLockedMove ? MOVES[e.abyssLockedMove].shortLabel : '없음';
      return `${shieldPrefix}👁️ 봉인 ${locked}${e.abyssInsight ? (gimmick ? ' · 서로 다른 3기술로 해제' : ' · 심연 간파') : ''}`;
    }
    if (e.spriteId === 'metatron') {
      if (e.finaleOpening === 'metatron') return `${shieldPrefix}⚖️ 광륜 과부하 · 두 박자 내 첫 후속타 · 훅 3칸`;
      if (e.metatronAftershock) return `${shieldPrefix}⚖️ 광륜 과부하 · 첫 박자까지 · 훅 3칸`;
      return `${shieldPrefix}⚖️ 치명타로 마무리 · 봉인 균열 ${e.metatronSealStrikes ?? 0}/2`;
    }
    if (e.spriteId === 'origin') {
      if (e.finaleOpening === 'origin') return `${shieldPrefix}중심 무너짐 · 첫 박자 확정 명중`;
      const counterJabShown = this.state.enemyPlan.some(beat => !beat.hidden && beat.move === 'origin_counter_jab');
      if (counterJabShown) return `${shieldPrefix}무한 탄창 · 제자리 카운터 잽 · 3칸 이상에서 회피`;
      const counterShown = this.state.enemyPlan.some(beat => !beat.hidden && beat.move === 'origin_counter');
      const currentTactic = e.counterReady ? '관통 카운터 장전' : counterShown ? '카운터 예고' : '전진 잽 3연타';
      const closing = getOriginClosingPressure(e, this.state.player);
      return `${shieldPrefix}무한 탄창 · ${currentTactic}${closing ? ' · 마무리 압박 +' + closing : ''}`;
    }
    if (gimmick) return `${shieldPrefix}${gimmick.name}`;
    if (e.spriteId === 'samurai') {
      return `${shieldPrefix}발도 기 ${'🔥'.repeat(e.iaidoCharge) || '0'}(${e.iaidoCharge}/3) · 파악 ${seen}종`;
    }
    if (e.spriteId === 'philosopher') {
      const entries = (['jab', 'cross', 'upper', 'hook'] as MoveId[])
        .filter((m) => (e.adaptedMoves[m] ?? 0) > 0)
        .map((m) => `${MOVES[m].name}Lv${e.adaptedMoves[m]}`);
      return entries.length > 0
        ? `${shieldPrefix}학습 ${entries.join('·')} · 파악 ${seen}종`
        : `${shieldPrefix}변증법 학습 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'king') {
      return e.enraged
        ? `${shieldPrefix}🔥 각성(+1·위빙불가 탄막→1~2칸 선공중단!) · 파악 ${seen}종`
        : `${shieldPrefix}HP50%↓ 3연속 탄막 각성 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'spartan') {
      return `${shieldPrefix}지속 반사실드(훅 파쇄) · 파악 ${seen}종`;
    }
    if (e.spriteId === 'billy') {
      return `${shieldPrefix}⚡최속 6발 리볼버 (장전 시 빈틈!) · 파악 ${seen}종`;
    }
    if (e.spriteId === 'rose') {
      return `${shieldPrefix}토미건 위빙 +3탄! · 방탄코트 훅 파쇄 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'deadshot') {
      const aim = e.deadshotAim ?? 0;
      return aim > 0
        ? `${shieldPrefix}🎯 레이저 조준 x${aim}/2 (위빙불가! 피격 시 해제·1칸 사각)`
        : `${shieldPrefix}2~6칸 저격(1칸 불가) · 조준 시 위빙불가 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'wicks') {
      return `${shieldPrefix}건카타(근접 잽·훅 반격-2·탄-1 / 어퍼·라이트 파훼) · 파악 ${seen}종`;
    }
    if (e.spriteId === 'ricochet_boss') {
      return e.enraged
        ? `${shieldPrefix}🔥 각성(+1·러시안 룰렛 50% 공포탄 빈틈!) · 코너 도탄 주의`
        : `${shieldPrefix}코너·백스텝 벽 도탄(+2·관통) · 50%↓ 룰렛 각성 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'floyd') {
      return `${shieldPrefix}필리 쉘(직선 감쇄·실드) · 파악 ${seen}종`;
    }
    if (e.spriteId === 'pacman') {
      return `${shieldPrefix}사우스포 연타 · 페인트 주의 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'foreman') {
      return `${shieldPrefix}슈퍼아머·지속실드·넉백3 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'tyson') {
      return `${shieldPrefix}2칸 실드돌진·헛위빙0·처형(25%↓) · 파악 ${seen}종`;
    }
    if (e.spriteId === 'ali') {
      return e.enraged
        ? `${shieldPrefix}⚡ 로프 실드 · 속도1 자동회피 · 20%↓ 처형!`
        : `${shieldPrefix}알리 셔플(속도1 자동회피) · 20%↓ 처형! · 파악 ${seen}종`;
    }
    if (e.spriteId === 'temujin') {
      return `${shieldPrefix}파르티안 2칸 후퇴 · 코너 벽꿍 봉쇄! · 파악 ${seen}종`;
    }
    if (e.spriteId === 'monk') {
      return `${shieldPrefix}${e.goldenBodyReady ? '🟡 금강불괴 ON(첫 타 0뎀!)' : '금강 껍질 해제!'} · 잽 후 콤보 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'ragnar') {
      const berserk = Math.min(3, Math.floor((e.maxHp - e.hp) / 6));
      return `${shieldPrefix}🔥 피의 광폭 +${berserk}뎀 · 원턴 컷 필수! · 파악 ${seen}종`;
    }
    if (e.spriteId === 'kage') {
      const stacks = e.cloneStacks ?? 0;
      const wk = kageWeaknessLabel(e.kageWeakness);
      return `${shieldPrefix}${stacks > 0 ? `👤 분신 x${stacks}/3 (+${stacks}뎀·대신피격) · 🎯약점: ${wk}!` : `분신 0/3 (재소환 경계!) · 약점: ${wk}`} · 파악 ${seen}종`;
    }
    if (e.spriteId === 'lubu') {
      return e.lubuRevived
        ? `${shieldPrefix}🔥 영혼 부활 완료(+1 · 가드관통 무쌍 난무!)`
        : `${shieldPrefix}💀 영혼 부활 대기(최초 KO 시 HP 80% 부활!) · 방천화극 1~4칸 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'brutus') {
      return e.overheated
        ? `${shieldPrefix}🌡️ 과열 냉각 턴! (피격 +3뎀 극딜 찬스!!) · 파악 ${seen}종`
        : `${shieldPrefix}🔥 미니건 열기 Lv${e.spinUp ?? 0}/2 (3스택 과열 · 훅/넉백 초기화!) · 파악 ${seen}종`;
    }
    if (e.spriteId === 'tesla') {
      const tiles = e.shockTiles?.length ? `⚡감전 ${e.shockTiles.map((t) => t + 1).join('·')}칸!(아크체인+2·탄-1)` : '감전 장판 주의';
      return `${shieldPrefix}${tiles} · 파악 ${seen}종`;
    }
    if (e.spriteId === 'mirror09') {
      const lockTxt = e.hackedMove ? `🔒EMP 잠금: ${MOVES[e.hackedMove].name}` : 'EMP 대기';
      return `${shieldPrefix}🪞 2박자 복사(공개) · ${lockTxt} · 파악 ${seen}종`;
    }
    if (e.spriteId === 'valkyrie') {
      const airTxt = e.airborne ? '🚀공중호버(근접X·잽/라이트 격추+2!)' : '지상 대기';
      const bombTxt = e.bombTiles?.length ? ` · 🎯폭격 ${e.bombTiles.map((t) => t + 1).join('·')}칸 이탈!` : '';
      return `${shieldPrefix}${airTxt}${bombTxt} · 파악 ${seen}종`;
    }
    if (e.spriteId === 'omega_mkx') {
      const protoTxt =
        e.omegaProtocol === 'assault'
          ? '🔴돌격(+1딜/+1피격)'
          : e.omegaProtocol === 'sniper'
            ? '🔵저격(사거리+1·1칸오류+2!)'
            : '🟣방벽(반사실드2·훅파쇄 과부하!)';
      const ovTxt = (e.omegaOverloadTurns ?? 0) > 0 ? ` · ⚡과부하+2(${e.omegaOverloadTurns}턴)` : '';
      return `${shieldPrefix}${protoTxt}${ovTxt}${e.enraged ? ' · 각성+1' : ''} · 파악 ${seen}종`;
    }
    if (e.spriteId === 'reaper') {
      const doom = e.reaperDoom ?? 3;
      const tileTxt = e.reaperTiles?.length ? ` · 💀사선 ${e.reaperTiles.map((t) => t + 1).join('·')}칸!` : '';
      return `${shieldPrefix}💀 카운트 ${doom}/3${doom === 0 ? '(처형 준비!!)' : ''}${e.reaperReverseBrand ? ' · 역낙인+2!' : ''}${tileTxt} · ${masteryTag}`;
    }
    if (e.spriteId === 'ares') {
      const lavaTxt = (e.aresLavaDepth ?? 0) >= 2 ? '🔥용암 확대(1·2·6·7칸)!' : '🔥코너 용암(T3 확대!)';
      return `${shieldPrefix}${lavaTxt} · 아레스 용암 밀기 +4·방패용해! · ${masteryTag}`;
    }
    if (e.spriteId === 'musashi') {
      const stTxt =
        e.musashiStance === 'heaven'
          ? '☀️천(원거리반사·어퍼/훅+2!)'
          : '🌙지(근접반사·잽/라이트+2!)';
      return `${shieldPrefix}${stTxt}${e.musashiClashBroken ? ' · ⚔️기절 2배!' : ' · 천지양단=⚔️CLASH!'} · ${masteryTag}`;
    }
    if (e.spriteId === 'old_bolt') {
      const cp = (e.copiedPerks ?? []).map((id) => this.perkCopy(id).name).join('·');
      return `${shieldPrefix}🥊 시험: [${boltTrialLabel(e.boltTrial)}] · 복사:${cp || '특전'} · ${masteryTag}`;
    }
    if (e.spriteId === 'chronos') {
      const ph = e.chronosPhase ?? 1;
      const echoTxt = e.chronosEchoTiles?.length
        ? ` · ⏳잔상 ${e.chronosEchoTiles.map((t) => t + 1).join('·')}칸!`
        : '';
      return ph === 1
        ? `${shieldPrefix}⏳ P1: B${(e.tempoReversedBeat ?? 0) + 1} 속도역전(⚡ 최선공!) · ${masteryTag}`
        : ph === 2
          ? `${shieldPrefix}⏪ P2: B${(e.tempoReversedBeat ?? 0) + 1} 역전${echoTxt} · 33%↓ 시간정지! · ${masteryTag}`
          : `${shieldPrefix}⏸️ P3 시간정지: 0탄 혈전 & B3 최우선!! · ${masteryTag}`;
    }
    if (e.spriteId === 'phantom_joker') {
      return `${shieldPrefix}🃏 조커 트랩(공격 시 탄0! · 위빙/스텝 역폭발 -3!) · ${masteryTag}`;
    }
    if (e.spriteId === 'magnum_emperor') {
      const ch = e.cylinderChamber ?? 1;
      return `${shieldPrefix}👑 실린더 ${ch}/6${ch >= 6 ? '(황금탄!! 1~2칸 훅/어퍼 역폭발!)' : ''} · ${masteryTag}`;
    }
    if (e.spriteId === 'leviathan') {
      return `${shieldPrefix}🌊 심해 해류(좌1칸) · 대해일(2~5칸→1칸 초근접 회피!) · ${masteryTag}`;
    }
    if (e.spriteId === 'asura') {
      return `${shieldPrefix}🔥 6팔 봉인 ${e.asuraSealedArms ?? 0}/3 (한 턴 2회 파훼 시 영구 -1뎀!) · ${masteryTag}`;
    }
    if (e.spriteId === 'zero_day') {
      const lockTxt = e.hackedMove ? `🔒최다무기 잠금:${MOVES[e.hackedMove].name}` : '🔓잠금 해제됨!';
      const stealthTxt = (e.stealthGlitchTiles?.length ?? 0) > 0 ? ' · 💻은신 ???(잽·라이트 스캔+3!)' : '';
      return `${shieldPrefix}${lockTxt}${stealthTxt} · ${masteryTag}`;
    }
    if (e.spriteId === 'prometheus') {
      const heat = this.state.player.solarHeat ?? 0;
      const burst = this.state.player.solarBurstReady ? ' · ☀️폭발탄+3 장전!' : '';
      return `${shieldPrefix}☀️ 내 태양열 ${heat}/4(백스텝·위빙 냉각→+3폭발!)${burst} · ${masteryTag}`;
    }
    if (e.spriteId === 'alpha_omega') {
      const ap = e.alphaPhase ?? 1;
      return ap === 1
        ? `${shieldPrefix}👁️ 1막: ${e.rangeInverted ? '사거리 반전 ON(원↔근!)' : '사거리 정상'} · ${masteryTag}`
        : ap === 2
          ? `${shieldPrefix}🌌 2막: 6챔피언 필살기 소환! · ${masteryTag}`
          : `${shieldPrefix}👑 3막: 순수 10 vs 10 건복싱 라스트 라운드!!`;
    }
    return `${shieldPrefix}${masteryTag} · 파악 ${seen}종`;
  }

  private getInspectorBannerHtml(): string | null {
    const s = this.state;
    if (s.inspectedEnemyBeat !== null) {
      const idx = s.inspectedEnemyBeat;
      const beat = s.enemyPlan[idx];
      if (!beat) return null;
      if (beat.hidden && this.language === 'en') {
        const hint = beat.hintKind === 'fast' ? 'Speed 3–4: a fast attack, stance, or movement.'
          : beat.hintKind === 'heavy' ? 'Speed 1–2: hit first, backstep, or slip the heavy attack.'
            : 'Hidden beat. Dodge, bait a miss, or break a shield with Hook to scout it.';
        return `<span class="inspect-tag enemy">Enemy B${idx + 1}</span><span class="inspect-text">${hint}</span>`;
      }
      if (beat.hidden) {
        if (beat.hintKind === 'fast') {
          return `<span class="inspect-tag enemy">적 B${idx + 1} ⚡고속?</span><span class="inspect-text">속도 3~4 계열(잽·연타 등 빠른 공격 OR 가드·위빙·이동 혼재) — 회피·훅 파쇄로 간파!</span>`;
        }
        if (beat.hintKind === 'heavy') {
          return `<span class="inspect-tag enemy">적 B${idx + 1} 🔥묵직?</span><span class="inspect-text">속도 1~2 계열(라이트·어퍼·강타·훅 등 중·강타) — 선공·백스텝·위빙 대응!</span>`;
        }
        return `<span class="inspect-tag enemy">적 B${idx + 1} ???</span><span class="inspect-text">완전 미공개 — 매 턴 1공개·1힌트·1??? 기본. 회피·헛침 유도·훅 실드 파쇄 시 추가 간파!</span>`;
      }
      const shownMove =
        beat.isFeint && !beat.feintRevealed && beat.displayMove ? beat.displayMove : beat.move;
      const def = MOVES[shownMove];
      if (this.language === 'en') {
        const range = def.kind === 'attack' ? ` · ${def.minRange}–${def.maxRange} tiles · ${def.damage} DMG` : '';
        const feint = beat.isFeint ? (beat.feintRevealed ? ' · Feint revealed' : ' · Possible feint') : '';
        return `<span class="inspect-tag enemy">Enemy B${idx + 1} · ${this.moveLabel(shownMove)}</span><span class="inspect-text">Speed ${def.speed}${range} · ${englishMoveHint(def)}${feint}</span>`;
      }
      const rng =
        def.kind === 'attack'
          ? `${def.advanceBefore ? '전진+' : ''}${def.minRange}~${def.maxRange}칸 · DMG ${def.damage}`
          : def.advanceBefore > 0
            ? `전진 ${def.advanceBefore}칸`
            : '비공격';
      const feintHint = beat.isFeint
        ? beat.feintRevealed
          ? ' [페인트 간파됨!]'
          : ' [※ 미세한 페인트 기운 감지!]'
        : '';
      return `<span class="inspect-tag enemy">적 B${idx + 1} ${def.name}</span><span class="inspect-text">${speedBolts(def.speed)}(${speedLabel(def.speed)}) · ${rng} · ${def.desc}${feintHint}</span>`;
    }

    if (s.inspectedPerk) {
      const p = this.perkCopy(s.inspectedPerk);
      return `<span class="inspect-tag perk" style="border-color:${p.accent};color:${p.accent}">${p.tag} · ${p.name}</span><span class="inspect-text">${p.desc}</span>`;
    }

    if (s.inspectedRelic) {
      const r = this.relicCopy(s.inspectedRelic);
      return `<span class="inspect-tag perk" style="border-color:${r.accent};color:${r.accent}">${r.icon} ${this.t('보스 유물', 'Boss Relic')} · ${r.name}</span><span class="inspect-text">${r.desc}</span>`;
    }

    if (s.inspectedMutator) {
      const m = MUTATORS[s.inspectedMutator];
      const copy = ENGLISH_MUTATORS[s.inspectedMutator];
      const desc = s.inspectedMutator === 'mut_giant_slayer' && isLateAscensionRegularFloor(s.towerFloor)
        ? this.t(`강타의 현재 HP 비례 피해 · 한 타의 거인학살 합산 보너스 최대 +${LATE_ASCENSION_GIANT_SLAYER_CAP}`, `Heavy hits scale with current HP. Total Giant Slayer bonus is capped at +${LATE_ASCENSION_GIANT_SLAYER_CAP} per hit.`)
        : this.t(m.shortDesc, copy.hint);
      return `<span class="inspect-tag perk" style="border-color:${m.accent};color:${m.accent}">${m.icon} ${this.t('링 변이', 'Ring Rule')} · ${this.t(m.name, copy.name)}</span><span class="inspect-text">${desc}</span>`;
    }

    if (s.inspectedRealm && s.towerFloor !== ORIGIN_DUEL_FLOOR) {
      const realm = getRealmForFloor(s.towerFloor);
      if (realm) {
        const copy = ENGLISH_REALM_RULES[realm.id];
        return `<span class="inspect-tag perk" style="border-color:${realm.accent};color:${realm.accent}">${realm.icon} ${this.t(realm.lawName, copy.name)}</span><span class="inspect-text">${this.t(realm.lawDesc, copy.rule)} 💡 ${this.t(realm.counterHint, copy.hint)}</span>`;
      }
    }

    return null;
  }

  private renderUI(): void {
    const s = this.state;
    const ui = this.ui;
    const english = this.language === 'en';
    const orderLabel = ({ shortText, cls }: ReturnType<typeof getTurnOrderBadge>) => {
      if (!english || cls === 'ord-unk') return shortText;
      const label = cls === 'ord-first' ? ui.first : cls === 'ord-second' ? ui.second : ui.uncertain;
      return shortText.startsWith('⏳') ? '⏳' + label : label;
    };
    document.documentElement.lang = this.language ?? 'ko';
    const titles = { gym: ui.gym, league: ui.leagues, bgm: ui.music, mute: ui.sound, help: ui.rules, settings: ui.settings };
    for (const [button, title] of Object.entries(titles)) {
      const el = this.root.querySelector<HTMLButtonElement>(`#btn-${button}`);
      if (!el) continue;
      el.title = title;
      if (button === 'settings') {
        el.setAttribute('aria-label', title);
        el.disabled = s.mode === 'resolving' || s.mode === 'ko_replay';
      }
      if (button === 'help') el.textContent = title;
      if (button === 'mute') el.textContent = `${title} ${sfx.muted ? 'OFF' : 'ON'}`;
    }
    this.ringCanvas?.setLanguage(this.language ?? 'ko');
    this.ringCanvas?.setPlayerPerks(s.perks);

    const currentEnemies = this.getCurrentEnemies();
    const originDuel = s.towerFloor === ORIGIN_DUEL_FLOOR;
    const activeRealm = originDuel ? null : getRealmForFloor(s.towerFloor);
    const roundPill = this.root.querySelector('#round-pill');
    if (roundPill) {
      if (s.towerFloor !== null) {
        roundPill.textContent = `${s.researchRun ? ui.research + ' · ' : ''}${s.towerFloor}F/${MAX_PLAYABLE_TOWER_FLOOR}F`;
      } else {
        const leagueIdx = LEAGUE_ORDER.indexOf(s.leagueId);
        const absRound = leagueIdx * 5 + s.roundIndex + 1;
        roundPill.textContent = `R${absRound}/30`;
      }
    }
    const leagueBtn = this.root.querySelector('#btn-league');
    if (leagueBtn) {
      leagueBtn.textContent =
        originDuel ? `200F ${ui.lastDuel} ▾` : s.towerFloor !== null
          ? activeRealm
            ? `${activeRealm.icon} ${english ? ENGLISH_REALMS[activeRealm.id] : activeRealm.name} ▾`
            : `🗼 ${ui.tower} ▾`
          : `${english ? ENGLISH_LEAGUES[s.leagueId] : LEAGUES[s.leagueId].shortLabel} ▾`;
    }
    const gymBtn = this.root.querySelector('#btn-gym');
    if (gymBtn) {
      const pureMark = this.meta.pureMode ? '·' + ui.pure : '';
      gymBtn.textContent = `🏆${this.meta.points}${pureMark}`;
    }

    const effGym = getEffectiveGymLevels(this.meta);
    const odReady = (s.player.overdrive ?? 0) >= 100;
    const odActive = Boolean(odReady && s.player.overdriveActive);
    const readyResearch = this.getReadyPerkResearch();
    const ammoTimeline = projectAmmoTimeline(
      s.player.ammo,
      s.player.maxAmmo,
      s.playerPlan,
      s.enemyPlan,
      effGym,
      odActive,
      readyResearch,
    );
    const projectedEndAmmo =
      ammoTimeline.length > 0 ? ammoTimeline[ammoTimeline.length - 1] : s.player.ammo;

    const pPct = Math.max(0, Math.round((s.player.hp / s.player.maxHp) * 100));
    const ePct = Math.max(0, Math.round((s.enemy.hp / s.enemy.maxHp) * 100));

    const setText = (sel: string, txt: string) => {
      const el = this.root.querySelector(sel);
      if (el) el.textContent = txt;
    };
    const setWidth = (sel: string, pct: number) => {
      const el = this.root.querySelector<HTMLElement>(sel);
      if (el) el.style.width = `${pct}%`;
    };

    setText('#p-name', english ? 'Kid Volt' : s.player.name);
    setText('#p-hp-num', `${s.player.hp}/${s.player.maxHp}`);
    setWidth('#p-hp-fill', pPct);
    setWidth('#p-hp-trail', pPct);

    setText('#e-name', this.fighterLabel(s.enemy));
    setText('#e-hp-num', `${s.enemy.hp}/${s.enemy.maxHp}`);
    setWidth('#e-hp-fill', ePct);
    setWidth('#e-hp-trail', ePct);

    const pAmmoEl = this.root.querySelector('#p-ammo');
    if (pAmmoEl) {
      pAmmoEl.innerHTML = this.renderAmmoIcons(
        s.player.ammo,
        s.player.maxAmmo,
        s.playerPlan.length > 0 ? projectedEndAmmo : undefined,
      );
    }
    const eAmmoEl = this.root.querySelector('#e-ammo');
    if (eAmmoEl) {
      if (originDuel) eAmmoEl.textContent = `∞ ${ui.unlimitedAmmo}`;
      else eAmmoEl.innerHTML = this.renderAmmoIcons(s.enemy.ammo, s.enemy.maxAmmo);
    }

    // 2. Slim Enemy 3-beat Telegraph OR 6-Slot Live Execution Timeline during playback!
    const teleEl = this.root.querySelector('#telegraph-box');
    if (teleEl) {
      if (s.mode === 'resolving' && s.playbackTimeline.length === 6) {
        const groupsHtml = [0, 1, 2]
          .map((bIdx) => {
            const pair = s.playbackTimeline.slice(bIdx * 2, bIdx * 2 + 2);
            const slots = pair
              .map((slot, offset) => {
                const flatIdx = bIdx * 2 + offset;
                const isActive = flatIdx === s.activeTimelineIdx;
                const shownMove = slot.isFeint && !slot.revealed ? slot.displayMove : slot.move;
                const def = MOVES[shownMove];
                const isFeintFlip = isActive && slot.isFeint && slot.revealed;
                const stateCls = isActive
                  ? 'is-active'
                  : slot.outcome === 'skipped'
                    ? 'is-skipped'
                    : slot.outcome === 'pending'
                      ? 'is-pending'
                      : `is-done outcome-${slot.outcome}`;
                const shortMoveLabel = english ? this.moveLabel(shownMove).slice(0, 6) : def.shortLabel.slice(0, 4);
                const badgeText = isFeintFlip
                  ? this.t('페인트!', 'Feint!')
                  : isActive
                    ? shortMoveLabel
                    : slot.outcome === 'hit'
                      ? this.t('적중', 'Hit')
                      : slot.outcome === 'dodge'
                        ? this.t('회피', 'Dodge')
                        : slot.outcome === 'whiff'
                          ? this.t('헛침', 'Miss')
                          : slot.outcome === 'done'
                            ? this.t('완료', 'Done')
                            : slot.outcome === 'skipped'
                              ? '—'
                              : shortMoveLabel;
                return `
                  <div class="tl-slot side-${slot.actor} ${stateCls} ${isFeintFlip ? 'is-feint-flip' : ''}">
                    <span class="tl-side-pill">${slot.actor === 'player' ? this.t('나', 'You') : this.t('적', 'Foe')}</span>
                    <span class="tl-icon">${moveIconSvg(shownMove, def.accent)}</span>
                    <span class="tl-badge">${badgeText}</span>
                  </div>
                `;
              })
              .join('');
            return `
              <div class="tl-beat-group">
                <span class="tl-beat-tag">B${bIdx + 1}</span>
                ${slots}
              </div>
            `;
          })
          .join('');

        const curStep = s.activeTimelineIdx >= 0 ? s.activeTimelineIdx + 1 : 1;
        teleEl.innerHTML = `
          <div class="telegraph-meta-row">
            <span class="boss-live-chip">⚡ ${this.t(`교전 순서 (${curStep}/6) · 파랑=나 / 빨강=적`, `Action Order (${curStep}/6) · Blue: You / Red: Opponent`)}</span>
            <span class="telegraph-hint">B1→B2→B3</span>
          </div>
          <div class="timeline-6">${groupsHtml}</div>
        `;
      } else {
        const slotsHtml = s.enemyPlan
          .map((beat, idx) => {
            const active = s.activeBeatIndex === idx ? 'active-beat' : '';
            const inspected = s.inspectedEnemyBeat === idx ? 'inspected-beat' : '';
            if (beat.hidden) {
              if (beat.hintKind) {
                const isFast = beat.hintKind === 'fast';
                return `
                  <button type="button" class="beat-slot hint-beat hint-${beat.hintKind} clickable ${active} ${inspected}" data-enemy-beat="${idx}">
                    <span class="beat-num">B${idx + 1}</span>
                    <span class="beat-speed ${isFast ? 'spd-3' : 'spd-1'}">${isFast ? '⚡⚡⚡+' : '⚡~⚡⚡'}</span>
                    <span class="beat-label" style="color:${isFast ? '#38bdf8' : '#fb923c'}">${isFast ? ui.fast : ui.heavy}</span>
                    <span class="beat-sub">${isFast ? ui.fastHint : ui.heavyHint}</span>
                  </button>
                `;
              }
              return `
                <button type="button" class="beat-slot hidden-beat clickable ${active} ${inspected}" data-enemy-beat="${idx}">
                  <span class="beat-num">B${idx + 1}</span>
                  <span class="beat-speed">?</span>
                  <span class="beat-label" style="color:var(--purple)">???</span>
                  <span class="beat-sub">${ui.hidden}</span>
                </button>
              `;
            }
            const shownMove =
              beat.isFeint && !beat.feintRevealed && beat.displayMove ? beat.displayMove : beat.move;
            const def = MOVES[shownMove];
            const feintCls = beat.isFeint
              ? beat.feintRevealed
                ? 'feint-exposed'
                : 'feint-tell'
              : '';
            const scoutTag = beat.isFeint
              ? beat.feintRevealed
                ? this.t(' · 페인트간파', ' · Feint read')
                : ' ~'
              : beat.scouted
                ? this.t(' · 간파', ' · Scouted')
                : '';
            const barrageCls = shownMove === 'magnum_barrage' ? 'barrage-beat' : '';
            return `
              <button type="button" class="beat-slot clickable ${active} ${inspected} ${feintCls} ${barrageCls}" data-enemy-beat="${idx}">
                <span class="beat-num">B${idx + 1}</span>
                <span class="beat-speed bolts spd-${def.speed}">${speedBolts(def.speed)}${beat.isFeint && !beat.feintRevealed ? '~' : ''}</span>
                <span class="beat-label" style="color:${def.accent}">${moveIconSvg(shownMove, def.accent)} ${this.moveLabel(shownMove)}</span>
                <span class="beat-sub">${def.id === 'origin_counter_jab' ? this.t('3칸 이상 회피 · 위빙 불가', 'Stay 3+ tiles away · Cannot be slipped') : def.id === 'judgment_ray' ? this.t('2칸 이내 선공으로 저지', 'Interrupt with a faster hit within 2 tiles') : def.unslippable ? this.t('위빙불가·1~2칸중단!', 'Cannot be slipped' + (def.interruptible ? ' · Interrupt with a faster hit' : '')) : def.kind === 'attack' ? `${def.minRange}~${def.maxRange}${ui.tiles} · ${def.damage}${ui.damage}` : def.gunLabel}${scoutTag}</span>
                ${s.towerFloor === 190 && s.enemyPlan[idx - 1]?.move === 'judgment_ray' ? `<span class="beat-sub">${this.t('저지 시 두 박자 · 훅 3칸', 'Interrupt to open two beats · Hook reaches 3 tiles')}</span>` : ''}
              </button>
            `;
          })
          .join('');

        const closingPressure = originDuel ? getOriginClosingPressure(s.enemy, s.player) : 0;
        const closingBadge = closingPressure
          ? `<span class="mutator-pill" title="${this.t('첫 목숨에서 초대의 HP가 절반 이하로 시작한 턴의 일반 공격 강화', 'His basic attacks gain damage if he starts the turn at half HP or less before offering a revival.')}">${this.t('마무리 압박', 'Closing Pressure')} +${closingPressure}</span>`
          : '';
        const towerAtk = originDuel ? ORIGIN_DUEL_ATTACK_BONUS : getTowerAttackBonus(s.towerFloor);
        const towerAtkBadge =
          towerAtk > 0
            ? `<span class="mutator-pill" style="border-color:#f97316;color:#fdba74;cursor:default">${this.t(`⚔️ 초월 위력 +${towerAtk}`, `⚔️ Tower Power +${towerAtk}`)}</span>`
            : '';
        const realmPillBadge = activeRealm
          ? `<button type="button" class="mutator-pill ${s.inspectedRealm ? 'is-active' : ''}" id="btn-inspect-realm" style="border-color:${activeRealm.accent};color:${activeRealm.accent}">${this.t(activeRealm.lawName, ENGLISH_REALM_RULES[activeRealm.id].name)} ⓘ</button>`
          : '';
        const mutRowHtml =
          s.activeMutators.length > 0 || towerAtk > 0 || activeRealm
            ? `<div class="mutator-pills-row">${realmPillBadge}${towerAtkBadge}${closingBadge}${s.activeMutators
                .map((mid) => {
                  const m = MUTATORS[mid];
                  const activeCls = s.inspectedMutator === mid ? 'is-active' : '';
                  return `<button type="button" class="mutator-pill ${activeCls}" data-mutator="${mid}" style="border-color:${m.accent};color:${m.accent}">${m.icon} ${this.t(m.name, ENGLISH_MUTATORS[mid].name)}</button>`;
                })
                .join('')}</div>`
            : '';

        teleEl.innerHTML = `
          <div class="telegraph-meta-row">
            <span class="boss-live-chip">${english ? this.englishBossBadge() : this.getCompactBossBadge()}</span>
            <span class="telegraph-hint">${this.t('탭 = 범위', 'Tap for range')}</span>
          </div>
          ${mutRowHtml}
          <div class="beat-row">${slotsHtml}</div>
        `;

        teleEl.querySelector('#btn-inspect-realm')?.addEventListener('click', () => {
          sfx.playClick();
          this.state.inspectedRealm = !this.state.inspectedRealm;
          this.state.inspectedMutator = null;
          this.state.inspectedEnemyBeat = null;
          this.state.inspectedPerk = null;
          this.state.inspectedRelic = null;
          this.renderUI();
        });
        teleEl.querySelectorAll<HTMLButtonElement>('[data-mutator]').forEach((btn) => {
          btn.addEventListener('click', () => {
            sfx.unlock();
            sfx.playClick();
            const mid = btn.dataset.mutator as MutatorId;
            this.state.inspectedEnemyBeat = null;
            this.state.inspectedPerk = null;
            this.state.inspectedRelic = null;
            this.state.inspectedMutator = this.state.inspectedMutator === mid ? null : mid;
            this.renderUI();
          });
        });

        teleEl.querySelectorAll<HTMLButtonElement>('[data-enemy-beat]').forEach((btn) => {
          const idx = Number(btn.dataset.enemyBeat);
          btn.addEventListener('click', () => this.toggleInspectEnemyBeat(idx));
          btn.addEventListener('mouseenter', () => {
            if (s.mode === 'playing') this.applyEnemyBeatPreview(idx);
          });
          btn.addEventListener('mouseleave', () => {
            if (s.mode === 'playing') this.applyEnemyBeatPreview(this.state.inspectedEnemyBeat);
          });
        });
      }
    }

    // 3. Single Compact Bottom Banner (Inspector OR Short Tip / Log + Combo Pills)
    const logEl = this.root.querySelector('#log-banner');
    if (logEl) {
      const inspectorHtml = s.mode === 'playing' ? this.getInspectorBannerHtml() : null;
      if (inspectorHtml) {
        logEl.classList.add('inspecting');
        logEl.innerHTML = inspectorHtml;
      } else {
        logEl.classList.remove('inspecting');
        const combos =
          s.mode === 'playing'
            ? detectPlannedCombos(
                s.playerPlan,
                s.enemyPlan,
                s.perks,
                s.enemy.shield,
                Math.abs(s.enemy.pos - s.player.pos),
                activeRealm?.id ?? null,
              )
            : [];
        const pills = combos
          .map((combo) => {
            const label = english ? englishEffect(combo) : combo;
            if (!label) return '';
            const warning = /주의|피로|불가/.test(combo);
            return `<span class="combo-pill ${warning ? 'warn' : ''}">${label}</span>`;
          })
          .join('');
        logEl.innerHTML = `
          <span class="log-text">${this.displayLog()}</span>
          ${pills ? `<div class="combo-pills">${pills}</div>` : ''}
        `;
      }
    }

    // 4. Player Planner OR Highlight Replay Reel Panel
    const plannerEl = this.root.querySelector('#planner');
    if (plannerEl && s.mode === 'ko_replay' && s.replayReel.length > 0) {
      const clip = s.replayReel[s.replayIndex] ?? s.replayReel[0];
      const def = MOVES[clip.featuredMove];
      const isWin = clip.winner === 'player' || !clip.isKo;
      const nextLabel =
        s.replayReturnTo === 'victory'
          ? '우승 화면으로 ▶'
          : s.replayReel[s.replayReel.length - 1]?.winner === 'player'
            ? s.roundIndex >= currentEnemies.length - 1
              ? '우승 결과 보기 ▶'
              : '보상 고르기 ▶'
            : '결과 확인 ▶';

      const tabsHtml =
        s.replayReel.length > 1
          ? `<div class="replay-tabs">${s.replayReel
              .map(
                (c, i) => `
                  <button type="button" class="replay-tab ${i === s.replayIndex ? 'active' : ''} ${c.isKo ? 'ko' : ''}" data-clip="${i}">
                    ${i + 1}. ${s.replayReturnTo === 'victory' ? `R${c.roundIndex + 1} ` : ''}${english ? (c.isKo ? 'K.O.' : 'Highlight') : c.shortTab}
                  </button>
                `,
              )
              .join('')}</div>`
          : '';

      const tagsHtml = clip.bonusTags
        .map(tag => english ? englishEffect(tag) : tag)
        .filter(Boolean)
        .map(tag => `<span class="combo-pill">${tag}</span>`)
        .join('');

      plannerEl.innerHTML = `
        <div class="replay-panel">
          ${tabsHtml}
          <div class="replay-card ${isWin ? '' : 'defeat'}">
            <div class="replay-head">
              <span class="replay-title">${english ? (clip.isKo ? 'Knockout Replay' : 'Fight Highlight') : clip.title}</span>
              <span class="replay-loop-tag">${english ? 'Replay' : s.replayStatusText || clip.badge}</span>
            </div>
            <div class="replay-move-row">
              <div class="replay-move-left">
                ${moveIconSvg(clip.featuredMove, def.accent)}
                <div style="min-width:0">
                  <div style="font-size:12px;font-weight:900;color:${def.accent}">${this.moveLabel(clip.featuredMove)}${english ? '' : ` (${def.gunLabel})`}</div>
                  <div style="font-size:10px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${english ? (clip.winner === 'player' ? 'Player victory' : clip.isKo ? 'Opponent victory' : 'Fight highlight') : clip.subtitle}</div>
                </div>
              </div>
              <span class="replay-dmg">${clip.totalDamage > 0 ? `-${clip.totalDamage} HP` : 'K.O.'}</span>
            </div>
            ${tagsHtml ? `<div class="replay-tags">${tagsHtml}</div>` : ''}
          </div>
          <div class="replay-actions">
            <button class="replay-again-btn" id="btn-replay-again">${this.t('현재 장면 다시', 'Replay Clip')}</button>
            <button class="fight-btn" id="btn-replay-next">${this.t(nextLabel, 'Continue')}</button>
          </div>
        </div>
      `;

      plannerEl.querySelectorAll<HTMLButtonElement>('[data-clip]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sfx.unlock();
          sfx.playClick();
          void this.runHighlightReel(Number(btn.dataset.clip), false);
        });
      });

      plannerEl.querySelector('#btn-replay-again')?.addEventListener('click', () => {
        sfx.unlock();
        void this.runHighlightReel(this.state.replayIndex, false);
      });
      plannerEl.querySelector('#btn-replay-next')?.addEventListener('click', () => {
        void this.finishKoReplay();
      });
    } else if (plannerEl) {
      const getPlannedSpeed = (moveId: MoveId, prevMove: MoveId | null, targetMarked: boolean): { speed: number; boosted: boolean } => {
        const base = MOVES[moveId].speed;
        if ((moveId === 'upper' || moveId === 'hook') && prevMove === 'jab') return { speed: 3, boosted: true };
        if (moveId === 'cross' && targetMarked) {
          return { speed: hasPerk(s.perks, 'quick_draw') ? 3 : 2, boosted: true };
        }
        if (prevMove === moveId && MOVES[moveId].kind === 'attack') {
          if (moveId === 'cross' && hasPerk(s.perks, 'godslayer_rail')) return { speed: 3, boosted: true };
          if (hasPerk(s.perks, 'chrono_mag')) return { speed: Math.min(4, base + 1), boosted: true };
        }
        return { speed: base, boosted: false };
      };

      const playerSlotsHtml = [0, 1, 2]
        .map((idx) => {
          const moveId = s.playerPlan[idx];
          const active = s.activeBeatIndex === idx ? 'active-beat' : '';
          const isNextSlot = idx === s.playerPlan.length && s.mode === 'playing';
          if (!moveId) {
            return `
              <div class="beat-slot ${active} ${isNextSlot ? 'next-slot' : ''}">
                <span class="beat-num">B${idx + 1}</span>
                <span class="beat-label" style="color:${isNextSlot ? '#fde047' : '#5c4d62'}">${isNextSlot ? ui.choosing : ui.emptySlot}</span>
                <span class="beat-sub">${ui.chooseMove}</span>
              </div>
            `;
          }
          const def = MOVES[moveId];
          const ammoAfter = ammoTimeline[idx];
          const prevSlotMove = idx > 0 ? s.playerPlan[idx - 1] : null;
          const markedByIdx = s.enemy.markStacks > 0 || s.playerPlan.slice(0, idx).includes('jab');
          const sp = getPlannedSpeed(moveId, prevSlotMove, markedByIdx);
          const isRevSlot =
            (s.enemy.spriteId === 'chronos' || s.activeMutators.includes('mut_tempo')) &&
            s.enemy.tempoReversedBeat === idx;
          const ord = getTurnOrderBadge(sp.speed, s.enemyPlan[idx], isRevSlot);
          const arkRepeat = s.towerFloor === 181 && s.playerPlan.indexOf(moveId) < idx;
          const ammoOrWarning = arkRepeat ? '⚖️ ' + ui.repeatWarning : `${ui.ammoLeft} ${ammoAfter}`;
          return `
            <div class="beat-slot clickable ${active}" data-slot="${idx}">
              <span class="beat-num">B${idx + 1} <span class="ord-inline ${ord.cls}">${orderLabel(ord)}</span></span>
              <span class="beat-speed bolts spd-${sp.speed}${sp.boosted ? ' spd-boost-txt' : ''}">${speedBolts(sp.speed)}${sp.boosted ? '↑' : ''}</span>
              <span class="beat-label" style="color:${def.accent}">${moveIconSvg(moveId, def.accent)} ${this.moveLabel(moveId)}</span>
              <span class="beat-sub">${ammoOrWarning}</span>
            </div>
          `;
        })
        .join('');

      // Estimate distance, combo streak & setup context at the NEXT slot for live accuracy & turn-order preview
      let simPlanDist = Math.abs(s.enemy.pos - s.player.pos);
      let plannedAttackStreak = 0;
      for (const qm of s.playerPlan) {
        if (qm === 'step_in') simPlanDist = Math.max(1, simPlanDist - 1);
        if (qm === 'jab' && !hasPerk(s.perks, 'shuffle_jab')) simPlanDist = Math.max(1, simPlanDist - 1);
        if (qm === 'backstep' || qm === 'cross') simPlanDist = Math.min(6, simPlanDist + 1);
        if (MOVES[qm].kind === 'attack') plannedAttackStreak += 1;
        else plannedAttackStreak = 0;
      }
      const prevQueued = s.playerPlan.length > 0 ? s.playerPlan[s.playerPlan.length - 1] : null;
      const nextSlotIdx = s.playerPlan.length;
      const nextEnemyBeat = nextSlotIdx < 3 ? s.enemyPlan[nextSlotIdx] : undefined;

      const nextIsRev =
        (s.enemy.spriteId === 'chronos' || s.activeMutators.includes('mut_tempo')) &&
        s.enemy.tempoReversedBeat === nextSlotIdx;

      const overloadBeats = s.enemy.finaleOpening === 'metatron' ? 2 : s.enemy.metatronAftershock ? 1 : 0;
      const readyOverload = s.towerFloor === 190 && nextSlotIdx < overloadBeats
        && !s.playerPlan.some((move) => MOVES[move].kind === 'attack');
      const hookReach = readyOverload ? METATRON_OVERLOAD_HOOK_REACH : 0;
      const renderAttackBtn = (moveId: MoveId) => {
        const st = getEffectiveMoveStats(moveId, s.perks, true, s.relics, Boolean(s.enemy.rangeInverted));
        const isEmpLocked = s.enemy.hackedMove === moveId || s.enemy.abyssLockedMove === moveId;
        const affordable =
          !isEmpLocked &&
          s.mode === 'playing' &&
          s.playerPlan.length < 3 &&
          canAffordMoveAt(s.player.ammo, s.player.maxAmmo, s.playerPlan, moveId, s.enemyPlan, effGym, odActive, readyResearch);
        const maxRange = st.maxRange + (moveId === 'hook' ? hookReach : 0);
        const rangeText = `${st.advanceBefore ? (english ? 'Step+' : '전진+') : ''}${st.minRange}~${maxRange}${ui.tiles}${s.enemy.rangeInverted ? '🔄' : ''}`;
        const adaptLv = s.enemy.spriteId === 'philosopher' ? (s.enemy.adaptedMoves[moveId] ?? 0) : 0;
        const distAfterAdv = Math.max(1, simPlanDist - st.advanceBefore);
        const accPreview =
          readyOverload || odActive || ((moveId === 'jab' || moveId === 'cross') && hasPerk(s.perks, 'pierce_scope'))
            ? { chance: 1, isFarUpper: false }
            : getPlayerAttackAccuracy({
                move: moveId,
                distAfterAdvance: distAfterAdv,
                targetMarked: s.enemy.markStacks > 0 || prevQueued === 'jab',
                targetExposed: s.enemy.exposed,
                targetHasGuardOrShield: s.enemy.shield > 0 || s.enemy.guarding,
                counterReady: s.player.counterReady || prevQueued === 'slip',
                hadJabSetup: prevQueued === 'jab',
                hadHookSetup: prevQueued === 'hook',
                hadStepInSetup: prevQueued === 'step_in',
                hadBackstepSetup: prevQueued === 'backstep',
                comboChain: plannedAttackStreak,
                playerPerks: s.perks,
                gymLevels: effGym,
              });
        const accPct = Math.round(accPreview.chance * 100);
        const accCls = accPct >= 100 ? 'acc-100' : accPct >= 85 ? 'acc-hi' : accPct <= 60 ? 'acc-low' : 'acc-mid';
        const isKageWeak =
          s.enemy.spriteId === 'kage' &&
          (s.enemy.cloneStacks ?? 0) > 0 &&
          s.enemy.kageWeakness === moveId;
        const isValkyrieAntiAir =
          Boolean(s.enemy.airborne) && (moveId === 'jab' || moveId === 'cross');
        const isZeroDayScan =
          (s.enemy.stealthGlitchTiles?.length ?? 0) > 0 && (moveId === 'jab' || moveId === 'cross');
        const isMusashiBreak =
          s.enemy.spriteId === 'musashi' &&
          ((s.enemy.musashiStance === 'heaven' && (moveId === 'hook' || moveId === 'upper')) ||
            (s.enemy.musashiStance === 'earth' && (moveId === 'jab' || moveId === 'cross')));
        const comboHint =
          plannedAttackStreak >= 2
            ? this.t('🔥3타!', '🔥3-Hit!')
            : prevQueued === 'jab' && moveId === 'cross'
              ? this.t('원투+3', '1-2 +3')
              : prevQueued === 'jab' && moveId === 'upper'
                ? this.t('셋업↑', 'Setup↑')
                : prevQueued === 'jab' && moveId === 'hook'
                  ? this.t('+1탄↑', '+1 Ammo↑')
                  : prevQueued === 'hook' && moveId === 'upper'
                    ? this.t('바디+2', 'Body +2')
                    : null;
        const trait = isEmpLocked
          ? this.t('🔒기술 봉인', '🔒Locked')
          : moveId === 'hook' && hookReach > 0
            ? rangeText
            : isZeroDayScan
              ? this.t('🔍스캔+3!', '🔍Scan +3!')
              : isKageWeak
                ? this.t('🎯분신약점!', '🎯Clone Weak!')
                : isValkyrieAntiAir
                  ? this.t('🚀격추+2!', '🚀Anti-Air +2!')
                  : isMusashiBreak
                    ? s.enemy.musashiStance === 'heaven'
                      ? this.t('☀️천파훼+2!', '☀️Break +2!')
                      : this.t('🌙지파훼+2!', '🌙Break +2!')
                    : comboHint ??
                      (adaptLv > 0
                        ? this.t(`학습Lv${adaptLv}`, `Adapt Lv${adaptLv}`)
                        : moveId === 'hook' && s.enemy.shield > 0
                          ? this.t(`실드x${s.enemy.shield}파쇄!`, `Break x${s.enemy.shield}!`)
                          : rangeText);
        const hookHotCls = isEmpLocked
          ? 'emp-locked'
          : (moveId === 'hook' && s.enemy.shield > 0) ||
              comboHint ||
              isKageWeak ||
              isValkyrieAntiAir ||
              isZeroDayScan ||
              isMusashiBreak
            ? 'hook-hot'
            : '';
        const markedForNext = s.enemy.markStacks > 0 || s.playerPlan.includes('jab');
        const sp = getPlannedSpeed(moveId, prevQueued, markedForNext);
        const ord = nextSlotIdx < 3 ? getTurnOrderBadge(sp.speed, nextEnemyBeat, nextIsRev) : null;

        return `
          <button class="move-btn ${hookHotCls}" data-move="${moveId}" style="--accent:${st.accent}" ${affordable ? '' : 'disabled'}>
            <div class="move-top">
              <div class="move-title-wrap">
                ${moveIconSvg(moveId, st.accent)}
                <div class="move-name" style="color:${st.accent}">${this.moveLabel(moveId)}</div>
              </div>
              <div class="move-badges">
                ${isEmpLocked ? `<span class="move-cost emp-badge">🔒${ui.locked}</span>` : `<span class="bolts spd-${sp.speed}${sp.boosted ? ' spd-boost-txt' : ''}">${speedBolts(sp.speed)}${sp.boosted ? '↑' : ''}</span><span class="move-cost">${odActive ? this.t('0탄!', '0 ammo!') : this.t(`-${st.ammoCost}탄`, `-${st.ammoCost} ammo`)}</span>`}
              </div>
            </div>
            <div class="move-chips">
              ${!isEmpLocked && ord && ord.cls !== 'ord-unk' ? `<span class="stat-chip ord-chip ${ord.cls}">${orderLabel(ord)}</span>` : ''}
              <span class="stat-chip dmg">${st.damage + getGymAttackDamageBonus(moveId, effGym)}${ui.damage}</span>
              <span class="stat-chip acc ${accCls}">${accPct}%</span>
              <span class="stat-chip ${comboHint || isKageWeak || isValkyrieAntiAir || isZeroDayScan ? 'combo-hot-chip' : isEmpLocked ? 'emp-chip' : ''}" style="${adaptLv > 0 && !comboHint && !isEmpLocked ? 'color:#f87171;border-color:#991b1b' : ''}">${trait}</span>
            </div>
          </button>
        `;
      };

      const renderFootworkBtn = (moveId: MoveId) => {
        const st = getEffectiveMoveStats(moveId, s.perks, true);
        const locked = s.enemy.abyssLockedMove === moveId;
        const affordable = !locked && s.mode === 'playing' && s.playerPlan.length < 3;
        const sub =
          moveId === 'slip'
            ? ui.dodge
            : moveId === 'step_in'
              ? ui.advance
              : hasPerk(s.perks, 'phantom_backstep')
                ? ui.phantomRetreat
                : ui.retreat;
        const backstepBonusNow =
          moveId === 'backstep' && effGym.backstep >= 3 && !s.playerPlan.includes('backstep');
        const gainBadge = moveId === 'slip' ? this.t('+2탄', '+2 ammo') : `+${st.ammoGain + (backstepBonusNow ? 1 : 0)}`;
        const ord = nextSlotIdx < 3 ? getTurnOrderBadge(st.speed, nextEnemyBeat, nextIsRev) : null;

        return `
          <button class="move-btn footwork-btn" data-move="${moveId}" style="--accent:${st.accent}" ${affordable ? '' : 'disabled'}>
            <div class="move-top">
              <div class="move-title-wrap">
                ${moveIconSvg(moveId, st.accent)}
                <span class="move-name" style="color:${st.accent}">${this.moveLabel(moveId)}</span>
              </div>
              <span class="move-cost gain">${locked ? '🔒 ' + ui.locked : gainBadge}</span>
            </div>
            <div class="move-chips">
              <span class="bolts spd-${st.speed}">${speedBolts(st.speed)}</span>
              ${ord && ord.cls !== 'ord-unk' ? `<span class="stat-chip ord-chip ${ord.cls}">${orderLabel(ord)}</span>` : `<span class="stat-chip">${sub}</span>`}
            </div>
          </button>
        `;
      };

      const availFusions = getAvailableFusions(s.perks);
      const relicsHtml = s.relics
        .map(
          (id) =>
            `<button type="button" class="perk-chip mythic ${s.inspectedRelic === id ? 'active' : ''}" data-owned-relic="${id}" style="border-color:${RELICS[id].accent}">${RELICS[id].icon}${this.relicCopy(id).name}</button>`,
        )
        .join('');
      const ownedHtml =
        s.perks.length > 0 || s.relics.length > 0
          ? `<div class="owned-perks">
              <span class="perk-slot-counter">${s.perks.length}/${MAX_PERK_SLOTS}</span>
              ${relicsHtml}
              ${s.perks
                .map(
                  (id) =>
                    `<button type="button" class="perk-chip ${PERKS[id].isFusion ? 'mythic' : ''} ${s.inspectedPerk === id ? 'active' : ''}" data-owned-perk="${id}" style="border-color:${PERKS[id].accent}">${this.perkCopy(id).name}</button>`,
                )
                .join('')}
              ${
                availFusions.length > 0
                  ? `<button type="button" class="fusion-trigger-btn" id="btn-open-fusion">${this.t(`✨ 결합 (${availFusions.length})`, `✨ Fuse (${availFusions.length})`)}</button>`
                  : `<button type="button" class="fusion-book-btn" id="btn-open-fusion" title="${this.t('신화 결합 도감', 'Mythic Fusion Book')}">${this.t('✨도감', '✨Book')}</button>`
              }
            </div>`
          : '';

      const odPct = Math.min(100, s.player.overdrive ?? 0);
      const odBtnHtml = odReady
        ? `<button type="button" class="overdrive-btn ${odActive ? 'is-on' : 'is-ready'}" id="btn-overdrive">🔥 OVERDRIVE ${odActive ? 'ON!' : this.t('발동!', 'READY!')}</button>`
        : `<span class="overdrive-pill" title="${this.t('적중+15 / 회피·파쇄+25 / 피격+15 → 100% 시 0탄·필중·막타+3!', 'Hit +15 / Slip or Shield Break +25 / Hit Taken +15 → At 100%: 0 ammo, guaranteed hits & +3 finisher!')}">⚡OD ${odPct}%</span>`;

      plannerEl.innerHTML = `
        <div class="planner-head">
          <span>${ui.playerPlan} · <strong style="color:#fde047">⚡${ui.priority}</strong></span>
          ${odBtnHtml}
          <span>${ui.ammo} ${s.player.ammo}→<strong style="color:var(--brass)">${projectedEndAmmo}</strong></span>
        </div>
        <div class="beat-row">${playerSlotsHtml}</div>
        ${ownedHtml}
        <div class="move-grid-attacks">
          ${PLAYER_ATTACK_MOVES.map((m) => renderAttackBtn(m)).join('')}
        </div>
        <div class="move-grid-footwork">
          ${PLAYER_FOOTWORK_MOVES.map((m) => renderFootworkBtn(m)).join('')}
        </div>
        <div class="action-bar">
          <button class="clear-btn" id="btn-clear" ${s.mode === 'playing' && s.playerPlan.length > 0 ? '' : 'disabled'}>${ui.clear}</button>
          <button class="fight-btn" id="btn-fight" ${s.mode === 'playing' && s.playerPlan.length === 3 ? '' : 'disabled'}>
            ${s.mode === 'resolving' ? ui.resolving : s.playerPlan.length === 3 ? ui.fight : `${ui.selectMoves} (${s.playerPlan.length}/3)`}
          </button>
        </div>
      `;

      plannerEl.querySelectorAll<HTMLElement>('[data-slot]').forEach((el) => {
        el.addEventListener('click', () => this.removeMoveAt(Number(el.dataset.slot)));
      });

      plannerEl.querySelectorAll<HTMLButtonElement>('[data-owned-perk]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.state.inspectedRelic = null;
          this.toggleInspectPerk(btn.dataset.ownedPerk as PerkId);
        });
      });
      plannerEl.querySelectorAll<HTMLButtonElement>('[data-owned-relic]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sfx.unlock();
          sfx.playClick();
          this.state.inspectedEnemyBeat = null;
          this.state.inspectedPerk = null;
          const rid = btn.dataset.ownedRelic as RelicId;
          this.state.inspectedRelic = this.state.inspectedRelic === rid ? null : rid;
          this.renderUI();
        });
      });
      plannerEl.querySelector('#btn-open-fusion')?.addEventListener('click', () => {
        sfx.unlock();
        sfx.playClick();
        this.state.showFusion = true;
        this.renderUI();
      });

      plannerEl.querySelector('#btn-overdrive')?.addEventListener('click', () => {
        if (this.state.mode !== 'playing' || (this.state.player.overdrive ?? 0) < 100) return;
        sfx.unlock();
        this.state.player.overdriveActive = !this.state.player.overdriveActive;
        if (this.state.player.overdriveActive) sfx.playOverdriveActivate();
        else sfx.playClick();
        this.syncStageBgm(false);
        this.state.logLine = this.state.player.overdriveActive
          ? '🔥 OVERDRIVE 발동!! 이번 턴 탄창 소모 0 · 명중 100% · 마지막 공격 +3뎀!'
          : '오버드라이브 발동 취소 (다음 턴으로 보존)';
        this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, false);
        this.renderUI();
      });

      plannerEl.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((btn) => {
        const moveId = btn.dataset.move as MoveId;
        btn.addEventListener('click', () => this.queueMove(moveId));
        btn.addEventListener('mouseenter', () => {
          const st = getEffectiveMoveStats(moveId, s.perks, true, s.relics, Boolean(s.enemy.rangeInverted));
          if (st.kind === 'attack') {
            this.ringCanvas?.setRangePreview({
              side: 'player',
              minRange: st.minRange,
              maxRange: st.maxRange + (moveId === 'hook' ? hookReach : 0),
              advanceBefore: st.advanceBefore,
              accent: st.accent,
              label: st.name,
            });
          } else {
            this.ringCanvas?.setRangePreview(null);
          }
        });
        btn.addEventListener('mouseleave', () => {
          this.applyEnemyBeatPreview(this.state.inspectedEnemyBeat);
        });
      });

      plannerEl.querySelector('#btn-clear')?.addEventListener('click', () => {
        sfx.playClick();
        this.state.playerPlan = [];
        this.renderUI();
      });

      plannerEl.querySelector('#btn-fight')?.addEventListener('click', () => {
        void this.executeTurn();
      });
    }

    this.renderModal();
  }

  private renderResearchGym(slot: Element): void {
    const meta = this.meta;
    const owned = meta.perkResearch ?? [];
    const researchRows = PERK_RESEARCH_IDS.map((id) => {
      const def = PERK_RESEARCH[id];
      return `
        <div class="gym-row">
          <div class="gym-row-info">
            <strong>${this.perkCopy(id).name}</strong>
            <div class="gym-row-desc">${this.t(def.desc, ENGLISH_RESEARCH[id])}</div>
          </div>
          <button type="button" class="icon-btn" data-research-buy="${id}" ${canPurchasePerkResearch(meta, id) ? '' : 'disabled'}>
            ${owned.includes(id) ? this.t('연구 완료', 'Researched') : def.cost + ' PT'}
          </button>
        </div>
      `;
    }).join('');
    const regularOptions = REGULAR_RESEARCH_IDS.filter((id) => owned.includes(id))
      .map((id) => `<option value="${id}">${this.perkCopy(id).name}</option>`).join('');
    const fusionOptions = FUSION_RESEARCH_IDS.filter((id) => owned.includes(id))
      .map((id) => `<option value="${id}">${this.perkCopy(id).name}</option>`).join('');
    const reservationOptions = getDraftableBasePerks([])
      .map((id) => `<option value="${id}">${this.perkCopy(id).name}</option>`).join('');
    const hp = getCheckpointStarterMaxHp(RESEARCH_START_FLOOR) + getEffectiveTranscendentLevels(meta).iron_heart * 4;
    slot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card gym-modal">
          <h2 class="modal-title">${this.t('특전 연구', 'Perk Research')} · 🏆 ${meta.points} PT</h2>
          <div class="help-tabs" aria-label="${this.t('체육관 메뉴', 'Gym menu')}">
            <button type="button" class="help-tab-btn" data-gym-tab="basic">🏋️ ${this.t('기본 기술', 'Basic Training')}</button>
            <button type="button" class="help-tab-btn" data-gym-tab="transcendent">⚡ ${this.t('초월 한계돌파', 'Limit Break')}</button>
            <button type="button" class="help-tab-btn active" aria-current="page">${this.t('특전 연구', 'Perk Research')}</button>
          </div>
          <div class="gym-list">${researchRows}</div>
          <form id="research-run-form" class="research-run-form">
            <h3>${this.t('181~200층 연구 연전 · 시작 HP', 'Research Run · Floors 181–200 · Starting HP')} ${hp}</h3>
            <p class="modal-sub">${this.t('190·200층 도착 후에는 해당 보스 앞에서 재도전할 수 있습니다. 연구는 연전에서 해당 특전을 직접 획득하면 발동합니다.', 'You can retry the bosses on floors 190 and 200 once you reach them. Each research bonus activates when you earn its perk during the run.')}</p>
            <label>${this.t('일반 특전 연구', 'Regular Perk Research')}
              <select name="regular"><option value="">${this.t('선택 안 함', 'None')}</option>${regularOptions}</select>
            </label>
            <label>${this.t('합성 특성 연구', 'Fusion Perk Research')}
              <select name="fusion"><option value="">${this.t('선택 안 함', 'None')}</option>${fusionOptions}</select>
            </label>
            <label>${this.t('첫 드래프트 예약', 'Reserve a First Draft Pick')} · ${DRAFT_RESERVATION_COST} PT
              <select name="reservation" ${meta.points >= DRAFT_RESERVATION_COST && !meta.pureMode ? '' : 'disabled'}>
                <option value="">${this.t('예약 안 함', 'No Reservation')}</option>${reservationOptions}
              </select>
            </label>
            ${meta.pureMode ? `<p class="modal-sub">${this.t('기본 또는 초월 체육관에서 순정 모드를 끄면 연구 연전에 입장할 수 있습니다.', 'Turn off Pure Mode in the gym to start a Research Run.')}</p>` : ''}
            <button type="submit" class="fight-btn" ${meta.pureMode ? 'disabled' : ''}>${this.t('연구 연전 시작', 'Start Research Run')} · 0 PT</button>
          </form>
          <button type="button" class="primary-btn" id="btn-close-research">${this.t('링으로 돌아가기', 'Return to the Ring')}</button>
        </div>
      </div>
    `;
    slot.querySelectorAll<HTMLButtonElement>('[data-gym-tab]').forEach((button) => {
      button.addEventListener('click', () => {
        this.state.gymTab = button.dataset.gymTab === 'transcendent' ? 'transcendent' : 'basic';
        this.renderUI();
      });
    });
    slot.querySelectorAll<HTMLButtonElement>('[data-research-buy]').forEach((button) => {
      button.addEventListener('click', () => {
        const id = button.dataset.researchBuy;
        if (!isPerkResearchId(id)) return;
        const currentMeta = loadGymMeta();
        const next = purchasePerkResearch(currentMeta, id);
        if (next === currentMeta) return;
        if (!saveGymMeta(next)) {
          this.showToast(this.t('특전 연구를 저장할 수 없습니다.', 'Could not save perk research.'));
          return;
        }
        this.meta = next;
        sfx.playClick();
        this.renderUI();
      });
    });
    const form = slot.querySelector<HTMLFormElement>('#research-run-form');
    const reservation = form?.querySelector<HTMLSelectElement>('select[name="reservation"]');
    const start = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
    reservation?.addEventListener('change', () => {
      if (start) start.textContent = this.t('연구 연전 시작', 'Start Research Run') + ' · ' + (reservation.value ? DRAFT_RESERVATION_COST : 0) + ' PT';
    });
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!this.state.showGym || this.state.gymTab !== 'research') return;
      const data = new FormData(form);
      this.startTowerRun(RESEARCH_START_FLOOR, false, {
        regular: (data.get('regular') || undefined) as ResearchRunSetup['regular'],
        fusion: (data.get('fusion') || undefined) as ResearchRunSetup['fusion'],
        reservedPerk: (data.get('reservation') || undefined) as ResearchRunSetup['reservedPerk'],
      });
    });
    slot.querySelector('#btn-close-research')?.addEventListener('click', () => {
      sfx.playClick();
      this.state.showGym = false;
      this.renderUI();
    });
  }

  private renderModal(): void {
    const slot = this.root.querySelector('#modal-slot');
    if (!slot) return;
    const s = this.state;

    if (s.showTrueEnding) {
      const lines = this.language === 'en' ? ENGLISH_ORIGIN_ENDING : ORIGIN_ENDING;
      const handoff = this.originEndingStep === lines.length - 1;
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card true-ending">
            <h2 class="modal-title">🌌 GUNGLOVE · ${this.t('진엔딩', 'True Ending')}</h2>
            <canvas class="origin-ending-scene" id="origin-ending-scene" width="448" height="144" role="img" aria-label="${this.t('빨간 머리띠의 키드 볼트와 파란 머리띠의 초대의 플레이어', 'Kid Volt in a red headband and the First Player in a blue headband')}"></canvas>
            <p class="modal-sub">${handoff ? this.t('200층 정복 · 오리진 건틀릿 획득 · 효과 미정', 'Floor 200 cleared · Origin Gauntlet earned · Effect TBD') : this.t(ORIGIN_DUEL_NAME, 'The First Player')}</p>
            <p class="origin-ending-line" aria-live="polite">${lines[this.originEndingStep]}</p>
            ${handoff
              ? `<button type="button" class="primary-btn" id="btn-close-true-ending">${this.t('돌아가기', 'Back')}</button>`
              : `<button type="button" class="primary-btn" id="btn-next-true-ending">${this.t('계속', 'Continue')}</button>`}
          </div>
        </div>`;
      const canvas = slot.querySelector<HTMLCanvasElement>('#origin-ending-scene');
      if (canvas) drawOriginEnding(canvas, handoff);
      slot.querySelector('#btn-next-true-ending')?.addEventListener('click', () => {
        this.originEndingStep++;
        this.renderModal();
        slot.querySelector<HTMLElement>('#btn-next-true-ending, #btn-close-true-ending')?.focus();
      });
      slot.querySelector('#btn-close-true-ending')?.addEventListener('click', () => {
        s.showTrueEnding = false;
        this.renderUI();
      });
      return;
    }

    if (s.showOnboarding) {
      const ui = this.ui;
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title" style="color:var(--brass)">🥊 GUNGLOVE · ${ui.onboardingTitle}</h2>
            <p class="modal-sub">${ui.onboardingSubtitle}</p>
            <ul class="help-list onboarding-list">
              <li>${ui.onboardingPlan}</li>
              <li>${ui.onboardingSpeed}</li>
              <li>${ui.onboardingCounter}</li>
            </ul>
            <button class="fight-btn" id="btn-start-ring" style="width:100%;padding:12px">🔔 ${ui.start}</button>
          </div>
        </div>
      `;
      slot.querySelector('#btn-start-ring')?.addEventListener('click', () => this.dismissOnboarding());
      return;
    }

    if (s.showLeagues) {
      const cardsHtml = LEAGUE_ORDER.map((id, idx) => {
        const lg = LEAGUES[id];
        const isCurrent = s.leagueId === id && s.towerFloor === null;
        const clears = this.meta.clearsByLeague[id] ?? 0;
        const unlocked = isLeagueUnlocked(this.meta, id);
        const prevId = idx > 0 ? LEAGUE_ORDER[idx - 1] : null;
        const tierBadges: Record<LeagueId, string> = {
          arena: 'R1~5 · 입문',
          western: 'R6~10 · 중급',
          legends: 'R11~15 · 상급',
          martial: 'R16~20 · 상급+',
          cyber: 'R21~25 · 최상급',
          mythic: 'R26~30 · 최종 신화',
        };
        const rel = RELICS[getRelicForLeague(id)];
        const hasRel = this.meta.unlockedRelics.includes(rel.id);
        const lockNote = prevId
          ? this.t(
              `🔒 ${LEAGUES[prevId].shortLabel} 클리어 시 해금`,
              `🔒 Clear ${ENGLISH_LEAGUES[prevId]} to unlock`,
            )
          : '';
        return `
          <button type="button" class="league-card ${isCurrent ? 'is-current' : ''} ${unlocked ? '' : 'is-locked'}" data-select-league="${id}" ${unlocked ? '' : 'disabled'}>
            <div class="league-card-top">
              <span class="league-card-name">${unlocked ? '' : '🔒 '}${idx + 1}. ${this.t(lg.name, ENGLISH_LEAGUES[id])}</span>
              <span class="league-card-pt">+${lg.clearPt}PT · ${rel.icon}${hasRel ? '✓' : ''}</span>
            </div>
            <div class="league-card-sub">${this.t(lg.subtitle, ENGLISH_LEAGUE_SUBTITLES[id])}</div>
            <div class="league-card-meta">
              <span>${this.t(tierBadges[id], ENGLISH_LEAGUE_TIERS[id])}</span>
              <span>${unlocked ? this.t(`클리어 ${clears}회${isCurrent ? ' · 현재' : ''}`, `Clears: ${clears}${isCurrent ? ' · Current' : ''}`) : lockNote}</span>
            </div>
          </button>
        `;
      }).join('');

      const towerUnlocked = isAscensionTowerUnlocked(this.meta);
      const highestF = this.meta.highestTowerFloor ?? 31;
      const checkpointBtnsHtml = TOWER_CHECKPOINTS.filter((cp) => cp <= MAX_PLAYABLE_TOWER_FLOOR)
        .map((cp) => {
          const unlocked = towerUnlocked && cp <= highestF;
          const startHp = getCheckpointStarterMaxHp(cp) + getEffectiveTranscendentLevels(this.meta).iron_heart * 4;
          const label = `${getRealmForFloor(cp)?.icon ?? ''}${cp}F${cp === 91 ? ` · HP ${startHp}` : ''}`;
          return `<button type="button" class="tower-cp-btn ${s.towerFloor !== null && s.towerFloor >= cp && s.towerFloor < cp + 10 ? 'active' : ''}" data-tower-cp="${cp}" ${unlocked ? '' : 'disabled'}>${unlocked ? label : `🔒${cp}F`}</button>`;
        })
        .join('');

      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card gym-modal">
            <h2 class="modal-title">${this.t('🏆 토너먼트 & 초월·심연의 탑', '🏆 Leagues & Ascension / Abyss Tower')}</h2>
            <p class="modal-sub">${this.t(`1~6리그(R1~R30) 또는 초월의 탑(31F~100F) & 심연 계단(101F~${MAX_PLAYABLE_TOWER_FLOOR}F · 신규 세계관)을 선택하세요!`, `Choose Leagues 1–6 (R1–R30), the Ascension Tower (31F–100F), or the Abyss Staircase (101F–${MAX_PLAYABLE_TOWER_FLOOR}F).`)}</p>
            <div class="gym-list">
              ${cardsHtml}
              <div class="league-card tower-league-card ${s.towerFloor !== null ? 'is-current' : ''} ${towerUnlocked ? '' : 'is-locked'}">
                <div class="league-card-top">
                  <span class="league-card-name" style="color:#fde047">${towerUnlocked ? '' : '🔒 '}${this.t(`7. 🗼 초월·심연의 탑 (31F~${MAX_PLAYABLE_TOWER_FLOOR}F)`, `7. 🗼 Ascension & Abyss Tower (31F–${MAX_PLAYABLE_TOWER_FLOOR}F)`)}</span>
                  <span class="league-card-pt">${towerUnlocked ? this.t(`최고 ${Math.min(MAX_PLAYABLE_TOWER_FLOOR, highestF)}F · 👑4유물`, `Best ${Math.min(MAX_PLAYABLE_TOWER_FLOOR, highestF)}F · 👑4 Relics`) : this.t('🔒 미해금', '🔒 Locked')}</span>
                </div>
                <div class="league-card-sub">${towerUnlocked ? this.t('31~100F 초월의 탑 · 101~200F 심연의 계단 · 181~200F 기계 천국 아크·공허의 성좌', '31–100F Ascension Tower · 101–200F Abyss Staircase · 181–200F Mechanical Heaven & Void Constellation') : this.t('🔒 리그 6(신화 파이널) 클리어 시 초월의 탑 31F가 해금됩니다.', '🔒 Clear Mythic League (R30) to unlock Ascension Tower 31F.')}</div>
                <div class="tower-cp-row">${checkpointBtnsHtml}</div>
                ${this.meta.originUnassistedClear ? `<p class="league-card-sub" id="origin-achievement">${this.t(`🏆 업적 · ${ORIGIN_UNASSISTED_TITLE} · 200층 무부활 승리`, `🏆 Achievement · ${ENGLISH_ORIGIN_ACHIEVEMENT} · Floor 200 No-Revive`)}</p>` : ''}
                ${isTrueEndingUnlocked(this.meta) ? `<button type="button" class="reward-btn" id="btn-league-research">${this.t('181~200층 연구 연전', 'Research Run · Floors 181–200')}</button><button type="button" class="reward-btn" id="btn-replay-true-ending">🌌 ${this.t('진엔딩 다시 보기', 'Replay the True Ending')}</button>` : ''}
              </div>
            </div>
            <button class="primary-btn" id="btn-close-leagues">${this.ui.close}</button>
          </div>
        </div>
      `;
      slot.querySelector('#btn-league-research')?.addEventListener('click', () => {
        this.state.showLeagues = false;
        this.state.showGym = true;
        this.state.gymTab = 'research';
        this.renderUI();
      });
      slot.querySelectorAll<HTMLButtonElement>('[data-select-league]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.selectLeague as LeagueId;
          if (!isLeagueUnlocked(this.meta, id)) return;
          this.state.showLeagues = false;
          if (id === this.state.leagueId && this.state.towerFloor === null) {
            sfx.playClick();
            this.renderUI();
          } else {
            this.switchLeague(id, false);
          }
        });
      });
      slot.querySelector('#btn-replay-true-ending')?.addEventListener('click', () => {
        this.openOriginEnding();
      });
      slot.querySelectorAll<HTMLButtonElement>('[data-tower-cp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!isAscensionTowerUnlocked(this.meta)) return;
          const cp = Number(btn.dataset.towerCp);
          if (cp > (this.meta.highestTowerFloor ?? 31)) return;
          this.startTowerRun(cp, false);
        });
      });
      slot.querySelector('#btn-close-leagues')?.addEventListener('click', () => {
        sfx.playClick();
        this.state.showLeagues = false;
        this.renderUI();
      });
      return;
    }

    if (s.showFusion) {
      const avail = getAvailableFusions(s.perks);
      const readyHtml =
        avail.length > 0
          ? avail
              .map((r) => {
                const res = this.perkCopy(r.result);
                const a = this.perkCopy(r.ingredients[0]);
                const b = this.perkCopy(r.ingredients[1]);
                return `
                  <div class="fusion-card ready">
                    <div class="fusion-recipe-line">${a.name} + ${b.name} → <strong style="color:#fde047">${res.name}</strong></div>
                    <div class="perk-choice-desc">${res.desc}</div>
                    <button type="button" class="fight-btn fusion-do-btn" data-fuse="${r.result}">${this.t('✨ 지금 결합! (2슬롯 → 1슬롯 압축)', '✨ Fuse Now! (2 slots → 1 slot)')}</button>
                  </div>
                `;
              })
              .join('')
          : `<p class="modal-sub">${this.t(`현재 보유 특전(${s.perks.length}/${MAX_PERK_SLOTS})으로 바로 결합할 수 있는 레시피가 없습니다.<br/>아래 도감에서 재료를 모아 보세요!`, `No fusion recipe is ready with your current perks (${s.perks.length}/${MAX_PERK_SLOTS}).<br/>Collect matching ingredients from the book below.`)}</p>`;

      const bookHtml = FUSION_RECIPES.map((r) => {
        const res = this.perkCopy(r.result);
        const [idA, idB] = r.ingredients;
        const hasA = s.perks.includes(idA);
        const hasB = s.perks.includes(idB);
        const ownedRes = s.perks.includes(r.result);
        return `
          <div class="fusion-book-row ${ownedRes ? 'owned' : hasA || hasB ? 'partial' : ''}">
            <div class="fusion-book-head">
              <span style="color:${ownedRes ? '#4ade80' : '#fde047'};font-weight:900">${res.name}${ownedRes ? this.t(' (보유)', ' (Owned)') : ''}</span>
              <span class="fusion-ing-tags">
                <span class="${hasA ? 'has-ing' : ''}">${this.perkCopy(idA).name}</span> +
                <span class="${hasB ? 'has-ing' : ''}">${this.perkCopy(idB).name}</span>
              </span>
            </div>
            <div class="fusion-book-desc">${res.desc}</div>
          </div>
        `;
      }).join('');

      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card gym-modal">
            <h2 class="modal-title">${this.t('✨ 신화 스킬 결합 (FUSION)', '✨ Mythic Fusion')}</h2>
            <p class="modal-sub">${this.t('재료 특전 2개를 1개의 신화 특전으로 합체! 두 효과를 계승하고 빈 슬롯 1칸이 열립니다.', 'Merge two matching perks into one Mythic perk, keeping both effects and freeing one slot.')}</p>
            ${readyHtml}
            <div class="fusion-book-title">${this.t(`신화 결합 도감 (${FUSION_RECIPES.length}종)`, `Mythic Fusion Book (${FUSION_RECIPES.length})`)}</div>
            <div class="gym-list">${bookHtml}</div>
            <button class="primary-btn" id="btn-close-fusion">${this.ui.close}</button>
          </div>
        </div>
      `;
      slot.querySelectorAll<HTMLButtonElement>('[data-fuse]').forEach((btn) => {
        btn.addEventListener('click', () => this.applyFusion(btn.dataset.fuse as PerkId));
      });
      slot.querySelector('#btn-close-fusion')?.addEventListener('click', () => {
        sfx.playClick();
        this.state.showFusion = false;
        this.renderUI();
      });
      return;
    }

    if (s.showGym) {
      if (s.gymTab === 'research' && isTrueEndingUnlocked(this.meta)) {
        this.renderResearchGym(slot);
        return;
      }
      const transUnlocked = isTranscendentGymUnlocked(this.meta);
      const gymTab = s.gymTab === 'transcendent' && transUnlocked ? 'transcendent' : 'basic';
      const spentBasic = getTotalSpentPoints(this.meta.upgrades);
      const spentTrans = getTotalSpentTranscendentPoints(this.meta.transcendentUpgrades);
      const spent = gymTab === 'transcendent' ? spentTrans : spentBasic;

      const basicRowsHtml = ALL_GYM_SKILLS.map((id) => {
        const def = GYM_SKILL_DEFS[id];
        const lv = this.meta.upgrades[id] ?? 0;
        const maxLevel = getGymSkillMaxLevel(id, this.meta.highestTowerFloor);
        const cost = getUpgradeCost(lv, maxLevel);
        const canBuy = canUpgradeSkill(this.meta, id);
        const pips = Array.from({ length: maxLevel }, (_, i) => i)
          .map((i) => `<span class="gym-pip ${i < lv ? 'filled' : ''}" style="${i < lv ? `background:${def.accent}` : ''}"></span>`)
          .join('');
        const levelDescs = this.language === 'en' ? ENGLISH_BASIC_TRAINING[id] : def.levelDescs;
        const locked = lv >= maxLevel && Boolean(def.levelDescs[maxLevel]);
        const nextDesc =
          lv < maxLevel
            ? `${this.t('다음', 'Next')} Lv${lv + 1}: ${levelDescs[lv]}`
            : locked
              ? `${this.t(`${ATTACK_GYM_LV4_UNLOCK_FLOOR - 1}층 격파 시 Lv4 해금`, `Clear floor ${ATTACK_GYM_LV4_UNLOCK_FLOOR - 1} to unlock Lv4`)} · ${levelDescs[maxLevel]}`
              : `${this.t('MAX 마스터리', 'Mastered')}: ${levelDescs[maxLevel - 1]}`;
        return `
          <div class="gym-row">
            <div class="gym-row-left">
              ${moveIconSvg(id, def.accent)}
              <div class="gym-row-info">
                <div class="gym-row-head">
                  <span class="gym-skill-name" style="color:${def.accent}">${this.t(def.name, `${this.moveLabel(id)} Training`)}</span>
                  <span class="gym-pips">${pips}</span>
                  <span class="gym-lv-tag">Lv${lv}/${maxLevel}</span>
                </div>
                <div class="gym-row-desc">${nextDesc}</div>
              </div>
            </div>
            <button type="button" class="gym-buy-btn" data-gym-buy="${id}" ${canBuy ? '' : 'disabled'}>
              ${locked ? this.t('잠김', 'Locked') : cost === null ? 'MAX' : `${cost} PT`}
            </button>
          </div>
        `;
      }).join('');

      const transRowsHtml = ALL_TRANSCENDENT_SKILLS.map((id) => {
        const def = TRANSCENDENT_GYM_DEFS[id];
        const copy = this.language === 'en' ? ENGLISH_LIMIT_BREAKS[id] : def;
        const lv = this.meta.transcendentUpgrades?.[id] ?? 0;
        const cost = getTranscendentUpgradeCost(id, lv);
        const lockedByFloor = (this.meta.highestTowerFloor ?? 31) < def.unlockFloor;
        const canBuy = canUpgradeTranscendentSkill(this.meta, id);
        const pips = Array.from({ length: def.maxLevel }, (_, i) => i)
          .map((i) => `<span class="gym-pip ${i < lv ? 'filled' : ''}" style="${i < lv ? `background:${def.accent}` : ''}"></span>`)
          .join('');
        const descLine = lockedByFloor
          ? `🔒 ${this.t(`${def.unlockFloor}F 돌파 시 해금`, `Reach floor ${def.unlockFloor} to unlock`)} · ${copy.summary}`
          : lv > 0
            ? `${this.t('현재', 'Current')}: ${copy.levelDesc(lv)}${lv < def.maxLevel ? ` · (${copy.summary})` : ''}`
            : copy.summary;
        return `
          <div class="gym-row">
            <div class="gym-row-left">
              <span style="font-size:20px;line-height:1">${def.icon}</span>
              <div class="gym-row-info">
                <div class="gym-row-head">
                  <span class="gym-skill-name" style="color:${def.accent}">${copy.name}</span>
                  <span class="gym-pips">${pips}</span>
                  <span class="gym-lv-tag">Lv${lv}/${def.maxLevel}</span>
                </div>
                <div class="gym-row-desc">${descLine}</div>
              </div>
            </div>
            <button type="button" class="gym-buy-btn" data-trans-buy="${id}" ${canBuy ? '' : 'disabled'}>
              ${lockedByFloor ? `🔒${def.unlockFloor}F` : cost === null ? 'MAX' : `${cost} PT`}
            </button>
          </div>
        `;
      }).join('');

      const rowsHtml = gymTab === 'transcendent' ? transRowsHtml : basicRowsHtml;

      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card gym-modal">
            <h2 class="modal-title">${gymTab === 'transcendent' ? this.t('⚡ 초월 체육관 (한계돌파)', '⚡ Limit Break Gym') : this.t('트레이닝 체육관 (GYM)', 'Training Gym')}</h2>
            <div class="help-tabs" style="margin-bottom:6px">
              <button type="button" class="help-tab-btn ${gymTab === 'basic' ? 'active' : ''}" data-gym-tab="basic">🏋️ ${this.t('기본 기술', 'Basic Training')}</button>
              <button type="button" class="help-tab-btn ${gymTab === 'transcendent' ? 'active' : ''}" data-gym-tab="transcendent" ${transUnlocked ? '' : 'disabled'}>${transUnlocked ? this.t('⚡ 초월 한계돌파', '⚡ Limit Break') : this.t('🔒 초월 (100F 클리어)', '🔒 Limit Break (Clear Floor 100)')}</button>
              ${isTrueEndingUnlocked(this.meta) ? `<button type="button" class="help-tab-btn" data-gym-tab="research">${this.t('특전 연구', 'Perk Research')}</button>` : ''}
            </div>
            <div class="gym-header-bar">
              <span class="gym-pt-pill">🏆 ${this.t(`보유 ${this.meta.points} PT`, `${this.meta.points} PT available`)}</span>
              <span class="gym-clear-meta">${this.t('최고', 'Highest')} ${Math.min(MAX_PLAYABLE_TOWER_FLOOR, this.meta.highestTowerFloor ?? 31)}F · ${this.t('유물', 'Relics')} ${this.meta.unlockedRelics.length}/${RELIC_ORDER.length}</span>
            </div>
            <p class="modal-sub">${gymTab === 'transcendent' ? this.t('100F 정복 특전! 🏆 PT를 투자해 101F+ 심연 계단을 돌파하세요 (순정 모드 시 자동 비활성화)', 'Spend PT on upgrades for the Abyss Staircase (101F+). Pure Mode disables these bonuses.') : this.t('각 리그 5R 보스·탑 수문장 격파 시 포인트 & 유물 해금! 유물을 눌러 효과 확인 및 1종 장착', 'Defeat league bosses and tower gatekeepers to earn PT and unlock relics. Select a relic to inspect it or equip it in the gym.')}</p>
            <div class="relic-selector-row">
              ${RELIC_ORDER.map((rid) => {
                const r = this.relicCopy(rid);
                const unlocked = this.meta.unlockedRelics.includes(rid);
                const eq = this.meta.equippedRelic === rid;
                return `<button type="button" class="relic-pick-btn ${eq ? 'equipped' : ''} ${unlocked ? '' : 'locked'}" data-inspect-gym-relic="${rid}" title="${r.name}" style="${eq ? `border-color:${r.accent}` : ''}">${r.icon} ${unlocked ? this.t(r.name.slice(0, 5), r.name) : this.t('🔒잠김', '🔒 Locked')}${eq ? '✓' : ''}</button>`;
              }).join('')}
            </div>
            <div class="gym-tools-row">
              <button type="button" class="icon-btn ${this.meta.pureMode ? 'pure-on' : ''}" id="btn-gym-pure">
                ${this.t('순정 모드(Lv0)', 'Pure Mode (Lv0)')}: ${this.meta.pureMode ? 'ON' : 'OFF'}
              </button>
              <button type="button" class="icon-btn" id="btn-gym-reset" ${spent > 0 ? '' : 'disabled'}>
                ${gymTab === 'transcendent' ? this.t('초월 초기화', 'Reset Limit Breaks') : this.t('스킬 초기화', 'Reset Training')} (+${spent} PT)
              </button>
              <button type="button" class="icon-btn wipe-btn ${s.confirmWipeSave ? 'armed' : ''}" id="btn-gym-wipe">
                ${s.confirmWipeSave ? this.t('⚠ 정말 초기화?', '⚠ Erase all progress?') : this.t('🗑 세이브 초기화', '🗑 Erase Save')}
              </button>
            </div>
            <div class="gym-list">${rowsHtml}</div>
            <button class="primary-btn" id="btn-close-gym">${this.t('링으로 돌아가기', 'Return to the Ring')}</button>
          </div>
          ${
            s.gymPopupRelic
              ? (() => {
                  const r = this.relicCopy(s.gymPopupRelic);
                  const unlocked = this.meta.unlockedRelics.includes(r.id);
                  const eq = this.meta.equippedRelic === r.id;
                  const lgIdx = LEAGUE_ORDER.indexOf(r.leagueId) + 1;
                  const lgName = LEAGUES[r.leagueId].name;
                  return `
                    <div class="relic-popup-backdrop" id="relic-popup-backdrop">
                      <div class="relic-popup-card" style="border-color:${r.accent}">
                        <div class="relic-popup-head">
                          <span class="relic-popup-icon">${r.icon}</span>
                          <div class="relic-popup-title-wrap">
                            <div class="relic-popup-name" style="color:${r.accent}">${r.name}</div>
                            <div class="relic-popup-source">${this.t(`획득처: ${lgIdx}. ${lgName} (${r.bossName})`, `Source: ${r.bossName}`)}</div>
                          </div>
                          <span class="relic-status-pill ${eq ? 'is-eq' : unlocked ? 'is-open' : 'is-lock'}">${eq ? this.t('장착 중', 'Equipped') : unlocked ? this.t('해금됨', 'Unlocked') : this.t('미해금', 'Locked')}</span>
                        </div>
                        <div class="relic-popup-desc">${r.desc}</div>
                          ${r.id !== 'relic_origin' ? `<div class="relic-popup-note">${this.t('※ 체육관 기본 장착은 1종이며, <strong>🏆 연전 돌파 보너스</strong>로 1리그부터 연속 클리어하며 격파한 보스 유물은 해당 런 동안 모두 누적 중첩됩니다!', 'Equip one relic in the gym. Boss relics earned during a run from League 1 can stack for that run.')}</div>` : ''}
                        <div class="relic-popup-actions">
                          ${
                            r.id === 'relic_origin' && unlocked
                              ? `<span class="relic-status-pill is-open">${this.t('기념 유물 · 효과 미정', 'Trophy relic · Effect TBD')}</span>`
                              : unlocked
                              ? `<button type="button" class="fight-btn" id="btn-relic-toggle-equip" data-relic-id="${r.id}">${eq ? this.t('장착 해제', 'Unequip') : this.t('⚡ 이 유물 장착', '⚡ Equip Relic')}</button>`
                              : `<button type="button" class="clear-btn" disabled>🔒 ${this.t(`${r.bossName} 격파 시 해금`, `Defeat ${r.bossName} to unlock`)}</button>`
                          }
                          <button type="button" class="clear-btn" id="btn-relic-popup-close">${this.t('닫기', 'Close')}</button>
                        </div>
                      </div>
                    </div>
                  `;
                })()
              : ''
          }
        </div>
      `;

      slot.querySelectorAll<HTMLButtonElement>('[data-gym-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sfx.playClick();
          this.state.gymTab = btn.dataset.gymTab as GameSession['gymTab'];
          this.renderModal();
        });
      });
      slot.querySelectorAll<HTMLButtonElement>('[data-gym-buy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const skill = btn.dataset.gymBuy as GymSkillId;
          const next = purchaseGymUpgrade(this.meta, skill);
          if (next !== this.meta) {
            sfx.unlock();
            sfx.playClick();
            this.meta = next;
            saveGymMeta(this.meta);
            this.renderUI();
          }
        });
      });
      slot.querySelectorAll<HTMLButtonElement>('[data-trans-buy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const skill = btn.dataset.transBuy as TranscendentGymSkillId;
          const next = purchaseTranscendentUpgrade(this.meta, skill);
          if (next !== this.meta) {
            sfx.unlock();
            sfx.playClick();
            this.meta = next;
            saveGymMeta(this.meta);
            this.state.relics = resolveActiveRelics(
              this.meta.equippedRelic,
              this.state.runAbsorbedRelics,
              getEffectiveMaxActiveRelics(this.meta),
            );
            this.renderUI();
          }
        });
      });
      slot.querySelectorAll<HTMLButtonElement>('[data-inspect-gym-relic]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sfx.unlock();
          sfx.playClick();
          this.state.gymPopupRelic = btn.dataset.inspectGymRelic as RelicId;
          this.renderModal();
        });
      });
      slot.querySelector('#relic-popup-backdrop')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) {
          sfx.playClick();
          this.state.gymPopupRelic = null;
          this.renderModal();
        }
      });
      slot.querySelector('#btn-relic-popup-close')?.addEventListener('click', () => {
        sfx.playClick();
        this.state.gymPopupRelic = null;
        this.renderModal();
      });
      slot.querySelector<HTMLButtonElement>('#btn-relic-toggle-equip')?.addEventListener('click', (e) => {
        const rid = (e.currentTarget as HTMLButtonElement).dataset.relicId as RelicId;
        if (rid === 'relic_origin' || !this.meta.unlockedRelics.includes(rid)) return;
        sfx.playClick();
        const nextEq = this.meta.equippedRelic === rid ? null : rid;
        this.meta = { ...this.meta, equippedRelic: nextEq };
        saveGymMeta(this.meta);
        this.state.relics = resolveActiveRelics(
          nextEq,
          this.state.runAbsorbedRelics,
          getEffectiveMaxActiveRelics(this.meta),
        );
        if (this.state.inspectedRelic && !this.state.relics.includes(this.state.inspectedRelic)) {
          this.state.inspectedRelic = null;
        }
        this.renderUI();
      });
      slot.querySelector('#btn-gym-pure')?.addEventListener('click', () => {
        sfx.playClick();
        this.meta = { ...this.meta, pureMode: !this.meta.pureMode };
        saveGymMeta(this.meta);
        this.renderUI();
      });
      slot.querySelector('#btn-gym-reset')?.addEventListener('click', () => {
        sfx.playClick();
        this.state.confirmWipeSave = false;
        this.meta =
          gymTab === 'transcendent'
            ? resetTranscendentUpgrades(this.meta)
            : resetGymUpgrades(this.meta);
        saveGymMeta(this.meta);
        this.renderUI();
      });
      slot.querySelector('#btn-gym-wipe')?.addEventListener('click', () => {
        sfx.unlock();
        sfx.playClick();
        if (!this.state.confirmWipeSave) {
          this.state.confirmWipeSave = true;
          this.renderModal();
          return;
        }
        this.meta = clearGymMeta();
        this.state = this.createFreshRun(0, 'arena');
        this.state.logLine = '🗑 세이브 초기화 완료! 포인트·강화·유물이 모두 처음 상태로 돌아갔습니다.';
        this.ringCanvas?.clearRoundFloor();
        this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
        this.renderUI();
      });
      slot.querySelector('#btn-close-gym')?.addEventListener('click', () => {
        sfx.playClick();
        this.state.gymPopupRelic = null;
        this.state.confirmWipeSave = false;
        this.state.showGym = false;
        this.renderUI();
      });
      return;
    }

    if (s.showHelp) {
      const tab = s.helpTab;
      const bodyHtml = this.language === 'en'
        ? `<ul class="help-list">${ENGLISH_COMBAT_GUIDE[tab].entries.map(([heading, body]) => `<li><strong>${heading}</strong> ${body}</li>`).join('')}</ul>`
        : tab === 'basic'
          ? `
            <ul class="help-list">
              <li><strong>우선순위(⚡):</strong> <strong>⚡가 많을수록 선공</strong>(⚡⚡⚡⚡ 위빙·가드 → ⚡⚡⚡ 잽·스텝 → ⚡⚡ 훅 → ⚡ 라이트·어퍼 · 동속=나 선공). 내 슬롯·버튼에 <strong>🟢선공 / 🔴후공</strong>이 실시간 표시됩니다!</li>
              <li><strong>지속 실드 & 훅 파쇄:</strong> 적의 방어 기술은 턴이 넘어가도 유지되는 <strong>지속 실드(피격 -2·넉백 버팀)</strong>를 쌓습니다. <strong>훅(3뎀)</strong>으로 치면 모든 실드를 일괄 파쇄(+2~3뎀·적 -1탄·빈틈)!</li>
              <li><strong>안개전 & 간파:</strong> 첫 교전엔 적 패가 숨겨지다가, 회피·헛침 유도·훅 파쇄 시 <strong>다음 턴 페인트 폭로 & 추가 공개</strong>! 같은 보스 재도전 시 숙련도로 더 빨리 열립니다.</li>
              <li><strong>위빙 스침 & 체육관(GYM):</strong> 위빙 성공 시 +2탄·카운터(+2·관통), 실패 시 스침(피해 반감). 5R 보스 포인트(🏆 PT)로 7개 기술 영구 강화!</li>
            </ul>
          `
          : tab === 'combo'
            ? `
            <ul class="help-list">
              <li><strong>전진 잽 & 초근접 어퍼컷:</strong> <strong>잽(⚡⚡⚡)은 1칸 전진하며 타격</strong>하는 진입·시동기! <strong>어퍼컷(샷건)</strong>은 제자리 초근접 전용으로 <strong>1칸=100% 풀딜 / 2칸=70% 산탄 감쇠</strong>(Lv3 85%).</li>
              <li><strong>원거리 끝사거리 감쇠 & 라이트:</strong> 잽(3칸 40%)·라이트(끝칸 35%)는 끝사거리에서 70% 감쇠 확률(호크 아이·오버드라이브 면제). 라이트는 <strong>3칸↑ +1뎀·크리 +12%</strong> & 표식 적 <strong>속도 2·사거리 +1</strong>(관통은 철갑 레일건)!</li>
              <li><strong>신규 잽 특전:</strong> <strong>⚡ 카운터 잽</strong>(선공 시 40~60% 적 공격 무효화!) · <strong>🦋 셔플 잽</strong>(선공 적중 후 자동 백스텝 히트앤런!) + 신화 결합(스톱퍼 잽 · 나비 셔플)!</li>
              <li><strong>복싱 콤보 & ⚡ 오버드라이브:</strong> 2연타(+1)·3연타 피니셔(+3·100%·관통·+1탄)! OD 100% 발동 시 1턴 <strong>0탄·100%·막타 +3뎀!</strong></li>
            </ul>
          `
            : `
            <ul class="help-list">
              <li><strong>5슬롯 특전 & 16종 신화 결합:</strong> 기본 특전 32종 중 5개 보유 가능. 짝이 맞는 재료 2개를 <strong>✨결합</strong>하면 2슬롯→1슬롯으로 압축하며 상위 신화 효과를 얻습니다!</li>
              <li><strong>보스 유물 9종 & 🏆 연전 돌파 중첩:</strong> 체육관 기본 장착 1종 + <strong>1리그부터 이어서 격파한 보스 유물은 해당 런 동안 모두 누적 중첩</strong>됩니다!</li>
              <li><strong>🗼 초월의 탑 (31F~100F):</strong> <strong>14종 링 변이</strong>(상단 배지 탭 시 효과 확인) + 10층마다 초월 보스 7인(조커·엠퍼러·레비아탄·아수라·제로데이·프로메테우스·알파&오메가) + X5층 비밀의 제단!</li>
              <li><strong>자동 이어하기 & 스타터 드래프트:</strong> 매 턴 진행이 자동 저장되며, 41F↑ 체크포인트 시작 시 <strong>스타터 특전 2~4개 & 층수 비례 HP</strong>를 받고 입장합니다!</li>
            </ul>
          `;
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title">🥊 ${this.t('GUNGLOVE 전투 가이드', 'GUNGLOVE Combat Guide')}</h2>
            <div class="help-tabs">
              <button type="button" class="help-tab-btn ${tab === 'basic' ? 'active' : ''}" data-help-tab="basic">${this.t('기본·선공', ENGLISH_COMBAT_GUIDE.basic.name)}</button>
              <button type="button" class="help-tab-btn ${tab === 'combo' ? 'active' : ''}" data-help-tab="combo">${this.t('아웃복싱·OD', ENGLISH_COMBAT_GUIDE.combo.name)}</button>
              <button type="button" class="help-tab-btn ${tab === 'tower' ? 'active' : ''}" data-help-tab="tower">${this.t('결합·초월탑', ENGLISH_COMBAT_GUIDE.tower.name)}</button>
            </div>
            ${bodyHtml}
            <button class="primary-btn" id="btn-close-help">${this.t('링으로 돌아가기', 'Return to the Ring')}</button>
          </div>
        </div>
      `;
      slot.querySelectorAll<HTMLButtonElement>('[data-help-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sfx.playClick();
          this.state.helpTab = btn.dataset.helpTab as 'basic' | 'combo' | 'tower';
          this.renderModal();
        });
      });
      slot.querySelector('#btn-close-help')?.addEventListener('click', () => {
        this.state.showHelp = false;
        this.renderUI();
      });
      return;
    }

    if (s.mode === 'perk' && s.showAltar) {
      // Find up to 2 missing fusion-partner perks for player's owned perks (or fallback to perkChoices)
      const altarCandidates: PerkId[] = [];
      for (const r of FUSION_RECIPES) {
        if (s.perks.includes(r.result)) continue;
        const [a, b] = r.ingredients;
        if (s.perks.includes(a) && !s.perks.includes(b) && !altarCandidates.includes(b)) {
          altarCandidates.push(b);
        } else if (s.perks.includes(b) && !s.perks.includes(a) && !altarCandidates.includes(a)) {
          altarCandidates.push(a);
        }
      }
      const offerPerk: PerkId = altarCandidates[0] ?? s.perkChoices[0] ?? 'vamp_rounds';
      const offerDef = this.perkCopy(offerPerk);
      const canPayBlood = s.player.hp > 5;
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title" style="color:#c084fc">${this.t(`⛩️ ${s.towerFloor}F 비밀의 제단`, `⛩️ Floor ${s.towerFloor} Secret Altar`)}</h2>
            <p class="modal-sub">${this.t('초월의 탑 중간 쉼터에서 고대의 제단을 발견했습니다. 선택은 하나뿐!', 'An ancient altar stands in the tower sanctuary. Choose one blessing.')}</p>
            <button type="button" class="perk-choice fusion-hint-choice" id="btn-altar-blood" ${canPayBlood ? '' : 'disabled'}>
              <div class="perk-choice-top">
                <span class="perk-choice-name" style="color:#fb7185">${this.t('🩸 피의 제단 (HP -4)', '🩸 Blood Altar (-4 HP)')}</span>
                <span class="perk-choice-tag" style="color:#fde047">${this.t('신화 재료 지정', 'Fusion Ingredient')}</span>
              </div>
              <div class="perk-choice-desc">${this.t(`HP 4를 바치고 <strong style="color:${offerDef.accent}">[${offerDef.name}]</strong> 즉시 획득! (${offerDef.desc})`, `Sacrifice 4 HP to claim <strong style="color:${offerDef.accent}">[${offerDef.name}]</strong> immediately. (${offerDef.desc})`)}</div>
            </button>
            <button type="button" class="perk-choice" id="btn-altar-rest">
              <div class="perk-choice-top">
                <span class="perk-choice-name" style="color:#4ade80">${this.t('✨ 안전한 정비', '✨ Safe Recovery')}</span>
                <span class="perk-choice-tag" style="color:#4ade80">${this.t('풀회복 + 1 PT', 'Full HP + 1 PT')}</span>
              </div>
              <div class="perk-choice-desc">${this.t('HP 완전 회복 + 체육관 포인트 🏆 +1 PT 획득 후 일반 특전 선택!', 'Restore full HP, earn 🏆 +1 PT, and proceed to the normal perk draft.')}</div>
            </button>
          </div>
        </div>
      `;
      slot.querySelector('#btn-altar-blood')?.addEventListener('click', () => {
        if (!canPayBlood) return;
        sfx.unlock();
        sfx.playRoundBell();
        this.state.player.hp = Math.max(1, this.state.player.hp - 4);
        this.state.showAltar = false;
        this.choosePerk(offerPerk);
      });
      slot.querySelector('#btn-altar-rest')?.addEventListener('click', () => {
        sfx.unlock();
        sfx.playClick();
        this.state.player.hp = this.state.player.maxHp;
        this.meta = {
          ...this.meta,
          points: this.meta.points + 1,
          totalEarned: this.meta.totalEarned + 1,
        };
        saveGymMeta(this.meta);
        this.state.showAltar = false;
        this.state.logLine = '✨ 안전한 정비 완료! HP 풀회복 + 🏆 1 PT 획득!';
        this.persistCurrentRun();
        this.renderUI();
      });
      return;
    }

    if (s.mode === 'perk') {
      const availFusions = getAvailableFusions(s.perks);
      if (s.pendingSwapPerk) {
        const incoming = this.perkCopy(s.pendingSwapPerk);
        const ownedButtons = s.perks
          .map((id, idx) => {
            const p = this.perkCopy(id);
            return `
              <button class="perk-choice swap-remove-choice" data-swap-idx="${idx}">
                <div class="perk-choice-top">
                  <span class="perk-choice-name" style="color:${p.accent}">${p.name}</span>
                  <span class="perk-choice-tag" style="color:#fb7185">${this.t('제거 후 교체', 'Remove & Replace')}</span>
                </div>
                <div class="perk-choice-desc">${p.desc}</div>
              </button>
            `;
          })
          .join('');
        slot.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-card">
              <h2 class="modal-title">${this.t(`보유 특전 가득 참 (${MAX_PERK_SLOTS}/${MAX_PERK_SLOTS})`, `Perks Full (${MAX_PERK_SLOTS}/${MAX_PERK_SLOTS})`)}</h2>
              <p class="modal-sub">${this.t('새 특전을 장착하려면 기존 특전 1개를 제거하세요!', 'Remove one equipped perk to make room for the new perk.')}</p>
              <div class="fusion-card ready">
                <div class="perk-choice-top">
                  <span class="perk-choice-name" style="color:${incoming.accent}">NEW · ${incoming.name}</span>
                  <span class="perk-choice-tag" style="color:${incoming.accent}">${incoming.tag}</span>
                </div>
                <div class="perk-choice-desc">${incoming.desc}</div>
              </div>
              ${ownedButtons}
              <button class="primary-btn" id="btn-cancel-swap">${this.t('← 다른 특전 고르기', '← Choose Another Perk')}</button>
            </div>
          </div>
        `;
        slot.querySelectorAll<HTMLButtonElement>('[data-swap-idx]').forEach((btn) => {
          btn.addEventListener('click', () => this.confirmSwapPerk(Number(btn.dataset.swapIdx)));
        });
        slot.querySelector('#btn-cancel-swap')?.addEventListener('click', () => {
          sfx.playClick();
          this.state.pendingSwapPerk = null;
          this.persistCurrentRun();
          this.renderModal();
        });
        return;
      }

      const isFull = s.perks.length >= MAX_PERK_SLOTS;
      const choicesHtml = s.perkChoices
        .map((id) => {
          const p = this.perkCopy(id);
          const fHint = getFusionHintForCandidate(s.perks, id);
          return `
            <button class="perk-choice ${fHint ? 'fusion-hint-choice' : ''}" data-perk="${id}">
              <div class="perk-choice-top">
                <span class="perk-choice-name" style="color:${p.accent}">${p.name}</span>
                <span class="perk-choice-tag" style="color:${p.accent}">${p.tag}</span>
              </div>
              <div class="perk-choice-desc">${p.desc}</div>
              ${
                fHint
                  ? `<div class="fusion-hint-pill">${isFull ? this.t(`✨ 5슬롯 즉시 결합! (버리지 않고 합체) → ${this.perkCopy(fHint.result).name}`, `✨ Fuse now to free a slot: ${this.perkCopy(fHint.result).name}`) : this.t(`✨ 보유 특전과 결합 가능 → ${this.perkCopy(fHint.result).name}`, `✨ Fuses with an owned perk: ${this.perkCopy(fHint.result).name}`)}</div>`
                  : ''
              }
            </button>
          `;
        })
        .join('');

      const isStarterDraft = s.starterDraftRemaining > 0;
      const reserved = s.starterDraftRemaining === getCheckpointStarterPerkCount(RESEARCH_START_FLOOR)
        && !s.perkRerolledThisRound ? s.researchRun?.reservedPerk : undefined;
      const tlPreview = getEffectiveTranscendentLevels(this.meta);
      const healPct = Math.round((0.35 + tlPreview.iron_heart * 0.03) * 100);
      const baseMaxHpPreview = s.player.maxHp + (s.player.reaperMaxHpEroded ?? 0);
      const healPreview = getCornermanRecovery('heal', baseMaxHpPreview, tlPreview.iron_heart);
      const tunePreview = getCornermanRecovery('tune', baseMaxHpPreview);
      const scoutPreview = getCornermanRecovery('scout', baseMaxHpPreview);
      const scoutEntryHp = Math.min(scoutPreview.maxHp, s.player.hp + scoutPreview.healing);
      const showBossHealTip = s.towerFloor !== null && (s.towerFloor + 1) % 10 === 0
        && scoutEntryHp < scoutPreview.maxHp * OPPONENT_ANALYSIS_HP_THRESHOLD;
      const freeRerollsLeft = Math.max(0, this.getFreeRerollQuota() - s.freeRerollsUsed);
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title">${isStarterDraft ? this.t(`🗼 ${s.towerFloor}F 스타터 특전 드래프트 (${s.starterDraftRemaining}회 남음)`, `🗼 Floor ${s.towerFloor} Starter Draft (${s.starterDraftRemaining} left)`) : `${s.towerFloor !== null ? `${s.towerFloor}F` : `ROUND ${LEAGUE_ORDER.indexOf(s.leagueId) * 5 + s.roundIndex + 1}`} ${this.t('K.O. 승리!', 'K.O. Victory!')}`}</h2>
            ${s.luckyJackpotText ? `<div class="gym-reward-banner">${s.luckyJackpotText}</div>` : ''}
            ${reserved ? `<div class="gym-reward-banner">${this.t('예약 후보', 'Reserved Pick')} · ${this.perkCopy(reserved).name}</div>` : ''}
            <p class="modal-sub">${isStarterDraft ? this.t(`고층 체크포인트 진입 보너스! 시작 특전을 고르세요 (보유 ${s.perks.length}/${MAX_PERK_SLOTS})`, `Choose a starter perk (${s.perks.length}/${MAX_PERK_SLOTS} equipped).`) : this.t(`1. 코너맨 정비 → 2. 특전 선택 (보유 ${s.perks.length}/${MAX_PERK_SLOTS}${isFull ? ' · 선택 시 기존 1개 교체' : ''})`, `Choose corner support, then a perk (${s.perks.length}/${MAX_PERK_SLOTS} equipped${isFull ? ' · new perks replace an equipped perk' : ''}).`)}</p>
            ${
              isStarterDraft
                ? ''
                : `
                  <div class="cornerman-row">
                    <button class="corner-opt ${s.cornerChoice === 'heal' ? 'selected' : ''}" type="button" data-corner-choice="heal" aria-pressed="${s.cornerChoice === 'heal'}">
                      ${this.t('응급 처치', 'First Aid')}<br/><strong>${this.t(`HP +${healPreview.healing} 회복 (${healPct}%)`, `Recover ${healPreview.healing} HP (${healPct}%)`)}</strong>
                    </button>
                    <button class="corner-opt ${s.cornerChoice === 'tune' ? 'selected' : ''}" type="button" data-corner-choice="tune" aria-pressed="${s.cornerChoice === 'tune'}">
                      ${this.t('글러브 튜닝', 'Glove Tuning')}<br/><strong>${this.t('최대 HP', 'Max HP')} +${tunePreview.maxHp - baseMaxHpPreview} · ${this.t('회복', 'Heal')} +${tunePreview.healing}</strong>
                    </button>
                    <button class="corner-opt ${s.cornerChoice === 'scout' ? 'selected' : ''}" type="button" data-corner-choice="scout" aria-pressed="${s.cornerChoice === 'scout'}">
                      ${this.t('상대 분석', 'Opponent Analysis')}<br/><strong>HP +${scoutPreview.healing} · ${this.t('첫 턴 적 행동 1개 공개', 'Reveal one enemy move on turn one')}</strong>
                    </button>
                  </div>
                  ${showBossHealTip ? `<p class="modal-sub">${this.t(`상대 분석을 고르면 다음 전투를 HP ${scoutEntryHp}/${scoutPreview.maxHp}로 시작합니다. 체력이 부족하면 응급 처치를 고르세요.`, `Opponent Analysis starts the next fight at ${scoutEntryHp}/${scoutPreview.maxHp} HP. Choose First Aid if you need more HP.`)}</p>` : ''}
                `
            }
            ${
              availFusions.length > 0
                ? `<button class="fight-btn" id="btn-reward-fusion">✨ ${this.t(`지금 스킬 결합하기! (${availFusions.length}종 가능 · 슬롯 1칸 확보)`, `Fuse Perks (${availFusions.length} available · frees one slot)`)}</button>`
                : ''
            }
            ${choicesHtml}
            ${
              isFull
                ? `<button class="primary-btn" id="btn-skip-perk">${this.t('현재 5특전 유지', 'Keep Current Perks')}</button>`
                : ''
            }
            ${
              freeRerollsLeft > 0
                ? `<button class="reward-btn" id="btn-reroll">${this.t(`🎰 무료 탄종 리롤 (남은 ${freeRerollsLeft}회 · 운명의 건슬링거)`, `🎰 Free Perk Reroll (${freeRerollsLeft} left · Lucky Gunslinger)`)}</button>`
                : !s.perkRerolledThisRound
                  ? `<button class="reward-btn" id="btn-reroll">${this.t(`광고 보고 탄종 리롤 (${adService.isNative ? 'AdMob' : '웹 테스트'})`, `Watch Ad to Reroll Perks (${adService.isNative ? 'AdMob' : 'Web Test'})`)}</button>`
                  : ''
            }
          </div>
        </div>
      `;
      slot.querySelectorAll<HTMLButtonElement>('[data-corner-choice]').forEach((button) => {
        button.addEventListener('click', () => {
          sfx.playClick();
          this.state.cornerChoice = button.dataset.cornerChoice as CornermanChoice;
          this.persistCurrentRun();
          this.renderModal();
        });
      });
      slot.querySelector('#btn-reward-fusion')?.addEventListener('click', () => {
        sfx.playClick();
        this.state.showFusion = true;
        this.renderUI();
      });
      slot.querySelector('#btn-skip-perk')?.addEventListener('click', () => {
        sfx.playClick();
        this.advanceRoundWithPerks();
      });
      slot.querySelectorAll<HTMLButtonElement>('[data-perk]').forEach((btn) => {
        btn.addEventListener('click', () => this.choosePerk(btn.dataset.perk as PerkId));
      });
      slot.querySelector('#btn-reroll')?.addEventListener('click', () => void this.handleRerollPerks());
      return;
    }

    if (s.mode === 'origin_offer') {
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card true-ending">
            <h2 class="modal-title">${this.t(ORIGIN_DUEL_NAME, 'The First Player')}</h2>
            <p class="origin-ending-line">${this.t(ORIGIN_DUEL_OFFER, ENGLISH_ORIGIN_OFFER)}</p>
            <p class="modal-sub">${this.t('HP 절반과 탄창을 채우고 현재 결투를 이어갑니다. 이 기회는 1회입니다.', 'Get back half your HP and a full magazine to continue the duel. You get one chance.')}</p>
            <button type="button" class="primary-btn" id="btn-origin-revive">${this.t('다시 일어나기', 'Get Back Up')}</button>
            <button type="button" class="reward-btn" id="btn-origin-decline">${s.researchBossCheckpoint ? this.t('재도전 화면으로', 'Go to Boss Retry') : this.t('결투 마치기', 'End the Duel')}</button>
          </div>
        </div>`;
      slot.querySelector('#btn-origin-revive')?.addEventListener('click', () => this.acceptOriginOffer());
      slot.querySelector('#btn-origin-decline')?.addEventListener('click', () => this.declineOriginOffer());
      return;
    }

    if (s.mode === 'ko') {
      const curEnemy = this.getCurrentArchetype();
      const checkpoint = s.researchBossCheckpoint;
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title" style="color:#fb7185">${this.t('K.O. 다운!', 'Knocked Out!')}</h2>
            <p class="modal-sub">${this.t(`${curEnemy.name}에게 쓰러졌습니다.`, `Defeated by ${this.fighterLabel(s.enemy)}.`)}<br/>${this.t(curEnemy.styleTip, this.bossHint(curEnemy))}</p>
            ${
              !s.reviveUsedThisRun && s.towerFloor !== ORIGIN_DUEL_FLOOR
                ? `<button class="reward-btn" id="btn-revive">${this.t('광고 보고 HP 절반 부활 (1회)', 'Watch an Ad to Revive at Half HP (Once)')}</button>`
                : ''
            }
            ${checkpoint ? `<button class="fight-btn" id="btn-research-boss-retry">${this.t(`${checkpoint.floor}층 보스 재도전`, `Retry Floor ${checkpoint.floor} Boss`)} · HP ${getResearchBossRetryHp(checkpoint.player)}</button>` : ''}
            <button class="${checkpoint ? 'reward-btn' : 'primary-btn'}" id="btn-restart">${this.t('처음부터 다시 도전', 'Start a New Run')}</button>
          </div>
        </div>
      `;
      slot.querySelector('#btn-research-boss-retry')?.addEventListener('click', () => this.retryResearchBoss());
      slot.querySelector('#btn-revive')?.addEventListener('click', () => void this.handleRevive());
      slot.querySelector('#btn-restart')?.addEventListener('click', () => this.restartRun());
      return;
    }

    if (s.mode === 'victory') {
      const bestReel = buildTournamentBestReel(s.tournamentHighlights);
      const isTowerClear = s.towerFloor !== null;
      const isAbyssFinaleClear = s.towerFloor !== null && s.towerFloor >= MAX_PLAYABLE_TOWER_FLOOR;
      const isTower100Clear = s.towerFloor === 100;
      const curIdx = LEAGUE_ORDER.indexOf(s.leagueId);
      const nextLeagueId: LeagueId | null =
        !isTowerClear && curIdx >= 0 && curIdx < LEAGUE_ORDER.length - 1 ? LEAGUE_ORDER[curIdx + 1] : null;
      const lg = LEAGUES[s.leagueId];
      const victoryRelicId = isTowerClear ? s.lastClearReward?.unlockedRelic : getRelicForLeague(s.leagueId);
      const victoryRelic = victoryRelicId ? this.relicCopy(victoryRelicId) : null;
      const victoryTitle = isAbyssFinaleClear
        ? `🌌 ABYSS STAIRCASE ${MAX_PLAYABLE_TOWER_FLOOR}F CONQUERED!!`
        : isTower100Clear
          ? '👑 ASCENSION TOWER 100F CONQUERED!!'
          : s.leagueId === 'mythic'
            ? 'GOD OF GUNGLOVE (30R CLEAR!!)'
            : `${lg.shortLabel.toUpperCase()} CHAMPION!`;
      const victorySub = isAbyssFinaleClear
        ? this.t(`${ORIGIN_DUEL_NAME} 격파 · 오리진 건틀릿 획득 · 200층 정복`, s.researchRun
          ? 'Research Run complete · Floor 200 cleared'
          : 'The First Player defeated · Origin Gauntlet earned · Floor 200 cleared')
        : isTower100Clear
          ? this.t(
              '창조주 알파 & 오메가 격파! ⚡ 초월 체육관(한계돌파) & 101F 🏴‍☠️ 심연의 해적선 해금!!',
              'Alpha & Omega defeated! ⚡ Limit Break Gym & 101F 🏴‍☠️ Abyss Staircase unlocked!',
            )
          : this.t(`${lg.subtitle} — 5연전 제패!`, `${ENGLISH_LEAGUE_SUBTITLES[s.leagueId]} — 5-Round Clear!`);
      const nextLeagueLabel = nextLeagueId
        ? this.t(
            `🔥 다음 리그 이어서 도전: ${LEAGUES[nextLeagueId].name} ▶`,
            `🔥 Next League: ${ENGLISH_LEAGUES[nextLeagueId]} ▶`,
          )
        : '';
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title">${victoryTitle}</h2>
            <p class="modal-sub">${victorySub}</p>
            <div class="stats-grid">
              <div class="stat-box"><div class="stat-val">${s.stats.turns}</div><div class="stat-lbl">${this.t('총 턴', 'Turns')}</div></div>
              <div class="stat-box"><div class="stat-val">${s.stats.whiffsInduced}</div><div class="stat-lbl">${this.t('헛격발 유도', 'Enemy Misfires')}</div></div>
              <div class="stat-box"><div class="stat-val">${s.stats.countersLanded}</div><div class="stat-lbl">${this.t('카운터', 'Counters')}</div></div>
            </div>
            ${
              s.lastClearReward
                ? `<div class="gym-reward-banner">🏆 +${s.lastClearReward.earned} PT ${this.t('획득!', 'earned!')}${s.lastClearReward.isFirstClear ? this.t(' (최초 보너스)', ' (first clear bonus)') : ''}${victoryRelic && !isAbyssFinaleClear ? this.t(` · ${victoryRelic.icon} 유물 [${victoryRelic.name}] 흡수!`, ` · ${victoryRelic.icon} ${victoryRelic.name} absorbed!`) : ''}</div>`
                : ''
            }
            ${s.lastClearReward?.achievementPt ? `<div class="gym-reward-banner" id="origin-clear-achievement">🏆 ${this.t(`업적 · ${ORIGIN_UNASSISTED_TITLE} · 무부활 보너스`, `Achievement · ${ENGLISH_ORIGIN_ACHIEVEMENT} · No-Revive Bonus`)} +${s.lastClearReward.achievementPt} PT</div>` : ''}
            ${isAbyssFinaleClear ? `<button type="button" class="reward-btn" id="btn-victory-ending">🌌 ${this.t('진엔딩 다시 보기', 'Replay the True Ending')}</button>` : ''}
            <button class="reward-btn" id="btn-victory-gym">${isAbyssFinaleClear ? this.t('특전 연구', 'Perk Research') : isTowerClear ? this.t('⚡ 초월 체육관 / 기술 강화', '⚡ Limit Break Gym') : this.t('🏋️ 체육관 기술 강화하기', '🏋️ Upgrade Skills')} (🏆 ${this.meta.points} PT)</button>
            ${
              isTower100Clear
                ? `<button class="fight-btn" id="btn-enter-abyss">${this.t('🏴‍☠️ 심연 계단 101F (해적선) 이어서 등반 ▶', '🏴‍☠️ Continue to Abyss Staircase 101F ▶')}</button>`
                : nextLeagueId
                  ? `<button class="fight-btn" id="btn-next-league">${nextLeagueLabel}</button>`
                  : !isTowerClear && s.leagueId === 'mythic'
                    ? `<button class="fight-btn" id="btn-enter-tower">${this.t('🗼 초월의 탑 도전 (31F~100F) 이어하기 ▶', '🗼 Continue to Ascension Tower (31F–100F) ▶')}</button>`
                    : ''
            }
            ${
              bestReel.length > 0
                ? `<button class="reward-btn" id="btn-tournament-reel">${this.t(`🏆 토너먼트 베스트 리플레이 (${bestReel.length}장면)`, `🏆 Tournament Best Replay (${bestReel.length} clips)`)}</button>`
                : ''
            }
            <button class="primary-btn" id="btn-restart">${isAbyssFinaleClear ? this.t('101F부터 다시 등반', 'Restart at Floor 101') : isTowerClear ? this.t('31F부터 다시 등반', 'Restart at Floor 31') : this.t('새 토너먼트 시작', 'Start a New Tournament')}</button>
          </div>
        </div>
      `;
      slot.querySelector('#btn-victory-ending')?.addEventListener('click', () => {
        this.openOriginEnding();
      });
      slot.querySelector('#btn-victory-gym')?.addEventListener('click', () => {
        sfx.playClick();
        this.state.showGym = true;
        if (isAbyssFinaleClear) {
          this.state.gymTab = 'research';
        } else if (isTowerClear && isTranscendentGymUnlocked(this.meta)) {
          this.state.gymTab = 'transcendent';
        }
        this.renderUI();
      });
      slot.querySelector('#btn-enter-abyss')?.addEventListener('click', () => {
        this.startTowerRun(101, true);
      });
      slot.querySelector('#btn-next-league')?.addEventListener('click', () => {
        if (nextLeagueId) this.switchLeague(nextLeagueId, true);
      });
      slot.querySelector('#btn-enter-tower')?.addEventListener('click', () => {
        this.startTowerRun(31, true);
      });
      slot.querySelector('#btn-tournament-reel')?.addEventListener('click', () => {
        this.openTournamentBestReel();
      });
      slot.querySelector('#btn-restart')?.addEventListener('click', () => {
        if (isAbyssFinaleClear) this.startTowerRun(101, false);
        else if (isTowerClear) this.startTowerRun(31, false);
        else this.restartRun();
      });
      return;
    }

    slot.innerHTML = '';
  }
}

const appRoot = document.querySelector<HTMLElement>('#app');
if (appRoot) {
  void loadAppLanguage().then(language => new GungloveApp(appRoot, language));
}
