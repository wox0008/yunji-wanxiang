import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createAstro } from '../core/astro.mjs';
import { createGanzhi } from '../core/ganzhi.mjs';
import { createLunar } from '../core/lunar.mjs';
import { createBazi } from '../core/bazi.mjs';
import { createZiwei } from '../core/ziwei-adapter.mjs';
import { natalCandidateComparison } from '../core/natal-comparison.mjs';

const env = { Date };
env.self = env;
for (const vendor of ['astronomy-engine.browser.min.js', 'iztro-2.6.1.min.js']) {
  runInNewContext(readFileSync(new URL('../vendor/' + vendor, import.meta.url), 'utf8'), env);
}
const astro = createAstro(env.Astronomy);
const ganzhi = createGanzhi(astro);
const lunar = createLunar(astro);
const baziEngine = createBazi({ astro, ganzhi, lunar });
const ziweiEngine = createZiwei(env.iztro, astro);
const draft = { school: '八字', gender: '男', birthDate: '1990-10-28', birthZone: 'America/New_York', birthLongitude: '' };
const timeSettings = { timeMode: 'CIVIL', longitudeDeg: 120, dayBoundary: 'ZI' };
const schoolSettings = { baziQiYunDays: 3, ziweiYearDivide: 'normal' };
const asOfDate = '2027-01-10';
const compare = (options = {}) => natalCandidateComparison({
  draft, asOfDate, timeSettings, schoolSettings, baziEngine, ziweiEngine, ...options,
});

test('expands the two real instants for a repeated wall clock', () => {
  const comparison = compare({ times: ['01:30', '03:30'] });
  assert.deepEqual(comparison.times, ['01:30', '03:30']);
  assert.deepEqual(comparison.rows.map(({ time, offsetMinutes, instant, status }) => ({ time, offsetMinutes, instant, status })), [
    { time: '01:30', offsetMinutes: -240, instant: '1990-10-28T05:30:00.000Z', status: 'RESOLVED' },
    { time: '01:30', offsetMinutes: -300, instant: '1990-10-28T06:30:00.000Z', status: 'RESOLVED' },
    { time: '03:30', offsetMinutes: -300, instant: '1990-10-28T08:30:00.000Z', status: 'RESOLVED' },
  ]);
  assert.equal(comparison.allResolved, true);
});

test('retains gap and engine failures without labeling successful rows a full comparison', () => {
  const times = ['00:00', '02:30', '04:00', '05:00'];
  const comparison = compare({
    draft: { ...draft, birthDate: '2024-03-10' },
    times,
    baziEngine: (input) => {
      if (input.instant.toISOString() === '2024-03-10T08:00:00.000Z') throw new Error('单盘模拟失败');
      return baziEngine(input);
    },
  });
  assert.deepEqual(comparison.times, times);
  assert.deepEqual(comparison.rows.map(row => [row.time, row.status]), [
    ['00:00', 'RESOLVED'], ['02:30', 'UNRESOLVED'], ['04:00', 'UNRESOLVED'], ['05:00', 'RESOLVED'],
  ]);
  assert.equal(comparison.rows[1].offsetMinutes, null);
  assert.equal(comparison.rows[1].instant, null);
  assert.match(comparison.rows[1].error, /不存在/);
  assert.equal(comparison.rows[2].offsetMinutes, -240);
  assert.equal(comparison.rows[2].instant, '2024-03-10T08:00:00.000Z');
  assert.equal(comparison.rows[2].error, '单盘模拟失败');
  assert.equal(comparison.allResolved, false);
  assert.ok(comparison.commonFacts.yearPillar);
  assert.ok(comparison.differingKeys.includes('hourPillar'));
});

test('compares representative hours including late Zi against one Bazi viewing date', () => {
  const comparison = compare();
  assert.equal(comparison.asOfDate, asOfDate);
  assert.deepEqual(comparison.times, [
    '00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00',
    '14:00', '16:00', '18:00', '20:00', '22:00', '23:30',
  ]);
  assert.equal(comparison.rows.length, 13);
  assert.equal(comparison.allResolved, true);
  assert.ok(comparison.differingKeys.includes('dayPillar'));
  assert.ok(comparison.differingKeys.includes('hourPillar'));
  const first = comparison.rows[0];
  const direct = baziEngine({
    instant: new Date(first.instant), utcOffsetMinutes: first.offsetMinutes, gender: draft.gender,
    dayBoundary: timeSettings.dayBoundary, asOfDate: new Date(asOfDate + 'T12:00:00+08:00'),
  }).chart;
  assert.deepEqual(
    [first.facts.yearPillar, first.facts.monthPillar, first.facts.dayPillar, first.facts.hourPillar],
    direct.fourPillars,
  );
  assert.equal(first.facts.dayun, direct.daYun[direct.currentDaYun].name);
  assert.equal(comparison.commonFacts.liunian, direct.flowYear);
});

test('uses the same natal longitude and viewing day for each Ziwei candidate', () => {
  const target = '2027-09-18';
  const ziweiDraft = {
    ...draft, school: '紫微', birthDate: '1990-06-01', birthZone: 'Asia/Singapore', birthLongitude: '103.82',
  };
  const comparison = compare({
    draft: ziweiDraft, asOfDate: target, times: ['00:00', '06:00'], timeSettings: { ...timeSettings, timeMode: 'MEAN_SOLAR' },
  });
  assert.equal(comparison.allResolved, true);
  for (const row of comparison.rows) {
    const { chart, input } = ziweiEngine({
      instant: new Date(row.instant), utcOffsetMinutes: row.offsetMinutes,
      gender: ziweiDraft.gender, longitudeDeg: 103.82, timeMode: 'MEAN_SOLAR',
    });
    const view = ziweiEngine.horoscope(input, target);
    assert.deepEqual(row.facts, {
      mingGong: chart.earthlyBranchOfSoulPalace,
      shenGong: chart.earthlyBranchOfBodyPalace,
      fiveElementsClass: chart.fiveElementsClass,
      decadal: view.decadal.heavenlyStem + view.decadal.earthlyBranch,
      yearly: view.yearly.heavenlyStem + view.yearly.earthlyBranch,
    });
  }
  assert.ok(comparison.differingKeys.includes('mingGong'));
  assert.ok(comparison.commonFacts.yearly);
});

test('requires explicit IANA zone and requires birth longitude for solar time', () => {
  assert.throws(() => compare({ draft: { ...draft, birthZone: '' } }), /出生地时区/);
  assert.throws(() => compare({ timeSettings: { ...timeSettings, timeMode: 'TRUE_SOLAR' } }), /出生地经度/);
});
