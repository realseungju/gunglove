import type { BeatEvent, ExchangeResult, FighterState, MoveId, Side } from './types';

export type HighlightKind =
  | 'dodge_counter'
  | 'no_hit_combo'
  | 'gimmick_break'
  | 'mega_hit'
  | 'ko_finisher';

export interface HighlightClip {
  id: string;
  roundIndex: number;
  enemyName: string;
  turnNumber: number;
  kind: HighlightKind;
  badge: string;
  shortTab: string;
  title: string;
  subtitle: string;
  score: number;
  prePlayer: FighterState;
  preEnemy: FighterState;
  events: BeatEvent[];
  totalDamage: number;
  featuredMove: MoveId;
  bonusTags: string[];
  isKo: boolean;
  winner: Side | null;
}

export interface TurnRecord {
  roundIndex: number;
  enemyName: string;
  turnNumber: number;
  prePlayer: FighterState;
  preEnemy: FighterState;
  result: ExchangeResult;
}

function isActivePlayerEvade(ev: BeatEvent, allEvents: BeatEvent[]): boolean {
  if (ev.actor !== 'enemy') return false;
  if (ev.type === 'attack_dodged') return true;
  if (ev.type !== 'attack_whiff') return false;
  // Blank shots (e.g. Russian Roulette) are not player evades
  if (ev.bonusTags.includes('찰칵! 공포탄!')) return false;

  const isBlindspotWhiff = ev.bonusTags.some(
    (t) =>
      t.includes('저격 사각지대') ||
      t.includes('미사일 사각지대') ||
      t.includes('대해일 사각지대'),
  );

  // Only count an enemy whiff as a player evade if the player actively moved on this beat or the previous beat!
  return allEvents.some((pe) => {
    if (pe.actor !== 'player') return false;
    if (pe.beatIndex !== ev.beatIndex && pe.beatIndex !== ev.beatIndex - 1) return false;
    if (isBlindspotWhiff) {
      return (
        (pe.move === 'step_in' || pe.move === 'upper' || pe.move === 'jab') &&
        pe.actorPosAfter > pe.actorPosBefore
      );
    }
    return (pe.move === 'backstep' || pe.move === 'cross') && pe.actorPosAfter < pe.actorPosBefore;
  });
}

function collectPlayerTags(events: BeatEvent[]): string[] {
  const tags: string[] = [];
  for (const ev of events) {
    const fromPlayer = ev.actor === 'player';
    const playerEvade = isActivePlayerEvade(ev, events);
    if (fromPlayer || playerEvade) {
      for (const t of ev.bonusTags) {
        if (!tags.includes(t)) tags.push(t);
      }
    }
  }
  return tags.slice(0, 4);
}

/**
 * Evaluates whether a non-KO (or KO) turn qualifies as a noteworthy player highlight clip.
 */
export function evaluateTurnHighlight(rec: TurnRecord): HighlightClip | null {
  const { events } = rec.result;
  if (events.length === 0) return null;

  let playerHits = 0;
  let playerDmg = 0;
  let maxSingleHit = 0;
  let maxHitMove: MoveId | null = null;
  let playerDamaged = 0;
  let evadeCount = 0;
  let dodgeCounterLanded = false;
  let guardBroken = false;
  let iaidoBroken = false;
  let hasComboSynergy = false;

  for (const ev of events) {
    if (ev.actor === 'player') {
      if (ev.type === 'attack_hit' || ev.type === 'wall_slam' || ev.type === 'guard_break') {
        playerHits += 1;
        playerDmg += ev.damage;
        if (ev.damage >= maxSingleHit) {
          maxSingleHit = ev.damage;
          maxHitMove = ev.move;
        }
        if (ev.type === 'guard_break') guardBroken = true;
        if (
          ev.bonusTags.some(
            (t) => t.startsWith('COUNTER') || t.startsWith('헛침 추격'),
          )
        ) {
          dodgeCounterLanded = true;
        }
        if (
          ev.bonusTags.some(
            (t) =>
              t.includes('원-투') ||
              t.includes('셋업') ||
              t.includes('벽꿍') ||
              t.includes('인파이트') ||
              t.includes('도탄'),
          )
        ) {
          hasComboSynergy = true;
        }
        if (ev.bonusTags.some((t) => t.includes('발도 해제'))) {
          iaidoBroken = true;
        }
      }
    } else {
      if (isActivePlayerEvade(ev, events)) {
        evadeCount += 1;
      }
      if (ev.type === 'iaido_broken') {
        iaidoBroken = true;
      }
      if (ev.type === 'attack_hit' || ev.type === 'wall_slam' || ev.type === 'guard_break') {
        playerDamaged += ev.damage;
      }
    }
  }

  // Also count reflect / flow_step / philosopher counter damage taken by player
  if (rec.result.player.hp < rec.prePlayer.hp) {
    playerDamaged = Math.max(playerDamaged, rec.prePlayer.hp - rec.result.player.hp);
  }

  const featuredMove: MoveId = maxHitMove ?? events.find((e) => e.actor === 'player')?.move ?? 'jab';
  const bonusTags = collectPlayerTags(events);

  // 1. Multi-dodge or dodge-into-counter highlight (highest style priority!)
  if (
    (evadeCount >= 2 && playerDmg > 0) ||
    (evadeCount >= 2 && playerDamaged === 0) ||
    (evadeCount >= 1 && dodgeCounterLanded && playerDmg >= 5)
  ) {
    const isDouble = evadeCount >= 2;
    const score =
      90 +
      evadeCount * 12 +
      playerDmg * 2 +
      (playerDamaged === 0 ? 10 : 0) +
      (dodgeCounterLanded ? 8 : 0);
    return {
      id: `r${rec.roundIndex}-t${rec.turnNumber}-dodge`,
      roundIndex: rec.roundIndex,
      enemyName: rec.enemyName,
      turnNumber: rec.turnNumber,
      kind: 'dodge_counter',
      badge: isDouble ? 'MATRIX DODGE' : 'COUNTER PLAY',
      shortTab: isDouble ? '연속 회피' : '회피 반격',
      title: isDouble
        ? playerDmg > 0
          ? `${evadeCount}연속 회피 & 반격!`
          : `노히트 ${evadeCount}연속 회피!`
        : '완벽한 회피 카운터!',
      subtitle: `턴 ${rec.turnNumber} · 회피/헛침 ${evadeCount}회 · 누적 -${playerDmg} HP`,
      score,
      prePlayer: rec.prePlayer,
      preEnemy: rec.preEnemy,
      events,
      totalDamage: playerDmg,
      featuredMove,
      bonusTags,
      isKo: false,
      winner: rec.result.winner,
    };
  }

  // 2. Clean No-Hit Combo (2+ hits or synergy combo with 0 dmg taken)
  if (playerDamaged === 0 && ((playerHits >= 2 && playerDmg >= 5) || (hasComboSynergy && playerDmg >= 6))) {
    const score = 78 + playerDmg * 3 + (hasComboSynergy ? 10 : 0) + playerHits * 4;
    return {
      id: `r${rec.roundIndex}-t${rec.turnNumber}-combo`,
      roundIndex: rec.roundIndex,
      enemyName: rec.enemyName,
      turnNumber: rec.turnNumber,
      kind: 'no_hit_combo',
      badge: 'NO-HIT COMBO',
      shortTab: '무피격 콤보',
      title: `무피격 ${playerHits}연타 콤보!`,
      subtitle: `턴 ${rec.turnNumber} · 피해 0 · 적 -${playerDmg} HP`,
      score,
      prePlayer: rec.prePlayer,
      preEnemy: rec.preEnemy,
      events,
      totalDamage: playerDmg,
      featuredMove,
      bonusTags,
      isKo: false,
      winner: rec.result.winner,
    };
  }

  // 3. Boss Gimmick Break (Shield shatter / Iaido break)
  if ((guardBroken && playerDmg >= 4) || (iaidoBroken && playerDamaged === 0)) {
    const score = 74 + playerDmg * 2 + (playerDamaged === 0 ? 8 : 0);
    return {
      id: `r${rec.roundIndex}-t${rec.turnNumber}-gimmick`,
      roundIndex: rec.roundIndex,
      enemyName: rec.enemyName,
      turnNumber: rec.turnNumber,
      kind: 'gimmick_break',
      badge: guardBroken ? 'GUARD CRUSH' : 'STANCE BREAK',
      shortTab: guardBroken ? '가드 파괴' : '발도 해제',
      title: guardBroken ? '방패 분쇄 역습!' : '발도 간파 & 해제!',
      subtitle: `턴 ${rec.turnNumber} · 누적 -${playerDmg} HP`,
      score,
      prePlayer: rec.prePlayer,
      preEnemy: rec.preEnemy,
      events,
      totalDamage: playerDmg,
      featuredMove,
      bonusTags,
      isKo: false,
      winner: rec.result.winner,
    };
  }

  // 4. Single Mega Hit (7+ single strike)
  if (maxSingleHit >= 7) {
    const score = 68 + maxSingleHit * 3;
    return {
      id: `r${rec.roundIndex}-t${rec.turnNumber}-mega`,
      roundIndex: rec.roundIndex,
      enemyName: rec.enemyName,
      turnNumber: rec.turnNumber,
      kind: 'mega_hit',
      badge: 'MEGA HIT',
      shortTab: `한방 -${maxSingleHit}`,
      title: `초고화력 일격 (-${maxSingleHit} HP)!`,
      subtitle: `턴 ${rec.turnNumber} · 턴 누적 -${playerDmg} HP`,
      score,
      prePlayer: rec.prePlayer,
      preEnemy: rec.preEnemy,
      events,
      totalDamage: playerDmg,
      featuredMove,
      bonusTags,
      isKo: false,
      winner: rec.result.winner,
    };
  }

  return null;
}

/**
 * Builds the KO Finisher clip from the final turn.
 * Keeps the full KO turn sequence when the KO turn itself had a stylish setup (dodge/combo),
 * or focuses cleanly on the decisive finish.
 */
export function buildKoFinisherClip(rec: TurnRecord): HighlightClip {
  const { events, winner } = rec.result;
  const koEv = events.find((e) => e.type === 'ko');
  const fatalIdx = koEv ? Math.max(0, events.indexOf(koEv) - 1) : events.length - 1;
  const fatalEv = events[fatalIdx] ?? events[events.length - 1];

  const isPlayerWin = winner === 'player';
  const totalDmg = events
    .filter(
      (e) =>
        e.actor === (winner ?? 'player') &&
        (e.type === 'attack_hit' || e.type === 'wall_slam' || e.type === 'guard_break'),
    )
    .reduce((acc, e) => acc + e.damage, 0);

  return {
    id: `r${rec.roundIndex}-t${rec.turnNumber}-ko`,
    roundIndex: rec.roundIndex,
    enemyName: rec.enemyName,
    turnNumber: rec.turnNumber,
    kind: 'ko_finisher',
    badge: isPlayerWin ? 'FINAL K.O.' : 'K.O. DOWN',
    shortTab: isPlayerWin ? 'K.O. 피니시' : '다운 장면',
    title: isPlayerWin ? `${rec.enemyName} K.O. 피니시!` : `${rec.enemyName}에게 다운`,
    subtitle: fatalEv ? fatalEv.summary : 'K.O. 피니시',
    score: 200,
    prePlayer: rec.prePlayer,
    preEnemy: rec.preEnemy,
    events,
    totalDamage: totalDmg,
    featuredMove: fatalEv?.move ?? 'jab',
    bonusTags: fatalEv?.bonusTags.slice(0, 4) ?? [],
    isKo: true,
    winner,
  };
}

/**
 * Builds the end-of-round highlight reel: up to 2 best earlier plays (in chronological order)
 * followed by the decisive KO finisher clip.
 */
export function buildRoundHighlightReel(
  earlierHighlights: HighlightClip[],
  koTurn: TurnRecord,
): HighlightClip[] {
  const koClip = buildKoFinisherClip(koTurn);

  if (koTurn.result.winner !== 'player') {
    return [koClip];
  }

  // Pick up to 2 highest-scoring non-KO clips from earlier turns, then sort chronologically
  const topPlays = [...earlierHighlights]
    .filter((c) => c.turnNumber !== koTurn.turnNumber)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .sort((a, b) => a.turnNumber - b.turnNumber);

  return [...topPlays, koClip];
}

/**
 * Picks up to 5 memorable clips across all 5 rounds for the Champion Tournament Best Reel.
 */
export function buildTournamentBestReel(allClips: HighlightClip[]): HighlightClip[] {
  if (allClips.length <= 5) return allClips;

  // Prefer the best non-KO clip from each round + the final champion KO
  const finalKo = [...allClips].reverse().find((c) => c.isKo && c.roundIndex === 4);
  const nonKo = allClips.filter((c) => !c.isKo).sort((a, b) => b.score - a.score);
  const picked: HighlightClip[] = [];
  const usedRounds = new Set<number>();

  for (const clip of nonKo) {
    if (picked.length >= 4) break;
    if (!usedRounds.has(clip.roundIndex)) {
      picked.push(clip);
      usedRounds.add(clip.roundIndex);
    }
  }
  for (const clip of nonKo) {
    if (picked.length >= 4) break;
    if (!picked.includes(clip)) picked.push(clip);
  }

  picked.sort((a, b) => a.roundIndex - b.roundIndex || a.turnNumber - b.turnNumber);
  if (finalKo) picked.push(finalKo);
  return picked;
}
