// Layer-aware scoring over ledger rows. Every rate keeps its denominator:
// unissued predictions stay in N, but never become wrong assertions.
import {labelValue, normalizeTrend} from './unified-scorer-model.mjs';

export const TRANSITIONS = [
  'KEEP_CORRECT', 'KEEP_WRONG', 'KEEP_ABSTAIN',
  'FIX_WRONG', 'BREAK_CORRECT', 'CORRECT_TO_ABSTAIN',
  'WRONG_TO_ABSTAIN', 'ABSTAIN_TO_CORRECT', 'ABSTAIN_TO_WRONG',
];

const DAY = 86400000;
const round = (value, digits = 6) => (Number.isFinite(value) ? Number(value.toFixed(digits)) : null);
const ratio = (numerator, denominator) => (denominator > 0 ? round(numerator / denominator) : null);
const median = (values) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return round(sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2);
};

function normalizeBinary(value) {
  if (value === 'YES' || value === 'NO') return value;
  if (value === 'NO_EVENT') return 'NO';
  if (value === 'TRUE') return 'YES';
  if (value === 'FALSE') return 'NO';
  return null;
}

function windowOf(task, run) {
  const raw = run?.value ?? task.window ?? null;
  if (!raw || !Number.isFinite(Date.parse(raw.startUtc)) || !Number.isFinite(Date.parse(raw.endUtc))) return null;
  const start = Date.parse(raw.startUtc);
  const end = Date.parse(raw.endUtc);
  if (end < start) return null;
  return {start, end, startUtc: new Date(start).toISOString(), endUtc: new Date(end).toISOString()};
}

function classifyTiming(task, label, run) {
  const window = windowOf(task, run);
  if (!window) return {state: 'UNSCORED', reason: 'PREDICTED_WINDOW_INVALID'};
  const widthDays = round((window.end - window.start) / DAY);
  if (label.status === 'CENSORED') {
    const observed = Date.parse(label.observedUntilUtc);
    if (!Number.isFinite(observed)) return {state: 'UNSCORED', reason: 'OBSERVATION_END_INVALID'};
    if (window.end > observed) return {state: 'UNSCORED', reason: 'WINDOW_BEYOND_OBSERVATION'};
    return {state: 'WRONG', reason: 'NO_EVENT_BY_OBSERVATION_END', hit: false, widthDays, edgeDays: null};
  }
  const occurred = Date.parse(label.occurredAtUtc);
  if (Number.isFinite(occurred)) {
    const hit = occurred >= window.start && occurred <= window.end;
    const edgeDays = hit ? 0 : round(Math.max(window.start - occurred, 0, occurred - window.end) / DAY);
    return {state: hit ? 'CORRECT' : 'WRONG', reason: hit ? null : 'OUTSIDE_WINDOW',
      hit, occurredAtUtc: new Date(occurred).toISOString(), widthDays, edgeDays};
  }
  const observed = Date.parse(label.observedUntilUtc);
  if (!Number.isFinite(observed)) return {state: 'UNSCORED', reason: 'LABEL_TIME_MISSING'};
  if (window.end > observed) return {state: 'UNSCORED', reason: 'WINDOW_BEYOND_OBSERVATION'};
  return {state: 'WRONG', reason: 'NO_EVENT_BY_OBSERVATION_END', hit: false, widthDays, edgeDays: null};
}

export function classifyRecord({record, armId, run}) {
  const {task, label} = record;
  const base = {
    recordId: record.recordId,
    caseId: record.caseId,
    episodeId: record.episodeId,
    taskId: record.taskId,
    armId,
    layer: task.layer,
    answerType: task.answerType,
    caseCohort: record.case?.cohort ?? null,
    sourceCohort: record.case?.sourceCohort ?? null,
    ruleRef: run?.ruleRef ?? null,
    sourceRef: run?.sourceRef ?? null,
    rawPointer: run?.rawPointer ?? null,
    sampleWeight: record.sampleWeight,
    predicted: run?.value ?? null,
    actual: null,
  };
  const censoredTiming = label?.status === 'CENSORED' && task.answerType === 'TIME_WINDOW';
  if (!label || (label.status !== 'RESOLVED' && !censoredTiming)) {
    return {...base, state: 'UNSCORED', reason: `LABEL_${label?.status ?? 'MISSING'}`};
  }
  if (!run) return {...base, state: 'UNSCORED', reason: 'NOT_RUN'};
  if (run.status === 'CONFLICT') return {...base, state: 'UNSCORED', reason: 'CONFLICT_RETAINED'};
  if (run.status !== 'ISSUED') return {...base, state: 'UNSCORED', reason: `PREDICTION_${run.status}`};

  const actual = labelValue(task, label);
  const row = {...base, actual};

  if (task.answerType === 'OCCURRENCE') {
    const predicted = normalizeBinary(run.value);
    if (!predicted) return {...row, state: 'UNSCORED', reason: 'PREDICTION_VALUE_INVALID'};
    if (!actual) return {...row, state: 'UNSCORED', reason: 'LABEL_VALUE_INVALID'};
    return {...row, predicted, state: predicted === actual ? 'CORRECT' : 'WRONG'};
  }

  if (task.answerType === 'QUALITATIVE_TREND') {
    const predicted = normalizeTrend(run.value);
    if (!predicted) return {...row, state: 'UNSCORED', reason: 'PREDICTION_VALUE_INVALID'};
    if (!actual) return {...row, state: 'UNSCORED', reason: 'LABEL_VALUE_INVALID'};
    return {...row, predicted, state: predicted === actual ? 'CORRECT' : 'WRONG'};
  }

  if (task.answerType === 'PHASE') {
    if (typeof run.value !== 'string' || !actual) return {...row, state: 'UNSCORED', reason: 'PHASE_VALUE_INVALID'};
    return {...row, state: run.value === actual ? 'CORRECT' : 'WRONG'};
  }

  if (task.answerType === 'DIRECTION') {
    if (typeof run.value !== 'string' || !actual) return {...row, state: 'UNSCORED', reason: 'DIRECTION_VALUE_INVALID'};
    return {...row, state: run.value === actual ? 'CORRECT' : 'WRONG'};
  }

  if (task.answerType === 'CONDITION' || task.answerType === 'CONDITIONAL_RESULT') {
    if (task.conditionKind === 'CHART_PREMISE') {
      return {...row, state: 'FIDELITY', reason: 'CHART_PREMISE_FIDELITY_ONLY'};
    }
    if (task.conditionKind === 'CONDITIONAL_RESULT' || task.answerType === 'CONDITIONAL_RESULT') {
      const antecedent = normalizeBinary(label.antecedent);
      if (antecedent !== 'YES') {
        return {...row, state: 'UNSCORED',
          reason: antecedent === 'NO' ? 'ANTECEDENT_NOT_TRIGGERED' : 'ANTECEDENT_UNKNOWN'};
      }
    }
    const predicted = normalizeBinary(run.value);
    const actualBinary = normalizeBinary(actual);
    if (!predicted || !actualBinary) return {...row, state: 'UNSCORED', reason: 'CONDITION_VALUE_INVALID'};
    return {...row, actual: actualBinary, predicted, state: predicted === actualBinary ? 'CORRECT' : 'WRONG'};
  }

  if (task.answerType === 'TIME_WINDOW') return {...row, ...classifyTiming(task, label, run)};

  if (['NUMERIC', 'COUNT', 'AMOUNT'].includes(task.answerType)) {
    if (!Number.isFinite(run.value) || !Number.isFinite(actual)) {
      return {...row, state: 'UNSCORED', reason: 'NUMERIC_VALUE_INVALID'};
    }
    const error = round(run.value - actual);
    const tolerance = Number.isFinite(task.tolerance) ? task.tolerance : 0;
    const toleranceHit = Math.abs(error) <= tolerance;
    return {...row, predicted: run.value, error, absError: Math.abs(error), tolerance, toleranceHit,
      state: toleranceHit ? 'CORRECT' : 'WRONG'};
  }

  return {...row, state: 'UNSCORED', reason: 'UNSUPPORTED_ANSWER_TYPE'};
}

function emptyBucket() {
  return {n: 0, c: 0, w: 0, u: 0, rawN: 0, rawC: 0, rawW: 0, rawU: 0, reasons: {}};
}

function addToBucket(bucket, row) {
  bucket.n += row.sampleWeight;
  bucket.rawN += 1;
  if (row.state === 'CORRECT') {
    bucket.c += row.sampleWeight;
    bucket.rawC += 1;
  } else if (row.state === 'WRONG') {
    bucket.w += row.sampleWeight;
    bucket.rawW += 1;
  } else {
    bucket.u += row.sampleWeight;
    bucket.rawU += 1;
    bucket.reasons[row.reason ?? 'UNSCORED'] = (bucket.reasons[row.reason ?? 'UNSCORED'] ?? 0) + 1;
  }
}

function finishBucket(bucket, rows) {
  const issued = bucket.c + bucket.w;
  const out = {
    n: round(bucket.n),
    c: round(bucket.c),
    w: round(bucket.w),
    u: round(bucket.u),
    issued: round(issued),
    raw: {n: bucket.rawN, c: bucket.rawC, w: bucket.rawW, u: bucket.rawU},
    coverage: ratio(issued, bucket.n),
    correctPerEligible: ratio(bucket.c, bucket.n),
    wrongPerEligible: ratio(bucket.w, bucket.n),
    correctPerIssued: issued > 0 ? ratio(bucket.c, issued) : null,
    reasons: bucket.reasons,
  };
  const numeric = rows.filter((row) => Number.isFinite(row.error));
  if (numeric.length) {
    out.numeric = {
      issued: numeric.length,
      mae: round(numeric.reduce((total, row) => total + row.absError, 0) / numeric.length),
      signedMeanError: round(numeric.reduce((total, row) => total + row.error, 0) / numeric.length),
      toleranceHits: numeric.filter((row) => row.toleranceHit).length,
      toleranceHitRateIssued: ratio(numeric.filter((row) => row.toleranceHit).length, numeric.length),
    };
  }
  const timing = rows.filter((row) => typeof row.hit === 'boolean');
  if (timing.length) {
    const hits = timing.filter((row) => row.hit).length;
    out.timing = {
      evaluable: timing.length,
      hits,
      misses: timing.length - hits,
      hitRate: ratio(hits, timing.length),
      medianWidthDays: median(timing.map((row) => row.widthDays).filter(Number.isFinite)),
      medianEdgeDays: median(timing.filter((row) => !row.hit).map((row) => row.edgeDays).filter(Number.isFinite)),
    };
  }
  const binary = rows.filter((row) => ['YES', 'NO'].includes(row.predicted) && ['YES', 'NO'].includes(row.actual));
  if (binary.length) {
    const confusion = {};
    for (const row of binary) {
      const key = `actual_${row.actual}__predicted_${row.predicted}`;
      confusion[key] = (confusion[key] ?? 0) + 1;
    }
    out.confusion = confusion;
  }
  return out;
}

export function summarizeRows(rows) {
  const overall = emptyBucket();
  const byLayer = {};
  const byTask = {};
  const byCohort = {};
  for (const row of rows) {
    addToBucket(overall, row);
    if (!byLayer[row.layer]) byLayer[row.layer] = {bucket: emptyBucket(), rows: []};
    addToBucket(byLayer[row.layer].bucket, row);
    byLayer[row.layer].rows.push(row);
    if (!byTask[row.taskId]) byTask[row.taskId] = {bucket: emptyBucket(), rows: []};
    addToBucket(byTask[row.taskId].bucket, row);
    byTask[row.taskId].rows.push(row);
    const cohort = row.caseCohort ?? 'UNKNOWN';
    if (!byCohort[cohort]) byCohort[cohort] = {bucket: emptyBucket(), rows: []};
    addToBucket(byCohort[cohort].bucket, row);
    byCohort[cohort].rows.push(row);
  }
  const layers = new Set(rows.map((row) => row.layer));
  return {
    overall: layers.size <= 1 ? finishBucket(overall, rows) : null,
    overallLayer: layers.size === 1 ? [...layers][0] : null,
    byLayer: Object.fromEntries(Object.entries(byLayer).map(([layer, value]) => [layer, finishBucket(value.bucket, value.rows)])),
    byTask: Object.fromEntries(Object.entries(byTask).map(([taskId, value]) => [taskId, finishBucket(value.bucket, value.rows)])),
    byCohort: Object.fromEntries(Object.entries(byCohort).map(([cohort, value]) => [cohort, finishBucket(value.bucket, value.rows)])),
  };
}

export function scoreArm({ledger, armId}) {
  const arm = ledger.armById.get(armId);
  if (!arm) throw Error(`SCORING_UNKNOWN_ARM:${armId}`);
  const executed = (ledger.counts.runCounts[armId] ?? 0) > 0;
  const rows = [];
  const fidelityRows = [];
  const excluded = [];
  const heldOut = [];
  for (const record of ledger.records) {
    const run = record.runs[armId] ?? null;
    if (!executed) {
      excluded.push({recordId: record.recordId, reason: 'ARM_NOT_EXECUTED', labelStatus: record.label?.status ?? 'MISSING'});
      continue;
    }
    // A chart premise is fidelity, never a real-outcome record. Classifying it
    // before the run guard keeps a partial arm from adding a phantom row that
    // would change the shared denominator or break paired transitions.
    if (record.task.answerType === 'CONDITION' && record.task.conditionKind === 'CHART_PREMISE') {
      fidelityRows.push({
        recordId: record.recordId,
        caseId: record.caseId,
        episodeId: record.episodeId,
        taskId: record.taskId,
        armId,
        layer: record.task.layer,
        answerType: record.task.answerType,
        caseCohort: record.case?.cohort ?? null,
        sourceCohort: record.case?.sourceCohort ?? null,
        ruleRef: run?.ruleRef ?? null,
        sourceRef: run?.sourceRef ?? null,
        rawPointer: run?.rawPointer ?? null,
        sampleWeight: record.sampleWeight,
        predicted: run?.value ?? null,
        actual: null,
        state: 'FIDELITY',
        reason: 'CHART_PREMISE_FIDELITY_ONLY',
      });
      continue;
    }
    const censoredTiming = record.label?.status === 'CENSORED' && record.task.answerType === 'TIME_WINDOW';
    if (!record.label || (record.label.status !== 'RESOLVED' && !censoredTiming)) {
      excluded.push({recordId: record.recordId, reason: `LABEL_${record.label?.status ?? 'MISSING'}`,
        labelStatus: record.label?.status ?? 'MISSING'});
      if (run) {
        heldOut.push({recordId: record.recordId, caseId: record.caseId, taskId: record.taskId,
          labelStatus: record.label?.status ?? 'MISSING',
          predictionStatus: run.status, value: run.value ?? null, ruleRef: run.ruleRef ?? null});
      }
      continue;
    }
    if (ledger.invalidLabelKeys?.has(record.recordId)) {
      excluded.push({recordId: record.recordId, reason: 'INVALID_LABEL', labelStatus: 'RESOLVED'});
      continue;
    }
    if (run && ledger.invalidRunKeys?.has(`${armId}::${record.caseId}::${record.taskId}`)) {
      rows.push({
        recordId: record.recordId, caseId: record.caseId, episodeId: record.episodeId,
        taskId: record.taskId, armId, layer: record.task.layer, answerType: record.task.answerType,
        sampleWeight: record.sampleWeight, predicted: run.value ?? null, actual: null,
        state: 'UNSCORED', reason: 'INVALID_PREDICTION',
      });
      continue;
    }
    const row = classifyRecord({record, armId, run});
    if (row.state === 'FIDELITY') fidelityRows.push(row);
    else rows.push(row);
  }
  const summary = executed ? summarizeRows(rows)
    : {overall: null, byLayer: null, byTask: null, byCohort: null};
  return {
    armId,
    label: arm.label ?? armId,
    kind: arm.kind ?? 'NATIVE',
    executed,
    rows,
    fidelityRows,
    excluded,
    heldOut,
    ...summary,
  };
}

function stateOf(row) {
  if (row.state === 'CORRECT') return 'CORRECT';
  if (row.state === 'WRONG') return 'WRONG';
  return 'ABSTAIN';
}

function transitionName(baseState, candidateState) {
  const suffix = (state) => (state === 'CORRECT' ? 'CORRECT' : state === 'WRONG' ? 'WRONG' : 'ABSTAIN');
  const prefix = (state) => (state === 'CORRECT' ? 'KEEP_CORRECT' : state === 'WRONG' ? 'KEEP_WRONG' : 'KEEP_ABSTAIN');
  if (baseState === candidateState) return prefix(baseState);
  if (baseState === 'CORRECT' && candidateState === 'WRONG') return 'BREAK_CORRECT';
  if (baseState === 'CORRECT' && candidateState === 'ABSTAIN') return 'CORRECT_TO_ABSTAIN';
  if (baseState === 'WRONG' && candidateState === 'CORRECT') return 'FIX_WRONG';
  if (baseState === 'WRONG' && candidateState === 'ABSTAIN') return 'WRONG_TO_ABSTAIN';
  if (baseState === 'ABSTAIN' && candidateState === 'CORRECT') return 'ABSTAIN_TO_CORRECT';
  return 'ABSTAIN_TO_WRONG';
}

export function buildTransitions(baseRows, candidateRows, layer = 'ALL') {
  const base = new Map(baseRows.map((row) => [row.recordId, row]));
  const candidate = new Map(candidateRows.map((row) => [row.recordId, row]));
  const recordIds = [...new Set([...base.keys(), ...candidate.keys()])].sort();
  const counts = Object.fromEntries(TRANSITIONS.map((key) => [key, 0]));
  const weighted = Object.fromEntries(TRANSITIONS.map((key) => [key, 0]));
  const cases = [];
  for (const recordId of recordIds) {
    const baseRow = base.get(recordId);
    const candidateRow = candidate.get(recordId);
    const row = candidateRow ?? baseRow;
    if (layer !== 'ALL' && row.layer !== layer) continue;
    const baseState = stateOf(baseRow);
    const candidateState = stateOf(candidateRow);
    const transition = transitionName(baseState, candidateState);
    const weight = Math.min(baseRow.sampleWeight, candidateRow.sampleWeight);
    counts[transition] += 1;
    weighted[transition] += weight;
    cases.push({recordId, caseId: row.caseId, episodeId: row.episodeId, taskId: row.taskId,
      caseCohort: row.caseCohort ?? null,
      baseState, candidateState, transition,
      baseReason: baseRow.reason ?? null, candidateReason: candidateRow.reason ?? null});
  }
  const baseCorrect = counts.KEEP_CORRECT + counts.BREAK_CORRECT + counts.CORRECT_TO_ABSTAIN;
  const candidateCorrect = counts.KEEP_CORRECT + counts.FIX_WRONG + counts.ABSTAIN_TO_CORRECT;
  const identity = {
    baseCorrect,
    candidateCorrect,
    deltaCorrect: candidateCorrect - baseCorrect,
    fromTransitions: counts.FIX_WRONG + counts.ABSTAIN_TO_CORRECT - counts.BREAK_CORRECT - counts.CORRECT_TO_ABSTAIN,
    holds: candidateCorrect - baseCorrect
      === counts.FIX_WRONG + counts.ABSTAIN_TO_CORRECT - counts.BREAK_CORRECT - counts.CORRECT_TO_ABSTAIN,
  };
  const weightedDelta = Object.fromEntries(TRANSITIONS.map((key) => [key, round(weighted[key])]));
  return {
    layer,
    records: cases.length,
    counts,
    weighted: weightedDelta,
    identity,
    newlyIssuedCorrect: counts.ABSTAIN_TO_CORRECT,
    newlyIssuedWrong: counts.ABSTAIN_TO_WRONG,
    lostIssued: counts.CORRECT_TO_ABSTAIN + counts.WRONG_TO_ABSTAIN,
    cases,
  };
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function pairedEpisodeBootstrap({baseRows, candidateRows, seed = 20261105, resamples = 2000}) {
  const base = new Map(baseRows.map((row) => [row.recordId, row]));
  const candidate = new Map(candidateRows.map((row) => [row.recordId, row]));
  const episodes = new Map();
  for (const [recordId, row] of base) {
    const other = candidate.get(recordId);
    if (!other) continue;
    const key = row.episodeId;
    if (!episodes.has(key)) episodes.set(key, {weight: 0, base: 0, candidate: 0});
    const bucket = episodes.get(key);
    const weight = Math.min(row.sampleWeight, other.sampleWeight);
    bucket.weight += weight;
    if (row.state === 'CORRECT') bucket.base += weight;
    if (other.state === 'CORRECT') bucket.candidate += weight;
  }
  const rows = [...episodes.values()];
  if (rows.length < 2) {
    return {episodes: rows.length, resamples: 0, delta: null, ciLow: null, ciHigh: null,
      note: 'FEWER_THAN_TWO_EPISODES', degenerate: true, warning: 'FEWER_THAN_TWO_EPISODES'};
  }
  const totalWeight = rows.reduce((total, row) => total + row.weight, 0);
  const delta = (candidateCorrect, baseCorrect) => (totalWeight > 0 ? candidateCorrect / totalWeight - baseCorrect / totalWeight : 0);
  const observed = delta(rows.reduce((t, row) => t + row.candidate, 0), rows.reduce((t, row) => t + row.base, 0));
  const random = mulberry32(seed);
  const draws = [];
  for (let index = 0; index < resamples; index++) {
    let weight = 0, baseCorrect = 0, candidateCorrect = 0;
    for (let pick = 0; pick < rows.length; pick++) {
      const row = rows[Math.floor(random() * rows.length)];
      weight += row.weight;
      baseCorrect += row.base;
      candidateCorrect += row.candidate;
    }
    draws.push(weight > 0 ? candidateCorrect / weight - baseCorrect / weight : 0);
  }
  draws.sort((a, b) => a - b);
  const at = (quantile) => draws[Math.min(draws.length - 1, Math.max(0, Math.floor(quantile * draws.length)))];
  const degenerate = rows.length < 5 || draws.every((value) => value === draws[0]);
  return {
    episodes: rows.length,
    resamples,
    seed,
    delta: round(observed),
    ciLow: round(at(0.025)),
    ciHigh: round(at(0.975)),
    degenerate,
    warning: degenerate ? 'DEGENERATE_INTERVAL' : null,
    note: null,
  };
}
