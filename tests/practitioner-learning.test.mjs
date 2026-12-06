import test from 'node:test';
import assert from 'node:assert/strict';
import { createBankModule } from '../bank.mjs';
import {practiceLearningSummary} from '../core/practice-learning.mjs';

const packId = 'PBL-PRACTICE-PERSON';
test('下一轮复习的未完成标记优先于上一轮已复习日期',()=>{
  const row={reviewedAt:'2026-11-01T00:00:00Z',review:{completedAtUtc:null,dueAtUtc:'2026-11-10T00:00:00Z',tags:['chart']}};
  const summary=practiceLearningSummary([row],Date.parse('2026-11-12T00:00:00Z'));
  assert.equal(summary.reviewed,0);assert.equal(summary.dueRecords.length,1);
  assert.equal(summary.skills[0].due,1);
  row.review.completedAtUtc='2026-11-12T01:00:00Z';
  assert.equal(practiceLearningSummary([row]).reviewed,1);
  assert.equal(practiceLearningSummary([row]).dueRecords.length,0);
});
const version = 'v3.1.8';
const card = (cardId, caseId, extra = {}) => ({
  cardId, caseId, mode: 'RULE_APPLICATION', targetType: 'ZIWEI_SOUL_MAJOR_STARS',
  domain: 'PERSON', method: 'ZIWEI', chartInput: {}, practiceQuestion: cardId,
  ...extra,
});
const record = (recordId, question, extra = {}) => ({
  recordId, cardId: question.cardId, caseId: question.caseId,
  questionSnapshot: question, pack: {packId, version}, attemptType: 'FIRST',
  submittedAtUtc: '2020-01-01T00:00:00Z', labelAtReveal: {status:'RESOLVED'},
  score: {state:'WRONG'}, methodJudgments: [{school:'紫微', methodName:'紫微'}],
  ...extra,
});

function setUp(bankRecords, cards, extra = {}) {
  const state = {bankRecords, ...extra};
  const routes = [], notifications = [], writes = [];
  let writable = true, renders = 0;
  const bank = createBankModule({
    getState: () => state,
    save: () => { writes.push(structuredClone(state)); return writable; },
    go: route => { routes.push(route); },
    toast: message => { notifications.push(message); },
    rerender: () => { renders++; },
    esc: value => String(value ?? ''),
    topbar: () => '', tabbar: () => '',
    getQimen: () => null, getLunar: () => null, getGanzhi: () => null,
  });
  bank.state.status = 'ready';
  bank.state.pack = {packId, version, cards, cardById: new Map(cards.map(c => [c.cardId, c])),
    caseById: new Map(cards.map(c => [c.caseId, {domain:c.domain}]))};
  return {bank, state, routes, notifications, writes, get renders() { return renders; },
    rejectWrites: () => { writable = false; }};
}

function reviewInputs(t, entries) {
  const panels = entries.map(([recordId, tags, note]) => ({
    dataset: {practiceReview:recordId},
    querySelector: selector => ({
      '[name="practice-review-due"]': {value:'2030-01-02'},
      '[name="practice-review-topic"]': {value:'排盘口径'},
      '[name="practice-review-note"]': {value:note},
    }[selector]),
    querySelectorAll: () => tags.map(value => ({value})),
  }));
  const before = globalThis.document;
  globalThis.document = {
    querySelectorAll: selector => selector === '[data-practice-review]'
      ? panels : entries[0][1].map(value => ({value})),
    getElementById: id => ({value:id === 'bank-due' ? '2030-01-02' : entries[0][2]}),
  };
  t.after(() => { globalThis.document = before; });
}

test('整案复盘读取被点击记录的字段', async t => {
  const first = card('current', 'CASE-A'), second = card('same-case', 'CASE-A');
  const rows = [record('A', first), record('B', second)];
  const {bank, writes} = setUp(rows, [first, second]);
  reviewInputs(t, [['A',['chart'],'第一题'], ['B',['use'],'第二题']]);
  await bank.action('saveReview', 'B');
  assert.equal(rows[0].review, undefined);
  assert.equal(writes[0].bankRecords[1].review.note, '第二题');
  assert.deepEqual(writes[0].bankRecords[1].review.tags, ['use']);
});

test('保存新错因后才打开同技能的未见新案', async t => {
  const first = card('current', 'CASE-A', {judgmentEventKey:'OLD-EVENT'});
  const options = [card('same-case', 'CASE-A'), card('revealed-card', 'CASE-B', {judgmentEventKey:'KNOWN-EVENT'}),
    card('previous-event', 'CASE-C', {judgmentEventKey:'OLD-EVENT'}), card('already-viewed', 'CASE-D'),
    card('unfinished', 'CASE-E'), card('broken', 'CASE-F', {inputState:'MISSING'}),
    card('different-skill', 'CASE-G', {mode:'ANALYSIS'}), card('next-chart', 'CASE-H')];
  const prior = record('A', first);
  const {bank, writes, routes} = setUp([prior, record('D', options[3])], [first, ...options], {
    bankReveals:[{eventKey:'KNOWN-EVENT', cardId:'revealed-card'}],
    bankDrafts:{unfinished:{cardId:'unfinished', packId, packVersion:version}},
  });
  reviewInputs(t, [['A',['chart'],'复查排盘口径']]);
  await bank.action('saveReviewNext', 'A');
  assert.deepEqual(writes[0]?.bankRecords[0].review.tags, ['chart']);
  assert.equal(writes[0].bankRecords[0].score.state, 'WRONG');
  assert.deepEqual(routes, [{name:'bankflow', cardId:'next-chart'}]);
});

test('本机拒绝保存时保留复盘表单和原记录，禁止跳题', async t => {
  const first = card('current', 'CASE-A');
  const prior = record('A', first, {review:{topic:'旧主题', tags:['use']}});
  const harness = setUp([prior], [first, card('next-chart', 'CASE-B')]);
  harness.rejectWrites();
  reviewInputs(t, [['A',['chart'],'新笔记']]);
  await harness.bank.action('saveReviewNext', 'A');
  assert.equal(harness.writes.length, 1);
  assert.deepEqual(prior.review, {topic:'旧主题', tags:['use']});
  assert.deepEqual(harness.routes, []);
  assert.equal(harness.renders, 0);
  assert.ok(harness.notifications.some(message => message.includes('保存失败')));
});

test('同技能新案用尽时仍保存复盘并说明原因', async t => {
  const first = card('current', 'CASE-A');
  const row = record('A', first);
  const {bank, routes, notifications} = setUp([row], [first, card('same-case', 'CASE-A')]);
  reviewInputs(t, [['A',['chart'],'复查排盘口径']]);
  await bank.action('saveReviewNext', 'A');
  assert.deepEqual(row.review?.tags, ['chart']);
  assert.deepEqual(routes, []);
  assert.ok(notifications.some(message => message.includes('没有未见过的同技能案例')));
  assert.match(bank.renderDetail('A'), /没有未见过的同技能案例/);
});

test('揭晓后的同案下一题标明复盘，保存为复盘草稿', async () => {
  const first = card('current', 'CASE-A');
  const other = card('next-in-case', 'CASE-A', {targetType:'ZIWEI_SOUL_BRANCH'});
  const {bank, state, routes} = setUp([record('A', first)], [first, other]);
  assert.match(bank.renderDetail('A'), /同案下一题（记作复盘）/);
  await bank.action('nextCaseReview', 'A');
  assert.deepEqual(routes, [{name:'bankflow', cardId:'next-in-case'}]);
  assert.equal(state.bankDrafts[other.cardId].attemptType, 'REVIEW');
  assert.equal(state.bankDrafts[other.cardId].knownCase, true);
});

test('教练展示实际标记和已复习记录，快捷研习先去最早到期记录', async () => {
  const first = card('current', 'CASE-A');
  const rows = [
    record('later', first, {review:{tags:['chart'], dueAtUtc:'2020-01-04T10:00:00+08:00'}}),
    record('earliest', first, {attemptType:'REVIEW', review:{tags:['use'], dueAtUtc:'2020-01-02T10:00:00+08:00'}}),
    record('done', first, {hintUsed:true, reviewedAt:'2020-01-05', review:{tags:['chart'], dueAtUtc:'2020-01-01'}}),
    record('copy', first, {importedAsDuplicate:true, review:{tags:['timing'], dueAtUtc:'2020-01-01'}}),
  ];
  const {bank, routes} = setUp(rows, [first]);
  const html = bank.coachingHTML();
  assert.match(html, /排盘口径[\s\S]*标记 2 条[\s\S]*已复习 1 条[\s\S]*到期 1 条/);
  assert.match(html, /取用[\s\S]*复盘作答 1 条/);
  assert.deepEqual(bank.learningProgress(), {submitted:3, reviewed:1, due:2});
  await bank.action('quickStudy');
  assert.deepEqual(routes, [{name:'bankdetail', recordId:'earliest'}]);
});
