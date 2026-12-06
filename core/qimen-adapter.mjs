// qimen-adapter.mjs — 时家奇门（转盘）适配层（qimen-core.mjs，MIT，见 vendor/QIMEN_LICENSE）
// 快照构建与 universal-lab/app/js/core/public-qimen-node.mjs 同源；去掉了 Node 文件读取与哈希校验（由本目录 vendor 钉死）。
// 口径：CIVIL 东八区、子时换日（ZI）、时家、四柱盘、晚子时 next-day。
// 校验：2026-05-27T02:30Z → 阳遁二局(中元) / 值符天辅 / 值使杜门；2026-06-22T02:30Z → 夏至后阴遁九局。
import { calculateFromSnapshot } from './qimen-core.mjs';

export function createQimen({ astro, ganzhi, lunar }) {
  if (typeof astro?.jdFromMs !== 'function' || typeof ganzhi?.termInstant !== 'function' || typeof lunar?.lunarFromDate !== 'function') {
    throw new Error('QIMEN_FOUNDATION_UNAVAILABLE');
  }

  function cycleIndex(stem, branch) {
    for (let i = 0; i < 60; i += 1) {
      if (ganzhi.STEMS[i % 10] === stem && ganzhi.BRANCHES[i % 12] === branch) return i;
    }
    throw new RangeError('QIMEN_GANZHI_INVALID');
  }
  function xun(index) { return ganzhi.gzName(Math.floor(index / 10) * 10); }
  function checkedSolstice(year, longitude, month, day) {
    const nominal = Date.UTC(year, month - 1, day);
    const date = ganzhi.termInstant(longitude, nominal);
    if (!(date instanceof Date) || !Number.isFinite(date.getTime()) || Math.abs(date.getTime() - nominal) > 8 * 86400000) {
      throw new RangeError('QIMEN_SOLSTICE_UNAVAILABLE');
    }
    return date.getTime() / 86400000 + 2440587.5;
  }

  function buildSnapshot(instant, fourPillars, localInstant = instant) {
    const local = fourPillars.effective;
    if (local.y < 1900 || local.y > 2100) throw new RangeError('QIMEN_SUPPORTED_DATE_RANGE_1900_2100');
    const currentSummer = checkedSolstice(local.y, 90, 6, 21);
    const nextSummer = checkedSolstice(local.y + 1, 90, 6, 21);
    const currentWinter = checkedSolstice(local.y, 270, 12, 21);
    const previousWinter = checkedSolstice(local.y - 1, 270, 12, 21);
    const nextWinter = checkedSolstice(local.y + 1, 270, 12, 21);
    const jd = astro.jdFromMs(instant.getTime());
    const term = fourPillars.terms?.prev?.name;
    if (!term) throw new RangeError('QIMEN_SOLAR_TERM_UNAVAILABLE');
    const hours = Array.from({ length: 12 }, (_, branchIndex) => {
      const stemIndex = (((fourPillars.day.index % 10) % 5) * 2 + branchIndex) % 10;
      const index = cycleIndex(ganzhi.STEMS[stemIndex], ganzhi.BRANCHES[branchIndex]);
      return { ganZhi: ganzhi.gzName(index), xun: xun(index) };
    });
    const chosenHourIndex = Math.floor((local.hh + 1) / 2) % 12;
    if (hours[chosenHourIndex].ganZhi !== fourPillars.hour.name) throw new RangeError('QIMEN_HOUR_PILLAR_MISMATCH');
    const ld = lunar.lunarFromDate(localInstant);
    if (!ld) throw new RangeError('QIMEN_LUNAR_DATE_UNAVAILABLE');
    return {
      solarDate: `${local.y}年${local.m}月${local.d}日`,
      lunarDate: `农历${ld.year}年${ld.monthName}${ld.dayName}`,
      solarYear: local.y,
      julianDay: jd,
      winterSolsticeJulianDay: jd < currentSummer ? previousWinter : currentWinter,
      summerSolsticeJulianDay: jd < currentSummer ? currentSummer : nextSummer,
      nextWinterSolsticeJulianDay: jd >= currentWinter ? nextWinter : currentWinter,
      solarTermName: term,
      yearGanZhi: fourPillars.year.name,
      monthGanZhi: fourPillars.month.name,
      dayGanZhi: fourPillars.day.name,
      dayXun: xun(fourPillars.day.index),
      monthXun: xun(fourPillars.month.index),
      yearXun: xun(fourPillars.year.index),
      hours,
    };
  }

  return function calculateQimen({ instant, timeMode = 'CIVIL', longitudeDeg = 120, dayBoundary = 'ZI' }) {
    if (!(instant instanceof Date) || !Number.isFinite(instant.getTime())) throw new RangeError('QIMEN_INSTANT_INVALID');
    const fourPillars = ganzhi.computeFourPillars(instant, { timeMode, longitudeDeg: Number(longitudeDeg), dayBoundary });
    let offsetMin = 480;
    if (timeMode !== 'CIVIL') {
      offsetMin = 480 + (Number(longitudeDeg) - 120) * 4;
      if (timeMode === 'TRUE_SOLAR') offsetMin += astro.equationOfTimeMinutes(instant);
    }
    const localInstant = new Date(instant.getTime() + (offsetMin - 480) * 60000);
    const snapshot = buildSnapshot(instant, fourPillars, localInstant);
    // 00:00 换日（晚子算当日）：qimen-core 的 same-day 模式用 index 12；补一个当前日子的子时。
    if (dayBoundary === 'MIDNIGHT') snapshot.hours.push({ ...snapshot.hours[0] });
    const localHour = fourPillars.effective.hh;
    class LocalHourDate extends Date { getHours() { return localHour; } }
    const chart = calculateFromSnapshot(snapshot, new LocalHourDate(instant.getTime()), {
      method: '时家', type: '四柱', lateZiHourMode: dayBoundary === 'ZI' ? 'next-day' : 'same-day', location: '起卦地（时间口径见 input）',
    });
    const expected = [fourPillars.year.name, fourPillars.month.name, fourPillars.day.name, fourPillars.hour.name];
    const got = ['year', 'month', 'day', 'time'].map((k) => chart?.info?.siZhu?.[k]);
    if (got.join('|') !== expected.join('|')) throw new TypeError('QIMEN_OUTPUT_CLOCK_MISMATCH');
    if (!Number.isInteger(chart?.raw?.juShu?.number) || chart.raw.juShu.number < 1 || chart.raw.juShu.number > 9) throw new TypeError('QIMEN_JU_INVALID');
    for (const key of ['diPan', 'tianPan', 'jiuXing', 'baMen', 'baShen', 'anGan']) {
      if (Object.keys(chart.raw[key] ?? {}).length !== 9) throw new TypeError(`QIMEN_NINE_PALACES_INVALID:${key}`);
    }
    return {
      chart,
      input: { instantUtc: instant.toISOString(), fourPillars: expected, timeMode, longitudeDeg: Number(longitudeDeg), dayBoundary, offsetMinutes: offsetMin, method: '时家', boardType: '四柱' },
      provenance: {
        algorithm: 'MrJelly/QiMenDunJia', bundleSha256: '6bed2f1763b80ff88931b71db0b09cfc680b92a69931538abbc211df81257dac',
        validation: '2026-05-27 阳遁二局/天辅/杜门; 2026-06-22 阴遁九局/夏至',
      },
    };
  };
}
