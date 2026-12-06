// Unified scorer entry: one ledger, one metric vocabulary, three separate
// outputs (source fidelity, real-world performance, fusion increment).
import {buildLedger, SCORECARD_SCHEMA} from './unified-scorer-model.mjs';
import {buildTransitions, pairedEpisodeBootstrap, scoreArm} from './unified-scorer-metrics.mjs';

export {SCORING_PROTOCOL_SCHEMA, SCORECARD_SCHEMA} from './unified-scorer-model.mjs';
export {classifyRecord, buildTransitions, pairedEpisodeBootstrap} from './unified-scorer-metrics.mjs';

const round = (value, digits = 6) => (Number.isFinite(value) ? Number(value.toFixed(digits)) : null);

function metricValue(arm, layer, metric) {
  if (!arm.executed || !arm.byLayer) return null;
  const bucket = layer === 'ALL' ? arm.overall : arm.byLayer[layer];
  if (!bucket) return null;
  if (metric === 'MAE') return bucket.numeric?.mae ?? null;
  if (metric === 'TIMING_HIT_RATE') return bucket.timing?.hitRate ?? null;
  return bucket.correctPerEligible;
}

function metricDirection(metric) {
  return metric === 'MAE' ? 'LOWER_IS_BETTER' : 'HIGHER_IS_BETTER';
}

function compareArms({spec, armScores, ledger, seed, resamples}) {
  const base = armScores[spec.baseArm];
  const candidate = armScores[spec.candidateArm];
  if (!base || !candidate) throw Error(`COMPARISON_ARM_UNKNOWN:${spec.comparisonId}`);
  const layers = spec.layer ? [spec.layer]
    : [...new Set([...base.rows, ...candidate.rows].map((row) => row.layer))].sort();
  const executed = base.executed && candidate.executed;
  const byLayer = {};
  for (const layer of layers) {
    const baseRows = base.rows.filter((row) => row.layer === layer);
    const candidateRows = candidate.rows.filter((row) => row.layer === layer);
    const transitions = executed ? buildTransitions(baseRows, candidateRows, layer) : null;
    const confidence = executed
      ? pairedEpisodeBootstrap({baseRows, candidateRows, seed, resamples})
      : {episodes: 0, resamples: 0, delta: null, ciLow: null, ciHigh: null, note: 'ARM_NOT_EXECUTED'};
    const baseBucket = base.byLayer?.[layer] ?? null;
    const candidateBucket = candidate.byLayer?.[layer] ?? null;
    byLayer[layer] = {
      status: executed ? 'COMPUTED' : 'ARM_NOT_EXECUTED',
      base: baseBucket,
      candidate: candidateBucket,
      deltaCorrectPerEligible: baseBucket && candidateBucket && baseBucket.correctPerEligible !== null
        && candidateBucket.correctPerEligible !== null
        ? round(candidateBucket.correctPerEligible - baseBucket.correctPerEligible) : null,
      transitions,
      pairedEpisodeCI: confidence,
    };
  }
  return {comparisonId: spec.comparisonId, baseArm: spec.baseArm, candidateArm: spec.candidateArm, byLayer};
}

function evaluateAblation({spec, armScores}) {
  const arms = spec.arms ?? {};
  const layer = spec.layer ?? null;
  const metric = spec.metric ?? 'CORRECT_RATE';
  const values = {};
  for (const key of ['E', 'EC', 'EW', 'ECW']) {
    const armId = arms[key];
    const arm = armId ? armScores[armId] : null;
    values[key] = {
      armId: armId ?? null,
      executed: Boolean(arm?.executed),
      value: arm ? metricValue(arm, layer, metric) : null,
    };
  }
  const value = (key) => values[key].value;
  const complete = Boolean(layer) && ['E', 'EC', 'EW', 'ECW'].every((key) => value(key) !== null);
  const increments = complete ? {
    cnAlone: round(value('EC') - value('E')),
    cnConditional: round(value('ECW') - value('EW')),
    westernAlone: round(value('EW') - value('E')),
    westernConditional: round(value('ECW') - value('EC')),
    interaction: round(value('ECW') - value('EC') - value('EW') + value('E')),
  } : null;
  return {
    ablationId: spec.ablationId,
    layer,
    metric,
    direction: metricDirection(metric),
    arms: values,
    increments,
    status: complete ? 'COMPUTED' : 'INCOMPLETE',
    note: complete ? null
      : !layer ? 'ABLATION_LAYER_REQUIRED: cross-layer totals are not a score.'
        : 'A required arm is missing or was not executed; increments stay null.',
  };
}

function summarizeExcluded(scores) {
  const out = {};
  for (const [armId, score] of Object.entries(scores)) {
    const reasons = {};
    for (const row of score.excluded) reasons[row.reason] = (reasons[row.reason] ?? 0) + 1;
    out[armId] = reasons;
  }
  return out;
}

function summarizeFidelity(scores) {
  const out = {};
  for (const [armId, score] of Object.entries(scores)) {
    out[armId] = {
      chartPremiseRows: score.fidelityRows.length,
      chartPremise: score.fidelityRows.map((row) => ({recordId: row.recordId, ruleRef: row.ruleRef})),
      unresolvedPerformanceRows: score.rows.filter((row) => row.state === 'UNSCORED').length,
    };
  }
  return out;
}

export function scoreEvaluation({
  protocol,
  cases = [],
  labels = [],
  armRuns = [],
  sourceRegistry = null,
  seed = protocol?.seed ?? 20261105,
  resamples = protocol?.resamples ?? 2000,
}) {
  const ledger = buildLedger({protocol, cases, labels, armRuns, sourceRegistry});
  const armScores = {};
  for (const arm of protocol.arms) armScores[arm.armId] = scoreArm({ledger, armId: arm.armId});

  const comparisons = (protocol.comparisons ?? []).map((spec) =>
    compareArms({spec, armScores, ledger, seed, resamples}));
  const ablations = (protocol.ablations ?? []).map((spec) => evaluateAblation({spec, armScores}));

  const scorecard = {
    schemaVersion: SCORECARD_SCHEMA,
    protocolId: protocol.protocolId,
    generatedAtUtc: new Date().toISOString(),
    seed,
    sampleUnit: ledger.sampleUnit,
    status: ledger.integrity.ok ? 'SCORED' : 'INTEGRITY_ERRORS',
    ledger: ledger.counts,
    integrity: {
      ok: ledger.integrity.ok,
      errors: ledger.integrity.errors,
      warnings: ledger.integrity.warnings,
      checkedRuleRefs: ledger.integrity.checkedRuleRefs,
      checkedSourceRefs: ledger.integrity.checkedSourceRefs,
    },
    arms: Object.fromEntries(Object.entries(armScores).map(([armId, score]) => [armId, {
      label: score.label,
      kind: score.kind,
      executed: score.executed,
      overall: score.overall,
      overallLayer: score.overallLayer,
      byLayer: score.byLayer,
      byTask: score.byTask,
      byCohort: score.byCohort,
      excluded: summarizeExcluded({[armId]: score})[armId],
      heldOut: score.heldOut,
      fidelityRows: score.fidelityRows,
      rows: score.rows,
    }])),
    fidelity: summarizeFidelity(armScores),
    comparisons,
    ablations,
    claimBoundary: {
      probabilityGenerated: false,
      voting: false,
      weighting: false,
      crossLayerAggregateScore: false,
      nativeClaimsScoredOnlyWithRuleBasis: true,
      note: '各层分别评价；未交付保留在分母并记录原因；经典叙例与工程案例不得进入现实准确率分母。',
    },
  };
  return scorecard;
}

function fmt(value) {
  if (value === null || value === undefined) return '—';
  return String(value);
}

function pct(value) {
  return value === null || value === undefined ? '—' : `${(value * 100).toFixed(2)}%`;
}

export function renderMarkdown(scorecard) {
  const lines = [];
  lines.push('# 统一评分卡');
  lines.push('');
  lines.push(`协议：\`${scorecard.protocolId}\`；样本单位：${scorecard.sampleUnit}；状态：${scorecard.status}`);
  lines.push('');
  lines.push('## 账本');
  lines.push('');
  lines.push(`| 案例 | 事件 | 任务 | 记录 | 已裁定 | 标签未知 | 运行 |`);
  lines.push('|---|---|---|---|---|---|---|');
  const l = scorecard.ledger;
  lines.push(`| ${l.cases} | ${l.episodes} | ${l.tasks} | ${l.records} | ${l.resolvedRecords} | ${l.labelUnknownRecords} | ${l.runs} |`);
  lines.push('');
  lines.push('## 分层表现');
  lines.push('');
  lines.push('| 臂 | 层 | N | 正确 | 错误 | 未交付 | 覆盖率 | 全分母正确产出 | 已答准确率 |');
  lines.push('|---|---|---|---|---|---|---|---|---|');
  for (const [armId, arm] of Object.entries(scorecard.arms)) {
    if (!arm.executed || !arm.byLayer) {
      lines.push(`| ${armId} | ALL | — | — | — | — | — | — | 未执行 |`);
      continue;
    }
    for (const [layer, bucket] of Object.entries(arm.byLayer)) {
      lines.push(`| ${armId} | ${layer} | ${fmt(bucket.n)} | ${fmt(bucket.c)} | ${fmt(bucket.w)} | ${fmt(bucket.u)} | ${pct(bucket.coverage)} | ${pct(bucket.correctPerEligible)} | ${pct(bucket.correctPerIssued)} |`);
    }
  }
  lines.push('');
  lines.push('## 按 cohort');
  lines.push('');
  lines.push('| 臂 | cohort | N | 正确 | 错误 | 未交付 | 覆盖率 | 全分母正确产出 | 已答准确率 |');
  lines.push('|---|---|---|---|---|---|---|---|---|');
  for (const [armId, arm] of Object.entries(scorecard.arms)) {
    if (!arm.executed || !arm.byCohort) continue;
    for (const [cohort, bucket] of Object.entries(arm.byCohort)) {
      lines.push(`| ${armId} | ${cohort} | ${fmt(bucket.n)} | ${fmt(bucket.c)} | ${fmt(bucket.w)} | ${fmt(bucket.u)} | ${pct(bucket.coverage)} | ${pct(bucket.correctPerEligible)} | ${pct(bucket.correctPerIssued)} |`);
    }
  }
  lines.push('');
  if (scorecard.comparisons.length) {
    lines.push('## 同题配对');
    lines.push('');
    for (const comparison of scorecard.comparisons) {
      lines.push(`### ${comparison.comparisonId}：${comparison.baseArm} → ${comparison.candidateArm}`);
      lines.push('');
      for (const [layer, row] of Object.entries(comparison.byLayer)) {
        if (!row.transitions) {
          lines.push(`- ${layer}：${row.status}；不作转移或区间比较。`);
          continue;
        }
        const t = row.transitions;
        const warning = row.pairedEpisodeCI.warning
          ? `（区间退化：${row.pairedEpisodeCI.warning}，不作显著性解释）` : '';
        lines.push(`- ${layer}：纠错 ${t.counts.FIX_WRONG}，新增答对 ${t.counts.ABSTAIN_TO_CORRECT}，改错 ${t.counts.BREAK_CORRECT}，正确变未答 ${t.counts.CORRECT_TO_ABSTAIN}；配对区间 [${fmt(row.pairedEpisodeCI.ciLow)}, ${fmt(row.pairedEpisodeCI.ciHigh)}]${warning}`);
      }
      lines.push('');
    }
  }
  if (scorecard.ablations.length) {
    lines.push('## 四臂消融');
    lines.push('');
    lines.push('| 消融 | 层 | E | EC | EW | ECW | 中国单独 | 中国条件 | 西方单独 | 西方条件 | 交互 |');
    lines.push('|---|---|---|---|---|---|---|---|---|---|---|');
    for (const row of scorecard.ablations) {
      const inc = row.increments ?? {};
      lines.push(`| ${row.ablationId} | ${row.layer} | ${fmt(row.arms.E.value)} | ${fmt(row.arms.EC.value)} | ${fmt(row.arms.EW.value)} | ${fmt(row.arms.ECW.value)} | ${fmt(inc.cnAlone)} | ${fmt(inc.cnConditional)} | ${fmt(inc.westernAlone)} | ${fmt(inc.westernConditional)} | ${fmt(inc.interaction)} |`);
    }
    lines.push('');
  }
  lines.push('## 完整性');
  lines.push('');
  lines.push(`- 结构错误：${scorecard.integrity.errors.length}`);
  lines.push(`- 警告：${scorecard.integrity.warnings.length}`);
  for (const item of scorecard.integrity.errors.slice(0, 20)) lines.push(`  - ERROR ${item.code} ${item.at ?? ''}`);
  for (const item of scorecard.integrity.warnings.slice(0, 20)) {
    const detail = item.detail?.armId ?? item.detail?.caseId
      ?? (item.detail?.runs !== undefined ? `${item.detail.runs} runs` : '');
    lines.push(`  - WARNING ${item.code} ${detail}`);
  }
  lines.push('');
  lines.push('> 各层分别解释；未交付不等于答错；不生成概率，不投票，不加权，不出跨层总分。');
  lines.push('');
  return lines.join('\n');
}
