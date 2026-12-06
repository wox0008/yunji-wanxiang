// src/constants.ts
var TIAN_GAN = ["\u7532", "\u4E59", "\u4E19", "\u4E01", "\u620A", "\u5DF1", "\u5E9A", "\u8F9B", "\u58EC", "\u7678"];
var DI_ZHI = ["\u5B50", "\u4E11", "\u5BC5", "\u536F", "\u8FB0", "\u5DF3", "\u5348", "\u672A", "\u7533", "\u9149", "\u620C", "\u4EA5"];
var SAN_QI_LIU_YI = ["\u620A", "\u5DF1", "\u5E9A", "\u8F9B", "\u58EC", "\u7678", "\u4E01", "\u4E19", "\u4E59"];
var LUO_SHU_ORDER = ["1", "8", "3", "4", "9", "2", "7", "6"];
var DISPLAY_ORDER = ["9", "2", "7", "6", "1", "8", "3", "4"];
var PALACE_ANGLE = {
  1: 180,
  2: 45,
  3: 270,
  4: 315,
  5: 0,
  6: 135,
  7: 90,
  8: 225,
  9: 0
};
var BASIC_STARS = {
  1: "\u5929\u84EC",
  8: "\u5929\u4EFB",
  3: "\u5929\u51B2",
  4: "\u5929\u8F85",
  9: "\u5929\u82F1",
  2: "\u5929\u82AE",
  7: "\u5929\u67F1",
  6: "\u5929\u5FC3",
  5: "\u5929\u79BD"
};
var BASIC_GATES = {
  1: "\u4F11\u95E8",
  8: "\u751F\u95E8",
  3: "\u4F24\u95E8",
  4: "\u675C\u95E8",
  9: "\u666F\u95E8",
  2: "\u6B7B\u95E8",
  7: "\u60CA\u95E8",
  6: "\u5F00\u95E8",
  5: ""
};
var BASIC_GODS = ["\u503C\u7B26", "\u817E\u86C7", "\u592A\u9634", "\u516D\u5408", "\u767D\u864E", "\u7384\u6B66", "\u4E5D\u5730", "\u4E5D\u5929"];
var STANDARD_STARS = ["\u5929\u82F1", "\u5929\u82AE", "\u5929\u67F1", "\u5929\u5FC3", "\u5929\u84EC", "\u5929\u4EFB", "\u5929\u51B2", "\u5929\u8F85"];
var STANDARD_GATES = ["\u666F\u95E8", "\u6B7B\u95E8", "\u60CA\u95E8", "\u5F00\u95E8", "\u4F11\u95E8", "\u751F\u95E8", "\u4F24\u95E8", "\u675C\u95E8"];
var STANDARD_GODS = ["\u503C\u7B26", "\u817E\u86C7", "\u592A\u9634", "\u516D\u5408", "\u767D\u864E", "\u7384\u6B66", "\u4E5D\u5730", "\u4E5D\u5929"];
var XUN_SHOU_TO_FULL_MAP = {
  \u620A: "\u7532\u5B50\u620A",
  \u5DF1: "\u7532\u620C\u5DF1",
  \u5E9A: "\u7532\u7533\u5E9A",
  \u8F9B: "\u7532\u5348\u8F9B",
  \u58EC: "\u7532\u8FB0\u58EC",
  \u7678: "\u7532\u5BC5\u7678"
};
var NUM_TO_CHAR = {
  1: "\u4E00",
  2: "\u4E8C",
  3: "\u4E09",
  4: "\u56DB",
  5: "\u4E94",
  6: "\u516D",
  7: "\u4E03",
  8: "\u516B",
  9: "\u4E5D"
};
var ZHI_TO_GONG = {
  \u5B50: "1",
  \u4E11: "8",
  \u5BC5: "8",
  \u536F: "3",
  \u8FB0: "4",
  \u5DF3: "4",
  \u5348: "9",
  \u672A: "2",
  \u7533: "2",
  \u9149: "7",
  \u620C: "6",
  \u4EA5: "6"
};

// src/calendar/native.ts
var SOLAR_TERM_NAMES = [
  "\u5C0F\u5BD2",
  "\u5927\u5BD2",
  "\u7ACB\u6625",
  "\u96E8\u6C34",
  "\u60CA\u86F0",
  "\u6625\u5206",
  "\u6E05\u660E",
  "\u8C37\u96E8",
  "\u7ACB\u590F",
  "\u5C0F\u6EE1",
  "\u8292\u79CD",
  "\u590F\u81F3",
  "\u5C0F\u6691",
  "\u5927\u6691",
  "\u7ACB\u79CB",
  "\u5904\u6691",
  "\u767D\u9732",
  "\u79CB\u5206",
  "\u5BD2\u9732",
  "\u971C\u964D",
  "\u7ACB\u51AC",
  "\u5C0F\u96EA",
  "\u5927\u96EA",
  "\u51AC\u81F3"
];
var SIXTY_CYCLE = Array.from({ length: 60 }, (_, index) => `${TIAN_GAN[index % 10]}${DI_ZHI[index % 12]}`);
var JIE_MONTH_TERM_INDEXES = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 0];
var SOLAR_TERM_LONGITUDES = [285, 300, 315, 330, 345, 0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 255, 270];
var CHINA_TIME_OFFSET_DAYS = 8 / 24;
var DEFAULT_SOLAR_TERM_MODE = "lite";
var DEFAULT_LATE_ZI_HOUR_MODE = "same-day";
var LUNAR_DAY_NAMES = [
  "",
  "\u521D\u4E00",
  "\u521D\u4E8C",
  "\u521D\u4E09",
  "\u521D\u56DB",
  "\u521D\u4E94",
  "\u521D\u516D",
  "\u521D\u4E03",
  "\u521D\u516B",
  "\u521D\u4E5D",
  "\u521D\u5341",
  "\u5341\u4E00",
  "\u5341\u4E8C",
  "\u5341\u4E09",
  "\u5341\u56DB",
  "\u5341\u4E94",
  "\u5341\u516D",
  "\u5341\u4E03",
  "\u5341\u516B",
  "\u5341\u4E5D",
  "\u4E8C\u5341",
  "\u5EFF\u4E00",
  "\u5EFF\u4E8C",
  "\u5EFF\u4E09",
  "\u5EFF\u56DB",
  "\u5EFF\u4E94",
  "\u5EFF\u516D",
  "\u5EFF\u4E03",
  "\u5EFF\u516B",
  "\u5EFF\u4E5D",
  "\u4E09\u5341"
];
function mod(value, divisor) {
  return (value % divisor + divisor) % divisor;
}
function degToRad(degrees) {
  return degrees * Math.PI / 180;
}
function normalizeDegrees(degrees) {
  return mod(degrees, 360);
}
function angleDelta(from, to) {
  return mod(from - to + 180, 360) - 180;
}
function getHourIndex(hour = (/* @__PURE__ */ new Date()).getHours(), options = {}) {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new RangeError(`hour must be an integer from 0 to 23, received ${hour}`);
  }
  if (hour === 23) {
    return (options.lateZiHourMode ?? DEFAULT_LATE_ZI_HOUR_MODE) === "same-day" ? 12 : 0;
  }
  return Math.floor((hour + 1) / 2) % 12;
}
function assertValidDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError("date must be a valid Date instance");
  }
}
function assertValidYear(year) {
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new RangeError(`year must be an integer from 1900 to 2100, received ${year}`);
  }
}
function getJulianDay(date) {
  assertValidDate(date);
  let year = date.getFullYear();
  let month = date.getMonth() + 1;
  const day = date.getDate() + (date.getHours() + (date.getMinutes() + (date.getSeconds() + date.getMilliseconds() / 1e3) / 60) / 60) / 24;
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const century = Math.floor(year / 100);
  const gregorianCorrection = 2 - century + Math.floor(century / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + gregorianCorrection - 1524.5;
}
function getDateFromJulianDay(julianDay) {
  let z = Math.floor(julianDay + 0.5);
  const f = julianDay + 0.5 - z;
  if (z >= 2299161) {
    const alpha = Math.floor((z - 186721625e-2) / 36524.25);
    z += 1 + alpha - Math.floor(alpha / 4);
  }
  const b = z + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);
  const day = b - d - Math.floor(30.6001 * e) + f;
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;
  const dayInt = Math.floor(day);
  let dayFraction = day - dayInt;
  let hours = Math.floor(dayFraction * 24);
  dayFraction = dayFraction * 24 - hours;
  let minutes = Math.floor(dayFraction * 60);
  dayFraction = dayFraction * 60 - minutes;
  let seconds = Math.round(dayFraction * 60);
  if (seconds >= 60) {
    seconds -= 60;
    minutes += 1;
  }
  if (minutes >= 60) {
    minutes -= 60;
    hours += 1;
  }
  return new Date(year, month - 1, dayInt, hours, minutes, seconds);
}
function getDeltaTSeconds(year) {
  const t = year - 2e3;
  return 62.92 + 0.32217 * t + 5589e-6 * t * t;
}
function getApparentSolarLongitude(julianDayUtc) {
  const year = getDateFromJulianDay(julianDayUtc).getFullYear();
  const julianDayTt = julianDayUtc + getDeltaTSeconds(year) / 86400;
  const t = (julianDayTt - 2451545) / 36525;
  const l0 = normalizeDegrees(280.46646 + 36000.76983 * t + 3032e-7 * t * t);
  const m = normalizeDegrees(357.52911 + 35999.05029 * t - 1537e-7 * t * t + t * t * t / 2449e4);
  const c = (1.914602 - 4817e-6 * t - 14e-6 * t * t) * Math.sin(degToRad(m)) + (0.019993 - 101e-6 * t) * Math.sin(degToRad(2 * m)) + 289e-6 * Math.sin(degToRad(3 * m));
  const trueLongitude = l0 + c;
  const omega = 125.04 - 1934.136 * t;
  return normalizeDegrees(trueLongitude - 569e-5 - 478e-5 * Math.sin(degToRad(omega)));
}
function getSolarTermJulianDayByLongitude(year, targetLongitude) {
  const approxMonth = Math.floor(mod(targetLongitude - 285, 360) / 30);
  const startDate = new Date(year, approxMonth, 1);
  let low = getJulianDay(startDate) - 8;
  let high = low + 32;
  while (angleDelta(getApparentSolarLongitude(low), targetLongitude) > 0) {
    low -= 16;
    high -= 16;
  }
  while (angleDelta(getApparentSolarLongitude(high), targetLongitude) < 0) {
    low += 16;
    high += 16;
  }
  for (let i = 0; i < 60; i += 1) {
    const middle = (low + high) / 2;
    if (angleDelta(getApparentSolarLongitude(middle), targetLongitude) < 0) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return (low + high) / 2;
}
function getSolarTermJulianDayByMode(year, termIndex, options) {
  const mode = options.solarTermMode ?? DEFAULT_SOLAR_TERM_MODE;
  if (mode === "shouxing") {
    return options.solarTermJulianDayResolver ? options.solarTermJulianDayResolver(year, termIndex) : getSolarTermJulianDayByLongitude(year, SOLAR_TERM_LONGITUDES[termIndex]) + CHINA_TIME_OFFSET_DAYS;
  }
  return getSolarTermJulianDayByLongitude(year, SOLAR_TERM_LONGITUDES[termIndex]) + CHINA_TIME_OFFSET_DAYS;
}
function getSolarTermDate(year, termIndex, options = {}) {
  assertValidYear(year);
  return getDateFromJulianDay(getSolarTermJulianDayByMode(year, termIndex, options));
}
function getSolarTermJulianDay(year, name, options = {}) {
  const termIndex = SOLAR_TERM_NAMES.indexOf(name);
  if (termIndex === -1) {
    throw new Error(`unknown solar term: ${name}`);
  }
  return getJulianDay(getSolarTermDate(year, termIndex, options));
}
function getSolarTermName(date, options = {}) {
  assertValidDate(date);
  const year = date.getFullYear();
  let currentTerm = "\u51AC\u81F3";
  for (let termIndex = 0; termIndex < SOLAR_TERM_NAMES.length; termIndex += 1) {
    if (date.getTime() >= getSolarTermDate(year, termIndex, options).getTime()) {
      currentTerm = SOLAR_TERM_NAMES[termIndex];
    }
  }
  return currentTerm;
}
function isIntlChineseCalendarSupported() {
  try {
    const parts = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
      year: "numeric",
      month: "long",
      day: "numeric"
    }).formatToParts(new Date(2026, 4, 27));
    return parts.some((part) => String(part.type) === "yearName") && parts.some((part) => part.type === "month");
  } catch {
    return false;
  }
}
function getSixtyCycle(index) {
  return SIXTY_CYCLE[mod(index, 60)];
}
function getCycleIndex(ganZhi) {
  return SIXTY_CYCLE.indexOf(ganZhi);
}
function getXun(ganZhi) {
  const index = getCycleIndex(ganZhi);
  if (index === -1) return "";
  return SIXTY_CYCLE[Math.floor(index / 10) * 10];
}
function getYearGanZhi(date, options) {
  const year = date.getFullYear();
  const liChun = getSolarTermDate(year, 2, options);
  const ganzhiYear = date.getTime() >= liChun.getTime() ? year : year - 1;
  return getSixtyCycle(ganzhiYear - 1984);
}
function getJieMonthIndex(date, options) {
  const year = date.getFullYear();
  let monthIndex = date.getTime() >= getSolarTermDate(year, 2, options).getTime() ? 0 : 11;
  for (let i = 0; i < JIE_MONTH_TERM_INDEXES.length; i += 1) {
    const termIndex = JIE_MONTH_TERM_INDEXES[i];
    const termYear = termIndex === 0 ? year + 1 : year;
    if (date.getTime() >= getSolarTermDate(termYear, termIndex, options).getTime()) {
      monthIndex = i;
    }
  }
  return monthIndex;
}
function getMonthGanZhi(date, yearGanZhi, options) {
  const monthIndex = getJieMonthIndex(date, options);
  const yearStemIndex = TIAN_GAN.indexOf(yearGanZhi[0]);
  const yinMonthStemIndex = mod(yearStemIndex * 2 + 2, 10);
  const stem = TIAN_GAN[mod(yinMonthStemIndex + monthIndex, 10)];
  const branch = DI_ZHI[mod(2 + monthIndex, 12)];
  return `${stem}${branch}`;
}
function getDateForLateZiDay(date, options) {
  if ((options.lateZiHourMode ?? DEFAULT_LATE_ZI_HOUR_MODE) === "next-day" && date.getHours() === 23) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  }
  return date;
}
function getDayGanZhi(date) {
  const localMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return getSixtyCycle(Math.floor(getJulianDay(localMidnight) + 0.5) + 49);
}
function getHours(dayGanZhi, options = {}) {
  const dayStemIndex = TIAN_GAN.indexOf(dayGanZhi[0]);
  const firstHourStemIndex = mod(dayStemIndex % 5 * 2, 10);
  const hours = DI_ZHI.map((branch, branchIndex) => {
    const ganZhi = `${TIAN_GAN[mod(firstHourStemIndex + branchIndex, 10)]}${branch}`;
    return {
      ganZhi,
      xun: getXun(ganZhi)
    };
  });
  if ((options.lateZiHourMode ?? DEFAULT_LATE_ZI_HOUR_MODE) === "same-day") {
    const nextDayStemIndex = mod(dayStemIndex + 1, 10);
    const lateZiGanZhi = `${TIAN_GAN[mod(nextDayStemIndex % 5 * 2, 10)]}\u5B50`;
    hours.push({
      ganZhi: lateZiGanZhi,
      xun: getXun(lateZiGanZhi)
    });
  }
  return hours;
}
function formatSolarDate(date) {
  return `${date.getFullYear()}\u5E74${date.getMonth() + 1}\u6708${date.getDate()}\u65E5`;
}
function formatLunarDate(date) {
  if (!isIntlChineseCalendarSupported()) {
    return "";
  }
  const parts = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
    year: "numeric",
    month: "long",
    day: "numeric"
  }).formatToParts(date);
  const yearName = parts.find((part) => String(part.type) === "relatedYear")?.value ?? "";
  const sexagenaryYear = parts.find((part) => String(part.type) === "yearName")?.value ?? "";
  const monthName = parts.find((part) => part.type === "month")?.value ?? "";
  const dayNumber = Number(parts.find((part) => part.type === "day")?.value);
  const dayName = LUNAR_DAY_NAMES[dayNumber] ?? `${dayNumber}`;
  if (sexagenaryYear && monthName && dayName) {
    return `\u519C\u5386${sexagenaryYear}\u5E74${monthName}${dayName}`;
  }
  return yearName && monthName && dayName ? `\u519C\u5386${yearName}\u5E74${monthName}${dayName}` : "";
}
function createCalendarSnapshot(date, options = {}) {
  assertValidDate(date);
  const calendarOptions = {
    solarTermMode: options.solarTermMode ?? DEFAULT_SOLAR_TERM_MODE,
    lateZiHourMode: options.lateZiHourMode ?? DEFAULT_LATE_ZI_HOUR_MODE,
    ...options.solarTermJulianDayResolver ? { solarTermJulianDayResolver: options.solarTermJulianDayResolver } : {}
  };
  const yearGanZhi = getYearGanZhi(date, calendarOptions);
  const monthGanZhi = getMonthGanZhi(date, yearGanZhi, calendarOptions);
  const dayGanZhi = getDayGanZhi(getDateForLateZiDay(date, calendarOptions));
  const hours = getHours(dayGanZhi, calendarOptions);
  const julianDay = getJulianDay(date);
  const currentYear = date.getFullYear();
  const currentSummer = getSolarTermJulianDay(currentYear, "\u590F\u81F3", calendarOptions);
  const currentWinter = getSolarTermJulianDay(currentYear, "\u51AC\u81F3", calendarOptions);
  const previousWinter = getSolarTermJulianDay(currentYear - 1, "\u51AC\u81F3", calendarOptions);
  const nextSummer = getSolarTermJulianDay(currentYear + 1, "\u590F\u81F3", calendarOptions);
  const nextWinter = getSolarTermJulianDay(currentYear + 1, "\u51AC\u81F3", calendarOptions);
  const isBeforeCurrentSummer = julianDay < currentSummer;
  const isAfterCurrentWinter = julianDay >= currentWinter;
  return {
    solarDate: formatSolarDate(date),
    lunarDate: formatLunarDate(date),
    solarYear: currentYear,
    julianDay,
    winterSolsticeJulianDay: isBeforeCurrentSummer ? previousWinter : currentWinter,
    summerSolsticeJulianDay: isBeforeCurrentSummer ? currentSummer : nextSummer,
    nextWinterSolsticeJulianDay: isAfterCurrentWinter ? nextWinter : currentWinter,
    solarTermName: getSolarTermName(date, calendarOptions),
    yearGanZhi,
    monthGanZhi,
    dayGanZhi,
    dayXun: getXun(dayGanZhi),
    monthXun: getXun(monthGanZhi),
    yearXun: getXun(yearGanZhi),
    hours
  };
}

// src/bamen.ts
function distributeBaMen(zhiFuGong, shiGan, _diPan, type = "yang") {
  const originalGong = zhiFuGong === "5" ? "2" : zhiFuGong;
  const zhiShiMen = BASIC_GATES[originalGong] ?? "";
  const steps = Math.max(TIAN_GAN.indexOf(shiGan), 0);
  let currentGong = Number(originalGong);
  for (let i = 0; i < steps; i += 1) {
    if (type === "yang") {
      currentGong = currentGong === 9 ? 1 : currentGong + 1;
    } else {
      currentGong = currentGong === 1 ? 9 : currentGong - 1;
    }
  }
  const zhiShiGong = currentGong === 5 ? "2" : currentGong.toString();
  const zhiShiMenIndex = LUO_SHU_ORDER.findIndex((gong) => BASIC_GATES[gong] === zhiShiMen);
  const luoGongIndex = LUO_SHU_ORDER.indexOf(zhiShiGong);
  if (zhiShiMenIndex === -1 || luoGongIndex === -1) {
    return {
      zhiShiGong,
      zhiShiMen,
      baMen: { ...BASIC_GATES }
    };
  }
  const rotateSteps = (luoGongIndex - zhiShiMenIndex + 8) % 8;
  const baMen = { 1: "", 2: "", 3: "", 4: "", 5: "", 6: "", 7: "", 8: "", 9: "" };
  for (let i = 0; i < LUO_SHU_ORDER.length; i += 1) {
    const original = LUO_SHU_ORDER[i];
    const target = LUO_SHU_ORDER[(i + rotateSteps) % LUO_SHU_ORDER.length];
    baMen[target] = BASIC_GATES[original];
  }
  return {
    zhiShiGong,
    zhiShiMen,
    baMen
  };
}

// src/bashen.ts
var COUNTER_CLOCKWISE_ORDER = ["1", "6", "7", "2", "9", "4", "3", "8"];
function distributeBaShen(zhiFuGong, type = "yang") {
  const gongOrder = type === "yang" ? LUO_SHU_ORDER : COUNTER_CLOCKWISE_ORDER;
  const baShen = { 1: "", 2: "", 3: "", 4: "", 5: "", 6: "", 7: "", 8: "", 9: "" };
  const startGong = zhiFuGong === "5" ? "2" : zhiFuGong;
  const startIndex = gongOrder.indexOf(startGong);
  if (startIndex === -1) {
    return baShen;
  }
  for (let i = 0; i < BASIC_GODS.length; i += 1) {
    const gong = gongOrder[(startIndex + i) % gongOrder.length];
    baShen[gong] = BASIC_GODS[i];
  }
  return baShen;
}

// src/dipan.ts
function getDiPan(type, num) {
  if (!Number.isInteger(num) || num < 1 || num > 9) {
    throw new RangeError(`ju number must be an integer from 1 to 9, received ${num}`);
  }
  const result = {};
  let currentGong = num;
  for (const stem of SAN_QI_LIU_YI) {
    result[currentGong.toString()] = stem;
    if (type === "yang") {
      currentGong = currentGong === 9 ? 1 : currentGong + 1;
    } else {
      currentGong = currentGong === 1 ? 9 : currentGong - 1;
    }
  }
  return result;
}

// src/jiuxing.ts
function findStemPalace(diPan, stem) {
  return Object.keys(diPan).find((gong) => gong !== "5" && diPan[gong] === stem);
}
function distributeJiuXing(diPan, xunShou, shiGan, _type = "yang") {
  const zhiFuGong = findStemPalace(diPan, xunShou) ?? "2";
  const zhiFuXing = BASIC_STARS[zhiFuGong];
  if (!shiGan) {
    return {
      zhiFuGong,
      zhiFuLuoGong: zhiFuGong,
      zhiFuXing,
      jiuXing: { ...BASIC_STARS }
    };
  }
  const zhiFuLuoGong = findStemPalace(diPan, shiGan) ?? (diPan["5"] === shiGan ? "2" : zhiFuGong);
  const zhiFuIndex = LUO_SHU_ORDER.indexOf(zhiFuGong);
  const luoGongIndex = LUO_SHU_ORDER.indexOf(zhiFuLuoGong);
  if (zhiFuIndex === -1 || luoGongIndex === -1) {
    return {
      zhiFuGong,
      zhiFuLuoGong,
      zhiFuXing,
      jiuXing: { ...BASIC_STARS }
    };
  }
  const steps = (luoGongIndex - zhiFuIndex + 8) % 8;
  const jiuXing = { 1: "", 2: "", 3: "", 4: "", 5: "", 6: "", 7: "", 8: "", 9: "" };
  for (let i = 0; i < LUO_SHU_ORDER.length; i += 1) {
    const originalGong = LUO_SHU_ORDER[i];
    const newGong = LUO_SHU_ORDER[(i + steps) % LUO_SHU_ORDER.length];
    jiuXing[newGong] = originalGong === "2" ? "\u79BD\u82AE" : BASIC_STARS[originalGong];
  }
  return {
    zhiFuGong,
    zhiFuLuoGong,
    zhiFuXing,
    jiuXing
  };
}

// src/qimen.ts
var JIE_QI_JU_SUAN = [
  { jieqi: "\u51AC\u81F3", numbers: "174" },
  { jieqi: "\u60CA\u86F0", numbers: "174" },
  { jieqi: "\u5C0F\u5BD2", numbers: "285" },
  { jieqi: "\u5927\u5BD2", numbers: "396" },
  { jieqi: "\u6625\u5206", numbers: "396" },
  { jieqi: "\u96E8\u6C34", numbers: "963" },
  { jieqi: "\u6E05\u660E", numbers: "417" },
  { jieqi: "\u7ACB\u590F", numbers: "417" },
  { jieqi: "\u7ACB\u6625", numbers: "852" },
  { jieqi: "\u8C37\u96E8", numbers: "528" },
  { jieqi: "\u5C0F\u6EE1", numbers: "528" },
  { jieqi: "\u8292\u79CD", numbers: "639" },
  { jieqi: "\u590F\u81F3", numbers: "936" },
  { jieqi: "\u767D\u9732", numbers: "936" },
  { jieqi: "\u5C0F\u6691", numbers: "825" },
  { jieqi: "\u5927\u6691", numbers: "714" },
  { jieqi: "\u79CB\u5206", numbers: "714" },
  { jieqi: "\u7ACB\u79CB", numbers: "258" },
  { jieqi: "\u5BD2\u9732", numbers: "693" },
  { jieqi: "\u7ACB\u51AC", numbers: "693" },
  { jieqi: "\u5904\u6691", numbers: "147" },
  { jieqi: "\u971C\u964D", numbers: "582" },
  { jieqi: "\u5C0F\u96EA", numbers: "582" },
  { jieqi: "\u5927\u96EA", numbers: "471" }
];
var JU_NUMBERS_MAP = Object.fromEntries(
  JIE_QI_JU_SUAN.map(({ jieqi, numbers }) => [jieqi, numbers])
);
var DEFAULT_OPTIONS = {
  type: "\u56DB\u67F1",
  method: "\u65F6\u5BB6",
  solarTermMode: "shouxing",
  lateZiHourMode: "same-day",
  purpose: "\u7EFC\u5408",
  location: "\u9ED8\u8BA4\u4F4D\u7F6E"
};
function normalizeError(error) {
  return {
    error: true,
    message: error instanceof Error ? error.message : String(error)
  };
}
function getLastHour(snapshot) {
  return snapshot.hours[snapshot.hours.length - 1];
}
function getMethodGanZhi(snapshot, hourIndex, method) {
  if (method === "\u65F6\u5BB6") return snapshot.hours[hourIndex]?.ganZhi ?? getLastHour(snapshot)?.ganZhi ?? "";
  if (method === "\u65E5\u5BB6") return snapshot.dayGanZhi;
  if (method === "\u6708\u5BB6") return snapshot.monthGanZhi;
  return snapshot.yearGanZhi;
}
function getMethodXun(snapshot, hourIndex, method) {
  if (method === "\u65F6\u5BB6") return snapshot.hours[hourIndex]?.xun ?? getLastHour(snapshot)?.xun ?? "";
  if (method === "\u65E5\u5BB6") return snapshot.dayXun;
  if (method === "\u6708\u5BB6") return snapshot.monthXun;
  return snapshot.yearXun;
}
function calculateJuShu(snapshot, method = "\u65F6\u5BB6", hourIndex = 0) {
  const jieQiName = method === "\u5E74\u5BB6" ? "\u7ACB\u6625" : snapshot.solarTermName;
  const ganZhi = method === "\u65F6\u5BB6" || method === "\u65E5\u5BB6" ? snapshot.dayGanZhi : getMethodGanZhi(snapshot, hourIndex, method);
  const tgIndex = TIAN_GAN.indexOf(ganZhi[0]);
  const dzIndex = DI_ZHI.indexOf(ganZhi[1]);
  if (tgIndex === -1 || dzIndex === -1) {
    throw new Error(`invalid gan-zhi value: ${ganZhi}`);
  }
  const fuTouDzIndex = (dzIndex - tgIndex % 5 + 12) % 12;
  const fuTouDiZhi = DI_ZHI[fuTouDzIndex];
  const yuan = ["\u5B50", "\u5348", "\u536F", "\u9149"].includes(fuTouDiZhi) ? 0 : ["\u5BC5", "\u7533", "\u5DF3", "\u4EA5"].includes(fuTouDiZhi) ? 1 : 2;
  const dunType = snapshot.julianDay >= snapshot.winterSolsticeJulianDay && snapshot.julianDay < snapshot.summerSolsticeJulianDay ? "yang" : "yin";
  const juNumbers = JU_NUMBERS_MAP[jieQiName] ?? "111";
  const juNumber = Number(juNumbers.charAt(yuan));
  const yuanName = ["\u4E0A\u5143", "\u4E2D\u5143", "\u4E0B\u5143"][yuan];
  return {
    jieQiName,
    type: dunType,
    number: juNumber,
    yuan: yuanName,
    fullName: `${dunType === "yin" ? "\u9634\u9041" : "\u9633\u9041"}${NUM_TO_CHAR[juNumber]}\u5C40 (${yuanName})`,
    formatCode: `${dunType}-${juNumber}`
  };
}
function getXunShouLiuYi(ganZhi) {
  const tgIdx = TIAN_GAN.indexOf(ganZhi[0]);
  const dzIdx = DI_ZHI.indexOf(ganZhi[1]);
  if (tgIdx === -1 || dzIdx === -1) return "\u620A";
  const headDzIdx = (dzIdx - tgIdx + 12) % 12;
  const heads = ["\u5B50", "\u620C", "\u7533", "\u5348", "\u8FB0", "\u5BC5"];
  const stems = ["\u620A", "\u5DF1", "\u5E9A", "\u8F9B", "\u58EC", "\u7678"];
  const listIdx = heads.indexOf(DI_ZHI[headDzIdx]);
  return listIdx === -1 ? "\u620A" : stems[listIdx];
}
function getXunShou(snapshot, hourIndex, method) {
  return getXunShouLiuYi(getMethodGanZhi(snapshot, hourIndex, method));
}
function getKongWang(snapshot, hourIndex, method) {
  const xun = getMethodXun(snapshot, hourIndex, method);
  const xunToKongWang = {
    \u7532\u5B50: ["\u620C", "\u4EA5"],
    \u7532\u620C: ["\u7533", "\u9149"],
    \u7532\u7533: ["\u5348", "\u672A"],
    \u7532\u5348: ["\u8FB0", "\u5DF3"],
    \u7532\u8FB0: ["\u5BC5", "\u536F"],
    \u7532\u5BC5: ["\u5B50", "\u4E11"]
  };
  return xunToKongWang[xun] ?? [];
}
function getKongWangGong(kongWangZhi) {
  return kongWangZhi.map((zhi) => ZHI_TO_GONG[zhi]).filter((gong) => Boolean(gong));
}
function getMaStar(snapshot, hourIndex, method) {
  const ganZhi = getMethodGanZhi(snapshot, hourIndex, method);
  const zhi = ganZhi[1] ?? "";
  const maMapping = {
    \u7533: "\u5BC5",
    \u5B50: "\u5BC5",
    \u8FB0: "\u5BC5",
    \u5BC5: "\u7533",
    \u5348: "\u7533",
    \u620C: "\u7533",
    \u4EA5: "\u5DF3",
    \u536F: "\u5DF3",
    \u672A: "\u5DF3",
    \u5DF3: "\u4EA5",
    \u9149: "\u4EA5",
    \u4E11: "\u4EA5"
  };
  const maZhi = maMapping[zhi] ?? "";
  return { zhi: maZhi, gong: ZHI_TO_GONG[maZhi] ?? "" };
}
function calculateAnGan(zhiShiGong, shiGan, xunShou, type, diPan) {
  const anGan = { 1: "", 2: "", 3: "", 4: "", 5: "", 6: "", 7: "", 8: "", 9: "" };
  const stemsSeq = ["\u620A", "\u5DF1", "\u5E9A", "\u8F9B", "\u58EC", "\u7678", "\u4E01", "\u4E19", "\u4E59"];
  const startStem = shiGan === "\u7532" ? xunShou : shiGan;
  let stemIndex = stemsSeq.indexOf(startStem);
  let currentGong = Number(zhiShiGong);
  if (stemIndex === -1) stemIndex = 0;
  if (diPan[currentGong.toString()] === startStem) currentGong = 5;
  for (let i = 0; i < 9; i += 1) {
    anGan[currentGong.toString()] = stemsSeq[stemIndex];
    stemIndex = (stemIndex + 1) % stemsSeq.length;
    currentGong = type === "yang" ? currentGong === 9 ? 1 : currentGong + 1 : currentGong === 1 ? 9 : currentGong - 1;
  }
  return anGan;
}
function findGong(obj, val) {
  return Object.keys(obj).find((key) => obj[key] === val || val === "\u5929\u82AE" && obj[key] === "\u79BD\u82AE") ?? "9";
}
function calculateBrief(date, options = {}) {
  try {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    return calculateBriefFromSnapshot(createCalendarSnapshot(date, opts), date, opts);
  } catch (error) {
    return { ...normalizeError(error), info: { ju: "", fu: "", shi: "" } };
  }
}
function calculateBriefFromSnapshot(snapshot, date, options = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const hourIndex = getHourIndex(date.getHours(), opts);
  const juShu = calculateJuShu(snapshot, opts.method, hourIndex);
  const xunShou = getXunShou(snapshot, hourIndex, opts.method);
  const luoGongGan = getMethodGanZhi(snapshot, hourIndex, opts.method)[0] ?? "";
  const diPan = getDiPan(juShu.type, juShu.number);
  const jiuXingResult = distributeJiuXing(diPan, xunShou, luoGongGan, juShu.type);
  const baMenResult = distributeBaMen(jiuXingResult.zhiFuGong, luoGongGan, diPan, juShu.type);
  return {
    info: {
      jieqi: `\u8282\u6C14\uFF1A${juShu.jieQiName}`,
      ju: juShu.fullName,
      fu: `\u503C\u7B26\uFF1A${jiuXingResult.zhiFuXing}`,
      shi: `\u503C\u4F7F\uFF1A${baMenResult.zhiShiMen}`
    }
  };
}
function calculate(date, options = {}) {
  try {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    return calculateFromSnapshot(createCalendarSnapshot(date, opts), date, opts);
  } catch (error) {
    return normalizeError(error);
  }
}
function calculateFromSnapshot(snapshot, date, options = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const hourIndex = getHourIndex(date.getHours(), opts);
  const siZhu = {
    year: snapshot.yearGanZhi,
    month: snapshot.monthGanZhi,
    day: snapshot.dayGanZhi,
    time: snapshot.hours[hourIndex]?.ganZhi ?? getLastHour(snapshot)?.ganZhi ?? ""
  };
  const juShu = calculateJuShu(snapshot, opts.method, hourIndex);
  const xunShou = getXunShou(snapshot, hourIndex, opts.method);
  const luoGongGan = getMethodGanZhi(snapshot, hourIndex, opts.method)[0] ?? "";
  const kongWangZhi = getKongWang(snapshot, hourIndex, opts.method);
  const kongWangGong = getKongWangGong(kongWangZhi);
  const maStar = getMaStar(snapshot, hourIndex, opts.method);
  const diPan = getDiPan(juShu.type, juShu.number);
  const jiuXingResult = distributeJiuXing(diPan, xunShou, luoGongGan, juShu.type);
  const baMenResult = distributeBaMen(jiuXingResult.zhiFuGong, luoGongGan, diPan, juShu.type);
  const zhiFuLuoGong = jiuXingResult.zhiFuLuoGong || jiuXingResult.zhiFuGong;
  const baShen = distributeBaShen(zhiFuLuoGong, juShu.type);
  const anGan = calculateAnGan(baMenResult.zhiShiGong, luoGongGan, xunShou, juShu.type, diPan);
  const zhiFuIdx = LUO_SHU_ORDER.indexOf(jiuXingResult.zhiFuGong);
  const shiGanIdx = LUO_SHU_ORDER.indexOf(jiuXingResult.zhiFuLuoGong);
  const rotateSteps = (shiGanIdx - zhiFuIdx + 8) % 8;
  const tianPan = { 1: "", 2: "", 3: "", 4: "", 5: "", 6: "", 7: "", 8: "", 9: "" };
  LUO_SHU_ORDER.forEach((gong, index) => {
    const dpStem = diPan[gong];
    const targetGong = LUO_SHU_ORDER[(index + rotateSteps) % LUO_SHU_ORDER.length];
    tianPan[targetGong] = gong === "2" && diPan["5"] ? `${diPan["5"]}
${dpStem}` : dpStem;
  });
  tianPan["5"] = tianPan[LUO_SHU_ORDER[(LUO_SHU_ORDER.indexOf("2") + rotateSteps) % LUO_SHU_ORDER.length]];
  const mergedDiPan = {
    ...diPan,
    2: diPan["5"] ? `${diPan["5"]}
${diPan["2"]}` : diPan["2"]
  };
  const baseArr = DISPLAY_ORDER.map((gong) => ({ diPan: mergedDiPan[gong] ?? "" }));
  const starArr = STANDARD_STARS.map((name) => {
    const gong = findGong(jiuXingResult.jiuXing, name);
    return { star: name === "\u5929\u82AE" && jiuXingResult.jiuXing[gong] === "\u79BD\u82AE" ? "\u79BD\u82AE" : name, tianpan: tianPan[gong] ?? "" };
  });
  const dayKongWangZhiArr = getKongWang(snapshot, hourIndex, "\u65E5\u5BB6");
  const dayKwGongs = getKongWangGong(dayKongWangZhiArr);
  const dayMa = getMaStar(snapshot, hourIndex, "\u65E5\u5BB6");
  const dayMarkerArr = [];
  const timeMarkerArr = [];
  const anGanArr = [];
  DISPLAY_ORDER.forEach((gong) => {
    const dayMarkers = [];
    const timeMarkers = [];
    anGanArr.push(anGan[gong] || "");
    if (dayMa.gong === gong) dayMarkers.push("\u9A6C");
    if (dayKwGongs.includes(gong)) dayMarkers.push("\u7A7A");
    if (maStar.gong === gong) timeMarkers.push("\u9A6C");
    if (kongWangGong.includes(gong)) timeMarkers.push("\u7A7A");
    dayMarkerArr.push(dayMarkers.join(" "));
    timeMarkerArr.push(timeMarkers.join(" "));
  });
  const curStarGong = findGong(jiuXingResult.jiuXing, "\u5929\u82F1");
  const curGateGong = findGong(baMenResult.baMen, "\u666F\u95E8");
  const curGodGong = findGong(baShen, "\u503C\u7B26");
  return {
    info: {
      date: snapshot.solarDate,
      lunar: snapshot.lunarDate,
      jieqi: `\u8282\u6C14\uFF1A${juShu.jieQiName}`,
      ju: juShu.fullName,
      fu: `\u503C\u7B26\uFF1A${jiuXingResult.zhiFuXing}`,
      shi: `\u503C\u4F7F\uFF1A${baMenResult.zhiShiMen}`,
      kong: kongWangZhi.join(""),
      siZhu,
      xunshou: XUN_SHOU_TO_FULL_MAP[xunShou] || ""
    },
    baseArr,
    starArr,
    gateArr: [...STANDARD_GATES],
    godArr: [...STANDARD_GODS],
    dayMarkerArr,
    timeMarkerArr,
    anGanArr,
    baseOrder: [...DISPLAY_ORDER],
    isYinDun: juShu.type === "yin",
    starAngle: PALACE_ANGLE[curStarGong] || 0,
    gateAngle: PALACE_ANGLE[curGateGong] || 0,
    godAngle: PALACE_ANGLE[curGodGong] || 0,
    raw: {
      siZhu,
      juShu,
      xunShou,
      diPan: mergedDiPan,
      tianPan,
      jiuXing: jiuXingResult.jiuXing,
      baMen: baMenResult.baMen,
      baShen,
      anGan
    }
  };
}
export {
  calculate,
  calculateBrief,
  calculateBriefFromSnapshot,
  calculateFromSnapshot,
  calculateJuShu
};
