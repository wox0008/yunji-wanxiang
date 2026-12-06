// Evaluation ledger for the unified scorer. A record is one pre-registered
// case x task pair; labels and arm outputs join to it by key. Nothing here
// decides correctness, and no outcome can add or remove a record.
import {ruleScopeIndex} from './rule-scope.mjs';

export const SCORING_PROTOCOL_SCHEMA = 'WOX_UnifiedScoringProtocol_v1';
export const SCORECARD_SCHEMA = 'WOX_UnifiedScorecard_v1';

export const LABEL_STATUSES = ['RESOLVED', 'NOT_MATURED', 'UNKNOWN', 'DISPUTED', 'CENSORED'];
export const PREDICTION_STATUSES = ['ISSUED', 'ABSTAINED', 'NEEDS_INPUT', 'NOT_SUPPORTED', 'CONFLICT', 'FAILED', 'INVALID'];
export const SCORE_LAYERS = ['target', 'direction', 'phase', 'condition', 'timing', 'numeric'];
export const ANSWER_TYPES = [
  'OCCURRENCE', 'QUALITATIVE_TREND', 'PHASE', 'CONDITION', 'CONDITIONAL_RESULT',
  'TIME_WINDOW', 'NUMERIC', 'COUNT', 'AMOUNT', 'DIRECTION',
];
export const CONDITION_KINDS = ['CHART_PREMISE', 'FUTURE_FACT', 'CONDITIONAL_RESULT'];
export const SAMPLE_UNITS = ['EPISODE', 'CASE'];
export const ARM_KINDS = ['NATIVE', 'COMPOSITE', 'CONSTANT_BASELINE', 'HUMAN', 'REFERENCE'];
export const CASE_COHORTS = ['R', 'V', 'HISTORICAL', 'HISTORICAL_UNEXPOSED', 'HISTORICAL_EXPOSED', 'ENGINEERING'];

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const isIso = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value));
const iso = (value) => (isIso(value) ? new Date(value).toISOString() : null);

export function issue(severity, code, detail = {}, target = {}) {
  return {severity, code, ...target, detail};
}

function validateTask(task, errors, index) {
  const at = `protocol.tasks[${index}]`;
  if (!isText(task?.taskId)) errors.push(issue('ERROR', 'TASK_ID_REQUIRED', {}, {at}));
  if (!isText(task?.questionType)) errors.push(issue('ERROR', 'TASK_QUESTION_TYPE_REQUIRED', {}, {at}));
  if (!SCORE_LAYERS.includes(task?.layer)) errors.push(issue('ERROR', 'TASK_LAYER_INVALID', {layer: task?.layer}, {at}));
  if (!ANSWER_TYPES.includes(task?.answerType)) errors.push(issue('ERROR', 'TASK_ANSWER_TYPE_INVALID', {answerType: task?.answerType}, {at}));
  if (task?.answerType === 'CONDITION' && !CONDITION_KINDS.includes(task?.conditionKind)) {
    errors.push(issue('ERROR', 'CONDITION_KIND_REQUIRED', {}, {at}));
  }
  if (task?.answerType === 'CONDITIONAL_RESULT' && task?.conditionKind !== undefined && task.conditionKind !== 'CONDITIONAL_RESULT') {
    errors.push(issue('ERROR', 'CONDITIONAL_TASK_KIND_MISMATCH', {}, {at}));
  }
  if (task?.weight !== undefined && (!Number.isFinite(task.weight) || task.weight <= 0)) {
    errors.push(issue('ERROR', 'TASK_WEIGHT_INVALID', {}, {at}));
  }
  if (task?.tolerance !== undefined && (!Number.isFinite(task.tolerance) || task.tolerance < 0)) {
    errors.push(issue('ERROR', 'TASK_TOLERANCE_INVALID', {}, {at}));
  }
  if (task?.window !== undefined && (!isIso(task.window?.startUtc) || !isIso(task.window?.endUtc)
      || Date.parse(task.window.endUtc) < Date.parse(task.window.startUtc))) {
    errors.push(issue('ERROR', 'TASK_WINDOW_INVALID', {}, {at}));
  }
  if (task?.answerType === 'TIME_WINDOW' && task?.window === undefined) {
    errors.push(issue('ERROR', 'TIMING_TASK_WINDOW_REQUIRED', {}, {at}));
  }
}

function validateCase(row, errors, index) {
  const at = `cases[${index}]`;
  if (!isText(row?.caseId)) errors.push(issue('ERROR', 'CASE_ID_REQUIRED', {}, {at}));
  if (!isText(row?.episodeId)) errors.push(issue('ERROR', 'EPISODE_ID_REQUIRED', {}, {at}));
  if (!isText(row?.questionType)) errors.push(issue('ERROR', 'CASE_QUESTION_TYPE_REQUIRED', {}, {at}));
  if (!isText(row?.subjectRef) || !isText(row?.eventRef)) {
    errors.push(issue('ERROR', 'CASE_BINDING_REQUIRED', {}, {at}));
  }
  if (!isIso(row?.informationCutoffUtc)) errors.push(issue('ERROR', 'INFORMATION_CUTOFF_REQUIRED', {}, {at}));
  if (row?.cohort !== undefined && !CASE_COHORTS.includes(row.cohort)) {
    errors.push(issue('ERROR', 'CASE_COHORT_INVALID', {cohort: row.cohort}, {at}));
  }
}

function normalizeBinary(value) {
  if (value === 'YES' || value === 'NO') return value;
  if (value === 'NO_EVENT') return 'NO';
  return null;
}

export function labelValue(task, label) {
  if (!label) return null;
  if (task.answerType === 'OCCURRENCE') return normalizeBinary(label.value);
  if (task.answerType === 'QUALITATIVE_TREND') {
    return ['FAVORABLE', 'UNFAVORABLE', 'NEUTRAL'].includes(label.value) ? label.value : null;
  }
  if (task.answerType === 'CONDITION' || task.answerType === 'CONDITIONAL_RESULT') {
    return normalizeBinary(label.value) ?? (['TRUE', 'FALSE'].includes(label.value) ? label.value : null);
  }
  if (task.answerType === 'DIRECTION') return isText(label.value) ? label.value : (isText(label.direction) ? label.direction : null);
  if (task.answerType === 'PHASE') return isText(label.value) ? label.value : null;
  if (task.answerType === 'NUMERIC' || task.answerType === 'COUNT' || task.answerType === 'AMOUNT') {
    return Number.isFinite(label.value) ? label.value : null;
  }
  if (task.answerType === 'TIME_WINDOW') {
    if (isIso(label.occurredAtUtc)) return iso(label.occurredAtUtc);
    if (isIso(label.value)) return iso(label.value);
    if (label.value === 'NO_EVENT') return null;
    return null;
  }
  return null;
}

function validateLabel(label, task, errors) {
  const at = `label:${label?.caseId ?? '?'}:${label?.taskId ?? '?'}`;
  if (!LABEL_STATUSES.includes(label?.status)) {
    errors.push(issue('ERROR', 'LABEL_STATUS_INVALID', {status: label?.status}, {at}));
    return;
  }
  if (label.status !== 'RESOLVED') {
    if (label.status === 'CENSORED' && !isIso(label.observedUntilUtc)) {
      errors.push(issue('ERROR', 'CENSORED_WITHOUT_OBSERVATION_END', {}, {at}));
    }
    if (label.status === 'DISPUTED' && !isText(label.reason)) {
      errors.push(issue('ERROR', 'DISPUTED_WITHOUT_REASON', {}, {at}));
    }
    if (label.status === 'UNKNOWN' && !isText(label.reason)) {
      errors.push(issue('ERROR', 'UNKNOWN_WITHOUT_REASON', {}, {at}));
    }
    return;
  }
  if (!isText(label.sourceRef) || !isIso(label.adjudicatedAtUtc) || !isText(label.adjudicator)) {
    errors.push(issue('ERROR', 'RESOLVED_LABEL_PROVENANCE_REQUIRED', {}, {at}));
  }
  if (labelValue(task, label) === null && task.answerType !== 'TIME_WINDOW') {
    errors.push(issue('ERROR', 'LABEL_VALUE_INVALID', {answerType: task.answerType, value: label.value}, {at}));
  }
  if (task.answerType === 'TIME_WINDOW' && !isIso(label.occurredAtUtc) && !isIso(label.observedUntilUtc)) {
    errors.push(issue('ERROR', 'TIMING_LABEL_REQUIRES_EVENT_OR_OBSERVATION', {}, {at}));
  }
}

function validateRun(run, task, arm, errors) {
  const at = `run:${run?.armId ?? '?'}:${run?.caseId ?? '?'}:${run?.taskId ?? '?'}`;
  if (!PREDICTION_STATUSES.includes(run?.status)) {
    errors.push(issue('ERROR', 'PREDICTION_STATUS_INVALID', {status: run?.status}, {at}));
    return;
  }
  if (run.probability !== null && run.probability !== undefined) {
    errors.push(issue('ERROR', 'PROBABILITY_FORBIDDEN', {}, {at}));
  }
  if (run.status !== 'ISSUED') return;
  if (run.value === undefined || run.value === null) {
    errors.push(issue('ERROR', 'ISSUED_WITHOUT_VALUE', {}, {at}));
  }
  const nativeRequired = task.requiresNativeBasis !== false
    && arm.requiresNativeBasis !== false
    && arm.kind !== 'CONSTANT_BASELINE';
  if (nativeRequired) {
    if (run.nativeRuleBasis !== true) errors.push(issue('ERROR', 'NATIVE_RULE_BASIS_REQUIRED', {}, {at}));
    if (!isText(run.ruleRef)) errors.push(issue('ERROR', 'RULE_REF_REQUIRED', {}, {at}));
    if (!isText(run.rawPointer)) errors.push(issue('ERROR', 'RAW_POINTER_REQUIRED', {}, {at}));
    if (!isText(run.sourceRef)) errors.push(issue('ERROR', 'SOURCE_REF_REQUIRED', {}, {at}));
  }
  if (task.answerType === 'TIME_WINDOW') {
    const value = run.value;
    if (!isIso(value?.startUtc) || !isIso(value?.endUtc) || Date.parse(value.endUtc) < Date.parse(value.startUtc)) {
      errors.push(issue('ERROR', 'TIMING_WINDOW_INVALID', {}, {at}));
    }
  }
  if (['NUMERIC', 'COUNT', 'AMOUNT'].includes(task.answerType) && !Number.isFinite(run.value)) {
    errors.push(issue('ERROR', 'NUMERIC_VALUE_INVALID', {value: run.value}, {at}));
  }
}

export function buildLedger({protocol, cases = [], labels = [], armRuns = [], sourceRegistry = null}) {
  const errors = [];
  const warnings = [];

  if (!isObject(protocol) || protocol.schemaVersion !== SCORING_PROTOCOL_SCHEMA) {
    throw Error('SCORING_PROTOCOL_SCHEMA_INVALID');
  }
  if (!isText(protocol.protocolId)) throw Error('SCORING_PROTOCOL_ID_REQUIRED');
  if (!Array.isArray(protocol.tasks) || !protocol.tasks.length) throw Error('SCORING_TASKS_REQUIRED');
  if (!Array.isArray(protocol.arms) || !protocol.arms.length) throw Error('SCORING_ARMS_REQUIRED');

  const taskIds = new Set();
  protocol.tasks.forEach((task, index) => {
    validateTask(task, errors, index);
    if (taskIds.has(task.taskId)) errors.push(issue('ERROR', 'DUPLICATE_TASK_ID', {taskId: task.taskId}));
    taskIds.add(task.taskId);
  });
  const armIds = new Set();
  protocol.arms.forEach((arm, index) => {
    if (!isText(arm?.armId)) errors.push(issue('ERROR', 'ARM_ID_REQUIRED', {}, {at: `protocol.arms[${index}]`}));
    if (arm?.kind !== undefined && !ARM_KINDS.includes(arm.kind)) {
      errors.push(issue('ERROR', 'ARM_KIND_INVALID', {kind: arm.kind}, {at: `protocol.arms[${index}]`}));
    }
    if (armIds.has(arm.armId)) errors.push(issue('ERROR', 'DUPLICATE_ARM_ID', {armId: arm.armId}));
    armIds.add(arm.armId);
  });
  const sampleUnit = protocol.sampleUnit ?? 'EPISODE';
  if (!SAMPLE_UNITS.includes(sampleUnit)) errors.push(issue('ERROR', 'SAMPLE_UNIT_INVALID', {sampleUnit}));

  const taskById = new Map(protocol.tasks.map((task) => [task.taskId, task]));
  const armById = new Map(protocol.arms.map((arm) => [arm.armId, arm]));
  const caseById = new Map();

  cases.forEach((row, index) => {
    validateCase(row, errors, index);
    if (caseById.has(row.caseId)) {
      errors.push(issue('ERROR', 'DUPLICATE_CASE_ID', {caseId: row.caseId}));
      return;
    }
    if (row.cohort === 'V' && !isIso(row.sealedAtUtc)) {
      warnings.push(issue('WARNING', 'V_CASE_WITHOUT_SEAL_TIME', {caseId: row.caseId}));
    }
    caseById.set(row.caseId, row);
  });

  const labelByKey = new Map();
  const invalidLabelKeys = new Set();
  labels.forEach((label) => {
    const key = `${label?.caseId}::${label?.taskId}`;
    const task = taskById.get(label?.taskId);
    const row = caseById.get(label?.caseId);
    if (!task) {
      errors.push(issue('ERROR', 'LABEL_UNKNOWN_TASK', {taskId: label?.taskId}, {at: key}));
      return;
    }
    if (!row) {
      errors.push(issue('ERROR', 'LABEL_UNKNOWN_CASE', {caseId: label?.caseId}, {at: key}));
      return;
    }
    if (labelByKey.has(key)) {
      errors.push(issue('ERROR', 'DUPLICATE_LABEL', {}, {at: key}));
      return;
    }
    const before = errors.length;
    validateLabel(label, task, errors);
    if (errors.length > before) invalidLabelKeys.add(key);
    labelByKey.set(key, label);
  });

  const runByKey = new Map();
  const invalidRunKeys = new Set();
  armRuns.forEach((run) => {
    const key = `${run?.armId}::${run?.caseId}::${run?.taskId}`;
    const arm = armById.get(run?.armId);
    const task = taskById.get(run?.taskId);
    const row = caseById.get(run?.caseId);
    if (!arm) {
      errors.push(issue('ERROR', 'RUN_UNKNOWN_ARM', {armId: run?.armId}, {at: key}));
      return;
    }
    if (!task) {
      errors.push(issue('ERROR', 'RUN_UNKNOWN_TASK', {taskId: run?.taskId}, {at: key}));
      return;
    }
    if (!row) {
      errors.push(issue('ERROR', 'RUN_UNKNOWN_CASE', {caseId: run?.caseId}, {at: key}));
      return;
    }
    if (runByKey.has(key)) {
      errors.push(issue('ERROR', 'DUPLICATE_RUN', {}, {at: key}));
      return;
    }
    const before = errors.length;
    validateRun(run, task, arm, errors);
    // A rule that only speaks to effort, resistance or litigation risk cannot
    // be issued as the target occurrence. The scope registry is authoritative;
    // a missing entry is an error, not an implicit permission.
    if (sourceRegistry?.ruleScope && run.status === 'ISSUED' && isText(run.ruleRef)) {
      const scope = ruleScopeIndex(sourceRegistry.ruleScope).get(run.ruleRef);
      if (!scope) {
        errors.push(issue('ERROR', 'RULE_SCOPE_MISSING', {ruleId: run.ruleRef}, {at: key}));
      } else if (task.layer === 'target' && task.answerType === 'OCCURRENCE'
          && !scope.answers.includes('TARGET_OCCURRENCE') && !scope.answers.includes('RECEIPT_OUTCOME')) {
        errors.push(issue('ERROR', 'RULE_SCOPE_OVERREACH',
          {ruleId: run.ruleRef, answers: scope.answers}, {at: key}));
      }
    }
    if (sourceRegistry) {
      const rules = sourceRegistry.ruleRefs;
      const sources = sourceRegistry.sourceRefs;
      if (run.status === 'ISSUED' && Array.isArray(rules) && isText(run.ruleRef) && !rules.includes(run.ruleRef)) {
        errors.push(issue('ERROR', 'RULE_REF_NOT_RESOLVABLE', {ruleRef: run.ruleRef}, {at: key}));
      }
      if (run.status === 'ISSUED' && Array.isArray(sources) && isText(run.sourceRef) && !sources.includes(run.sourceRef)) {
        errors.push(issue('ERROR', 'SOURCE_REF_NOT_RESOLVABLE', {sourceRef: run.sourceRef}, {at: key}));
      }
    }
    if (errors.length > before) invalidRunKeys.add(key);
    runByKey.set(key, run);
  });

  for (const label of labelByKey.values()) {
    const key = `${label.caseId}::${label.taskId}`;
    const row = caseById.get(label.caseId);
    if (label.disclosedAtUtc !== undefined && !isIso(label.disclosedAtUtc)) {
      errors.push(issue('ERROR', 'DISCLOSED_AT_INVALID', {}, {at: key}));
      invalidLabelKeys.add(key);
    }
    if (row?.cohort === 'V' && isIso(row.sealedAtUtc) && isIso(label.disclosedAtUtc)
        && Date.parse(row.sealedAtUtc) > Date.parse(label.disclosedAtUtc)) {
      errors.push(issue('ERROR', 'SEAL_AFTER_LABEL_DISCLOSURE', {}, {at: key}));
    }
    if (isIso(row?.informationCutoffUtc) && isIso(label.disclosedAtUtc)
        && Date.parse(row.informationCutoffUtc) > Date.parse(label.disclosedAtUtc)) {
      errors.push(issue('ERROR', 'INFORMATION_CUTOFF_AFTER_DISCLOSURE', {}, {at: row.caseId}));
    }
  }
  let missingIssuedAt = 0;
  for (const run of runByKey.values()) {
    if (!isIso(run.issuedAtUtc)) {
      missingIssuedAt += 1;
      continue;
    }
    const label = labelByKey.get(`${run.caseId}::${run.taskId}`);
    if (isIso(label?.disclosedAtUtc) && Date.parse(run.issuedAtUtc) > Date.parse(label.disclosedAtUtc)) {
      invalidRunKeys.add(`${run.armId}::${run.caseId}::${run.taskId}`);
      errors.push(issue('ERROR', 'PREDICTION_AFTER_LABEL_DISCLOSURE',
        {armId: run.armId, caseId: run.caseId, taskId: run.taskId}, {at: `${run.armId}::${run.caseId}::${run.taskId}`}));
    }
  }
  if (missingIssuedAt) warnings.push(issue('WARNING', 'RUN_ISSUED_AT_MISSING', {runs: missingIssuedAt}));

  const grouped = new Map();
  for (const row of caseById.values()) {
    for (const task of protocol.tasks) {
      if (task.questionType !== 'ANY' && task.questionType !== row.questionType) continue;
      const key = `${row.caseId}::${task.taskId}`;
      const groupKey = `${row.episodeId}::${task.taskId}`;
      if (!grouped.has(groupKey)) grouped.set(groupKey, []);
      grouped.get(groupKey).push(key);
    }
  }

  const records = [];
  for (const row of caseById.values()) {
    for (const task of protocol.tasks) {
      if (task.questionType !== 'ANY' && task.questionType !== row.questionType) continue;
      const key = `${row.caseId}::${task.taskId}`;
      const groupKey = `${row.episodeId}::${task.taskId}`;
      const groupSize = grouped.get(groupKey)?.length ?? 1;
      const runs = {};
      for (const armId of armIds) {
        const run = runByKey.get(`${armId}::${row.caseId}::${task.taskId}`);
        if (run) runs[armId] = run;
      }
      records.push({
        recordId: key,
        caseId: row.caseId,
        episodeId: row.episodeId,
        taskId: task.taskId,
        task,
        case: row,
        label: labelByKey.get(key) ?? null,
        runs,
        sampleWeight: sampleUnit === 'EPISODE' ? 1 / groupSize : 1,
      });
    }
  }
  records.sort((a, b) => a.recordId.localeCompare(b.recordId));

  const runCounts = {};
  for (const armId of armIds) runCounts[armId] = 0;
  for (const run of runByKey.values()) runCounts[run.armId] = (runCounts[run.armId] ?? 0) + 1;
  for (const armId of armIds) {
    if (!runCounts[armId]) warnings.push(issue('WARNING', 'ARM_NOT_EXECUTED', {armId}));
  }

  const resolved = records.filter((record) => record.label?.status === 'RESOLVED'
    && !invalidLabelKeys.has(record.recordId));
  const invalidLabels = records.filter((record) => invalidLabelKeys.has(record.recordId)).length;
  return {
    protocolId: protocol.protocolId,
    sampleUnit,
    taskById,
    armById,
    caseById,
    invalidRunKeys,
    invalidLabelKeys,
    records,
    integrity: {
      ok: errors.length === 0,
      errors,
      warnings,
      checkedRuleRefs: Boolean(sourceRegistry?.ruleRefs),
      checkedSourceRefs: Boolean(sourceRegistry?.sourceRefs),
    },
    counts: {
      cases: caseById.size,
      episodes: new Set([...caseById.values()].map((row) => row.episodeId)).size,
      tasks: taskById.size,
      arms: armById.size,
      records: records.length,
      resolvedRecords: resolved.length,
      invalidLabelRecords: invalidLabels,
      labelUnknownRecords: records.length - resolved.length - invalidLabels,
      runs: runByKey.size,
      runCounts,
    },
  };
}

export function normalizeTrend(value) {
  return ['FAVORABLE', 'UNFAVORABLE', 'NEUTRAL'].includes(value) ? value : null;
}
