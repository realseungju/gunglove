/**
 * Ad monetization abstraction.
 * Web prototype uses instant-pass mock; when packaging with Capacitor,
 * swap to CapacitorAdMobService using `@capacitor-community/admob`.
 */

export type RewardPlacement = 'revive' | 'perk_reroll';

export interface AdService {
  readonly isNative: boolean;
  showRewarded(placement: RewardPlacement): Promise<boolean>;
  maybeShowInterstitial(completedRuns: number): Promise<void>;
}

class WebMockAdService implements AdService {
  public readonly isNative = false;

  public async showRewarded(_placement: RewardPlacement): Promise<boolean> {
    // Web preview grants reward immediately after a tiny tactile beat
    await new Promise((r) => setTimeout(r, 220));
    return true;
  }

  public async maybeShowInterstitial(completedRuns: number): Promise<void> {
    // Policy: 0 interstitials for first 2 runs; every 2 runs afterwards in native build
    if (completedRuns < 2 || completedRuns % 2 !== 0) return;
  }
}

export const adService: AdService = new WebMockAdService();
