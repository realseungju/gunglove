import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLAYER_BOT_STYLES } from '../game/bot';
import { MOVES } from '../game/moves';
import { PERKS } from '../game/perks';
import { RELICS } from '../game/relics';
import { getTowerFloorConfig } from '../game/tower';
import { ENGLISH_MOVE_NAMES, englishBattleLog, englishMoveHint } from './englishCombat';
import { ENGLISH_PERKS, ENGLISH_RELICS } from './englishEquipment';
import { simulateTowerRun, type TowerRunOptions } from '../game/towerRun';
import { loadLanguage, recommendLanguage, saveLanguage } from './language';

afterEach(() => vi.unstubAllGlobals());

describe('English combat copy', () => {
  it('covers every move, perk and relic with an English name and usable description', () => {
    for (const move of Object.values(MOVES)) {
      expect(ENGLISH_MOVE_NAMES[move.id]).toMatch(/^[^가-힣]+$/);
      expect(englishMoveHint(move)).toMatch(/^[^가-힣]+$/);
    }
    for (const perk of Object.values(PERKS)) {
      expect(ENGLISH_PERKS[perk.id].name).toMatch(/^[^가-힣]+$/);
      expect(ENGLISH_PERKS[perk.id].desc).toMatch(/^[^가-힣]+$/);
    }
    for (const relic of Object.values(RELICS)) {
      expect(ENGLISH_RELICS[relic.id].name).toMatch(/^[^가-힣]+$/);
      expect(ENGLISH_RELICS[relic.id].desc).toMatch(/^[^가-힣]+$/);
    }
  });
});

describe('game language preferences', () => {
  it.each([
    [['ko-KR', 'en-US'], 'ko'],
    [['en-GB', 'ko-KR'], 'en'],
    [['fr-FR', 'ko-KR'], 'ko'],
    [['ja-JP'], 'en'],
    [[], 'en'],
  ] as const)('selects a supported recommendation from %j', (locales, language) => {
    expect(recommendLanguage(locales)).toBe(language);
  });

  it('persists both language choices separately from existing saves', () => {
    const meta = '{"points":48,"highestTowerFloor":182}';
    const run = '{"version":1,"towerFloor":182,"turnNumber":3}';
    const stored = new Map([
      ['gunglove_meta_v1', meta],
      ['gunglove_active_run_v1', run],
    ]);
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => stored.set(key, value),
      },
    });

    expect(loadLanguage()).toBeNull();
    saveLanguage('en');
    expect(loadLanguage()).toBe('en');
    saveLanguage('ko');
    expect(loadLanguage()).toBe('ko');
    expect(stored.get('gunglove_meta_v1')).toBe(meta);
    expect(stored.get('gunglove_active_run_v1')).toBe(run);
  });

  it('preserves the outcomes of seeded fights after switching languages', () => {
    const stored = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => stored.set(key, value),
      },
    });

    for (const floor of [181, 182, 190, 200]) {
      for (const playerStyle of PLAYER_BOT_STYLES) {
        const options: TowerRunOptions = {
          startFloor: floor, endFloor: floor, startHp: 124, playerStyle, knowledge: 'adaptive',
          perks: ['phantom_counter', 'drum_mag', 'shield_eater'],
          equippedRelic: 'relic_omega', absorbedRelics: ['relic_creator'],
          gym: { jab: 4, cross: 4, upper: 4, hook: 4, step_in: 3, backstep: 3, slip: 3 },
          transcendence: { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 0 },
          allowOriginMercy: true,
        };
        for (let index = 0; index < 8; index++) {
          const seed = 391_213 + 7_919 * index;
          saveLanguage('ko');
          const koreanTurns: unknown[] = [];
          const korean = simulateTowerRun({
            ...options,
            observeTurn: (_, plan, events) => koreanTurns.push(structuredClone({ plan, events })),
          }, seed, 'situational-analysis');
          saveLanguage('en');
          const englishTurns: unknown[] = [];
          const sprite = getTowerFloorConfig(floor).archetype.id;
          const english = simulateTowerRun({
            ...options,
            observeTurn: (_, plan, events) => {
              for (const event of events) expect(englishBattleLog(event, sprite)).not.toMatch(/[가-힣]/);
              englishTurns.push({ plan, events });
            },
          }, seed, 'situational-analysis');
          expect(english).toEqual(korean);
          expect(englishTurns).toEqual(koreanTurns);
        }
      }
    }
  });
});
