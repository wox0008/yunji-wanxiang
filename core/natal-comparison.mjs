import { calendarDate } from './chart-date.mjs';
import { zonedBirthCandidates } from './prospective.mjs?v=R10.6.0';

const REPRESENTATIVE_TIMES = [
  '00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00',
  '14:00', '16:00', '18:00', '20:00', '22:00', '23:30',
];

function baziFacts(chart) {
  const [yearPillar, monthPillar, dayPillar, hourPillar] = chart.fourPillars;
  let dayun = chart.daYun[chart.currentDaYun]?.name;
  if (chart.luckState === 'BEFORE_FIRST') dayun = '尚未起运';
  if (chart.luckState === 'OUT_OF_RANGE') dayun = '超出已排大运范围';
  return { yearPillar, monthPillar, dayPillar, hourPillar, dayun, liunian: chart.flowYear };
}

function periodGanzhi(period) {
  if (period?.heavenlyStem && period.earthlyBranch) return period.heavenlyStem + period.earthlyBranch;
}

function ziweiFacts(chart, view) {
  return {
    mingGong: chart.earthlyBranchOfSoulPalace,
    shenGong: chart.earthlyBranchOfBodyPalace,
    fiveElementsClass: chart.fiveElementsClass,
    decadal: periodGanzhi(view.decadal),
    yearly: periodGanzhi(view.yearly),
  };
}

// Evaluate only the requested representative clocks; no candidate becomes a birth record.
export function natalCandidateComparison({
  draft, asOfDate, timeSettings = {}, schoolSettings = {}, baziEngine, ziweiEngine,
  times = REPRESENTATIVE_TIMES,
}) {
  const birthDate = calendarDate(draft?.birthDate);
  if (!birthDate) throw new Error('请先填写出生日期');
  const birthZone = String(draft.birthZone ?? '').trim();
  if (!birthZone) throw new Error('候选时辰比较需填写出生地时区');
  const viewingDay = calendarDate(asOfDate);
  if (!viewingDay || viewingDay < birthDate) throw new Error('查盘日期须有效且不早于出生日期');
  if (!['八字', '紫微'].includes(draft.school)) throw new Error('当前门派不支持比较本命时辰');
  if (!Array.isArray(times) || !times.length) throw new Error('请提供要比较的候选时刻');

  const timeMode = timeSettings.timeMode || 'CIVIL';
  const longitude = String(draft.birthLongitude ?? '').trim();
  const validLongitude = longitude && Number.isFinite(Number(longitude)) && Math.abs(Number(longitude)) <= 180;
  if (timeMode !== 'CIVIL' && !validLongitude) throw new Error('太阳时比较需填写有效的出生地经度');
  const birthSettings = {
    timeMode,
    longitudeDeg: validLongitude ? Number(longitude) : 120,
    dayBoundary: timeSettings.dayBoundary || 'ZI',
    gender: draft.gender || '男',
  };

  function computeFacts(instant, offsetMinutes) {
    const input = { ...birthSettings, instant, utcOffsetMinutes: offsetMinutes };
    if (draft.school === '八字') {
      if (typeof baziEngine !== 'function') throw new Error('八字引擎未加载');
      const { chart } = baziEngine({
        ...input, qiYunDays: Number(schoolSettings.baziQiYunDays) || 3,
        asOfDate: new Date(viewingDay + 'T12:00:00+08:00'),
      });
      return baziFacts(chart);
    }
    if (typeof ziweiEngine !== 'function' || typeof ziweiEngine.horoscope !== 'function') {
      throw new Error('紫微本命或运限引擎未加载');
    }
    const { chart, input: natalInput } = ziweiEngine({ ...input, yearDivide: schoolSettings.ziweiYearDivide || 'normal' });
    return ziweiFacts(chart, ziweiEngine.horoscope(natalInput, viewingDay));
  }

  const rows = times.flatMap(time => {
    const unresolved = { time, offsetMinutes: null, instant: null, status: 'UNRESOLVED', facts: {} };
    let candidates;
    try {
      candidates = zonedBirthCandidates(birthDate, time, birthZone);
    } catch (error) {
      return [{ ...unresolved, error: error.message }];
    }
    if (!candidates.length) {
      return [{ ...unresolved, error: '此出生地时区在该日不存在这个时刻' }];
    }
    return candidates.map(({ instant, offsetMinutes }) => {
      const row = { ...unresolved, offsetMinutes, instant: instant.toISOString() };
      try {
        const facts = computeFacts(instant, offsetMinutes);
        if (Object.values(facts).some(value => typeof value !== 'string' || !value)) {
          throw new Error('此候选盘面资料不完整');
        }
        return { ...row, status: 'RESOLVED', facts };
      } catch (error) {
        return { ...row, error: error.message };
      }
    });
  });

  const resolved = rows.filter(row => row.status === 'RESOLVED');
  const commonFacts = {};
  const differingKeys = [];
  for (const [key, value] of Object.entries(resolved[0]?.facts || {})) {
    if (resolved.every(row => row.facts[key] === value)) commonFacts[key] = value;
    else differingKeys.push(key);
  }
  return { asOfDate: viewingDay, times: [...times], rows, allResolved: resolved.length === rows.length, commonFacts, differingKeys };
}
