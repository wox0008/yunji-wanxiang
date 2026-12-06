// bazi.mjs — 八字排盘（本 lab 规则实现）
// 已核对：三组参考图四柱（1990-01-11 08:00 / 1982-09-25 20:24 / 1988-12-03 13:30）全部一致；
// 十神/藏干/纳音/星运/自坐 已按参考图逐项核对（1990 例）。
// 边界：神煞为子集；空亡按各柱自身旬空（不同软件口径可能不同）；命宫/身宫未实现。
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const STEM_EL = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const STEM_YANG = { 甲: true, 乙: false, 丙: true, 丁: false, 戊: true, 己: false, 庚: true, 辛: false, 壬: true, 癸: false };
const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

const HIDDEN = {
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'], 辰: ['戊', '乙', '癸'], 巳: ['丙', '戊', '庚'],
  午: ['丁', '己'], 未: ['己', '丁', '乙'], 申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲'],
};

const NAYIN = {
  甲子: '海中金', 乙丑: '海中金', 丙寅: '炉中火', 丁卯: '炉中火', 戊辰: '大林木', 己巳: '大林木', 庚午: '路旁土', 辛未: '路旁土', 壬申: '剑锋金', 癸酉: '剑锋金',
  甲戌: '山头火', 乙亥: '山头火', 丙子: '涧下水', 丁丑: '涧下水', 戊寅: '城头土', 己卯: '城头土', 庚辰: '白蜡金', 辛巳: '白蜡金', 壬午: '杨柳木', 癸未: '杨柳木',
  甲申: '泉中水', 乙酉: '泉中水', 丙戌: '屋上土', 丁亥: '屋上土', 戊子: '霹雳火', 己丑: '霹雳火', 庚寅: '松柏木', 辛卯: '松柏木', 壬辰: '长流水', 癸巳: '长流水',
  甲午: '沙中金', 乙未: '沙中金', 丙申: '山下火', 丁酉: '山下火', 戊戌: '平地木', 己亥: '平地木', 庚子: '壁上土', 辛丑: '壁上土', 壬寅: '金箔金', 癸卯: '金箔金',
  甲辰: '覆灯火', 乙巳: '覆灯火', 丙午: '天河水', 丁未: '天河水', 戊申: '大驿土', 己酉: '大驿土', 庚戌: '钗钏金', 辛亥: '钗钏金', 壬子: '桑柘木', 癸丑: '桑柘木',
  甲寅: '大溪水', 乙卯: '大溪水', 丙辰: '沙中土', 丁巳: '沙中土', 戊午: '天上火', 己未: '天上火', 庚申: '石榴木', 辛酉: '石榴木', 壬戌: '大海水', 癸亥: '大海水',
};

const STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
const CHANG_SHENG_START = { 甲: '亥', 乙: '午', 丙: '寅', 丁: '酉', 戊: '寅', 己: '酉', 庚: '巳', 辛: '子', 壬: '申', 癸: '卯' };

const WEN_CHANG = { 甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
const YANG_REN = { 甲: '卯', 乙: '寅', 丙: '午', 丁: '巳', 戊: '午', 己: '巳', 庚: '酉', 辛: '申', 壬: '子', 癸: '亥' };

// 十二节（不含中气）：立春 惊蛰 清明 立夏 芒种 小暑 立秋 白露 寒露 立冬 大雪 小寒
const JIE_LONS = [315, 345, 15, 45, 75, 105, 135, 165, 195, 225, 255, 285];

function rel(dayEl, otherEl) {
  if (otherEl === dayEl) return 'same';
  if (SHENG[dayEl] === otherEl) return 'out';      // 我生
  if (KE[dayEl] === otherEl) return 'wealth';      // 我克
  if (KE[otherEl] === dayEl) return 'officer';     // 克我
  return 'in';                                     // 生我
}
function tenGod(dayStem, otherStem) {
  if (!otherStem) return '';
  const r = rel(STEM_EL[dayStem], STEM_EL[otherStem]);
  const same = STEM_YANG[dayStem] === STEM_YANG[otherStem];
  if (r === 'same') return same ? '比肩' : '劫财';
  if (r === 'out') return same ? '食神' : '伤官';
  if (r === 'wealth') return same ? '偏财' : '正财';
  if (r === 'officer') return same ? '七杀' : '正官';
  return same ? '偏印' : '正印';
}
function stageOf(stem, branch) {
  const start = CHANG_SHENG_START[stem];
  const dir = STEM_YANG[stem] ? 1 : -1;
  const s = BRANCHES.indexOf(start);
  const b = BRANCHES.indexOf(branch);
  const idx = ((b - s) * dir % 12 + 12) % 12;
  return STAGES[idx];
}
function cycleIndex(stem, branch) {
  for (let i = 0; i < 60; i += 1) if (STEMS[i % 10] === stem && BRANCHES[i % 12] === branch) return i;
  return -1;
}
function xunVoid(stem, branch) {
  const i = cycleIndex(stem, branch);
  if (i < 0) return '';
  const head = Math.floor(i / 10) * 10;
  const hb = head % 12;
  return BRANCHES[(hb + 10) % 12] + BRANCHES[(hb + 11) % 12];
}
function naYin(stem, branch) { return NAYIN[stem + branch] || ''; }

const CIVIL_DAY=86400000;
const CIVIL_OFFSET=8*3600000;
const dateLabel=ms=>new Date(ms).toISOString().slice(0,10);
// Apply the existing 360-day conversion, then add its calendar parts to the local birth date.
function shiftBirthDate(birth,years,months,days) {
  const first=new Date(Date.UTC(birth.y+years,birth.m-1+months,1));
  const last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  return Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),Math.min(birth.d,last))+days*CIVIL_DAY;
}
export function createBazi({ astro, ganzhi, lunar }) {
  if (typeof ganzhi?.computeFourPillars !== 'function' || typeof ganzhi?.termInstant !== 'function') throw new Error('BAZI_FOUNDATION_UNAVAILABLE');

  function nearestJie(instant) {
    const t = instant.getTime();
    const list = [];
    for (const lon of JIE_LONS) {
      const d = ganzhi.termInstant(lon, t);
      if (d instanceof Date && Number.isFinite(d.getTime())) list.push({ lon, ms: d.getTime() });
    }
    let prev = null, next = null;
    for (const x of list) {
      if (x.ms <= t && (!prev || x.ms > prev.ms)) prev = x;
      if (x.ms > t && (!next || x.ms < next.ms)) next = x;
    }
    return { prev, next };
  }

  function build(instant, gender, settings) {
    if (!(instant instanceof Date) || !Number.isFinite(instant.getTime())) throw new RangeError('BAZI_INSTANT_INVALID');
    if (gender !== '男' && gender !== '女') throw new RangeError('BAZI_GENDER_INVALID');
    const fp = ganzhi.computeFourPillars(instant, { timeMode: settings.timeMode, longitudeDeg: Number(settings.longitudeDeg), dayBoundary: settings.dayBoundary, utcOffsetMinutes:settings.utcOffsetMinutes });
    const y = fp.effective.y;
    if (y < 1901 || y > 2100) throw new RangeError('BAZI_SUPPORTED_DATE_RANGE_1901_2100');
    const dayStem = fp.day.stem;
    const labels = ['年柱', '月柱', '日柱', '时柱'];
    const raw = [fp.year, fp.month, fp.day, fp.hour];
    const shensha = ganzhi.dayShenSha(fp.day.branch, fp.day.stem);
    const pillars = raw.map((p, i) => {
      const hidden = (HIDDEN[p.branch] || []).map((s) => ({ stem: s, tenGod: tenGod(dayStem, s) }));
      return {
        label: labels[i], stem: p.stem, branch: p.branch, name: p.name,
        tenGod: i === 2 ? '日主' : tenGod(dayStem, p.stem),
        hidden,
        stage: stageOf(dayStem, p.branch),
        selfStage: stageOf(p.stem, p.branch),
        void: xunVoid(p.stem, p.branch),
        naYin: naYin(p.stem, p.branch),
        tags: [],
      };
    });
    // 神煞（子集）：按日主/日支/年支查，命中则标在对应柱
    const marks = {
      驿马: shensha['驿马'], 桃花: shensha['桃花'], 日禄: shensha['日禄'], 贵人: shensha['贵人'], 华盖: shensha['华盖'], 将星: shensha['将星'],
      文昌: WEN_CHANG[dayStem], 羊刃: YANG_REN[dayStem],
    };
    for (const p of pillars) {
      for (const [name, val] of Object.entries(marks)) {
        if (!val) continue;
        if (name === '贵人' ? String(val).includes(p.branch) : val === p.branch) p.tags.push(name);
      }
    }
    // 大运：阳男阴女顺、阴男阳女逆
    const yearYang = STEM_YANG[fp.year.stem];
    const forward = (yearYang && gender === '男') || (!yearYang && gender === '女');
    const jie = nearestJie(instant);
    const target = forward ? jie.next : jie.prev;
    const diffDays = target ? Math.abs(target.ms - instant.getTime()) / 86400000 : 0;
    const dpd = Number(settings.qiYunDays) || 3;
    const convertedDays=Math.round(diffDays*360/dpd);
    const qyYears=Math.floor(convertedDays/360), qyMonths=Math.floor(convertedDays%360/30), qyDays=convertedDays%30;
    const startAge=Math.max(1,Math.round(convertedDays/360));
    const monthIdx=cycleIndex(fp.month.stem,fp.month.branch);
    const birth=fp.effective;
    const starts=Array.from({length:11},(_,i)=>shiftBirthDate(birth,qyYears+i*10,qyMonths,qyDays));
    const daYun=starts.slice(0,10).map((ms,i)=>{
      const idx=((monthIdx+(i+1)*(forward?1:-1))%60+60)%60;
      const stem=STEMS[idx%10],branch=BRANCHES[idx%12];
      return {index:i,startAge:startAge+i*10,startDate:dateLabel(ms),endDate:dateLabel(starts[i+1]),stem,branch,name:stem+branch,tenGod:tenGod(dayStem,stem)};
    });
    const asOf=settings.asOfDate instanceof Date&&Number.isFinite(settings.asOfDate.getTime())?settings.asOfDate:new Date();
    const selectedDay=Math.floor((asOf.getTime()+CIVIL_OFFSET)/CIVIL_DAY)*CIVIL_DAY;
    const asOfFp=ganzhi.computeFourPillars(asOf,{timeMode:'CIVIL',utcOffsetMinutes:480,dayBoundary:'ZI'});
    const lichun=year=>ganzhi.termInstant(315,Date.UTC(year,1,4))?.getTime();
    const solarYear=ms=>{
      const calendarYear=new Date(ms+CIVIL_OFFSET).getUTCFullYear();
      return ms<lichun(calendarYear)?calendarYear-1:calendarYear;
    };
    const nowYear=solarYear(asOf.getTime());
    const curDy=daYun.findIndex((d,i)=>selectedDay>=starts[i]&&selectedDay<starts[i+1]);
    const beforeFirst=selectedDay<starts[0];
    const spanStart=curDy>=0?starts[curDy]:selectedDay,spanEnd=curDy>=0?starts[curDy+1]:selectedDay+CIVIL_DAY;
    // Each row intersects the actual selected 大运, including a partial first or last solar year.
    const firstYear=Math.min(nowYear,solarYear(spanStart-CIVIL_OFFSET));
    const lastYear=Math.max(nowYear,solarYear(spanEnd-CIVIL_OFFSET-1));
    const liuNian=Array.from({length:lastYear-firstYear+1},(_,i)=>{
      const year=firstYear+i, idx=((year-1984)%60+60)%60;
      const name=STEMS[idx%10]+BRANCHES[idx%12];
      const usual=Date.UTC(year,6,1);
      const exactDay=year===nowYear?selectedDay:Math.max(spanStart,Math.min(usual,spanEnd-CIVIL_DAY));
      return {year,age:year-y+1,name,tenGod:tenGod(dayStem,STEMS[idx%10]),current:year===nowYear,viewDate:dateLabel(exactDay)};
    });
    // Use the very same year's stem as the selected instant, including January before 立春.
    const yinStem={甲:2,己:2,乙:4,庚:4,丙:6,辛:6,丁:8,壬:8,戊:0,癸:0}[asOfFp.year.stem];
    const flowMonthBranches = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];
    const flowMonths = flowMonthBranches.map((b, i) => {
      const st = STEMS[(yinStem + i) % 10];
      return { stem: st, branch: b, name: st + b, tenGod: tenGod(dayStem, st) };
    });
    const nowMonth = asOfFp.month.name;
    // 胎元：月干进一位、月支进三位
    const tStem = STEMS[(STEMS.indexOf(fp.month.stem) + 1) % 10];
    const tBranch = BRANCHES[(BRANCHES.indexOf(fp.month.branch) + 3) % 12];
    let offsetMin = Number.isFinite(settings.utcOffsetMinutes) ? settings.utcOffsetMinutes : 480;
    if (settings.timeMode !== 'CIVIL') {
      offsetMin = 480 + (Number(settings.longitudeDeg) - 120) * 4;
      if (settings.timeMode === 'TRUE_SOLAR' && typeof astro?.equationOfTimeMinutes === 'function') offsetMin += astro.equationOfTimeMinutes(instant);
    }
    const localInstant = new Date(instant.getTime() + (offsetMin - 480) * 60000);
    return {
      gender, birthYear:y, viewDate:dateLabel(selectedDay), flowYear:asOfFp.year.name,
      luckState:curDy>=0?'ACTIVE':beforeFirst?'BEFORE_FIRST':'OUT_OF_RANGE', solar: `${fp.effective.y}-${fp.effective.m}-${String(fp.effective.d).padStart(2, '0')} ${String(fp.effective.hh).padStart(2, '0')}:${String(fp.effective.mm).padStart(2, '0')}`,
      lunar: lunar.lunarFromDate(localInstant)?.label || '',
      fourPillars: raw.map((p) => p.name),
      dayMaster: { stem: dayStem, element: STEM_EL[dayStem], yinYang: STEM_YANG[dayStem] ? '阳' : '阴' },
      pillars,
      qiYun: {
        startDate:dateLabel(starts[0]),
        direction: forward ? '顺' : '逆',
        years: qyYears, months: qyMonths, days: qyDays, daysPerYear: dpd,
        text: `出生后${qyYears}年${qyMonths}个月${qyDays}天起运（${forward ? '顺' : '逆'}排·${dpd}天=1年）`,
        nextJie: target ? new Date(target.ms).toISOString().slice(0, 10) : null,
      },
      daYun, currentDaYun: curDy, liuNian,
      flowMonths: { year: nowYear, items: flowMonths, current: nowMonth },
      taiYuan: { stem: tStem, branch: tBranch, name: tStem + tBranch, naYin: naYin(tStem, tBranch) },
      shensha: ['驿马', '桃花', '日禄', '贵人', '华盖', '将星', '文昌', '羊刃'],
      offsetMinutes: offsetMin,
    };
  }

  return function calculateBazi({ instant, gender, timeMode = 'CIVIL', longitudeDeg = 120, dayBoundary = 'ZI', qiYunDays = 3, utcOffsetMinutes = 480, asOfDate }) {
    const settings = { utcOffsetMinutes, asOfDate, timeMode, longitudeDeg: Number(longitudeDeg), dayBoundary, qiYunDays: Number(qiYunDays) || 3 };
    const chart = build(instant, gender, settings);
    return { chart, input: { instantUtc: instant.toISOString(), gender, ...settings, offsetMinutes: chart.offsetMinutes }, provenance: { implementation: 'lab-rules', validated: 'four pillars matched 3 reference charts; tables checked on 1990 example' } };
  };
}
