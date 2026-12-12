import type { PlayerBotStyle } from '../src/game/bot';
import type { GymLevels, PerkId, RelicId, TranscendentGymLevels } from '../src/game/types';

export const BOT_LOADOUT_CHECK_SEED = 391_213;
export const BOT_LOADOUT_SEED_STRIDE = 7_919;
export const BOT_LOADOUT_CHECK_LEVELS = {
  gym: { jab: 4, cross: 4, upper: 4, hook: 4, step_in: 3, backstep: 3, slip: 3 },
  transcendence: { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 1 },
} satisfies { gym: GymLevels; transcendence: TranscendentGymLevels };

type PerkSet = [PerkId, PerkId, PerkId, PerkId, PerkId];
export type RelicSet = [RelicId, RelicId, RelicId, RelicId];

export interface BotLoadout {
  perks: PerkSet;
  relics: RelicSet;
}

// Each style pairs three themed perk sets with four relic sets.
// The first relic is equipped. The other three can all be absorbed by 120F.
export const LOADOUT_CANDIDATES = {
  pressure: {
    perks: [
      ['shield_eater', 'inferno_hammer', 'flash_breaker', 'gunboxing_sonata', 'blood_reaper'],
      ['shield_eater', 'inferno_hammer', 'stopper_jab', 'phase_step', 'pierce_scope'],
      ['shield_eater', 'flash_breaker', 'reaper_pursuit', 'iron_champ', 'gunboxing_sonata'],
    ],
    relics: [
      ['relic_lubu', 'relic_creator', 'relic_asura', 'relic_volt'],
      ['relic_lubu', 'relic_emperor', 'relic_creator', 'relic_volt'],
      ['relic_king', 'relic_creator', 'relic_asura', 'relic_volt'],
      ['relic_lubu', 'relic_emperor', 'relic_asura', 'relic_volt'],
    ],
  },
  outbox: {
    perks: [
      ['godslayer_rail', 'railgun_cannon', 'deadeye_time', 'phase_step', 'drum_mag'],
      ['godslayer_rail', 'railgun_cannon', 'butterfly_shuffle', 'gunboxing_sonata', 'blood_reaper'],
      ['pierce_scope', 'railgun_cannon', 'deadeye_time', 'phantom_counter', 'shield_eater'],
    ],
    relics: [
      ['relic_ramses', 'relic_creator', 'relic_volt', 'relic_emperor'],
      ['relic_ramses', 'relic_creator', 'relic_volt', 'relic_asura'],
      ['relic_ricochet', 'relic_creator', 'relic_volt', 'relic_emperor'],
      ['relic_ramses', 'relic_emperor', 'relic_asura', 'relic_volt'],
    ],
  },
  counter: {
    perks: [
      ['phantom_counter', 'aegis_reflector', 'phase_step', 'shield_eater', 'godslayer_rail'],
      ['phantom_counter', 'stopper_jab', 'gunboxing_sonata', 'blood_reaper', 'shield_eater'],
      ['phantom_counter', 'aegis_reflector', 'railgun_cannon', 'drum_mag', 'inferno_hammer'],
    ],
    relics: [
      ['relic_ali', 'relic_creator', 'relic_volt', 'relic_emperor'],
      ['relic_ali', 'relic_creator', 'relic_volt', 'relic_asura'],
      ['relic_chronos', 'relic_creator', 'relic_volt', 'relic_asura'],
      ['relic_ali', 'relic_emperor', 'relic_asura', 'relic_volt'],
    ],
  },
  rookie: {
    perks: [
      ['drum_mag', 'vamp_rounds', 'pierce_scope', 'aegis_reflector', 'shield_eater'],
      ['drum_mag', 'iron_champ', 'flash_breaker', 'railgun_cannon', 'inferno_hammer'],
      ['drum_mag', 'blood_reaper', 'aegis_reflector', 'stopper_jab', 'godslayer_rail'],
    ],
    relics: [
      ['relic_chronos', 'relic_creator', 'relic_asura', 'relic_emperor'],
      ['relic_king', 'relic_creator', 'relic_volt', 'relic_emperor'],
      ['relic_ali', 'relic_creator', 'relic_volt', 'relic_asura'],
      ['relic_chronos', 'relic_creator', 'relic_asura', 'relic_volt'],
    ],
  },
  careful: {
    perks: [
      ['drum_mag', 'phase_step', 'godslayer_rail', 'aegis_reflector', 'blood_reaper'],
      ['drum_mag', 'phase_step', 'deadeye_time', 'gunboxing_sonata', 'iron_champ'],
      ['drum_mag', 'aegis_reflector', 'pierce_scope', 'phantom_counter', 'shield_eater'],
    ],
    relics: [
      ['relic_ali', 'relic_creator', 'relic_volt', 'relic_emperor'],
      ['relic_ali', 'relic_creator', 'relic_volt', 'relic_asura'],
      ['relic_chronos', 'relic_creator', 'relic_volt', 'relic_emperor'],
      ['relic_chronos', 'relic_creator', 'relic_volt', 'relic_asura'],
    ],
  },
  combo: {
    perks: [
      ['gunboxing_sonata', 'flash_breaker', 'inferno_hammer', 'shield_eater', 'zero_nova'],
      ['gunboxing_sonata', 'flash_breaker', 'inferno_hammer', 'phase_step', 'blood_reaper'],
      ['gunboxing_sonata', 'flash_breaker', 'inferno_hammer', 'reaper_pursuit', 'iron_champ'],
    ],
    relics: [
      ['relic_omega', 'relic_creator', 'relic_asura', 'relic_volt'],
      ['relic_omega', 'relic_emperor', 'relic_creator', 'relic_asura'],
      ['relic_lubu', 'relic_creator', 'relic_asura', 'relic_volt'],
      ['relic_omega', 'relic_emperor', 'relic_asura', 'relic_volt'],
    ],
  },
  reader: {
    perks: [
      ['phase_step', 'shield_eater', 'gunboxing_sonata', 'godslayer_rail', 'phantom_counter'],
      ['phase_step', 'shield_eater', 'inferno_hammer', 'stopper_jab', 'godslayer_rail'],
      ['phase_step', 'shield_eater', 'inferno_hammer', 'deadeye_time', 'aegis_reflector'],
    ],
    relics: [
      ['relic_dagon', 'relic_creator', 'relic_asura', 'relic_volt'],
      ['relic_lubu', 'relic_creator', 'relic_asura', 'relic_volt'],
      ['relic_ramses', 'relic_creator', 'relic_asura', 'relic_volt'],
      ['relic_omega', 'relic_creator', 'relic_asura', 'relic_volt'],
    ],
  },
} satisfies Record<PlayerBotStyle, { perks: PerkSet[]; relics: RelicSet[] }>;

// Best adaptive calibration results on the original 32 paired seeds.
const PRESET_PICKS = {
  pressure: [2, 3],
  outbox: [0, 3],
  counter: [0, 2],
  rookie: [2, 0],
  careful: [1, 2],
  combo: [0, 3],
  reader: [2, 2],
} satisfies Record<PlayerBotStyle, [number, number]>;

export function getBotLoadout(style: PlayerBotStyle): BotLoadout {
  const [perkIndex, relicIndex] = PRESET_PICKS[style];
  const { perks, relics } = LOADOUT_CANDIDATES[style];
  return { perks: perks[perkIndex], relics: relics[relicIndex] };
}
