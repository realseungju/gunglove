import type { GymSkillId, TranscendentGymSkillId } from '../game/types';
import { ATTACK_GYM_LV4_DAMAGE } from '../game/meta';

const attackMastery = `Base damage +${ATTACK_GYM_LV4_DAMAGE}`;

export const ENGLISH_BASIC_TRAINING = {
  jab: ['Base accuracy rises from 80% to 87%.', 'Base accuracy rises to 94%.',
    'Base accuracy rises to 100%. Repeated Jabs on a marked target deal +1 damage.', attackMastery],
  cross: ['Base accuracy rises from 75% to 83%.', 'Base accuracy rises to 91%.',
    'Base accuracy rises to 100%. Recoiling into a corner no longer leaves you exposed.', attackMastery],
  upper: ['Base accuracy rises from 75% to 83%.', 'Base accuracy rises to 91%.',
    'Base accuracy rises to 100%. Wall slam damage +1. Damage at 2 tiles rises from 70% to 85%.', attackMastery],
  hook: ['Base accuracy rises from 80% to 87%.', 'Base accuracy rises to 94%. Shield breaks deal +1 damage.',
    'Base accuracy rises to 100%. Breaking a shield refunds 1 ammo.', attackMastery],
  step_in: ['An attack on the beat immediately after Step In gains 10 percentage points of accuracy.',
    'Hook or Uppercut on the beat immediately after Step In deals +1 damage.',
    'The next attack gains 15 percentage points of accuracy. Stepping in grants a one-hit guard that blocks 1 damage.'],
  backstep: ['An attack on the beat immediately after Backstep gains 10 percentage points of accuracy.',
    'Take 1 less damage when hit at the edge of an attack’s range.',
    'Once per turn, Backstep reloads 2 rounds instead of 1.'],
  slip: ['Slip dodge chance +4 percentage points.',
    'Slip dodge chance +8 percentage points. Grazing hits deal 1 less damage, to a minimum of 1.',
    'Slip dodge chance +12 percentage points. Repeated Slip fatigue is halved to 10 percentage points.'],
} satisfies Record<GymSkillId, readonly string[]>;

export const ENGLISH_LIMIT_BREAKS = {
  iron_heart: {
    name: 'Iron Heart',
    summary: '+4 starting max HP and +3 percentage points of corner recovery per level.',
    levelDesc: (level) => `Starting max HP +${level * 4} · Corner recovery +${level * 3}%`,
  },
  power_break: {
    name: 'Power Break',
    summary: '+1 damage to combo finishers and counters per level. Wall slams gain +1 at Lv3 and +2 at Lv5.',
    levelDesc: (level) => `Finisher and counter damage +${level}${level >= 5 ? ' · Wall slam +2' : level >= 3 ? ' · Wall slam +1' : ''}`,
  },
  od_core: {
    name: 'Overdrive Core',
    summary: '+10% starting Overdrive and +10% Overdrive charge rate per level.',
    levelDesc: (level) => `Starting Overdrive +${level * 10}% · Charge rate +${level * 10}%`,
  },
  lucky_gunslinger: {
    name: 'Lucky Gunslinger',
    summary: '+2% lucky critical chance and +5% chance to survive a knockout at 1 HP per level. One free reroll at Lv3 and two at Lv5.',
    levelDesc: (level) => `Lucky crit +${level * 2}% · Last Stand +${level * 5}%${level >= 5 ? ' · 2 free rerolls' : level >= 3 ? ' · 1 free reroll' : ''}`,
  },
  relic_resonance: {
    name: 'Relic Resonance',
    summary: 'Raises the active relic cap from 3 to 4 during a run.',
    levelDesc: () => '4 active relic slots unlocked.',
  },
} satisfies Record<TranscendentGymSkillId, { name: string; summary: string; levelDesc: (level: number) => string }>;

export const ENGLISH_COMBAT_GUIDE = {
  basic: {
    name: 'Combat Basics',
    entries: [
      ['Speed and turn order', 'More ⚡ means a move acts sooner. Slip and Guard (4) → Jab and footwork (3) → Hook (2) → Cross and Uppercut (1). You act first on ties. Green and red markers show who acts first.'],
      ['Shields and Hook', 'Persistent shields carry over between turns, absorb 2 damage per hit, and resist knockback. Hook shatters the shield, deals bonus damage, drains 1 enemy ammo, and leaves the opponent exposed.'],
      ['Read hidden moves', 'Bait a miss, dodge an attack, or break a shield to reveal more of the enemy plan next turn. Repeat attempts on a boss help you read its moves sooner.'],
      ['Slip and training', 'A successful Slip reloads 2 rounds and readies a guard-piercing counter for +2 damage. A mistimed Slip may graze for half damage. Spend PT from bosses to upgrade seven skills at the gym.'],
    ],
  },
  combo: {
    name: 'Combos & Overdrive',
    entries: [
      ['When to use Jab or Uppercut', 'Jab advances 1 tile before striking. Uppercut deals full damage at 1 tile and 70% at 2 tiles, or 85% at Uppercut Lv3.'],
      ['Fighting at range', 'At maximum range, Jab and Cross have a 40% and 35% chance respectively to deal 70% damage. Hawk Eye and Overdrive remove this penalty. At 3+ tiles, Cross gains +1 damage and +12% lucky critical chance. Marks extend Cross range.'],
      ['Jab perks', 'Counter Jab can interrupt an enemy attack when your Jab lands first. Shuffle Jab lets you backstep after a first strike. These perks are ingredients for Stopper Jab and Butterfly Shuffle.'],
      ['Combos and Overdrive', 'A two-hit chain adds +1 damage. A three-hit finisher adds +3, guarantees the hit, pierces guard, and reloads 1 round. At full Overdrive, activate it for a turn of free ammo, guaranteed hits, and +3 damage on the last beat.'],
    ],
  },
  tower: {
    name: 'Perks & Tower',
    entries: [
      ['Five perk slots', 'Equip up to five perks. Fuse two compatible perks into a stronger perk to free one slot.'],
      ['Boss relics', 'Equip one relic in the gym. Boss relics earned when clearing leagues consecutively from League 1 can also stack during that run.'],
      ['Ascension Tower and Abyss Staircase', 'The Ascension Tower runs from floor 31 to 100. The Abyss Staircase continues to floor 200. Tap a ring rule to see how it affects the fight. Defeat gatekeepers to unlock new checkpoints and rewards.'],
      ['Autosave and starter draft', 'Progress saves after each turn. Higher checkpoints start with more HP and let you draft starter perks before the first fight.'],
    ],
  },
} satisfies Record<'basic' | 'combo' | 'tower', { name: string; entries: readonly (readonly [string, string])[] }>;
