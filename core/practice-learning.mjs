import {calendarDate} from './chart-date.mjs';

export function forwardHoldEventKey(row) {
  const q=row?.questionSnapshot || row;
  const t=q?.target;
  const event=q?.eventRef || row?.eventRef;
  const start=calendarDate(t?.entryDate),end=calendarDate(t?.endDate);
  if(t?.predicate!=='PROFITABLE_FORWARD_HOLD'||!event||!start||!end||end<start||
      !Number.isFinite(t.threshold)||!Number.isInteger(t.horizonTradingDays)||t.horizonTradingDays<=0)return null;
  return JSON.stringify([event,q.targetType||'EQUITY_PROFIT',t.predicate,start,end,t.horizonTradingDays,t.threshold]);
}

export function isForwardHold(row) {
  return (row?.questionSnapshot||row)?.target?.predicate==='PROFITABLE_FORWARD_HOLD'||
    String(row?.judgmentEventKey||row?.eventKey||'').endsWith('|EQUITY_PROFIT|UNSPECIFIED_DEADLINE');
}

export function practiceEventKey(record) {
  return isForwardHold(record)?forwardHoldEventKey(record):(record.judgmentEventKey||record.eventKey||null);
}

export const REVIEW_TAGS = Object.freeze({
  frame: '题意理解', chart: '排盘口径', use: '取用', strength: '旺衰作用',
  timing: '应期', fusion: '合参取舍',
});
export const FUSION_REASONS = Object.freeze({
  timing: '应期更明确', use: '取用更贴题', missing: '资料不足', shared: '依据重复',
});
export const FUSION_DIFFERENCES = Object.freeze({input:'资料', chart:'排盘口径', use:'取用', timing:'应期', judgment:'判断'});
const binary = v => v === 'YES' || v === 'NO';

export function distinctReviewTags(values) {
  return [...new Set(Array.isArray(values) ? values : [])].filter(key => Object.hasOwn(REVIEW_TAGS, key));
}

export function practiceReviewCompleted(record) {
  if(record?.review&&Object.hasOwn(record.review,'completedAtUtc'))return record.review.completedAtUtc;
  if(record?.review?.savedAtUtc&&Date.parse(record.reviewedAt)<Date.parse(record.review.savedAtUtc))return null;
  return record?.reviewedAt||null;
}

export function practiceReviewDue(record, now = Date.now()) {
  return !!record && !practiceReviewCompleted(record) && Date.parse(record.review?.dueAtUtc || '') <= now;
}

export function practiceLearningSummary(records, now = Date.now()) {
  const ordered = [...records].sort((a, b) => String(b.submittedAtUtc || '').localeCompare(String(a.submittedAtUtc || '')));
  const byTag = new Map(Object.keys(REVIEW_TAGS).map(tag => [tag, {
    tag, entries: [], first: 0, wrong: 0, hinted: 0, reviewAttempts: 0, reviewed: 0, due: 0,
  }]));
  const dueRecords = [];
  let reviewed = 0;
  for (const row of ordered) {
    const due = practiceReviewDue(row, now);
    if (due) dueRecords.push(row);
    if (practiceReviewCompleted(row)) reviewed++;
    for (const tag of distinctReviewTags(row.review?.tags)) {
      const skill = byTag.get(tag);
      skill.entries.push(row);
      if (row.hintUsed) skill.hinted++;
      else if (row.attemptType === 'REVIEW' || row.knownCase || row.postReveal) skill.reviewAttempts++;
      else if (row.attemptType === 'FIRST') {
        skill.first++;
        if (row.score?.state === 'WRONG') skill.wrong++;
      }
      if (practiceReviewCompleted(row)) skill.reviewed++;
      if (due) skill.due++;
    }
  }
  dueRecords.sort((a, b) => Date.parse(a.review.dueAtUtc) - Date.parse(b.review.dueAtUtc));
  const skills = [...byTag.values()].filter(skill => skill.entries.length)
    .sort((a, b) => b.wrong - a.wrong || b.entries.length - a.entries.length);
  return {submitted: ordered.length, reviewed, dueRecords, skills};
}

export function pairedFusionGain(records) {
  const out = { resolved:0, paired:0, corrected:0, worsened:0, unchangedRight:0, unchangedWrong:0,
    primaryIssued:0, fusionIssued:0, primaryHeld:0, fusionHeld:0, unresolved:0, cases:[] };
  const seen = new Set();
  const ordered = [...records].sort((a,b) => String(a.submittedAtUtc).localeCompare(String(b.submittedAtUtc)) || String(a.recordId).localeCompare(String(b.recordId)));
  for (const r of ordered) {
    const event = practiceEventKey(r);
    if (!event || r.importedAsDuplicate || r.fixture || r.questionSnapshot?.mode !== 'BINARY' || seen.has(event)) continue;
    seen.add(event);
    if (r.attemptType !== 'FIRST' || r.hintUsed || r.knownCase || r.postReveal ||
        r.questionSnapshot?.practiceUse === 'HISTORICAL_STUDY_ONLY' || r.score?.state === 'ERROR') continue;
    const pair = r.fusionComparison;
    const fusion = r.sealedBatch?.fusionAttempts?.[0];
    if (!pair?.first || !fusion || fusion.postReveal || fusion.attemptType !== 'FIRST' || fusion.hintAssisted) continue;
    const issued = binary(pair.first.value), fused = binary(fusion.value);
    const truth = r.labelAtReveal?.value;
    if (r.labelAtReveal?.status !== 'RESOLVED' || !binary(truth)) {out.unresolved++;continue;}
    out.resolved++;
    issued ? out.primaryIssued++ : out.primaryHeld++;
    fused ? out.fusionIssued++ : out.fusionHeld++;
    if (!issued || !fused) continue;
    out.paired++;
    const before = pair.first.value === truth, after = fusion.value === truth;
    const effect = before === after ? (after ? 'unchangedRight' : 'unchangedWrong') : (after ? 'corrected' : 'worsened');
    out[effect]++;
    out.cases.push({recordId:r.recordId, title:r.questionSnapshot?.practiceQuestion || '回看本题', method:pair.school, effect});
  }
  return out;
}
