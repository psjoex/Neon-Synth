import React, { useCallback, useEffect, useRef, useState } from 'react';
import emblemCrestUrl from './assets/images/crest.jpg';
import { drawFacetedGem, GEM_TIERS } from './gems';
import { soundEngine } from './soundEngine';
import { GameMode, LangCode, SavedProfile, vkPlatform } from './vkPlatform';

type GameScreenState = 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'VICTORY';

interface CraftingOrder {
  id: number;
  kind: 'merge_tier' | 'combo_chain';
  targetLevel: number;
  targetCount: number;
  progress: number;
  bonusPoints: number;
  surgeGain: number;
}

interface GemBody {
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
  isGilded: boolean;
  mergedFlag: boolean;
}

interface ShardParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  color: string;
  alpha: number;
  decay: number;
}

interface RippleWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
}

interface FloatingBadge {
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

interface WindParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  thickness: number;
  alpha: number;
  color: string;
  waveOffset: number;
}

interface FinaleAnimationState {
  active: boolean;
  elapsed: number;
  duration: number;
  originX: number;
  originY: number;
  gemA: { x: number; y: number; angle: number };
  gemB: { x: number; y: number; angle: number };
}

const BASE_CRUCIBLE_W = 412;
const BASE_CRUCIBLE_H = 612;
const COSMIC_CRUCIBLE_W = 580;
const COSMIC_CRUCIBLE_H = 540;
const OVERFLOW_Y = 92;
const RAIL_Y = 44;
const OVERFLOW_SECONDS = 2.8;
const TIDE_INTERVAL_DROPS = 10;
const TIDE_DURATION_SEC = 4.5;

const STARFIELD_SEEDS = Array.from({ length: 76 }, (_, i) => ({
  nx: ((i * 73 + 19) % 100) / 100,
  ny: ((i * 41 + 37) % 100) / 100,
  size: 0.9 + (i % 4) * 0.65,
  phase: i * 0.77,
  speed: 1.4 + (i % 5) * 0.55,
  color: i % 5 === 0 ? '#FDE047' : i % 3 === 0 ? '#67E8F9' : '#FFFFFF',
}));

const TEXTS: Record<
  LangCode,
  {
    gameTitle: string;
    subtitle: string;
    modeClassicTitle: string;
    modeClassicDesc: string;
    modeTideTitle: string;
    modeTideDesc: string;
    playBtn: string;
    resumeBtn: string;
    atlasBtn: string;
    atlasTitle: string;
    atlasSubtitle: string;
    closeBtn: string;
    score: string;
    best: string;
    next: string;
    hold: string;
    orderLabel: string;
    surgeLabel: string;
    surgeReady: string;
    scaleLabel: string;
    shakeBtn: string;
    chiselBtn: string;
    adShort: string;
    chiselBanner: string;
    cancelBtn: string;
    dangerLabel: string;
    pauseTitle: string;
    menuBtn: string;
    restartBtn: string;
    gameOverTitle: string;
    gameOverSub: string;
    finalScore: string;
    newRecord: string;
    secondChanceBtn: string;
    secondChanceSub: string;
    combo: string;
    imperialBanner: string;
    orderDone: string;
    shakeUsed: string;
    shakeGranted: string;
    chiselGranted: string;
    secondChanceUsed: string;
    tideLeft: string;
    tideRight: string;
    tideSoon: string;
    tutorialHint: string;
    adSimInterstitial: string;
    adSimRewarded: string;
    adUnavailable: string;
    soundOn: string;
    soundOff: string;
    discovered: string;
    lockedGem: string;
    statsOrders: string;
    statsMerges: string;
    orderMerge: string;
    orderCombo: string;
    pauseBtn: string;
    controlsHint: string;
    supernovaStage1Banner: string;
    supernovaStage1StormBanner: string;
    supernovaFinaleBanner: string;
    supernovaFinaleStormBanner: string;
    victoryBadge: string;
    victoryTitle: string;
    victoryStormTitle: string;
    victorySub: string;
    victoryStormSub: string;
    victoryRankLabel: string;
    victoryRankValue: string;
    victoryRankStormValue: string;
    victoryMerges: string;
    howToBtn: string;
    howToTitle: string;
    howToSteps: Array<{ title: string; desc: string }>;
  }
> = {
  RU: {
    gameTitle: 'Самоцветный Космос',
    subtitle: 'Добрая головоломка слияния с живыми камушками, целями и звёздной сверхновой',
    modeClassicTitle: 'Солнечный мир',
    modeClassicDesc: 'Уютное слияние с целями этапа, резервом и звёздной сверхновой',
    modeTideTitle: 'Космический шторм',
    modeTideDesc: 'Сияющая туманность с солнечным ветром: каждые 10 шаров налетает звёздный шторм и меняет притяжение',
    playBtn: 'Играть',
    resumeBtn: 'Продолжить',
    atlasBtn: 'Коллекция камней',
    atlasTitle: 'Коллекция самоцветов',
    atlasSubtitle: 'Познакомьтесь со всеми 11 весёлыми камушками',
    closeBtn: 'Закрыть',
    score: 'Счёт',
    best: 'Рекорд',
    next: 'След.',
    hold: 'Резерв',
    orderLabel: 'Цель этапа',
    surgeLabel: 'Искорка',
    surgeReady: 'Золотой камень!',
    scaleLabel: 'Все самоцветы',
    shakeBtn: 'Встряхнуть',
    chiselBtn: 'Кирка',
    adShort: 'Реклама',
    chiselBanner: 'Нажмите на любой камушек, чтобы убрать его',
    cancelBtn: 'Отмена',
    dangerLabel: 'Край баночки',
    pauseTitle: 'Пауза',
    menuBtn: 'В меню',
    restartBtn: 'Заново',
    gameOverTitle: 'Баночка полна!',
    gameOverSub: 'Весёлые камушки добрались до самого края',
    finalScore: 'Ваш счёт',
    newRecord: 'Новый рекорд!',
    secondChanceBtn: 'Второй шанс (За рекламу)',
    secondChanceSub: 'Освободит верх баночки (40%) и продолжит игру',
    combo: 'Комбо',
    imperialBanner: 'СУПЕР-АЛМАЗ!',
    orderDone: 'Цель достигнута!',
    shakeUsed: 'Прыг-скок!',
    shakeGranted: '+7 Встряхиваний!',
    chiselGranted: '+3 Кирки!',
    secondChanceUsed: 'Место расчищено!',
    tideLeft: '← Шторм влево',
    tideRight: 'Шторм вправо →',
    tideSoon: 'До шторма',
    tutorialHint: 'Ведите пальцем или мышкой и отпустите камушек',
    adSimInterstitial: 'Короткая рекламная пауза...',
    adSimRewarded: 'Просмотр видео за бонус...',
    adUnavailable: 'Реклама сейчас недоступна, попробуйте позже',
    soundOn: 'Звук',
    soundOff: 'Тишина',
    discovered: 'Открыто',
    lockedGem: 'Ещё не найден',
    statsOrders: 'Цели',
    statsMerges: 'Слияния',
    orderMerge: 'Собрать',
    orderCombo: 'Комбо-серия',
    pauseBtn: 'Пауза',
    controlsHint: 'Пробел — резерв · Стрелки или касание — бросок',
    supernovaStage1Banner: 'СВЕРХНОВАЯ! Звёздный космос!',
    supernovaStage1StormBanner: 'ГИПЕР-ШТОРМ! Пульсар-Арена!',
    supernovaFinaleBanner: 'СВЕРХНОВАЯ ВСЕЙ ВСЕЛЕННОЙ!',
    supernovaFinaleStormBanner: 'ГАЛАКТИЧЕСКИЙ ШТОРМ ВСЕЛЕННОЙ!',
    victoryBadge: 'ПОБЕДА ВСЕЛЕННОЙ',
    victoryTitle: 'Повелитель Сверхновой!',
    victoryStormTitle: 'Покоритель Космического Шторма!',
    victorySub: 'Вы соединили Звёздные Алмазы с короной и зажгли новую Вселенную!',
    victoryStormSub: 'Вы обуздали солнечный ветер и пробудили сияющую Туманность Пульсаров!',
    victoryRankLabel: 'Итоговый рейтинг',
    victoryRankValue: 'Легенда Космоса · S+',
    victoryRankStormValue: 'Повелитель Галактик · S+',
    victoryMerges: 'Слияний за игру',
    howToBtn: 'Правила',
    howToTitle: 'Как играть',
    howToSteps: [
      {
        title: '1. Соединяй одинаковые самоцветы',
        desc: 'Бросай камушки в баночку: одинаковые пары сливаются в более редкий самоцвет (от I до XI).',
      },
      {
        title: '2. Используй Резерв и Искорку ×2',
        desc: 'Откладывай камушек в «Резерв» (кнопка или Пробел). Выполняй цели этапа, чтобы зарядить Золотой камень ×2!',
      },
      {
        title: '3. Сверхновая в два этапа',
        desc: 'Собери два Алмаза XI — арена перевернётся в звёздный Космос. Повтори слияние для финала Вселенной!',
      },
      {
        title: '4. Режим «Космический шторм»',
        desc: 'Каждые 10 бросков налетает солнечный ветер и меняет направление притяжения — строй устойчивые цепочки!',
      },
    ],
  },
  EN: {
    gameTitle: 'Starlight Gems',
    subtitle: 'Friendly crystal merge puzzle with lively gems, goals & supernova',
    modeClassicTitle: 'Sunny Realm',
    modeClassicDesc: 'Cozy synthesis with stage goals, hold pocket & cosmic supernova',
    modeTideTitle: 'Cosmic Storm',
    modeTideDesc: 'Bioluminescent aurora space: every 10 drops a solar wind storm erupts and shifts gravity!',
    playBtn: 'Play',
    resumeBtn: 'Resume',
    atlasBtn: 'Gem Collection',
    atlasTitle: 'Gemstone Collection',
    atlasSubtitle: 'Meet all 11 cheerful gem friends in the jar',
    closeBtn: 'Close',
    score: 'Score',
    best: 'Best',
    next: 'Next',
    hold: 'Hold',
    orderLabel: 'Stage Goal',
    surgeLabel: 'Spark',
    surgeReady: 'Golden Gem!',
    scaleLabel: 'Gem Friends',
    shakeBtn: 'Shake',
    chiselBtn: 'Chisel',
    adShort: 'Ad',
    chiselBanner: 'Tap any gem inside the jar to clear it cleanly',
    cancelBtn: 'Cancel',
    dangerLabel: 'Near Top',
    pauseTitle: 'Paused',
    menuBtn: 'Main Menu',
    restartBtn: 'Play Again',
    gameOverTitle: 'Jar Is Full!',
    gameOverSub: 'The gem friends reached the upper rim',
    finalScore: 'Final Score',
    newRecord: 'New Record!',
    secondChanceBtn: 'Second Chance (Watch Ad)',
    secondChanceSub: 'Clears the top 40% of gems and keeps playing',
    combo: 'Combo',
    imperialBanner: 'ROYAL DIAMOND!',
    orderDone: 'Goal Reached!',
    shakeUsed: 'Bounce Time!',
    shakeGranted: '+7 Shakes!',
    chiselGranted: '+3 Chisels!',
    secondChanceUsed: 'Space cleared!',
    tideLeft: '← Solar Wind',
    tideRight: 'Solar Wind →',
    tideSoon: 'Next Storm',
    tutorialHint: 'Drag across the jar and release to drop your gem',
    adSimInterstitial: 'Loading short break...',
    adSimRewarded: 'Playing rewarded video...',
    adUnavailable: 'Ad is currently unavailable, please try later',
    soundOn: 'Sound',
    soundOff: 'Muted',
    discovered: 'Found',
    lockedGem: 'Not discovered yet',
    statsOrders: 'Goals',
    statsMerges: 'Merges',
    orderMerge: 'Craft',
    orderCombo: 'Combo Chain',
    pauseBtn: 'Pause',
    controlsHint: 'Space: Hold Swap · Arrows or Touch: Aim & Drop',
    supernovaStage1Banner: 'SUPERNOVA! Cosmic Arena!',
    supernovaStage1StormBanner: 'HYPER-STORM! Pulsar Arena!',
    supernovaFinaleBanner: 'UNIVERSE SUPERNOVA!',
    supernovaFinaleStormBanner: 'GALACTIC AURORA SUPERNOVA!',
    victoryBadge: 'UNIVERSE VICTORY',
    victoryTitle: 'Master of the Supernova!',
    victoryStormTitle: 'Sovereign of the Cosmic Storm!',
    victorySub: 'You united the Starry Crown Diamonds and ignited a brand new Universe!',
    victoryStormSub: 'You mastered the solar winds and awakened the radiant Aurora Pulsar Nebula!',
    victoryRankLabel: 'Cosmic Rank',
    victoryRankValue: 'Galaxy Legend · S+',
    victoryRankStormValue: 'Aurora Sovereign · S+',
    victoryMerges: 'Merges Made',
    howToBtn: 'Rules',
    howToTitle: 'How to Play',
    howToSteps: [
      {
        title: '1. Merge Matching Gems',
        desc: 'Aim and drop crystal friends into the jar. Identical gems merge up the 11-tier chain (I to XI).',
      },
      {
        title: '2. Hold Pocket & Golden Spark ×2',
        desc: 'Save any piece in Hold (button or Space). Reach Stage Goals to charge a ×2 Golden Gem!',
      },
      {
        title: '3. Two-Stage Supernova',
        desc: 'Unite two Crown Diamonds (XI) to expand into Starlight Space, then merge again for the Universe Finale!',
      },
      {
        title: '4. Cosmic Storm Mode',
        desc: 'Every 10 drops a solar wind storm erupts and shifts gravity — plan angled cascades!',
      },
    ],
  },
};

function createOrder(completedCount: number, unlockedMax: number, id: number): CraftingOrder {
  const tierIndex = completedCount % 4;
  if (tierIndex === 2) {
    const chainTarget = completedCount >= 4 ? 3 : 2;
    return {
      id,
      kind: 'combo_chain',
      targetLevel: 0,
      targetCount: chainTarget,
      progress: 0,
      bonusPoints: chainTarget * 180,
      surgeGain: 50,
    };
  }

  const maxCap = Math.min(7, Math.max(2, unlockedMax));
  const minLvl = Math.min(4, 1 + Math.floor(completedCount / 3));
  const targetLevel = Math.min(maxCap, minLvl + (completedCount % 3));
  const targetCount = targetLevel <= 3 ? 2 : 1;

  return {
    id,
    kind: 'merge_tier',
    targetLevel,
    targetCount,
    progress: 0,
    bonusPoints: Math.round(GEM_TIERS[targetLevel].points * 2.4 * targetCount),
    surgeGain: 50,
  };
}

function computeDropLandingY(aimX: number, radius: number, gems: GemBody[], arenaH: number): number {
  let landingY = arenaH - radius;
  for (const gem of gems) {
    const dx = aimX - gem.x;
    const sumR = radius + gem.radius;
    if (Math.abs(dx) < sumR) {
      const verticalOffset = Math.sqrt(Math.max(0, sumR * sumR - dx * dx));
      const candidateY = gem.y - verticalOffset;
      if (candidateY < landingY) {
        landingY = candidateY;
      }
    }
  }
  return Math.max(RAIL_Y + radius * 0.5, landingY);
}

function GemSwatchCanvas({
  level,
  size = 32,
  locked = false,
  isGilded = false,
  isCosmic = false,
  isStormMode = false,
  showRoman = false,
}: {
  level: number;
  size?: number;
  locked?: boolean;
  isGilded?: boolean;
  isCosmic?: boolean;
  isStormMode?: boolean;
  showRoman?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawFacetedGem(ctx, size / 2, size / 2, size * 0.4, level, 0, 0, {
      alpha: locked ? 0.28 : 1,
      isGilded,
      isCosmic,
      isStormMode,
      showRoman,
    });
  }, [level, size, locked, isGilded, isCosmic, isStormMode, showRoman]);

  return <canvas ref={ref} style={{ width: size, height: size }} className="shrink-0 block" />;
}

export default function App() {
  const initialProfile = useRef<SavedProfile>(vkPlatform.loadLocalProfile());

  const [screen, setScreen] = useState<GameScreenState>('TITLE');
  const [mode, setMode] = useState<GameMode>('classic');
  const [lang, setLang] = useState<LangCode>(initialProfile.current.lang);
  const t = TEXTS[lang];

  const [profile, setProfile] = useState<SavedProfile>(initialProfile.current);
  const [score, setScore] = useState<number>(0);
  const [nextLevel, setNextLevel] = useState<number>(1);
  const [holdLevel, setHoldLevel] = useState<number | null>(null);
  const [canSwapHold, setCanSwapHold] = useState<boolean>(true);
  const [surgePercent, setSurgePercent] = useState<number>(0);
  const [activeOrder, setActiveOrder] = useState<CraftingOrder>(() =>
    createOrder(0, initialProfile.current.unlockedMaxLevel, 1)
  );
  const [tideState, setTideState] = useState<{ active: boolean; dir: -1 | 1; dropsLeft: number }>({
    active: false,
    dir: 1,
    dropsLeft: TIDE_INTERVAL_DROPS,
  });

  const [isMuted, setIsMuted] = useState<boolean>(initialProfile.current.muted);
  const [shakeCharges, setShakeCharges] = useState<number>(0);
  const [chiselCharges, setChiselCharges] = useState<number>(0);
  const [isChiselMode, setIsChiselMode] = useState<boolean>(false);
  const [gemCount, setGemCount] = useState<number>(0);
  const [showAtlas, setShowAtlas] = useState<boolean>(false);
  const [showRules, setShowRules] = useState<boolean>(false);
  const [isCosmicArena, setIsCosmicArena] = useState<boolean>(false);
  const [adOverlayType, setAdOverlayType] = useState<'rewarded' | 'interstitial' | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const hasNativeCapsule = vkPlatform.hasNativeHeaderCapsule();

  const toastTimerRef = useRef<number | null>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const gameRef = useRef<{
    screen: GameScreenState;
    mode: GameMode;
    gems: GemBody[];
    particles: ShardParticle[];
    ripples: RippleWave[];
    badges: FloatingBadge[];
    windParticles: WindParticle[];
    currentLevel: number;
    nextLevel: number;
    holdLevel: number | null;
    canSwapHold: boolean;
    isCurrentGilded: boolean;
    surgePercent: number;
    activeOrder: CraftingOrder;
    orderSeq: number;
    dropsCount: number;
    tideTimer: number;
    tideDir: -1 | 1;
    aimX: number;
    isPointerDown: boolean;
    activePointerId: number | null;
    dropCooldown: number;
    hasDroppedFirst: boolean;
    tutorialAlpha: number;
    overflowTimer: number;
    lastTickBucket: number;
    shakeIntensity: number;
    comboCount: number;
    comboTimer: number;
    score: number;
    bestClassic: number;
    bestTide: number;
    unlockedMaxLevel: number;
    ordersCompleted: number;
    totalMerges: number;
    sessionMerges: number;
    shakeCharges: number;
    chiselCharges: number;
    isChiselMode: boolean;
    hoveredGemId: number | null;
    isTabPaused: boolean;
    isAdPaused: boolean;
    nextId: number;
    arenaW: number;
    arenaH: number;
    arenaTargetW: number;
    arenaTargetH: number;
    supernovaStage: 0 | 1 | 2;
    flipAnim: number;
    flipSwapped: boolean;
    stage1FlashTimer: number;
    finaleAnim: FinaleAnimationState | null;
    crucibleRect: { x: number; y: number; w: number; h: number; scale: number };
    keysHeld: { left: boolean; right: boolean };
  }>({
    screen: 'TITLE',
    mode: 'classic',
    gems: [],
    particles: [],
    ripples: [],
    badges: [],
    windParticles: [],
    currentLevel: 0,
    nextLevel: 1,
    holdLevel: null,
    canSwapHold: true,
    isCurrentGilded: false,
    surgePercent: 0,
    activeOrder: createOrder(0, initialProfile.current.unlockedMaxLevel, 1),
    orderSeq: 2,
    dropsCount: 0,
    tideTimer: 0,
    tideDir: 1,
    aimX: BASE_CRUCIBLE_W / 2,
    isPointerDown: false,
    activePointerId: null,
    dropCooldown: 0,
    hasDroppedFirst: false,
    tutorialAlpha: 1,
    overflowTimer: 0,
    lastTickBucket: 0,
    shakeIntensity: 0,
    comboCount: 0,
    comboTimer: 0,
    score: 0,
    bestClassic: initialProfile.current.bestClassic,
    bestTide: initialProfile.current.bestTide,
    unlockedMaxLevel: initialProfile.current.unlockedMaxLevel,
    ordersCompleted: initialProfile.current.ordersCompleted,
    totalMerges: initialProfile.current.totalMerges,
    sessionMerges: 0,
    shakeCharges: 0,
    chiselCharges: 0,
    isChiselMode: false,
    hoveredGemId: null,
    isTabPaused: false,
    isAdPaused: false,
    nextId: 1,
    arenaW: BASE_CRUCIBLE_W,
    arenaH: BASE_CRUCIBLE_H,
    arenaTargetW: BASE_CRUCIBLE_W,
    arenaTargetH: BASE_CRUCIBLE_H,
    supernovaStage: 0,
    flipAnim: 0,
    flipSwapped: false,
    stage1FlashTimer: 0,
    finaleAnim: null,
    crucibleRect: { x: 0, y: 0, w: BASE_CRUCIBLE_W, h: BASE_CRUCIBLE_H, scale: 1 },
    keysHeld: { left: false, right: false },
  });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  const syncProfileSave = useCallback((partial: Partial<SavedProfile>) => {
    const saved = vkPlatform.saveProfile(partial);
    setProfile(saved);
  }, []);

  const addScore = useCallback((points: number) => {
    const g = gameRef.current;
    g.score += points;
    setScore(g.score);
    if (g.mode === 'classic' && g.score > g.bestClassic) {
      g.bestClassic = g.score;
      setProfile((prev) => ({ ...prev, bestClassic: Math.max(prev.bestClassic, g.bestClassic) }));
    } else if (g.mode === 'tide' && g.score > g.bestTide) {
      g.bestTide = g.score;
      setProfile((prev) => ({ ...prev, bestTide: Math.max(prev.bestTide, g.bestTide) }));
    }
  }, []);

  const spawnGemShards = useCallback((x: number, y: number, level: number, count = 18) => {
    const g = gameRef.current;
    const spec = GEM_TIERS[Math.min(GEM_TIERS.length - 1, Math.max(0, level))];

    g.ripples.push({
      x,
      y,
      radius: spec.radius * 0.4,
      maxRadius: spec.radius * 2.25,
      color: spec.rimHex,
      alpha: 0.72,
      lineWidth: 2.5,
    });

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 230;
      g.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        size: 2.4 + Math.random() * 4.4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        color: i % 3 === 0 ? spec.lightHex : i % 3 === 1 ? spec.midHex : spec.rimHex,
        alpha: 1,
        decay: 1.5 + Math.random() * 1.1,
      });
    }
  }, []);

  const resetBoardForPlay = useCallback((selectedMode: GameMode) => {
    const g = gameRef.current;
    const firstLvl = Math.floor(Math.random() * 3);
    const secondLvl = Math.floor(Math.random() * 4);
    const order = createOrder(0, g.unlockedMaxLevel, g.orderSeq++);

    g.screen = 'PLAYING';
    g.mode = selectedMode;
    soundEngine.setMode(selectedMode);
    g.gems = [];
    g.particles = [];
    g.ripples = [];
    g.badges = [];
    g.windParticles = [];
    g.currentLevel = firstLvl;
    g.nextLevel = secondLvl;
    g.holdLevel = null;
    g.canSwapHold = true;
    g.isCurrentGilded = false;
    g.surgePercent = 0;
    g.activeOrder = order;
    g.dropsCount = 0;
    g.tideTimer = 0;
    g.tideDir = 1;
    g.arenaW = BASE_CRUCIBLE_W;
    g.arenaH = BASE_CRUCIBLE_H;
    g.arenaTargetW = BASE_CRUCIBLE_W;
    g.arenaTargetH = BASE_CRUCIBLE_H;
    g.supernovaStage = 0;
    g.flipAnim = 0;
    g.flipSwapped = false;
    g.stage1FlashTimer = 0;
    g.finaleAnim = null;
    g.aimX = BASE_CRUCIBLE_W / 2;
    g.isPointerDown = false;
    g.activePointerId = null;
    g.dropCooldown = 0.15;
    g.hasDroppedFirst = false;
    g.tutorialAlpha = 1;
    g.overflowTimer = 0;
    g.lastTickBucket = 0;
    g.shakeIntensity = 0;
    g.comboCount = 0;
    g.comboTimer = 0;
    g.score = 0;
    g.sessionMerges = 0;
    g.isChiselMode = false;
    g.hoveredGemId = null;

    setMode(selectedMode);
    setScreen('PLAYING');
    setIsCosmicArena(false);
    setScore(0);
    setNextLevel(secondLvl);
    setHoldLevel(null);
    setCanSwapHold(true);
    setSurgePercent(0);
    setActiveOrder(order);
    setTideState({ active: false, dir: 1, dropsLeft: TIDE_INTERVAL_DROPS });
    setIsChiselMode(false);
    setGemCount(0);

    vkPlatform.gameplayStart();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang.toLowerCase();
  }, [lang]);

  useEffect(() => {
    const darkTheme = screen === 'TITLE' ? mode === 'tide' : isCosmicArena || mode === 'tide';
    vkPlatform.setViewSettings(darkTheme);
  }, [screen, mode, isCosmicArena]);

  useEffect(() => {
    soundEngine.setUserMuted(initialProfile.current.muted);

    vkPlatform.onAudioPauseChange = (paused) => {
      gameRef.current.isAdPaused = paused;
      soundEngine.setSystemPaused(paused || gameRef.current.isTabPaused);
    };

    vkPlatform.onAdOverlayChange = (type) => {
      setAdOverlayType(type);
    };

    vkPlatform.onToastMessage = (msg) => {
      showToast(msg);
    };

    vkPlatform.init().then((loaded) => {
      setProfile(loaded);
      setLang(loaded.lang);
      setIsMuted(loaded.muted);
      soundEngine.setUserMuted(loaded.muted);
      gameRef.current.bestClassic = Math.max(gameRef.current.bestClassic, loaded.bestClassic);
      gameRef.current.bestTide = Math.max(gameRef.current.bestTide, loaded.bestTide);
      gameRef.current.unlockedMaxLevel = loaded.unlockedMaxLevel;
      gameRef.current.ordersCompleted = loaded.ordersCompleted;
      gameRef.current.totalMerges = loaded.totalMerges;
    });

    const handlePause = () => {
      gameRef.current.isTabPaused = true;
      gameRef.current.isPointerDown = false;
      gameRef.current.activePointerId = null;
      soundEngine.setSystemPaused(true);
      vkPlatform.gameplayStop();
    };

    const handleResume = () => {
      if (document.hidden) return;
      gameRef.current.isTabPaused = false;
      if (!gameRef.current.isAdPaused) {
        soundEngine.setSystemPaused(false);
      }
      if (gameRef.current.screen === 'PLAYING' && !gameRef.current.isAdPaused) {
        vkPlatform.gameplayStart();
      }
    };

    const onVisibility = () => {
      if (document.hidden) handlePause();
      else handleResume();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', handlePause);
    window.addEventListener('focus', handleResume);
    const unsubVK = vkPlatform.subscribeLifecycle(handlePause, handleResume);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', handlePause);
      window.removeEventListener('focus', handleResume);
      unsubVK();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [showToast]);

  const rollDropTier = useCallback((unlockedMax: number): number => {
    const cap = Math.min(4, Math.max(3, Math.floor(unlockedMax * 0.65)));
    const weights = [30, 26, 22, 14, 8].slice(0, cap + 1);
    const total = weights.reduce((acc, w) => acc + w, 0);
    let roll = Math.random() * total;
    for (let i = 0; i < weights.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return i;
    }
    return 0;
  }, []);

  const performDropAt = useCallback(
    (dropX: number) => {
      const g = gameRef.current;
      if (g.screen !== 'PLAYING' || g.isChiselMode || g.dropCooldown > 0 || g.finaleAnim?.active) return;

      const lvl = g.currentLevel;
      const spec = GEM_TIERS[lvl];
      const clampedX = Math.max(spec.radius + 6, Math.min(g.arenaW - spec.radius - 6, dropX));

      g.hasDroppedFirst = true;
      g.gems.push({
        id: g.nextId++,
        level: lvl,
        x: clampedX,
        y: RAIL_Y,
        vx: (Math.random() - 0.5) * 10,
        vy: 30,
        radius: spec.radius,
        mass: spec.radius * spec.radius,
        angle: (Math.random() - 0.5) * 0.35,
        va: (Math.random() - 0.5) * 1.1,
        scale: 0.72,
        scaleVel: 4.8,
        age: 0,
        isGilded: g.isCurrentGilded,
        mergedFlag: false,
      });

      soundEngine.playDrop();
      g.dropCooldown = 0.42;
      g.canSwapHold = true;
      setCanSwapHold(true);

      let promotedNext = g.nextLevel;
      let nextGilded = false;
      if (g.surgePercent >= 100) {
        promotedNext = Math.min(GEM_TIERS.length - 2, promotedNext + 1);
        nextGilded = true;
        g.surgePercent = 0;
        setSurgePercent(0);
      }

      g.currentLevel = promotedNext;
      g.isCurrentGilded = nextGilded;
      const rolledFuture = rollDropTier(g.unlockedMaxLevel);
      g.nextLevel = rolledFuture;

      setNextLevel(rolledFuture);
      setGemCount(g.gems.length);

      if (g.mode === 'tide') {
        g.dropsCount += 1;
        const remainder = g.dropsCount % TIDE_INTERVAL_DROPS;
        if (remainder === 0) {
          g.tideTimer = TIDE_DURATION_SEC;
          g.tideDir = g.tideDir === 1 ? -1 : 1;
          soundEngine.playCosmicStorm();
          soundEngine.playGravityShift();
          vkPlatform.tapticImpact('medium');
          g.shakeIntensity = 18;

          // Cosmic Storm Wind Gust swirls gems across the nebula chamber
          for (const gem of g.gems) {
            const heightFactor = 0.7 + 0.6 * (1 - gem.y / g.arenaH);
            gem.vy -= (170 + Math.random() * 190) * heightFactor;
            gem.vx += g.tideDir * (260 + Math.random() * 180);
            gem.va += g.tideDir * (3.5 + Math.random() * 5.5);
          }

          // Spawn 56 sweeping Solar Wind & Aurora Lightning Streaks across the arena
          for (let w = 0; w < 56; w++) {
            const startX = g.tideDir === 1 ? -Math.random() * 120 : g.arenaW + Math.random() * 120;
            g.windParticles.push({
              x: startX,
              y: 35 + Math.random() * (g.arenaH - 55),
              vx: g.tideDir * (480 + Math.random() * 520),
              vy: (Math.random() - 0.5) * 95,
              length: 42 + Math.random() * 88,
              thickness: 1.5 + Math.random() * 2.8,
              alpha: 0.55 + Math.random() * 0.45,
              color: w % 3 === 0 ? '#5EEAD4' : w % 3 === 1 ? '#38BDF8' : '#F472B6',
              waveOffset: Math.random() * Math.PI * 2,
            });
          }

          ['#5EEAD4', '#38BDF8', '#F472B6'].forEach((col, rIdx) => {
            g.ripples.push({
              x: g.tideDir === 1 ? 20 : g.arenaW - 20,
              y: g.arenaH * (0.4 + rIdx * 0.14),
              radius: 20,
              maxRadius: g.arenaW * (0.85 + rIdx * 0.12),
              color: col,
              alpha: 0.78,
              lineWidth: 3.6 - rIdx * 0.7,
            });
          });

          setTideState({ active: true, dir: g.tideDir, dropsLeft: TIDE_INTERVAL_DROPS });
          g.badges.push({
            x: g.arenaW / 2,
            y: g.arenaH * 0.28,
            vy: -36,
            text: g.tideDir === 1 ? TEXTS[lang].tideRight : TEXTS[lang].tideLeft,
            color: '#5EEAD4',
            alpha: 1,
            scale: 1.18,
            life: 0,
            maxLife: 1.45,
          });
        } else {
          setTideState((prev) => ({
            ...prev,
            dropsLeft: TIDE_INTERVAL_DROPS - remainder,
          }));
        }
      }
    },
    [lang, rollDropTier]
  );

  const handleHoldSwap = useCallback(() => {
    const g = gameRef.current;
    if (g.screen !== 'PLAYING' || !g.canSwapHold || g.isChiselMode) return;
    soundEngine.unlock();
    soundEngine.playHoldSwap();

    if (g.holdLevel === null) {
      const stored = g.currentLevel;
      g.holdLevel = stored;
      g.currentLevel = g.nextLevel;
      g.nextLevel = rollDropTier(g.unlockedMaxLevel);
      setHoldLevel(stored);
      setNextLevel(g.nextLevel);
    } else {
      const prevHold = g.holdLevel;
      g.holdLevel = g.currentLevel;
      g.currentLevel = prevHold;
      setHoldLevel(g.holdLevel);
    }

    g.canSwapHold = false;
    setCanSwapHold(false);
  }, [rollDropTier]);

  const applyShakeImpulse = useCallback((bannerText: string) => {
    const g = gameRef.current;
    if (g.gems.length === 0) return;

    soundEngine.playShake();
    g.shakeIntensity = 14;

    for (const gem of g.gems) {
      gem.vy -= 220 + Math.random() * 170;
      gem.vx += (Math.random() - 0.5) * 320;
      gem.va += (Math.random() - 0.5) * 6;
    }

    g.badges.push({
      x: g.arenaW / 2,
      y: g.arenaH * 0.4,
      vy: -52,
      text: bannerText,
      color: g.supernovaStage >= 1 ? '#67E8F9' : '#047857',
      alpha: 1,
      scale: 1.08,
      life: 0,
      maxLife: 1.05,
    });
  }, []);

  const handleShakeTool = useCallback(() => {
    const g = gameRef.current;
    if (g.screen !== 'PLAYING' || g.gems.length === 0 || g.finaleAnim?.active) return;
    soundEngine.unlock();

    if (g.shakeCharges > 0) {
      const next = g.shakeCharges - 1;
      g.shakeCharges = next;
      setShakeCharges(next);
      applyShakeImpulse(TEXTS[lang].shakeUsed);
      return;
    }

    vkPlatform.showRewarded(() => {
      if (g.gems.length > 0) {
        g.shakeCharges = 6;
        setShakeCharges(6);
        applyShakeImpulse(TEXTS[lang].shakeGranted);
      } else {
        g.shakeCharges = 7;
        setShakeCharges(7);
      }
    }, TEXTS[lang].adUnavailable);
  }, [applyShakeImpulse, lang]);

  const handleChiselTool = useCallback(() => {
    const g = gameRef.current;
    if (g.screen !== 'PLAYING' || g.finaleAnim?.active) return;
    soundEngine.unlock();

    if (g.isChiselMode) {
      g.isChiselMode = false;
      setIsChiselMode(false);
      return;
    }

    if (g.gems.length === 0) return;

    if (g.chiselCharges > 0) {
      g.isChiselMode = true;
      setIsChiselMode(true);
      return;
    }

    vkPlatform.showRewarded(() => {
      g.chiselCharges = 3;
      setChiselCharges(3);
      g.isChiselMode = true;
      setIsChiselMode(true);
      g.badges.push({
        x: g.arenaW / 2,
        y: g.arenaH * 0.4,
        vy: -50,
        text: TEXTS[lang].chiselGranted,
        color: '#BE123C',
        alpha: 1,
        scale: 1.1,
        life: 0,
        maxLife: 1.1,
      });
    }, TEXTS[lang].adUnavailable);
  }, [lang]);

  const handleSecondChance = useCallback(() => {
    const g = gameRef.current;
    soundEngine.unlock();

    vkPlatform.showRewarded(
      () => {
        if (g.gems.length > 0) {
          const sorted = [...g.gems].sort((a, b) => a.y - a.radius - (b.y - b.radius));
          const removeCount = Math.max(1, Math.ceil(sorted.length * 0.4));
          const removeIds = new Set(sorted.slice(0, removeCount).map((gem) => gem.id));

          g.gems.forEach((gem) => {
            if (removeIds.has(gem.id)) {
              spawnGemShards(gem.x, gem.y, gem.level, 16);
            }
          });

          g.gems = g.gems.filter((gem) => !removeIds.has(gem.id));
          setGemCount(g.gems.length);
        }

        soundEngine.playChisel();
        vkPlatform.tapticNotification('success');
        g.shakeIntensity = 11;
        g.overflowTimer = 0;
        g.screen = 'PLAYING';
        setScreen('PLAYING');

        g.badges.push({
          x: g.arenaW / 2,
          y: g.arenaH * 0.36,
          vy: -48,
          text: TEXTS[lang].secondChanceUsed,
          color: g.supernovaStage >= 1 ? '#67E8F9' : '#047857',
          alpha: 1,
          scale: 1.05,
          life: 0,
          maxLife: 1.25,
        });

        vkPlatform.gameplayStart();
      },
      TEXTS[lang].adUnavailable,
      undefined,
      false
    );
  }, [lang, spawnGemShards]);

  const handleRestartWithAd = useCallback(() => {
    soundEngine.unlock();
    vkPlatform.showInterstitial(() => {
      resetBoardForPlay(gameRef.current.mode);
    });
  }, [resetBoardForPlay]);

  const handleTogglePause = useCallback(() => {
    const g = gameRef.current;
    if (g.screen === 'PLAYING') {
      g.screen = 'PAUSED';
      setScreen('PAUSED');
      vkPlatform.gameplayStop();
    } else if (g.screen === 'PAUSED') {
      g.screen = 'PLAYING';
      setScreen('PLAYING');
      vkPlatform.gameplayStart();
    }
  }, []);

  const toggleMute = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    soundEngine.setUserMuted(next);
    syncProfileSave({ muted: next });
    if (!next) soundEngine.unlock();
  }, [isMuted, syncProfileSave]);

  const toggleLang = useCallback(() => {
    const next: LangCode = lang === 'RU' ? 'EN' : 'RU';
    setLang(next);
    syncProfileSave({ lang: next });
  }, [lang, syncProfileSave]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (g.screen === 'PLAYING' || g.screen === 'PAUSED') {
          e.preventDefault();
          handleTogglePause();
        }
        return;
      }
      if (g.screen !== 'PLAYING' || g.isTabPaused || g.isAdPaused) return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        g.keysHeld.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        g.keysHeld.right = true;
      } else if (e.key === ' ' || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleHoldSwap();
      } else if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        soundEngine.unlock();
        performDropAt(g.aimX);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        g.keysHeld.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        g.keysHeld.right = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleHoldSwap, handleTogglePause, performDropAt]);

  const screenToCrucible = useCallback((clientX: number, clientY: number) => {
    const canvas = mainCanvasRef.current;
    const g = gameRef.current;
    if (!canvas) return { cx: g.arenaW / 2, cy: 0 };
    const rect = canvas.getBoundingClientRect();
    const { x, y, scale } = g.crucibleRect;
    return {
      cx: (clientX - rect.left - x) / scale,
      cy: (clientY - rect.top - y) / scale,
    };
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = gameRef.current;
      if (g.screen !== 'PLAYING' || g.isTabPaused || g.isAdPaused || g.finaleAnim?.active) return;
      soundEngine.unlock();

      const { cx, cy } = screenToCrucible(e.clientX, e.clientY);

      if (g.isChiselMode) {
        if (g.chiselCharges <= 0) {
          g.isChiselMode = false;
          setIsChiselMode(false);
          return;
        }

        let target: GemBody | null = null;
        let minDist = Infinity;
        for (const gem of g.gems) {
          const d = Math.hypot(gem.x - cx, gem.y - cy);
          if (d <= gem.radius + 18 && d < minDist) {
            minDist = d;
            target = gem;
          }
        }

        if (target) {
          spawnGemShards(target.x, target.y, target.level, 28);
          soundEngine.playChisel();
          g.shakeIntensity = 10;
          g.gems = g.gems.filter((item) => item.id !== target!.id);

          const nextCharges = Math.max(0, g.chiselCharges - 1);
          g.chiselCharges = nextCharges;
          g.isChiselMode = false;
          g.hoveredGemId = null;

          setChiselCharges(nextCharges);
          setIsChiselMode(false);
          setGemCount(g.gems.length);
        }
        return;
      }

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors
      }
      g.isPointerDown = true;
      g.activePointerId = e.pointerId;
      const r = GEM_TIERS[g.currentLevel].radius;
      g.aimX = Math.max(r + 6, Math.min(g.arenaW - r - 6, cx));
    },
    [screenToCrucible, spawnGemShards]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = gameRef.current;
      if (g.screen !== 'PLAYING' || g.isTabPaused || g.isAdPaused || g.finaleAnim?.active) return;
      const { cx, cy } = screenToCrucible(e.clientX, e.clientY);

      if (g.isChiselMode) {
        let hovered: number | null = null;
        let minDist = Infinity;
        for (const gem of g.gems) {
          const d = Math.hypot(gem.x - cx, gem.y - cy);
          if (d <= gem.radius + 14 && d < minDist) {
            minDist = d;
            hovered = gem.id;
          }
        }
        g.hoveredGemId = hovered;
        return;
      }

      if (g.isPointerDown || e.pointerType === 'mouse') {
        const r = GEM_TIERS[g.currentLevel].radius;
        g.aimX = Math.max(r + 6, Math.min(g.arenaW - r - 6, cx));
      }
    },
    [screenToCrucible]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = gameRef.current;
      if (!g.isPointerDown) return;
      if (g.activePointerId !== null && e.pointerId !== g.activePointerId) return;

      g.isPointerDown = false;
      g.activePointerId = null;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }

      if (g.screen !== 'PLAYING' || g.isTabPaused || g.isAdPaused || g.isChiselMode || g.finaleAnim?.active) return;

      const { cx } = screenToCrucible(e.clientX, e.clientY);
      const r = GEM_TIERS[g.currentLevel].radius;
      g.aimX = Math.max(r + 6, Math.min(g.arenaW - r - 6, cx));
      performDropAt(g.aimX);
    },
    [performDropAt, screenToCrucible]
  );

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      const timeSec = now / 1000;

      const g = gameRef.current;
      const canvas = mainCanvasRef.current;
      if (!canvas || g.screen === 'TITLE') return;

      const dpr = window.devicePixelRatio || 1;
      const cssW = canvas.clientWidth;
      const cssH = canvas.clientHeight;
      if (cssW === 0 || cssH === 0) return;

      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const padX = 14;
      const padY = 10;
      const availW = Math.max(190, cssW - padX * 2);
      const availH = Math.max(240, cssH - padY * 2);
      const scale = Math.min(availW / g.arenaW, availH / g.arenaH);
      const cW = g.arenaW * scale;
      const cH = g.arenaH * scale;
      const cX = (cssW - cW) / 2;
      const cY = (cssH - cH) / 2;
      g.crucibleRect = { x: cX, y: cY, w: cW, h: cH, scale };

      if (g.screen === 'PLAYING' && !g.isTabPaused && !g.isAdPaused) {
        if (g.stage1FlashTimer > 0) {
          g.stage1FlashTimer = Math.max(0, g.stage1FlashTimer - dt);
        }

        // Advance Stage 1 Cosmic Flip & Widen transition
        if (g.flipAnim > 0 && g.flipAnim < 1) {
          g.flipAnim = Math.min(1, g.flipAnim + dt / 1.35);
          if (g.flipAnim >= 0.5 && !g.flipSwapped) {
            g.flipSwapped = true;
            const oldW = g.arenaW;
            g.arenaW = g.arenaTargetW;
            g.arenaH = g.arenaTargetH;
            const ratioX = g.arenaW / oldW;
            for (const gem of g.gems) {
              gem.x = Math.max(
                gem.radius + 4,
                Math.min(g.arenaW - gem.radius - 4, gem.x * ratioX)
              );
              gem.y = Math.min(g.arenaH - gem.radius - 4, gem.y);
            }
            const curR = GEM_TIERS[g.currentLevel].radius;
            g.aimX = Math.max(curR + 6, Math.min(g.arenaW - curR - 6, g.aimX * ratioX));
          }
          if (g.flipAnim >= 1) {
            g.flipAnim = 0;
          }
        }

        // Advance Stage 2 Universe Supernova Cartoon Finale
        if (g.finaleAnim?.active) {
          g.finaleAnim.elapsed += dt;
          if (g.finaleAnim.elapsed >= g.finaleAnim.duration) {
            g.finaleAnim.active = false;
            g.screen = 'VICTORY';
            setScreen('VICTORY');
            vkPlatform.gameplayStop();
            syncProfileSave({
              bestClassic: g.mode === 'classic' ? g.score : undefined,
              bestTide: g.mode === 'tide' ? g.score : undefined,
              unlockedMaxLevel: g.unlockedMaxLevel,
              ordersCompleted: g.ordersCompleted,
              totalMerges: g.totalMerges,
            });
          }
        } else {
          if (g.dropCooldown > 0) {
            g.dropCooldown = Math.max(0, g.dropCooldown - dt);
          }

          if (g.keysHeld.left || g.keysHeld.right) {
            const r = GEM_TIERS[g.currentLevel].radius;
            const speed = 320 * dt;
            if (g.keysHeld.left) g.aimX -= speed;
            if (g.keysHeld.right) g.aimX += speed;
            g.aimX = Math.max(r + 6, Math.min(g.arenaW - r - 6, g.aimX));
          }

          if (g.hasDroppedFirst && g.tutorialAlpha > 0) {
            g.tutorialAlpha = Math.max(0, g.tutorialAlpha - dt * 2.5);
          } else if (!g.hasDroppedFirst && !g.isPointerDown && !g.keysHeld.left && !g.keysHeld.right) {
            g.aimX = g.arenaW / 2 + Math.sin(timeSec * 1.9) * (g.arenaW * 0.24);
          }

          if (g.comboTimer > 0) {
            g.comboTimer -= dt;
            if (g.comboTimer <= 0) g.comboCount = 0;
          }

          if (g.tideTimer > 0) {
            g.tideTimer = Math.max(0, g.tideTimer - dt);
            if (g.tideTimer > TIDE_DURATION_SEC - 0.9) {
              g.shakeIntensity = Math.max(g.shakeIntensity, 7);
            }
            // Continuously stream solar storm wind ribbons during the active Cosmic Storm
            if (g.windParticles.length < 75 && Math.random() < 0.72) {
              const startX = g.tideDir === 1 ? -40 : g.arenaW + 40;
              g.windParticles.push({
                x: startX,
                y: 25 + Math.random() * (g.arenaH - 40),
                vx: g.tideDir * (520 + Math.random() * 480),
                vy: (Math.random() - 0.5) * 75,
                length: 48 + Math.random() * 82,
                thickness: 1.5 + Math.random() * 2.5,
                alpha: 0.55 + Math.random() * 0.4,
                color: Math.random() < 0.45 ? '#5EEAD4' : Math.random() < 0.75 ? '#38BDF8' : '#F472B6',
                waveOffset: Math.random() * Math.PI * 2,
              });
            }
            if (g.tideTimer === 0) {
              setTideState((prev) => ({ ...prev, active: false }));
            }
          } else if (g.mode === 'tide' && g.windParticles.length < 18 && Math.random() < 0.28) {
            // Gentle ambient cosmic breeze particles in Mode 2 even between storms
            const startX = g.tideDir === 1 ? -30 : g.arenaW + 30;
            g.windParticles.push({
              x: startX,
              y: 30 + Math.random() * (g.arenaH - 45),
              vx: g.tideDir * (95 + Math.random() * 110),
              vy: (Math.random() - 0.5) * 20,
              length: 22 + Math.random() * 34,
              thickness: 1 + Math.random() * 1.1,
              alpha: 0.2 + Math.random() * 0.25,
              color: Math.random() < 0.5 ? '#2DD4BF' : '#38BDF8',
              waveOffset: Math.random() * Math.PI * 2,
            });
          }

          if (g.shakeIntensity > 0) {
            g.shakeIntensity = Math.max(0, g.shakeIntensity - dt * 28);
          }

          for (const gem of g.gems) {
            gem.age += dt;
            if (gem.scale !== 1 || Math.abs(gem.scaleVel) > 0.001) {
              const spring = (1 - gem.scale) * 145;
              gem.scaleVel = (gem.scaleVel + spring * dt) * Math.pow(0.08, dt);
              gem.scale += gem.scaleVel * dt;
              if (Math.abs(1 - gem.scale) < 0.005 && Math.abs(gem.scaleVel) < 0.02) {
                gem.scale = 1;
                gem.scaleVel = 0;
              }
            }
          }

          const SUB_STEPS = 8;
          const subDt = dt / SUB_STEPS;
          const GRAVITY_Y = 1280;
          const stormGust =
            g.mode === 'tide' && g.tideTimer > 0
              ? g.tideDir * (480 + 180 * Math.sin(timeSec * 9.5))
              : 0;
          const GRAVITY_X = stormGust;
          const WALL_BOUNCE = 0.26;
          const FLOOR_BOUNCE = 0.2;
          const RESTITUTION = 0.22;

          const merges: Array<[GemBody, GemBody]> = [];

          for (let step = 0; step < SUB_STEPS; step++) {
            for (const gem of g.gems) {
              const windWaveY =
                g.mode === 'tide' && g.tideTimer > 0
                  ? Math.sin(timeSec * 10 + gem.x * 0.03) * 135
                  : 0;
              gem.vx += GRAVITY_X * subDt;
              gem.vy += (GRAVITY_Y + windWaveY) * subDt;
              gem.vx *= Math.pow(0.992, subDt * 60);
              gem.vy *= Math.pow(0.996, subDt * 60);
              gem.x += gem.vx * subDt;
              gem.y += gem.vy * subDt;
              gem.angle += gem.va * subDt;
              gem.va *= Math.pow(0.95, subDt * 60);

              if (gem.x - gem.radius < 0) {
                gem.x = gem.radius;
                if (gem.vx < 0) gem.vx = -gem.vx * WALL_BOUNCE;
              } else if (gem.x + gem.radius > g.arenaW) {
                gem.x = g.arenaW - gem.radius;
                if (gem.vx > 0) gem.vx = -gem.vx * WALL_BOUNCE;
              }

              if (gem.y + gem.radius > g.arenaH) {
                gem.y = g.arenaH - gem.radius;
                if (gem.vy > 0) gem.vy = -gem.vy * FLOOR_BOUNCE;
                gem.vx *= Math.pow(0.84, subDt * 60);
                gem.va = gem.vx / Math.max(10, gem.radius);
              }
            }

            const len = g.gems.length;
            for (let i = 0; i < len; i++) {
              const a = g.gems[i];
              if (a.mergedFlag) continue;

              for (let j = i + 1; j < len; j++) {
                const b = g.gems[j];
                if (b.mergedFlag) continue;

                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const minDist = a.radius + b.radius;
                const distSq = dx * dx + dy * dy;

                if (distSq < minDist * minDist) {
                  if (a.level === b.level) {
                    a.mergedFlag = true;
                    b.mergedFlag = true;
                    merges.push([a, b]);
                    break;
                  }

                  const dist = Math.sqrt(distSq) || 0.001;
                  const nx = dx / dist;
                  const ny = dy / dist;
                  const overlap = minDist - dist;

                  const totalMass = a.mass + b.mass;
                  const ratioA = b.mass / totalMass;
                  const ratioB = a.mass / totalMass;
                  const slop = 0.85;

                  a.x -= nx * overlap * ratioA * slop;
                  a.y -= ny * overlap * ratioA * slop;
                  b.x += nx * overlap * ratioB * slop;
                  b.y += ny * overlap * ratioB * slop;

                  const rvx = b.vx - a.vx;
                  const rvy = b.vy - a.vy;
                  const velAlong = rvx * nx + rvy * ny;

                  if (velAlong < 0) {
                    const jImp = (-(1 + RESTITUTION) * velAlong) / (1 / a.mass + 1 / b.mass);
                    const ix = jImp * nx;
                    const iy = jImp * ny;
                    a.vx -= ix / a.mass;
                    a.vy -= iy / a.mass;
                    b.vx += ix / b.mass;
                    b.vy += iy / b.mass;

                    const tx = -ny;
                    const ty = nx;
                    const tanVel = rvx * tx + rvy * ty;
                    a.va -= (tanVel * 0.12) / a.radius;
                    b.va += (tanVel * 0.12) / b.radius;

                    if (step === 0 && Math.abs(velAlong) > 220) {
                      soundEngine.playClink(Math.min(1, Math.abs(velAlong) / 620));
                    }
                  }
                }
              }
            }
          }

          if (merges.length > 0) {
            g.gems = g.gems.filter((gem) => !gem.mergedFlag);

            let newlyUnlocked = false;
            let orderCompletedThisTick = false;

            for (const [a, b] of merges) {
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              const gildedMult = a.isGilded || b.isGilded ? 2 : 1;

              g.comboCount = g.comboTimer > 0 ? g.comboCount + 1 : 1;
              g.comboTimer = 2.4;
              g.totalMerges += 1;
              g.sessionMerges += 1;

              if (a.level < GEM_TIERS.length - 1) {
                const nextLvl = a.level + 1;
                const spec = GEM_TIERS[nextLvl];
                const cx = Math.max(spec.radius, Math.min(g.arenaW - spec.radius, mx));
                const cy = Math.min(g.arenaH - spec.radius, my);

                g.gems.push({
                  id: g.nextId++,
                  level: nextLvl,
                  x: cx,
                  y: cy,
                  vx: (a.vx + b.vx) * 0.35,
                  vy: Math.min(0, (a.vy + b.vy) * 0.35) - 52,
                  radius: spec.radius,
                  mass: spec.radius * spec.radius,
                  angle: (a.angle + b.angle) * 0.5,
                  va: (Math.random() - 0.5) * 2.2,
                  scale: 0.56,
                  scaleVel: 6.4,
                  age: 0.8,
                  isGilded: false,
                  mergedFlag: false,
                });

                for (const other of g.gems) {
                  const dx = other.x - cx;
                  const dy = other.y - cy;
                  const d = Math.hypot(dx, dy);
                  if (d > 0.1 && d < spec.radius * 2.3) {
                    const push = ((spec.radius * 2.3 - d) / (spec.radius * 2.3)) * 118;
                    other.vx += (dx / d) * push;
                    other.vy += (dy / d) * push - 18;
                  }
                }

                const earned = Math.round(spec.points * (1 + (g.comboCount - 1) * 0.35) * gildedMult);
                addScore(earned);

                if (nextLvl > g.unlockedMaxLevel) {
                  g.unlockedMaxLevel = nextLvl;
                  newlyUnlocked = true;
                }

                spawnGemShards(cx, cy, nextLvl, 16 + nextLvl * 2);
                soundEngine.playMerge(nextLvl, g.comboCount);
                vkPlatform.tapticImpact(nextLvl >= 6 ? 'medium' : 'light');
                g.shakeIntensity = Math.min(12, 2.5 + nextLvl * 0.85);
                g.surgePercent = Math.min(100, g.surgePercent + 8);

                const order = g.activeOrder;
                if (order.kind === 'merge_tier' && nextLvl === order.targetLevel) {
                  order.progress += 1;
                } else if (order.kind === 'combo_chain' && g.comboCount >= order.targetCount) {
                  order.progress = order.targetCount;
                }

                if (order.progress >= order.targetCount) {
                  orderCompletedThisTick = true;
                  g.ordersCompleted += 1;
                  addScore(order.bonusPoints);
                  g.surgePercent = Math.min(100, g.surgePercent + order.surgeGain);
                  soundEngine.playOrderComplete();
                  vkPlatform.tapticNotification('success');
                  g.badges.push({
                    x: g.arenaW / 2,
                    y: OVERFLOW_Y + 46,
                    vy: -36,
                    text: `${TEXTS[lang].orderDone} +${order.bonusPoints}`,
                    color: g.supernovaStage >= 1 ? '#FEF08A' : '#B45309',
                    alpha: 1,
                    scale: 1.05,
                    life: 0,
                    maxLife: 1.35,
                  });
                  g.activeOrder = createOrder(g.ordersCompleted, g.unlockedMaxLevel, g.orderSeq++);
                }

                g.badges.push({
                  x: cx,
                  y: cy - spec.radius * 0.4,
                  vy: -58,
                  text: gildedMult > 1 ? `+${earned} (×2)` : `+${earned}`,
                  subText: g.comboCount > 1 ? `${TEXTS[lang].combo} ×${g.comboCount}` : undefined,
                  color: g.supernovaStage >= 1 ? '#FEF08A' : spec.rimHex,
                  alpha: 1,
                  scale: g.comboCount > 1 ? 1.12 : 1,
                  life: 0,
                  maxLife: 0.92,
                });
              } else if (g.supernovaStage === 0) {
                // Stage 1 Supernova: transform arena to Cosmic mode without removing gems
                const crownSpec = GEM_TIERS[GEM_TIERS.length - 1];
                const bonus = 5000 * g.comboCount * gildedMult;
                addScore(bonus);
                if (GEM_TIERS.length - 1 > g.unlockedMaxLevel) {
                  g.unlockedMaxLevel = GEM_TIERS.length - 1;
                  newlyUnlocked = true;
                }

                g.supernovaStage = 1;
                setIsCosmicArena(true);
                g.arenaTargetW = COSMIC_CRUCIBLE_W;
                g.arenaTargetH = COSMIC_CRUCIBLE_H;
                g.flipAnim = 0.001;
                g.flipSwapped = false;
                g.stage1FlashTimer = 2.1;
                g.overflowTimer = 0;
                g.shakeIntensity = 26;
                soundEngine.playSupernovaStage1();
                vkPlatform.tapticImpact('heavy');

                const cx = Math.max(crownSpec.radius, Math.min(g.arenaW - crownSpec.radius, mx));
                const cy = Math.min(g.arenaH - crownSpec.radius, my);

                // Keep the merged Cosmic Imperial Crown Diamond on the board (nothing vanishes!)
                g.gems.push({
                  id: g.nextId++,
                  level: GEM_TIERS.length - 1,
                  x: cx,
                  y: cy,
                  vx: (a.vx + b.vx) * 0.25,
                  vy: -85,
                  radius: crownSpec.radius,
                  mass: crownSpec.radius * crownSpec.radius,
                  angle: (a.angle + b.angle) * 0.5,
                  va: (Math.random() - 0.5) * 2,
                  scale: 0.45,
                  scaleVel: 8.5,
                  age: 0.8,
                  isGilded: true,
                  mergedFlag: false,
                });

                // Soft outward supernova bounce wave (non-destructive)
                for (const other of g.gems) {
                  const dx = other.x - cx;
                  const dy = other.y - cy;
                  const d = Math.hypot(dx, dy);
                  if (d > 1 && d < 280) {
                    const push = ((280 - d) / 280) * 180;
                    other.vx += (dx / d) * push;
                    other.vy += (dy / d) * push - 65;
                  }
                }

                // Multi-ring cosmic shockwaves & 85 star shards
                const waveColors =
                  g.mode === 'tide'
                    ? ['#5EEAD4', '#38BDF8', '#F472B6', '#FFFFFF']
                    : ['#FEF08A', '#67E8F9', '#E879F9', '#FFFFFF'];
                waveColors.forEach((col, rIdx) => {
                  g.ripples.push({
                    x: cx,
                    y: cy,
                    radius: 24 + rIdx * 14,
                    maxRadius: 340 + rIdx * 75,
                    color: col,
                    alpha: 0.95 - rIdx * 0.12,
                    lineWidth: 5 - rIdx * 0.8,
                  });
                });
                spawnGemShards(cx, cy, 10, 75);
                g.surgePercent = 100;

                g.badges.push({
                  x: g.arenaW / 2,
                  y: g.arenaH * 0.34,
                  vy: -42,
                  text:
                    g.mode === 'tide'
                      ? TEXTS[lang].supernovaStage1StormBanner
                      : TEXTS[lang].supernovaStage1Banner,
                  subText: `+${bonus}`,
                  color: g.mode === 'tide' ? '#5EEAD4' : '#FEF08A',
                  alpha: 1,
                  scale: 1.24,
                  life: 0,
                  maxLife: 1.9,
                });
              } else if (!g.finaleAnim?.active) {
                // Stage 2 Universe Supernova Finale
                const bonus = 25000 * g.comboCount * gildedMult;
                addScore(bonus);
                soundEngine.playUniverseFinale();
                vkPlatform.tapticImpact('heavy');
                vkPlatform.tapticNotification('success');
                g.shakeIntensity = 28;
                g.overflowTimer = 0;
                g.supernovaStage = 2;
                g.isChiselMode = false;
                setIsChiselMode(false);
                g.finaleAnim = {
                  active: true,
                  elapsed: 0,
                  duration: 4.3,
                  originX: mx,
                  originY: my,
                  gemA: { x: a.x, y: a.y, angle: a.angle },
                  gemB: { x: b.x, y: b.y, angle: b.angle },
                };
                spawnGemShards(mx, my, 10, 95);
                g.badges.push({
                  x: g.arenaW / 2,
                  y: g.arenaH * 0.25,
                  vy: -30,
                  text:
                    g.mode === 'tide'
                      ? TEXTS[lang].supernovaFinaleStormBanner
                      : TEXTS[lang].supernovaFinaleBanner,
                  subText: `+${bonus}`,
                  color: g.mode === 'tide' ? '#5EEAD4' : '#FEF08A',
                  alpha: 1,
                  scale: 1.3,
                  life: 0,
                  maxLife: 2.2,
                });
              }
            }

            setSurgePercent(g.surgePercent);
            setActiveOrder({ ...g.activeOrder });
            setGemCount(g.gems.length);

            if (newlyUnlocked || orderCompletedThisTick || g.totalMerges % 10 === 0) {
              syncProfileSave({
                bestClassic: g.bestClassic,
                bestTide: g.bestTide,
                unlockedMaxLevel: g.unlockedMaxLevel,
                ordersCompleted: g.ordersCompleted,
                totalMerges: g.totalMerges,
              });
            }
          }

          let overLine = false;
          if (g.flipAnim === 0 && g.stage1FlashTimer <= 0.4) {
            for (const gem of g.gems) {
              if (gem.age > 0.65 && gem.y - gem.radius < OVERFLOW_Y) {
                overLine = true;
                break;
              }
            }
          }

          if (overLine) {
            g.overflowTimer += dt;
            const bucket = Math.floor(g.overflowTimer * 2.4);
            if (bucket > g.lastTickBucket) {
              g.lastTickBucket = bucket;
              soundEngine.playDangerTick(Math.min(1, g.overflowTimer / OVERFLOW_SECONDS));
            }
            if (g.overflowTimer >= OVERFLOW_SECONDS) {
              g.screen = 'GAME_OVER';
              setScreen('GAME_OVER');
              soundEngine.playGameOver();
              vkPlatform.gameplayStop();
              syncProfileSave({
                bestClassic: g.mode === 'classic' ? g.score : undefined,
                bestTide: g.mode === 'tide' ? g.score : undefined,
                unlockedMaxLevel: g.unlockedMaxLevel,
                ordersCompleted: g.ordersCompleted,
                totalMerges: g.totalMerges,
              });
            }
          } else {
            g.overflowTimer = Math.max(0, g.overflowTimer - dt * 2.2);
            if (g.overflowTimer === 0) g.lastTickBucket = 0;
          }
        }

        for (let i = g.particles.length - 1; i >= 0; i--) {
          const p = g.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += (g.supernovaStage >= 1 ? 140 : 360) * dt;
          p.rot += p.vrot * dt;
          p.alpha -= p.decay * dt;
          if (p.alpha <= 0) g.particles.splice(i, 1);
        }

        for (let i = g.ripples.length - 1; i >= 0; i--) {
          const r = g.ripples[i];
          r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 8.5);
          r.alpha -= dt * 1.45;
          if (r.alpha <= 0) g.ripples.splice(i, 1);
        }

        for (let i = g.badges.length - 1; i >= 0; i--) {
          const b = g.badges[i];
          b.life += dt;
          b.y += b.vy * dt;
          b.vy *= 0.94;
          b.alpha = Math.max(0, 1 - Math.pow(b.life / b.maxLife, 1.8));
          if (b.life >= b.maxLife) g.badges.splice(i, 1);
        }

        for (let i = g.windParticles.length - 1; i >= 0; i--) {
          const wp = g.windParticles[i];
          wp.x += wp.vx * dt;
          wp.y += (wp.vy + Math.sin(timeSec * 8 + wp.waveOffset) * 38) * dt;
          if (wp.x < -160 || wp.x > g.arenaW + 160) {
            g.windParticles.splice(i, 1);
          }
        }
      }

      // Render arena canvas
      const isCosmic = g.supernovaStage >= 1;
      const isStormMode = g.mode === 'tide';
      const isStormActive = isStormMode && g.tideTimer > 0;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      // Ambient space backdrop for Cosmic Storm mode and Supernova phase
      if (isStormMode || isCosmic) {
        const bgGrad = ctx.createRadialGradient(
          cssW * 0.5,
          cssH * 0.45,
          20,
          cssW * 0.5,
          cssH * 0.5,
          Math.max(cssW, cssH) * 0.78
        );
        if (isStormMode) {
          bgGrad.addColorStop(0, isCosmic ? '#0F3B4A' : '#082A38');
          bgGrad.addColorStop(0.52, isCosmic ? '#1A114A' : '#071D34');
          bgGrad.addColorStop(1, '#020714');
        } else {
          bgGrad.addColorStop(0, '#1E1148');
          bgGrad.addColorStop(0.55, '#0F1035');
          bgGrad.addColorStop(1, '#050718');
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, cssW, cssH);

        // Mode 2 Flowing Aurora Borealis Ribbons in outer sky
        if (isStormMode) {
          ctx.save();
          for (let band = 0; band < 3; band++) {
            const by = cssH * (0.2 + band * 0.28);
            const grad = ctx.createLinearGradient(0, by - 60, cssW, by + 60);
            grad.addColorStop(0, 'rgba(45, 212, 191, 0)');
            grad.addColorStop(0.35, band === 1 ? 'rgba(244, 114, 182, 0.14)' : 'rgba(45, 212, 191, 0.16)');
            grad.addColorStop(0.7, 'rgba(56, 189, 248, 0.15)');
            grad.addColorStop(1, 'rgba(99, 102, 241, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = isStormActive ? 46 : 32;
            ctx.beginPath();
            ctx.moveTo(0, by + Math.sin(timeSec * 0.9 + band) * 32);
            ctx.bezierCurveTo(
              cssW * 0.33,
              by - Math.cos(timeSec * 1.2 + band * 1.4) * 58,
              cssW * 0.66,
              by + Math.sin(timeSec * 1.1 + band * 2.1) * 58,
              cssW,
              by - Math.cos(timeSec * 0.8 + band) * 32
            );
            ctx.stroke();
          }
          ctx.restore();
        }

        // Starlight field: Mode 2 uses pulsing Aurora Pulsar Stars with cross-flares!
        for (let idx = 0; idx < STARFIELD_SEEDS.length; idx++) {
          const st = STARFIELD_SEEDS[idx];
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * st.speed * (isStormMode ? 1.35 : 1) + st.phase));
          const sx = st.nx * cssW;
          const sy = st.ny * cssH;
          ctx.globalAlpha = tw;
          const starCol = isStormMode
            ? idx % 4 === 0
              ? '#5EEAD4'
              : idx % 4 === 1
              ? '#38BDF8'
              : idx % 4 === 2
              ? '#F472B6'
              : '#FFFFFF'
            : st.color;
          ctx.fillStyle = starCol;
          ctx.beginPath();
          ctx.arc(sx, sy, st.size * (isStormMode ? 1.25 : 1.1), 0, Math.PI * 2);
          ctx.fill();

          // Cross-flare pulsar glow on Mode 2 stars
          if (isStormMode && idx % 5 === 0) {
            const flareR = st.size * (3.6 + 1.4 * Math.sin(timeSec * 4 + st.phase));
            ctx.strokeStyle = starCol;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(sx - flareR, sy);
            ctx.lineTo(sx + flareR, sy);
            ctx.moveTo(sx, sy - flareR);
            ctx.lineTo(sx, sy + flareR);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      } else {
        // Subtle sunlit atmosphere behind the glass jar in Sunny Realm
        const sunGlow = ctx.createRadialGradient(
          cssW * 0.82,
          cssH * 0.14,
          12,
          cssW * 0.82,
          cssH * 0.14,
          Math.max(cssW, cssH) * 0.58
        );
        sunGlow.addColorStop(0, 'rgba(253, 224, 71, 0.18)');
        sunGlow.addColorStop(0.45, 'rgba(251, 191, 36, 0.07)');
        sunGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = sunGlow;
        ctx.fillRect(0, 0, cssW, cssH);

        // Soft diagonal sunbeams
        ctx.save();
        for (let r = 0; r < 3; r++) {
          const offset = Math.sin(timeSec * 0.35 + r * 1.4) * 18;
          const beamGrad = ctx.createLinearGradient(cssW * (0.45 + r * 0.18), 0, cssW * (0.1 + r * 0.15), cssH);
          beamGrad.addColorStop(0, 'rgba(255, 251, 235, 0.26)');
          beamGrad.addColorStop(1, 'rgba(255, 251, 235, 0)');
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(cssW * (0.42 + r * 0.18) + offset, 0);
          ctx.lineTo(cssW * (0.52 + r * 0.18) + offset, 0);
          ctx.lineTo(cssW * (0.2 + r * 0.18) + offset, cssH);
          ctx.lineTo(cssW * (0.04 + r * 0.18) + offset, cssH);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      const stormSwayOffset = isStormActive
        ? g.tideDir * Math.sin((1 - g.tideTimer / TIDE_DURATION_SEC) * Math.PI) * 9
        : 0;
      const stormSwayAngle = isStormActive
        ? g.tideDir * Math.sin(timeSec * 4.5) * 0.016
        : 0;
      const shakeX = (g.shakeIntensity > 0 ? (Math.random() - 0.5) * g.shakeIntensity : 0) + stormSwayOffset;
      const shakeY = g.shakeIntensity > 0 ? (Math.random() - 0.5) * g.shakeIntensity : 0;
      const flipScaleX = g.flipAnim > 0 ? Math.max(0.06, Math.abs(Math.cos(g.flipAnim * Math.PI))) : 1;

      ctx.save();
      ctx.translate(cX + cW / 2 + shakeX, cY + shakeY);
      ctx.rotate(stormSwayAngle);
      ctx.scale(scale * flipScaleX, scale);
      ctx.translate(-g.arenaW / 2, 0);

      // Vessel / Cosmic Chamber body fill
      const vesselGrad = ctx.createLinearGradient(0, 0, 0, g.arenaH);
      if (isStormMode) {
        vesselGrad.addColorStop(0, isCosmic ? 'rgba(13, 56, 72, 0.78)' : 'rgba(8, 36, 54, 0.8)');
        vesselGrad.addColorStop(0.5, isCosmic ? 'rgba(20, 24, 72, 0.88)' : 'rgba(10, 26, 62, 0.88)');
        vesselGrad.addColorStop(1, isCosmic ? 'rgba(28, 12, 58, 0.94)' : 'rgba(7, 16, 44, 0.94)');
      } else if (isCosmic) {
        vesselGrad.addColorStop(0, 'rgba(28, 18, 68, 0.78)');
        vesselGrad.addColorStop(0.45, 'rgba(17, 24, 66, 0.88)');
        vesselGrad.addColorStop(1, 'rgba(11, 15, 48, 0.94)');
      } else {
        vesselGrad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
        vesselGrad.addColorStop(0.2, 'rgba(241, 248, 254, 0.85)');
        vesselGrad.addColorStop(1, 'rgba(225, 240, 250, 0.94)');
      }

      ctx.fillStyle = vesselGrad;
      ctx.beginPath();
      ctx.roundRect(0, 0, g.arenaW, g.arenaH, [12, 12, 24, 24]);
      ctx.fill();

      if (isCosmic || isStormMode) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(0, 0, g.arenaW, g.arenaH, [12, 12, 24, 24]);
        ctx.clip();

        // Swirling cosmic nebula glow clouds inside the arena
        const neb1 = ctx.createRadialGradient(
          g.arenaW * 0.25 + Math.sin(timeSec * (isStormMode ? 0.85 : 0.5)) * 34,
          g.arenaH * 0.35,
          10,
          g.arenaW * 0.3,
          g.arenaH * 0.4,
          g.arenaW * 0.58
        );
        neb1.addColorStop(
          0,
          isStormMode
            ? isCosmic
              ? 'rgba(45, 212, 191, 0.28)'
              : 'rgba(45, 212, 191, 0.18)'
            : 'rgba(232, 121, 249, 0.22)'
        );
        neb1.addColorStop(1, 'rgba(45, 212, 191, 0)');
        ctx.fillStyle = neb1;
        ctx.fillRect(0, 0, g.arenaW, g.arenaH);

        const neb2 = ctx.createRadialGradient(
          g.arenaW * 0.75 + Math.cos(timeSec * (isStormMode ? 0.75 : 0.4)) * 34,
          g.arenaH * 0.7,
          10,
          g.arenaW * 0.72,
          g.arenaH * 0.7,
          g.arenaW * 0.55
        );
        neb2.addColorStop(
          0,
          isStormMode
            ? isCosmic
              ? 'rgba(244, 114, 182, 0.26)'
              : 'rgba(56, 189, 248, 0.2)'
            : 'rgba(56, 189, 248, 0.24)'
        );
        neb2.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = neb2;
        ctx.fillRect(0, 0, g.arenaW, g.arenaH);

        // Twinkling constellation stars inside arena
        for (let i = 0; i < 36; i++) {
          const st = STARFIELD_SEEDS[i];
          const tw = 0.4 + 0.6 * Math.abs(Math.sin(timeSec * st.speed + st.phase));
          ctx.globalAlpha = tw * 0.9;
          ctx.fillStyle = isStormMode
            ? i % 3 === 0
              ? '#5EEAD4'
              : i % 3 === 1
              ? '#38BDF8'
              : '#F472B6'
            : st.color;
          const sx = st.nx * g.arenaW;
          const sy = st.ny * g.arenaH;
          ctx.beginPath();
          ctx.arc(sx, sy, st.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Mode 2 Active Cosmic Storm Wind & Aurora Ribbon Overlay
        if (isStormActive) {
          const stormPulse = 0.5 + 0.5 * Math.sin(timeSec * 11);
          const edgeGrad = ctx.createLinearGradient(
            g.tideDir === 1 ? 0 : g.arenaW,
            0,
            g.tideDir === 1 ? g.arenaW * 0.45 : g.arenaW * 0.55,
            0
          );
          edgeGrad.addColorStop(0, `rgba(94, 234, 212, ${0.26 * stormPulse})`);
          edgeGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = edgeGrad;
          ctx.fillRect(0, 0, g.arenaW, g.arenaH);

          // Flowing animated directional storm chevrons
          ctx.strokeStyle = 'rgba(94, 234, 212, 0.24)';
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          for (let row = 0; row < 4; row++) {
            const cyRow = OVERFLOW_Y + 85 + row * 110;
            const shift = ((timeSec * 240) % 90) * g.tideDir;
            for (let col = -1; col <= 4; col++) {
              const bx = ((col * 110 + shift + g.arenaW) % (g.arenaW + 90)) - 45;
              ctx.beginPath();
              ctx.moveTo(bx - g.tideDir * 12, cyRow - 12);
              ctx.lineTo(bx + g.tideDir * 6, cyRow);
              ctx.lineTo(bx - g.tideDir * 12, cyRow + 12);
              ctx.stroke();
            }
          }
        }

        // Cosmic Wind & Gust Particles inside chamber (Mode 2)
        for (const wp of g.windParticles) {
          ctx.save();
          ctx.globalAlpha = wp.alpha;
          ctx.strokeStyle = wp.color;
          ctx.lineWidth = wp.thickness;
          ctx.lineCap = 'round';
          ctx.beginPath();
          const tailX = wp.x - Math.sign(wp.vx || 1) * wp.length;
          const waveY = Math.sin(timeSec * 12 + wp.waveOffset) * (isStormActive ? 9 : 3);
          ctx.moveTo(tailX, wp.y - waveY);
          ctx.quadraticCurveTo((wp.x + tailX) * 0.5, wp.y + waveY, wp.x, wp.y);
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      } else {
        // Subtle sunlit abstract interior inside the glass jar
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(0, 0, g.arenaW, g.arenaH, [12, 12, 24, 24]);
        ctx.clip();

        // Warm upper sun wash + cool lower sky wash
        const jarSun = ctx.createRadialGradient(
          g.arenaW * 0.78 + Math.sin(timeSec * 0.3) * 14,
          g.arenaH * 0.18,
          8,
          g.arenaW * 0.78,
          g.arenaH * 0.2,
          g.arenaW * 0.78
        );
        jarSun.addColorStop(0, 'rgba(254, 240, 138, 0.26)');
        jarSun.addColorStop(0.55, 'rgba(253, 230, 138, 0.08)');
        jarSun.addColorStop(1, 'rgba(253, 230, 138, 0)');
        ctx.fillStyle = jarSun;
        ctx.fillRect(0, 0, g.arenaW, g.arenaH);

        const jarMist = ctx.createRadialGradient(
          g.arenaW * 0.22,
          g.arenaH * 0.82,
          10,
          g.arenaW * 0.22,
          g.arenaH * 0.82,
          g.arenaW * 0.65
        );
        jarMist.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
        jarMist.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = jarMist;
        ctx.fillRect(0, 0, g.arenaW, g.arenaH);

        // Barely-visible concentric sun arcs & faceted hexagon watermarks
        ctx.strokeStyle = 'rgba(217, 155, 56, 0.07)';
        ctx.lineWidth = 1.5;
        [0.42, 0.66, 0.92].forEach((rMult, idx) => {
          ctx.beginPath();
          ctx.arc(
            g.arenaW * 0.86,
            g.arenaH * 0.14,
            g.arenaW * rMult + Math.sin(timeSec * 0.5 + idx) * 4,
            Math.PI * 0.45,
            Math.PI * 1.08
          );
          ctx.stroke();
        });

        // Soft drifting sunlit bokeh hexagons
        const hexSpecs = [
          { nx: 0.24, ny: 0.34, r: 28, rot: 0.2, col: 'rgba(251, 191, 36, 0.055)' },
          { nx: 0.72, ny: 0.52, r: 36, rot: 0.6, col: 'rgba(56, 189, 248, 0.05)' },
          { nx: 0.35, ny: 0.74, r: 22, rot: 0.4, col: 'rgba(251, 191, 36, 0.05)' },
        ];
        hexSpecs.forEach((h, idx) => {
          const hx = h.nx * g.arenaW + Math.sin(timeSec * 0.4 + idx * 2) * 6;
          const hy = h.ny * g.arenaH + Math.cos(timeSec * 0.35 + idx * 1.5) * 6;
          ctx.fillStyle = h.col;
          ctx.beginPath();
          for (let s = 0; s < 6; s++) {
            const a = h.rot + timeSec * 0.06 * (idx % 2 === 0 ? 1 : -1) + (s * Math.PI * 2) / 6;
            const px = hx + Math.cos(a) * h.r;
            const py = hy + Math.sin(a) * h.r;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        });

        // Faint floating golden dust motes
        for (let m = 0; m < 12; m++) {
          const mx = ((m * 43 + 17) % 100) * 0.01 * g.arenaW + Math.sin(timeSec * 0.9 + m) * 7;
          const myBase = ((m * 61 + 29) % 100) * 0.01;
          const my = (((myBase - timeSec * 0.018) % 1 + 1) % 1) * (g.arenaH - OVERFLOW_Y) + OVERFLOW_Y;
          const alpha = 0.14 + 0.12 * Math.sin(timeSec * 2.2 + m * 1.7);
          ctx.fillStyle = m % 2 === 0 ? `rgba(245, 158, 11, ${alpha})` : `rgba(255, 255, 255, ${alpha + 0.12})`;
          ctx.beginPath();
          ctx.arc(mx, my, 1.4 + (m % 3) * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Subtle glossy glass highlight strip along left wall
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath();
        ctx.roundRect(10, OVERFLOW_Y, 8, g.arenaH - OVERFLOW_Y - 26, 4);
        ctx.fill();
        ctx.restore();
      }

      // Calibration ticks on glass
      ctx.strokeStyle = isStormMode
        ? 'rgba(94, 234, 212, 0.34)'
        : isCosmic
        ? 'rgba(103, 232, 249, 0.26)'
        : 'rgba(180, 125, 55, 0.22)';
      ctx.lineWidth = 1.2;
      for (let ty = OVERFLOW_Y + 34; ty < g.arenaH - 24; ty += 38) {
        const tickLen = (ty - OVERFLOW_Y) % 76 === 34 ? 12 : 6;
        ctx.beginPath();
        ctx.moveTo(5, ty);
        ctx.lineTo(5 + tickLen, ty);
        ctx.moveTo(g.arenaW - 5, ty);
        ctx.lineTo(g.arenaW - 5 - tickLen, ty);
        ctx.stroke();
      }

      // Overflow warning line
      const dangerActive = g.overflowTimer > 0.05 && !g.finaleAnim?.active;
      ctx.save();
      ctx.strokeStyle = dangerActive
        ? `rgba(244, 63, 94, ${0.7 + 0.3 * Math.sin(timeSec * 16)})`
        : isStormMode
        ? 'rgba(94, 234, 212, 0.45)'
        : isCosmic
        ? 'rgba(244, 114, 182, 0.42)'
        : 'rgba(225, 29, 72, 0.36)';
      ctx.lineWidth = dangerActive ? 2.5 : 1.8;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(8, OVERFLOW_Y);
      ctx.lineTo(g.arenaW - 8, OVERFLOW_Y);
      ctx.stroke();
      ctx.setLineDash([]);

      if (dangerActive) {
        const remaining = Math.max(0, OVERFLOW_SECONDS - g.overflowTimer).toFixed(1);
        const pct = Math.min(1, g.overflowTimer / OVERFLOW_SECONDS);
        ctx.fillStyle = 'rgba(225, 29, 72, 0.16)';
        ctx.fillRect(8, OVERFLOW_Y - 11, (g.arenaW - 16) * pct, 22);

        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.roundRect(g.arenaW / 2 - 76, OVERFLOW_Y - 13, 152, 24, 6);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = "700 11px 'JetBrains Mono', monospace";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${TEXTS[lang].dangerLabel}: ${remaining}s`, g.arenaW / 2, OVERFLOW_Y - 1);
      }
      ctx.restore();

      // Friendly golden/cyan/aurora link between nearby matching gem friends
      for (let i = 0; i < g.gems.length; i++) {
        const a = g.gems[i];
        for (let j = i + 1; j < g.gems.length; j++) {
          const b = g.gems[j];
          if (a.level !== b.level) continue;
          const dist = Math.hypot(b.x - a.x, b.y - a.y);
          const nearThreshold = a.radius + b.radius + 36;
          if (dist < nearThreshold) {
            const strength = 1 - Math.max(0, dist - (a.radius + b.radius)) / 36;
            ctx.save();
            ctx.strokeStyle = isStormMode
              ? `rgba(94, 234, 212, ${0.4 + strength * 0.55})`
              : isCosmic
              ? `rgba(103, 232, 249, ${0.35 + strength * 0.55})`
              : `rgba(245, 158, 11, ${0.28 + strength * 0.5})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Predictive landing ring + drop slider
      if (g.screen === 'PLAYING' && !g.isChiselMode && g.dropCooldown <= 0 && !g.finaleAnim?.active) {
        const curSpec = GEM_TIERS[g.currentLevel];
        const clampedAim = Math.max(
          curSpec.radius + 6,
          Math.min(g.arenaW - curSpec.radius - 6, g.aimX)
        );
        const landingY = computeDropLandingY(clampedAim, curSpec.radius, g.gems, g.arenaH);

        ctx.strokeStyle = isStormMode
          ? 'rgba(94, 234, 212, 0.5)'
          : isCosmic
          ? 'rgba(103, 232, 249, 0.45)'
          : 'rgba(180, 125, 55, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(14, 14);
        ctx.lineTo(g.arenaW - 14, 14);
        ctx.stroke();

        ctx.fillStyle = isStormMode ? '#5EEAD4' : isCosmic ? '#FEF08A' : '#D97706';
        ctx.beginPath();
        ctx.roundRect(clampedAim - 10, 9, 20, 10, 4);
        ctx.fill();

        ctx.save();
        ctx.strokeStyle = isStormMode
          ? 'rgba(94, 234, 212, 0.68)'
          : isCosmic
          ? 'rgba(254, 240, 138, 0.65)'
          : g.isCurrentGilded
          ? 'rgba(245, 158, 11, 0.65)'
          : 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(clampedAim, RAIL_Y + curSpec.radius);
        ctx.lineTo(clampedAim, Math.max(RAIL_Y + curSpec.radius, landingY - curSpec.radius));
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = isStormMode
          ? 'rgba(244, 114, 182, 0.6)'
          : isCosmic
          ? 'rgba(103, 232, 249, 0.55)'
          : g.isCurrentGilded
          ? 'rgba(245, 158, 11, 0.7)'
          : 'rgba(100, 116, 139, 0.32)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(clampedAim, landingY, curSpec.radius * 0.94, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawFacetedGem(ctx, clampedAim, RAIL_Y, curSpec.radius, g.currentLevel, 0, timeSec, {
          isGilded: g.isCurrentGilded,
          isCosmic,
          isStormMode,
        });
      }

      // Draw all gem friends inside the jar
      for (const gem of g.gems) {
        const isDanger = gem.age > 0.65 && gem.y - gem.radius < OVERFLOW_Y;
        const isTarget = g.isChiselMode && (g.hoveredGemId === gem.id || g.hoveredGemId === null);
        const isFalling = gem.age < 0.45 || gem.vy > 190;
        drawFacetedGem(ctx, gem.x, gem.y, gem.radius * gem.scale, gem.level, gem.angle, timeSec, {
          isDanger,
          isTarget,
          isGilded: gem.isGilded,
          isFalling,
          isCosmic,
          isStormMode,
        });
      }

      // Ripples
      for (const r of g.ripples) {
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.lineWidth = r.lineWidth;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Sparkle shards
      for (const p of g.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.8, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Frame border (Honey Oak/Brass OR Starlight Cosmic OR Aurora Pulsar Plasma)
      ctx.save();
      const frameGrad = ctx.createLinearGradient(0, 0, g.arenaW, g.arenaH);
      if (g.isChiselMode) {
        frameGrad.addColorStop(0, '#E11D48');
        frameGrad.addColorStop(1, '#9F1239');
      } else if (isStormMode) {
        frameGrad.addColorStop(0, '#5EEAD4');
        frameGrad.addColorStop(0.5, '#38BDF8');
        frameGrad.addColorStop(1, '#F472B6');
      } else if (isCosmic) {
        frameGrad.addColorStop(0, '#67E8F9');
        frameGrad.addColorStop(0.5, '#E879F9');
        frameGrad.addColorStop(1, '#FEF08A');
      } else {
        frameGrad.addColorStop(0, '#D99B38');
        frameGrad.addColorStop(0.5, '#B46F22');
        frameGrad.addColorStop(1, '#E5AC48');
      }
      ctx.strokeStyle = frameGrad;
      ctx.lineWidth = isCosmic || isStormMode ? 5.5 : 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2.5, OVERFLOW_Y - 12);
      ctx.lineTo(2.5, g.arenaH - 20);
      ctx.arcTo(2.5, g.arenaH - 2.5, 20, g.arenaH - 2.5, 18);
      ctx.lineTo(g.arenaW - 20, g.arenaH - 2.5);
      ctx.arcTo(g.arenaW - 2.5, g.arenaH - 2.5, g.arenaW - 2.5, g.arenaH - 20, 18);
      ctx.lineTo(g.arenaW - 2.5, OVERFLOW_Y - 12);
      ctx.stroke();

      ctx.fillStyle = isStormMode ? '#5EEAD4' : isCosmic ? '#FEF08A' : '#D99B38';
      [2.5, g.arenaW - 2.5].forEach((rx) => {
        ctx.beginPath();
        ctx.arc(rx, OVERFLOW_Y - 12, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // Stage 1 Supernova Shockwave & Starburst Flash Overlay
      if (g.stage1FlashTimer > 0) {
        const tNorm = g.stage1FlashTimer / 2.1;
        ctx.save();
        const flashGrad = ctx.createRadialGradient(
          g.arenaW / 2,
          g.arenaH * 0.5,
          10,
          g.arenaW / 2,
          g.arenaH * 0.5,
          g.arenaW * 0.85
        );
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${0.78 * tNorm})`);
        flashGrad.addColorStop(
          0.45,
          isStormMode ? `rgba(94, 234, 212, ${0.46 * tNorm})` : `rgba(253, 224, 71, ${0.42 * tNorm})`
        );
        flashGrad.addColorStop(
          0.8,
          isStormMode ? `rgba(244, 114, 182, ${0.26 * tNorm})` : `rgba(232, 121, 249, ${0.22 * tNorm})`
        );
        flashGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = flashGrad;
        ctx.fillRect(0, 0, g.arenaW, g.arenaH);
        ctx.restore();
      }

      // Floating score & combo popups
      for (const b of g.badges) {
        ctx.save();
        ctx.globalAlpha = b.alpha;
        ctx.translate(b.x, b.y);
        ctx.scale(b.scale, b.scale);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.font = "800 18px 'JetBrains Mono', monospace";
        ctx.strokeStyle = isCosmic || isStormMode ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)';
        ctx.lineWidth = 4.5;
        ctx.strokeText(b.text, 0, 0);
        ctx.fillStyle = b.color;
        ctx.fillText(b.text, 0, 0);

        if (b.subText) {
          ctx.font = "800 12px 'Manrope', sans-serif";
          ctx.strokeText(b.subText, 0, -19);
          ctx.fillStyle = isStormMode ? '#5EEAD4' : isCosmic ? '#67E8F9' : '#D97706';
          ctx.fillText(b.subText, 0, -19);
        }
        ctx.restore();
      }

      // First-drop gesture hint
      if (g.tutorialAlpha > 0.01 && !g.finaleAnim?.active) {
        ctx.save();
        ctx.globalAlpha = g.tutorialAlpha * 0.94;
        const hy = OVERFLOW_Y + 62;
        ctx.strokeStyle = isStormMode
          ? 'rgba(94, 234, 212, 0.7)'
          : isCosmic
          ? 'rgba(103, 232, 249, 0.65)'
          : 'rgba(217, 119, 6, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(g.arenaW * 0.22, hy);
        ctx.lineTo(g.arenaW * 0.78, hy);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.strokeStyle = isStormMode ? 'rgba(45, 212, 191, 0.8)' : 'rgba(217, 155, 56, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(g.arenaW / 2 - 158, hy + 18, 316, 28, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#1E293B';
        ctx.font = "700 12px 'Manrope', sans-serif";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(TEXTS[lang].tutorialHint, g.arenaW / 2, hy + 32);
        ctx.restore();
      }

      ctx.restore();

      // Stage 2 Universe Supernova Finale Sequence
      if (g.finaleAnim?.active) {
        const el = g.finaleAnim.elapsed;
        const dur = g.finaleAnim.duration;
        const p = Math.min(1, el / dur);
        const cx = cssW * 0.5;
        const cy = cssH * 0.5;
        const maxR = Math.hypot(cssW, cssH) * 0.72;

        ctx.save();

        // Phase 1 (0 - 0.9s): Gravitational Twin-Star Spiral Convergence
        if (el < 0.92) {
          const q = el / 0.92;
          const ease = q * q;
          ctx.fillStyle = isStormMode ? `rgba(4, 24, 34, ${0.5 * q})` : `rgba(7, 10, 38, ${0.45 * q})`;
          ctx.fillRect(0, 0, cssW, cssH);

          // Glowing spiral arms pulling to center
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(el * (isStormMode ? -6.2 : 5.2));
          for (let arm = 0; arm < 6; arm++) {
            const a = (arm * Math.PI * 2) / 6;
            const rLen = maxR * 0.45 * (1 - ease * 0.7);
            ctx.strokeStyle = isStormMode
              ? arm % 2 === 0
                ? 'rgba(94, 234, 212, 0.78)'
                : 'rgba(244, 114, 182, 0.72)'
              : arm % 2 === 0
              ? 'rgba(253, 224, 71, 0.7)'
              : 'rgba(103, 232, 249, 0.7)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * rLen, Math.sin(a) * rLen);
            ctx.quadraticCurveTo(Math.cos(a + 0.9) * rLen * 0.5, Math.sin(a + 0.9) * rLen * 0.5, 0, 0);
            ctx.stroke();
          }
          ctx.restore();

          // Orbiting pair of Starry Imperial Crown Gems converging into core
          const orbitR = (1 - ease) * Math.min(cssW, cssH) * 0.22;
          const orbitAngle = el * 8.5;
          const gR = Math.max(36, Math.min(cssW, cssH) * 0.1) * (1 + ease * 0.25);
          drawFacetedGem(ctx, cx + Math.cos(orbitAngle) * orbitR, cy + Math.sin(orbitAngle) * orbitR, gR, 10, orbitAngle, timeSec, {
            isCosmic: true,
            isStormMode,
          });
          drawFacetedGem(ctx, cx - Math.cos(orbitAngle) * orbitR, cy - Math.sin(orbitAngle) * orbitR, gR, 10, -orbitAngle, timeSec, {
            isCosmic: true,
            isStormMode,
          });

          const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 35 + ease * 110);
          coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.45 + ease * 0.55})`);
          coreGrad.addColorStop(
            0.6,
            isStormMode ? `rgba(94, 234, 212, ${0.42 * ease})` : `rgba(253, 224, 71, ${0.35 * ease})`
          );
          coreGrad.addColorStop(1, 'rgba(232, 121, 249, 0)');
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, 35 + ease * 110, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Phase 2 & 3 (0.92s - 4.3s): Universe Supernova explosion and celebration
          const tPost = el - 0.92;
          const fadeFlash = Math.max(0, 1 - tPost / 0.85);

          // Deep swirling cosmic sky
          const uniGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, maxR);
          if (isStormMode) {
            uniGrad.addColorStop(0, '#0F4C5C');
            uniGrad.addColorStop(0.45, '#17154B');
            uniGrad.addColorStop(1, '#020714');
          } else {
            uniGrad.addColorStop(0, '#3B0764');
            uniGrad.addColorStop(0.45, '#1E1B4B');
            uniGrad.addColorStop(1, '#030712');
          }
          ctx.globalAlpha = Math.min(1, tPost * 3.5);
          ctx.fillStyle = uniGrad;
          ctx.fillRect(0, 0, cssW, cssH);
          ctx.globalAlpha = 1;

          // Swirling rotating galaxy rays
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(tPost * (isStormMode ? -0.62 : 0.48));
          for (let ray = 0; ray < 16; ray++) {
            const ra = (ray * Math.PI * 2) / 16;
            ctx.fillStyle = isStormMode
              ? ray % 3 === 0
                ? 'rgba(94, 234, 212, 0.18)'
                : ray % 3 === 1
                ? 'rgba(56, 189, 248, 0.15)'
                : 'rgba(244, 114, 182, 0.15)'
              : ray % 3 === 0
              ? 'rgba(253, 224, 71, 0.16)'
              : ray % 3 === 1
              ? 'rgba(103, 232, 249, 0.14)'
              : 'rgba(232, 121, 249, 0.14)';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, maxR * 1.1, ra - 0.06, ra + 0.06);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // Giant expanding supernova shockwaves
          [0, 0.18, 0.36, 0.56].forEach((delay, idx) => {
            const age = tPost - delay;
            if (age > 0 && age < 2.2) {
              const r = (age / 2.2) * maxR * 1.35;
              const alpha = Math.max(0, 1 - age / 2.2);
              ctx.strokeStyle = isStormMode
                ? ['#FFFFFF', '#5EEAD4', '#38BDF8', '#F472B6'][idx]
                : ['#FFFFFF', '#FEF08A', '#67E8F9', '#E879F9'][idx];
              ctx.globalAlpha = alpha * 0.85;
              ctx.lineWidth = 10 * alpha + 2;
              ctx.beginPath();
              ctx.arc(cx, cy, r, 0, Math.PI * 2);
              ctx.stroke();
            }
          });
          ctx.globalAlpha = 1;

          // 24 blazing shooting stars / comets rocketing across the universe
          for (let c = 0; c < 24; c++) {
            const angle = (c * Math.PI * 2) / 24 + (c % 3) * 0.15;
            const speed = 260 + (c % 5) * 95;
            const dist = (tPost * speed) % (maxR * 1.15);
            const sx = cx + Math.cos(angle) * dist;
            const sy = cy + Math.sin(angle) * dist;
            const tail = 34 + (c % 4) * 14;
            ctx.strokeStyle = isStormMode
              ? c % 3 === 0
                ? '#5EEAD4'
                : c % 3 === 1
                ? '#38BDF8'
                : '#F472B6'
              : c % 3 === 0
              ? '#FEF08A'
              : c % 3 === 1
              ? '#67E8F9'
              : '#F472B6';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - Math.cos(angle) * tail, sy - Math.sin(angle) * tail);
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Dancing ring of all 11 cheerful Cosmic Gem Friends celebrating!
          const ringR = Math.min(cssW, cssH) * 0.31 * Math.min(1, tPost / 0.8);
          for (let gIdx = 0; gIdx < GEM_TIERS.length - 1; gIdx++) {
            const a = (gIdx * Math.PI * 2) / (GEM_TIERS.length - 1) + tPost * (isStormMode ? -0.95 : 0.85);
            const gx = cx + Math.cos(a) * ringR;
            const gy = cy + Math.sin(a) * ringR + Math.sin(tPost * 6 + gIdx) * 8;
            const gr = Math.max(18, Math.min(cssW, cssH) * 0.048);
            drawFacetedGem(ctx, gx, gy, gr, gIdx, Math.sin(tPost * 4 + gIdx) * 0.2, timeSec, {
              isCosmic: true,
              isStormMode,
              isFalling: true,
            });
          }

          // Giant Radiant Hero Crown Diamond in the center!
          const heroScale = Math.min(1, tPost / 0.55) * (1 + 0.06 * Math.sin(tPost * 6));
          const heroR = Math.max(46, Math.min(cssW, cssH) * 0.135) * heroScale;
          drawFacetedGem(ctx, cx, cy, heroR, 10, Math.sin(tPost * 2.5) * 0.1, timeSec, {
            isCosmic: true,
            isStormMode,
            isGilded: true,
            isFalling: true,
          });

          // Initial bright Big-Bang flash
          if (fadeFlash > 0.01) {
            ctx.fillStyle = isStormMode
              ? `rgba(224, 255, 252, ${fadeFlash * 0.92})`
              : `rgba(255, 252, 235, ${fadeFlash * 0.92})`;
            ctx.fillRect(0, 0, cssW, cssH);
          }

          // Celebratory Cartoon Title Banner during Universe Rebirth
          if (tPost > 0.55) {
            const bAlpha = Math.min(1, (tPost - 0.55) * 2.2) * (p > 0.95 ? (1 - p) * 20 : 1);
            ctx.save();
            ctx.globalAlpha = Math.max(0, bAlpha);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = `900 ${Math.max(20, Math.round(cssW * 0.045))}px 'Unbounded', sans-serif`;
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.lineWidth = 6;
            const bannerY = Math.max(48, cy - heroR - 58);
            const bannerText = isStormMode
              ? TEXTS[lang].supernovaFinaleStormBanner
              : TEXTS[lang].supernovaFinaleBanner;
            ctx.strokeText(bannerText, cx, bannerY);
            ctx.fillStyle = isStormMode ? '#5EEAD4' : '#FEF08A';
            ctx.fillText(bannerText, cx, bannerY);
            ctx.restore();
          }
        }
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [addScore, lang, spawnGemShards, syncProfileSave]);

  const currentBest = mode === 'classic' ? profile.bestClassic : profile.bestTide;
  const orderGemSpec = GEM_TIERS[activeOrder.targetLevel] || GEM_TIERS[0];
  const isStorm = mode === 'tide';
  const isDarkSpace = screen === 'TITLE' ? isStorm : isCosmicArena || isStorm;

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden flex flex-col select-none touch-none transition-colors duration-700 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${
        isDarkSpace
          ? isStorm
            ? isCosmicArena && screen !== 'TITLE'
              ? 'bg-gradient-to-b from-[#020B18] via-[#0B2D39] to-[#260D46] text-[#F8FAFC]'
              : 'bg-gradient-to-b from-[#03131E] via-[#082B3A] to-[#14123D] text-[#F8FAFC]'
            : 'bg-gradient-to-b from-[#070B24] via-[#130D3A] to-[#1E1148] text-[#F8FAFC]'
          : 'bg-gradient-to-b from-[#E3F2FD] via-[#F2F7FB] to-[#FAF0DC] text-[#1E293B]'
      }`}
    >
      {/* Decorative twinkling stars when Cosmic Storm is selected on Title screen */}
      {screen === 'TITLE' && isStorm && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-70" aria-hidden="true">
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-teal-400/15 blur-3xl" />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-pink-500/15 blur-3xl" />
        </div>
      )}

      {/* TITLE / HUB SCREEN */}
      {screen === 'TITLE' && (
        <main
          className={`touch-scroll relative z-10 flex-1 w-full max-w-4xl mx-auto px-4 pb-5 flex flex-col justify-between overflow-y-auto ${
            hasNativeCapsule ? 'pt-11 sm:pt-5' : 'pt-4'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className={`flex items-center gap-2.5 text-xs ${isStorm ? 'text-cyan-100/80' : 'text-[#475569]'}`}>
              <span className="font-mono-num">
                {t.best}:{' '}
                <strong className={isStorm ? 'text-[#5EEAD4]' : 'text-[#B45309]'}>
                  {Math.max(profile.bestClassic, profile.bestTide)}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {t.discovered}: <strong className={isStorm ? 'text-white' : 'text-[#1E293B]'}>{profile.unlockedMaxLevel + 1}/11</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRules(true)}
                aria-label={t.howToBtn}
                className={`h-10 px-3 rounded-lg border text-xs font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  isStorm
                    ? 'bg-[#072636]/90 border-teal-400/45 hover:border-teal-300 text-teal-100'
                    : 'bg-white/90 border-[#D8C5A0] hover:border-[#D97706] text-[#1E293B]'
                }`}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="12" cy="12" r="9" />
                  <path strokeLinecap="round" d="M9.5 9.5a2.5 2.5 0 014.8.8c0 1.6-2.3 2-2.3 3.7" />
                  <circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none" />
                </svg>
                <span className="hidden sm:inline">{t.howToBtn}</span>
              </button>
              <button
                type="button"
                onClick={toggleLang}
                className={`h-10 px-3 rounded-lg border text-xs font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isStorm
                    ? 'bg-[#072636]/90 border-teal-400/45 hover:border-teal-300 text-white'
                    : 'bg-white/90 border-[#D8C5A0] hover:border-[#D97706] text-[#1E293B]'
                }`}
              >
                {lang}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? t.soundOff : t.soundOn}
                className={`h-10 px-3 rounded-lg border text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isStorm
                    ? 'bg-[#072636]/90 border-teal-400/45 hover:border-teal-300 text-white'
                    : 'bg-white/90 border-[#D8C5A0] hover:border-[#D97706] text-[#1E293B]'
                }`}
              >
                {isMuted ? (
                  <svg className="w-4 h-4 text-[#FB7185]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6" />
                  </svg>
                ) : (
                  <svg className={`w-4 h-4 ${isStorm ? 'text-[#5EEAD4]' : 'text-[#D97706]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14" />
                  </svg>
                )}
                <span className="hidden sm:inline">{isMuted ? t.soundOff : t.soundOn}</span>
              </button>
            </div>
          </div>

          <div className="my-auto py-4 flex flex-col items-center text-center gap-5">
            <div
              className={`w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border-2 shadow-lg shrink-0 transition-colors ${
                isStorm ? 'border-[#5EEAD4] bg-[#072636]' : 'border-[#E2A83E] bg-white'
              }`}
            >
              <img
                src={emblemCrestUrl}
                alt={t.gameTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="max-w-lg">
              <h1
                className={`font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance transition-colors ${
                  isStorm ? 'text-[#5EEAD4]' : 'text-[#1E293B]'
                }`}
              >
                {t.gameTitle}
              </h1>
              <p className={`mt-2 text-sm sm:text-base leading-relaxed ${isStorm ? 'text-cyan-100/85' : 'text-[#475569]'}`}>
                {t.subtitle}
              </p>
            </div>

            <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              <button
                type="button"
                onClick={() => setMode('classic')}
                className={`p-4 rounded-xl border-2 shadow-sm transition-all cursor-pointer ${
                  mode === 'classic'
                    ? 'bg-[#FFFBEB] border-[#F59E0B] text-[#1E293B]'
                    : isStorm
                    ? 'bg-[#082433]/75 border-teal-400/25 hover:border-amber-300/60 text-slate-200'
                    : 'bg-white/90 border-[#DFCFAF] hover:border-[#D99B38] text-[#1E293B]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold">
                    {t.modeClassicTitle}
                  </span>
                  <span className={`font-mono-num text-xs font-bold ${mode === 'classic' ? 'text-[#B45309]' : 'text-amber-300'}`}>
                    {t.best}: {profile.bestClassic}
                  </span>
                </div>
                <p className={`mt-1.5 text-xs leading-snug ${mode === 'classic' ? 'text-[#475569]' : 'text-cyan-100/75'}`}>
                  {t.modeClassicDesc}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('tide')}
                className={`p-4 rounded-xl border-2 shadow-sm transition-all cursor-pointer ${
                  mode === 'tide'
                    ? 'bg-gradient-to-br from-[#083044] to-[#1D1652] border-[#5EEAD4] text-white shadow-md'
                    : 'bg-white/90 border-[#B8DCE5] hover:border-[#2DD4BF] text-[#0F172A]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-display text-sm font-bold ${mode === 'tide' ? 'text-[#5EEAD4]' : 'text-[#0F172A]'}`}>
                    {t.modeTideTitle}
                  </span>
                  <span className={`font-mono-num text-xs font-bold ${mode === 'tide' ? 'text-[#F472B6]' : 'text-[#0D9488]'}`}>
                    {t.best}: {profile.bestTide}
                  </span>
                </div>
                <p className={`mt-1.5 text-xs leading-snug ${mode === 'tide' ? 'text-cyan-100/90' : 'text-[#475569]'}`}>
                  {t.modeTideDesc}
                </p>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  resetBoardForPlay(mode);
                }}
                className={`flex-1 min-w-[180px] h-12 px-6 rounded-xl font-display text-sm sm:text-base font-bold shadow-md transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                  isStorm
                    ? 'bg-gradient-to-r from-[#2DD4BF] to-[#38BDF8] hover:from-[#5EEAD4] hover:to-[#67E8F9] text-[#042F2E]'
                    : 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#261602]'
                }`}
              >
                {t.playBtn}
              </button>

              <button
                type="button"
                onClick={() => setShowAtlas(true)}
                className={`h-12 px-5 rounded-xl border text-sm font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isStorm
                    ? 'bg-[#072636]/90 hover:bg-[#0A3449] border-teal-400/50 text-teal-100'
                    : 'bg-white hover:bg-[#FFFBEB] border-[#D8C5A0] text-[#1E293B]'
                }`}
              >
                {t.atlasBtn}
              </button>
            </div>
          </div>

          <footer
            className={`pt-2 border-t flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs ${
              isStorm ? 'border-teal-400/25 text-cyan-100/70' : 'border-[#DFCFAF] text-[#64748B]'
            }`}
          >
            <span className="font-mono-num">
              {t.statsOrders}: {profile.ordersCompleted}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              {t.statsMerges}: {profile.totalMerges}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{t.controlsHint}</span>
          </footer>
        </main>
      )}

      {/* ACTIVE GAMEPLAY WORKBENCH */}
      {screen !== 'TITLE' && (
        <div
          className={`relative z-10 flex-1 w-full max-w-5xl mx-auto flex flex-col lg:flex-row items-stretch min-h-0 px-2.5 sm:px-4 pb-2 gap-2.5 lg:gap-6 ${
            hasNativeCapsule ? 'pt-10 lg:pt-2' : 'pt-2'
          }`}
        >
          {/* MAIN COLUMN */}
          <div className="flex-1 flex flex-col min-h-0 min-w-0">
            <header
              className={`lg:hidden flex items-center justify-between gap-2 pb-1.5 border-b shrink-0 ${
                isStorm ? 'border-teal-400/30' : isDarkSpace ? 'border-indigo-400/30' : 'border-[#DFCFAF]'
              }`}
            >
              <div className="flex items-baseline gap-3 min-w-0">
                <div>
                  <div className={`text-[10px] font-bold ${isStorm ? 'text-teal-200' : isDarkSpace ? 'text-cyan-200' : 'text-[#64748B]'}`}>
                    {t.score}
                  </div>
                  <div
                    className={`font-mono-num text-lg font-bold leading-none ${
                      isDarkSpace ? 'text-white' : 'text-[#1E293B]'
                    }`}
                  >
                    {score}
                  </div>
                </div>
                <div className={`h-6 w-px ${isStorm ? 'bg-teal-400/30' : isDarkSpace ? 'bg-indigo-400/30' : 'bg-[#DFCFAF]'}`} aria-hidden="true" />
                <div>
                  <div className={`text-[10px] font-bold ${isStorm ? 'text-pink-300' : isDarkSpace ? 'text-amber-300' : 'text-[#B45309]'}`}>
                    {t.best}
                  </div>
                  <div
                    className={`font-mono-num text-base font-bold leading-none ${
                      isStorm ? 'text-teal-300' : isDarkSpace ? 'text-amber-300' : 'text-[#D97706]'
                    }`}
                  >
                    {currentBest}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleHoldSwap}
                  disabled={!canSwapHold || isChiselMode}
                  title={t.hold}
                  className={`h-11 px-2 rounded-lg border flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs ${
                    isDarkSpace
                      ? canSwapHold
                        ? isStorm
                          ? 'bg-[#072636]/90 border-teal-300/60 text-white'
                          : 'bg-indigo-950/85 border-cyan-300/60 text-white'
                        : 'bg-slate-900/50 border-teal-500/25 opacity-55'
                      : canSwapHold
                      ? 'bg-white border-[#D99B38] hover:bg-[#FFFBEB]'
                      : 'bg-white/60 border-[#DFCFAF] opacity-55'
                  }`}
                >
                  <span className={`text-[10px] font-bold ${isDarkSpace ? 'text-cyan-200' : 'text-[#64748B]'}`}>
                    {t.hold}
                  </span>
                  {holdLevel !== null ? (
                    <GemSwatchCanvas level={holdLevel} size={26} isCosmic={isCosmicArena} isStormMode={isStorm} />
                  ) : (
                    <span className={`w-[26px] h-[26px] rounded border border-dashed flex items-center justify-center text-[11px] ${isStorm ? 'border-teal-400 text-teal-300' : 'border-[#D99B38] text-[#F59E0B]'}`}>
                      ⇄
                    </span>
                  )}
                </button>

                <div
                  className={`h-11 px-2 rounded-lg border flex items-center gap-1 shrink-0 shadow-xs ${
                    isStorm
                      ? 'bg-[#072636]/90 border-pink-400/50'
                      : isDarkSpace
                      ? 'bg-indigo-950/85 border-fuchsia-400/50'
                      : 'bg-white/90 border-[#DFCFAF]'
                  }`}
                >
                  <span className={`text-[10px] font-bold ${isDarkSpace ? 'text-cyan-200' : 'text-[#64748B]'}`}>
                    {t.next}
                  </span>
                  <GemSwatchCanvas
                    level={nextLevel}
                    size={26}
                    isGilded={surgePercent >= 100}
                    isCosmic={isCosmicArena}
                    isStormMode={isStorm}
                  />
                </div>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? t.soundOff : t.soundOn}
                  className={`h-11 w-10 rounded-lg border flex items-center justify-center shadow-xs cursor-pointer shrink-0 ${
                    isStorm
                      ? 'bg-[#072636]/90 border-teal-400/40 text-white'
                      : isDarkSpace
                      ? 'bg-indigo-950/85 border-indigo-400/40 text-white'
                      : 'bg-white/90 border-[#DFCFAF] text-[#1E293B]'
                  }`}
                >
                  {isMuted ? (
                    <svg className="w-4 h-4 text-[#FB7185]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6" />
                    </svg>
                  ) : (
                    <svg className={`w-4 h-4 ${isStorm ? 'text-[#5EEAD4]' : 'text-[#FBBF24]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 010 7.07" />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleTogglePause}
                  aria-label={t.pauseBtn}
                  className={`h-11 w-10 rounded-lg border flex items-center justify-center shadow-xs cursor-pointer shrink-0 ${
                    isStorm
                      ? 'bg-[#072636]/90 border-teal-400/40 text-white'
                      : isDarkSpace
                      ? 'bg-indigo-950/85 border-indigo-400/40 text-white'
                      : 'bg-white/90 border-[#DFCFAF] text-[#1E293B]'
                  }`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                </button>
              </div>
            </header>

            {/* Mobile Goal & Spark Strip */}
            <div
              className={`lg:hidden py-1.5 flex items-center justify-between gap-2 text-xs border-b shrink-0 ${
                isStorm ? 'border-teal-400/30' : isDarkSpace ? 'border-indigo-400/30' : 'border-[#DFCFAF]'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {activeOrder.kind === 'merge_tier' ? (
                  <>
                    <GemSwatchCanvas level={activeOrder.targetLevel} size={22} isCosmic={isCosmicArena} isStormMode={isStorm} />
                    <span className={`truncate font-bold ${isDarkSpace ? 'text-white' : 'text-[#1E293B]'}`}>
                      {t.orderMerge}: {lang === 'RU' ? orderGemSpec.nameRu : orderGemSpec.nameEn}
                    </span>
                  </>
                ) : (
                  <span className={`truncate font-bold ${isDarkSpace ? 'text-white' : 'text-[#1E293B]'}`}>
                    {t.orderCombo} ×{activeOrder.targetCount}
                  </span>
                )}
                <span className={`font-mono-num font-bold shrink-0 ${isStorm ? 'text-teal-300' : isDarkSpace ? 'text-amber-300' : 'text-[#B45309]'}`}>
                  {activeOrder.progress}/{activeOrder.targetCount}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {mode === 'tide' && (
                  <span className={`font-mono-num text-[11px] font-bold ${tideState.active ? 'text-[#F472B6]' : 'text-[#5EEAD4]'}`}>
                    {tideState.active
                      ? tideState.dir === 1
                        ? t.tideRight
                        : t.tideLeft
                      : `${t.tideSoon}: ${tideState.dropsLeft}`}
                  </span>
                )}
                <div className="flex items-center gap-1.5">
                  <span className={`text-[11px] font-semibold ${isDarkSpace ? 'text-cyan-200' : 'text-[#64748B]'}`}>
                    {t.surgeLabel}
                  </span>
                  <div
                    className={`w-14 h-2.5 rounded-sm border overflow-hidden ${
                      isStorm
                        ? 'bg-[#041824] border-teal-400/45'
                        : isDarkSpace
                        ? 'bg-indigo-950 border-cyan-400/40'
                        : 'bg-white border-[#D8C5A0]'
                    }`}
                  >
                    <div
                      className={`h-full transition-all duration-200 ${isStorm ? 'bg-[#2DD4BF]' : 'bg-[#F59E0B]'}`}
                      style={{ width: `${Math.min(100, surgePercent)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {isChiselMode && (
              <div className="my-1 px-3 py-1.5 rounded-lg bg-[#E11D48] text-white text-xs font-bold flex items-center justify-between gap-2 shadow-sm shrink-0">
                <span className="truncate">{t.chiselBanner}</span>
                <button
                  type="button"
                  onClick={() => {
                    gameRef.current.isChiselMode = false;
                    setIsChiselMode(false);
                  }}
                  className="px-2.5 py-1 rounded bg-[#9F1239] hover:bg-[#881337] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
              </div>
            )}

            {/* Main Glass Jar Canvas */}
            <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden">
              <canvas
                ref={mainCanvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`w-full h-full block ${isChiselMode ? 'cursor-crosshair' : 'cursor-pointer'}`}
              />
            </div>

            {/* Mobile Bottom Panel */}
            <footer className="lg:hidden pt-1 pb-1.5 flex flex-col gap-2 shrink-0">
              <div
                className={`flex items-center justify-between gap-0.5 px-1.5 py-1 rounded-xl border shadow-xs ${
                  isStorm
                    ? 'bg-[#072636]/90 border-teal-400/40'
                    : isDarkSpace
                    ? 'bg-indigo-950/85 border-indigo-400/40'
                    : 'bg-white/85 border-[#DFCFAF]'
                }`}
              >
                {GEM_TIERS.map((spec, idx) => (
                  <div
                    key={spec.level}
                    title={`${spec.roman}. ${lang === 'RU' ? spec.nameRu : spec.nameEn}`}
                    className="flex items-center justify-center"
                  >
                    <GemSwatchCanvas
                      level={idx}
                      size={23}
                      locked={idx > profile.unlockedMaxLevel}
                      isCosmic={isCosmicArena}
                      isStormMode={isStorm}
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleShakeTool}
                  disabled={gemCount === 0}
                  className="h-12 px-3 rounded-xl bg-[#E7F9F1] hover:bg-[#D4F4E5] disabled:opacity-45 disabled:pointer-events-none border-2 border-[#34D399] text-[#065F46] font-bold flex items-center justify-between gap-2 shadow-xs transition-transform active:scale-95 cursor-pointer"
                >
                  <span className="text-sm truncate whitespace-nowrap">{t.shakeBtn}</span>
                  <span className="font-mono-num text-xs font-extrabold text-[#047857] whitespace-nowrap shrink-0">
                    {shakeCharges > 0 ? `×${shakeCharges}` : `+7 · ${t.adShort}`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleChiselTool}
                  disabled={gemCount === 0 && !isChiselMode}
                  className={`h-12 px-3 rounded-xl border-2 font-bold flex items-center justify-between gap-2 shadow-xs transition-transform active:scale-95 disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${
                    isChiselMode
                      ? 'bg-[#E11D48] border-[#9F1239] text-white'
                      : 'bg-[#FFF0F3] hover:bg-[#FFE0E6] border-[#FB7185] text-[#9F1239]'
                  }`}
                >
                  <span className="text-sm truncate whitespace-nowrap">{t.chiselBtn}</span>
                  <span
                    className={`font-mono-num text-xs font-extrabold whitespace-nowrap shrink-0 ${
                      isChiselMode ? 'text-white' : 'text-[#BE123C]'
                    }`}
                  >
                    {chiselCharges > 0 ? `×${chiselCharges}` : `+3 · ${t.adShort}`}
                  </span>
                </button>
              </div>
            </footer>
          </div>

          {/* DESKTOP SIDEBAR LEDGER */}
          <aside
            className={`hidden lg:flex w-80 shrink-0 flex-col justify-between py-3 px-4 rounded-2xl border shadow-md transition-colors duration-700 ${
              isStorm
                ? 'bg-[#06202E]/92 border-teal-400/45 text-white'
                : isDarkSpace
                ? 'bg-[#0F1338]/90 border-cyan-400/40 text-white'
                : 'bg-white/92 border-[#DFCFAF] text-[#1E293B]'
            }`}
          >
            <div className="flex flex-col gap-4">
              <div
                className={`flex items-center justify-between gap-2 pb-3 border-b ${
                  isStorm ? 'border-teal-400/30' : isDarkSpace ? 'border-indigo-400/30' : 'border-[#EFE3CC]'
                }`}
              >
                <span className={`font-display text-sm font-bold truncate ${isStorm ? 'text-[#5EEAD4]' : isDarkSpace ? 'text-amber-300' : 'text-[#1E293B]'}`}>
                  {isStorm ? t.modeTideTitle : t.gameTitle}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={toggleLang}
                    className={`h-9 px-2.5 rounded-lg border text-xs font-bold cursor-pointer whitespace-nowrap ${
                      isStorm
                        ? 'bg-[#0A3042] border-teal-400/40 text-white hover:border-teal-300'
                        : isDarkSpace
                        ? 'bg-indigo-900/80 border-indigo-400/40 text-white hover:border-cyan-300'
                        : 'bg-[#FAF5EB] border-[#DFCFAF] hover:border-[#D97706] text-[#1E293B]'
                    }`}
                  >
                    {lang}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? t.soundOff : t.soundOn}
                    className={`h-9 w-9 rounded-lg border flex items-center justify-center cursor-pointer ${
                      isStorm
                        ? 'bg-[#0A3042] border-teal-400/40 hover:border-teal-300'
                        : isDarkSpace
                        ? 'bg-indigo-900/80 border-indigo-400/40 hover:border-cyan-300'
                        : 'bg-[#FAF5EB] border-[#DFCFAF] hover:border-[#D97706]'
                    }`}
                  >
                    {isMuted ? (
                      <svg className="w-4 h-4 text-[#FB7185]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6" />
                      </svg>
                    ) : (
                      <svg className={`w-4 h-4 ${isStorm ? 'text-[#5EEAD4]' : 'text-[#FBBF24]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 010 7.07" />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    aria-label={t.pauseBtn}
                    className={`h-9 px-2.5 rounded-lg border text-xs font-bold cursor-pointer whitespace-nowrap ${
                      isStorm
                        ? 'bg-[#0A3042] border-teal-400/40 text-white hover:border-teal-300'
                        : isDarkSpace
                        ? 'bg-indigo-900/80 border-indigo-400/40 text-white hover:border-cyan-300'
                        : 'bg-[#FAF5EB] border-[#DFCFAF] hover:border-[#D97706] text-[#1E293B]'
                    }`}
                  >
                    {t.pauseBtn}
                  </button>
                </div>
              </div>

              <div
                className={`grid grid-cols-2 gap-4 pb-3 border-b ${
                  isStorm ? 'border-teal-400/30' : isDarkSpace ? 'border-indigo-400/30' : 'border-[#EFE3CC]'
                }`}
              >
                <div>
                  <div className={`text-xs font-bold ${isStorm ? 'text-teal-200' : isDarkSpace ? 'text-cyan-200' : 'text-[#64748B]'}`}>{t.score}</div>
                  <div className={`font-mono-num text-2xl font-bold mt-0.5 ${isDarkSpace ? 'text-white' : 'text-[#1E293B]'}`}>
                    {score}
                  </div>
                </div>
                <div>
                  <div className={`text-xs font-bold ${isStorm ? 'text-pink-300' : isDarkSpace ? 'text-amber-300' : 'text-[#B45309]'}`}>{t.best}</div>
                  <div className={`font-mono-num text-2xl font-bold mt-0.5 ${isStorm ? 'text-teal-300' : isDarkSpace ? 'text-amber-300' : 'text-[#D97706]'}`}>
                    {currentBest}
                  </div>
                </div>
              </div>

              <div
                className={`grid grid-cols-2 gap-3 pb-3 border-b ${
                  isStorm ? 'border-teal-400/30' : isDarkSpace ? 'border-indigo-400/30' : 'border-[#EFE3CC]'
                }`}
              >
                <div
                  className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 ${
                    isStorm
                      ? 'bg-[#072636]/80 border-teal-400/35'
                      : isDarkSpace
                      ? 'bg-indigo-950/75 border-cyan-400/35'
                      : 'bg-[#F8FAFC] border-[#E2E8F0]'
                  }`}
                >
                  <span className={`text-xs font-bold ${isDarkSpace ? 'text-cyan-200' : 'text-[#64748B]'}`}>{t.next}</span>
                  <GemSwatchCanvas
                    level={nextLevel}
                    size={42}
                    isGilded={surgePercent >= 100}
                    isCosmic={isCosmicArena}
                    isStormMode={isStorm}
                  />
                  <span className={`text-[11px] font-semibold truncate max-w-full ${isDarkSpace ? 'text-slate-100' : 'text-[#334155]'}`}>
                    {lang === 'RU' ? GEM_TIERS[nextLevel].nameRu : GEM_TIERS[nextLevel].nameEn}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleHoldSwap}
                  disabled={!canSwapHold || isChiselMode}
                  className={`p-2.5 rounded-xl border-2 flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                    isDarkSpace
                      ? canSwapHold
                        ? isStorm
                          ? 'bg-[#072636]/90 border-teal-300/70 hover:bg-[#0A3247]'
                          : 'bg-indigo-950/85 border-amber-300/70 hover:bg-indigo-900/90'
                        : 'bg-slate-900/50 border-indigo-500/30 opacity-60'
                      : canSwapHold
                      ? 'bg-[#FFFBEB] border-[#F59E0B] hover:bg-[#FEF3C7]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] opacity-60'
                  }`}
                >
                  <span className={`text-xs font-bold ${isStorm ? 'text-teal-300' : isDarkSpace ? 'text-amber-300' : 'text-[#B45309]'}`}>
                    {t.hold} (Space)
                  </span>
                  {holdLevel !== null ? (
                    <>
                      <GemSwatchCanvas level={holdLevel} size={42} isCosmic={isCosmicArena} isStormMode={isStorm} />
                      <span className={`text-[11px] font-semibold truncate max-w-full ${isDarkSpace ? 'text-slate-100' : 'text-[#334155]'}`}>
                        {lang === 'RU' ? GEM_TIERS[holdLevel].nameRu : GEM_TIERS[holdLevel].nameEn}
                      </span>
                    </>
                  ) : (
                    <>
                      <div className={`w-[42px] h-[42px] rounded-lg border border-dashed flex items-center justify-center text-sm ${isStorm ? 'border-teal-400 text-teal-300' : 'border-[#D99B38] text-[#F59E0B]'}`}>
                        ⇄
                      </div>
                      <span className="text-[11px] text-[#94A3B8]">—</span>
                    </>
                  )}
                </button>
              </div>

              <div
                className={`flex flex-col gap-2.5 pb-3 border-b ${
                  isStorm ? 'border-teal-400/30' : isDarkSpace ? 'border-indigo-400/30' : 'border-[#EFE3CC]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-bold ${isDarkSpace ? 'text-cyan-200' : 'text-[#64748B]'}`}>{t.orderLabel}</span>
                  <span className={`font-mono-num font-bold ${isStorm ? 'text-teal-300' : isDarkSpace ? 'text-amber-300' : 'text-[#B45309]'}`}>
                    +{activeOrder.bonusPoints}
                  </span>
                </div>

                <div
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                    isStorm
                      ? 'bg-[#072636]/80 border-pink-400/35'
                      : isDarkSpace
                      ? 'bg-indigo-950/75 border-fuchsia-400/35'
                      : 'bg-[#FAF5EB] border-[#E5D3B3]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {activeOrder.kind === 'merge_tier' && (
                      <GemSwatchCanvas level={activeOrder.targetLevel} size={30} isCosmic={isCosmicArena} isStormMode={isStorm} />
                    )}
                    <span className={`text-xs font-bold truncate ${isDarkSpace ? 'text-white' : 'text-[#1E293B]'}`}>
                      {activeOrder.kind === 'merge_tier'
                        ? `${t.orderMerge}: ${lang === 'RU' ? orderGemSpec.nameRu : orderGemSpec.nameEn}`
                        : `${t.orderCombo} ×${activeOrder.targetCount}`}
                    </span>
                  </div>
                  <span className={`font-mono-num text-sm font-bold shrink-0 ${isStorm ? 'text-teal-300' : isDarkSpace ? 'text-amber-300' : 'text-[#B45309]'}`}>
                    {activeOrder.progress}/{activeOrder.targetCount}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-semibold ${isDarkSpace ? 'text-cyan-200' : 'text-[#64748B]'}`}>{t.surgeLabel}</span>
                    <span className={`font-mono-num font-bold ${isStorm ? 'text-teal-300' : isDarkSpace ? 'text-amber-300' : 'text-[#B45309]'}`}>
                      {surgePercent >= 100 ? t.surgeReady : `${surgePercent}%`}
                    </span>
                  </div>
                  <div
                    className={`w-full h-2.5 rounded-sm border overflow-hidden ${
                      isStorm
                        ? 'bg-[#041824] border-teal-400/45'
                        : isDarkSpace
                        ? 'bg-indigo-950 border-cyan-400/40'
                        : 'bg-[#F1F5F9] border-[#D8C5A0]'
                    }`}
                  >
                    <div
                      className={`h-full transition-all duration-200 ${isStorm ? 'bg-[#2DD4BF]' : 'bg-[#F59E0B]'}`}
                      style={{ width: `${Math.min(100, surgePercent)}%` }}
                    />
                  </div>
                </div>

                {mode === 'tide' && (
                  <div className={`flex items-center justify-between text-xs pt-1 ${tideState.active ? 'text-[#F472B6]' : 'text-[#5EEAD4]'}`}>
                    <span className="font-semibold">{t.modeTideTitle}</span>
                    <span className="font-mono-num font-bold">
                      {tideState.active
                        ? tideState.dir === 1
                          ? t.tideRight
                          : t.tideLeft
                        : `${t.tideSoon}: ${tideState.dropsLeft}`}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleShakeTool}
                  disabled={gemCount === 0}
                  className="h-11 px-3.5 rounded-xl bg-[#E7F9F1] hover:bg-[#D4F4E5] disabled:opacity-45 disabled:pointer-events-none border-2 border-[#34D399] text-[#065F46] font-bold flex items-center justify-between gap-2 transition-transform active:scale-95 cursor-pointer"
                >
                  <span className="text-sm whitespace-nowrap">{t.shakeBtn}</span>
                  <span className="font-mono-num text-xs font-extrabold text-[#047857] whitespace-nowrap shrink-0">
                    {shakeCharges > 0 ? `×${shakeCharges}` : `+7 · ${t.adShort}`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleChiselTool}
                  disabled={gemCount === 0 && !isChiselMode}
                  className={`h-11 px-3.5 rounded-xl border-2 font-bold flex items-center justify-between gap-2 transition-transform active:scale-95 disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${
                    isChiselMode
                      ? 'bg-[#E11D48] border-[#9F1239] text-white'
                      : 'bg-[#FFF0F3] hover:bg-[#FFE0E6] border-[#FB7185] text-[#9F1239]'
                  }`}
                >
                  <span className="text-sm whitespace-nowrap">{t.chiselBtn}</span>
                  <span
                    className={`font-mono-num text-xs font-extrabold whitespace-nowrap shrink-0 ${
                      isChiselMode ? 'text-white' : 'text-[#BE123C]'
                    }`}
                  >
                    {chiselCharges > 0 ? `×${chiselCharges}` : `+3 · ${t.adShort}`}
                  </span>
                </button>
              </div>
            </div>

            <div className={`pt-3 border-t flex flex-col gap-2 ${isStorm ? 'border-teal-400/30' : isDarkSpace ? 'border-indigo-400/30' : 'border-[#EFE3CC]'}`}>
              <div className="flex items-center justify-between text-xs">
                <span className={`font-bold ${isDarkSpace ? 'text-cyan-200' : 'text-[#64748B]'}`}>{t.scaleLabel}</span>
                <button
                  type="button"
                  onClick={() => setShowAtlas(true)}
                  className={`hover:underline font-bold cursor-pointer whitespace-nowrap ${
                    isStorm ? 'text-teal-300' : isDarkSpace ? 'text-amber-300' : 'text-[#B45309]'
                  }`}
                >
                  {t.atlasBtn}
                </button>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {GEM_TIERS.map((spec, idx) => (
                  <div
                    key={spec.level}
                    title={`${spec.roman}. ${lang === 'RU' ? spec.nameRu : spec.nameEn}`}
                    className="flex items-center justify-center p-0.5"
                  >
                    <GemSwatchCanvas
                      level={idx}
                      size={27}
                      locked={idx > profile.unlockedMaxLevel}
                      isCosmic={isCosmicArena}
                      isStormMode={isStorm}
                    />
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* PAUSE MODAL */}
      {screen === 'PAUSED' && (
        <div className="fixed inset-0 z-40 bg-[#050816]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div
            className={`w-full max-w-sm rounded-2xl border-2 p-6 shadow-2xl flex flex-col gap-3 text-center ${
              isDarkSpace
                ? isStorm
                  ? 'bg-[#072230] border-teal-400/60 text-white'
                  : 'bg-[#12133B] border-cyan-400/50 text-white'
                : 'bg-white border-[#E2C58E] text-[#1E293B]'
            }`}
          >
            <h2 className="font-display text-xl font-bold">{t.pauseTitle}</h2>
            <p className={`font-mono-num text-sm ${isDarkSpace ? 'text-cyan-200/90' : 'text-[#475569]'}`}>
              {t.score}: {score} · {t.best}: {currentBest}
            </p>

            <button
              type="button"
              onClick={handleTogglePause}
              className={`mt-2 h-11 rounded-xl font-display text-sm font-bold cursor-pointer whitespace-nowrap ${
                isStorm
                  ? 'bg-gradient-to-r from-[#2DD4BF] to-[#38BDF8] hover:from-[#5EEAD4] hover:to-[#67E8F9] text-[#042F2E]'
                  : 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#261602]'
              }`}
            >
              {t.resumeBtn}
            </button>
            <button
              type="button"
              onClick={() => setShowAtlas(true)}
              className={`h-11 rounded-xl border text-sm font-bold cursor-pointer whitespace-nowrap ${
                isDarkSpace
                  ? 'bg-white/10 hover:bg-white/15 border-white/20 text-white'
                  : 'bg-[#FAF5EB] hover:bg-[#F3E9D2] border-[#DFCFAF] text-[#1E293B]'
              }`}
            >
              {t.atlasBtn}
            </button>
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className={`h-11 rounded-xl border text-sm font-bold cursor-pointer whitespace-nowrap ${
                isDarkSpace
                  ? 'bg-white/10 hover:bg-white/15 border-white/20 text-white'
                  : 'bg-[#FAF5EB] hover:bg-[#F3E9D2] border-[#DFCFAF] text-[#1E293B]'
              }`}
            >
              {t.howToBtn}
            </button>
            <button
              type="button"
              onClick={handleRestartWithAd}
              className={`h-11 rounded-xl border text-sm font-bold cursor-pointer whitespace-nowrap ${
                isDarkSpace
                  ? 'bg-white/10 hover:bg-white/15 border-white/20 text-white'
                  : 'bg-[#FAF5EB] hover:bg-[#F3E9D2] border-[#DFCFAF] text-[#1E293B]'
              }`}
            >
              {t.restartBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                gameRef.current.screen = 'TITLE';
                setIsCosmicArena(false);
                setScreen('TITLE');
                vkPlatform.gameplayStop();
              }}
              className={`h-10 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                isDarkSpace ? 'text-cyan-200/75 hover:text-white' : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              {t.menuBtn}
            </button>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL */}
      {screen === 'GAME_OVER' && (
        <div className="fixed inset-0 z-40 bg-[#050816]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-2xl border-2 p-6 shadow-2xl flex flex-col items-center text-center ${
              isDarkSpace
                ? isStorm
                  ? 'bg-[#072230] border-teal-400/60 text-white'
                  : 'bg-[#12133B] border-cyan-400/50 text-white'
                : 'bg-white border-[#E2C58E] text-[#1E293B]'
            }`}
          >
            <h2 className="font-display text-2xl font-extrabold text-balance">
              {t.gameOverTitle}
            </h2>
            <p className={`text-sm mt-1 mb-5 ${isDarkSpace ? 'text-cyan-100/85' : 'text-[#475569]'}`}>
              {t.gameOverSub}
            </p>

            <div
              className={`w-full grid grid-cols-2 gap-3 mb-6 py-3 border-y ${
                isDarkSpace ? 'border-white/15' : 'border-[#EFE3CC]'
              }`}
            >
              <div>
                <div className={`text-xs font-bold ${isDarkSpace ? 'text-cyan-200' : 'text-[#64748B]'}`}>{t.finalScore}</div>
                <div className="font-mono-num text-2xl font-bold mt-0.5">{score}</div>
              </div>
              <div>
                <div className={`text-xs font-bold ${isStorm ? 'text-teal-300' : isDarkSpace ? 'text-amber-300' : 'text-[#B45309]'}`}>
                  {score >= currentBest && score > 0 ? t.newRecord : t.best}
                </div>
                <div className={`font-mono-num text-2xl font-bold mt-0.5 ${isStorm ? 'text-teal-300' : isDarkSpace ? 'text-amber-300' : 'text-[#D97706]'}`}>
                  {currentBest}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSecondChance}
              className={`w-full h-12 px-4 rounded-xl font-display text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-transform active:scale-95 cursor-pointer whitespace-nowrap ${
                isStorm
                  ? 'bg-gradient-to-r from-[#2DD4BF] to-[#38BDF8] hover:from-[#5EEAD4] hover:to-[#67E8F9] text-[#042F2E]'
                  : 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#261602]'
              }`}
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M4 5a2 2 0 00-2 2v10a2 2 0 002 2h11a2 2 0 002-2v-3.5l4 3v-9l-4 3V7a2 2 0 00-2-2H4z" />
              </svg>
              <span>{t.secondChanceBtn}</span>
            </button>
            <span className={`text-xs mt-1.5 mb-4 ${isDarkSpace ? 'text-cyan-100/75' : 'text-[#64748B]'}`}>{t.secondChanceSub}</span>

            <div className="w-full grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleRestartWithAd}
                className={`h-11 px-4 rounded-xl border font-bold text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  isDarkSpace
                    ? 'bg-white/10 hover:bg-white/15 border-white/20 text-white'
                    : 'bg-[#FAF5EB] hover:bg-[#F3E9D2] border-[#DFCFAF] text-[#1E293B]'
                }`}
              >
                {t.restartBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameRef.current.screen = 'TITLE';
                  setIsCosmicArena(false);
                  setScreen('TITLE');
                }}
                className={`h-11 px-4 rounded-xl border font-bold text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  isDarkSpace
                    ? 'bg-transparent hover:bg-white/10 border-white/15 text-cyan-100'
                    : 'bg-[#F8FAFC] hover:bg-[#F1F5F9] border-[#E2E8F0] text-[#475569]'
                }`}
              >
                {t.menuBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / UNIVERSE SUPERNOVA MODAL */}
      {screen === 'VICTORY' && (
        <div className="fixed inset-0 z-40 bg-[#050718]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-3xl border-2 p-6 shadow-2xl flex flex-col items-center text-center text-white ${
              isStorm
                ? 'bg-gradient-to-b from-[#062C38] via-[#0F1E3C] to-[#231044] border-[#5EEAD4]'
                : 'bg-gradient-to-b from-[#1E1B4B] via-[#17153B] to-[#0F1035] border-[#FEF08A]'
            }`}
          >
            <div
              className={`px-3.5 py-1 rounded-lg border font-mono-num text-xs font-extrabold tracking-wide mb-3 flex items-center gap-1.5 ${
                isStorm
                  ? 'bg-teal-400/20 border-teal-300/60 text-teal-200'
                  : 'bg-amber-400/20 border-amber-300/60 text-amber-200'
              }`}
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
              </svg>
              <span>{t.victoryBadge}</span>
            </div>

            <div
              className={`my-1 p-2 rounded-full border shadow-lg ${
                isStorm ? 'bg-[#041D28]/80 border-teal-300/50' : 'bg-indigo-950/70 border-cyan-300/40'
              }`}
            >
              <GemSwatchCanvas level={10} size={86} isCosmic isGilded isStormMode={isStorm} />
            </div>

            <h2
              className={`font-display text-2xl sm:text-3xl font-extrabold text-balance mt-3 ${
                isStorm ? 'text-[#5EEAD4]' : 'text-[#FEF08A]'
              }`}
            >
              {isStorm ? t.victoryStormTitle : t.victoryTitle}
            </h2>
            <p className="text-sm text-cyan-100/90 mt-1.5 mb-4 leading-relaxed">
              {isStorm ? t.victoryStormSub : t.victorySub}
            </p>

            <div
              className={`w-full rounded-xl border px-4 py-2.5 mb-4 flex items-center justify-between gap-3 ${
                isStorm ? 'bg-[#041D28]/80 border-teal-300/35' : 'bg-indigo-950/75 border-cyan-300/35'
              }`}
            >
              <span className="text-xs font-bold text-cyan-200">{t.victoryRankLabel}</span>
              <span className={`font-display text-sm font-extrabold ${isStorm ? 'text-[#5EEAD4]' : 'text-[#FEF08A]'}`}>
                {isStorm ? t.victoryRankStormValue : t.victoryRankValue}
              </span>
            </div>

            <div className="w-full grid grid-cols-3 gap-2 mb-6 py-3 border-y border-indigo-400/30">
              <div>
                <div className="text-[11px] font-bold text-cyan-200">{t.finalScore}</div>
                <div className="font-mono-num text-lg sm:text-xl font-bold text-white mt-0.5">{score}</div>
              </div>
              <div>
                <div className={`text-[11px] font-bold ${isStorm ? 'text-teal-300' : 'text-amber-300'}`}>
                  {score >= currentBest && score > 0 ? t.newRecord : t.best}
                </div>
                <div className={`font-mono-num text-lg sm:text-xl font-bold mt-0.5 ${isStorm ? 'text-teal-300' : 'text-amber-300'}`}>
                  {currentBest}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold text-pink-200">{t.victoryMerges}</div>
                <div className="font-mono-num text-lg sm:text-xl font-bold text-white mt-0.5">
                  {gameRef.current.sessionMerges}
                </div>
              </div>
            </div>

            <div className="w-full grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleRestartWithAd}
                className={`h-12 px-4 rounded-xl font-display text-sm font-bold transition-transform active:scale-95 cursor-pointer whitespace-nowrap shadow-lg ${
                  isStorm
                    ? 'bg-gradient-to-r from-[#2DD4BF] to-[#38BDF8] hover:from-[#5EEAD4] hover:to-[#67E8F9] text-[#042F2E]'
                    : 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#261602]'
                }`}
              >
                {t.restartBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameRef.current.screen = 'TITLE';
                  setIsCosmicArena(false);
                  setScreen('TITLE');
                }}
                className="h-12 px-4 rounded-xl bg-indigo-900/75 hover:bg-indigo-800/80 border border-indigo-400/50 text-white font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.menuBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GEMSTONE ATLAS MODAL */}
      {showAtlas && (
        <div className="fixed inset-0 z-50 bg-[#050816]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div
            className={`w-full max-w-2xl max-h-[88dvh] rounded-2xl border-2 p-5 shadow-2xl flex flex-col ${
              isDarkSpace
                ? isStorm
                  ? 'bg-[#072230] border-teal-400/60 text-white'
                  : 'bg-[#12133B] border-cyan-400/50 text-white'
                : 'bg-white border-[#E2C58E] text-[#1E293B]'
            }`}
          >
            <div className={`flex items-start justify-between gap-4 pb-3 border-b ${isDarkSpace ? 'border-white/15' : 'border-[#EFE3CC]'}`}>
              <div>
                <h2 className="font-display text-lg font-bold">{t.atlasTitle}</h2>
                <p className={`text-xs mt-0.5 ${isDarkSpace ? 'text-cyan-200/85' : 'text-[#64748B]'}`}>
                  {t.atlasSubtitle} · {profile.unlockedMaxLevel + 1}/11
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAtlas(false)}
                className={`h-9 px-3 rounded-lg border text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  isDarkSpace
                    ? 'bg-white/10 hover:bg-white/15 border-white/20 text-white'
                    : 'bg-[#FAF5EB] hover:bg-[#F3E9D2] border-[#DFCFAF] text-[#1E293B]'
                }`}
              >
                {t.closeBtn}
              </button>
            </div>

            <div className="touch-scroll mt-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1">
              {GEM_TIERS.map((spec, idx) => {
                const locked = idx > profile.unlockedMaxLevel;
                return (
                  <div
                    key={spec.level}
                    className={`p-3 rounded-xl border flex items-center gap-3 ${
                      isDarkSpace
                        ? locked
                          ? 'bg-white/5 border-white/10 opacity-60'
                          : 'bg-white/10 border-teal-400/35'
                        : locked
                        ? 'bg-[#F8FAFC] border-[#E2E8F0] opacity-65'
                        : 'bg-[#FFFDF8] border-[#E5D3B3]'
                    }`}
                  >
                    <GemSwatchCanvas
                      level={idx}
                      size={46}
                      locked={locked}
                      isCosmic={isCosmicArena}
                      isStormMode={isStorm}
                      showRoman
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold truncate">
                          {spec.roman}. {lang === 'RU' ? spec.nameRu : spec.nameEn}
                        </span>
                        <span className={`font-mono-num text-xs font-bold shrink-0 ${isStorm ? 'text-teal-300' : isDarkSpace ? 'text-amber-300' : 'text-[#B45309]'}`}>
                          {spec.points}
                        </span>
                      </div>
                      <div className={`text-xs mt-0.5 truncate ${isDarkSpace ? 'text-cyan-100/75' : 'text-[#64748B]'}`}>
                        {locked ? t.lockedGem : lang === 'RU' ? spec.cutRu : spec.cutEn}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* HOW TO PLAY MODAL */}
      {showRules && (
        <div className="fixed inset-0 z-50 bg-[#050816]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg max-h-[88dvh] rounded-2xl border-2 p-5 shadow-2xl flex flex-col ${
              isDarkSpace
                ? isStorm
                  ? 'bg-[#072230] border-teal-400/60 text-white'
                  : 'bg-[#12133B] border-cyan-400/50 text-white'
                : 'bg-white border-[#E2C58E] text-[#1E293B]'
            }`}
          >
            <div className={`flex items-center justify-between gap-4 pb-3 border-b ${isDarkSpace ? 'border-white/15' : 'border-[#EFE3CC]'}`}>
              <h2 className="font-display text-lg font-bold">{t.howToTitle}</h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className={`h-9 px-3 rounded-lg border text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  isDarkSpace
                    ? 'bg-white/10 hover:bg-white/15 border-white/20 text-white'
                    : 'bg-[#FAF5EB] hover:bg-[#F3E9D2] border-[#DFCFAF] text-[#1E293B]'
                }`}
              >
                {t.closeBtn}
              </button>
            </div>

            <div className="touch-scroll mt-4 overflow-y-auto flex flex-col gap-2.5 pr-1">
              {t.howToSteps.map((step, i) => (
                <div
                  key={step.title}
                  className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                    isDarkSpace ? 'bg-white/8 border-teal-400/30' : 'bg-[#FFFDF8] border-[#E5D3B3]'
                  }`}
                >
                  <GemSwatchCanvas level={[0, 3, 10, 7][i] ?? 0} size={36} isCosmic={i >= 2} isStormMode={i === 3 || isStorm} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold">{step.title}</div>
                    <p className={`text-xs mt-1 leading-relaxed ${isDarkSpace ? 'text-cyan-100/80' : 'text-[#475569]'}`}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-white border-2 border-[#FB7185] text-[#9F1239] text-xs sm:text-sm font-bold shadow-xl max-w-[90vw] text-center">
          {toastMessage}
        </div>
      )}

      {/* STANDALONE BROWSER AD PREVIEW OVERLAY */}
      {adOverlayType && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center">
          <div className="bg-white border-2 border-[#E2C58E] rounded-2xl px-6 py-5 shadow-2xl flex flex-col items-center">
            <div className="w-10 h-10 rounded-full border-3 border-[#F59E0B] border-t-transparent animate-spin mb-3" />
            <div className="text-sm font-bold text-[#1E293B]">
              {adOverlayType === 'rewarded' ? t.adSimRewarded : t.adSimInterstitial}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
