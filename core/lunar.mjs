// lunar.mjs — 农历复刻（自研规则层，基于 Astronomy Engine 的朔与中气时刻）
// 规则：朔日为月首（东八区民用日）；冬至所在朔望月为十一月；
//       相邻两个十一月之间有 13 个月时，第一个不含中气者为闰月，从其前月之号。
const CN = 480 * 60000;
const DAY = 86400000;
const ZHONG_QI = [330, 0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300];

const MONTH_NAMES = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const DAY_NAMES = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

export function createLunar(astro) {
  const cycles = new Map();

  function cnDayIndex(dateMs) {
    return Math.floor((dateMs + CN) / DAY);
  }

  function cnDateFromMs(ms) {
    return new Date(ms + CN);
  }

  // 从 date 起向前找“落在该民用日或之前”的朔
  function shuoOnOrBefore(dateMs) {
    let cursor = new Date(dateMs - 40 * DAY);
    let last = null;
    for (let i = 0; i < 4; i += 1) {
      const nm = astro.newMoonInstant(cursor, 45);
      if (!nm) break;
      if (cnDayIndex(nm.getTime()) <= cnDayIndex(dateMs)) last = nm;
      else break;
      cursor = new Date(nm.getTime() + 25 * DAY);
    }
    return last;
  }

  function winterSolsticeMs(year) {
    const probe = new Date(Date.UTC(year, 11, 21) - CN);
    const t = astro.solarTermInstant(270, probe);
    return t ? t.getTime() : null;
  }

  // 构建以「冬至(year-1)所在十一月」为起点的一轮月表（到 冬至(year)所在十一月为止，不含后者）
  function buildCycle(year) {
    if (cycles.has(year)) return cycles.get(year);
    const ws0 = winterSolsticeMs(year - 1);
    const ws1 = winterSolsticeMs(year);
    const first = shuoOnOrBefore(ws0);
    const endBoundary = shuoOnOrBefore(ws1);
    const starts = [];
    let cursor = new Date(first.getTime());
    while (cursor.getTime() <= endBoundary.getTime() + DAY) {
      const day = cnDayIndex(cursor.getTime());
      if (day >= cnDayIndex(endBoundary.getTime())) break;
      starts.push(day);
      const nextNail = astro.newMoonInstant(new Date(cursor.getTime() + 25 * DAY), 20);
      if (!nextNail) break;
      cursor = new Date(nextNail.getTime());
    }
    // 是否含闰月
    let leapIndex = -1;
    if (starts.length === 13) {
      for (let i = 1; i < starts.length; i += 1) {
        if (!monthHasZhongQi(starts[i], starts[i + 1] ?? cnDayIndex(endBoundary.getTime()))) {
          leapIndex = i;
          break;
        }
      }
    }
    // 编号：闰月重复其前一月之号，且不推进序号
    const months = [];
    let num = 11;
    for (let i = 0; i < starts.length; i += 1) {
      const isLeap = i === leapIndex;
      if (isLeap) {
        months.push({ startDay: starts[i], num: num === 1 ? 12 : num - 1, isLeap: true });
      } else {
        months.push({ startDay: starts[i], num, isLeap: false });
        num = num === 12 ? 1 : num + 1;
      }
    }
    const cycle = { year, months, endDay: cnDayIndex(endBoundary.getTime()) };
    cycles.set(year, cycle);
    return cycle;
  }

  function monthHasZhongQi(startDay, endDay) {
    for (const lon of ZHONG_QI) {
      const approx = new Date(startDay * DAY - CN + 5 * DAY);
      const t = astro.solarTermInstant(lon, approx, 45);
      if (!t) continue;
      const d = cnDayIndex(t.getTime());
      if (d >= startDay && d < endDay) return true;
    }
    return false;
  }

  function lunarFromDate(date) {
    const ms = date.getTime();
    const dayIdx = cnDayIndex(ms);
    const cnYear = cnDateFromMs(ms).getUTCFullYear();
    for (const anchor of [cnYear, cnYear - 1, cnYear + 1]) {
      const cycle = buildCycle(anchor);
      const first = cycle.months[0].startDay;
      const last = cycle.endDay;
      if (dayIdx >= first && dayIdx < last) {
        let mi = 0;
        for (let i = 0; i < cycle.months.length; i += 1) {
          const m = cycle.months[i];
          const next = cycle.months[i + 1]?.startDay ?? last;
          if (dayIdx >= m.startDay && dayIdx < next) { mi = i; break; }
        }
        const m = cycle.months[mi];
        const dayOffset = dayIdx - m.startDay;
        return {
          year: cycle.year,
          month: m.num,
          isLeap: m.isLeap,
          day: dayOffset + 1,
          monthName: `${m.isLeap ? '闰' : ''}${MONTH_NAMES[m.num - 1]}`,
          dayName: DAY_NAMES[dayOffset],
          label: `农历${m.isLeap ? '闰' : ''}${MONTH_NAMES[m.num - 1]}${DAY_NAMES[dayOffset]}`,
          monthStartDayIndex: m.startDay,
        };
      }
    }
    return null;
  }

  return { lunarFromDate, cnDayIndex, buildCycle };
}
