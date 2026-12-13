import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLAYER_BOT_STYLES } from '../game/bot';
import { simulateTowerRun, type TowerRunOptions } from '../game/towerRun';
import { loadLanguage, recommendLanguage, saveLanguage } from './language';

afterEach(() => vi.unstubAllGlobals());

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
          const korean = simulateTowerRun(options, seed, 'situational-analysis');
          saveLanguage('en');
          const english = simulateTowerRun(options, seed, 'situational-analysis');
          expect(english).toEqual(korean);
        }
      }
    }
  });
});
