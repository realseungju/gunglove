import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const admobMock = vi.hoisted(() => {
  const listeners = new Map<string, Set<() => void>>();
  return {
    listeners,
    emit(event: string) {
      for (const fn of [...(listeners.get(event) ?? [])]) fn();
    },
    initialize: vi.fn(async () => undefined),
    prepareRewardVideoAd: vi.fn(async () => undefined),
    showRewardVideoAd: vi.fn(async () => undefined),
    prepareInterstitial: vi.fn(async () => undefined),
    showInterstitial: vi.fn(async () => undefined),
    addListener: vi.fn(async (event: string, fn: () => void) => {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(fn);
      return {
        remove: async () => {
          listeners.get(event)?.delete(fn);
        },
      };
    }),
  };
});

vi.mock('@capacitor-community/admob', () => ({
  AdMob: admobMock,
  RewardAdPluginEvents: {
    Rewarded: 'onRewardedVideoAdReward',
    Showed: 'onRewardedVideoAdShowed',
    Dismissed: 'onRewardedVideoAdDismissed',
    FailedToShow: 'onRewardedVideoAdFailedToShow',
  },
  InterstitialAdPluginEvents: {
    Showed: 'interstitialAdShowed',
    Dismissed: 'interstitialAdDismissed',
    FailedToShow: 'interstitialAdFailedToShow',
  },
}));

import { bgm } from '../audio/bgm';
import { CapacitorAdMobService } from './adService';

describe('AdMob audio pause/resume lifecycle', () => {
  beforeEach(() => {
    admobMock.listeners.clear();
    vi.clearAllMocks();
    bgm.setAdPaused(false);
    bgm.setBackgroundPaused(false);
  });

  afterEach(() => {
    bgm.setAdPaused(false);
    bgm.setBackgroundPaused(false);
  });

  it('keeps BGM paused through rewarded ad end-card until the ad is actually dismissed', async () => {
    const service = new CapacitorAdMobService();
    admobMock.showRewardVideoAd.mockImplementationOnce(async () => {
      admobMock.emit('onRewardedVideoAdShowed');
      // Native plugin resolves on reward earn BEFORE user taps X to close end-card
      admobMock.emit('onRewardedVideoAdReward');
    });

    const pending = service.showRewarded('revive');
    await vi.waitFor(() => expect(admobMock.showRewardVideoAd).toHaveBeenCalledTimes(1));

    // Even after showRewardVideoAd resolved & appStateChange fires active, BGM stays paused!
    bgm.setBackgroundPaused(false);
    expect(bgm.isAdPaused()).toBe(true);

    // Dismissing the fullscreen ad resumes BGM and completes the call with reward=true
    admobMock.emit('onRewardedVideoAdDismissed');
    await expect(pending).resolves.toBe(true);
    expect(bgm.isAdPaused()).toBe(false);
  });

  it('keeps BGM paused after showInterstitial() resolves until interstitialAdDismissed fires', async () => {
    const service = new CapacitorAdMobService();
    admobMock.showInterstitial.mockImplementationOnce(async () => {
      admobMock.emit('interstitialAdShowed');
      // Native plugin resolves immediately when show() opens the ad
    });

    const pending = service.maybeShowInterstitial(2);
    await vi.waitFor(() => expect(admobMock.showInterstitial).toHaveBeenCalledTimes(1));
    expect(bgm.isAdPaused()).toBe(true);

    admobMock.emit('interstitialAdDismissed');
    await pending;
    expect(bgm.isAdPaused()).toBe(false);
  });

  it('always restores BGM if ad preparation or display fails', async () => {
    const service = new CapacitorAdMobService();
    admobMock.showRewardVideoAd.mockRejectedValueOnce(new Error('ad failed'));

    await service.showRewarded('perk_reroll');
    expect(bgm.isAdPaused()).toBe(false);
  });
});
