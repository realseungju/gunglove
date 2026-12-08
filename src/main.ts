import './style.css';
import { sfx } from './audio/sfx';
import { ENEMIES, planEnemyBeats } from './game/enemies';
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
  getEffectiveMoveStats,
  MOVES,
  PLAYER_ATTACK_MOVES,
  PLAYER_FOOTWORK_MOVES,
  speedLabel,
} from './game/moves';
import { PERKS, pickRandomPerks } from './game/perks';
import type { BeatEvent, FighterState, MoveId, PerkId, PlannedBeat, Side } from './game/types';
import { RingCanvas } from './render/ringCanvas';
import { moveIconSvg } from './render/sprites';
import { adService } from './services/adService';

type ScreenMode = 'playing' | 'resolving' | 'ko_replay' | 'perk' | 'ko' | 'victory';
type CornermanChoice = 'heal' | 'tune';

interface KoReplaySnapshot {
  prePlayer: FighterState;
  preEnemy: FighterState;
  postPlayer: FighterState;
  postEnemy: FighterState;
  fatalEvent: BeatEvent;
  koEvent: BeatEvent;
  winner: Side;
  loopText: string;
}

interface GameSession {
  roundIndex: number;
  turnNumber: number;
  player: FighterState;
  enemy: FighterState;
  enemyPlan: PlannedBeat[];
  playerPlan: MoveId[];
  perks: PerkId[];
  perkChoices: PerkId[];
  cornerChoice: CornermanChoice;
  koReplay: KoReplaySnapshot | null;
  mode: ScreenMode;
  activeBeatIndex: number;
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

  private createFreshRun(completedRuns: number): GameSession {
    const perks: PerkId[] = [];
    const player = createPlayer(perks);
    const enemyArch = ENEMIES[0];
    const enemy = createEnemy(enemyArch);
    const enemyPlan = planEnemyBeats(enemyArch, enemy, player, 1);

    return {
      roundIndex: 0,
      turnNumber: 1,
      player,
      enemy,
      enemyPlan,
      playerPlan: [],
      perks,
      perkChoices: [],
      cornerChoice: 'heal',
      koReplay: null,
      mode: 'playing',
      activeBeatIndex: -1,
      logLine: '이종 격투장 개막! 상대 3박자를 읽고 카운터 콤보를 짜세요!',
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
    }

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

  private async executeTurn(): Promise<void> {
    if (this.state.mode !== 'playing' || this.state.playerPlan.length !== 3) return;
    sfx.unlock();
    this.state.mode = 'resolving';
    this.state.stats.turns += 1;
    this.ringCanvas?.setRangePreview(null);

    const enemyMoves = this.state.enemyPlan.map((b) => b.move);
    this.state.enemyPlan = this.state.enemyPlan.map((b) => ({ ...b, hidden: false }));

    const result = resolveExchange(
      this.state.player,
      this.state.enemy,
      this.state.playerPlan,
      enemyMoves,
      this.state.perks,
    );

    const simPlayer = cloneFighter(this.state.player);
    const simEnemy = cloneFighter(this.state.enemy);
    let preFatalPlayer = cloneFighter(simPlayer);
    let preFatalEnemy = cloneFighter(simEnemy);
    let lastFatalEvent: BeatEvent | null = null;
    let capturedKoReplay: KoReplaySnapshot | null = null;

    for (const ev of result.events) {
      this.state.activeBeatIndex = ev.beatIndex;
      this.renderUI();

      if (ev.type !== 'ko') {
        preFatalPlayer = cloneFighter(simPlayer);
        preFatalEnemy = cloneFighter(simEnemy);
        lastFatalEvent = ev;
      }

      if (
        ev.type === 'attack_hit' ||
        ev.type === 'attack_whiff' ||
        ev.type === 'attack_dodged' ||
        ev.type === 'wall_slam' ||
        ev.type === 'guard_break'
      ) {
        const targetMarked =
          ev.actor === 'player' ? simEnemy.markStacks > 0 : simPlayer.markStacks > 0;
        if (ev.move === 'cross' || ev.move === 'upper' || ev.move === 'iaido_cleave') {
          this.ringCanvas?.playWindup(ev.actor, ev.move, targetMarked);
          sfx.playWindup(ev.move, targetMarked);
          await this.sleep(targetMarked && ev.move === 'cross' ? 220 : 170);
        } else {
          this.ringCanvas?.playWindup(ev.actor, ev.move, targetMarked);
          await this.sleep(85);
        }
      }

      this.state.logLine = ev.summary;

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

      if (ev.type === 'ko' && lastFatalEvent && result.winner) {
        capturedKoReplay = {
          prePlayer: cloneFighter(preFatalPlayer),
          preEnemy: cloneFighter(preFatalEnemy),
          postPlayer: cloneFighter(simPlayer),
          postEnemy: cloneFighter(simEnemy),
          fatalEvent: lastFatalEvent,
          koEvent: ev,
          winner: result.winner,
          loopText: '라이브 피니시',
        };
      }

      if (ev.actor === 'enemy' && (ev.type === 'attack_whiff' || ev.type === 'attack_dodged')) {
        this.state.stats.whiffsInduced += 1;
      }
      if (ev.actor === 'player' && ev.bonusTags.some((t) => t.startsWith('COUNTER'))) {
        this.state.stats.countersLanded += 1;
      }

      this.state.player = cloneFighter(simPlayer);
      this.state.enemy = cloneFighter(simEnemy);
      this.ringCanvas?.playBeatEvent(ev, simPlayer, simEnemy);
      sfx.playEvent(ev);
      this.renderUI();

      const pauseMs =
        ev.type === 'ko'
          ? ev.move === 'upper'
            ? 1900
            : 1450
          : ev.type === 'phase_shift'
            ? 850
            : ev.type === 'attack_dodged'
              ? 620
              : ev.type === 'wall_slam' || ev.type === 'guard_break' || ev.damage >= 6
                ? 640
                : 460;
      await this.sleep(pauseMs);
    }

    this.state.player = result.player;
    this.state.enemy = result.enemy;
    this.state.activeBeatIndex = -1;
    this.state.playerPlan = [];

    if (result.winner && capturedKoReplay) {
      // Enter unobstructed KO Instant Replay mode! Loops twice automatically; player advances on click.
      this.state.koReplay = capturedKoReplay;
      this.state.mode = 'ko_replay';
      this.state.logLine =
        result.winner === 'player'
          ? 'K.O. 리플레이 재생 중! 감상 후 버튼을 눌러 진행하세요.'
          : '다운 리플레이 재생 중! 버튼을 눌러 계속하세요.';
      this.renderUI();
      void this.runKoReplayLoop(2);
      return;
    }

    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, false);
    this.state.turnNumber += 1;
    const arch = ENEMIES[this.state.roundIndex];
    this.state.enemyPlan = planEnemyBeats(
      arch,
      this.state.enemy,
      this.state.player,
      this.state.turnNumber,
    );
    this.state.mode = 'playing';
    this.state.logLine = `턴 ${this.state.turnNumber} — 다음 3박자를 조합하세요!`;
    this.renderUI();
  }

  private async runKoReplayLoop(loops: number): Promise<void> {
    const token = ++this.replayToken;
    const snap = this.state.koReplay;
    if (!snap) return;

    for (let i = 1; i <= loops; i++) {
      if (token !== this.replayToken || this.state.mode !== 'ko_replay') return;

      const badge = loops > 1 ? `INSTANT REPLAY ${i}/${loops}` : 'INSTANT REPLAY';
      snap.loopText = badge;
      this.ringCanvas?.setReplayBadge(badge);
      this.ringCanvas?.resetForReplay(snap.prePlayer, snap.preEnemy);
      this.renderUI();
      await this.sleep(360);
      if (token !== this.replayToken || this.state.mode !== 'ko_replay') return;

      const ev = snap.fatalEvent;
      const targetMarked =
        ev.actor === 'player' ? snap.preEnemy.markStacks > 0 : snap.prePlayer.markStacks > 0;
      this.ringCanvas?.playWindup(ev.actor, ev.move, targetMarked);
      sfx.playWindup(ev.move, targetMarked);
      await this.sleep(ev.move === 'cross' || ev.move === 'upper' ? 240 : 120);
      if (token !== this.replayToken || this.state.mode !== 'ko_replay') return;

      // Play fatal blow + KO slow-motion launch/bounce!
      this.ringCanvas?.playBeatEvent(ev, snap.postPlayer, snap.postEnemy);
      sfx.playEvent(ev);
      await this.sleep(160);
      if (token !== this.replayToken || this.state.mode !== 'ko_replay') return;

      this.ringCanvas?.playBeatEvent(snap.koEvent, snap.postPlayer, snap.postEnemy);
      sfx.playEvent(snap.koEvent);

      await this.sleep(snap.koEvent.move === 'upper' ? 2100 : 1650);
    }

    if (token === this.replayToken && this.state.mode === 'ko_replay' && this.state.koReplay) {
      this.state.koReplay.loopText = '리플레이 완료 (다시 보기 가능)';
      this.ringCanvas?.setReplayBadge('KO REPLAY END');
      this.renderUI();
    }
  }

  private async finishKoReplay(): Promise<void> {
    const snap = this.state.koReplay;
    if (!snap) return;
    this.replayToken++;
    this.ringCanvas?.setReplayBadge(null);
    this.state.koReplay = null;
    sfx.playClick();

    if (snap.winner === 'player') {
      if (this.state.roundIndex >= ENEMIES.length - 1) {
        this.state.completedRuns += 1;
        this.state.mode = 'victory';
        this.state.logLine = '챔피언 등극! 이종 격투장 5명의 전설을 모두 K.O. 시켰습니다!';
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

  private choosePerk(perkId: PerkId): void {
    sfx.playClick();
    this.state.perks.push(perkId);
    this.state.roundIndex += 1;
    this.state.turnNumber = 1;

    const arch = ENEMIES[this.state.roundIndex];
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
    this.state.enemyPlan = planEnemyBeats(arch, this.state.enemy, this.state.player, 1);
    this.state.playerPlan = [];
    this.state.mode = 'playing';
    this.state.logLine = `${arch.name} 등장! ${arch.styleTip}`;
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
    const arch = ENEMIES[this.state.roundIndex];
    this.state.enemyPlan = planEnemyBeats(
      arch,
      this.state.enemy,
      this.state.player,
      this.state.turnNumber,
    );
    this.state.mode = 'playing';
    this.state.logLine = '기적의 재기! 탄창 풀장전 완료!';
    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
    this.renderUI();
  }

  private restartRun(): void {
    sfx.unlock();
    sfx.playRoundBell();
    this.state = this.createFreshRun(this.state.completedRuns);
    this.ringCanvas?.clearRoundFloor();
    this.ringCanvas?.syncFighters(this.state.player, this.state.enemy, true);
    this.renderUI();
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

  private getBossLiveStatusText(): string {
    const e = this.state.enemy;
    const arch = ENEMIES[this.state.roundIndex];
    if (e.spriteId === 'samurai') {
      return `발도 기: ${'🔥'.repeat(e.iaidoCharge) || '없음'} (${e.iaidoCharge}/3) · 피격 시 발도 해제`;
    }
    if (e.spriteId === 'philosopher') {
      const entries = (['jab', 'cross', 'upper', 'hook'] as MoveId[])
        .filter((m) => (e.adaptedMoves[m] ?? 0) > 0)
        .map((m) => `${MOVES[m].name} Lv${e.adaptedMoves[m]}`);
      return entries.length > 0
        ? `학습 완료: ${entries.join(' · ')} (카운터는 무시)`
        : '변증법적 학습: 같은 기술 맞으면 피해 감소·반격!';
    }
    if (e.spriteId === 'king') {
      return e.enraged
        ? '⚡ 2페이즈 각성 중! (전 공격 +1 · 매그넘 러시)'
        : arch.passiveDesc;
    }
    return arch.passiveDesc;
  }

  private renderUI(): void {
    const s = this.state;
    const enemyArch = ENEMIES[s.roundIndex];

    const roundPill = this.root.querySelector('#round-pill');
    if (roundPill) roundPill.textContent = `R${s.roundIndex + 1}/${ENEMIES.length}`;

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

    // 2. Enemy 3-beat Telegraph + Live Boss Passive Strip
    const teleEl = this.root.querySelector('#telegraph-box');
    if (teleEl) {
      const slotsHtml = s.enemyPlan
        .map((beat, idx) => {
          const active = s.activeBeatIndex === idx ? 'active-beat' : '';
          if (beat.hidden) {
            return `
              <div class="beat-slot hidden-beat ${active}">
                <span class="beat-num">B${idx + 1}</span>
                <span class="beat-speed">?</span>
                <span class="beat-label" style="color:var(--purple)">???</span>
                <span class="beat-sub">미공개</span>
              </div>
            `;
          }
          const def = MOVES[beat.move];
          return `
            <div class="beat-slot ${active}">
              <span class="beat-num">B${idx + 1}</span>
              <span class="beat-speed">${speedLabel(def.speed)}</span>
              <span class="beat-label" style="color:${def.accent}">${moveIconSvg(beat.move, def.accent)} ${def.name}</span>
              <span class="beat-sub">${def.gunLabel}</span>
            </div>
          `;
        })
        .join('');

      teleEl.innerHTML = `
        <div class="telegraph-head">
          <span>${enemyArch.title}</span>
          <span class="telegraph-tip">${enemyArch.styleTip}</span>
        </div>
        <div class="boss-passive-strip">
          <span>${this.getBossLiveStatusText()}</span>
        </div>
        <div class="beat-row">${slotsHtml}</div>
      `;
    }

    // 3. Action Log & Live Combo Preview
    const logEl = this.root.querySelector('#log-banner');
    if (logEl) {
      const combos =
        s.mode === 'playing' ? detectPlannedCombos(s.playerPlan, s.enemyPlan, s.perks) : [];
      const pills = combos
        .map((c) => `<span class="combo-pill ${c.includes('주의') ? 'warn' : ''}">${c}</span>`)
        .join('');
      logEl.innerHTML = `
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${s.logLine}</span>
        ${pills ? `<div class="combo-pills">${pills}</div>` : ''}
      `;
    }

    // 4. Player Planner OR Unobstructed KO Replay Panel!
    const plannerEl = this.root.querySelector('#planner');
    if (plannerEl && s.mode === 'ko_replay' && s.koReplay) {
      const snap = s.koReplay;
      const def = MOVES[snap.fatalEvent.move];
      const isWin = snap.winner === 'player';
      const nextLabel = isWin
        ? s.roundIndex >= ENEMIES.length - 1
          ? '우승 결과 보기 ▶'
          : '보상 고르기 ▶'
        : '결과 확인 ▶';
      const tagsHtml = snap.fatalEvent.bonusTags
        .map((t) => `<span class="combo-pill">${t}</span>`)
        .join('');

      plannerEl.innerHTML = `
        <div class="replay-panel">
          <div class="replay-card ${isWin ? '' : 'defeat'}">
            <div class="replay-head">
              <span class="replay-title">${isWin ? 'K.O. 피니시 하이라이트!' : 'K.O. 다운 하이라이트'}</span>
              <span class="replay-loop-tag">${snap.loopText}</span>
            </div>
            <div class="replay-move-row">
              <div class="replay-move-left">
                ${moveIconSvg(snap.fatalEvent.move, def.accent)}
                <div>
                  <div style="font-size:13px;font-weight:900;color:${def.accent}">${def.name} (${def.gunLabel})</div>
                  <div style="font-size:10px;color:var(--muted)">${snap.fatalEvent.summary}</div>
                </div>
              </div>
              <span class="replay-dmg">${snap.fatalEvent.damage > 0 ? `-${snap.fatalEvent.damage} HP` : 'K.O.'}</span>
            </div>
            ${tagsHtml ? `<div class="replay-tags">${tagsHtml}</div>` : ''}
          </div>
          <div class="replay-actions">
            <button class="replay-again-btn" id="btn-replay-again">다시 보기</button>
            <button class="fight-btn" id="btn-replay-next">${nextLabel}</button>
          </div>
        </div>
      `;

      plannerEl.querySelector('#btn-replay-again')?.addEventListener('click', () => {
        sfx.unlock();
        void this.runKoReplayLoop(1);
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
                  : '반동·코너빈틈'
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
          moveId === 'slip' ? '회피+2/헛빈틈' : moveId === 'step_in' ? '앞 1칸' : '뒤 1칸';
        const gainBadge = moveId === 'slip' ? '회피+2' : `+${st.ammoGain}`;

        return `
          <button class="move-btn" data-move="${moveId}" style="--accent:${st.accent}" ${affordable ? '' : 'disabled'}>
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
                  `<span class="perk-chip" style="border-color:${PERKS[id].accent}">${PERKS[id].name}</span>`,
              )
              .join('')}</div>`
          : '';

      plannerEl.innerHTML = `
        <div class="planner-head">
          <span>내 3박자 콤보 (슬롯 탭 = 취소)</span>
          <span>예상 탄창 ${s.player.ammo} → <strong style="color:var(--brass)">${projectedEndAmmo}</strong></span>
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
            ${s.mode === 'resolving' ? '교전 중...' : s.playerPlan.length === 3 ? '격발! (FIGHT)' : `3박자를 채우세요 (${s.playerPlan.length}/3)`}
          </button>
        </div>
      `;

      plannerEl.querySelectorAll<HTMLElement>('[data-slot]').forEach((el) => {
        el.addEventListener('click', () => this.removeMoveAt(Number(el.dataset.slot)));
      });

      plannerEl.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((btn) => {
        const moveId = btn.dataset.move as MoveId;
        btn.addEventListener('click', () => this.queueMove(moveId));
        btn.addEventListener('mouseenter', () => {
          const st = getEffectiveMoveStats(moveId, s.perks, true);
          if (st.kind === 'attack') {
            this.ringCanvas?.setRangePreview({
              minRange: st.minRange,
              maxRange: st.maxRange,
              advanceBefore: st.advanceBefore,
              accent: st.accent,
            });
          } else {
            this.ringCanvas?.setRangePreview(null);
          }
        });
        btn.addEventListener('mouseleave', () => this.ringCanvas?.setRangePreview(null));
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
              <li><strong>속도순 3박자:</strong> 위빙/가드/발도준비 → 잽/스텝 → 훅 → 라이트/어퍼 순으로 발동합니다.</li>
              <li><strong>원-투 스나이프(잽 → 라이트):</strong> 맨땅 라이트는 2~4칸·3뎀(코너 반동=빈틈). 잽 표식 적엔 <strong>2~5칸 · +3뎀(총 6)</strong>!</li>
              <li><strong>셋업 샷건(잽 → 어퍼컷):</strong> 어퍼컷이 <strong>빠름(선공)</strong> 승격 + 넉백 2칸(코너 벽꿍 +2)!</li>
              <li><strong>위빙(회피 vs 헛위빙):</strong> 공격 회피 시 <strong>+2탄 & 카운터(+2·관통)</strong>! 공격 없는 박자엔 <strong>헛위빙(빈틈)</strong>!</li>
              <li><strong>보스 공략:</strong> 스파르타(훅으로 방패 파괴) · 사무라이(발도 준비 중 타격으로 3중첩 기 해제!) · 철학자(기술 섞기 & 카운터) · 챔피언(2페이즈 각성 주의!)</li>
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
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title" style="color:#fb7185">K.O. 다운!</h2>
            <p class="modal-sub">${ENEMIES[s.roundIndex].name}에게 쓰러졌습니다.<br/>${ENEMIES[s.roundIndex].styleTip}</p>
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
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <h2 class="modal-title">ARENA CHAMPION!</h2>
            <p class="modal-sub">스파르타·사무라이·철학자·챔피언까지 5연전 제패!</p>
            <div class="stats-grid">
              <div class="stat-box"><div class="stat-val">${s.stats.turns}</div><div class="stat-lbl">총 턴</div></div>
              <div class="stat-box"><div class="stat-val">${s.stats.whiffsInduced}</div><div class="stat-lbl">헛격발 유도</div></div>
              <div class="stat-box"><div class="stat-val">${s.stats.countersLanded}</div><div class="stat-lbl">카운터</div></div>
            </div>
            <button class="primary-btn" id="btn-restart">새 토너먼트 시작</button>
          </div>
        </div>
      `;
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
