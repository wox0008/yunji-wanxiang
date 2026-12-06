import test from 'node:test';
import assert from 'node:assert/strict';
import * as birthTime from '../core/prospective.mjs';

const { zonedBirthCandidates, zonedBirthInstant } = birthTime;
const newYork = 'America/New_York';
const foldDate = '1990-10-28';
const foldTime = '01:30';

test('selects either real instant for a repeated New York birth clock', () => {
  assert.equal(zonedBirthInstant(foldDate, foldTime, newYork, -240).instant.toISOString(), '1990-10-28T05:30:00.000Z');
  assert.equal(zonedBirthInstant(foldDate, foldTime, newYork, -300).instant.toISOString(), '1990-10-28T06:30:00.000Z');
  assert.throws(() => zonedBirthInstant(foldDate, foldTime, newYork), /夏令时重复/);
});

test('exposes the two candidate offsets in instant order', () => {
  assert.deepEqual(zonedBirthCandidates(foldDate, foldTime, newYork), [
    { instant: new Date('1990-10-28T05:30:00Z'), offsetMinutes: -240, timeZone:newYork },
    { instant: new Date('1990-10-28T06:30:00Z'), offsetMinutes: -300, timeZone:newYork },
  ]);
});

test('keeps automatic resolution and the return shape for a unique birth clock', () => {
  assert.deepEqual(zonedBirthInstant('1990-06-01', '13:30', 'Asia/Singapore'), {
    instant: new Date('1990-06-01T05:30:00Z'), offsetMinutes: 480, timeZone: 'Asia/Singapore',
  });
});

test('rejects a spring-forward gap even if an offset is supplied', () => {
  assert.deepEqual(zonedBirthCandidates('2024-03-10', '02:30', newYork), []);
  for (const offset of [undefined, -300, -240]) {
    assert.throws(() => zonedBirthInstant('2024-03-10', '02:30', newYork, offset), /不存在这个时刻/);
  }
});

test('accepts existing numeric and form offsets only when they match a real candidate', () => {
  assert.equal(zonedBirthInstant(foldDate,foldTime,newYork,'-300').offsetMinutes,-300);
  assert.throws(()=>zonedBirthInstant(foldDate,foldTime,newYork,null),/夏令时重复/);
  for (const offset of [-360, NaN, Infinity]) {
    assert.throws(() => zonedBirthInstant(foldDate, foldTime, newYork, offset), /UTC 偏移.*(?:不匹配|不符)/);
  }
  assert.throws(() => zonedBirthInstant('1990-06-01', '13:30', 'Asia/Singapore', 0), /UTC 偏移.*(?:不匹配|不符)/);
});

test('accepts an explicit zero offset in a repeated London clock', () => {
  assert.deepEqual(zonedBirthInstant('2024-10-27', '01:30', 'Europe/London', 0), {
    instant: new Date('2024-10-27T01:30:00Z'), offsetMinutes: 0, timeZone: 'Europe/London',
  });
});

test('rejects invalid date, time or IANA timezone input', () => {
  assert.throws(() => zonedBirthCandidates('2024-02-30', '01:30', newYork), /日期或时间无效/);
  assert.throws(() => zonedBirthCandidates('2024-02-29', '25:30', newYork), /日期或时间无效/);
  assert.throws(() => zonedBirthCandidates('2024-02-29', '01:30', 'Example/City'), /时区无效/);
});
