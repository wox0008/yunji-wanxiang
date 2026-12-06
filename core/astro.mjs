// astro.mjs — 时间/儒略日/太阳位置与节气、朔望的高精度求解（lab 层）
// 分层说明：
//   天文层 = Astronomy Engine 2.1.19 (MIT, WOX 既有 owner) —— 节气/朔 的精确时刻由它给出。
//   自研层 = Meeus 低精度太阳视黄经（仅用于"精度分层对照"，不作为主链路）。
export const TZ_CN_OFFSET_MIN = 480; // Asia/Shanghai（本 lab 固定东八区；跨时区由调用方换算 UTC 后传入）

const RAD = Math.PI / 180;

export function createAstro(engine) {
  const cache = new Map();

  function jdFromMs(ms) {
    return ms / 86400000 + 2440587.5;
  }

  function msFromJd(jd) {
    return (jd - 2440587.5) * 86400000;
  }

  // ΔT（TT-UT1, 秒）, Espenak & Meeus 多项式（NASA eclipse 站口径）
  function deltaTSeconds(year, month) {
    const y = year + (month - 0.5) / 12;
    let dt;
    if (y < 1900) {
      const t = (y - 1860) / 100;
      dt = 7.62 + 0.5737 * t - 0.251754 * t * t - 0.01680668 * t ** 3 + 0.0004473624 * t ** 4 - 0.0000007082 * t ** 5;
    } else if (y < 1920) {
      const t = y - 1900;
      dt = -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t ** 3 - 0.000197 * t ** 4;
    } else if (y < 1941) {
      const t = y - 1920;
      dt = 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t ** 3;
    } else if (y < 1961) {
      const t = y - 1950;
      dt = 29.07 + 0.407 * t - (t * t) / 233 + (t ** 3) / 2547;
    } else if (y < 1986) {
      const t = y - 1975;
      dt = 45.45 + 1.067 * t - (t * t) / 260 - (t ** 3) / 718;
    } else if (y < 2005) {
      const t = y - 2000;
      dt = 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5;
    } else if (y < 2050) {
      const t = y - 2000;
      dt = 62.92 + 0.32217 * t + 0.005589 * t * t;
    } else if (y < 2150) {
      dt = -20 + 32 * ((y - 1820) / 100) ** 2 - 0.5628 * (2150 - y);
    } else {
      const u = (y - 1820) / 100;
      dt = -20 + 32 * u * u;
    }
    return dt;
  }

  // Meeus《Astronomical Algorithms》第25章低精度太阳视黄经（精度约 0.01°，≈15 分钟时间量级）
  function sunApparentLongitudeLowPrecision(jdTT) {
    const T = (jdTT - 2451545.0) / 36525;
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const C =
      (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * RAD) +
      (0.019993 - 0.000101 * T) * Math.sin(2 * M * RAD) +
      0.000289 * Math.sin(3 * M * RAD);
    const trueLong = L0 + C;
    const omega = 125.04 - 1934.136 * T;
    const lambda = trueLong - 0.00569 - 0.00478 * Math.sin(omega * RAD);
    return ((lambda % 360) + 360) % 360;
  }

  function dateFromJdUT(jdUT, year, month) {
    const jdTT = jdUT + deltaTSeconds(year, month) / 86400;
    return new Date(msFromJd(jdUT));
  }

  // 节气：求太阳视黄经等于 targetLonDeg 的时刻（返回 UTC Date）
  function solarTermInstant(targetLonDeg, aroundDate, limitDays = 40) {
    const key = `term:${targetLonDeg}:${aroundDate.toISOString().slice(0, 10)}`;
    if (cache.has(key)) return cache.get(key);
    const start = new Date(aroundDate.getTime() - 20 * 86400000);
    const t = engine.SearchSunLongitude(targetLonDeg, start, limitDays);
    const out = t ? t.date : null;
    cache.set(key, out);
    return out;
  }

  // 朔（新月）时刻
  function newMoonInstant(fromDate, limitDays = 45) {
    const key = `nm:${fromDate.toISOString().slice(0, 10)}`;
    if (cache.has(key)) return cache.get(key);
    const t = engine.SearchMoonPhase(0, fromDate, limitDays);
    const out = t ? t.date : null;
    cache.set(key, out);
    return out;
  }

  // 均时差（分钟）：真太阳时 = 平太阳时 + 均时差
  // 注：不用 engine.Equator（本机 astronomy-engine 版本要求 Observer 实例，传 null 会抛错）。
  // 改为由太阳视黄经直接算赤经：RA = atan2(cosε·sinλ, cosλ)，低精度下误差 <1s。
  function equationOfTimeMinutes(date) {
    const T = (jdFromMs(date.getTime()) - 2451545.0) / 36525;
    const L0 = ((280.46646 + 36000.76983 * T + 0.0003032 * T * T) % 360 + 360) % 360;
    const eps = (23.439291 - 0.0130042 * T) * RAD;
    const lambda = sunApparentLongitudeLowPrecision(jdFromMs(date.getTime()) + deltaTSeconds(date.getUTCFullYear(), date.getUTCMonth() + 1) / 86400) * RAD;
    let raDeg = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) / RAD;
    raDeg = ((raDeg % 360) + 360) % 360;
    let eot = L0 - 0.0057183 - raDeg;
    eot = ((eot % 360) + 540) % 360 - 180;
    return eot * 4; // 度 -> 分钟
  }

  // 东八区民用时分量
  function cnParts(date) {
    const shifted = new Date(date.getTime() + TZ_CN_OFFSET_MIN * 60000);
    return {
      y: shifted.getUTCFullYear(),
      m: shifted.getUTCMonth() + 1,
      d: shifted.getUTCDate(),
      hh: shifted.getUTCHours(),
      mm: shifted.getUTCMinutes(),
      ss: shifted.getUTCSeconds(),
      weekday: shifted.getUTCDay(),
    };
  }

  // 东八区民用日序号（用于日差计算）
  function cnCivilDayIndex(date) {
    return Math.floor((date.getTime() + TZ_CN_OFFSET_MIN * 60000) / 86400000);
  }

  // 真太阳时相对东八区民用时的偏移（分钟）
  function trueSolarOffsetMinutes(date, longitudeDeg) {
    const meridian = 120; // 东八区中央经线
    return (longitudeDeg - meridian) * 4 + equationOfTimeMinutes(date);
  }

  return {
    jdFromMs,
    msFromJd,
    deltaTSeconds,
    sunApparentLongitudeLowPrecision,
    solarTermInstant,
    newMoonInstant,
    equationOfTimeMinutes,
    cnParts,
    cnCivilDayIndex,
    trueSolarOffsetMinutes,
  };
}

// 自研低精度节气求解（仅对照用）：二分求 λ(target) 时刻
export function lowPrecisionSolarTerm(targetLonDeg, approxDate) {
  const norm = (x) => ((x % 360) + 360) % 360;
  const f = (ms) => {
    const d = new Date(ms);
    const jdUT = d.getTime() / 86400000 + 2440587.5;
    const p = d;
    const jdTT = jdUT + 69.3 / 86400; // 仅用于本对照：以 2022 年典型 ΔT≈69.3s 近似
    let diff = norm(createAstroLowPrecSun(jdTT) - targetLonDeg);
    if (diff > 180) diff -= 360;
    return diff;
  };
  function createAstroLowPrecSun(jdTT) {
    const T = (jdTT - 2451545.0) / 36525;
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const C =
      (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * RAD) +
      (0.019993 - 0.000101 * T) * Math.sin(2 * M * RAD) +
      0.000289 * Math.sin(3 * M * RAD);
    const omega = 125.04 - 1934.136 * T;
    return norm(L0 + C - 0.00569 - 0.00478 * Math.sin(omega * RAD));
  }
  let lo = approxDate.getTime() - 20 * 86400000;
  let hi = approxDate.getTime() + 20 * 86400000;
  // 保证跨过目标经度
  while (f(lo) > 0) lo -= 5 * 86400000;
  while (f(hi) < 0) hi += 5 * 86400000;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0) lo = mid; else hi = mid;
  }
  return new Date((lo + hi) / 2);
}
