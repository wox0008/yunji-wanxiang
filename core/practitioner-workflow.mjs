import { calendarDate } from './chart-date.mjs';

export const SELF_MODES = Object.freeze({
  EVENT: '事件判断',
  TIMING: '应期判断',
  COMPARE: '方案比较',
  INTERPRET: '阶段解读',
});

const SNAPSHOT_KIND = Object.freeze({
  EVENT: 'BINARY',
  TIMING: 'TIMING_WINDOW',
  COMPARE: 'COMPARE',
  INTERPRET: 'INTERPRET',
});
const ANSWER_LABELS = Object.freeze({ YES: '是', NO: '否', ABSTAIN: '暂不断' });
const cleanText = value => typeof value === 'string' ? value.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').trim() : '';
const knownMode = mode => typeof mode === 'string' && Object.hasOwn(SELF_MODES, mode);
const optionKey = value => value.normalize('NFKC').replace(/\s+/gu, ' ').trim();

export function selfMode(record) {
  const mode = record?.questionSnapshot?.selfMode;
  return knownMode(mode) ? mode : 'EVENT';
}

export function validateSelfQuestion(form) {
  const mode = form?.mode;
  if (!knownMode(mode)) return '请选择本次问法';
  if (!cleanText(form.text)) return '请先写清所问';
  if (mode === 'EVENT' || mode === 'TIMING') {
    if (!cleanText(form.type)) return '请选择题型';
    if (!cleanText(form.criterion)) return '请写明验案条件';
    const deadline = cleanText(form.deadline);
    if (!deadline || calendarDate(deadline) !== deadline) return '请选择有效的结果期限';
  }
  if (mode === 'COMPARE') {
    const a = cleanText(form.optionA);
    const b = cleanText(form.optionB);
    if (!a || !b) return '请填写两个比较方案';
    if (optionKey(a) === optionKey(b)) return '两个比较方案须不同';
  }
  return '';
}

export function selfQuestionSnapshot(form) {
  const issue = validateSelfQuestion(form);
  if (issue) throw new TypeError(issue);
  const mode = form.mode;
  const originalQuestion = cleanText(form.text);
  const snapshot = {
    kind: SNAPSHOT_KIND[mode],
    selfMode: mode,
    originalQuestion,
    formalQuestion: cleanText(form.formalQuestion) || originalQuestion,
  };
  if (mode === 'EVENT' || mode === 'TIMING') {
    snapshot.type = cleanText(form.type);
    snapshot.criterion = cleanText(form.criterion);
    snapshot.deadline = cleanText(form.deadline);
  }
  if (mode === 'COMPARE') {
    snapshot.optionA = cleanText(form.optionA);
    snapshot.optionB = cleanText(form.optionB);
  }
  const subjectAlias = cleanText(form.subjectAlias);
  const subjectId = cleanText(form.subjectId);
  if (subjectAlias) snapshot.subjectAlias = subjectAlias;
  if (subjectId) snapshot.subjectId = subjectId;
  return snapshot;
}

export function selfReadingLabel(record) {
  const mode = selfMode(record);
  const reading = record?.reading;
  if(reading?.answer==='ABSTAIN')return ANSWER_LABELS.ABSTAIN;
  if (mode === 'TIMING' || mode === 'INTERPRET') return SELF_MODES[mode];
  if (mode === 'COMPARE') {
    const choice = reading?.choice;
    if (choice === 'ABSTAIN') return ANSWER_LABELS.ABSTAIN;
    if (choice === 'A') return cleanText(record.questionSnapshot.optionA) || '方案 A';
    if (choice === 'B') return cleanText(record.questionSnapshot.optionB) || '方案 B';
    return '—';
  }
  const answer = reading?.answer;
  return Object.hasOwn(ANSWER_LABELS, answer) ? ANSWER_LABELS[answer] : '—';
}

export function isSelfReviewOnly(record) {
  const mode = selfMode(record);
  return mode === 'COMPARE' || mode === 'INTERPRET';
}
