import { Capacitor } from '@capacitor/core';
import { AdMob, RewardAdPluginEvents } from '@capacitor-community/admob';

/**
 * Ad monetization abstraction.
 * - Web preview / unit tests: instant-pass WebMockAdService.
 * - Native Android (Capacitor): Google AdMob via `@capacitor-community/admob`.
 *
 * Build-time environment split:
 * - Debug / default builds: always use Google's official TEST ad unit IDs so
 *   real-device testing never risks an AdMob policy ban.
 * - Release builds: inject `VITE_ADMOB_LIVE=true`, `VITE_ADMOB_REWARDED_ID`,
 *   and `VITE_ADMOB_INTERSTITIAL_ID` via CI secrets (never commit live IDs).
 *   If any live ID is missing or still uses Google's test publisher prefix,
 *   the client automatically stays in test mode.
 */

export type RewardPlacement = 'revive' | 'perk_reroll';

export interface AdService {
  readonly isNative: boolean;
  init(): Promise<void>;
  showRewarded(placement: RewardPlacement): Promise<boolean>;
  maybeShowInterstitial(completedRuns: number): Promise<void>;
}

const TEST_PUBLISHER_PREFIX = 'ca-app-pub-3940256099942544';
const TEST_ANDROID_REWARDED_AD_ID = `${TEST_PUBLISHER_PREFIX}/5224354917`;
const TEST_ANDROID_INTERSTITIAL_AD_ID = `${TEST_PUBLISHER_PREFIX}/1033173712`;

const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const envRewardedId = env.VITE_ADMOB_REWARDED_ID?.trim() ?? '';
const envInterstitialId = env.VITE_ADMOB_INTERSTITIAL_ID?.trim() ?? '';
const wantsLiveAds = env.VITE_ADMOB_LIVE === 'true';

const hasLiveAdUnits =
  wantsLiveAds &&
  envRewardedId.length > 0 &&
  envInterstitialId.length > 0 &&
  !envRewardedId.startsWith(TEST_PUBLISHER_PREFIX) &&
  !envInterstitialId.startsWith(TEST_PUBLISHER_PREFIX);

const IS_TESTING_ADS = !hasLiveAdUnits;
const ANDROID_REWARDED_AD_ID = hasLiveAdUnits ? envRewardedId : TEST_ANDROID_REWARDED_AD_ID;
const ANDROID_INTERSTITIAL_AD_ID = hasLiveAdUnits
  ? envInterstitialId
  : TEST_ANDROID_INTERSTITIAL_AD_ID;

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
      // Offline / no-fill fallback: grant reward gracefully during testing builds only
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
