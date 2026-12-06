// ganzhi.mjs — 干支四柱 / 旬空 / 节气区间 / 日级神煞（复刻规则层）
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const BRANCH_ELEMENT = { 子: '水', 亥: '水', 寅: '木', 卯: '木', 巳: '火', 午: '火', 申: '金', 酉: '金', 辰: '土', 戌: '土', 丑: '土', 未: '土' };
const CN = 480 * 60000;
const DAY = 86400000;

// 24 节气（λ 升序从立春起）
const TERMS = [
  [315, '立春'], [330, '雨水'], [345, '惊蛰'], [0, '春分'], [15, '清明'], [30, '谷雨'],
  [45, '立夏'], [60, '小满'], [75, '芒种'], [90, '夏至'], [105, '小暑'], [120, '大暑'],
  [135, '立秋'], [150, '处暑'], [165, '白露'], [180, '秋分'], [195, '寒露'], [210, '霜降'],
  [225, '立冬'], [240, '小雪'], [255, '大雪'], [270, '冬至'], [285, '小寒'], [300, '大寒'],
];
const JIE_TO_BRANCH = { 315: 2, 345: 3, 15: 4, 45: 5, 75: 6, 105: 7, 135: 8, 165: 9, 195: 10, 225: 11, 255: 0, 285: 1 };

const ANCHOR_DAY = Date.UTC(2022, 9, 19) / DAY; // 2022-10-19（东八区）为乙巳日
const ANCHOR_GZ = 41; // 乙巳

function gzName(index) {
  const i = ((index % 60) + 60) % 60;
  return STEMS[i % 10] + BRANCHES[i % 12];
}

export function createGanzhi(astro) {
  function probeDateForLambda(lambdaDeg, nearMs) {
    const jdUT = nearMs / DAY + 2440587.5;
    const jdTT = jdUT + astro.deltaTSeconds(new Date(nearMs).getUTCFullYear(), 6) / 86400;
    const now = astro.sunApparentLongitudeLowPrecision(jdTT);
    const deltaDeg = ((lambdaDeg - now + 540) % 360) - 180;
    return new Date(nearMs + (deltaDeg / 0.9856) * DAY);
  }

  function termInstant(lambdaDeg, nearMs) {
    return astro.solarTermInstant(lambdaDeg, probeDateForLambda(lambdaDeg, nearMs), 40);
  }

  function termContext(dateMs) {
    const list = TERMS.map(([lon, name]) => ({ lon, name, ms: termInstant(lon, dateMs)?.getTime() ?? null }))
      .filter((t) => t.ms !== null)
      .sort((a, b) => a.ms - b.ms);
    let prev = null; let next = null;
    for (const t of list) {
      if (t.ms <= dateMs) prev = t; else { next = t; break; }
    }
    return { prev, next };
  }

  function effectiveLocal(date, opts = {}) {
    const { timeMode = 'CIVIL', longitudeDeg = null, dayBoundary = 'ZI' } = opts;
    let offsetMin = Number.isFinite(opts.utcOffsetMinutes) ? opts.utcOffsetMinutes : 480;
    if ((timeMode === 'MEAN_SOLAR' || timeMode === 'TRUE_SOLAR') && Number.isFinite(longitudeDeg)) {
      offsetMin = 480 + (longitudeDeg - 120) * 4;
      if (timeMode === 'TRUE_SOLAR') offsetMin += astro.equationOfTimeMinutes(date);
    }
    const shifted = new Date(date.getTime() + offsetMin * 60000);
    const p = {
      y: shifted.getUTCFullYear(), m: shifted.getUTCMonth() + 1, d: shifted.getUTCDate(),
      hh: shifted.getUTCHours(), mm: shifted.getUTCMinutes(), ss: shifted.getUTCSeconds(),
      weekday: shifted.getUTCDay(), offsetMin,
    };
    // 日界：子时换日（23:00 起算次日）
    let dayMs = Date.UTC(p.y, p.m - 1, p.d);
    if (dayBoundary === 'ZI' && p.hh >= 23) dayMs += DAY;
    return { ...p, dayMs };
  }

  function computeFourPillars(date, opts = {}) {
    const eff = effectiveLocal(date, opts);

    // 年柱（立春换年）
    const liChunThis = termInstant(315, Date.UTC(eff.y, 1, 4))?.getTime() ?? null;
    const ganzhiYear = liChunThis !== null && date.getTime() < liChunThis ? eff.y - 1 : eff.y;
    const yearIdx = ((ganzhiYear - 1984) % 60 + 60) % 60;

    // 月柱（节换月）：找不晚于当前时刻的最近“节”
    const jieList = Object.keys(JIE_TO_BRANCH).map(Number)
      .map((lon) => ({ lon, branch: JIE_TO_BRANCH[lon], ms: termInstant(lon, date.getTime())?.getTime() ?? null }))
      .filter((t) => t.ms !== null)
      .sort((a, b) => a.ms - b.ms);
    let jie = null;
    for (const t of jieList) { if (t.ms <= date.getTime()) jie = t; }
    const monthBranch = jie.branch;
    const yearStem = yearIdx % 10;
    const yinStartStem = yearStem === 0 || yearStem === 5 ? 2 : yearStem === 1 || yearStem === 6 ? 4 : yearStem === 2 || yearStem === 7 ? 6 : yearStem === 3 || yearStem === 8 ? 8 : 0;
    const monthOffset = ((monthBranch - 2) + 12) % 12;
    const monthStem = (yinStartStem + monthOffset) % 10;
    const monthIndex = findGanzhiIndex(monthStem, monthBranch);

    // 日柱（锚点：2022-10-19 = 乙巳）
    const dayIdxRel = Math.floor(eff.dayMs / DAY);
    const dayIndex = ((dayIdxRel - ANCHOR_DAY + ANCHOR_GZ) % 60 + 60) % 60;

    // 时柱
    const hourBranch = Math.floor(((eff.hh + 1) % 24) / 2);
    const dayStem = dayIndex % 10;
    const ziStart = dayStem === 0 || dayStem === 5 ? 0 : dayStem === 1 || dayStem === 6 ? 2 : dayStem === 2 || dayStem === 7 ? 4 : dayStem === 3 || dayStem === 8 ? 6 : 8;
    const hourStem = (ziStart + hourBranch) % 10;
    const hourIndex = findGanzhiIndex(hourStem, hourBranch);

    // 旬空
    const xunHead = Math.floor(dayIndex / 10) * 10;
    const voidBranches = [BRANCHES[(xunHead % 12 + 10) % 12], BRANCHES[(xunHead % 12 + 11) % 12]];

    return {
      effective: eff,
      year: { index: yearIdx, name: gzName(yearIdx), stem: STEMS[yearIdx % 10], branch: BRANCHES[yearIdx % 12] },
      month: { index: monthIndex, name: gzName(monthIndex), stem: STEMS[monthStem], branch: BRANCHES[monthBranch] },
      day: { index: dayIndex, name: gzName(dayIndex), stem: STEMS[dayIndex % 10], branch: BRANCHES[dayIndex % 12] },
      hour: { index: hourIndex, name: gzName(hourIndex), stem: STEMS[hourStem], branch: BRANCHES[hourBranch] },
      dayVoid: voidBranches.join(''),
      terms: termContext(date.getTime()),
      weekday: eff.weekday,
    };
  }

  function findGanzhiIndex(stem, branch) {
    for (let i = 0; i < 60; i += 1) {
      if (i % 10 === stem && i % 12 === branch) return i;
    }
    return -1;
  }

  // 日级神煞（标准口诀；“贵人”另附玄机观察值供差异对照）
  function dayShenSha(dayBranch, dayStem) {
    const group = (b) => {
      if (['申', '子', '辰'].includes(b)) return 0;
      if (['寅', '午', '戌'].includes(b)) return 1;
      if (['巳', '酉', '丑'].includes(b)) return 2;
      return 3; // 亥卯未
    };
    const yima = [['寅'], ['申'], ['亥'], ['巳']][group(dayBranch)][0];
    const taohua = [['酉'], ['卯'], ['午'], ['子']][group(dayBranch)][0];
    const huagai = [['辰'], ['戌'], ['丑'], ['未']][group(dayBranch)][0];
    const jiangxing = [['子'], ['午'], ['酉'], ['卯']][group(dayBranch)][0];
    const lu = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' }[dayStem];
    const guiren = {
      甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
      乙: ['子', '申'], 己: ['子', '申'],
      丙: ['亥', '酉'], 丁: ['亥', '酉'],
      壬: ['卯', '巳'], 癸: ['卯', '巳'],
      辛: ['寅', '午'],
    }[dayStem];
    return { 驿马: yima, 桃花: taohua, 日禄: lu, 贵人: guiren.join(''), 华盖: huagai, 将星: jiangxing };
  }

  return { computeFourPillars, dayShenSha, gzName, BRANCH_ELEMENT, BRANCHES, STEMS, termInstant, termContext, probeDateForLambda };
}
