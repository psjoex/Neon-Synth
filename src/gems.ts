export type GemFaceStyle =
  | 'curious'
  | 'happy'
  | 'cheer'
  | 'surprised'
  | 'cheeky'
  | 'blush'
  | 'dreamy'
  | 'starry'
  | 'radiant'
  | 'royal'
  | 'king';

export interface GemSpec {
  level: number;
  roman: string;
  nameRu: string;
  nameEn: string;
  cutRu: string;
  cutEn: string;
  radius: number;
  points: number;
  sides: number;
  lightHex: string;
  midHex: string;
  darkHex: string;
  rimHex: string;
  sparkHex: string;
  tableScale: number;
  facetTwist: number;
  faceStyle: GemFaceStyle;
}

export const GEM_TIERS: GemSpec[] = [
  {
    level: 0,
    roman: 'I',
    nameRu: 'Снежный кварц',
    nameEn: 'Snow Quartz',
    cutRu: 'Шестигранная капля',
    cutEn: 'Hex Rose Cut',
    radius: 16,
    points: 10,
    sides: 6,
    lightHex: '#FFFFFF',
    midHex: '#BAE6FD',
    darkHex: '#60A5FA',
    rimHex: '#38BDF8',
    sparkHex: '#E0F2FE',
    tableScale: 0.56,
    facetTwist: 0.2,
    faceStyle: 'curious',
  },
  {
    level: 1,
    roman: 'II',
    nameRu: 'Аквамарин',
    nameEn: 'Aquamarine',
    cutRu: 'Морской восьмигранник',
    cutEn: 'Sea Octagon',
    radius: 21,
    points: 20,
    sides: 8,
    lightHex: '#ECFEFF',
    midHex: '#5EEAD4',
    darkHex: '#14B8A6',
    rimHex: '#0D9488',
    sparkHex: '#CCFBF1',
    tableScale: 0.58,
    facetTwist: 0.15,
    faceStyle: 'happy',
  },
  {
    level: 2,
    roman: 'III',
    nameRu: 'Хризолит',
    nameEn: 'Peridot',
    cutRu: 'Весенняя подушка',
    cutEn: 'Spring Cushion',
    radius: 27,
    points: 40,
    sides: 7,
    lightHex: '#F7FEE7',
    midHex: '#A3E635',
    darkHex: '#65A30D',
    rimHex: '#4D7C0F',
    sparkHex: '#ECFCCB',
    tableScale: 0.56,
    facetTwist: 0.22,
    faceStyle: 'cheer',
  },
  {
    level: 3,
    roman: 'IV',
    nameRu: 'Медовый цитрин',
    nameEn: 'Honey Citrine',
    cutRu: 'Солнечная призма',
    cutEn: 'Sunny Prism',
    radius: 34,
    points: 80,
    sides: 6,
    lightHex: '#FEFCE8',
    midHex: '#FDE047',
    darkHex: '#EAB308',
    rimHex: '#CA8A04',
    sparkHex: '#FEF08A',
    tableScale: 0.58,
    facetTwist: 0.32,
    faceStyle: 'surprised',
  },
  {
    level: 4,
    roman: 'V',
    nameRu: 'Апельсиновый сердолик',
    nameEn: 'Tangerine Carnelian',
    cutRu: 'Щитовая огранка',
    cutEn: 'Shield Facet',
    radius: 41,
    points: 150,
    sides: 5,
    lightHex: '#FFF7ED',
    midHex: '#FB923C',
    darkHex: '#EA580C',
    rimHex: '#C2410C',
    sparkHex: '#FFEDD5',
    tableScale: 0.54,
    facetTwist: 0.2,
    faceStyle: 'cheeky',
  },
  {
    level: 5,
    roman: 'VI',
    nameRu: 'Клубничный гранат',
    nameEn: 'Berry Garnet',
    cutRu: 'Звёздчатый кабошон',
    cutEn: 'Star Cushion',
    radius: 49,
    points: 260,
    sides: 8,
    lightHex: '#FFF1F2',
    midHex: '#FB7185',
    darkHex: '#E11D48',
    rimHex: '#BE123C',
    sparkHex: '#FFE4E6',
    tableScale: 0.56,
    facetTwist: 0.28,
    faceStyle: 'blush',
  },
  {
    level: 6,
    roman: 'VII',
    nameRu: 'Сиреневый аметист',
    nameEn: 'Lilac Amethyst',
    cutRu: 'Королевский маркиз',
    cutEn: 'Royal Prism',
    radius: 58,
    points: 420,
    sides: 9,
    lightHex: '#FAF5FF',
    midHex: '#C084FC',
    darkHex: '#9333EA',
    rimHex: '#7E22CE',
    sparkHex: '#F3E8FF',
    tableScale: 0.58,
    facetTwist: 0.16,
    faceStyle: 'dreamy',
  },
  {
    level: 7,
    roman: 'VIII',
    nameRu: 'Небесный сапфир',
    nameEn: 'Sky Sapphire',
    cutRu: 'Ступенчатая огранка',
    cutEn: 'Step Cut',
    radius: 68,
    points: 650,
    sides: 8,
    lightHex: '#EFF6FF',
    midHex: '#60A5FA',
    darkHex: '#2563EB',
    rimHex: '#1D4ED8',
    sparkHex: '#DBEAFE',
    tableScale: 0.6,
    facetTwist: 0.0,
    faceStyle: 'starry',
  },
  {
    level: 8,
    roman: 'IX',
    nameRu: 'Лесной изумруд',
    nameEn: 'Forest Emerald',
    cutRu: 'Огранка Ашер',
    cutEn: 'Asscher Octagon',
    radius: 79,
    points: 950,
    sides: 10,
    lightHex: '#ECFDF5',
    midHex: '#34D399',
    darkHex: '#059669',
    rimHex: '#047857',
    sparkHex: '#D1FAE5',
    tableScale: 0.58,
    facetTwist: 0.12,
    faceStyle: 'radiant',
  },
  {
    level: 9,
    roman: 'X',
    nameRu: 'Солнечный опал',
    nameEn: 'Sun Opal',
    cutRu: 'Сияющий радиант',
    cutEn: 'Radiant Crown',
    radius: 90,
    points: 1400,
    sides: 12,
    lightHex: '#FFFBEB',
    midHex: '#FBBF24',
    darkHex: '#D97706',
    rimHex: '#B45309',
    sparkHex: '#FEF3C7',
    tableScale: 0.57,
    facetTwist: 0.24,
    faceStyle: 'royal',
  },
  {
    level: 10,
    roman: 'XI',
    nameRu: 'Имперский алмаз',
    nameEn: 'Imperial Diamond',
    cutRu: 'Бриллиант 12 граней',
    cutEn: '12-Facet Brilliant',
    radius: 102,
    points: 2500,
    sides: 12,
    lightHex: '#FFFFFF',
    midHex: '#FDE68A',
    darkHex: '#F59E0B',
    rimHex: '#D97706',
    sparkHex: '#FEF9C3',
    tableScale: 0.55,
    facetTwist: 0.26,
    faceStyle: 'king',
  },
];

export interface GemDrawOptions {
  isDanger?: boolean;
  isTarget?: boolean;
  isGilded?: boolean;
  isFalling?: boolean;
  isCosmic?: boolean;
  isStormMode?: boolean;
  showRoman?: boolean;
  alpha?: number;
}

function buildPolygonPoints(sides: number, radius: number, rotation: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * Math.PI * 2) / sides;
    pts.push([Math.cos(a) * radius, Math.sin(a) * radius]);
  }
  return pts;
}

export function drawFacetedGem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  level: number,
  angle: number,
  timeSec: number,
  opts: GemDrawOptions = {}
): void {
  const spec = GEM_TIERS[Math.min(GEM_TIERS.length - 1, Math.max(0, level))];
  if (radius <= 1) return;

  const {
    isDanger = false,
    isTarget = false,
    isGilded = false,
    isFalling = false,
    isCosmic = false,
    isStormMode = false,
    showRoman = false,
    alpha = 1,
  } = opts;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  // Subtle aurora halo in Cosmic Storm mode before Supernova
  if (isStormMode && !isCosmic) {
    const pulse = 0.55 + 0.3 * Math.sin(timeSec * 3.6 + level * 1.1);
    const spaceHalo = ctx.createRadialGradient(0, 0, radius * 0.92, 0, 0, radius * 1.24);
    spaceHalo.addColorStop(0, `rgba(45, 212, 191, ${0.18 * pulse})`);
    spaceHalo.addColorStop(0.6, `rgba(56, 189, 248, ${0.09 * pulse})`);
    spaceHalo.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = spaceHalo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.24, 0, Math.PI * 2);
    ctx.fill();

    // Subtle orbiting space speck
    if (radius >= 22) {
      const sa = timeSec * 1.4 + level * 1.3;
      const sx = Math.cos(sa) * radius * 1.12;
      const sy = Math.sin(sa) * radius * 1.12;
      ctx.fillStyle = 'rgba(94, 234, 212, 0.72)';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1.2, radius * 0.038), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft Starlight Supernova Aura & orbiting micro-stars when arena is in Cosmic Phase
  if (isCosmic) {
    if (isStormMode) {
      // Soft aurora pulsar aura pushed outside the gem rim
      const auraPulse = 0.6 + 0.35 * Math.sin(timeSec * 5.4 + level);
      const auraGrad = ctx.createRadialGradient(0, 0, radius * 0.92, 0, 0, radius * 1.34);
      auraGrad.addColorStop(0, `rgba(45, 212, 191, ${0.24 * auraPulse})`);
      auraGrad.addColorStop(0.55, `rgba(56, 189, 248, ${0.14 * auraPulse})`);
      auraGrad.addColorStop(0.85, `rgba(244, 114, 182, ${0.09 * auraPulse})`);
      auraGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.34, 0, Math.PI * 2);
      ctx.fill();

      // Delicate outer aurora rays strictly outside the gem body
      if (radius >= 18) {
        const outerRays = level >= 9 ? 10 : 8;
        ctx.save();
        ctx.rotate(-timeSec * 0.85 + level * 0.6);
        for (let r = 0; r < outerRays; r++) {
          const ra = (r * Math.PI * 2) / outerRays;
          ctx.strokeStyle =
            r % 3 === 0
              ? 'rgba(94, 234, 212, 0.28)'
              : r % 3 === 1
              ? 'rgba(56, 189, 248, 0.24)'
              : 'rgba(244, 114, 182, 0.24)';
          ctx.lineWidth = Math.max(1, radius * 0.034);
          ctx.beginPath();
          ctx.moveTo(Math.cos(ra) * radius * 1.02, Math.sin(ra) * radius * 1.02);
          ctx.lineTo(Math.cos(ra) * radius * 1.24, Math.sin(ra) * radius * 1.24);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Orbiting 6-point Aurora Pulsar Stars
      if (radius >= 20) {
        const starCount = radius >= 44 ? 4 : 2;
        for (let s = 0; s < starCount; s++) {
          const sa = -timeSec * (2.2 + s * 0.4) + (s * Math.PI * 2) / starCount + level;
          const dist = radius * 1.16;
          const sx = Math.cos(sa) * dist;
          const sy = Math.sin(sa) * dist;
          const sr = Math.max(2.2, radius * 0.078) * (0.78 + 0.22 * Math.sin(timeSec * 7 + s * 1.7));
          ctx.fillStyle = s % 2 === 0 ? '#5EEAD4' : '#F472B6';
          ctx.beginPath();
          for (let p = 0; p < 12; p++) {
            const pa = sa * 0.5 + (p * Math.PI) / 6;
            const pr = p % 2 === 0 ? sr : sr * 0.36;
            const px = sx + Math.cos(pa) * pr;
            const py = sy + Math.sin(pa) * pr;
            if (p === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
    } else {
      // Classic starlight aura outside the gem rim
      const auraPulse = 0.55 + 0.35 * Math.sin(timeSec * 4.5 + level);
      const auraGrad = ctx.createRadialGradient(0, 0, radius * 0.92, 0, 0, radius * 1.3);
      auraGrad.addColorStop(0, `rgba(253, 224, 71, ${0.22 * auraPulse})`);
      auraGrad.addColorStop(0.55, `rgba(192, 132, 252, ${0.14 * auraPulse})`);
      auraGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Soft rotating starburst rays outside the gem rim
      if (radius >= 18) {
        const rayCount = level >= 9 ? 8 : 6;
        ctx.save();
        ctx.rotate(timeSec * 0.55 + level * 0.7);
        for (let r = 0; r < rayCount; r++) {
          const ra = (r * Math.PI * 2) / rayCount;
          ctx.strokeStyle = r % 2 === 0 ? 'rgba(253, 224, 71, 0.26)' : 'rgba(103, 232, 249, 0.24)';
          ctx.lineWidth = Math.max(1, radius * 0.032);
          ctx.beginPath();
          ctx.moveTo(Math.cos(ra) * radius * 1.02, Math.sin(ra) * radius * 1.02);
          ctx.lineTo(Math.cos(ra) * radius * 1.22, Math.sin(ra) * radius * 1.22);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Orbiting mini 4-point stars around the gem
      if (radius >= 20) {
        const starCount = radius >= 48 ? 3 : 2;
        for (let s = 0; s < starCount; s++) {
          const sa = timeSec * (1.8 + s * 0.45) + (s * Math.PI * 2) / starCount + level;
          const dist = radius * 1.14;
          const sx = Math.cos(sa) * dist;
          const sy = Math.sin(sa) * dist;
          const sr = Math.max(2.2, radius * 0.075) * (0.75 + 0.25 * Math.sin(timeSec * 6 + s * 2));
          ctx.fillStyle = s % 2 === 0 ? '#FEF08A' : '#67E8F9';
          ctx.beginPath();
          ctx.moveTo(sx, sy - sr);
          ctx.lineTo(sx + sr * 0.32, sy - sr * 0.32);
          ctx.lineTo(sx + sr, sy);
          ctx.lineTo(sx + sr * 0.32, sy + sr * 0.32);
          ctx.lineTo(sx, sy + sr);
          ctx.lineTo(sx - sr * 0.32, sy + sr * 0.32);
          ctx.lineTo(sx - sr, sy);
          ctx.lineTo(sx - sr * 0.32, sy - sr * 0.32);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  // Soft warm golden or aurora-teal glow for Resonance-gilded stones
  if (isGilded) {
    const pulse = 0.6 + 0.3 * Math.sin(timeSec * 6);
    ctx.strokeStyle = isStormMode ? `rgba(94, 234, 212, ${pulse})` : `rgba(245, 158, 11, ${pulse})`;
    ctx.lineWidth = Math.max(2.2, radius * 0.09);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 3.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft sunlit / cosmic backing shadow inside the jar
  ctx.fillStyle = isCosmic || isStormMode ? 'rgba(6, 12, 32, 0.34)' : 'rgba(30, 58, 95, 0.14)';
  ctx.beginPath();
  ctx.arc(0, radius * 0.08, radius * 1.01, 0, Math.PI * 2);
  ctx.fill();

  const outerPts = buildPolygonPoints(spec.sides, radius * 0.985, angle - Math.PI / 2);
  const tablePts = buildPolygonPoints(
    spec.sides,
    radius * spec.tableScale,
    angle - Math.PI / 2 + spec.facetTwist
  );

  // Faceted body gradient preserving each gem's true hue across all modes
  const baseGrad = ctx.createLinearGradient(-radius * 0.75, -radius * 0.85, radius * 0.8, radius * 0.85);
  baseGrad.addColorStop(0, spec.lightHex);
  baseGrad.addColorStop(0.46, spec.midHex);
  baseGrad.addColorStop(1, spec.darkHex);

  ctx.beginPath();
  outerPts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = baseGrad;
  ctx.fill();

  // Angled crystal crown facets around the table
  for (let i = 0; i < spec.sides; i++) {
    const next = (i + 1) % spec.sides;
    const [ox1, oy1] = outerPts[i];
    const [ox2, oy2] = outerPts[next];
    const [tx2, ty2] = tablePts[next];
    const [tx1, ty1] = tablePts[i];

    const midX = (ox1 + ox2 + tx1 + tx2) * 0.25;
    const midY = (oy1 + oy2 + ty1 + ty2) * 0.25;
    const lightDot = (-midX * 0.7 - midY * 0.7) / Math.max(1, radius);

    ctx.beginPath();
    ctx.moveTo(ox1, oy1);
    ctx.lineTo(ox2, oy2);
    ctx.lineTo(tx2, ty2);
    ctx.lineTo(tx1, ty1);
    ctx.closePath();

    if (lightDot > 0.08) {
      ctx.fillStyle =
        isCosmic || isStormMode
          ? `rgba(255, 255, 255, ${Math.min(0.36, lightDot * 0.44)})`
          : `rgba(255, 255, 255, ${Math.min(0.45, lightDot * 0.58)})`;
    } else {
      ctx.fillStyle = `rgba(15, 23, 42, ${Math.min(0.24, Math.abs(lightDot) * 0.28)})`;
    }
    ctx.fill();

    ctx.strokeStyle =
      isCosmic || isStormMode ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = Math.max(0.65, radius * 0.022);
    ctx.stroke();
  }

  // Inner flat crown table facet preserving each gem's signature color
  const tableGrad = ctx.createLinearGradient(-radius * 0.4, -radius * 0.45, radius * 0.4, radius * 0.45);
  tableGrad.addColorStop(0, spec.lightHex);
  tableGrad.addColorStop(0.55, spec.midHex);
  tableGrad.addColorStop(1, spec.darkHex);

  ctx.beginPath();
  tablePts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = tableGrad;
  ctx.fill();
  ctx.strokeStyle =
    isCosmic || isStormMode ? 'rgba(255, 255, 255, 0.46)' : 'rgba(255, 255, 255, 0.58)';
  ctx.lineWidth = Math.max(0.75, radius * 0.024);
  ctx.stroke();

  // Crisp top-left crystal sheen + subtle internal stardust flecks
  ctx.save();
  ctx.beginPath();
  tablePts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.beginPath();
  ctx.ellipse(-radius * 0.24, -radius * 0.26, radius * 0.26, radius * 0.13, -Math.PI / 5, 0, Math.PI * 2);
  ctx.fill();

  if ((isCosmic || isStormMode) && radius >= 22) {
    const fleckCount = isCosmic ? 4 : 2;
    for (let k = 0; k < fleckCount; k++) {
      const ka = k * 1.45 + timeSec * (isStormMode ? -0.9 : 0.7);
      const kd = radius * (0.2 + (k % 3) * 0.11);
      const kx = Math.cos(ka) * kd;
      const ky = Math.sin(ka) * kd;
      ctx.fillStyle = k % 2 === 0 ? 'rgba(255, 255, 255, 0.72)' : spec.sparkHex;
      ctx.beginPath();
      ctx.arc(kx, ky, Math.max(0.9, radius * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Crisp jewel-toned outline around the gem
  ctx.beginPath();
  outerPts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.lineWidth = Math.max(1.2, radius * 0.044);
  ctx.strokeStyle = isGilded ? '#F59E0B' : spec.rimHex;
  ctx.stroke();

  if (isCosmic || isStormMode) {
    ctx.lineWidth = Math.max(0.6, radius * 0.016);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.stroke();
  }

  // Gem character facial expression
  const faceTilt = Math.sin(angle) * 0.22;
  ctx.save();
  ctx.rotate(faceTilt);

  const eyeOffsetX = radius * 0.25;
  const eyeOffsetY = -radius * 0.03;
  const eyeR = Math.max(1.8, radius * 0.092);
  const isBlinking = Math.sin(timeSec * 2.5 + level * 1.9) > 0.965;

  // Soft rosy cheeks
  if (radius >= 16) {
    ctx.fillStyle = isStormMode ? 'rgba(244, 114, 182, 0.42)' : 'rgba(244, 63, 94, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-eyeOffsetX * 1.32, eyeOffsetY + radius * 0.15, radius * 0.11, radius * 0.062, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeOffsetX * 1.32, eyeOffsetY + radius * 0.15, radius * 0.11, radius * 0.062, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#1E2433';
  ctx.strokeStyle = '#1E2433';
  ctx.lineWidth = Math.max(1.5, radius * 0.062);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Eyes based on live state & tier personality
  if (isDanger || isTarget) {
    // Cute worried > < eyes
    [-1, 1].forEach((dir) => {
      const ex = dir * eyeOffsetX;
      ctx.beginPath();
      ctx.moveTo(ex - dir * eyeR * 0.8, eyeOffsetY - eyeR * 0.7);
      ctx.lineTo(ex + dir * eyeR * 0.5, eyeOffsetY);
      ctx.lineTo(ex - dir * eyeR * 0.8, eyeOffsetY + eyeR * 0.7);
      ctx.stroke();
    });
  } else if (isBlinking || spec.faceStyle === 'cheer' || spec.faceStyle === 'dreamy') {
    // Happy curved ^ ^ eyes
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      ctx.arc(dir * eyeOffsetX, eyeOffsetY + radius * 0.03, eyeR * 1.05, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    });
  } else {
    // Big bright expressive eyes with white or cosmic sparkles
    [-1, 1].forEach((dir) => {
      const ex = dir * eyeOffsetX;
      ctx.beginPath();
      ctx.arc(ex, eyeOffsetY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isCosmic ? (isStormMode ? '#5EEAD4' : '#FEF08A') : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - eyeR * 0.28, eyeOffsetY - eyeR * 0.3, eyeR * 0.42, 0, Math.PI * 2);
      ctx.fill();
      if (isCosmic && radius >= 24) {
        ctx.fillStyle = isStormMode ? '#F472B6' : '#67E8F9';
        ctx.beginPath();
        ctx.arc(ex + eyeR * 0.26, eyeOffsetY + eyeR * 0.24, eyeR * 0.24, 0, Math.PI * 2);
        ctx.fill();
      } else if (radius >= 34) {
        ctx.beginPath();
        ctx.arc(ex + eyeR * 0.26, eyeOffsetY + eyeR * 0.24, eyeR * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#1E2433';
    });
  }

  // Mouth based on live state & personality
  const mouthY = eyeOffsetY + radius * 0.16;
  if (isDanger || isTarget) {
    // Cute worried 'o' mouth
    ctx.beginPath();
    ctx.arc(0, mouthY + radius * 0.03, Math.max(1.8, radius * 0.08), 0, Math.PI * 2);
    ctx.stroke();
  } else if (isFalling || spec.faceStyle === 'royal' || spec.faceStyle === 'king' || spec.faceStyle === 'radiant') {
    // Cheerful open smile :D with pink tongue hint on larger gems
    ctx.beginPath();
    ctx.arc(0, mouthY - radius * 0.03, radius * 0.17, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    if (radius >= 34) {
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.ellipse(0, mouthY + radius * 0.05, radius * 0.09, radius * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spec.faceStyle === 'surprised') {
    ctx.beginPath();
    ctx.arc(0, mouthY + radius * 0.02, Math.max(1.8, radius * 0.075), 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.faceStyle === 'cheeky') {
    ctx.beginPath();
    ctx.arc(radius * 0.04, mouthY - radius * 0.02, radius * 0.14, 0.15, Math.PI * 0.8);
    ctx.stroke();
  } else {
    // Friendly warm smile
    ctx.beginPath();
    ctx.arc(0, mouthY - radius * 0.03, radius * 0.14, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  // Cute golden or Aurora-cosmic crown highlight on Tier XI Imperial Diamond
  if (spec.faceStyle === 'king' && radius >= 24) {
    ctx.fillStyle = isCosmic
      ? isStormMode
        ? '#5EEAD4'
        : '#FEF08A'
      : isStormMode
      ? '#38BDF8'
      : '#F59E0B';
    ctx.strokeStyle = isCosmic
      ? isStormMode
        ? '#F472B6'
        : '#E879F9'
      : isStormMode
      ? '#0F766E'
      : '#92400E';
    ctx.lineWidth = Math.max(1.2, radius * 0.032);
    ctx.beginPath();
    ctx.moveTo(-radius * 0.22, -radius * 0.34);
    ctx.lineTo(-radius * 0.26, -radius * 0.56);
    ctx.lineTo(-radius * 0.1, -radius * 0.44);
    ctx.lineTo(0, -radius * 0.6);
    ctx.lineTo(radius * 0.1, -radius * 0.44);
    ctx.lineTo(radius * 0.26, -radius * 0.56);
    ctx.lineTo(radius * 0.22, -radius * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Optional subtle Roman tier mark near bottom facet (for Atlas / tooltips)
  if (showRoman && radius >= 14) {
    ctx.save();
    ctx.font = `700 ${Math.max(8, Math.round(radius * 0.26))}px 'JetBrains Mono', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.strokeText(spec.roman, 0, radius * 0.68);
    ctx.fillText(spec.roman, 0, radius * 0.68);
    ctx.restore();
  }

  // Danger ring near overflow
  if (isDanger) {
    const pulse = 0.6 + 0.4 * Math.sin(timeSec * 14);
    ctx.strokeStyle = `rgba(225, 29, 72, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 3.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Chisel reticle
  if (isTarget) {
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}
