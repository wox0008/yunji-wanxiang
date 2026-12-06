// ziwei-adapter.mjs — 紫微斗数排盘适配层（iztro 2.6.1，MIT，见 vendor/IZTRO_LICENSE）
// 口径：默认 CIVIL 东八区民用时；可选平太阳时/真太阳时（经度）。
// 早子/晚子：dayBoundary 'ZI' → dayDivide 'forward'（晚子算次日）；'MIDNIGHT' → 'current'（晚子算当日）。
// 校验：ziwei-v4 数据集 50/50 抽样逐宫主星+四化一致；全库 7,697/7,697（2026-10-31 对表）。
// 边界：亮度为 iztro 默认表，与站方私有亮度表不同（仅参考）；不是玄机未公开模型。
export function createZiwei(library, astro) {
  const lib = library?.astro ?? library;
  if (!lib || typeof lib.config !== 'function' || typeof lib.bySolar !== 'function') {
    throw new Error('ZIWEI_LIBRARY_UNAVAILABLE');
  }

  function offsetMinutes(instant, timeMode, longitudeDeg, utcOffsetMinutes) {
    if (timeMode === 'CIVIL') return Number.isFinite(utcOffsetMinutes) ? utcOffsetMinutes : 480;
    const lon = Number(longitudeDeg);
    if (!Number.isFinite(lon)) throw new RangeError('ZIWEI_LONGITUDE_REQUIRED');
    let m = 480 + (lon - 120) * 4;
    if (timeMode === 'TRUE_SOLAR') {
      if (!astro || typeof astro.equationOfTimeMinutes !== 'function') throw new RangeError('ZIWEI_ASTRONOMY_REQUIRED');
      m += astro.equationOfTimeMinutes(instant);
    }
    return m;
  }

  function calculateZiwei({ instant, gender, yearDivide = 'normal', fixLeap = true, timeMode = 'CIVIL', longitudeDeg = 120, dayBoundary = 'ZI', utcOffsetMinutes = 480 }) {
    if (!(instant instanceof Date) || !Number.isFinite(instant.getTime())) throw new RangeError('ZIWEI_INSTANT_INVALID');
    if (gender !== '男' && gender !== '女') throw new RangeError('ZIWEI_GENDER_INVALID');
    const offsetMin = offsetMinutes(instant, timeMode, longitudeDeg, utcOffsetMinutes);
    // 本地 wall clock = UTC + 所选口径的完整偏移（CIVIL 即 +480）。
    const shifted = new Date(instant.getTime() + offsetMin * 60000);
    const y = shifted.getUTCFullYear();
    if (y < 1901 || y > 2100) throw new RangeError('ZIWEI_SUPPORTED_DATE_RANGE_1901_2100');
    const localDate = `${y}-${shifted.getUTCMonth() + 1}-${shifted.getUTCDate()}`;
    // 23:00 起为晚子时（timeIndex 12）；dayDivide 决定晚子算次日还是当日。
    const timeIndex = Math.floor((shifted.getUTCHours() + 1) / 2);
    const dayDivide = dayBoundary === 'MIDNIGHT' ? 'current' : 'forward';
    lib.config({ yearDivide, horoscopeDivide: 'normal', ageDivide: 'normal', dayDivide, algorithm: 'default' });
    const chart = lib.bySolar(localDate, timeIndex, gender, fixLeap, 'zh-CN').toJSON();
    if (chart.palaces?.length !== 12) throw new TypeError('ZIWEI_TWELVE_PALACES_INVALID');
    return {
      chart,
      input: { localDate, timeIndex, gender, yearDivide, fixLeap, timeMode, longitudeDeg: Number(longitudeDeg), dayBoundary, dayDivide, offsetMinutes: offsetMin },
      provenance: {
        algorithm: 'iztro', version: '2.6.1',
        bundleSha256: '01258d870a672430cc02a7c2d958fd8083853ab1fecc6f412a0a855c331cee3b',
        validation: 'ziwei-v4 dataset: 50/50 sample palaces+major-star mutagen; 7697/7697 full (yearDivide=normal)',
      },
    };
  }

  // 大限/流年/小限：复用已存的本命输入重建 astrolabe，再取 horoscope。
  calculateZiwei.horoscope = function horoscope(input, dateStr) {
    if (!input || !dateStr) throw new RangeError('ZIWEI_HOROSCOPE_INPUT_REQUIRED');
    const dayDivide = input.dayBoundary === 'MIDNIGHT' ? 'current' : 'forward';
    lib.config({ yearDivide: input.yearDivide || 'normal', horoscopeDivide: 'normal', ageDivide: 'normal', dayDivide, algorithm: 'default' });
    const astrolabe = lib.bySolar(input.localDate, input.timeIndex, input.gender, input.fixLeap !== false, 'zh-CN');
    return astrolabe.horoscope(dateStr).toJSON();
  };

  return calculateZiwei;
}
