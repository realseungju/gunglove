import './style.css';
import { sfx } from './audio/sfx';
import { createEnemyScoutState, LEAGUES, planEnemyBeats } from './game/enemies';
import {
  canAffordMoveAt,
  cloneFighter,
  createEnemy,
  createPlayer,
  detectPlannedCombos,
  projectAmmoTimeline,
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
  getEffectiveMoveStats,
  MOVES,
  PLAYER_ATTACK_MOVES,
  PLAYER_FOOTWORK_MOVES,
  speedLabel,
} from './game/moves';
import { PERKS, pickRandomPerks } from './game/perks';
import type {
  BeatEvent,
  EnemyArchetype,
  EnemyScoutState,
  FighterState,
  LeagueId,
  MoveId,
  PerkId,
  PlannedBeat,
  Side,
} from './game/types';
import { RingCanvas } from './render/ringCanvas';
import { moveIconSvg } from './render/sprites';
import { adService } from './services/adService';

type ScreenMode = 'playing' | 'resolving' | 'ko_replay' | 'perk' | 'ko' | 'victory';
type CornermanChoice = 'heal' | 'tune';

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
  roundIndex: number;
  turnNumber: number;
  player: FighterState;
  enemy: FighterState;
  enemyScout: EnemyScoutState;
  enemyPlan: PlannedBeat[];
  playerPlan: MoveId[];
  perks: PerkId[];
  perkChoices: PerkId[];
  cornerChoice: CornermanChoice;
  inspectedEnemyBeat: number | null;
  inspectedPerk: PerkId | null;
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
  reviveUsedThisRun: boolean;
  perkRerolledThisRound: boolean;
  completedRuns: number;
  stats: {
    turns: number;
    whiffsInduced: number;
    countersLanded: number;
  };
}

function shortRoundTip(arch: EnemyArchetype): string {
  switch (arch.id) {
    case 'rookie':
      return 'R1 루키 · 첫 턴 교전으로 패턴 파악 · 위빙 카운터 연습';
    case 'spartan':
      return 'R2 레오니다스 · 훅=방패 파괴 · 장창은 1칸 안으로 파고들기';
    case 'samurai':
      return 'R3 쿠로가네 · 발도 준비 중 타격 시 기 전부 해제';
    case 'philosopher':
      return 'R4 디오게네스 · 기술 섞기 & 위빙 카운터로 학습 무시';
    case 'king':
      return 'FINAL 매그넘 킹 · HP 50%↓ 2페이즈 각성 주의';
    case 'floyd':
      return 'L2-1 머니 쉘 · 직선(잽·라이트)은 숄더 롤에 막힘 · 어퍼·훅 공략';
    case 'pacman':
      return 'L2-2 팩맨 · 고속 전진 연타 · 위빙 카운터로 리듬 끊기';
    case 'foreman':
      return 'L2-3 빅 슬래머 · 슈퍼아머·넉백 3칸 · 느린 강타 위빙 유도';
    case 'tyson':
      return 'L2-4 아이언 타이거 · 스텝인 2칸·헛위빙0 · 1칸 어퍼(25%↓ 처형) 회피';
    case 'ali':
      return 'L2-FINAL 무하마드 알리안 · 속도1 자동 회피 · HP 20%↓ 처형 주의!';
  }
}

class GungloveApp {
  private root: HTMLElement;
  private ringCanvas: RingCanvas | null = null;
  private state: GameSession;
  private replayToken = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    this.state = this.createFreshRun(0);
    this.mountShell();
    this.bindKeyboard();
    this.renderUI();
    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
  }

  private getCurrentEnemies(): EnemyArchetype[] {
    return LEAGUES[this.state.leagueId].enemies;
  }

  private createFreshRun(completedRuns: number, leagueId: LeagueId = 'arena'): GameSession {
    const perks: PerkId[] = [];
    const player = createPlayer(perks);
    const enemyArch = LEAGUES[leagueId].enemies[0];
    const enemy = createEnemy(enemyArch);
    const enemyScout = createEnemyScoutState();
    const enemyPlan = planEnemyBeats(enemyArch, enemy, player, 1, Math.random, enemyScout);

    return {
      leagueId,
      roundIndex: 0,
      turnNumber: 1,
      player,
      enemy,
      enemyScout,
      enemyPlan,
      playerPlan: [],
      perks,
      perkChoices: [],
      cornerChoice: 'heal',
      inspectedEnemyBeat: null,
      inspectedPerk: null,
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
      reviveUsedThisRun: false,
      perkRerolledThisRound: false,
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
            <button class="icon-btn league-toggle-btn" id="btn-league" title="리그 전환">복싱 전설 ▶</button>
            <button class="icon-btn" id="btn-mute" title="소리">소리 ON</button>
            <button class="icon-btn" id="btn-help" title="규칙">규칙</button>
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
      </div>
    `;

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

    this.root.querySelector('#btn-league')?.addEventListener('click', () => {
      const nextLeague: LeagueId = this.state.leagueId === 'arena' ? 'legends' : 'arena';
      this.switchLeague(nextLeague, false);
    });

    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      sfx.muted = !sfx.muted;
      const btn = this.root.querySelector('#btn-mute');
      if (btn) btn.textContent = sfx.muted ? '소리 OFF' : '소리 ON';
    });

    this.root.querySelector('#btn-help')?.addEventListener('click', () => {
      sfx.unlock();
      sfx.playClick();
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
      if (this.state.showHelp) return;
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
    if (
      !canAffordMoveAt(
        this.state.player.ammo,
        this.state.player.maxAmmo,
        this.state.playerPlan,
        moveId,
        this.state.enemyPlan,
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
      if (ev.bonusTags.some((t) => t.startsWith('표식'))) {
        simEnemy.markStacks = Math.min(2, simEnemy.markStacks + 1);
      }
      if (ev.bonusTags.some((t) => t.includes('원-투'))) simEnemy.markStacks = 0;
      if (ev.iaidoChargeAfter !== undefined) simEnemy.iaidoCharge = ev.iaidoChargeAfter;
    } else {
      simEnemy.pos = ev.actorPosAfter;
      simEnemy.hp = ev.actorHpAfter;
      simEnemy.ammo = ev.actorAmmoAfter;
      simPlayer.pos = ev.targetPosAfter;
      simPlayer.hp = ev.targetHpAfter;
      simPlayer.ammo = ev.targetAmmoAfter;
      if (ev.bonusTags.some((t) => t.startsWith('표식'))) {
        simPlayer.markStacks = Math.min(2, simPlayer.markStacks + 1);
      }
      if (ev.bonusTags.some((t) => t.includes('원-투'))) simPlayer.markStacks = 0;
      if (ev.iaidoChargeAfter !== undefined) simEnemy.iaidoCharge = ev.iaidoChargeAfter;
      if (ev.type === 'phase_shift') simEnemy.enraged = true;
    }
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
    this.renderUI();
    await this.sleep(260);

    const simPlayer = cloneFighter(turnPrePlayer);
    const simEnemy = cloneFighter(turnPreEnemy);
    let turnEvades = 0;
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
            this.state.perks.includes('quick_draw');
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

      this.state.player = cloneFighter(simPlayer);
      this.state.enemy = cloneFighter(simEnemy);
      this.ringCanvas?.playBeatEvent(ev, simPlayer, simEnemy, {
        isFatalBlow,
        playerPerks: this.state.perks,
      });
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
            ? 1100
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
              : ev.type === 'attack_whiff' || ev.type === 'no_ammo' || ev.type === 'iaido_broken'
                ? 'whiff'
                : 'done';
      }
    }

    if (!result.winner) {
      this.state.activeTimelineIdx = -1;
      this.renderUI();
      await this.sleep(240);
    }

    this.state.player = result.player;
    this.state.enemy = result.enemy;
    this.state.activeBeatIndex = -1;
    this.state.activeTimelineIdx = -1;
    this.state.playbackTimeline = [];
    this.state.playerPlan = [];

    const currentEnemies = this.getCurrentEnemies();
    const turnRec: TurnRecord = {
      roundIndex: this.state.roundIndex,
      enemyName: currentEnemies[this.state.roundIndex].name,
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
      this.renderUI();
      void this.runHighlightReel(0, true);
      return;
    }

    // Record noteworthy non-KO play for end-of-round highlight reel!
    const highlight = evaluateTurnHighlight(turnRec);
    if (highlight) {
      this.state.roundHighlights.push(highlight);
    }

    // Grant active scouting bonus reveals when player dodges or induces enemy whiffs
    this.state.enemyScout.bonusReveals = Math.min(2, turnEvades);

    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, false);
    this.state.turnNumber += 1;
    const arch = currentEnemies[this.state.roundIndex];
    this.state.enemyPlan = planEnemyBeats(
      arch,
      this.state.enemy,
      this.state.player,
      this.state.turnNumber,
      Math.random,
      this.state.enemyScout,
    );
    const newlyScouted = this.state.enemyPlan.filter((b) => b.scouted).length;
    this.state.mode = 'playing';
    this.state.logLine =
      newlyScouted > 0
        ? `턴 ${this.state.turnNumber} · 회피 간파로 적 기술 ${newlyScouted}칸 추가 공개!`
        : `턴 ${this.state.turnNumber} · ${shortRoundTip(arch)}`;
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
      if (this.state.roundIndex >= currentEnemies.length - 1) {
        this.state.completedRuns += 1;
        this.state.mode = 'victory';
        this.state.logLine =
          this.state.leagueId === 'legends'
            ? '전설 복싱 리그 제패! 알리안까지 5명의 복싱 챔피언을 K.O. 시켰습니다!'
            : '리그 1 제패! 전설 복싱 챔피언 리그에 도전해 보세요!';
        sfx.playVictoryFanfare();
        await adService.maybeShowInterstitial(this.state.completedRuns);
      } else {
        this.state.perkChoices = pickRandomPerks(this.state.perks, 3);
        this.state.cornerChoice = 'heal';
        this.state.perkRerolledThisRound = false;
        this.state.mode = 'perk';
        this.state.logLine = '승리! 코너맨 정비 & 탄종 개조를 고르세요.';
      }
    } else {
      this.state.mode = 'ko';
      this.state.logLine = '다운! 다시 일어나거나 새 경기를 시작하세요.';
    }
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

  private choosePerk(perkId: PerkId): void {
    sfx.playClick();
    this.state.perks.push(perkId);
    this.state.roundIndex += 1;
    this.state.turnNumber = 1;
    this.state.roundHighlights = [];
    this.state.inspectedEnemyBeat = null;
    this.state.inspectedPerk = null;

    const arch = this.getCurrentEnemies()[this.state.roundIndex];
    const nextMaxAmmo = this.state.perks.includes('drum_mag') ? 6 : 4;
    const prevMaxHp = this.state.player.maxHp;
    const nextMaxHp = this.state.cornerChoice === 'tune' ? prevMaxHp + 3 : prevMaxHp;
    const healAmount = this.state.cornerChoice === 'tune' ? 3 : 8;

    this.state.player = {
      ...createPlayer(this.state.perks),
      maxHp: nextMaxHp,
      hp: Math.min(nextMaxHp, this.state.player.hp + healAmount),
      maxAmmo: nextMaxAmmo,
      ammo: nextMaxAmmo,
    };
    this.state.enemy = createEnemy(arch);
    this.state.enemyScout = createEnemyScoutState();
    this.state.enemyPlan = planEnemyBeats(
      arch,
      this.state.enemy,
      this.state.player,
      1,
      Math.random,
      this.state.enemyScout,
    );
    this.state.playerPlan = [];
    this.state.mode = 'playing';
    this.state.logLine = shortRoundTip(arch);
    this.ringCanvas?.clearRoundFloor();
    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
    sfx.playRoundBell();
    this.renderUI();
  }

  private async handleRerollPerks(): Promise<void> {
    if (this.state.perkRerolledThisRound) return;
    const ok = await adService.showRewarded('perk_reroll');
    if (!ok) return;
    sfx.playClick();
    this.state.perkRerolledThisRound = true;
    this.state.perkChoices = pickRandomPerks(this.state.perks, 3);
    this.renderUI();
  }

  private async handleRevive(): Promise<void> {
    if (this.state.reviveUsedThisRun) return;
    const ok = await adService.showRewarded('revive');
    if (!ok) return;
    sfx.playClick();
    this.state.reviveUsedThisRun = true;
    this.state.player.hp = Math.ceil(this.state.player.maxHp / 2);
    this.state.player.ammo = this.state.player.maxAmmo;
    this.state.player.pos = 1;
    this.state.enemy.pos = Math.max(4, this.state.enemy.pos);
    this.state.turnNumber += 1;
    const arch = this.getCurrentEnemies()[this.state.roundIndex];
    this.state.enemyPlan = planEnemyBeats(
      arch,
      this.state.enemy,
      this.state.player,
      this.state.turnNumber,
      Math.random,
      this.state.enemyScout,
    );
    this.state.mode = 'playing';
    this.state.logLine = '기적의 재기! 탄창 풀장전 완료!';
    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
    this.renderUI();
  }

  private switchLeague(leagueId: LeagueId, carryOverPerks: boolean): void {
    sfx.unlock();
    sfx.playRoundBell();
    this.replayToken++;
    this.ringCanvas?.setReplayBadge(null);

    if (carryOverPerks) {
      const perks = [...this.state.perks];
      const nextMaxAmmo = perks.includes('drum_mag') ? 6 : 4;
      const arch = LEAGUES[leagueId].enemies[0];
      const player = {
        ...createPlayer(perks),
        maxHp: this.state.player.maxHp,
        hp: this.state.player.maxHp,
        maxAmmo: nextMaxAmmo,
        ammo: nextMaxAmmo,
      };
      const enemy = createEnemy(arch);
      const enemyScout = createEnemyScoutState();
      this.state = {
        ...this.createFreshRun(this.state.completedRuns, leagueId),
        player,
        enemy,
        enemyScout,
        enemyPlan: planEnemyBeats(arch, enemy, player, 1, Math.random, enemyScout),
        perks,
        tournamentHighlights: [...this.state.tournamentHighlights],
        stats: { ...this.state.stats },
      };
    } else {
      this.state = this.createFreshRun(this.state.completedRuns, leagueId);
    }

    this.ringCanvas?.clearRoundFloor();
    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
    this.renderUI();
  }

  private restartRun(): void {
    this.switchLeague(this.state.leagueId, false);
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

  private getCompactBossBadge(): string {
    const e = this.state.enemy;
    const seen = this.state.enemyScout.seenMoves.size;
    if (e.spriteId === 'samurai') {
      return `발도 기 ${'🔥'.repeat(e.iaidoCharge) || '0'}(${e.iaidoCharge}/3) · 파악 ${seen}종`;
    }
    if (e.spriteId === 'philosopher') {
      const entries = (['jab', 'cross', 'upper', 'hook'] as MoveId[])
        .filter((m) => (e.adaptedMoves[m] ?? 0) > 0)
        .map((m) => `${MOVES[m].name}Lv${e.adaptedMoves[m]}`);
      return entries.length > 0
        ? `학습 ${entries.join('·')} · 파악 ${seen}종`
        : `변증법 학습 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'king') {
      return e.enraged ? `⚡ 2페이즈(+1) · 파악 ${seen}종` : `HP50%↓ 각성 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'spartan') {
      return `방패 반사 1(훅 파괴) · 파악 ${seen}종`;
    }
    if (e.spriteId === 'floyd') {
      return `필리 쉘(직선 감쇄·반격) · 파악 ${seen}종`;
    }
    if (e.spriteId === 'pacman') {
      return `사우스포 고속 연타 · 페인트 주의 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'foreman') {
      return `슈퍼아머(넉백 면역)·넉백3 · 파악 ${seen}종`;
    }
    if (e.spriteId === 'tyson') {
      return `스텝인2칸·헛위빙0·1칸 처형(25%↓) · 파악 ${seen}종`;
    }
    if (e.spriteId === 'ali') {
      return e.enraged
        ? `⚡ 로프 어 도프 · 속도1 자동회피 · 20%↓ 처형!`
        : `알리 셔플(속도1 자동회피) · 20%↓ 처형! · 파악 ${seen}종`;
    }
    return `적 기술 파악 ${seen}종 (슬롯 탭 = 사거리)`;
  }

  private getInspectorBannerHtml(): string | null {
    const s = this.state;
    if (s.inspectedEnemyBeat !== null) {
      const idx = s.inspectedEnemyBeat;
      const beat = s.enemyPlan[idx];
      if (!beat) return null;
      if (beat.hidden) {
        return `<span class="inspect-tag enemy">적 B${idx + 1}</span><span class="inspect-text">미공개 — 교전으로 본 기술이 열리며, 회피·헛침 시 추가 간파!</span>`;
      }
      const shownMove =
        beat.isFeint && !beat.feintRevealed && beat.displayMove ? beat.displayMove : beat.move;
      const def = MOVES[shownMove];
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
      return `<span class="inspect-tag enemy">적 B${idx + 1} ${def.name}</span><span class="inspect-text">${speedLabel(def.speed)} · ${rng} · ${def.desc}${feintHint}</span>`;
    }

    if (s.inspectedPerk) {
      const p = PERKS[s.inspectedPerk];
      return `<span class="inspect-tag perk" style="border-color:${p.accent};color:${p.accent}">${p.tag} · ${p.name}</span><span class="inspect-text">${p.desc}</span>`;
    }

    return null;
  }

  private renderUI(): void {
    const s = this.state;
    this.ringCanvas?.setPlayerPerks(s.perks);

    const currentEnemies = this.getCurrentEnemies();
    const roundPill = this.root.querySelector('#round-pill');
    if (roundPill) {
      const prefix = s.leagueId === 'legends' ? '전설 ' : 'R';
      roundPill.textContent = `${prefix}${s.roundIndex + 1}/${currentEnemies.length}`;
    }
    const leagueBtn = this.root.querySelector('#btn-league');
    if (leagueBtn) {
      leagueBtn.textContent = s.leagueId === 'arena' ? '복싱 전설 ▶' : '◀ 리그 1';
    }

    const ammoTimeline = projectAmmoTimeline(
      s.player.ammo,
      s.player.maxAmmo,
      s.playerPlan,
      s.enemyPlan,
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

    setText('#p-name', s.player.name);
    setText('#p-hp-num', `${s.player.hp}/${s.player.maxHp}`);
    setWidth('#p-hp-fill', pPct);
    setWidth('#p-hp-trail', pPct);

    setText('#e-name', s.enemy.name);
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
      eAmmoEl.innerHTML = this.renderAmmoIcons(s.enemy.ammo, s.enemy.maxAmmo);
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
                const badgeText = isFeintFlip
                  ? '페인트!'
                  : isActive
                    ? def.shortLabel.slice(0, 4)
                    : slot.outcome === 'hit'
                      ? '적중'
                      : slot.outcome === 'dodge'
                        ? '회피'
                        : slot.outcome === 'whiff'
                          ? '헛침'
                          : slot.outcome === 'done'
                            ? '완료'
                            : slot.outcome === 'skipped'
                              ? '—'
                              : def.shortLabel.slice(0, 4);
                return `
                  <div class="tl-slot side-${slot.actor} ${stateCls} ${isFeintFlip ? 'is-feint-flip' : ''}">
                    <span class="tl-side-pill">${slot.actor === 'player' ? '나' : '적'}</span>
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
            <span class="boss-live-chip">⚡ 교전 순서 (${curStep}/6) · 파랑=나 / 빨강=적</span>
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
              return `
                <button type="button" class="beat-slot hidden-beat clickable ${active} ${inspected}" data-enemy-beat="${idx}">
                  <span class="beat-num">B${idx + 1}</span>
                  <span class="beat-speed">?</span>
                  <span class="beat-label" style="color:var(--purple)">???</span>
                  <span class="beat-sub">미파악</span>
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
                ? ' · 페인트간파'
                : ' ~'
              : beat.scouted
                ? ' · 간파'
                : '';
            return `
              <button type="button" class="beat-slot clickable ${active} ${inspected} ${feintCls}" data-enemy-beat="${idx}">
                <span class="beat-num">B${idx + 1}</span>
                <span class="beat-speed">${speedLabel(def.speed)}${beat.isFeint && !beat.feintRevealed ? '~' : ''}</span>
                <span class="beat-label" style="color:${def.accent}">${moveIconSvg(shownMove, def.accent)} ${def.name}</span>
                <span class="beat-sub">${def.kind === 'attack' ? `${def.minRange}~${def.maxRange}칸·${def.damage}뎀` : def.gunLabel}${scoutTag}</span>
              </button>
            `;
          })
          .join('');

        teleEl.innerHTML = `
          <div class="telegraph-meta-row">
            <span class="boss-live-chip">${this.getCompactBossBadge()}</span>
            <span class="telegraph-hint">탭 = 범위</span>
          </div>
          <div class="beat-row">${slotsHtml}</div>
        `;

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
          s.mode === 'playing' ? detectPlannedCombos(s.playerPlan, s.enemyPlan, s.perks) : [];
        const pills = combos
          .map((c) => `<span class="combo-pill ${c.includes('주의') ? 'warn' : ''}">${c}</span>`)
          .join('');
        logEl.innerHTML = `
          <span class="log-text">${s.logLine}</span>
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
                    ${i + 1}. ${s.replayReturnTo === 'victory' ? `R${c.roundIndex + 1} ` : ''}${c.shortTab}
                  </button>
                `,
              )
              .join('')}</div>`
          : '';

      const tagsHtml = clip.bonusTags
        .map((t) => `<span class="combo-pill">${t}</span>`)
        .join('');

      plannerEl.innerHTML = `
        <div class="replay-panel">
          ${tabsHtml}
          <div class="replay-card ${isWin ? '' : 'defeat'}">
            <div class="replay-head">
              <span class="replay-title">${clip.title}</span>
              <span class="replay-loop-tag">${s.replayStatusText || clip.badge}</span>
            </div>
            <div class="replay-move-row">
              <div class="replay-move-left">
                ${moveIconSvg(clip.featuredMove, def.accent)}
                <div style="min-width:0">
                  <div style="font-size:12px;font-weight:900;color:${def.accent}">${def.name} (${def.gunLabel})</div>
                  <div style="font-size:10px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${clip.subtitle}</div>
                </div>
              </div>
              <span class="replay-dmg">${clip.totalDamage > 0 ? `-${clip.totalDamage} HP` : 'K.O.'}</span>
            </div>
            ${tagsHtml ? `<div class="replay-tags">${tagsHtml}</div>` : ''}
          </div>
          <div class="replay-actions">
            <button class="replay-again-btn" id="btn-replay-again">현재 장면 다시</button>
            <button class="fight-btn" id="btn-replay-next">${nextLabel}</button>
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
      const playerSlotsHtml = [0, 1, 2]
        .map((idx) => {
          const moveId = s.playerPlan[idx];
          const active = s.activeBeatIndex === idx ? 'active-beat' : '';
          if (!moveId) {
            return `
              <div class="beat-slot ${active}">
                <span class="beat-num">B${idx + 1}</span>
                <span class="beat-label" style="color:#5c4d62">빈 슬롯</span>
                <span class="beat-sub">기술 선택</span>
              </div>
            `;
          }
          const def = MOVES[moveId];
          const ammoAfter = ammoTimeline[idx];
          return `
            <div class="beat-slot clickable ${active}" data-slot="${idx}">
              <span class="beat-num">B${idx + 1}</span>
              <span class="beat-speed">탄 ${ammoAfter}</span>
              <span class="beat-label" style="color:${def.accent}">${moveIconSvg(moveId, def.accent)} ${def.name}</span>
              <span class="beat-sub">${def.gunLabel}</span>
            </div>
          `;
        })
        .join('');

      const renderAttackBtn = (moveId: MoveId) => {
        const st = getEffectiveMoveStats(moveId, s.perks, true);
        const affordable =
          s.mode === 'playing' &&
          s.playerPlan.length < 3 &&
          canAffordMoveAt(s.player.ammo, s.player.maxAmmo, s.playerPlan, moveId, s.enemyPlan);
        const rangeText = `${st.advanceBefore ? '전진+' : ''}${st.minRange}~${st.maxRange}칸`;
        const adaptLv = s.enemy.spriteId === 'philosopher' ? (s.enemy.adaptedMoves[moveId] ?? 0) : 0;
        const trait =
          adaptLv > 0
            ? `학습Lv${adaptLv}`
            : moveId === 'jab'
              ? '표식'
              : moveId === 'cross'
                ? st.ignoreCornerRecoil
                  ? '관통·안전'
                  : '반동'
                : moveId === 'upper'
                  ? '넉백'
                  : '가드파괴';

        return `
          <button class="move-btn" data-move="${moveId}" style="--accent:${st.accent}" ${affordable ? '' : 'disabled'}>
            <div class="move-top">
              <div class="move-title-wrap">
                ${moveIconSvg(moveId, st.accent)}
                <div>
                  <div class="move-name" style="color:${st.accent}">${st.name}</div>
                  <div class="move-gun">${st.gunLabel}</div>
                </div>
              </div>
              <span class="move-cost">-${st.ammoCost}탄</span>
            </div>
            <div class="move-chips">
              <span class="stat-chip dmg">DMG ${st.damage}</span>
              <span class="stat-chip">${rangeText}</span>
              <span class="stat-chip" style="${adaptLv > 0 ? 'color:#f87171;border-color:#991b1b' : ''}">${trait}</span>
            </div>
          </button>
        `;
      };

      const renderFootworkBtn = (moveId: MoveId) => {
        const st = getEffectiveMoveStats(moveId, s.perks, true);
        const affordable = s.mode === 'playing' && s.playerPlan.length < 3;
        const sub =
          moveId === 'slip'
            ? '회피+2'
            : moveId === 'step_in'
              ? '앞 1칸'
              : s.perks.includes('phantom_backstep')
                ? '뒤1·잔상'
                : '뒤 1칸';
        const gainBadge = moveId === 'slip' ? '회피+2' : `+${st.ammoGain}`;

        return `
          <button class="move-btn footwork-btn" data-move="${moveId}" style="--accent:${st.accent}" ${affordable ? '' : 'disabled'}>
            <div class="move-top">
              <div class="move-title-wrap">
                ${moveIconSvg(moveId, st.accent)}
                <span class="move-name" style="color:${st.accent}">${st.name}</span>
              </div>
              <span class="move-cost gain">${gainBadge}</span>
            </div>
            <div class="move-chips">
              <span class="stat-chip">${sub}</span>
            </div>
          </button>
        `;
      };

      const ownedHtml =
        s.perks.length > 0
          ? `<div class="owned-perks">${s.perks
              .map(
                (id) =>
                  `<button type="button" class="perk-chip ${s.inspectedPerk === id ? 'active' : ''}" data-owned-perk="${id}" style="border-color:${PERKS[id].accent}">${PERKS[id].name}</button>`,
              )
              .join('')}</div>`
          : '';

      plannerEl.innerHTML = `
        <div class="planner-head">
          <span>내 3박자 (슬롯 탭 = 취소)</span>
          <span>탄창 ${s.player.ammo} → <strong style="color:var(--brass)">${projectedEndAmmo}</strong></span>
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
          <button class="clear-btn" id="btn-clear" ${s.mode === 'playing' && s.playerPlan.length > 0 ? '' : 'disabled'}>비우기</button>
          <button class="fight-btn" id="btn-fight" ${s.mode === 'playing' && s.playerPlan.length === 3 ? '' : 'disabled'}>
            ${s.mode === 'resolving' ? '교전 중...' : s.playerPlan.length === 3 ? '격발! (FIGHT)' : `3박자 선택 (${s.playerPlan.length}/3)`}
          </button>
        </div>
      `;

      plannerEl.querySelectorAll<HTMLElement>('[data-slot]').forEach((el) => {
        el.addEventListener('click', () => this.removeMoveAt(Number(el.dataset.slot)));
      });

      plannerEl.querySelectorAll<HTMLButtonElement>('[data-owned-perk]').forEach((btn) => {
        btn.addEventListener('click', () => this.toggleInspectPerk(btn.dataset.ownedPerk as PerkId));
      });

      plannerEl.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((btn) => {
        const moveId = btn.dataset.move as MoveId;
        btn.addEventListener('click', () => this.queueMove(moveId));
        btn.addEventListener('mouseenter', () => {
          const st = getEffectiveMoveStats(moveId, s.perks, true);
          if (st.kind === 'attack') {
            this.ringCanvas?.setRangePreview({
              side: 'player',
              minRange: st.minRange,
              maxRange: st.maxRange,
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

  private renderModal(): void {
    const slot = this.root.querySelector('#modal-slot');
    if (!slot) return;
    const s = this.state;

    if (s.showHelp) {
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title">GUNGLOVE 이종 격투장 규칙</h2>
            <ul class="help-list">
              <li><strong>패턴 간파:</strong> 첫 턴엔 상대 3박자가 모두 ???로 가려집니다. 교전 중 본 기술은 다음 턴부터 공개되고, <strong>위빙·잔상 회피나 헛격발 유도 시 추가 간파!</strong></li>
              <li><strong>적 범위 확인:</strong> 공개된 적 슬롯이나 획득한 특전 칩을 탭하면 링 사거리와 세부 효과를 볼 수 있습니다.</li>
              <li><strong>속도순 3박자:</strong> 위빙/가드/발도준비 → 잽/스텝 → 훅 → 라이트/어퍼 순 발동.</li>
              <li><strong>원-투 스나이프(잽→라이트):</strong> 잽 표식 적엔 2~5칸 · +3뎀(총 6). <strong>셋업 샷건(잽→어퍼):</strong> 선공 + 넉백 2(벽꿍 +2).</li>
              <li><strong>위빙 vs 잔상 백스텝:</strong> 위빙은 모든 공격 회피(+2탄·카운터, 헛위빙=빈틈). 잔상 백스텝 특전은 후퇴 시 끝사거리 공격까지 잔상 회피!</li>
            </ul>
            <button class="primary-btn" id="btn-close-help">링으로 돌아가기</button>
          </div>
        </div>
      `;
      slot.querySelector('#btn-close-help')?.addEventListener('click', () => {
        this.state.showHelp = false;
        this.renderUI();
      });
      return;
    }

    if (s.mode === 'perk') {
      const choicesHtml = s.perkChoices
        .map((id) => {
          const p = PERKS[id];
          return `
            <button class="perk-choice" data-perk="${id}">
              <div class="perk-choice-top">
                <span class="perk-choice-name" style="color:${p.accent}">${p.name}</span>
                <span class="perk-choice-tag" style="color:${p.accent}">${p.tag}</span>
              </div>
              <div class="perk-choice-desc">${p.desc}</div>
            </button>
          `;
        })
        .join('');

      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title">ROUND ${s.roundIndex + 1} K.O. 승리!</h2>
            <p class="modal-sub">1. 코너맨 정비를 고른 뒤, 2. 탄종 개조를 선택하세요</p>
            <div class="cornerman-row">
              <button class="corner-opt ${s.cornerChoice === 'heal' ? 'selected' : ''}" id="corner-heal">
                응급 처치<br/><strong>HP +8 회복</strong>
              </button>
              <button class="corner-opt ${s.cornerChoice === 'tune' ? 'selected' : ''}" id="corner-tune">
                글러브 튜닝<br/><strong>최대 HP +3 · 회복 +3</strong>
              </button>
            </div>
            ${choicesHtml}
            ${
              !s.perkRerolledThisRound
                ? `<button class="reward-btn" id="btn-reroll">광고 보고 탄종 리롤 (${adService.isNative ? 'AdMob' : '웹 테스트'})</button>`
                : ''
            }
          </div>
        </div>
      `;
      slot.querySelector('#corner-heal')?.addEventListener('click', () => {
        sfx.playClick();
        this.state.cornerChoice = 'heal';
        this.renderModal();
      });
      slot.querySelector('#corner-tune')?.addEventListener('click', () => {
        sfx.playClick();
        this.state.cornerChoice = 'tune';
        this.renderModal();
      });
      slot.querySelectorAll<HTMLButtonElement>('[data-perk]').forEach((btn) => {
        btn.addEventListener('click', () => this.choosePerk(btn.dataset.perk as PerkId));
      });
      slot.querySelector('#btn-reroll')?.addEventListener('click', () => void this.handleRerollPerks());
      return;
    }

    if (s.mode === 'ko') {
      const curEnemy = this.getCurrentEnemies()[s.roundIndex];
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title" style="color:#fb7185">K.O. 다운!</h2>
            <p class="modal-sub">${curEnemy.name}에게 쓰러졌습니다.<br/>${curEnemy.styleTip}</p>
            ${
              !s.reviveUsedThisRun
                ? `<button class="reward-btn" id="btn-revive">광고 보고 HP 절반 부활 (1회)</button>`
                : ''
            }
            <button class="primary-btn" id="btn-restart">처음부터 다시 도전</button>
          </div>
        </div>
      `;
      slot.querySelector('#btn-revive')?.addEventListener('click', () => void this.handleRevive());
      slot.querySelector('#btn-restart')?.addEventListener('click', () => this.restartRun());
      return;
    }

    if (s.mode === 'victory') {
      const bestReel = buildTournamentBestReel(s.tournamentHighlights);
      const isLegends = s.leagueId === 'legends';
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title">${isLegends ? 'BOXING LEGENDS CHAMPION!' : 'ARENA CHAMPION!'}</h2>
            <p class="modal-sub">${
              isLegends
                ? '플로이드·팩맨·포어맨·아이언 타이거·무하마드 알리안 5연전 제패!'
                : '스파르타·사무라이·철학자·매그넘 킹 5연전 제패!'
            }</p>
            <div class="stats-grid">
              <div class="stat-box"><div class="stat-val">${s.stats.turns}</div><div class="stat-lbl">총 턴</div></div>
              <div class="stat-box"><div class="stat-val">${s.stats.whiffsInduced}</div><div class="stat-lbl">헛격발 유도</div></div>
              <div class="stat-box"><div class="stat-val">${s.stats.countersLanded}</div><div class="stat-lbl">카운터</div></div>
            </div>
            ${
              !isLegends
                ? `<button class="fight-btn" id="btn-next-league">🥊 전설 복싱 챔피언 리그 이어서 도전! ▶</button>`
                : ''
            }
            ${
              bestReel.length > 0
                ? `<button class="reward-btn" id="btn-tournament-reel">🏆 토너먼트 베스트 리플레이 (${bestReel.length}장면)</button>`
                : ''
            }
            <button class="primary-btn" id="btn-restart">새 토너먼트 시작</button>
          </div>
        </div>
      `;
      slot.querySelector('#btn-next-league')?.addEventListener('click', () => {
        this.switchLeague('legends', true);
      });
      slot.querySelector('#btn-tournament-reel')?.addEventListener('click', () => {
        this.openTournamentBestReel();
      });
      slot.querySelector('#btn-restart')?.addEventListener('click', () => this.restartRun());
      return;
    }

    slot.innerHTML = '';
  }
}

const appRoot = document.querySelector<HTMLElement>('#app');
if (appRoot) {
  new GungloveApp(appRoot);
}
