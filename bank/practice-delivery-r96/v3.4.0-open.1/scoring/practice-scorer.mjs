// Practice adapter over the unified scorer. Binary, count and timing cards
// keep the scorer's denominators; rule cards compare a canonical phase string
// against a source-bound reference reading. Human and machine runs are
// separate arms, and FIRST/REVIEW are never pooled.
//
// Revision 2 adds event-aware exposure. Two cards that ask the same event,
// target and deadline are one judgment unit. Once one of them is revealed, a
// later answer on a sibling card is a REVIEW, not a first independent answer.
//
// Revision 3 separates decision states, gives every method answer and fusion
// attempt its own identity, requires an explicit event primary, and keeps
// sealed label snapshots so a later pack revision cannot rewrite an old record.
// Revision 3.1 rejects the same-card fallback when one card has several answer
// identities and no explicit primary, and reports where the primary came from.
import {scoreEvaluation} from './unified-scorer.mjs';

export const PRACTICE_SCORE_SCHEMA = 'WOX_PracticeScore_v1';
export const PRACTICE_SCORE_REVISION = 'PRACTICE-SCORER-EVENT-AWARE-3.1';
export const PRACTICE_MODES = ['BINARY', 'RULE_APPLICATION', 'ANALYSIS', 'COUNT', 'TIMING'];
export const PRACTICE_ANSWER_STATUSES = ['ANSWERED', 'ABSTAINED', 'UNDECIDED', 'NEEDS_INPUT', 'NOT_APPLICABLE', 'CONFLICT', 'FAILED'];
export const PRACTICE_SESSION_MODES = ['SEQUENTIAL_REVEAL', 'SEALED_BATCH'];
export const PRACTICE_CONDITIONS = ['HISTORICAL_CHART', 'CURRENT_CAST', 'MIXED', 'UNSPECIFIED'];

const STATUS_MAP = {
  ANSWERED: 'ISSUED',
  ABSTAINED: 'ABSTAINED',
  UNDECIDED: 'ABSTAINED',
  NEEDS_INPUT: 'NEEDS_INPUT',
  NOT_APPLICABLE: 'NOT_SUPPORTED',
  CONFLICT: 'CONFLICT',
  FAILED: 'FAILED',
};

const ARM_META = new Map();
const armIdFor = (respondentType, attemptType) => `${respondentType}:${attemptType}`;
const isIso = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value));
const timeOf = (value) => (isIso(value) ? Date.parse(value) : Infinity);

function requireText(value, code) {
  if (typeof value !== 'string' || !value.trim()) throw Error(code);
  return value;
}

function practiceLabel(card) {
  const label = card.label ?? {};
  const base = {
    caseId: card.caseId,
    taskId: card.cardId,
    status: label.status ?? 'UNKNOWN',
    reason: label.reason ?? (label.status === 'RESOLVED' ? undefined : 'PRACTICE_LABEL_NOT_RESOLVED'),
    sourceRef: label.sourceRef,
    adjudicatedAtUtc: label.adjudicatedAtUtc,
    adjudicator: label.adjudicator,
    value: label.value,
    occurredAtUtc: label.occurredAtUtc,
    observedUntilUtc: label.observedUntilUtc,
  };
  if (base.status === 'RESOLVED') {
    base.sourceRef = requireText(base.sourceRef, `PRACTICE_LABEL_SOURCE_REQUIRED:${card.cardId}`);
    if (!isIso(base.adjudicatedAtUtc)) throw Error(`PRACTICE_LABEL_TIME_REQUIRED:${card.cardId}`);
    base.adjudicator = requireText(base.adjudicator, `PRACTICE_LABEL_ADJUDICATOR_REQUIRED:${card.cardId}`);
  }
  return base;
}

function isEventJudgmentCard(card) {
  return card.mode === 'BINARY' || card.judgmentOnly === true;
}

function judgmentEventKey(card, caseRow) {
  if (!card || !isEventJudgmentCard(card)) return null;
  if (card.judgmentEventKey) return card.judgmentEventKey;
  const eventRef = card.eventRef ?? caseRow?.eventRef;
  if (!eventRef) return null;
  const targetKey = card.target?.type ?? card.targetType ?? card.target?.predicate ?? null;
  const deadline = card.target?.window?.endUtc ?? caseRow?.targetWindow?.endUtc
    ?? card.target?.judgmentAtUtc ?? card.target?.year ?? null;
  return `${eventRef}|${targetKey ?? 'UNSPECIFIED_TARGET'}|${deadline ?? 'UNSPECIFIED_DEADLINE'}`;
}

function missingInputFields(card) {
  const list = card.missingInputs ?? card.requiredInputs ?? [];
  if (card.inputState === 'MISSING' && !list.length) return ['UNSPECIFIED_INPUT'];
  return Array.isArray(list) ? list : [];
}

function normalizeCondition(value) {
  if (value === 'HISTORICAL_CHART' || value === 'CURRENT_CAST' || value === 'MIXED') return value;
  return 'UNSPECIFIED';
}

function labelSnapshotOf(value, card) {
  const source = value ?? card?.label ?? {};
  const status = source.status ?? 'UNKNOWN';
  const snapshot = {
    status,
    value: source.value ?? null,
    sourceRef: source.sourceRef ?? null,
    adjudicatedAtUtc: source.adjudicatedAtUtc ?? null,
    adjudicator: source.adjudicator ?? card?.label?.adjudicator ?? null,
  };
  if (status === 'RESOLVED') {
    requireText(snapshot.sourceRef, `PRACTICE_LABEL_SOURCE_REQUIRED:${card?.cardId ?? 'UNKNOWN'}`);
    if (!isIso(snapshot.adjudicatedAtUtc)) throw Error(`PRACTICE_LABEL_TIME_REQUIRED:${card?.cardId ?? 'UNKNOWN'}`);
  }
  return snapshot;
}

function normalizeAnswerId(answer) {
  if (answer.answerId === undefined) return null;
  return requireText(answer.answerId, `PRACTICE_ANSWER_ID_INVALID:${answer.cardId}`);
}

function taskFromCard(card) {
  if (!PRACTICE_MODES.includes(card.mode)) throw Error(`PRACTICE_MODE_INVALID:${card.cardId}`);
  requireText(card.caseId, `PRACTICE_CASE_REQUIRED:${card.cardId}`);
  requireText(card.cardId, 'PRACTICE_CARD_ID_REQUIRED');
  const task = {
    taskId: card.cardId,
    // The unified ledger joins tasks to cases by questionType. Practice cards
    // are case-specific, so scope the join key per case instead of letting a
    // card fan out to every case that shares the public question type.
    questionType: `PRACTICE_CASE:${card.caseId}`,
    layer: card.layer ?? (card.mode === 'TIMING' ? 'timing' : card.mode === 'COUNT' ? 'numeric'
      : card.mode === 'RULE_APPLICATION' || card.mode === 'ANALYSIS' ? 'phase' : 'target'),
    answerType: card.answerType,
    requiresNativeBasis: false,
    practiceMode: card.mode,
    practiceTarget: card.targetType ?? null,
  };
  if (card.tolerance !== undefined) task.tolerance = card.tolerance;
  if (card.window !== undefined) task.window = card.window;
  return task;
}

function buildRevealMap({reveals = [], cardsById, caseById}) {
  const map = new Map();
  const push = (row) => {
    const card = cardsById.get(row.cardId);
    const eventKey = row.eventKey ?? (card ? judgmentEventKey(card, caseById.get(card.caseId)) : null);
    if (!eventKey || !isEventJudgmentCard(card)) return;
    if (!isIso(row.revealedAtUtc)) throw Error(`PRACTICE_REVEAL_TIME_INVALID:${row.cardId}`);
    if (!map.has(eventKey)) map.set(eventKey, []);
    map.get(eventKey).push({
      cardId: row.cardId,
      revealedAtUtc: new Date(row.revealedAtUtc).toISOString(),
      value: row.labelValue ?? null,
      origin: row.origin ?? 'EXPLICIT',
    });
  };
  for (const row of reveals) push(row);
  for (const list of map.values()) {
    list.sort((a, b) => timeOf(a.revealedAtUtc) - timeOf(b.revealedAtUtc));
  }
  return map;
}

function inferReveals({answers, cardsById, caseById, revealMap, sessionMode}) {
  if (sessionMode === 'SEALED_BATCH') return revealMap;
  const out = new Map([...revealMap.entries()].map(([key, list]) => [key, list.map((row) => ({...row}))]));
  const humans = answers
    .filter((answer) => answer.respondentType === 'HUMAN' && answer.status === 'ANSWERED')
    .map((answer, index) => ({answer, index, at: timeOf(answer.submittedAtUtc)}))
    .sort((a, b) => (a.at === b.at ? a.index - b.index : a.at - b.at));
  for (const {answer} of humans) {
    const card = cardsById.get(answer.cardId);
    if (!card) continue;
    const eventKey = judgmentEventKey(card, caseById.get(card.caseId));
    if (!eventKey) continue;
    if (!isIso(answer.submittedAtUtc)) continue;
    if (!out.has(eventKey)) out.set(eventKey, []);
    const list = out.get(eventKey);
    if (list.some((row) => row.cardId === answer.cardId)) continue;
    list.push({
      cardId: answer.cardId,
      revealedAtUtc: new Date(answer.submittedAtUtc).toISOString(),
      value: card.label?.value ?? null,
      origin: 'INFERRED_SUBMISSION',
    });
  }
  for (const list of out.values()) {
    list.sort((a, b) => timeOf(a.revealedAtUtc) - timeOf(b.revealedAtUtc));
  }
  return out;
}

function resolveAnswers(answers, cardIds, {cardsById, caseById, sessionMode, reveals = []}) {
  const validated = [];
  for (const answer of answers) {
    if (!cardIds.has(answer.cardId)) throw Error(`PRACTICE_ANSWER_UNKNOWN_CARD:${answer.cardId}`);
    if (!['HUMAN', 'MACHINE'].includes(answer.respondentType)) {
      throw Error(`PRACTICE_RESPONDENT_INVALID:${answer.cardId}`);
    }
    if (!['FIRST', 'REVIEW'].includes(answer.attemptType)) {
      throw Error(`PRACTICE_ATTEMPT_INVALID:${answer.cardId}`);
    }
    if (!PRACTICE_ANSWER_STATUSES.includes(answer.status)) {
      throw Error(`PRACTICE_ANSWER_STATUS_INVALID:${answer.cardId}`);
    }
    if (answer.status === 'ANSWERED' && answer.value === undefined) {
      throw Error(`PRACTICE_ANSWER_VALUE_REQUIRED:${answer.cardId}`);
    }
    if (answer.sealedAtUtc !== undefined && !isIso(answer.sealedAtUtc)) {
      throw Error(`PRACTICE_SEALED_AT_INVALID:${answer.cardId}`);
    }
    const card = cardsById.get(answer.cardId);
    const answerId = normalizeAnswerId(answer);
    validated.push({
      ...answer,
      answerId,
      sealedAtUtc: answer.sealedAtUtc ?? answer.submittedAtUtc,
      eventKey: judgmentEventKey(card, caseById.get(card.caseId)),
      hintAssisted: answer.hintAssisted === true || answer.hintUsed === true,
      missingInputs: missingInputFields(card),
      labelSnapshot: labelSnapshotOf(answer.labelSnapshot, card),
      condition: normalizeCondition(answer.condition ?? answer.chartProvenance ?? answer.evidenceCondition),
    });
  }
  const idOwners = new Map();
  for (const answer of validated) {
    if (!answer.answerId) continue;
    const owner = idOwners.get(answer.answerId);
    if (owner && owner !== answer.cardId) throw Error(`PRACTICE_ANSWER_ID_CONFLICT:${answer.answerId}`);
    idOwners.set(answer.answerId, answer.cardId);
  }

  const explicitReveals = buildRevealMap({reveals, cardsById, caseById});
  const revealMap = new Map([...explicitReveals.entries()].map(([key, list]) => [key, list.map((row) => ({...row}))]));
  const inferred = inferReveals({answers: validated, cardsById, caseById, sessionMode, revealMap});
  for (const [key, list] of inferred.entries()) {
    // An explicit reveal for the event is authoritative; never overwrite it
    // with a submission-time fallback.
    if (!explicitReveals.has(key)) revealMap.set(key, list);
  }

  const exposure = [];
  const classified = validated.map((answer) => {
    let effectiveAttemptType = answer.attemptType;
    let exposureReason = null;
    let exposedByCardId = null;
    let exposedAtUtc = null;
    if (answer.respondentType === 'HUMAN' && answer.eventKey && answer.status === 'ANSWERED') {
      const sealedAt = timeOf(answer.sealedAtUtc);
      const prior = (revealMap.get(answer.eventKey) ?? [])
        .filter((row) => row.cardId !== answer.cardId && timeOf(row.revealedAtUtc) <= sealedAt);
      if (prior.length) {
        exposedByCardId = prior[0].cardId;
        exposedAtUtc = prior[0].revealedAtUtc;
        if (answer.attemptType === 'FIRST') {
          effectiveAttemptType = 'REVIEW';
          exposureReason = 'SAME_EVENT_OUTCOME_REVEALED';
        } else {
          exposureReason = 'SAME_EVENT_REVIEW_DECLARED';
        }
      }
    }
    const row = {...answer, effectiveAttemptType, exposureReason, exposedByCardId, exposedAtUtc};
    if (answer.eventKey) {
      exposure.push({
        cardId: answer.cardId,
        answerId: answer.answerId,
        eventKey: answer.eventKey,
        suppliedAttemptType: answer.attemptType,
        effectiveAttemptType,
        sealedAtUtc: answer.sealedAtUtc ?? null,
        postReveal: Boolean(exposedByCardId),
        exposedByCardId,
        exposedAtUtc,
        reason: exposureReason,
        hintAssisted: answer.hintAssisted,
        condition: answer.condition,
      });
    }
    return row;
  });

  const grouped = new Map();
  for (const answer of classified) {
    const key = answer.answerId
      ? `ID:${answer.answerId}`
      : `${answer.respondentType}::${answer.effectiveAttemptType}::${answer.cardId}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(answer);
  }
  const kept = [];
  const superseded = [];
  for (const [key, rows] of grouped.entries()) {
    const ordered = rows
      .map((row, index) => ({row, index, at: timeOf(row.sealedAtUtc ?? row.submittedAtUtc)}))
      .sort((a, b) => {
        const aTime = Number.isFinite(a.at) ? a.at : Infinity;
        const bTime = Number.isFinite(b.at) ? b.at : Infinity;
        return aTime === bTime ? a.index - b.index : aTime - bTime;
      });
    const keepFirst = ordered[0].row.effectiveAttemptType === 'FIRST';
    const chosen = keepFirst ? ordered[0] : ordered[ordered.length - 1];
    kept.push(chosen.row);
    for (const row of rows) {
      if (row !== chosen.row) superseded.push({...row, key, effectiveAttemptType: row.effectiveAttemptType});
    }
  }
  return {kept, superseded, exposure, revealMap};
}

function aggregateRows(rows) {
  let c = 0;
  let w = 0;
  let u = 0;
  const reasons = {};
  for (const row of rows) {
    if (row.state === 'CORRECT') c += 1;
    else if (row.state === 'WRONG') w += 1;
    else {
      u += 1;
      reasons[row.reason ?? 'UNSCORED'] = (reasons[row.reason ?? 'UNSCORED'] ?? 0) + 1;
    }
  }
  const n = rows.length;
  const issued = c + w;
  return {
    n, c, w, u, issued,
    coverage: n > 0 ? Number((issued / n).toFixed(6)) : null,
    correctPerEligible: n > 0 ? Number((c / n).toFixed(6)) : null,
    correctPerIssued: issued > 0 ? Number((c / issued).toFixed(6)) : null,
    raw: {n, c, w, u},
    reasons,
  };
}

function metricBucket(bucket, heldOut = []) {
  if (!bucket) {
    return {
      resolvedN: 0, issued: 0, correct: 0, wrong: 0, unscored: 0,
      coverage: null, correctPerResolved: null, correctPerIssued: null,
      abstained: 0, missingInput: 0, notSupported: 0, notRun: 0, invalid: 0,
      unresolvedLabel: heldOut.length, raw: null, reasons: {},
    };
  }
  const reasons = bucket.reasons ?? {};
  return {
    resolvedN: bucket.n,
    issued: bucket.issued,
    correct: bucket.c,
    wrong: bucket.w,
    unscored: bucket.u,
    coverage: bucket.coverage,
    correctPerResolved: bucket.correctPerEligible,
    correctPerIssued: bucket.correctPerIssued,
    abstained: reasons.PREDICTION_ABSTAINED ?? 0,
    missingInput: reasons.PREDICTION_NEEDS_INPUT ?? 0,
    notSupported: reasons.PREDICTION_NOT_SUPPORTED ?? 0,
    notRun: reasons.NOT_RUN ?? 0,
    invalid: reasons.INVALID_PREDICTION ?? 0,
    unresolvedLabel: heldOut.length,
    raw: bucket.raw ?? null,
    reasons,
  };
}

function groupRows(arm, cardsById, keyOf) {
  const groups = new Map();
  for (const row of arm.rows) {
    const key = keyOf(cardsById.get(row.taskId));
    if (!groups.has(key)) groups.set(key, {rows: [], heldOut: []});
    groups.get(key).rows.push(row);
  }
  for (const row of arm.heldOut) {
    const key = keyOf(cardsById.get(row.taskId));
    if (!groups.has(key)) groups.set(key, {rows: [], heldOut: []});
    groups.get(key).heldOut.push(row);
  }
  return groups;
}

function groupSummary(groups) {
  const out = {};
  for (const [key, group] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    out[key] = metricBucket(aggregateRows(group.rows), group.heldOut);
  }
  return out;
}

function armSummary(armId, arm) {
  return {
    ...ARM_META.get(armId),
    kind: arm.kind,
    executed: arm.executed,
    ...metricBucket(aggregateRows(arm.rows), arm.heldOut),
  };
}

function answerState(row) {
  if (row.state === 'CORRECT') return 'CORRECT';
  if (row.state === 'WRONG') return 'WRONG';
  if (row.reason === 'PREDICTION_ABSTAINED') return 'ABSTAINED';
  if (row.reason === 'PREDICTION_NEEDS_INPUT') return 'MISSING_INPUT';
  if (row.reason === 'PREDICTION_NOT_SUPPORTED') return 'NOT_APPLICABLE';
  if (row.reason === 'NOT_RUN') return 'NOT_RUN';
  if (row.reason === 'INVALID_PREDICTION') return 'INVALID';
  return 'UNSCORED';
}

function displayAnswer(rows) {
  const ordered = bySealOrder(rows);
  return ordered.find((row) => row.attemptType === 'FIRST' && !row.hintAssisted) ?? ordered[0] ?? null;
}

function perCardResults(arm, cards, armId, exposureByCard, answerMeta = new Map()) {
  const respondentType = armId.split(':')[0];
  const rows = new Map();
  for (const row of arm.rows) {
    if (!rows.has(row.taskId)) rows.set(row.taskId, []);
    rows.get(row.taskId).push(row);
  }
  const held = new Map();
  for (const row of arm.heldOut) {
    if (!held.has(row.taskId)) held.set(row.taskId, []);
    held.get(row.taskId).push(row);
  }
  return cards.map((card) => {
    const exposureList = exposureByCard.get(card.cardId) ?? [];
    const answers = answerMeta.get(`${respondentType}::${card.cardId}`) ?? [];
    const answer = displayAnswer(answers);
    const exposure = answer
      ? (exposureList.find((row) => row.answerId && row.answerId === answer.answerId)
        ?? exposureList.find((row) => row.sealedAtUtc === answer.sealedAtUtc) ?? exposureList[0] ?? null)
      : (exposureList[0] ?? null);
    const missing = missingInputFields(card);
    const answerIds = [...new Set(answers.map((row) => row.answerId).filter(Boolean))];
    const attemptSummary = answers.map((row) => ({answerId: row.answerId ?? null,
      attemptType: row.effectiveAttemptType ?? row.attemptType ?? null,
      sealedAtUtc: row.sealedAtUtc ?? null,
      hintAssisted: row.hintAssisted === true,
      condition: row.condition ?? 'UNSPECIFIED'}));
    if (card.inputState === 'MISSING' || missing.length) {
      return {
        armId, cardId: card.cardId, caseId: card.caseId, mode: card.mode, method: card.method,
        state: 'MISSING_INPUT', predicted: null,
        labelStatus: card.label?.status ?? 'UNKNOWN', labelValue: card.label?.value ?? null,
        reason: `INPUT_MISSING:${missing.join(',') || 'UNSPECIFIED_INPUT'}`,
        missingInputs: missing,
        eventKey: exposure?.eventKey ?? judgmentEventKey(card, null),
        attemptType: answer?.effectiveAttemptType ?? exposure?.effectiveAttemptType ?? null,
        hintAssisted: answer?.hintAssisted ?? false,
        answerIds, attempts: attemptSummary,
        condition: answer?.condition ?? exposure?.condition ?? 'UNSPECIFIED',
        labelSnapshot: answer?.labelSnapshot ?? null,
        decisionStatus: answer?.status ?? null,
      };
    }
    const base = {
      eventKey: exposure?.eventKey ?? null,
      attemptType: answer?.effectiveAttemptType ?? exposure?.effectiveAttemptType ?? null,
      answerId: answer?.answerId ?? null,
      postReveal: exposure?.postReveal ?? false,
      hintAssisted: answer?.hintAssisted ?? exposure?.hintAssisted ?? false,
      answerIds, attempts: attemptSummary,
      condition: answer?.condition ?? exposure?.condition ?? 'UNSPECIFIED',
      labelSnapshot: answer?.labelSnapshot ?? null,
      decisionStatus: answer?.status ?? null,
    };
    const rowList = rows.get(card.cardId) ?? [];
    const heldList = held.get(card.cardId) ?? [];
    const row = displayAnswer(rowList);
    const heldRow = displayAnswer(heldList);
    if (row) {
      return {
        armId, cardId: card.cardId, caseId: card.caseId, mode: card.mode, method: card.method,
        state: answerState(row), predicted: row.predicted ?? null,
        labelStatus: 'RESOLVED', labelValue: card.label?.value ?? null,
        reason: row.reason ?? null, ...base,
      };
    }
    if (heldRow) {
      return {
        armId, cardId: card.cardId, caseId: card.caseId, mode: card.mode, method: card.method,
        state: 'UNRESOLVED', predicted: heldRow.value ?? null,
        labelStatus: card.label?.status ?? 'UNKNOWN', labelValue: card.label?.value ?? null,
        reason: 'LABEL_NOT_RESOLVED', ...base,
      };
    }
    if (card.label?.status !== 'RESOLVED') {
      return {
        armId, cardId: card.cardId, caseId: card.caseId, mode: card.mode, method: card.method,
        state: 'UNRESOLVED', predicted: null,
        labelStatus: card.label?.status ?? 'UNKNOWN', labelValue: card.label?.value ?? null,
        reason: 'LABEL_NOT_RESOLVED', ...base,
      };
    }
    return {
      armId, cardId: card.cardId, caseId: card.caseId, mode: card.mode, method: card.method,
      state: 'NOT_RUN', predicted: null,
      labelStatus: card.label?.status ?? 'UNKNOWN', labelValue: card.label?.value ?? null,
      reason: 'NO_RECORD', ...base,
    };
  });
}

function summarizePerCard(rows) {
  const out = {n: rows.length, correct: 0, wrong: 0, unresolved: 0, missingInput: 0,
    notRun: 0, abstained: 0, notApplicable: 0, invalid: 0, unscored: 0};
  for (const row of rows) {
    if (row.state === 'CORRECT') out.correct += 1;
    else if (row.state === 'WRONG') out.wrong += 1;
    else if (row.state === 'UNRESOLVED') out.unresolved += 1;
    else if (row.state === 'MISSING_INPUT') out.missingInput += 1;
    else if (row.state === 'NOT_RUN') out.notRun += 1;
    else if (row.state === 'ABSTAINED') out.abstained += 1;
    else if (row.state === 'NOT_APPLICABLE') out.notApplicable += 1;
    else if (row.state === 'INVALID') out.invalid += 1;
    else out.unscored += 1;
  }
  const issued = out.correct + out.wrong;
  out.issued = issued;
  out.coverage = out.n ? Number((issued / out.n).toFixed(6)) : null;
  out.correctPerResolved = out.n ? Number((out.correct / out.n).toFixed(6)) : null;
  out.correctPerIssued = issued ? Number((out.correct / issued).toFixed(6)) : null;
  return out;
}

function bySealOrder(rows) {
  return rows.map((row, index) => ({row, index, at: timeOf(row.sealedAtUtc ?? row.submittedAtUtc)}))
    .sort((a, b) => {
      const aTime = Number.isFinite(a.at) ? a.at : Infinity;
      const bTime = Number.isFinite(b.at) ? b.at : Infinity;
      if (aTime !== bTime) return aTime - bTime;
      const aId = a.row.answerId ?? a.row.fusionId ?? a.row.cardId ?? '';
      const bId = b.row.answerId ?? b.row.fusionId ?? b.row.cardId ?? '';
      return String(aId).localeCompare(String(bId)) || a.index - b.index;
    })
    .map((entry) => entry.row);
}

function selectEventPrimary({eventKey, methodRows, fusionRows, eventPrimaries}) {
  const explicit = eventPrimaries.filter((row) => row.eventKey === eventKey);
  if (explicit.length > 1) return {error: 'MULTIPLE_EVENT_PRIMARIES', source: null};
  if (explicit.length === 1) {
    const pointer = explicit[0];
    if (pointer.kind === 'FUSION') {
      const row = fusionRows.find((item) => item.fusionId === pointer.fusionId);
      return row ? {kind: 'FUSION', row, source: 'EXPLICIT'} : {error: 'EVENT_PRIMARY_NOT_FOUND', source: null};
    }
    const rows = methodRows.filter((row) => (pointer.answerId
      && (row.answerId === pointer.answerId || (row.answerIds ?? []).includes(pointer.answerId)))
      || (!pointer.answerId && pointer.cardId && row.cardId === pointer.cardId));
    if (rows.length === 1) {
      return {kind: 'METHOD', row: rows[0], source: 'EXPLICIT', answerId: pointer.answerId ?? null};
    }
    return {error: rows.length ? 'EVENT_PRIMARY_AMBIGUOUS' : 'EVENT_PRIMARY_NOT_FOUND', source: null};
  }

  const markedFusion = fusionRows.filter((row) => row.primary === true || row.eventPrimary === true);
  if (markedFusion.length > 1) return {error: 'MULTIPLE_EVENT_PRIMARIES', source: null};
  if (markedFusion.length === 1) return {kind: 'FUSION', row: markedFusion[0], source: 'MARKED'};

  const markedMethod = methodRows.filter((row) => row.eventPrimary === true || row.primary === true);
  if (markedMethod.length > 1) return {error: 'MULTIPLE_EVENT_PRIMARIES', source: null};
  if (markedMethod.length === 1) return {kind: 'METHOD', row: markedMethod[0], source: 'MARKED'};

  // A single fusion attempt is itself an explicit synthesis. Multiple fusion
  // attempts must name one as primary; array order is never used.
  if (fusionRows.length === 1) return {kind: 'FUSION', row: fusionRows[0], source: 'UNIQUE_FUSION'};
  if (fusionRows.length > 1) return {error: 'EVENT_PRIMARY_REQUIRED', source: null};

  const cards = [...new Set(methodRows.map((row) => row.cardId))];
  if (cards.length === 1) {
    const identities = new Set();
    for (const row of methodRows) {
      for (const id of row.answerIds ?? []) identities.add(id);
      if (row.answerId) identities.add(row.answerId);
    }
    // One card can still carry two independent method answers. Without an
    // explicit primary, picking the earliest answer would silently merge them.
    if (identities.size > 1) return {error: 'EVENT_PRIMARY_REQUIRED', source: null};
    const rows = bySealOrder(methodRows.filter((row) => row.cardId === cards[0]));
    const first = rows.find((row) => row.attemptType === 'FIRST' && !row.hintAssisted);
    return {kind: 'METHOD', row: first ?? rows[0], source: 'UNIQUE_METHOD'};
  }
  return {error: 'NO_EXPLICIT_EVENT_PRIMARY', source: null};
}

function answerStateFor(answer, card) {
  const status = answer?.status ?? 'ANSWERED';
  if (status !== 'ANSWERED') {
    if (status === 'ABSTAINED') return 'ABSTAINED';
    if (status === 'NOT_APPLICABLE') return 'NOT_APPLICABLE';
    if (status === 'NEEDS_INPUT') return 'MISSING_INPUT';
    return 'UNRESOLVED';
  }
  if (card?.label?.status !== 'RESOLVED') return 'UNRESOLVED';
  const canonical = (value) => value === null || value === undefined ? null : String(value).trim().toUpperCase();
  const predicted = canonical(answer.value);
  if (!predicted) return 'UNRESOLVED';
  return predicted === canonical(card.label.value) ? 'CORRECT' : 'WRONG';
}

function eventLevel(rows, eventKeyOf, options = {}) {
  const {fusionRows = [], eventPrimaries = [], answersByCard = new Map(), cardById = new Map()} = options;
  const groups = new Map();
  for (const row of rows) {
    const key = eventKeyOf(row);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const units = [];
  const canonical = (value) => value === null || value === undefined ? null : String(value).trim().toUpperCase();
  for (const [eventKey, group] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const fusionForEvent = fusionRows.filter((row) => row.eventKey === eventKey);
    const selected = selectEventPrimary({eventKey, methodRows: group, fusionRows: fusionForEvent, eventPrimaries});
    const primary = selected.row ?? null;
    const primaryKind = selected.kind ?? null;
    const primaryAttemptType = primary?.effectiveAttemptType ?? primary?.attemptType ?? null;
    const perMethod = group.map((row) => ({
      answerId: row.answerId ?? null,
      cardId: row.cardId,
      method: row.method ?? row.mode ?? null,
      state: row.state,
      value: row.predicted ?? row.value ?? null,
      prediction: canonical(row.predicted ?? row.value),
      attemptType: row.attemptType,
      postReveal: row.postReveal ?? false,
      hintAssisted: row.hintAssisted ?? false,
      condition: row.condition ?? 'UNSPECIFIED',
    }));
    const methodPredictions = perMethod
      .filter((row) => ['CORRECT', 'WRONG'].includes(row.state) && row.prediction)
      .map((row) => ({method: row.method, answerId: row.answerId, cardId: row.cardId, value: row.value, prediction: row.prediction}));
    const methodDisagreement = new Set(methodPredictions.map((row) => row.prediction)).size > 1;
    const selectedAnswer = selected.answerId && (primary?.answerIds ?? []).length > 1
      ? (answersByCard.get(primary.cardId) ?? []).find((answer) => answer.answerId === selected.answerId) ?? null
      : null;
    const selectedCard = primary?.cardId ? cardById.get(primary.cardId) ?? null : null;
    const selectedState = selectedAnswer && (selectedCard?.mode === 'BINARY' || selectedCard?.answerType === 'OCCURRENCE')
      ? answerStateFor(selectedAnswer, selectedCard) : null;
    units.push({
      eventKey,
      state: selectedState ?? primary?.state ?? 'UNRESOLVED',
      reason: selected.error ?? (selectedState ? null : primary?.reason ?? null),
      primaryKind,
      primaryId: selected.answerId ?? primary?.fusionId ?? primary?.answerId ?? primary?.cardId ?? null,
      primarySource: selected.source ?? null,
      primaryCardId: primary?.cardId ?? (primary?.cardIds?.[0] ?? null),
      primaryAttemptType: selectedAnswer?.effectiveAttemptType ?? selectedAnswer?.attemptType ?? primaryAttemptType,
      primaryPostReveal: primary?.postReveal ?? false,
      primaryHintAssisted: selectedAnswer?.hintAssisted ?? primary?.hintAssisted ?? false,
      primaryCondition: selectedAnswer?.condition ?? primary?.condition ?? 'UNSPECIFIED',
      labelValue: primary?.labelValue ?? null,
      cardIds: group.map((row) => row.cardId),
      answerIds: [...new Set(group.flatMap((row) => [row.answerId, ...(row.answerIds ?? [])]).filter(Boolean))],
      methods: [...new Set(group.map((row) => row.method ?? row.mode))],
      perMethod,
      methodPredictions,
      methodDisagreement,
    });
  }
  const summary = summarizePerCard(units.map((unit) => ({state: unit.state})));
  const withPrimary = units.filter((unit) => unit.primaryKind);
  const multiMethodUnits = units.filter((unit) => unit.methods.length > 1).length;
  const primarySources = units.reduce((acc, unit) => {
    const key = unit.primarySource ?? 'NONE';
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});
  return {
    sampleUnit: 'EVENT',
    units,
    uniqueEvents: units.length,
    cardCount: rows.length,
    withPrimary: withPrimary.length,
    withoutPrimary: units.length - withPrimary.length,
    multiMethodUnits,
    methodDisagreements: units.filter((unit) => unit.methodDisagreement).length,
    primarySources,
    ...summary,
    firstIndependent: summarizePerCard(withPrimary
      .filter((unit) => unit.primaryAttemptType === 'FIRST' && !unit.primaryHintAssisted)
      .map((unit) => ({state: unit.state}))),
    review: summarizePerCard(withPrimary
      .filter((unit) => unit.primaryAttemptType === 'REVIEW')
      .map((unit) => ({state: unit.state}))),
    hintAssisted: summarizePerCard(withPrimary
      .filter((unit) => unit.primaryHintAssisted)
      .map((unit) => ({state: unit.state}))),
    note: '同一 eventRef + target + deadline 的多法判断只算一个事件单位；事件级状态只取显式主判或唯一候选（单合参/单卡单身份）；多卡、多合参或同卡多 answerId 缺显式主判记 UNRESOLVED，不按数组顺序代取。',
  };
}

function normalizeFusionValue(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim().toUpperCase();
  return text || null;
}

function fusionLabelsFor(eventKey, cards, caseById, labelSnapshot = null) {
  if (labelSnapshot) {
    const status = labelSnapshot.status ?? 'UNKNOWN';
    const value = normalizeFusionValue(labelSnapshot.value);
    if (status !== 'RESOLVED') return {status, value: null};
    if (!value) return {status: 'UNKNOWN', value: null, reason: 'FUSION_LABEL_VALUE_MISSING'};
    return {status: 'RESOLVED', value};
  }
  const values = [...new Set(cards
    .filter((card) => judgmentEventKey(card, caseById.get(card.caseId)) === eventKey
      || card.judgmentEventKey === eventKey)
    .filter((card) => card.label?.status === 'RESOLVED')
    .map((card) => normalizeFusionValue(card.label.value))
    .filter(Boolean))];
  if (!values.length) return {status: 'UNRESOLVED', value: null};
  if (values.length > 1) return {status: 'CONFLICT', value: null, values};
  return {status: 'RESOLVED', value: values[0]};
}

function fusionDecision(row) {
  const status = row.status ?? null;
  const value = normalizeFusionValue(row.value);
  if (status === 'ABSTAINED' || value === 'ABSTAIN' || value === 'ABSTAINED') {
    return {state: 'ABSTAINED', reason: 'FUSION_ABSTAINED'};
  }
  if (status === 'UNDECIDED' || value === 'UNDECIDED' || value === 'UNRESOLVED') {
    return {state: 'UNRESOLVED', reason: 'FUSION_UNDECIDED'};
  }
  if (status === 'NEEDS_INPUT' || value === 'MISSING_INPUT' || value === 'NEEDS_INPUT') {
    return {state: 'MISSING_INPUT', reason: 'FUSION_MISSING_INPUT'};
  }
  if (status === 'NOT_APPLICABLE' || value === 'NOT_APPLICABLE') {
    return {state: 'NOT_APPLICABLE', reason: 'FUSION_NOT_APPLICABLE'};
  }
  if (status === 'CONFLICT' || value === 'CONFLICT') {
    return {state: 'UNRESOLVED', reason: 'FUSION_DECLARED_CONFLICT'};
  }
  if (status === 'FAILED') return {state: 'UNRESOLVED', reason: 'FUSION_FAILED'};
  if (value === null) return {state: 'UNRESOLVED', reason: 'FUSION_VALUE_INVALID'};
  return {decision: value};
}

function scoreFusionAttempts(fusionAttempts, cards, cardsById, caseById, options = {}) {
  const {revealMap = new Map(), eventPrimaries = []} = options;
  if (!fusionAttempts.length) {
    return {
      status: 'NOT_RUN',
      attempts: [],
      counts: {n: 0, correct: 0, wrong: 0, abstained: 0, unresolved: 0, missingInput: 0,
        notApplicable: 0, invalid: 0, issued: 0, coverage: null, correctPerResolved: null,
        correctPerIssued: null, first: 0, review: 0, hintAssisted: 0, postReveal: 0},
      note: '本轮未提交合参记录；合参与单法、事件判断分开计分。',
    };
  }
  const attempts = fusionAttempts.map((row, index) => {
    if (!['HUMAN', 'MACHINE'].includes(row.respondentType ?? 'HUMAN')) {
      throw Error(`PRACTICE_FUSION_RESPONDENT_INVALID:${row.fusionId ?? index}`);
    }
    const suppliedAttemptType = row.attemptType ?? 'FIRST';
    if (!['FIRST', 'REVIEW'].includes(suppliedAttemptType)) {
      throw Error(`PRACTICE_FUSION_ATTEMPT_INVALID:${row.fusionId ?? index}`);
    }
    const sealedAtUtc = row.sealedAtUtc ?? row.submittedAtUtc ?? null;
    if (sealedAtUtc !== null && !isIso(sealedAtUtc)) {
      throw Error(`PRACTICE_FUSION_SEALED_AT_INVALID:${row.fusionId ?? index}`);
    }
    const cardId = row.cardIds?.[0];
    const card = cardId ? cardsById.get(cardId) : null;
    const eventKey = row.eventKey ?? (card ? judgmentEventKey(card, caseById.get(card.caseId)) : null);
    if (!eventKey) throw Error(`PRACTICE_FUSION_EVENT_REQUIRED:${row.fusionId ?? index}`);
    const label = fusionLabelsFor(eventKey, cards, caseById, row.labelSnapshot ?? null);
    const decision = fusionDecision(row);
    const cardIds = row.cardIds ?? [];
    let effectiveAttemptType = suppliedAttemptType;
    let postReveal = row.postReveal === true;
    let exposureReason = row.exposureReason ?? null;
    let exposedByCardId = row.exposedByCardId ?? null;
    let exposedAtUtc = row.exposedAtUtc ?? null;
    if (row.postReveal === undefined && suppliedAttemptType === 'FIRST' && isIso(sealedAtUtc)) {
      const prior = (revealMap.get(eventKey) ?? [])
        .filter((item) => timeOf(item.revealedAtUtc) < timeOf(sealedAtUtc));
      if (prior.length) {
        effectiveAttemptType = 'REVIEW';
        postReveal = true;
        exposureReason = 'SAME_EVENT_OUTCOME_REVEALED';
        exposedByCardId = prior[0].cardId;
        exposedAtUtc = prior[0].revealedAtUtc;
      }
    } else if (postReveal && !exposureReason) {
      exposureReason = 'SAME_EVENT_OUTCOME_REVEALED';
    } else if (suppliedAttemptType === 'REVIEW' && !exposureReason) {
      exposureReason = 'SAME_EVENT_REVIEW_DECLARED';
    }
    let state;
    let reason;
    if (decision.decision !== undefined) {
      if (label.status === 'CONFLICT') {
        state = 'UNRESOLVED';
        reason = 'LABEL_CONFLICT_RETAINED';
      } else if (label.status !== 'RESOLVED') {
        state = 'UNRESOLVED';
        reason = label.status === 'UNKNOWN' ? 'LABEL_NOT_RESOLVED' : `LABEL_${label.status}`;
      } else {
        state = decision.decision === label.value ? 'CORRECT' : 'WRONG';
        reason = state;
      }
    } else {
      state = decision.state;
      reason = decision.reason;
    }
    const hintAssisted = row.hintAssisted === true || row.hintUsed === true;
    return {
      fusionId: row.fusionId ?? `FUSION-${index + 1}`,
      eventKey,
      respondentType: row.respondentType ?? 'HUMAN',
      methods: row.methods ?? [],
      cardIds,
      value: row.value ?? null,
      predicted: decision.decision ?? null,
      labelStatus: label.status,
      labelValue: label.value,
      state,
      reason,
      suppliedAttemptType,
      effectiveAttemptType,
      attemptType: effectiveAttemptType,
      sealedAtUtc,
      submittedAtUtc: row.submittedAtUtc ?? null,
      postReveal,
      exposureReason,
      exposedByCardId,
      exposedAtUtc,
      hintAssisted,
      condition: normalizeCondition(row.condition ?? row.chartProvenance ?? row.evidenceCondition),
      primary: row.primary === true || row.eventPrimary === true,
      labelSnapshot: row.labelSnapshot ?? null,
      note: row.note ?? null,
    };
  });
  const counts = attempts.reduce((acc, row) => {
    acc.n += 1;
    if (row.state === 'CORRECT') acc.correct += 1;
    else if (row.state === 'WRONG') acc.wrong += 1;
    else if (row.state === 'ABSTAINED') acc.abstained += 1;
    else if (row.state === 'MISSING_INPUT') acc.missingInput += 1;
    else if (row.state === 'NOT_APPLICABLE') acc.notApplicable += 1;
    else acc.unresolved += 1;
    if (row.effectiveAttemptType === 'FIRST') acc.first += 1; else acc.review += 1;
    if (row.hintAssisted) acc.hintAssisted += 1;
    if (row.postReveal) acc.postReveal += 1;
    return acc;
  }, {n: 0, correct: 0, wrong: 0, abstained: 0, unresolved: 0, missingInput: 0,
    notApplicable: 0, invalid: 0, first: 0, review: 0, hintAssisted: 0, postReveal: 0});
  const issued = counts.correct + counts.wrong;
  const primaryFusionIds = attempts
    .filter((row) => row.primary || eventPrimaries.some((pointer) =>
      pointer.kind === 'FUSION' && pointer.fusionId === row.fusionId))
    .map((row) => row.fusionId);
  return {
    status: 'SCORED',
    attempts,
    counts: {...counts, issued,
      coverage: counts.n ? Number((issued / counts.n).toFixed(6)) : null,
      correctPerResolved: issued ? Number((counts.correct / issued).toFixed(6)) : null,
      correctPerIssued: issued ? Number((counts.correct / issued).toFixed(6)) : null},
    primaryFusionIds,
    note: '合参单独评分，不并入单法或事件判断分母；弃权、未定、缺资料留在完整样本与覆盖率，不记错。',
  };
}

export function scorePracticeSession({
  sessionId,
  packId,
  cases,
  cards,
  answers = [],
  fusionAttempts = [],
  reveals = [],
  eventPrimaries = [],
  sessionMode = 'SEQUENTIAL_REVEAL',
  seed = 20261108,
  resamples = 2000,
  includeRawScorecard = false,
  generatedAtUtc = new Date().toISOString(),
}) {
  requireText(sessionId, 'PRACTICE_SESSION_ID_REQUIRED');
  requireText(packId, 'PRACTICE_PACK_ID_REQUIRED');
  if (!Array.isArray(cases) || !cases.length) throw Error('PRACTICE_CASES_REQUIRED');
  if (!Array.isArray(cards) || !cards.length) throw Error('PRACTICE_CARDS_REQUIRED');
  if (!PRACTICE_SESSION_MODES.includes(sessionMode)) throw Error(`PRACTICE_SESSION_MODE_INVALID:${sessionMode}`);

  const rawCardById = new Map(cards.map((card) => [card.cardId, card]));
  const snapshotByCard = new Map();
  for (const answer of answers) {
    if (!answer.labelSnapshot) continue;
    const card = rawCardById.get(answer.cardId);
    if (!card) continue;
    const snapshot = labelSnapshotOf(answer.labelSnapshot, card);
    const previous = snapshotByCard.get(answer.cardId);
    if (previous && JSON.stringify(previous) !== JSON.stringify(snapshot)) {
      throw Error(`PRACTICE_LABEL_SNAPSHOT_CONFLICT:${answer.cardId}`);
    }
    snapshotByCard.set(answer.cardId, snapshot);
  }
  if (snapshotByCard.size) {
    cards = cards.map((card) => snapshotByCard.has(card.cardId)
      ? {...card, label: {...(card.label ?? {}), ...snapshotByCard.get(card.cardId)}} : card);
  }

  const cardById = new Map(cards.map((card) => [card.cardId, card]));
  if (cardById.size !== cards.length) throw Error('PRACTICE_CARD_ID_DUPLICATE');
  const caseById = new Map(cases.map((row) => [row.caseId, row]));
  if (caseById.size !== cases.length) throw Error('PRACTICE_CASE_ID_DUPLICATE');
  for (const card of cards) {
    if (!caseById.has(card.caseId)) throw Error(`PRACTICE_CARD_UNKNOWN_CASE:${card.cardId}`);
    const bound = caseById.get(card.caseId);
    if (bound.episodeId !== card.episodeId || bound.eventRef !== card.eventRef) {
      throw Error(`PRACTICE_CARD_BINDING_MISMATCH:${card.cardId}`);
    }
  }

  const eventKeyByCard = new Map(cards.map((card) => [card.cardId, judgmentEventKey(card, caseById.get(card.caseId))]));
  const eventJudgmentCards = cards.filter((card) => eventKeyByCard.get(card.cardId));
  const readingCards = cards.filter((card) => !eventKeyByCard.get(card.cardId));
  const uniqueEventKeys = [...new Set(eventJudgmentCards.map((card) => eventKeyByCard.get(card.cardId)))];
  const cardsPerEvent = Object.fromEntries(uniqueEventKeys.map((key) => [
    key, eventJudgmentCards.filter((card) => eventKeyByCard.get(card.cardId) === key).length,
  ]));

  const resolvedCards = cards.filter((card) => card.label?.status === 'RESOLVED').length;
  const unknownCards = cards.length - resolvedCards;
  const missingInputCards = cards.filter((card) => card.inputState === 'MISSING' || missingInputFields(card).length).length;
  const {kept, superseded, exposure, revealMap} = resolveAnswers(answers, new Set(cardById.keys()), {
    cardsById: cardById, caseById, sessionMode, reveals,
  });
  const exposureByCard = new Map();
  for (const row of exposure) {
    if (!exposureByCard.has(row.cardId)) exposureByCard.set(row.cardId, []);
    exposureByCard.get(row.cardId).push(row);
  }
  const answerMeta = new Map();
  for (const row of kept) {
    const key = `${row.respondentType}::${row.cardId}`;
    if (!answerMeta.has(key)) answerMeta.set(key, []);
    answerMeta.get(key).push(row);
  }
  const fusionResult = scoreFusionAttempts(fusionAttempts, cards, cardById, caseById, {revealMap, eventPrimaries});
  const arms = [...new Set(kept.map((answer) => armIdFor(answer.respondentType, answer.effectiveAttemptType)))].sort();
  const baseCounts = {
    cases: cases.length, cards: cards.length, resolvedCards, unknownCards,
    answers: answers.length, acceptedAnswers: kept.length, supersededAnswers: superseded.length,
    readingCards: readingCards.length, eventJudgmentCards: eventJudgmentCards.length,
    uniqueEvents: uniqueEventKeys.length, cardsPerEvent, missingInputCards,
  };
  if (!arms.length) {
    return {
      schemaVersion: PRACTICE_SCORE_SCHEMA,
      scoringRevision: PRACTICE_SCORE_REVISION,
      status: 'NO_ANSWERS',
      sessionId,
      packId,
      sessionMode,
      counts: baseCounts,
      arms: {},
      byRespondent: {},
      byMode: {},
      byCase: {},
      byDimension: {},
      independence: {
        sampleUnit: 'EVENT',
        uniqueEvents: uniqueEventKeys.length,
        eventJudgmentCards: eventJudgmentCards.length,
        cardsPerEvent,
        note: '同一 eventRef + target + deadline 的多法判断只算一个事件单位。',
      },
      fusion: fusionResult,
      firstVsReview: {},
      exposure,
      superseded,
    };
  }
  for (const armId of arms) {
    const [respondentType, attemptType] = armId.split(':');
    ARM_META.set(armId, {respondentType, attemptType});
  }

  const protocol = {
    schemaVersion: 'WOX_UnifiedScoringProtocol_v1',
    protocolId: `PRACTICE:${packId}`,
    sampleUnit: 'CASE',
    seed,
    resamples,
    tasks: cards.map(taskFromCard),
    arms: arms.map((armId) => ({
      armId,
      kind: armId.startsWith('HUMAN:') ? 'HUMAN' : 'REFERENCE',
      requiresNativeBasis: false,
      label: armId,
    })),
  };
  const labels = cards.map(practiceLabel);
  const armRuns = kept.map((answer) => {
    const missing = answer.missingInputs ?? [];
    const forcedMissing = answer.status === 'ANSWERED' && missing.length > 0;
    return {
      armId: armIdFor(answer.respondentType, answer.effectiveAttemptType),
      caseId: answer.caseId,
      taskId: answer.cardId,
      status: forcedMissing ? STATUS_MAP.NEEDS_INPUT : STATUS_MAP[answer.status],
      value: forcedMissing ? null : (answer.value ?? null),
      nativeRuleBasis: false,
      ruleRef: null,
      rawPointer: null,
      sourceRef: `practice:${sessionId}`,
      issuedAtUtc: isIso(answer.submittedAtUtc) ? new Date(answer.submittedAtUtc).toISOString() : undefined,
      probability: null,
      respondentId: answer.respondentId ?? null,
    };
  });
  const scopedCases = cases.map((row) => ({...row, questionType: `PRACTICE_CASE:${row.caseId}`}));
  const scorecard = scoreEvaluation({protocol, cases: scopedCases, labels, armRuns, seed, resamples});

  const byArm = Object.fromEntries(arms.map((armId) => {
    const summary = armSummary(armId, scorecard.arms[armId]);
    summary.perCard = perCardResults(scorecard.arms[armId], cards, armId, exposureByCard, answerMeta);
    summary.missingInputCards = summary.perCard.filter((row) => row.state === 'MISSING_INPUT').length;
    summary.unresolvedCards = summary.perCard.filter((row) => row.state === 'UNRESOLVED').length;
    summary.notRunCards = summary.perCard.filter((row) => row.state === 'NOT_RUN').length;
    return [armId, summary];
  }));
  const byMode = {};
  const byCase = {};
  for (const armId of arms) {
    const arm = scorecard.arms[armId];
    byMode[`${armId}`] = groupSummary(groupRows(arm, cardById, (card) => card.mode));
    byCase[`${armId}`] = groupSummary(groupRows(arm, cardById, (card) => card.caseId));
  }
  const byRespondent = {};
  for (const [armId, row] of Object.entries(byArm)) {
    if (!byRespondent[row.respondentType]) byRespondent[row.respondentType] = {};
    byRespondent[row.respondentType][row.attemptType] = row;
  }

  const byDimension = {};
  for (const armId of arms) {
    const rows = byArm[armId].perCard.filter((row) => row.attemptType !== null || row.state === 'MISSING_INPUT');
    const isJudgment = (row) => Boolean(eventKeyByCard.get(row.cardId));
    const eventRows = rows.filter((row) => isJudgment(row));
    const armAttemptType = byArm[armId].attemptType;
    const armFusionRows = fusionResult.attempts.filter((row) => row.effectiveAttemptType === armAttemptType);
    const [respondentType] = armId.split(':');
    const answersByCard = new Map();
    for (const answer of kept) {
      if (answer.respondentType !== respondentType) continue;
      if (!answersByCard.has(answer.cardId)) answersByCard.set(answer.cardId, []);
      answersByCard.get(answer.cardId).push(answer);
    }
    byDimension[armId] = {
      reading: summarizePerCard(rows.filter((row) => !isJudgment(row))),
      eventJudgment: eventLevel(eventRows, (row) => eventKeyByCard.get(row.cardId),
        {fusionRows: armFusionRows, eventPrimaries, answersByCard, cardById}),
      hintAssisted: summarizePerCard(rows.filter((row) => row.hintAssisted)),
      firstIndependent: summarizePerCard(rows.filter((row) => row.attemptType === 'FIRST' && !row.hintAssisted)),
      review: summarizePerCard(rows.filter((row) => row.attemptType === 'REVIEW')),
    };
  }

  const disagreement = Object.fromEntries(Object.entries(byDimension).map(([armId, dimension]) => {
    const unitRows = dimension.eventJudgment.units;
    return [armId, {
      units: unitRows.length,
      multiMethodUnits: dimension.eventJudgment.multiMethodUnits,
      methodDisagreements: dimension.eventJudgment.methodDisagreements,
      events: unitRows.filter((unit) => unit.methods.length > 1).map((unit) => ({
        eventKey: unit.eventKey,
        predictions: unit.methodPredictions,
        disagreement: unit.methodDisagreement,
      })),
    }];
  }));

  const firstVsReview = {};
  for (const respondentType of ['HUMAN', 'MACHINE']) {
    const first = byRespondent[respondentType]?.FIRST;
    const review = byRespondent[respondentType]?.REVIEW;
    firstVsReview[respondentType] = {
      bothPresent: Boolean(first && review),
      first: first ?? null,
      review: review ?? null,
      deltaCorrectPerResolved: first && review && first.correctPerResolved !== null
        && review.correctPerResolved !== null
        ? Number((review.correctPerResolved - first.correctPerResolved).toFixed(6)) : null,
      deltaCoverage: first && review && first.coverage !== null && review.coverage !== null
        ? Number((review.coverage - first.coverage).toFixed(6)) : null,
    };
  }

  return {
    schemaVersion: PRACTICE_SCORE_SCHEMA,
    scoringRevision: PRACTICE_SCORE_REVISION,
    status: scorecard.integrity.ok ? 'SCORED' : 'INTEGRITY_ERRORS',
    sessionId,
    packId,
    sessionMode,
    generatedAtUtc,
    counts: {...baseCounts, hintAssistedAnswers: kept.filter((row) => row.hintAssisted).length,
      reviewAnswers: kept.filter((row) => row.effectiveAttemptType === 'REVIEW').length,
      fusionAttempts: fusionAttempts.length},
    ledger: scorecard.ledger,
    integrity: scorecard.integrity,
    byArm,
    byRespondent,
    byMode,
    byCase,
    byDimension,
    disagreement,
    independence: {
      sampleUnit: 'EVENT',
      uniqueEvents: uniqueEventKeys.length,
      eventJudgmentCards: eventJudgmentCards.length,
      cardsPerEvent,
      note: '同一 eventRef + target + deadline 的多法判断只算一个事件单位；单法明细保留但不增加独立样本。',
    },
    fusion: fusionResult,
    firstVsReview,
    exposure,
    superseded,
    ...(includeRawScorecard ? {scorecard} : {}),
  };
}
