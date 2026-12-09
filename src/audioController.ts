export type SoundKey =
  | 'drop'
  | 'bounce'
  | 'supernova'
  | 'shake'
  | 'bomb'
  | 'danger'
  | 'gameover'
  | 'ui_click'
  | 'combo'
  | 'unlock'
  | 'merge_0'
  | 'merge_1'
  | 'merge_2'
  | 'merge_3'
  | 'merge_4'
  | 'merge_5'
  | 'merge_6'
  | 'merge_7'
  | 'merge_8'
  | 'merge_9'
  | 'merge_10';

const SOUND_PATHS: Record<SoundKey, string> = {
  drop: './audio/drop.mp3',
  bounce: './audio/bounce.mp3',
  supernova: './audio/supernova.mp3',
  shake: './audio/shake.mp3',
  bomb: './audio/bomb.mp3',
  danger: './audio/danger.mp3',
  gameover: './audio/gameover.mp3',
  ui_click: './audio/ui_click.mp3',
  combo: './audio/combo.mp3',
  unlock: './audio/unlock.mp3',
  merge_0: './audio/merge_0.mp3',
  merge_1: './audio/merge_1.mp3',
  merge_2: './audio/merge_2.mp3',
  merge_3: './audio/merge_3.mp3',
  merge_4: './audio/merge_4.mp3',
  merge_5: './audio/merge_5.mp3',
  merge_6: './audio/merge_6.mp3',
  merge_7: './audio/merge_7.mp3',
  merge_8: './audio/merge_8.mp3',
  merge_9: './audio/merge_9.mp3',
  merge_10: './audio/merge_10.mp3',
};

const AMBIENT_PATH = './audio/ambient.mp3';
const AMBIENT_GAIN = 0.24;

const POOL_SIZE: Partial<Record<SoundKey, number>> = {
  drop: 3,
  bounce: 3,
  merge_0: 3,
  merge_1: 3,
  merge_2: 3,
  merge_3: 2,
  merge_4: 2,
  merge_5: 2,
  merge_6: 2,
  merge_7: 2,
  merge_8: 1,
  merge_9: 1,
  merge_10: 1,
  combo: 2,
  unlock: 1,
  ui_click: 2,
  bomb: 2,
  danger: 2,
};

const COOLDOWN_MS: Partial<Record<SoundKey, number>> = {
  bounce: 95,
  drop: 75,
  danger: 350,
  ui_click: 45,
  combo: 220,
  unlock: 350,
};

interface SoundChannel {
  elements: HTMLAudioElement[];
  cursor: number;
  failed: boolean;
  lastPlayedAt: number;
}

class FileAudioController {
  private channels: Partial<Record<SoundKey, SoundChannel>> = {};
  private ambientEl: HTMLAudioElement | null = null;
  private ambientFailed = false;
  private ambientUnlocked = false;
  private preloaded = false;
  private volume = 0.8;
  private userMuted = false;
  private platformAudioEnabled = true;
  private isPaused = false;
  private isAdMuted = false;

  public async preload(): Promise<void> {
    if (this.preloaded || typeof Audio === 'undefined') return;
    this.preloaded = true;

    // Предзагрузка фонового космического эмбиента
    try {
      const amb = new Audio();
      amb.preload = 'auto';
      amb.loop = true;
      amb.src = AMBIENT_PATH;
      amb.volume = Math.max(0, Math.min(1, this.volume * AMBIENT_GAIN));
      amb.muted = this.isEffectivelyMuted();
      amb.addEventListener(
        'error',
        () => {
          this.ambientFailed = true;
        },
        { once: true }
      );
      this.ambientEl = amb;
    } catch {
      this.ambientFailed = true;
    }

    const keys = Object.keys(SOUND_PATHS) as SoundKey[];
    const loadPromises = keys.map((key) => {
      const count = POOL_SIZE[key] || 1;
      const elements: HTMLAudioElement[] = [];
      const channel: SoundChannel = { elements, cursor: 0, failed: false, lastPlayedAt: 0 };
      this.channels[key] = channel;

      let resolveReady!: () => void;
      let settled = false;
      const readyPromise = new Promise<void>((resolve) => {
        resolveReady = resolve;
      });
      const finish = () => {
        if (!settled) {
          settled = true;
          resolveReady();
        }
      };

      for (let i = 0; i < count; i++) {
        try {
          const audio = new Audio();
          audio.preload = 'auto';
          audio.src = SOUND_PATHS[key];
          audio.volume = this.volume;
          audio.muted = this.isEffectivelyMuted();

          audio.addEventListener('canplaythrough', finish, { once: true });
          audio.addEventListener(
            'error',
            () => {
              channel.failed = true;
              finish();
            },
            { once: true }
          );
          elements.push(audio);
        } catch {
          channel.failed = true;
          finish();
        }
      }

      // Не блокируем старт игры дольше 400 мс
      return Promise.race([readyPromise, new Promise<void>((r) => setTimeout(r, 400))]);
    });

    await Promise.all(loadPromises);
  }

  public isEffectivelyMuted(): boolean {
    return this.userMuted || !this.platformAudioEnabled || this.isPaused || this.isAdMuted || this.volume <= 0;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(nextVolume: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(nextVolume) ? nextVolume : 0.8));
    this.volume = clamped;
    this.syncAllElements();
  }

  public getUserMuted(): boolean {
    return this.userMuted;
  }

  public setUserMuted(muted: boolean): void {
    this.userMuted = Boolean(muted);
    this.syncAllElements();
  }

  public setPlatformAudioEnabled(enabled: boolean): void {
    this.platformAudioEnabled = Boolean(enabled);
    this.syncAllElements();
  }

  public setPaused(paused: boolean): void {
    this.isPaused = Boolean(paused);
    this.syncAllElements();
  }

  public setAdMuted(muted: boolean): void {
    this.isAdMuted = Boolean(muted);
    this.syncAllElements();
  }

  public unlockAmbient(): void {
    this.ambientUnlocked = true;
    this.syncAmbientState();
  }

  public stopAll(): void {
    if (this.ambientEl && !this.ambientEl.paused) {
      try {
        this.ambientEl.pause();
      } catch {
        // fallback
      }
    }

    const keys = Object.keys(this.channels) as SoundKey[];
    for (const key of keys) {
      const ch = this.channels[key];
      if (!ch) continue;
      for (const el of ch.elements) {
        try {
          el.pause();
          el.currentTime = 0;
        } catch {
          // Безопасный fallback
        }
      }
    }
  }

  private syncAmbientState(): void {
    const amb = this.ambientEl;
    if (!amb || this.ambientFailed) return;

    const muted = this.isEffectivelyMuted();
    try {
      amb.volume = Math.max(0, Math.min(1, this.volume * AMBIENT_GAIN));
      amb.muted = muted;

      if (muted) {
        if (!amb.paused) {
          amb.pause();
        }
      } else if (this.ambientUnlocked && amb.paused) {
        const p = amb.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // Игнорируем ограничения автоплея до первого взаимодействия
          });
        }
      }
    } catch {
      // Безопасный fallback
    }
  }

  private syncAllElements(): void {
    this.syncAmbientState();

    const muted = this.isEffectivelyMuted();
    const keys = Object.keys(this.channels) as SoundKey[];
    for (const key of keys) {
      const ch = this.channels[key];
      if (!ch) continue;
      for (const el of ch.elements) {
        try {
          el.volume = this.volume;
          el.muted = muted;
          if (muted && !el.paused) {
            el.pause();
            el.currentTime = 0;
          }
        } catch {
          // Безопасный fallback
        }
      }
    }
  }

  public play(key: SoundKey, gainMultiplier = 1, playbackRate = 1): void {
    if (this.isEffectivelyMuted()) return;
    if (!this.preloaded) {
      void this.preload();
    }

    const channel = this.channels[key];
    if (!channel || channel.failed || channel.elements.length === 0) return;

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const minInterval = COOLDOWN_MS[key] ?? 40;
    if (nowMs - channel.lastPlayedAt < minInterval) {
      return;
    }
    channel.lastPlayedAt = nowMs;

    const el = channel.elements[channel.cursor % channel.elements.length];
    channel.cursor = (channel.cursor + 1) % channel.elements.length;

    try {
      el.muted = false;
      el.volume = Math.max(0, Math.min(1, this.volume * gainMultiplier));
      const clampedRate = Math.max(0.85, Math.min(1.25, playbackRate));
      if ('preservesPitch' in el) {
        (el as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = false;
      }
      el.playbackRate = clampedRate;
      el.currentTime = 0;

      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Безопасное игнорирование автоплей-ограничений или отсутствующего файла
        });
      }
    } catch {
      // Безопасный fallback при отсутствии файла
    }
  }

  /** Мелодичное слияние: нота пентатоники по уровню шара + мягкий подъём при комбо */
  public playMerge(level: number, combo: number): void {
    const clampedLvl = Math.min(10, Math.max(0, level));
    const key = `merge_${clampedLvl}` as SoundKey;
    const comboRate = 1 + Math.min(4, Math.max(0, combo - 1)) * 0.03;
    this.play(key, 0.78, comboRate);

    if (combo >= 3) {
      this.play('combo', 0.42, 1 + Math.min(3, combo - 3) * 0.04);
    }
  }
}

export const audioController = new FileAudioController();
