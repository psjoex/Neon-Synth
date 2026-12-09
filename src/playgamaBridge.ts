export type DeviceType = 'desktop' | 'mobile' | 'tablet' | 'tv';
export type LangCode = 'RU' | 'EN';

export type InterstitialState = 'loading' | 'opened' | 'closed' | 'failed';
export type RewardedState = 'loading' | 'opened' | 'closed' | 'rewarded' | 'failed';

export interface SavedGameState {
  bestScore: number;
  unlockedMaxLevel: number;
  isMuted: boolean;
  volume: number;
}

export interface PlaygamaInitResult {
  language: LangCode;
  deviceType: DeviceType;
  isAudioEnabled: boolean;
  isPaused: boolean;
  savedState: SavedGameState;
}

interface PlaygamaBridgeRaw {
  EVENT_NAME?: {
    AUDIO_STATE_CHANGED?: string;
    PAUSE_STATE_CHANGED?: string;
    INTERSTITIAL_STATE_CHANGED?: string;
    REWARDED_STATE_CHANGED?: string;
    VISIBILITY_STATE_CHANGED?: string;
  };
  initialize: () => Promise<void>;
  platform?: {
    id?: string;
    language?: string;
    isAudioEnabled?: boolean;
    isPaused?: boolean;
    sendMessage?: (message: string) => Promise<void> | void;
    on?: (event: string, listener: (arg: any) => void) => void;
    off?: (event: string, listener: (arg: any) => void) => void;
  };
  device?: {
    type?: DeviceType;
  };
  storage?: {
    get: (keys: string[]) => Promise<Array<string | number | boolean | null>>;
    set: (keys: string[], values: Array<string | number | boolean>) => Promise<void>;
  };
  advertisement?: {
    isInterstitialSupported?: boolean;
    isRewardedSupported?: boolean;
    interstitialState?: string;
    rewardedState?: string;
    showInterstitial?: () => void;
    showRewarded?: () => void;
    on?: (event: string, listener: (state: string) => void) => void;
    off?: (event: string, listener: (state: string) => void) => void;
  };
}

declare global {
  interface Window {
    bridge?: PlaygamaBridgeRaw;
  }
}

const STORAGE_KEYS = ['bestScore', 'unlockedMaxLevel', 'isMuted', 'volume'];

// Оперативный кэш для offline-fallback (без браузерных хранилищ)
const memoryStore = new Map<string, string | number | boolean>();

let isInitialized = false;
let gameReadySent = false;

let lastSavedSnapshot = {
  bestScore: 0,
  unlockedMaxLevel: 2,
  isMuted: false,
  volume: 0.8,
};

function detectFallbackDeviceType(): DeviceType {
  if (typeof window === 'undefined') return 'desktop';
  try {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const touchPoints = navigator.maxTouchPoints || 0;
    const minSide = Math.min(window.innerWidth, window.innerHeight);
    if (coarse || touchPoints > 0) {
      return minSide >= 680 ? 'tablet' : 'mobile';
    }
  } catch {
    // fallback
  }
  return 'desktop';
}

function resolveLanguage(rawLang?: string): LangCode {
  const source = (rawLang || (typeof navigator !== 'undefined' ? navigator.language : 'en') || 'en').toLowerCase();
  return source.startsWith('ru') ? 'RU' : 'EN';
}

function parseSavedState(rawArray: Array<string | number | boolean | null> | undefined | null): SavedGameState {
  const bestRaw = rawArray?.[0];
  const levelRaw = rawArray?.[1];
  const mutedRaw = rawArray?.[2];
  const volRaw = rawArray?.[3];

  const parsedBest = Number(bestRaw);
  const parsedLevel = Number(levelRaw);
  const parsedVol = Number(volRaw);

  const bestScore = Number.isFinite(parsedBest) && parsedBest > 0 ? Math.floor(parsedBest) : 0;
  const unlockedMaxLevel =
    Number.isFinite(parsedLevel) && parsedLevel >= 2 && parsedLevel <= 10 ? Math.floor(parsedLevel) : 2;
  const isMuted = mutedRaw === true || mutedRaw === 'true' || mutedRaw === 1 || mutedRaw === '1';
  const volume =
    volRaw !== null && volRaw !== undefined && Number.isFinite(parsedVol) && parsedVol >= 0 && parsedVol <= 1
      ? parsedVol
      : 0.8;

  return { bestScore, unlockedMaxLevel, isMuted, volume };
}

async function waitForGlobalBridge(timeoutMs = 1500): Promise<PlaygamaBridgeRaw | null> {
  if (typeof window === 'undefined') return null;
  if (window.bridge && typeof window.bridge.initialize === 'function') {
    return window.bridge;
  }

  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (window.bridge && typeof window.bridge.initialize === 'function') {
      return window.bridge;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  return window.bridge || null;
}

export async function initializePlaygamaBridge(): Promise<PlaygamaInitResult> {
  const bridge = await waitForGlobalBridge();

  if (bridge && typeof bridge.initialize === 'function' && !isInitialized) {
    try {
      await Promise.race([
        bridge.initialize(),
        new Promise<void>((resolve) => setTimeout(resolve, 4000)),
      ]);
      isInitialized = true;
    } catch {
      isInitialized = true;
    }
  }

  const language = resolveLanguage(bridge?.platform?.language);
  const rawDeviceType = bridge?.device?.type;
  const deviceType: DeviceType =
    rawDeviceType === 'mobile' || rawDeviceType === 'tablet' || rawDeviceType === 'desktop' || rawDeviceType === 'tv'
      ? rawDeviceType
      : detectFallbackDeviceType();

  const isAudioEnabled = bridge?.platform?.isAudioEnabled !== false;
  const isPaused = bridge?.platform?.isPaused === true;

  let savedState: SavedGameState = {
    bestScore: 0,
    unlockedMaxLevel: 2,
    isMuted: false,
    volume: 0.8,
  };

  if (bridge?.storage && typeof bridge.storage.get === 'function') {
    try {
      const data = await Promise.race([
        bridge.storage.get(STORAGE_KEYS),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000)),
      ]);
      if (Array.isArray(data)) {
        savedState = parseSavedState(data);
      }
    } catch {
      // Используем значения по умолчанию
    }
  } else {
    savedState = parseSavedState(STORAGE_KEYS.map((k) => memoryStore.get(k) ?? null));
  }

  lastSavedSnapshot = { ...savedState };

  return {
    language,
    deviceType,
    isAudioEnabled,
    isPaused,
    savedState,
  };
}

export function sendGameReady(): void {
  if (gameReadySent) return;
  gameReadySent = true;

  try {
    const bridge = window.bridge;
    if (bridge?.platform && typeof bridge.platform.sendMessage === 'function') {
      Promise.resolve(bridge.platform.sendMessage('game_ready')).catch(() => {});
    }
  } catch {
    // Безопасное игнорирование
  }
}

export async function savePlaygamaStorage(nextState: SavedGameState, force = false): Promise<void> {
  const cleanState: SavedGameState = {
    bestScore: Math.max(0, Math.floor(nextState.bestScore)),
    unlockedMaxLevel: Math.max(2, Math.min(10, Math.floor(nextState.unlockedMaxLevel))),
    isMuted: Boolean(nextState.isMuted),
    volume: Math.max(0, Math.min(1, Number(nextState.volume.toFixed(2)))),
  };

  if (
    !force &&
    cleanState.bestScore === lastSavedSnapshot.bestScore &&
    cleanState.unlockedMaxLevel === lastSavedSnapshot.unlockedMaxLevel &&
    cleanState.isMuted === lastSavedSnapshot.isMuted &&
    cleanState.volume === lastSavedSnapshot.volume
  ) {
    return;
  }

  lastSavedSnapshot = { ...cleanState };
  const values: Array<string | number | boolean> = [
    cleanState.bestScore,
    cleanState.unlockedMaxLevel,
    cleanState.isMuted,
    cleanState.volume,
  ];

  STORAGE_KEYS.forEach((key, idx) => memoryStore.set(key, values[idx]));

  try {
    const bridge = window.bridge;
    if (bridge?.storage && typeof bridge.storage.set === 'function') {
      await bridge.storage.set(STORAGE_KEYS, values);
    }
  } catch {
    // Безопасное игнорирование ошибок сохранения
  }
}

export function subscribePlatformLifecycle(callbacks: {
  onAudioStateChanged: (enabled: boolean) => void;
  onPauseStateChanged: (paused: boolean) => void;
  onInterstitialStateChanged: (state: InterstitialState) => void;
  onRewardedStateChanged: (state: RewardedState) => void;
}): () => void {
  const bridge = window.bridge;
  if (!bridge) return () => {};

  const EVENT_AUDIO = bridge.EVENT_NAME?.AUDIO_STATE_CHANGED || 'audio_state_changed';
  const EVENT_PAUSE = bridge.EVENT_NAME?.PAUSE_STATE_CHANGED || 'pause_state_changed';
  const EVENT_INTERSTITIAL = bridge.EVENT_NAME?.INTERSTITIAL_STATE_CHANGED || 'interstitial_state_changed';
  const EVENT_REWARDED = bridge.EVENT_NAME?.REWARDED_STATE_CHANGED || 'rewarded_state_changed';

  const audioListener = (isEnabled: boolean) => callbacks.onAudioStateChanged(Boolean(isEnabled));
  const pauseListener = (isPaused: boolean) => callbacks.onPauseStateChanged(Boolean(isPaused));
  const interstitialListener = (state: string) => callbacks.onInterstitialStateChanged(state as InterstitialState);
  const rewardedListener = (state: string) => callbacks.onRewardedStateChanged(state as RewardedState);

  try {
    bridge.platform?.on?.(EVENT_AUDIO, audioListener);
    bridge.platform?.on?.(EVENT_PAUSE, pauseListener);
    bridge.advertisement?.on?.(EVENT_INTERSTITIAL, interstitialListener);
    bridge.advertisement?.on?.(EVENT_REWARDED, rewardedListener);
  } catch {
    // ignore
  }

  return () => {
    try {
      bridge.platform?.off?.(EVENT_AUDIO, audioListener);
      bridge.platform?.off?.(EVENT_PAUSE, pauseListener);
      bridge.advertisement?.off?.(EVENT_INTERSTITIAL, interstitialListener);
      bridge.advertisement?.off?.(EVENT_REWARDED, rewardedListener);
    } catch {
      // ignore
    }
  };
}

export function isInterstitialSupported(): boolean {
  try {
    return Boolean(window.bridge?.advertisement?.isInterstitialSupported);
  } catch {
    return false;
  }
}

export function isRewardedSupported(): boolean {
  try {
    return Boolean(window.bridge?.advertisement?.isRewardedSupported);
  } catch {
    return false;
  }
}

export function requestInterstitialAd(): boolean {
  try {
    const adv = window.bridge?.advertisement;
    if (adv && adv.isInterstitialSupported && typeof adv.showInterstitial === 'function') {
      adv.showInterstitial();
      return true;
    }
  } catch {
    // fallback
  }
  return false;
}

export function requestRewardedAd(): boolean {
  try {
    const adv = window.bridge?.advertisement;
    if (adv && adv.isRewardedSupported && typeof adv.showRewarded === 'function') {
      adv.showRewarded();
      return true;
    }
  } catch {
    // fallback
  }
  return false;
}
