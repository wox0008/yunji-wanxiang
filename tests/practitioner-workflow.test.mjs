import test from 'node:test';
import assert from 'node:assert/strict';
import { sealFreeOriginal, verifyFreeSeal } from '../core/record-integrity.mjs';

import {
  SELF_MODES, selfMode, validateSelfQuestion, selfQuestionSnapshot, selfReadingLabel,
  isSelfReviewOnly,
} from '../core/practitioner-workflow.mjs';

const event = {
  mode: 'EVENT', text: '  来问者原话  ', formalQuestion: ' 首付款到账了吗？ ',
  type: 'OWNED_OR_DUE_RECEIVABLE_RECEIPT', criterion: ' 银行凭证记载实际到账 ',
  deadline: '2027-02-10', subjectAlias: ' 甲-17 ', subjectId: 'subject-1',
};

test('自问事件与应期要求明确类型、验案条件与有效截止日', () => {
  assert.equal(typeof validateSelfQuestion, 'function', '新增自问校验函数');
  assert.deepEqual(Object.keys(SELF_MODES), ['EVENT', 'TIMING', 'COMPARE', 'INTERPRET']);
  for (const mode of ['EVENT', 'TIMING']) {
    assert.equal(validateSelfQuestion({...event, mode}), '');
    assert.match(validateSelfQuestion({...event, mode, type: ''}), /题型/);
    assert.match(validateSelfQuestion({...event, mode, criterion: '　'}), /验案条件/);
    assert.match(validateSelfQuestion({...event, mode, deadline: '2027-02-30'}), /期限/);
  }
  assert.match(validateSelfQuestion({...event, mode: ''}), /问法/);
  assert.match(validateSelfQuestion({mode: 'INTERPRET', text: ''}), /所问/);
  assert.equal(validateSelfQuestion({mode: 'INTERPRET', text: '核对当前职责变化'}), '');
});

test('原话与正式断题一同冻结且修改验案条件会破坏原封存', async () => {
  assert.equal(typeof selfQuestionSnapshot, 'function', '新增自问封存快照函数');
  const snapshot = selfQuestionSnapshot(event);
  assert.deepEqual(snapshot, {
    kind: 'BINARY', selfMode: 'EVENT', originalQuestion: '来问者原话',
    formalQuestion: '首付款到账了吗？', type: 'OWNED_OR_DUE_RECEIVABLE_RECEIPT',
    criterion: '银行凭证记载实际到账', deadline: '2027-02-10',
    subjectAlias: '甲-17', subjectId: 'subject-1',
  });
  assert.equal(selfQuestionSnapshot({...event, formalQuestion: ' '}).formalQuestion, '来问者原话');
  const rec = {
    kind: 'real', caseId: 'self-test', questionSnapshot: snapshot, questionText: snapshot.formalQuestion,
    school: '六爻', chart: {moving: [1]}, reading: {answer: 'YES', text: '合成依据'},
    sealedAtUtc: '2026-11-12T01:00:00Z',
  };
  const sealed = {...rec, ...await sealFreeOriginal(rec)};
  assert.equal(await verifyFreeSeal(sealed), 'VERIFIED');
  assert.equal(await verifyFreeSeal({...sealed, questionSnapshot: {...snapshot, criterion: '仅签约'}}), 'MISMATCH');
});

test('方案比较保留真实选项，解读归档，应期继续待验，旧事件仍显示原判断', () => {
  assert.equal(typeof selfMode, 'function', '新增自问模式读取函数');
  assert.equal(selfMode({reading: {answer: 'NO'}}), 'EVENT');
  assert.equal(selfReadingLabel({reading: {answer: 'NO'}}), '否');
  assert.equal(selfReadingLabel({reading: {answer: 'ABSTAIN'}}), '暂不断');
  const form = {mode: 'COMPARE', text: '如何选择工作', optionA: '留任', optionB: '接受邀约'};
  assert.equal(validateSelfQuestion(form), '');
  assert.match(validateSelfQuestion({...form, optionB: ' 留任 '}), /不同/);
  assert.match(validateSelfQuestion({...form, optionB: ''}), /方案/);
  const compare = {questionSnapshot: selfQuestionSnapshot(form), reading: {choice: 'B', answer: null}};
  assert.equal(isSelfReviewOnly(compare), true);
  assert.equal(selfReadingLabel(compare), '接受邀约');
  assert.equal(selfReadingLabel({...compare, reading: {choice: 'ABSTAIN'}}), '暂不断');
  const timing = {questionSnapshot: selfQuestionSnapshot({...event, mode: 'TIMING'}), reading: {answer: null}};
  assert.equal(timing.questionSnapshot.kind, 'TIMING_WINDOW');
  assert.equal(isSelfReviewOnly(timing), false);
  assert.equal(selfReadingLabel(timing), '应期判断');
  const interpret = {questionSnapshot: selfQuestionSnapshot({mode: 'INTERPRET', text: '看看近况'})};
  assert.equal(isSelfReviewOnly(interpret), true);
  assert.equal(selfReadingLabel(interpret), '阶段解读');
});
