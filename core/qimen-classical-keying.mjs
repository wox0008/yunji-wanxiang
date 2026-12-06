// Public-domain classical text, retained with its conditions and transcription issues.
// This is the named source's table, not a scalar auspiciousness model.
export const QIMEN_KEYING_SOURCE = Object.freeze({
  title: '奇門寶鑑御定', section: '混合百神', revision: '2353651',
  url: 'https://zh.wikisource.org/w/index.php?title=奇门宝鉴御定&oldid=2353651',
  observedAt: '2026-09-30', transcription: 'WIKISOURCE_TRADITIONAL_RENDERING',
  scanCollation: 'NOT_COMPLETED',
});

import { QIMEN_RAW as RAW } from './qimen-classical-excerpts.mjs';

const TABLE = new Map();
let uncertain;
for (const rawText of RAW.trim().split('\n')) {
  const match = /^六([甲乙丙丁己庚辛壬癸])(?:加|交)([甲乙丙丁己庚辛壬癸卒])[；：](.+)$/.exec(rawText);
  if (!match) throw new TypeError('QIMEN_CLASSICAL_TEXT_PARSE_INVALID');
  const [, upper, lower, prose] = match;
  const record = { status: 'SOURCE_TEXT', name: prose.split('，')[0], rawText,
    polarity: null, source: QIMEN_KEYING_SOURCE, sourceStems: { upper, lower },
    uncertainties: rawText.includes('二句有誤') ? ['SOURCE_MARKS_TWO_CLAUSES_ERRONEOUS'] : [] };
  if (lower === '卒') uncertain = { ...record, status: 'TRANSCRIPTION_UNRESOLVED',
    uncertainties: ['SOURCE_LOWER_CHARACTER_IS_NOT_A_HEAVENLY_STEM'] };
  else TABLE.set(upper + lower, record);
}
if (TABLE.size !== 80 || !uncertain) throw new TypeError('QIMEN_CLASSICAL_TEXT_COVERAGE_INVALID');

export function lookupQimenClassicalKeYing(upper, lower) {
  if (!/^[甲乙丙丁戊己庚辛壬癸]$/.test(upper) || !/^[甲乙丙丁戊己庚辛壬癸]$/.test(lower)) throw new RangeError('QIMEN_CLASSICAL_STEM_INVALID');
  const key = (upper === '戊' ? '甲' : upper) + (lower === '戊' ? '甲' : lower);
  const record = key === '辛辛' ? uncertain : TABLE.get(key);
  if (!record) throw new TypeError('QIMEN_CLASSICAL_TEXT_UNBOUND');
  return { ...structuredClone(record), inputStems: { upper, lower },
    requestedSourcePair: { upper: key[0], lower: key[1] },
    canonicalPairBound: record.status !== 'TRANSCRIPTION_UNRESOLVED',
    aliasBasis: 'SOURCE_ENDNOTE_LEAVES_JIA_WITH_WU',
    interpretation: 'RAW_CONDITIONAL_TEXT_NOT_YET_TARGET_RESOLVED' };
}

export const QIMEN_KEYING_COVERAGE = Object.freeze({ sourceRecordCount: 81,
  resolvedPairCount: 80, unresolvedPairCount: 1, source: QIMEN_KEYING_SOURCE });
