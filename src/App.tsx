/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import vkBridge from '@vkontakte/vk-bridge';

const bridge = (vkBridge as any)?.default || vkBridge;

// ============================================================================
// 1. СЛОВАРЬ ЛОКАЛИЗАЦИИ (RU / EN) — В САМОМ ВЕРХУ КОДА
// ============================================================================
type LangCode = 'RU' | 'EN';

const I18N: Record<LangCode, Record<string, string>> = {
  RU: {
    title: 'Неоновый Синтез',
    score: 'СЧЁТ',
    best: 'РЕКОРД',
    next: 'СЛЕД.',
    evolution: 'ШКАЛА ЭВОЛЮЦИИ (1–11)',
    tutorialHint: 'Удерживайте и двигайте, отпустите для сброса',
    shakeBtn: 'Встряхнуть',
    bombBtn: 'Бомба',
    adBadge: 'Реклама',
    bombAimingBanner: 'Нажмите на любой шар в стакане, чтобы взорвать его',
    cancelBtn: 'Отмена',
    dangerWarning: 'ОПАСНОСТЬ ПЕРЕПОЛНЕНИЯ',
    gameOverTitle: 'Стакан переполнен!',
    gameOverSubtitle: 'Космические ядра вышли за предел стакана',
    finalScore: 'Ваш результат',
    bestScore: 'Лучший рекорд',
    newRecord: 'НОВЫЙ РЕКОРД!',
    secondChanceBtn: 'Второй шанс (За рекламу)',
    secondChanceSub: 'Удалит 40% верхних шаров и продолжит игру',
    restartBtn: 'Заново',
    combo: 'КОМБО',
    supernova: 'СВЕРХНОВАЯ!',
    shakeUsed: 'Гравитационный импульс!',
    shakeGranted: '+5 Встряхиваний!',
    bombGranted: '+2 Бомбы!',
    secondChanceUsed: 'Верхние 40% шаров уничтожены!',
    adSimInterstitial: 'Показ полноэкранной рекламы (PlatformSDK)...',
    adSimRewarded: 'Показ видео за вознаграждение (PlatformSDK)...',
    adVkLoading: 'Запрос рекламы ВКонтакте...',
    adUnavailable: 'Реклама сейчас недоступна, попробуйте позже',
    soundOn: 'Звук Вкл',
    soundOff: 'Звук Выкл',
  },
  EN: {
    title: 'Neon Synthesis',
    score: 'SCORE',
    best: 'BEST',
    next: 'NEXT',
    evolution: 'EVOLUTION SCALE (1–11)',
    tutorialHint: 'Hold & drag to aim, release to drop',
    shakeBtn: 'Shake',
    bombBtn: 'Bomb',
    adBadge: 'Watch Ad',
    bombAimingBanner: 'Tap any orb inside the jar to destroy it',
    cancelBtn: 'Cancel',
    dangerWarning: 'OVERFLOW WARNING',
    gameOverTitle: 'Container Overflow!',
    gameOverSubtitle: 'Cosmic cores breached the containment line',
    finalScore: 'Final Score',
    bestScore: 'Best Score',
    newRecord: 'NEW RECORD!',
    secondChanceBtn: 'Second Chance (Watch Ad)',
    secondChanceSub: 'Destroys top 40% of orbs and resumes play',
    restartBtn: 'Play Again',
    combo: 'COMBO',
    supernova: 'SUPERNOVA!',
    shakeUsed: 'Gravitational Pulse!',
    shakeGranted: '+5 Shakes!',
    bombGranted: '+2 Bombs!',
    secondChanceUsed: 'Top 40% of orbs cleared!',
    adSimInterstitial: 'Showing Interstitial Ad (PlatformSDK)...',
    adSimRewarded: 'Showing Rewarded Video (PlatformSDK)...',
    adVkLoading: 'Loading VK Ad...',
    adUnavailable: 'Ad is currently unavailable, please try later',
    soundOn: 'Sound On',
    soundOff: 'Sound Off',
  },
};

// ============================================================================
// 2. ЕДИНЫЙ ОБЪЕКТ window.PlatformSDK ДЛЯ БЫСТРОЙ ВСТАВКИ РЕКЛАМЫ (ЯНДЕКС / ВК / ОК)
// ============================================================================
export interface PlatformSDKInterface {
  isGameplayActive: boolean;
  isAdPending: boolean;
  rewardedAdReady: boolean;
  interstitialAdReady: boolean;
  onAudioPauseChange?: (paused: boolean) => void;
  onAdOverlayChange?: (message: string | null) => void;
  onToastMessage?: (message: string) => void;
  isVKEnvironment: () => boolean;
  preloadRewardedAds: () => void;
  init: () => Promise<number>;
  gameplayStart: () => void;
  gameplayStop: () => void;
  showInterstitial: (onClose?: () => void) => void;
  showRewarded: (onReward: () => void, onClose?: () => void) => void;
  saveBestScore: (score: number) => void;
  loadBestScore: () => number;
}

declare global {
  interface Window {
    PlatformSDK: PlatformSDKInterface;
  }
}

const BEST_SCORE_STORAGE_KEY = 'neon_synthesis_best_score_v1';

// Резервное хранение в оперативной памяти на случай, если браузер блокирует localStorage в стороннем iframe ВК (SecurityError)
let memoryBestScore = 0;

function safeStorageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Безопасное игнорирование SecurityError в стороннем iframe
  }
}

window.PlatformSDK = {
  isGameplayActive: false,
  isAdPending: false,
  rewardedAdReady: false,
  interstitialAdReady: false,
  onAudioPauseChange: undefined,
  onAdOverlayChange: undefined,
  onToastMessage: undefined,

  /**
   * 1. Определение среды запуска:
   * Надёжно определяет запуск внутри ВКонтакте (iframe ПК/мобильной версии и Android/iOS WebView)
   * без обращения к window.top.location (чтобы исключить CORS SecurityError).
   */
  isVKEnvironment(): boolean {
    try {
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
      const w = window as unknown as {
        AndroidBridge?: unknown;
        ReactNativeWebView?: unknown;
        webkit?: { messageHandlers?: { VKWebAppShowNativeAds?: unknown; VKWebAppInit?: unknown } };
      };
      if (
        w.AndroidBridge ||
        w.ReactNativeWebView ||
        w.webkit?.messageHandlers?.VKWebAppShowNativeAds ||
        w.webkit?.messageHandlers?.VKWebAppInit
      ) {
        return true;
      }
      if (bridge && typeof bridge.isWebView === 'function' && bridge.isWebView()) {
        return true;
      }
      if (typeof document.referrer === 'string' && /(^|\.|\/)vk\.(com|ru|me)(\/|$)/i.test(document.referrer)) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },

  /**
   * 3. Предзагрузка и проверка готовности рекламы за вознаграждение и межстраничной рекламы в фоне через VKWebAppCheckNativeAds.
   */
  preloadRewardedAds(): void {
    if (!this.isVKEnvironment()) return;
    try {
      if (bridge && typeof bridge.send === 'function') {
        bridge
          .send('VKWebAppCheckNativeAds', { ad_format: 'reward', use_waterfall: true })
          .then((res: any) => {
            this.rewardedAdReady = Boolean(res?.result);
          })
          .catch(() => {
            this.rewardedAdReady = false;
          });
        bridge
          .send('VKWebAppCheckNativeAds', { ad_format: 'interstitial', use_waterfall: true })
          .then((res: any) => {
            this.interstitialAdReady = Boolean(res?.result);
          })
          .catch(() => {
            this.interstitialAdReady = false;
          });
      }
    } catch {
      // Безопасное игнорирование ошибок предзагрузки
    }
  },

  /**
   * Инициализация SDK платформы (VK Bridge), предзагрузка рекламы и загрузка рекорда.
   * Вызовы VK Bridge выполняются без блокировки запуска игры.
   */
  async init(): Promise<number> {
    try {
      if (bridge && typeof bridge.send === 'function') {
        bridge.send('VKWebAppInit').catch(() => {});
      }
    } catch {
      // Безопасное игнорирование ошибок вне ВКонтакте
    }

    // Предзагружаем рекламный ролик заранее при старте игры
    try {
      this.preloadRewardedAds();
    } catch {}

    let best = this.loadBestScore();

    // Подгружаем рекорд из облачного хранилища VK Storage в фоне, не блокируя старт игры
    if (this.isVKEnvironment() && bridge && typeof bridge.send === 'function') {
      try {
        const res = await Promise.race([
          bridge.send('VKWebAppStorageGet', {
            keys: [BEST_SCORE_STORAGE_KEY],
          }),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
        ]);
        const vkItem = res?.keys?.find((k: { key: string; value: string }) => k.key === BEST_SCORE_STORAGE_KEY);
        const parsed = vkItem?.value ? parseInt(vkItem.value, 10) : 0;
        if (Number.isFinite(parsed) && parsed > best) {
          best = parsed;
          memoryBestScore = best;
          safeStorageSet(BEST_SCORE_STORAGE_KEY, String(best));
        }
      } catch {
        // Если VK Storage недоступен — используем локальный/in-memory рекорд
      }
    }

    return best;
  },

  /**
   * Сигнал платформе о начале или возобновлении активного геймплея.
   * Вызывается при старте игры, выходе из паузы и закрытии рекламы.
   */
  gameplayStart(): void {
    if (this.isGameplayActive) return;
    this.isGameplayActive = true;
  },

  /**
   * Сигнал платформе об остановке геймплея.
   * Вызывается при паузе, сворачивании вкладки, открытии рекламы и на экране Game Over.
   */
  gameplayStop(): void {
    if (!this.isGameplayActive) return;
    this.isGameplayActive = false;
  },

  /**
   * Показ полноэкранной рекламы (Interstitial) через VK Bridge при нажатии «Заново».
   * На время показа автоматически останавливает геймплей и глушит весь звук,
   * а после закрытия рекламы вызывает onClose().
   */
  showInterstitial(onClose?: () => void): void {
    if (this.isAdPending) return;
    this.isAdPending = true;
    this.gameplayStop();
    if (this.onAudioPauseChange) this.onAudioPauseChange(true);

    const finishInterstitial = () => {
      this.isAdPending = false;
      this.interstitialAdReady = false;
      if (this.onAdOverlayChange) this.onAdOverlayChange(null);
      if (this.onAudioPauseChange) this.onAudioPauseChange(false);
      if (onClose) onClose();
      this.preloadRewardedAds();
    };

    if (this.isVKEnvironment() && bridge && typeof bridge.send === 'function') {
      if (this.onAdOverlayChange) this.onAdOverlayChange('vk_loading');
      (async () => {
        try {
          if (!this.interstitialAdReady) {
            try {
              const checkRes: any = await Promise.race([
                bridge.send('VKWebAppCheckNativeAds', { ad_format: 'interstitial', use_waterfall: true }),
                new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
              ]);
              if (checkRes && checkRes.result === false) {
                finishInterstitial();
                return;
              }
            } catch {
              // Пробуем показать напрямую, если проверка не поддерживается
            }
          }
          await bridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial', use_waterfall: true });
        } catch {
          // Если полноэкранная реклама не показалась, продолжаем перезапуск игры
        } finally {
          finishInterstitial();
        }
      })();
      return;
    }

    // Локальная симуляция рекламной паузы (450 мс) вне ВКонтакте
    if (this.onAdOverlayChange) this.onAdOverlayChange('interstitial');
    setTimeout(() => {
      this.isAdPending = false;
      if (this.onAdOverlayChange) this.onAdOverlayChange(null);
      if (this.onAudioPauseChange) this.onAudioPauseChange(false);
      if (onClose) onClose();
    }, 450);
  },

  /**
   * 2. Показ рекламы за вознаграждение (Rewarded Video) через VK Bridge для бустеров («Встряхнуть», «Бомба») и «Второго шанса».
   * Обязательно проверяет готовность ролика через VKWebAppCheckNativeAds (если ещё не предзагружен),
   * на время показа глушит звук и блокирует повторные нажатия.
   * Начисляет заряды ТОЛЬКО если VKWebAppShowNativeAds успешно вернул { result: true }.
   */
  showRewarded(onReward: () => void, onClose?: () => void): void {
    if (this.isAdPending) return;
    this.isAdPending = true;
    this.gameplayStop();
    if (this.onAudioPauseChange) this.onAudioPauseChange(true);

    const restoreAfterAd = () => {
      this.isAdPending = false;
      this.rewardedAdReady = false;
      if (this.onAdOverlayChange) this.onAdOverlayChange(null);
      if (this.onAudioPauseChange) this.onAudioPauseChange(false);
      this.gameplayStart();
      // В фоне предзагружаем следующий рекламный ролик
      this.preloadRewardedAds();
    };

    const notifyUnavailable = () => {
      if (this.onToastMessage) {
        const isEn = document.documentElement.lang === 'en';
        this.onToastMessage(isEn ? I18N.EN.adUnavailable : I18N.RU.adUnavailable);
      }
    };

    if (this.isVKEnvironment() && bridge && typeof bridge.send === 'function') {
      if (this.onAdOverlayChange) this.onAdOverlayChange('vk_loading');
      (async () => {
        try {
          if (!this.rewardedAdReady) {
            try {
              const checkRes: any = await Promise.race([
                bridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward', use_waterfall: true }),
                new Promise<null>((resolve) => setTimeout(() => resolve(null), 3500)),
              ]);
              if (checkRes && checkRes.result === false) {
                restoreAfterAd();
                notifyUnavailable();
                if (onClose) onClose();
                return;
              }
            } catch {
              // Если CheckNativeAds вернул ошибку, всё равно пробуем VKWebAppShowNativeAds
            }
          }

          const data: any = await bridge.send('VKWebAppShowNativeAds', {
            ad_format: 'reward',
            use_waterfall: true,
          });
          restoreAfterAd();
          if (data && (data.result === true || data.result === 1)) {
            onReward();
          } else {
            notifyUnavailable();
          }
          if (onClose) onClose();
        } catch {
          // Если пользователь закрыл рекламу раньше времени, возникла ошибка или нет доступной рекламы:
          // НЕ начисляем заряды, разблокируем интерфейс и показываем уведомление
          restoreAfterAd();
          notifyUnavailable();
          if (onClose) onClose();
        }
      })();
      return;
    }

    // Если игра открыта вне ВК (напрямую в браузере) — симуляция с индикатором загрузки и выдачей бонуса для тестирования
    if (this.onAdOverlayChange) this.onAdOverlayChange('rewarded');
    setTimeout(() => {
      this.isAdPending = false;
      if (this.onAdOverlayChange) this.onAdOverlayChange(null);
      if (this.onAudioPauseChange) this.onAudioPauseChange(false);
      this.gameplayStart();
      onReward();
      if (onClose) onClose();
    }, 600);
  },

  /**
   * Сохранение лучшего рекорда игрока (в памяти, localStorage и VK Storage).
   */
  saveBestScore(score: number): void {
    const cleanScore = Math.floor(score);
    const currentBest = this.loadBestScore();
    if (cleanScore > currentBest) {
      memoryBestScore = cleanScore;
      safeStorageSet(BEST_SCORE_STORAGE_KEY, String(cleanScore));
      if (this.isVKEnvironment() && bridge && typeof bridge.send === 'function') {
        try {
          bridge
            .send('VKWebAppStorageSet', {
              key: BEST_SCORE_STORAGE_KEY,
              value: String(cleanScore),
            })
            .catch(() => {});
        } catch {}
      }
    }
  },

  /**
   * Загрузка лучшего рекорда игрока из безопасного хелпера localStorage или оперативной памяти.
   */
  loadBestScore(): number {
    const raw = safeStorageGet(BEST_SCORE_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    const validStorageScore = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    if (validStorageScore > memoryBestScore) {
      memoryBestScore = validStorageScore;
    }
    return memoryBestScore;
  },
};

// ============================================================================
// 3. ПРОЦЕДУРНЫЙ ЗВУКОВОЙ ДВИЖОК НА WEB AUDIO API (БЕЗ ВНЕШНИХ ФАЙЛОВ)
// ============================================================================
class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private userMuted: boolean = false;
  private systemPaused: boolean = false;

  private getContext(): AudioContext | null {
    if (this.userMuted || this.systemPaused) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    if (this.userMuted || this.systemPaused) return;
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public setUserMuted(muted: boolean): void {
    this.userMuted = muted;
    this.syncContextState();
  }

  public isUserMuted(): boolean {
    return this.userMuted;
  }

  public setSystemPaused(paused: boolean): void {
    this.systemPaused = paused;
    this.syncContextState();
  }

  private syncContextState(): void {
    if (!this.ctx) return;
    if (this.userMuted || this.systemPaused) {
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
  }

  /** Мягкий приятный звук сброса шара */
  public playDrop(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.13);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /** Тихий упругий стук при сильном соударении */
  public playBounce(strength: number): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.min(0.07, Math.max(0.01, strength * 0.04));
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130 + strength * 40, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.05);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Мелодичный звон слияния (высота тона растёт с уровнем шара и комбо) */
  public playMerge(level: number, combo: number): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Пентатоническая шкала частот от C4 до E6 для 11 уровней
    const scaleFreqs = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const baseFreq = scaleFreqs[Math.min(scaleFreqs.length - 1, Math.max(0, level))];
    const comboMult = Math.pow(1.045, Math.min(8, Math.max(0, combo - 1)));
    const freq1 = baseFreq * comboMult;
    const freq2 = freq1 * 1.498; // Квинта для космического созвучия

    // Основной тон
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq1 * 0.85, now);
    osc1.frequency.exponentialRampToValueAtTime(freq1, now + 0.06);

    gain1.gain.setValueAtTime(0.22, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    // Обертон-колокольчик
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq2, now + 0.03);
    osc2.frequency.exponentialRampToValueAtTime(freq2 * 1.02, now + 0.28);

    gain2.gain.setValueAtTime(0.001, now);
    gain2.gain.linearRampToValueAtTime(0.14, now + 0.04);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now);
    osc2.stop(now + 0.33);
  }

  /** Взрыв Сверхновой при слиянии двух шаров 11-го уровня */
  public playSupernova(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      const start = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, start + 0.65);

      gain.gain.setValueAtTime(0.16, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.7);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.72);
    });

    this.playBomb();
  }

  /** Звук бустера «Встряхнуть» */
  public playShake(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.42);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, now);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  /** Звук взрыва бомбы и очистки шаров */
  public playBomb(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Суб-басовый удар
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.38);

    subGain.gain.setValueAtTime(0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.41);

    // 2. Шумовой взрыв с фильтром
    const bufferSize = Math.floor(ctx.sampleRate * 0.35);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.34);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.26, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    whiteNoise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    whiteNoise.start(now);
  }

  /** Тихий сигнал таймера переполнения */
  public playDangerTick(urgency: number): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const freq = 520 + urgency * 340;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.9, now + 0.07);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Звук проигрыша (Game Over) */
  public playGameOver(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.14;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 0.22);

      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }
}

const soundEngine = new ProceduralSoundEngine();

// ============================================================================
// 4. КОНФИГУРАЦИЯ 11 УРОВНЕЙ ЭВОЛЮЦИИ НЕОНОВЫХ ЯДЕР
// ============================================================================
interface OrbLevelSpec {
  level: number;
  nameRu: string;
  nameEn: string;
  radius: number;
  points: number;
  colorCore: string;
  colorMid: string;
  colorEdge: string;
  glowColor: string;
  faceStyle: 'curious' | 'happy' | 'cheer' | 'surprised' | 'smirk' | 'blush' | 'dreamy' | 'starry' | 'radiant' | 'royal' | 'cosmic';
  pattern: 'dots' | 'ring' | 'triangle' | 'orbit' | 'hex' | 'doubleRing' | 'saturn' | 'star' | 'pulsar' | 'crown' | 'supernova';
}

const ORB_LEVELS: OrbLevelSpec[] = [
  {
    level: 0,
    nameRu: 'Искра',
    nameEn: 'Spark',
    radius: 17,
    points: 10,
    colorCore: '#E0F2FE',
    colorMid: '#38BDF8',
    colorEdge: '#0284C7',
    glowColor: 'rgba(56, 189, 248, 0.55)',
    faceStyle: 'curious',
    pattern: 'dots',
  },
  {
    level: 1,
    nameRu: 'Пульсар',
    nameEn: 'Pulsar',
    radius: 23,
    points: 20,
    colorCore: '#CCFBF1',
    colorMid: '#2DD4BF',
    colorEdge: '#0F766E',
    glowColor: 'rgba(45, 212, 191, 0.55)',
    faceStyle: 'happy',
    pattern: 'ring',
  },
  {
    level: 2,
    nameRu: 'Спутник',
    nameEn: 'Satellite',
    radius: 30,
    points: 40,
    colorCore: '#ECFCCB',
    colorMid: '#A3E635',
    colorEdge: '#4D7C0F',
    glowColor: 'rgba(163, 230, 53, 0.55)',
    faceStyle: 'cheer',
    pattern: 'triangle',
  },
  {
    level: 3,
    nameRu: 'Комета',
    nameEn: 'Comet',
    radius: 38,
    points: 80,
    colorCore: '#FEF9C3',
    colorMid: '#FACC15',
    colorEdge: '#B45309',
    glowColor: 'rgba(250, 204, 21, 0.55)',
    faceStyle: 'surprised',
    pattern: 'orbit',
  },
  {
    level: 4,
    nameRu: 'Астероид',
    nameEn: 'Asteroid',
    radius: 46,
    points: 150,
    colorCore: '#FFEDD5',
    colorMid: '#FB923C',
    colorEdge: '#C2410C',
    glowColor: 'rgba(251, 146, 60, 0.55)',
    faceStyle: 'smirk',
    pattern: 'hex',
  },
  {
    level: 5,
    nameRu: 'Протопланета',
    nameEn: 'Protoplanet',
    radius: 55,
    points: 260,
    colorCore: '#FFE4E6',
    colorMid: '#FB7185',
    colorEdge: '#BE123C',
    glowColor: 'rgba(244, 63, 94, 0.55)',
    faceStyle: 'blush',
    pattern: 'doubleRing',
  },
  {
    level: 6,
    nameRu: 'Газовый Гигант',
    nameEn: 'Gas Giant',
    radius: 65,
    points: 420,
    colorCore: '#F3E8FF',
    colorMid: '#C084FC',
    colorEdge: '#6B21A8',
    glowColor: 'rgba(192, 132, 252, 0.55)',
    faceStyle: 'dreamy',
    pattern: 'saturn',
  },
  {
    level: 7,
    nameRu: 'Звезда-Карлик',
    nameEn: 'Dwarf Star',
    radius: 76,
    points: 650,
    colorCore: '#E0E7FF',
    colorMid: '#818CF8',
    colorEdge: '#3730A3',
    glowColor: 'rgba(129, 140, 248, 0.6)',
    faceStyle: 'starry',
    pattern: 'star',
  },
  {
    level: 8,
    nameRu: 'Нейтронная',
    nameEn: 'Neutron Star',
    radius: 88,
    points: 950,
    colorCore: '#ECFEFF',
    colorMid: '#22D3EE',
    colorEdge: '#155E75',
    glowColor: 'rgba(34, 211, 238, 0.65)',
    faceStyle: 'radiant',
    pattern: 'pulsar',
  },
  {
    level: 9,
    nameRu: 'Квазар',
    nameEn: 'Quasar',
    radius: 101,
    points: 1400,
    colorCore: '#FEF08A',
    colorMid: '#F472B6',
    colorEdge: '#831843',
    glowColor: 'rgba(244, 114, 182, 0.7)',
    faceStyle: 'royal',
    pattern: 'crown',
  },
  {
    level: 10,
    nameRu: 'Сверхновая',
    nameEn: 'Supernova Core',
    radius: 115,
    points: 2500,
    colorCore: '#FFFFFF',
    colorMid: '#FDE047',
    colorEdge: '#F43F5E',
    glowColor: 'rgba(253, 224, 71, 0.8)',
    faceStyle: 'cosmic',
    pattern: 'supernova',
  },
];

// Размеры виртуального игрового стакана (масштабируются под любой экран с сохранением пропорций)
const JAR_WIDTH = 380;
const JAR_HEIGHT = 510;
const OVERFLOW_LINE_Y = 78; // Пунктирная красная линия переполнения
const DROP_SPAWN_Y = 38; // Высота прицельной каретки
const OVERFLOW_LIMIT_SECONDS = 2.5; // 2.5 секунды выше линии -> Game Over

// ============================================================================
// 5. ТИПЫ ФИЗИЧЕСКИХ ОБЪЕКТОВ И ЭФФЕКТОВ
// ============================================================================
interface Orb {
  id: number;
  level: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  angle: number;
  va: number;
  scale: number;
  scaleVel: number;
  age: number;
  blinkPhase: number;
  mergedFlag: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  subText?: string;
  color: string;
  alpha: number;
  scale: number;
  life: number;
  maxLife: number;
}

// Вспомогательная функция отрисовки конкретного ядра на любом Canvas (в стакане, в очереди и в шкале эволюции)
function drawCosmicOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  level: number,
  angle: number,
  timeSec: number,
  isDanger: boolean = false,
  isBombTarget: boolean = false
): void {
  const spec = ORB_LEVELS[Math.min(ORB_LEVELS.length - 1, Math.max(0, level))];
  if (radius <= 1) return;

  ctx.save();
  ctx.translate(x, y);

  // Внешнее неоновое свечение
  const glowGrad = ctx.createRadialGradient(0, 0, radius * 0.55, 0, 0, radius * 1.24);
  glowGrad.addColorStop(0, spec.glowColor);
  glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.24, 0, Math.PI * 2);
  ctx.fill();

  // Основное сферическое тело с радиальным неоновым градиентом
  const bodyGrad = ctx.createRadialGradient(-radius * 0.28, -radius * 0.3, radius * 0.08, 0, 0, radius);
  bodyGrad.addColorStop(0, spec.colorCore);
  bodyGrad.addColorStop(0.52, spec.colorMid);
  bodyGrad.addColorStop(1, spec.colorEdge);

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Неоновый контур сферы
  ctx.lineWidth = Math.max(1.5, radius * 0.055);
  ctx.strokeStyle = spec.colorCore;
  ctx.stroke();

  // Внутренний геометрический узор (вращается вместе с шаром)
  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = Math.max(1, radius * 0.04);

  switch (spec.pattern) {
    case 'dots': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * radius * 0.62, Math.sin(a) * radius * 0.62, Math.max(1.3, radius * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'ring': {
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'triangle': {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        const px = Math.cos(a) * radius * 0.72;
        const py = Math.sin(a) * radius * 0.72;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'orbit': {
      ctx.setLineDash([radius * 0.18, radius * 0.14]);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'hex': {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * radius * 0.74;
        const py = Math.sin(a) * radius * 0.74;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'doubleRing': {
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.76, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'saturn': {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.85, radius * 0.36, Math.PI / 7, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? radius * 0.78 : radius * 0.52;
        const a = (i * Math.PI) / 5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'pulsar': {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * radius * 0.55, Math.sin(a) * radius * 0.55);
        ctx.lineTo(Math.cos(a) * radius * 0.85, Math.sin(a) * radius * 0.85);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.66, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'crown': {
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * radius * 0.78, Math.sin(a) * radius * 0.78, radius * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'supernova': {
      // Вращающиеся кристаллические кольца для 11-го уровня
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.86, radius * 0.42, Math.PI / 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.86, radius * 0.42, -Math.PI / 4, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();

  // Внутренний стеклянный блик в верхней левой части шара
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-radius * 0.32, -radius * 0.34, radius * 0.25, radius * 0.13, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(-radius * 0.46, -radius * 0.14, Math.max(1.2, radius * 0.065), 0, Math.PI * 2);
  ctx.fill();

  // Милая минималистичная эмоция/лицо (немного наклоняется по углу шара, но не переворачивается вверх ногами)
  const faceTilt = Math.sin(angle) * 0.22;
  ctx.save();
  ctx.rotate(faceTilt);

  const eyeOffsetX = radius * 0.28;
  const eyeOffsetY = -radius * 0.04;
  const eyeRadius = Math.max(1.8, radius * 0.095);
  const isBlinking = Math.sin(timeSec * 2.8 + level * 1.7) > 0.96;

  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = Math.max(1.5, radius * 0.065);
  ctx.lineCap = 'round';

  // Румянец на щеках
  if (radius >= 22) {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.38)';
    ctx.beginPath();
    ctx.ellipse(-eyeOffsetX * 1.32, eyeOffsetY + radius * 0.16, radius * 0.11, radius * 0.065, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeOffsetX * 1.32, eyeOffsetY + radius * 0.16, radius * 0.11, radius * 0.065, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#0F172A';

  // Глаза
  if (isBlinking || spec.faceStyle === 'cheer' || spec.faceStyle === 'dreamy') {
    // Прищуренные дуги ^ ^
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      ctx.arc(dir * eyeOffsetX, eyeOffsetY + radius * 0.03, eyeRadius * 1.05, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    });
  } else {
    [-1, 1].forEach((dir) => {
      const ex = dir * eyeOffsetX;
      ctx.beginPath();
      ctx.arc(ex, eyeOffsetY, eyeRadius, 0, Math.PI * 2);
      ctx.fill();

      // Белая искорка в глазах
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - eyeRadius * 0.3, eyeOffsetY - eyeRadius * 0.3, eyeRadius * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
    });
  }

  // Рот / улыбка в зависимости от характера уровня
  const mouthY = eyeOffsetY + radius * 0.17;
  if (spec.faceStyle === 'surprised') {
    ctx.beginPath();
    ctx.arc(0, mouthY + radius * 0.03, Math.max(1.8, radius * 0.085), 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.faceStyle === 'smirk') {
    ctx.beginPath();
    ctx.arc(radius * 0.04, mouthY - radius * 0.02, radius * 0.15, 0.15, Math.PI * 0.78);
    ctx.stroke();
  } else if (spec.faceStyle === 'royal' || spec.faceStyle === 'cosmic' || spec.faceStyle === 'radiant') {
    // Открытая радостная улыбка :D
    ctx.beginPath();
    ctx.arc(0, mouthY - radius * 0.03, radius * 0.18, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
  } else {
    // Классическая милая улыбка
    ctx.beginPath();
    ctx.arc(0, mouthY - radius * 0.03, radius * 0.15, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  ctx.restore();

  // Тревожный ореол, если шар находится выше линии переполнения
  if (isDanger) {
    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 16);
    ctx.strokeStyle = `rgba(244, 63, 94, ${pulse})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Прицел бустера «Бомба»
  if (isBombTarget) {
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

// ============================================================================
// 6. ГЛАВНЫЙ КОМПОНЕНТ ИГРЫ
// ============================================================================
export default function App() {
  const [lang, setLang] = useState<LangCode>('RU');
  const t = I18N[lang];

  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(() => window.PlatformSDK.loadBestScore());
  const [nextOrbLevel, setNextOrbLevel] = useState<number>(0);
  const [unlockedMaxLevel, setUnlockedMaxLevel] = useState<number>(2);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [shakeCharges, setShakeCharges] = useState<number>(0);
  const [bombCharges, setBombCharges] = useState<number>(0);
  const [isBombMode, setIsBombMode] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [adOverlayType, setAdOverlayType] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [orbCount, setOrbCount] = useState<number>(0);

  const toastTimerRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nextPreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const evoCanvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);

  // Мутабельное игровое состояние в ref, чтобы цикл 60 FPS работал без лишних ре-рендеров React
  const gameRef = useRef<{
    orbs: Orb[];
    particles: Particle[];
    shockwaves: Shockwave[];
    floatingTexts: FloatingText[];
    currentOrbLevel: number;
    nextOrbLevel: number;
    aimX: number;
    isPointerDown: boolean;
    activePointerId: number | null;
    dropCooldown: number;
    hasDroppedFirstOrb: boolean;
    tutorialAlpha: number;
    overflowTimer: number;
    lastTickSecond: number;
    shakeIntensity: number;
    comboCount: number;
    comboTimer: number;
    score: number;
    bestScore: number;
    unlockedMaxLevel: number;
    shakeCharges: number;
    bombCharges: number;
    isBombMode: boolean;
    hoveredOrbId: number | null;
    isGameOver: boolean;
    isTabPaused: boolean;
    isAdPaused: boolean;
    nextId: number;
    jarRect: { x: number; y: number; w: number; h: number; scale: number };
    stars: { x: number; y: number; r: number; phase: number }[];
  }>({
    orbs: [],
    particles: [],
    shockwaves: [],
    floatingTexts: [],
    currentOrbLevel: 0,
    nextOrbLevel: 1,
    aimX: JAR_WIDTH / 2,
    isPointerDown: false,
    activePointerId: null,
    dropCooldown: 0,
    hasDroppedFirstOrb: false,
    tutorialAlpha: 1,
    overflowTimer: 0,
    lastTickSecond: 0,
    shakeIntensity: 0,
    comboCount: 0,
    comboTimer: 0,
    score: 0,
    bestScore: window.PlatformSDK.loadBestScore(),
    unlockedMaxLevel: 2,
    shakeCharges: 0,
    bombCharges: 0,
    isBombMode: false,
    hoveredOrbId: null,
    isGameOver: false,
    isTabPaused: false,
    isAdPaused: false,
    nextId: 1,
    jarRect: { x: 0, y: 0, w: JAR_WIDTH, h: JAR_HEIGHT, scale: 1 },
    stars: Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    })),
  });

  // Отрисовка мини-превью следующего шара и иконок шкалы эволюции
  const renderStaticPreviews = useCallback((nextLvl: number, maxUnlocked: number) => {
    // 1. Превью следующего шара
    const nextCanvas = nextPreviewCanvasRef.current;
    if (nextCanvas) {
      const dpr = window.devicePixelRatio || 1;
      const size = 44;
      nextCanvas.width = size * dpr;
      nextCanvas.height = size * dpr;
      const nctx = nextCanvas.getContext('2d');
      if (nctx) {
        nctx.scale(dpr, dpr);
        nctx.clearRect(0, 0, size, size);
        drawCosmicOrb(nctx, size / 2, size / 2, 16, nextLvl, 0, 0);
      }
    }

    // 2. Иконки шкалы эволюции 1..11
    ORB_LEVELS.forEach((spec, idx) => {
      const c = evoCanvasRefs.current[idx];
      if (!c) return;
      const dpr = window.devicePixelRatio || 1;
      const size = 28;
      c.width = size * dpr;
      c.height = size * dpr;
      const ectx = c.getContext('2d');
      if (!ectx) return;
      ectx.scale(dpr, dpr);
      ectx.clearRect(0, 0, size, size);
      ectx.save();
      if (idx > maxUnlocked) {
        ectx.globalAlpha = 0.28;
      }
      drawCosmicOrb(ectx, size / 2, size / 2, 10.5, idx, 0, 0);
      ectx.restore();
    });
  }, []);

  // Инициализация PlatformSDK и обработчиков фокуса вкладки (обязательное правило модерации)
  useEffect(() => {
    window.PlatformSDK.onAudioPauseChange = (paused: boolean) => {
      gameRef.current.isAdPaused = paused;
      soundEngine.setSystemPaused(paused || gameRef.current.isTabPaused);
    };

    window.PlatformSDK.onAdOverlayChange = (msg: string | null) => {
      setAdOverlayType(msg);
    };

    window.PlatformSDK.onToastMessage = (msg: string) => {
      setToastMessage(msg);
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToastMessage(null);
      }, 3200);
    };

    window.PlatformSDK.init().then((loadedBest) => {
      gameRef.current.bestScore = loadedBest;
      setBestScore(loadedBest);
      window.PlatformSDK.gameplayStart();
    });

    const handlePause = () => {
      gameRef.current.isTabPaused = true;
      gameRef.current.isPointerDown = false;
      gameRef.current.activePointerId = null;
      soundEngine.setSystemPaused(true);
      window.PlatformSDK.gameplayStop();
    };

    const handleResume = () => {
      if (document.hidden) return;
      gameRef.current.isTabPaused = false;
      if (!gameRef.current.isAdPaused) {
        soundEngine.setSystemPaused(false);
      }
      if (!gameRef.current.isGameOver && !gameRef.current.isAdPaused) {
        window.PlatformSDK.gameplayStart();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) handlePause();
      else handleResume();
    };

    // Подписка на сворачивание/разворачивание приложения внутри мобильного клиента ВКонтакте
    const onVKBridgeEvent = (e: { detail: { type: string } }) => {
      if (e?.detail?.type === 'VKWebAppViewHide') {
        handlePause();
      } else if (e?.detail?.type === 'VKWebAppViewRestore') {
        handleResume();
      }
    };
    try {
      if (bridge && typeof bridge.subscribe === 'function') {
        bridge.subscribe(onVKBridgeEvent);
      }
    } catch {}

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', handlePause);
    window.addEventListener('focus', handleResume);
    window.addEventListener('pagehide', handlePause);

    renderStaticPreviews(gameRef.current.nextOrbLevel, gameRef.current.unlockedMaxLevel);

    return () => {
      try {
        if (bridge && typeof bridge.unsubscribe === 'function') {
          bridge.unsubscribe(onVKBridgeEvent);
        }
      } catch {}
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', handlePause);
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('pagehide', handlePause);
    };
  }, [renderStaticPreviews]);

  useEffect(() => {
    renderStaticPreviews(nextOrbLevel, unlockedMaxLevel);
  }, [nextOrbLevel, unlockedMaxLevel, renderStaticPreviews]);

  // Добавление очков и обновление рекорда
  const addScore = useCallback((pts: number) => {
    const g = gameRef.current;
    g.score += pts;
    setScore(g.score);
    if (g.score > g.bestScore) {
      g.bestScore = g.score;
      setBestScore(g.bestScore);
      window.PlatformSDK.saveBestScore(g.bestScore);
    }
  }, []);

  // Взрыв шара с частицами
  const spawnExplosion = useCallback((x: number, y: number, level: number, particleCount: number = 22) => {
    const g = gameRef.current;
    const spec = ORB_LEVELS[Math.min(ORB_LEVELS.length - 1, Math.max(0, level))];

    g.shockwaves.push({
      x,
      y,
      radius: spec.radius * 0.45,
      maxRadius: spec.radius * 2.2,
      color: spec.colorCore,
      alpha: 0.9,
      lineWidth: 4,
    });

    for (let i = 0; i < particleCount; i++) {
      const a = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.35;
      const speed = 70 + Math.random() * 210;
      g.particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 25,
        radius: 2.5 + Math.random() * 4.5,
        color: i % 2 === 0 ? spec.colorCore : spec.colorMid,
        alpha: 1,
        decay: 1.5 + Math.random() * 1.1,
      });
    }
  }, []);

  // Сброс нового шара в стакан
  const dropCurrentOrb = useCallback(() => {
    const g = gameRef.current;
    if (g.dropCooldown > 0 || g.isGameOver || g.isBombMode || g.isTabPaused || g.isAdPaused) return;

    soundEngine.unlock();
    soundEngine.playDrop();

    const lvl = g.currentOrbLevel;
    const spec = ORB_LEVELS[lvl];
    const clampedX = Math.max(spec.radius + 6, Math.min(JAR_WIDTH - spec.radius - 6, g.aimX));

    g.orbs.push({
      id: g.nextId++,
      level: lvl,
      x: clampedX,
      y: DROP_SPAWN_Y,
      vx: (Math.random() - 0.5) * 8,
      vy: 45,
      radius: spec.radius,
      mass: spec.radius * spec.radius,
      angle: 0,
      va: 0,
      scale: 0.72,
      scaleVel: 4.5,
      age: 0,
      blinkPhase: Math.random() * 10,
      mergedFlag: false,
    });

    g.hasDroppedFirstOrb = true;
    g.dropCooldown = 0.38; // Пауза перед появлением следующего шара

    // Следующий шар выбирается случайно из первых 5 уровней (0..4)
    g.currentOrbLevel = g.nextOrbLevel;
    const nextLvl = Math.floor(Math.random() * 5);
    g.nextOrbLevel = nextLvl;
    setNextOrbLevel(nextLvl);
    setOrbCount(g.orbs.length);

    // Ограничиваем aimX радиусом нового шара
    const newRadius = ORB_LEVELS[g.currentOrbLevel].radius;
    g.aimX = Math.max(newRadius + 6, Math.min(JAR_WIDTH - newRadius - 6, g.aimX));
  }, []);

  // Применение импульса встряхивания стакана
  const applyShakePulse = useCallback(
    (bannerText: string) => {
      const g = gameRef.current;
      soundEngine.playShake();
      g.shakeIntensity = 14;
      g.orbs.forEach((orb) => {
        orb.vy = -(340 + Math.random() * 240);
        orb.vx += (Math.random() - 0.5) * 380;
        orb.va += (Math.random() - 0.5) * 6;
      });
      g.floatingTexts.push({
        x: JAR_WIDTH / 2,
        y: JAR_HEIGHT * 0.45,
        vy: -55,
        text: bannerText,
        color: '#2DD4BF',
        alpha: 1,
        scale: 1.1,
        life: 0,
        maxLife: 1.1,
      });
    },
    []
  );

  // Бустер 1: «Встряхнуть» (5 зарядов за 1 просмотр рекламы; пока заряды > 0, реклама не запускается)
  const handleBoosterShake = useCallback(() => {
    const g = gameRef.current;
    if (g.isGameOver || g.orbs.length === 0) return;
    soundEngine.unlock();

    if (g.shakeCharges > 0) {
      const nextCharges = g.shakeCharges - 1;
      g.shakeCharges = nextCharges;
      setShakeCharges(nextCharges);
      applyShakePulse(I18N[lang].shakeUsed);
      return;
    }

    window.PlatformSDK.showRewarded(() => {
      if (g.orbs.length > 0) {
        g.shakeCharges = 4;
        setShakeCharges(4);
        applyShakePulse(I18N[lang].shakeGranted);
      } else {
        g.shakeCharges = 5;
        setShakeCharges(5);
      }
    });
  }, [applyShakePulse, lang]);

  // Бустер 2: «Бомба» (2 заряда за 1 просмотр рекламы; пока заряды > 0, реклама не запускается)
  const handleBoosterBomb = useCallback(() => {
    const g = gameRef.current;
    if (g.isGameOver) return;
    soundEngine.unlock();

    if (g.isBombMode) {
      g.isBombMode = false;
      setIsBombMode(false);
      return;
    }

    if (g.orbs.length === 0) return;

    if (g.bombCharges > 0) {
      g.isBombMode = true;
      setIsBombMode(true);
      return;
    }

    window.PlatformSDK.showRewarded(() => {
      g.bombCharges = 2;
      setBombCharges(2);
      g.isBombMode = true;
      setIsBombMode(true);
      g.floatingTexts.push({
        x: JAR_WIDTH / 2,
        y: JAR_HEIGHT * 0.4,
        vy: -55,
        text: I18N[lang].bombGranted,
        color: '#FB7185',
        alpha: 1,
        scale: 1.12,
        life: 0,
        maxLife: 1.15,
      });
    });
  }, [lang]);

  // «Второй шанс (За рекламу)» на экране Game Over — удаляет 40% самых верхних шаров и продолжает игру
  const handleSecondChance = useCallback(() => {
    const g = gameRef.current;
    soundEngine.unlock();

    window.PlatformSDK.showRewarded(() => {
      if (g.orbs.length > 0) {
        // Сортируем шары по верхней грани (от самых верхних к нижним)
        const sortedByTop = [...g.orbs].sort((a, b) => a.y - a.radius - (b.y - b.radius));
        const removeCount = Math.max(1, Math.ceil(sortedByTop.length * 0.4));
        const idsToRemove = new Set(sortedByTop.slice(0, removeCount).map((o) => o.id));

        g.orbs.forEach((orb) => {
          if (idsToRemove.has(orb.id)) {
            spawnExplosion(orb.x, orb.y, orb.level, 18);
          }
        });

        g.orbs = g.orbs.filter((orb) => !idsToRemove.has(orb.id));
        setOrbCount(g.orbs.length);
      }

      soundEngine.playBomb();
      g.shakeIntensity = 12;
      g.overflowTimer = 0;
      g.isGameOver = false;
      setIsGameOver(false);

      g.floatingTexts.push({
        x: JAR_WIDTH / 2,
        y: JAR_HEIGHT * 0.35,
        vy: -50,
        text: I18N[lang].secondChanceUsed,
        color: '#10B981',
        alpha: 1,
        scale: 1.1,
        life: 0,
        maxLife: 1.3,
      });

      window.PlatformSDK.gameplayStart();
    });
  }, [lang, spawnExplosion]);

  // «Заново» (через Interstitial-рекламу PlatformSDK)
  const handleRestartGame = useCallback(() => {
    soundEngine.unlock();
    window.PlatformSDK.showInterstitial(() => {
      const g = gameRef.current;
      g.orbs = [];
      g.particles = [];
      g.shockwaves = [];
      g.floatingTexts = [];
      g.score = 0;
      g.comboCount = 0;
      g.comboTimer = 0;
      g.overflowTimer = 0;
      g.dropCooldown = 0;
      g.isBombMode = false;
      g.isGameOver = false;
      g.currentOrbLevel = 0;
      g.nextOrbLevel = 1;
      g.aimX = JAR_WIDTH / 2;

      setScore(0);
      setNextOrbLevel(1);
      setIsBombMode(false);
      setIsGameOver(false);
      setOrbCount(0);

      window.PlatformSDK.gameplayStart();
    });
  }, []);

  // Переключение звука
  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    soundEngine.setUserMuted(nextMuted);
    if (!nextMuted) {
      soundEngine.unlock();
    }
  }, [isMuted]);

  // Перевод экранных координат указателя в виртуальные координаты стакана (0..JAR_WIDTH, 0..JAR_HEIGHT)
  const screenToJarCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { jx: JAR_WIDTH / 2, jy: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { x, y, scale } = gameRef.current.jarRect;
    return {
      jx: (sx - x) / scale,
      jy: (sy - y) / scale,
    };
  }, []);

  // Обработчики мыши / тача на игровом Canvas
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = gameRef.current;
      if (g.isGameOver || g.isTabPaused || g.isAdPaused) return;
      soundEngine.unlock();

      const { jx, jy } = screenToJarCoords(e.clientX, e.clientY);

      // Если активен режим бустера «Бомба» — ищем шар под пальцем/курсором и взрываем его
      if (g.isBombMode) {
        if (g.bombCharges <= 0) {
          g.isBombMode = false;
          setIsBombMode(false);
          return;
        }
        let targetOrb: Orb | null = null;
        let minDist = Infinity;
        for (const orb of g.orbs) {
          const d = Math.hypot(orb.x - jx, orb.y - jy);
          if (d <= orb.radius + 18 && d < minDist) {
            minDist = d;
            targetOrb = orb;
          }
        }
        if (targetOrb) {
          spawnExplosion(targetOrb.x, targetOrb.y, targetOrb.level, 30);
          soundEngine.playBomb();
          g.shakeIntensity = 11;
          g.orbs = g.orbs.filter((o) => o.id !== targetOrb!.id);
          const nextBombCharges = Math.max(0, g.bombCharges - 1);
          g.bombCharges = nextBombCharges;
          g.isBombMode = false;
          g.hoveredOrbId = null;
          setBombCharges(nextBombCharges);
          setIsBombMode(false);
          setOrbCount(g.orbs.length);
        }
        return;
      }

      // Обычное прицеливание
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (err) {
        // Игнорируем возможные ошибки захвата
      }
      g.isPointerDown = true;
      g.activePointerId = e.pointerId;
      const r = ORB_LEVELS[g.currentOrbLevel].radius;
      g.aimX = Math.max(r + 6, Math.min(JAR_WIDTH - r - 6, jx));
    },
    [screenToJarCoords, spawnExplosion]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = gameRef.current;
      if (g.isGameOver || g.isTabPaused || g.isAdPaused) return;
      const { jx, jy } = screenToJarCoords(e.clientX, e.clientY);

      if (g.isBombMode) {
        let hovered: number | null = null;
        let minDist = Infinity;
        for (const orb of g.orbs) {
          const d = Math.hypot(orb.x - jx, orb.y - jy);
          if (d <= orb.radius + 14 && d < minDist) {
            minDist = d;
            hovered = orb.id;
          }
        }
        g.hoveredOrbId = hovered;
        return;
      }

      // На ПК прицел следует за мышью даже без зажатия, а на смартфонах — при удержании пальца
      if (g.isPointerDown || e.pointerType === 'mouse') {
        const r = ORB_LEVELS[g.currentOrbLevel].radius;
        g.aimX = Math.max(r + 6, Math.min(JAR_WIDTH - r - 6, jx));
      }
    },
    [screenToJarCoords]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = gameRef.current;
      if (!g.isPointerDown) return;
      if (g.activePointerId !== null && e.pointerId !== g.activePointerId) return;

      const { jx } = screenToJarCoords(e.clientX, e.clientY);
      const r = ORB_LEVELS[g.currentOrbLevel].radius;
      g.aimX = Math.max(r + 6, Math.min(JAR_WIDTH - r - 6, jx));
      g.isPointerDown = false;
      g.activePointerId = null;

      dropCurrentOrb();
    },
    [dropCurrentOrb, screenToJarCoords]
  );

  // ==========================================================================
  // 7. ОСНОВНОЙ ФИЗИЧЕСКИЙ И ГРАФИЧЕСКИЙ ЦИКЛ (60 FPS + DPR RETINA)
  // ==========================================================================
  useEffect(() => {
    let animationFrameId: number;
    let lastTime = performance.now();

    const updatePhysicsAndRender = (now: number) => {
      animationFrameId = requestAnimationFrame(updatePhysicsAndRender);

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05); // Защита от рывка после сворачивания вкладки
      const timeSec = now / 1000;

      const g = gameRef.current;
      const canvas = canvasRef.current;
      if (!canvas) return;

      // Синхронизация размеров Canvas с учётом devicePixelRatio
      const dpr = window.devicePixelRatio || 1;
      const cssWidth = canvas.clientWidth;
      const cssHeight = canvas.clientHeight;
      if (cssWidth === 0 || cssHeight === 0) return;

      const targetW = Math.round(cssWidth * dpr);
      const targetH = Math.round(cssHeight * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Вычисляем адаптивный масштаб стакана с сохранением пропорций под смартфон и ПК
      const padX = 16;
      const padY = 12;
      const availW = Math.max(200, cssWidth - padX * 2);
      const availH = Math.max(240, cssHeight - padY * 2);
      const scale = Math.min(availW / JAR_WIDTH, availH / JAR_HEIGHT);
      const jarW = JAR_WIDTH * scale;
      const jarH = JAR_HEIGHT * scale;
      const jarX = (cssWidth - jarW) / 2;
      const jarY = (cssHeight - jarH) / 2;
      g.jarRect = { x: jarX, y: jarY, w: jarW, h: jarH, scale };

      // ----------------------------------------------------------------------
      // ШАГ 1: ОБНОВЛЕНИЕ 2D-ФИЗИКИ (если игра не на паузе и не Game Over)
      // ----------------------------------------------------------------------
      if (!g.isTabPaused && !g.isAdPaused && !g.isGameOver) {
        if (g.dropCooldown > 0) {
          g.dropCooldown = Math.max(0, g.dropCooldown - dt);
        }

        // Таймер комбо-множителя
        if (g.comboTimer > 0) {
          g.comboTimer -= dt;
          if (g.comboTimer <= 0) {
            g.comboCount = 0;
          }
        }

        // Плавное растворение руки-подсказки после первого сброса
        if (g.hasDroppedFirstOrb && g.tutorialAlpha > 0) {
          g.tutorialAlpha = Math.max(0, g.tutorialAlpha - dt * 2.8);
        } else if (!g.hasDroppedFirstOrb && !g.isPointerDown) {
          // Пока игрок не тронул экран, рука-подсказка плавно водит шар влево-вправо
          g.aimX = JAR_WIDTH / 2 + Math.sin(timeSec * 2.1) * (JAR_WIDTH * 0.28);
        }

        // Затухание тряски камеры
        if (g.shakeIntensity > 0) {
          g.shakeIntensity = Math.max(0, g.shakeIntensity - dt * 32);
        }

        // Пружинная анимация появления/слияния шаров
        for (const orb of g.orbs) {
          orb.age += dt;
          if (orb.scale !== 1 || Math.abs(orb.scaleVel) > 0.001) {
            const force = (1 - orb.scale) * 140;
            orb.scaleVel = (orb.scaleVel + force * dt) * Math.pow(0.08, dt);
            orb.scale += orb.scaleVel * dt;
            if (Math.abs(1 - orb.scale) < 0.005 && Math.abs(orb.scaleVel) < 0.02) {
              orb.scale = 1;
              orb.scaleVel = 0;
            }
          }
        }

        // 8 подшагов физики за кадр для идеальной стабильности без проваливаний
        const SUB_STEPS = 8;
        const subDt = dt / SUB_STEPS;
        const GRAVITY = 1280;
        const WALL_BOUNCE = 0.28;
        const FLOOR_BOUNCE = 0.22;
        const CIRCLE_RESTITUTION = 0.24;

        const mergePairs: [Orb, Orb][] = [];

        for (let step = 0; step < SUB_STEPS; step++) {
          // Интеграция скоростей и координат
          for (const orb of g.orbs) {
            orb.vy += GRAVITY * subDt;
            orb.vx *= Math.pow(0.992, subDt * 60);
            orb.vy *= Math.pow(0.996, subDt * 60);
            orb.x += orb.vx * subDt;
            orb.y += orb.vy * subDt;
            orb.angle += orb.va * subDt;
            orb.va *= Math.pow(0.95, subDt * 60);

            // Столкновение с левой и правой стенками стакана
            if (orb.x - orb.radius < 0) {
              orb.x = orb.radius;
              if (orb.vx < 0) orb.vx = -orb.vx * WALL_BOUNCE;
            } else if (orb.x + orb.radius > JAR_WIDTH) {
              orb.x = JAR_WIDTH - orb.radius;
              if (orb.vx > 0) orb.vx = -orb.vx * WALL_BOUNCE;
            }

            // Столкновение с дном стакана
            if (orb.y + orb.radius > JAR_HEIGHT) {
              orb.y = JAR_HEIGHT - orb.radius;
              if (orb.vy > 0) {
                orb.vy = -orb.vy * FLOOR_BOUNCE;
              }
              // Трение качения по дну
              orb.vx *= Math.pow(0.84, subDt * 60);
              orb.va = orb.vx / Math.max(10, orb.radius);
            }
          }

          // Разрешение столкновений шаров друг с другом
          const len = g.orbs.length;
          for (let i = 0; i < len; i++) {
            const a = g.orbs[i];
            if (a.mergedFlag) continue;

            for (let j = i + 1; j < len; j++) {
              const b = g.orbs[j];
              if (b.mergedFlag) continue;

              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const minDist = a.radius + b.radius;
              const distSq = dx * dx + dy * dy;

              if (distSq < minDist * minDist) {
                // Если уровни одинаковые — регистрируем слияние!
                if (a.level === b.level) {
                  a.mergedFlag = true;
                  b.mergedFlag = true;
                  mergePairs.push([a, b]);
                  break;
                }

                const dist = Math.sqrt(distSq) || 0.001;
                const nx = dx / dist;
                const ny = dy / dist;
                const overlap = minDist - dist;

                const totalMass = a.mass + b.mass;
                const ratioA = b.mass / totalMass;
                const ratioB = a.mass / totalMass;

                // Позиционная коррекция (чтобы шары не проваливались друг в друга)
                const slop = 0.85;
                a.x -= nx * overlap * ratioA * slop;
                a.y -= ny * overlap * ratioA * slop;
                b.x += nx * overlap * ratioB * slop;
                b.y += ny * overlap * ratioB * slop;

                // Упругий импульс скорости
                const rvx = b.vx - a.vx;
                const rvy = b.vy - a.vy;
                const velAlongNormal = rvx * nx + rvy * ny;

                if (velAlongNormal < 0) {
                  const jImpulse = (-(1 + CIRCLE_RESTITUTION) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
                  const ix = jImpulse * nx;
                  const iy = jImpulse * ny;

                  a.vx -= ix / a.mass;
                  a.vy -= iy / a.mass;
                  b.vx += ix / b.mass;
                  b.vy += iy / b.mass;

                  // Лёгкое касательное вращение
                  const tx = -ny;
                  const ty = nx;
                  const tangentSpeed = rvx * tx + rvy * ty;
                  a.va -= (tangentSpeed * 0.12) / a.radius;
                  b.va += (tangentSpeed * 0.12) / b.radius;

                  // Тихий звук удара на первом подшаге при высокой скорости
                  if (step === 0 && Math.abs(velAlongNormal) > 210) {
                    soundEngine.playBounce(Math.min(1, Math.abs(velAlongNormal) / 600));
                  }
                }
              }
            }
          }
        }

        // Обработка всех слияний, произошедших на этом кадре
        if (mergePairs.length > 0) {
          g.orbs = g.orbs.filter((o) => !o.mergedFlag);

          for (const [a, b] of mergePairs) {
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;

            g.comboCount = g.comboTimer > 0 ? g.comboCount + 1 : 1;
            g.comboTimer = 2.4;

            if (a.level < ORB_LEVELS.length - 1) {
              // Эволюция в шар следующего уровня
              const nextLvl = a.level + 1;
              const spec = ORB_LEVELS[nextLvl];
              const clampedX = Math.max(spec.radius, Math.min(JAR_WIDTH - spec.radius, mx));
              const clampedY = Math.min(JAR_HEIGHT - spec.radius, my);

              g.orbs.push({
                id: g.nextId++,
                level: nextLvl,
                x: clampedX,
                y: clampedY,
                vx: (a.vx + b.vx) * 0.35,
                vy: Math.min(0, (a.vy + b.vy) * 0.35) - 55,
                radius: spec.radius,
                mass: spec.radius * spec.radius,
                angle: (a.angle + b.angle) * 0.5,
                va: (Math.random() - 0.5) * 2.5,
                scale: 0.55,
                scaleVel: 6.5,
                age: 0.8,
                blinkPhase: Math.random() * 10,
                mergedFlag: false,
              });

              // Раздвигаем соседние шары мягкой волной при рождении более крупного ядра
              for (const other of g.orbs) {
                const dx = other.x - clampedX;
                const dy = other.y - clampedY;
                const d = Math.hypot(dx, dy);
                if (d > 0.1 && d < spec.radius * 2.4) {
                  const push = ((spec.radius * 2.4 - d) / (spec.radius * 2.4)) * 125;
                  other.vx += (dx / d) * push;
                  other.vy += (dy / d) * push - 20;
                }
              }

              const earnedPoints = Math.round(spec.points * (1 + (g.comboCount - 1) * 0.35));
              addScore(earnedPoints);

              if (nextLvl > g.unlockedMaxLevel) {
                g.unlockedMaxLevel = nextLvl;
                setUnlockedMaxLevel(nextLvl);
              }

              spawnExplosion(clampedX, clampedY, nextLvl, 20 + nextLvl * 2);
              soundEngine.playMerge(nextLvl, g.comboCount);
              g.shakeIntensity = Math.min(14, 3 + nextLvl * 0.9);

              g.floatingTexts.push({
                x: clampedX,
                y: clampedY - spec.radius * 0.4,
                vy: -62,
                text: `+${earnedPoints}`,
                subText: g.comboCount > 1 ? `${I18N[lang].combo} x${g.comboCount}!` : undefined,
                color: spec.colorCore,
                alpha: 1,
                scale: g.comboCount > 1 ? 1.18 : 1,
                life: 0,
                maxLife: 0.95,
              });
            } else {
              // СЛИЯНИЕ ДВУХ СФЕР 11-ГО УРОВНЯ -> ВЗРЫВ СВЕРХНОВОЙ С ОЧИСТКОЙ СОСЕДЕЙ!
              const supernovaBonus = 5000 * g.comboCount;
              addScore(supernovaBonus);
              soundEngine.playSupernova();
              g.shakeIntensity = 22;

              spawnExplosion(mx, my, 10, 64);

              // Очищаем до 5 ближайших соседних шаров в радиусе взрыва
              const blastRadius = 215;
              const neighbors = g.orbs
                .map((o) => ({ orb: o, dist: Math.hypot(o.x - mx, o.y - my) }))
                .filter((item) => item.dist <= blastRadius)
                .sort((x, y) => x.dist - y.dist)
                .slice(0, 5);

              const clearedIds = new Set(neighbors.map((n) => n.orb.id));
              neighbors.forEach((n) => spawnExplosion(n.orb.x, n.orb.y, n.orb.level, 16));
              g.orbs = g.orbs.filter((o) => !clearedIds.has(o.id));

              g.floatingTexts.push({
                x: mx,
                y: my,
                vy: -75,
                text: `${I18N[lang].supernova} +${supernovaBonus}`,
                color: '#FEF08A',
                alpha: 1,
                scale: 1.35,
                life: 0,
                maxLife: 1.45,
              });
            }
          }

          setOrbCount(g.orbs.length);
        }

        // Проверка красной пунктирной линии переполнения (2.5 секунды)
        let anyOrbOverLine = false;
        for (const orb of g.orbs) {
          // Учитываем только шары, которые уже были сброшены больше 0.65 сек назад
          if (orb.age > 0.65 && orb.y - orb.radius < OVERFLOW_LINE_Y) {
            anyOrbOverLine = true;
            break;
          }
        }

        if (anyOrbOverLine) {
          g.overflowTimer += dt;
          const tickIndex = Math.floor(g.overflowTimer * 2.5);
          if (tickIndex > g.lastTickSecond) {
            g.lastTickSecond = tickIndex;
            soundEngine.playDangerTick(Math.min(1, g.overflowTimer / OVERFLOW_LIMIT_SECONDS));
          }

          if (g.overflowTimer >= OVERFLOW_LIMIT_SECONDS) {
            g.isGameOver = true;
            setIsGameOver(true);
            soundEngine.playGameOver();
            window.PlatformSDK.gameplayStop();
          }
        } else {
          g.overflowTimer = Math.max(0, g.overflowTimer - dt * 2.2);
          if (g.overflowTimer === 0) g.lastTickSecond = 0;
        }

        // Обновление частиц
        for (let i = g.particles.length - 1; i >= 0; i--) {
          const p = g.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 360 * dt;
          p.alpha -= p.decay * dt;
          if (p.alpha <= 0) {
            g.particles.splice(i, 1);
          }
        }

        // Обновление ударных волн
        for (let i = g.shockwaves.length - 1; i >= 0; i--) {
          const sw = g.shockwaves[i];
          sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 12);
          sw.alpha -= dt * 2.3;
          if (sw.alpha <= 0) {
            g.shockwaves.splice(i, 1);
          }
        }

        // Обновление всплывающего текста очков и комбо
        for (let i = g.floatingTexts.length - 1; i >= 0; i--) {
          const ft = g.floatingTexts[i];
          ft.life += dt;
          ft.y += ft.vy * dt;
          ft.vy *= 0.94;
          ft.alpha = Math.max(0, 1 - Math.pow(ft.life / ft.maxLife, 1.8));
          if (ft.life >= ft.maxLife) {
            g.floatingTexts.splice(i, 1);
          }
        }
      }

      // ----------------------------------------------------------------------
      // ШАГ 2: РЕНДЕРИНГ СЦЕНЫ НА CANVAS С УЧЁТОМ DPR
      // ----------------------------------------------------------------------
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      // Фоновые звёзды глубокого космоса
      for (const star of g.stars) {
        const twinkle = 0.25 + 0.55 * Math.sin(timeSec * 1.6 + star.phase);
        ctx.fillStyle = `rgba(148, 163, 184, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(star.x * cssWidth, star.y * cssHeight, star.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Переходим в систему координат игрового стакана + тряска камеры (screen shake)
      const shakeX = g.shakeIntensity > 0 ? (Math.random() - 0.5) * g.shakeIntensity : 0;
      const shakeY = g.shakeIntensity > 0 ? (Math.random() - 0.5) * g.shakeIntensity : 0;

      ctx.save();
      ctx.translate(jarX + shakeX, jarY + shakeY);
      ctx.scale(scale, scale);

      // 1. Внутренняя подложка стакана (полупрозрачное космическое стекло)
      const jarBgGrad = ctx.createLinearGradient(0, 0, 0, JAR_HEIGHT);
      jarBgGrad.addColorStop(0, 'rgba(15, 23, 42, 0.35)');
      jarBgGrad.addColorStop(0.16, 'rgba(15, 23, 42, 0.68)');
      jarBgGrad.addColorStop(1, 'rgba(9, 14, 28, 0.88)');

      ctx.fillStyle = jarBgGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, JAR_WIDTH, JAR_HEIGHT, [10, 10, 22, 22]);
      ctx.fill();

      // Тонкая координатная сетка внутри стакана
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
      ctx.lineWidth = 1;
      for (let gx = 38; gx < JAR_WIDTH; gx += 38) {
        ctx.beginPath();
        ctx.moveTo(gx, OVERFLOW_LINE_Y);
        ctx.lineTo(gx, JAR_HEIGHT);
        ctx.stroke();
      }
      for (let gy = OVERFLOW_LINE_Y + 42; gy < JAR_HEIGHT; gy += 42) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(JAR_WIDTH, gy);
        ctx.stroke();
      }

      // 2. Пунктирная красная линия переполнения в верхней части стакана
      const isDangerActive = g.overflowTimer > 0.05;
      const linePulse = isDangerActive ? 0.55 + 0.45 * Math.sin(timeSec * 18) : 0.48;
      ctx.save();
      ctx.strokeStyle = isDangerActive
        ? `rgba(244, 63, 94, ${linePulse})`
        : 'rgba(244, 63, 94, 0.45)';
      ctx.lineWidth = isDangerActive ? 3 : 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(6, OVERFLOW_LINE_Y);
      ctx.lineTo(JAR_WIDTH - 6, OVERFLOW_LINE_Y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Если шар выше линии — рисуем мигающий таймер обратного отсчёта 2.5с
      if (isDangerActive) {
        const remaining = Math.max(0, OVERFLOW_LIMIT_SECONDS - g.overflowTimer).toFixed(1);
        const progress = Math.min(1, g.overflowTimer / OVERFLOW_LIMIT_SECONDS);

        // Полоса прогресса опасности вдоль линии
        ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
        ctx.fillRect(6, OVERFLOW_LINE_Y - 12, (JAR_WIDTH - 12) * progress, 24);

        // Плашка таймера
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.roundRect(JAR_WIDTH / 2 - 86, OVERFLOW_LINE_Y - 14, 172, 26, 8);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 12px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${I18N[lang].dangerWarning}: ${remaining}с`, JAR_WIDTH / 2, OVERFLOW_LINE_Y - 1);
      }
      ctx.restore();

      // 3. Прицельная лазерная линия и следующий сбрасываемый шар
      if (!g.isGameOver && !g.isBombMode && g.dropCooldown <= 0) {
        const currentSpec = ORB_LEVELS[g.currentOrbLevel];
        const aimX = Math.max(
          currentSpec.radius + 6,
          Math.min(JAR_WIDTH - currentSpec.radius - 6, g.aimX)
        );

        // Лазерный вертикальный луч прицела
        const laserGrad = ctx.createLinearGradient(aimX, DROP_SPAWN_Y, aimX, JAR_HEIGHT);
        laserGrad.addColorStop(0, currentSpec.colorCore);
        laserGrad.addColorStop(0.5, currentSpec.glowColor);
        laserGrad.addColorStop(1, 'rgba(56, 189, 248, 0.05)');

        ctx.save();
        ctx.strokeStyle = laserGrad;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(aimX, DROP_SPAWN_Y + currentSpec.radius);
        ctx.lineTo(aimX, JAR_HEIGHT - 6);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Текущий шар в каретке сброса
        drawCosmicOrb(ctx, aimX, DROP_SPAWN_Y, currentSpec.radius, g.currentOrbLevel, 0, timeSec);
      }

      // 4. Отрисовка всех шаров в стакане
      for (const orb of g.orbs) {
        const isOrbInDanger = orb.age > 0.65 && orb.y - orb.radius < OVERFLOW_LINE_Y;
        const isOrbBombTarget = g.isBombMode && (g.hoveredOrbId === orb.id || g.hoveredOrbId === null);
        drawCosmicOrb(
          ctx,
          orb.x,
          orb.y,
          orb.radius * orb.scale,
          orb.level,
          orb.angle,
          timeSec + orb.blinkPhase,
          isOrbInDanger,
          isOrbBombTarget
        );
      }

      // 5. Ударные волны слияний
      for (const sw of g.shockwaves) {
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.lineWidth = sw.lineWidth;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Вспышки частиц
      for (const p of g.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 7. Неоновые стенки и дно игрового стакана
      ctx.save();
      ctx.strokeStyle = g.isBombMode ? '#F43F5E' : '#38BDF8';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.shadowColor = g.isBombMode ? 'rgba(244, 63, 94, 0.7)' : 'rgba(56, 189, 248, 0.65)';
      ctx.shadowBlur = 14;

      ctx.beginPath();
      ctx.moveTo(2, OVERFLOW_LINE_Y - 12);
      ctx.lineTo(2, JAR_HEIGHT - 20);
      ctx.arcTo(2, JAR_HEIGHT - 2, 20, JAR_HEIGHT - 2, 18);
      ctx.lineTo(JAR_WIDTH - 20, JAR_HEIGHT - 2);
      ctx.arcTo(JAR_WIDTH - 2, JAR_HEIGHT - 2, JAR_WIDTH - 2, JAR_HEIGHT - 20, 18);
      ctx.lineTo(JAR_WIDTH - 2, OVERFLOW_LINE_Y - 12);
      ctx.stroke();
      ctx.restore();

      // 8. Всплывающий текст очков и комбо (+combo)
      for (const ft of g.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = ft.alpha;
        ctx.translate(ft.x, ft.y);
        ctx.scale(ft.scale, ft.scale);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.font = '800 20px system-ui, -apple-system, sans-serif';
        ctx.strokeStyle = 'rgba(7, 9, 19, 0.85)';
        ctx.lineWidth = 4;
        ctx.strokeText(ft.text, 0, 0);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, 0, 0);

        if (ft.subText) {
          ctx.font = '800 13px system-ui, -apple-system, sans-serif';
          ctx.strokeText(ft.subText, 0, -20);
          ctx.fillStyle = '#FACC15';
          ctx.fillText(ft.subText, 0, -20);
        }
        ctx.restore();
      }

      // 9. ЗАЦЕП В ПЕРВЫЕ 5 СЕКУНД: Полупрозрачная иконка руки-подсказки влево-вправо
      if (g.tutorialAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = g.tutorialAlpha * 0.92;
        const handX = g.aimX;
        const handY = OVERFLOW_LINE_Y + 62;

        // Горизонтальная направляющая со стрелками влево-вправо
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(JAR_WIDTH * 0.2, handY);
        ctx.lineTo(JAR_WIDTH * 0.8, handY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Стрелки на концах
        ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.beginPath();
        ctx.moveTo(JAR_WIDTH * 0.18, handY);
        ctx.lineTo(JAR_WIDTH * 0.22, handY - 6);
        ctx.lineTo(JAR_WIDTH * 0.22, handY + 6);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(JAR_WIDTH * 0.82, handY);
        ctx.lineTo(JAR_WIDTH * 0.78, handY - 6);
        ctx.lineTo(JAR_WIDTH * 0.78, handY + 6);
        ctx.closePath();
        ctx.fill();

        // Пульсирующий кружок касания и векторная иконка руки
        const ripple = 14 + Math.sin(timeSec * 5) * 4;
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(handX, handY - 12, ripple, 0, Math.PI * 2);
        ctx.stroke();

        // Рисуем аккуратную светящуюся кисть руки на Canvas
        ctx.save();
        ctx.translate(handX, handY);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 2;

        // Указательный палец и ладонь
        ctx.beginPath();
        ctx.roundRect(-5, -16, 10, 22, 5);
        ctx.roundRect(-11, -3, 24, 22, 8);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Подпись подсказки
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(JAR_WIDTH / 2 - 148, handY + 28, 296, 28, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#E0F2FE';
        ctx.font = '600 12px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(I18N[lang].tutorialHint, JAR_WIDTH / 2, handY + 42);

        ctx.restore();
      }

      ctx.restore(); // Конец координат стакана
      ctx.restore(); // Конец масштаба DPR
    };

    animationFrameId = requestAnimationFrame(updatePhysicsAndRender);
    return () => cancelAnimationFrame(animationFrameId);
  }, [addScore, lang, spawnExplosion]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070913] text-slate-100 flex flex-col justify-between select-none touch-none">
      {/* ВЕРХНЯЯ ПАНЕЛЬ HUD: Счёт, Рекорд, Следующий шар, Язык и Звук */}
      <header className="relative z-20 w-full max-w-2xl mx-auto px-3 pt-2.5 pb-1 flex items-center justify-between gap-2 shrink-0">
        {/* Блок Счёта и Рекорда */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="bg-slate-900/90 border border-sky-500/30 rounded-xl px-3 py-1.5 min-w-[92px] sm:min-w-[110px] shadow-sm">
            <div className="text-[10px] font-bold tracking-wider text-sky-400 uppercase">
              {t.score}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-white tabular-nums leading-tight">
              {score}
            </div>
          </div>

          <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl px-3 py-1.5 min-w-[92px] sm:min-w-[110px] shadow-sm">
            <div className="text-[10px] font-bold tracking-wider text-amber-400 uppercase">
              {t.best}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-amber-300 tabular-nums leading-tight">
              {bestScore}
            </div>
          </div>
        </div>

        {/* Предпросмотр следующего шара + Кнопки Языка и Звука */}
        <div className="flex items-center gap-2">
          <div className="bg-slate-900/90 border border-slate-700/80 rounded-xl px-2.5 py-1 flex items-center gap-2 shadow-sm">
            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              {t.next}
            </span>
            <canvas
              ref={nextPreviewCanvasRef}
              className="w-9 h-9 sm:w-10 sm:h-10 shrink-0"
            />
          </div>

          {/* Переключатель RU / EN */}
          <button
            type="button"
            onClick={() =>
              setLang((prev) => {
                const next = prev === 'RU' ? 'EN' : 'RU';
                document.documentElement.lang = next.toLowerCase();
                return next;
              })
            }
            className="h-11 px-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-sky-400/60 text-xs font-bold text-slate-200 transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
            title="RU / EN"
          >
            {lang}
          </button>

          {/* Кнопка включения/выключения звука */}
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? t.soundOff : t.soundOn}
            className={`h-11 px-3 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
              isMuted
                ? 'bg-rose-950/70 border-rose-500/50 text-rose-300'
                : 'bg-slate-900/90 border-sky-500/40 text-sky-300 hover:border-sky-400'
            }`}
          >
            {isMuted ? (
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M22 9l-6 6M16 9l6 6" />
              </svg>
            ) : (
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14" />
              </svg>
            )}
            <span className="hidden sm:inline">{isMuted ? t.soundOff : t.soundOn}</span>
          </button>
        </div>
      </header>

      {/* БАННЕР РЕЖИМА ПРИЦЕЛА «БОМБЫ» (появляется при активации бустера Бомба) */}
      {isBombMode && (
        <div className="relative z-30 mx-auto my-1 px-4 py-1.5 rounded-xl bg-rose-600/95 border border-rose-300 text-white text-xs sm:text-sm font-bold flex items-center gap-3 shadow-lg">
          <span>{t.bombAimingBanner}</span>
          <button
            type="button"
            onClick={() => {
              gameRef.current.isBombMode = false;
              setIsBombMode(false);
            }}
            className="px-2.5 py-0.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 text-rose-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {t.cancelBtn}
          </button>
        </div>
      )}

      {/* ЦЕНТРАЛЬНАЯ ИГРОВАЯ ОБЛАСТЬ: ИГРОВОЙ СТАКАН НА HTML5 CANVAS */}
      <main className="relative flex-1 w-full min-h-0 flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`w-full h-full block ${isBombMode ? 'cursor-crosshair' : 'cursor-pointer'}`}
        />
      </main>

      {/* НИЖНЯЯ ПАНЕЛЬ: ШКАЛА ЭВОЛЮЦИИ 1..11 И 2 КРУПНЫЕ КНОПКИ БУСТЕРОВ ЗА РЕКЛАМУ */}
      <footer className="relative z-20 w-full max-w-2xl mx-auto px-3 pb-3 pt-1 flex flex-col gap-2 shrink-0">
        {/* Наглядная шкала эволюции всех 11 уровней */}
        <div className="bg-slate-900/85 border border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider hidden sm:inline mr-1 whitespace-nowrap">
            {t.evolution}
          </span>
          <div className="flex items-center justify-between w-full sm:w-auto sm:flex-1 gap-0.5">
            {ORB_LEVELS.map((spec, idx) => (
              <div
                key={spec.level}
                className="flex flex-col items-center justify-center"
                title={`${idx + 1}. ${lang === 'RU' ? spec.nameRu : spec.nameEn}`}
              >
                <canvas
                  ref={(el) => {
                    evoCanvasRefs.current[idx] = el;
                  }}
                  className="w-6 h-6 sm:w-7 sm:h-7"
                />
              </div>
            ))}
          </div>
        </div>

        {/* 2 крупные аккуратные кнопки бустеров со счётчиком зарядов или значком рекламы */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          {/* Бустер 1: «Встряхнуть» (5 зарядов за рекламу) */}
          <button
            type="button"
            onClick={handleBoosterShake}
            disabled={orbCount === 0}
            className="h-12 sm:h-13 px-3 sm:px-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-45 disabled:pointer-events-none border border-emerald-300/40 text-white font-bold flex items-center justify-between gap-1.5 shadow-md transition-transform active:scale-95 cursor-pointer"
          >
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <svg className="w-5 h-5 shrink-0 text-emerald-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2 12h4l3-8 4 16 3-8h6" />
              </svg>
              <span className="text-sm sm:text-base truncate whitespace-nowrap">{t.shakeBtn}</span>
            </div>

            {shakeCharges > 0 ? (
              <span className="flex items-center justify-center bg-emerald-950/60 border border-emerald-200/40 px-2.5 py-1 rounded-lg text-xs font-extrabold text-emerald-100 tabular-nums whitespace-nowrap shrink-0">
                ×{shakeCharges}
              </span>
            ) : (
              <span className="flex items-center gap-1 bg-black/30 px-2 py-1 rounded-lg text-[11px] font-semibold text-emerald-100 whitespace-nowrap shrink-0">
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M4 5a2 2 0 00-2 2v10a2 2 0 002 2h11a2 2 0 002-2v-3.5l4 3v-9l-4 3V7a2 2 0 00-2-2H4z" />
                </svg>
                <span className="tabular-nums">+5</span>
                <span className="hidden min-[400px]:inline">· {t.adBadge}</span>
              </span>
            )}
          </button>

          {/* Бустер 2: «Бомба» (2 заряда за рекламу) */}
          <button
            type="button"
            onClick={handleBoosterBomb}
            disabled={orbCount === 0 && !isBombMode}
            className={`h-12 sm:h-13 px-3 sm:px-3.5 rounded-xl border text-white font-bold flex items-center justify-between gap-1.5 shadow-md transition-transform active:scale-95 disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${
              isBombMode
                ? 'bg-rose-600 border-rose-200 ring-2 ring-rose-400'
                : 'bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 border-amber-300/40'
            }`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <svg className="w-5 h-5 shrink-0 text-amber-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="13" r="7" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 8l3-3m0 0l2 1m-2-1l-1-2" />
              </svg>
              <span className="text-sm sm:text-base truncate whitespace-nowrap">{t.bombBtn}</span>
            </div>

            {bombCharges > 0 ? (
              <span className="flex items-center justify-center bg-rose-950/60 border border-amber-200/40 px-2.5 py-1 rounded-lg text-xs font-extrabold text-amber-100 tabular-nums whitespace-nowrap shrink-0">
                ×{bombCharges}
              </span>
            ) : (
              <span className="flex items-center gap-1 bg-black/30 px-2 py-1 rounded-lg text-[11px] font-semibold text-amber-100 whitespace-nowrap shrink-0">
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M4 5a2 2 0 00-2 2v10a2 2 0 002 2h11a2 2 0 002-2v-3.5l4 3v-9l-4 3V7a2 2 0 00-2-2H4z" />
                </svg>
                <span className="tabular-nums">+2</span>
                <span className="hidden min-[400px]:inline">· {t.adBadge}</span>
              </span>
            )}
          </button>
        </div>
      </footer>

      {/* МОДАЛЬНОЕ ОКНО GAME OVER С ГЛАВНОЙ КНОПКОЙ «ВТОРОЙ ШАНС (ЗА РЕКЛАМУ)» И КНОПКОЙ «ЗАНОВО» */}
      {isGameOver && (
        <div className="fixed inset-0 z-40 bg-slate-950/85 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-sky-500/40 rounded-2xl p-6 shadow-2xl flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400 mb-3">
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
            </div>

            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              {t.gameOverTitle}
            </h2>
            <p className="text-sm text-slate-400 mt-1 mb-5">
              {t.gameOverSubtitle}
            </p>

            {/* Табло результатов */}
            <div className="w-full grid grid-cols-2 gap-3 mb-6">
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
                <div className="text-xs font-bold text-slate-400 uppercase">{t.finalScore}</div>
                <div className="text-2xl font-extrabold text-white tabular-nums mt-0.5">{score}</div>
              </div>
              <div className="bg-slate-950/80 border border-amber-500/30 rounded-xl p-3">
                <div className="text-xs font-bold text-amber-400 uppercase">
                  {score >= bestScore && score > 0 ? t.newRecord : t.bestScore}
                </div>
                <div className="text-2xl font-extrabold text-amber-300 tabular-nums mt-0.5">{bestScore}</div>
              </div>
            </div>

            {/* ГЛАВНАЯ КНОПКА: «Второй шанс (За рекламу)» */}
            <button
              type="button"
              onClick={handleSecondChance}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-base flex items-center justify-center gap-2.5 shadow-lg transition-transform active:scale-95 cursor-pointer"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M4 5a2 2 0 00-2 2v10a2 2 0 002 2h11a2 2 0 002-2v-3.5l4 3v-9l-4 3V7a2 2 0 00-2-2H4z" />
              </svg>
              <span className="whitespace-nowrap">{t.secondChanceBtn}</span>
            </button>
            <span className="text-xs text-slate-400 mt-1.5 mb-4">
              {t.secondChanceSub}
            </span>

            {/* ВТОРАЯ КНОПКА ПОД НЕЙ: «Заново» */}
            <button
              type="button"
              onClick={handleRestartGame}
              className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-sm transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
            >
              {t.restartBtn}
            </button>
          </div>
        </div>
      )}

      {/* ВСПЛЫВАЮЩЕЕ УВЕДОМЛЕНИЕ ПРИ НЕДОСТУПНОСТИ РЕКЛАМЫ ВК */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900/95 border border-rose-500/60 text-rose-100 text-xs sm:text-sm font-bold shadow-xl flex items-center gap-2.5 max-w-[92vw]">
          <svg className="w-4 h-4 text-rose-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <circle cx="12" cy="12" r="10" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01" />
          </svg>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ИНДИКАТОР ЗАГРУЗКИ РЕКЛАМЫ ВК ИЛИ СИМУЛЯЦИИ ВНЕ ВК */}
      {adOverlayType && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 flex flex-col items-center justify-center p-4 text-center">
          <div className="w-12 h-12 rounded-full border-4 border-sky-400 border-t-transparent animate-spin mb-3" />
          <div className="text-sm font-bold text-sky-300">
            {adOverlayType === 'vk_loading'
              ? t.adVkLoading
              : adOverlayType === 'rewarded'
                ? t.adSimRewarded
                : t.adSimInterstitial}
          </div>
        </div>
      )}
    </div>
  );
}
