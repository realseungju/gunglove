import { choosePlayerBotPlan, makeRng, type PlayerBotStyle } from '../src/game/bot';
import { createEnemyScoutState, planEnemyBeats, recordPlayerTurnForScout } from '../src/game/enemies';
import { acceptOriginMercy, applyRoundStartEffects, createEnemy, createPlayer, resolveExchange } from '../src/game/engine';
import { getTowerFloorConfig } from '../src/game/tower';
import type { BeatEvent, PerkId, RelicId } from '../src/game/types';

const count = 240;
const seedBase = Number(process.argv[2] ?? 26_125_311);
const styles: PlayerBotStyle[] = ['pressure', 'outbox', 'counter'];
const perks: PerkId[] = ['phase_step', 'gunboxing_sonata', 'shield_eater', 'phantom_counter', 'inferno_hammer'];
const gym = { jab: 4, cross: 4, upper: 4, hook: 4, step_in: 3, backstep: 3, slip: 3 };
const transcendence = { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 0 };
const scenarios: { floor: 190 | 200; hp: number; kit: string; relics: RelicId[] }[] = [
  { floor: 190, hp: 124, kit: 'omega', relics: ['relic_ali', 'relic_creator', 'relic_omega'] },
  { floor: 190, hp: 124, kit: 'frost', relics: ['relic_ali', 'relic_creator', 'relic_frost'] },
  { floor: 200, hp: 145, kit: 'chronos', relics: ['relic_chronos', 'relic_creator', 'relic_omega'] },
  { floor: 200, hp: 145, kit: 'ali', relics: ['relic_ali', 'relic_creator', 'relic_omega'] },
];

for (const { floor, hp, kit, relics } of scenarios) {
  const config = getTowerFloorConfig(floor);
  for (const style of styles) {
    let wins = 0;
    let unassisted = 0;
    let openings = 0;
    let followups = 0;
    let immediateFollowups = 0;
    let fightsWithOpening = 0;
    let signalledOpenings = 0;
    let signalledHits = 0;
    let turns = 0;
    for (let index = 0; index < count; index++) {
      const seed = seedBase + index * 7_919;
      let player = { ...createPlayer(perks), hp, maxHp: hp };
      let enemy = createEnemy(config.archetype);
      let lastExchange: BeatEvent[] = [];
      const scout = createEnemyScoutState();
      let mercy = false;
      let expiry = -1;
      let openingBeat = -1;
      let opens = 0;
      applyRoundStartEffects(player, enemy, config.mutators, relics, transcendence);
      for (let turn = 1; turn <= 45; turn++) {
        turns++;
        const turnSeed = seed + floor * 83_011 + turn * 1_009;
        const opponent = planEnemyBeats(config.archetype, enemy, player, turn, makeRng(turnSeed), scout, config.mutators);
        if ((player.overdrive ?? 0) >= 100) player.overdriveActive = true;
        const plan = choosePlayerBotPlan(style, player, enemy, opponent, gym, perks, lastExchange, makeRng(turnSeed + 297_173));
        const result = resolveExchange(
          player, enemy, plan, opponent.map(beat => beat.move), perks, opponent.map(beat => Boolean(beat.isFeint)),
          makeRng(turnSeed + 973_781), gym, relics, config.mutators, floor, transcendence,
        );
        recordPlayerTurnForScout(scout, plan);
        scout.bonusReveals = Math.min(2, result.events.filter(event =>
          (event.actor === 'enemy' && ['attack_dodged', 'attack_whiff'].includes(event.type))
          || (event.actor === 'player' && event.type === 'guard_break'),
        ).length);
        for (const event of result.events) {
          if (event.actor === 'enemy') scout.seenMoves.add(event.move);
          const beat = (turn - 1) * 3 + event.beatIndex;
          const broken = event.actor === 'enemy' && (
            floor === 190 ? event.move === 'judgment_ray' && event.type === 'barrage_broken'
              : ['origin_counter', 'origin_counter_jab'].includes(event.move) && event.type === 'attack_whiff'
          );
          if (event.finaleOpening) signalledOpenings++;
          if (event.finalePunish) signalledHits++;
          if (broken) {
            opens++;
            openingBeat = beat;
            expiry = beat + (floor === 190 ? 2 : 1);
          } else if (event.actor === 'player' && event.damage > 0 && beat <= expiry &&
            ['attack_hit', 'guard_break', 'wall_slam'].includes(event.type)) {
            followups++;
            if (beat <= openingBeat + 1) immediateFollowups++;
            expiry = -1;
          }
        }
        player = result.player;
        enemy = result.enemy;
        lastExchange = result.events;
        if (result.winner === 'player') {
          wins++;
          if (!mercy && !player.relicChronosUsed) unassisted++;
          break;
        }
        if (result.winner === 'enemy') {
          if (floor !== 200 || mercy) break;
          acceptOriginMercy(player, enemy);
          mercy = true;
          expiry = -1;
        }
      }
      openings += opens;
      if (opens > 0) fightsWithOpening++;
    }
    console.log(JSON.stringify({
      floor, hp, kit, style, count, seedBase, wins, unassisted, openings, followups, immediateFollowups,
      fightsWithOpening, signalledOpenings, signalledHits, turns,
    }));
  }
}
