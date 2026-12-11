import vkBridge from '@vkontakte/vk-bridge';

const bridge = (vkBridge as unknown as { default?: typeof vkBridge })?.default || vkBridge;

export type LangCode = 'RU' | 'EN';
export type GameMode = 'classic' | 'tide';

export interface SavedProfile {
  bestClassic: number;
  bestTide: number;
  unlockedMaxLevel: number;
  ordersCompleted: number;
  totalMerges: number;
  lang: LangCode;
  muted: boolean;
}

const STORAGE_KEY = 'jewel_crucible_profile_v1';

const DEFAULT_PROFILE: SavedProfile = {
  bestClassic: 0,
  bestTide: 0,
  unlockedMaxLevel: 2,
  ordersCompleted: 0,
  totalMerges: 0,
  lang: 'RU',
  muted: false,
};

let memoryProfile: SavedProfile = { ...DEFAULT_PROFILE };

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore restricted third-party storage errors
  }
}

function detectSystemLang(): LangCode {
  try {
    const params = new URLSearchParams(window.location.search);
    const vkLang = (params.get('vk_language') || '').toLowerCase();
    if (vkLang) {
      return /^(ru|uk|be|kk)/.test(vkLang) ? 'RU' : 'EN';
    }
    const navLang = (navigator.language || 'ru').toLowerCase();
    return /^(ru|uk|be|kk)/.test(navLang) ? 'RU' : 'EN';
  } catch {
    return 'RU';
  }
}

function parseProfileJson(raw: string | null, fallbackLang: LangCode): SavedProfile {
  const base: SavedProfile = { ...DEFAULT_PROFILE, lang: fallbackLang };
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw) as Partial<SavedProfile>;
    return {
      bestClassic: Math.max(0, Number(parsed.bestClassic) || 0),
      bestTide: Math.max(0, Number(parsed.bestTide) || 0),
      unlockedMaxLevel: Math.min(10, Math.max(2, Number(parsed.unlockedMaxLevel) || 2)),
      ordersCompleted: Math.max(0, Number(parsed.ordersCompleted) || 0),
      totalMerges: Math.max(0, Number(parsed.totalMerges) || 0),
      lang: parsed.lang === 'EN' || parsed.lang === 'RU' ? parsed.lang : fallbackLang,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return base;
  }
}

function mergeProfiles(a: SavedProfile, b: SavedProfile): SavedProfile {
  return {
    bestClassic: Math.max(a.bestClassic, b.bestClassic),
    bestTide: Math.max(a.bestTide, b.bestTide),
    unlockedMaxLevel: Math.max(a.unlockedMaxLevel, b.unlockedMaxLevel),
    ordersCompleted: Math.max(a.ordersCompleted, b.ordersCompleted),
    totalMerges: Math.max(a.totalMerges, b.totalMerges),
    lang: a.lang,
    muted: a.muted,
  };
}

class VKPlatformController {
  public isGameplayActive = false;
  public isAdPending = false;
  public onAudioPauseChange?: (paused: boolean) => void;
  public onAdOverlayChange?: (type: 'rewarded' | 'interstitial' | null) => void;
  public onToastMessage?: (message: string) => void;

  public isVKEnvironment(): boolean {
    try {
      const w = window as unknown as {
        AndroidBridge?: unknown;
        ReactNativeWebView?: unknown;
        webkit?: {
          messageHandlers?: {
            VKWebAppClose?: unknown;
            VKWebAppShowNativeAds?: unknown;
            VKWebAppInit?: unknown;
          };
        };
      };
      const isNativeWebView = Boolean(
        w.AndroidBridge ||
          w.ReactNativeWebView ||
          w.webkit?.messageHandlers?.VKWebAppClose ||
          w.webkit?.messageHandlers?.VKWebAppShowNativeAds ||
          w.webkit?.messageHandlers?.VKWebAppInit ||
          (bridge && typeof bridge.isWebView === 'function' && bridge.isWebView()) ||
          (bridge && typeof bridge.isEmbedded === 'function' && bridge.isEmbedded())
      );
      if (isNativeWebView) {
        return true;
      }

      const searchParams = new URLSearchParams(window.location.search);
      if (
        searchParams.has('vk_app_id') ||
        searchParams.has('vk_platform') ||
        searchParams.has('vk_user_id')
      ) {
        return true;
      }

      const hash = window.location.hash || '';
      if (/(?:^|[#&?])(vk_app_id|vk_platform|vk_user_id)=/.test(hash)) {
        return true;
      }

      if (window.parent !== window && document.referrer && /(?:^|\.)vk\.(?:com|ru)\b/i.test(document.referrer)) {
        return true;
      }

      return false;
    } catch {
      return false;
    }
  }

  public hasNativeHeaderCapsule(): boolean {
    try {
      const params = new URLSearchParams(window.location.search);
      const platform = (params.get('vk_platform') || '').toLowerCase();
      if (platform.includes('mobile_iphone') || platform.includes('mobile_android') || platform.includes('mobile_ipad')) {
        return true;
      }
      return Boolean(bridge && typeof bridge.isWebView === 'function' && bridge.isWebView());
    } catch {
      return false;
    }
  }

  public setViewSettings(dark: boolean): void {
    if (!this.isVKEnvironment()) return;
    try {
      if (bridge && typeof bridge.send === 'function') {
        bridge
          .send('VKWebAppSetViewSettings', {
            status_bar_style: dark ? 'light' : 'dark',
            action_bar_color: dark ? '#071D34' : '#E3F2FD',
            navigation_bar_color: dark ? '#071D34' : '#FAF0DC',
          })
          .catch(() => {});
      }
    } catch {
      // Unsupported on web iframe
    }
  }

  public tapticImpact(style: 'light' | 'medium' | 'heavy' = 'light'): void {
    if (!this.isVKEnvironment()) return;
    try {
      if (bridge && typeof bridge.send === 'function') {
        bridge.send('VKWebAppTapticImpactOccurred', { style }).catch(() => {});
      }
    } catch {
      // Optional native feedback
    }
  }

  public tapticNotification(type: 'success' | 'warning' | 'error' = 'success'): void {
    if (!this.isVKEnvironment()) return;
    try {
      if (bridge && typeof bridge.send === 'function') {
        bridge.send('VKWebAppTapticNotificationOccurred', { type }).catch(() => {});
      }
    } catch {
      // Optional native feedback
    }
  }

  public preloadAds(): void {
    if (!this.isVKEnvironment()) return;
    try {
      if (bridge && typeof bridge.send === 'function') {
        bridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward', use_waterfall: true }).catch(() => {});
        bridge.send('VKWebAppCheckNativeAds', { ad_format: 'interstitial' }).catch(() => {});
      }
    } catch {
      // Ignore background preload errors
    }
  }

  public loadLocalProfile(): SavedProfile {
    const sysLang = detectSystemLang();
    const local = parseProfileJson(safeGet(STORAGE_KEY), sysLang);
    memoryProfile = mergeProfiles(local, memoryProfile);
    return { ...memoryProfile };
  }

  public async init(): Promise<SavedProfile> {
    try {
      if (bridge && typeof bridge.send === 'function') {
        bridge.send('VKWebAppInit').catch(() => {});
      }
    } catch {
      // Ignore outside VK
    }

    this.preloadAds();
    this.setViewSettings(false);

    let profile = this.loadLocalProfile();

    if (this.isVKEnvironment() && bridge && typeof bridge.send === 'function') {
      try {
        const res = await Promise.race([
          bridge.send('VKWebAppStorageGet', {
            keys: [STORAGE_KEY],
          }),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
        ]);

        if (res && Array.isArray(res.keys)) {
          const item = res.keys.find((k: { key: string; value: string }) => k.key === STORAGE_KEY);
          const remote = parseProfileJson(item?.value || null, profile.lang);
          profile = mergeProfiles(profile, remote);
          memoryProfile = { ...profile };
          safeSet(STORAGE_KEY, JSON.stringify(profile));
        }
      } catch {
        // Fallback cleanly to local/in-memory profile
      }
    }

    return { ...profile };
  }

  public saveProfile(update: Partial<SavedProfile>): SavedProfile {
    memoryProfile = {
      ...memoryProfile,
      ...update,
      bestClassic: Math.max(memoryProfile.bestClassic, update.bestClassic ?? 0),
      bestTide: Math.max(memoryProfile.bestTide, update.bestTide ?? 0),
      unlockedMaxLevel: Math.max(memoryProfile.unlockedMaxLevel, update.unlockedMaxLevel ?? 2),
      ordersCompleted: Math.max(memoryProfile.ordersCompleted, update.ordersCompleted ?? 0),
      totalMerges: Math.max(memoryProfile.totalMerges, update.totalMerges ?? 0),
    };

    const serialized = JSON.stringify(memoryProfile);
    safeSet(STORAGE_KEY, serialized);

    if (this.isVKEnvironment() && bridge && typeof bridge.send === 'function') {
      try {
        bridge
          .send('VKWebAppStorageSet', {
            key: STORAGE_KEY,
            value: serialized,
          })
          .catch(() => {});
      } catch {
        // Ignore storage errors
      }
    }

    return { ...memoryProfile };
  }

  public gameplayStart(): void {
    if (this.isGameplayActive) return;
    this.isGameplayActive = true;
  }

  public gameplayStop(): void {
    if (!this.isGameplayActive) return;
    this.isGameplayActive = false;
  }

  public showInterstitial(onClose?: () => void): void {
    if (this.isAdPending) return;
    this.isAdPending = true;
    this.gameplayStop();
    if (this.onAudioPauseChange) this.onAudioPauseChange(true);

    let finished = false;
    let safetyTimer: number | null = null;

    const finishInterstitial = () => {
      if (finished) return;
      finished = true;
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      this.isAdPending = false;
      if (this.onAdOverlayChange) this.onAdOverlayChange(null);
      if (this.onAudioPauseChange) this.onAudioPauseChange(false);
      if (onClose) onClose();
      this.preloadAds();
    };

    if (this.isVKEnvironment() && bridge && typeof bridge.send === 'function') {
      safetyTimer = window.setTimeout(finishInterstitial, 35000);
      try {
        bridge
          .send('VKWebAppShowNativeAds', { ad_format: 'interstitial' })
          .then(() => finishInterstitial())
          .catch(() => finishInterstitial());
      } catch {
        finishInterstitial();
      }
      return;
    }

    if (this.onAdOverlayChange) this.onAdOverlayChange('interstitial');
    window.setTimeout(finishInterstitial, 420);
  }

  public showRewarded(
    onReward: () => void,
    unavailableText: string,
    onClose?: () => void,
    resumeGameplayOnCancel = true
  ): void {
    if (this.isAdPending) return;
    this.isAdPending = true;
    this.gameplayStop();
    if (this.onAudioPauseChange) this.onAudioPauseChange(true);

    let settled = false;
    let safetyTimer: number | null = null;

    const finishWithOutcome = (rewarded: boolean) => {
      if (settled) return;
      settled = true;
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      this.isAdPending = false;
      if (this.onAdOverlayChange) this.onAdOverlayChange(null);
      if (this.onAudioPauseChange) this.onAudioPauseChange(false);
      this.preloadAds();

      if (rewarded) {
        this.gameplayStart();
        onReward();
      } else {
        if (resumeGameplayOnCancel) {
          this.gameplayStart();
        }
        if (this.onToastMessage) {
          this.onToastMessage(unavailableText);
        }
      }

      if (onClose) onClose();
    };

    if (this.isVKEnvironment() && bridge && typeof bridge.send === 'function') {
      safetyTimer = window.setTimeout(() => finishWithOutcome(false), 60000);
      try {
        bridge
          .send('VKWebAppShowNativeAds', {
            ad_format: 'reward',
            use_waterfall: true,
          })
          .then((data: { result?: boolean | number }) => {
            const ok = Boolean(data && (data.result === true || data.result === 1));
            finishWithOutcome(ok);
          })
          .catch(() => finishWithOutcome(false));
      } catch {
        finishWithOutcome(false);
      }
      return;
    }

    if (this.onAdOverlayChange) this.onAdOverlayChange('rewarded');
    window.setTimeout(() => finishWithOutcome(true), 550);
  }

  public subscribeLifecycle(onHide: () => void, onRestore: () => void): () => void {
    const handler = (e: { detail?: { type?: string } }) => {
      if (e?.detail?.type === 'VKWebAppViewHide') {
        onHide();
      } else if (e?.detail?.type === 'VKWebAppViewRestore') {
        onRestore();
      }
    };

    try {
      if (bridge && typeof bridge.subscribe === 'function') {
        bridge.subscribe(handler);
      }
    } catch {
      // Ignore outside VK
    }

    return () => {
      try {
        if (bridge && typeof bridge.unsubscribe === 'function') {
          bridge.unsubscribe(handler);
        }
      } catch {
        // Ignore
      }
    };
  }
}

export const vkPlatform = new VKPlatformController();
