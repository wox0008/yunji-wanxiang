import test from 'node:test';
import assert from 'node:assert/strict';
import { pairedFusionGain } from '../core/practice-learning.mjs';
import { latestPracticeDraft } from '../core/practice-resume.mjs';
import { commitState } from '../core/prospective.mjs';

const prediction = (id, original, combined, extra = {}) => ({
  recordId: id, judgmentEventKey: id, submittedAtUtc: '2026-11-10T00:00:00Z',
  attemptType: 'FIRST', questionSnapshot: {mode: 'BINARY'},
  labelAtReveal: {status: 'RESOLVED', value: 'YES'},
  fusionComparison: {school: '紫微', first: {value: original}},
  sealedBatch: {fusionAttempts: [{value: combined, attemptType: 'FIRST'}]},
  ...extra,
});

test('同题合参同时保留纠正、改错、弃权与未决', () => {
  const records = [prediction('corrected', 'NO', 'YES'), prediction('worsened', 'YES', 'NO'),
    prediction('held', 'ABSTAIN', 'YES'), prediction('pending', 'YES', 'YES', {labelAtReveal: {status: 'UNKNOWN'}})];
  const result = pairedFusionGain(records);
  assert.equal(result.corrected, 1);
  assert.equal(result.worsened, 1);
  assert.equal(result.paired, 2);
  assert.equal(result.primaryHeld, 1);
  assert.equal(result.unresolved, 1);
});

test('提示、复盘和同事件副本不会增加独立样本数', () => {
  const records = [prediction('original', 'NO', 'YES'),
    prediction('copy', 'NO', 'YES', {judgmentEventKey: 'original'}),
    prediction('hint', 'NO', 'YES', {hintUsed: true}),
    prediction('review', 'NO', 'YES', {attemptType: 'REVIEW'})];
  assert.equal(pairedFusionGain(records).paired, 1);
});

test('继续练习只恢复注册题包中仍存在且未提交的草稿', () => {
  const pack = {packId: 'LOCAL', version: 'v1', cardById: new Map([['q1', {}]])};
  const draft = {cardId: 'q1', packId: 'LOCAL', packVersion: 'v1', updatedAtUtc: '2026-11-10T00:00:00Z'};
  assert.equal(latestPracticeDraft({q1: draft}, pack), draft);
  assert.equal(latestPracticeDraft({q1: {...draft, submittedRecordId: 'sealed'}}, pack), null);
  assert.equal(latestPracticeDraft({q1: {...draft, cardId: 'removed'}}, pack), null);
  assert.equal(latestPracticeDraft({q1: {...draft, packVersion: 'unknown'}}, pack), null);
});

test('保存失败回滚原状态，成功时保留修改', () => {
  const state = {records: [{id: 'P1', reading: {answer: 'YES'}}]};
  const original = structuredClone(state);
  const saved = commitState(state, () => false, () => state.records.push({id: 'P2'}));
  assert.equal(saved.ok, false);
  assert.deepEqual(state, original);
  assert.equal(commitState(state, () => true, () => state.records.push({id: 'P2'})).ok, true);
  assert.equal(state.records.length, 2);
});
