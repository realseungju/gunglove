import { Capacitor } from '@capacitor/core';
import { AdMob, RewardAdPluginEvents } from '@capacitor-community/admob';

/**
 * Ad monetization abstraction.
 * - Web preview / unit tests: instant-pass WebMockAdService.
 * - Native Android (Capacitor): Google AdMob via `@capacitor-community/admob`.
 *
 * NOTE: Currently configured with Google's official TEST ad unit IDs so you can
 * safely test on real Android phones without risking an AdMob policy ban.
 * Swap to your live AdMob Ad Unit IDs (and set IS_TESTING_ADS = false) right
 * before uploading the Production AAB to Google Play.
 */

export type RewardPlacement = 'revive' | 'perk_reroll';

export interface AdService {
  readonly isNative: boolean;
  init(): Promise<void>;
  showRewarded(placement: RewardPlacement): Promise<boolean>;
  maybeShowInterstitial(completedRuns: number): Promise<void>;
}

const IS_TESTING_ADS = true;

// Google Official Android Test Ad Unit IDs
const ANDROID_REWARDED_AD_ID = 'ca-app-pub-3940256099942544/5224354917';
const ANDROID_INTERSTITIAL_AD_ID = 'ca-app-pub-3940256099942544/1033173712';

class WebMockAdService implements AdService {
  public readonly isNative = false;

  public async init(): Promise<void> {
    // No-op on web
  }

  public async showRewarded(_placement: RewardPlacement): Promise<boolean> {
    await new Promise((r) => setTimeout(r, 220));
    return true;
  }

  public async maybeShowInterstitial(completedRuns: number): Promise<void> {
    if (completedRuns < 2 || completedRuns % 2 !== 0) return;
  }
}

class CapacitorAdMobService implements AdService {
  public readonly isNative = true;
  private initialized = false;

  public async init(): Promise<void> {
    if (this.initialized) return;
    try {
      await AdMob.initialize({
        initializeForTesting: IS_TESTING_ADS,
      });
      this.initialized = true;
    } catch {
      // Offline or AdMob init failed: keep game playable without crashing
    }
  }

  public async showRewarded(_placement: RewardPlacement): Promise<boolean> {
    try {
      await this.init();
      let rewarded = false;
      const listener = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
        rewarded = true;
      });
      try {
        await AdMob.prepareRewardVideoAd({
          adId: ANDROID_REWARDED_AD_ID,
          isTesting: IS_TESTING_ADS,
        });
        await AdMob.showRewardVideoAd();
      } finally {
        await listener.remove();
      }
      return rewarded;
    } catch {
      // Offline / no-fill fallback: grant reward gracefully during testing builds
      return IS_TESTING_ADS;
    }
  }

  public async maybeShowInterstitial(completedRuns: number): Promise<void> {
    // Policy: 0 interstitials for first 2 runs; every 2 runs afterwards
    if (completedRuns < 2 || completedRuns % 2 !== 0) return;
    try {
      await this.init();
      await AdMob.prepareInterstitial({
        adId: ANDROID_INTERSTITIAL_AD_ID,
        isTesting: IS_TESTING_ADS,
      });
      await AdMob.showInterstitial();
    } catch {
      // Ignore offline/no-fill errors so gameplay never stalls
    }
  }
}

function createAdService(): AdService {
  try {
    if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
      return new CapacitorAdMobService();
    }
  } catch {
    // Vitest / Node environment
  }
  return new WebMockAdService();
}

export const adService: AdService = createAdService();
