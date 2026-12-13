import { afterEach, describe, expect, it, vi } from 'vitest';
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
});
