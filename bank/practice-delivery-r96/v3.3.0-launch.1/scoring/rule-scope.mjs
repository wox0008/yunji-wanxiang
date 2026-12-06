// Every native rule must state what it can answer, what it cannot answer, and
// which conditions must hold. A claim outside that scope is an overreach, not
// a stronger reading.
export const RULE_SCOPE_SCHEMA = 'WOX_RuleScope_v1';
export const SOURCE_CLASSES = ['ANCIENT_SOURCE', 'DERIVATION', 'VERIFICATION', 'DOUBT'];
export const REPAYMENT_OUTPUTS = ['FULL_REPAYMENT', 'PARTIAL_REPAYMENT', 'NO_REPAYMENT'];

export function validateRuleScope(registry) {
  const errors = [];
  if (registry?.schemaVersion !== RULE_SCOPE_SCHEMA) errors.push('RULE_SCOPE_SCHEMA_INVALID');
  const vocabulary = registry?.scopeVocabulary ?? {};
  const answersAllowed = new Set(vocabulary.answers ?? []);
  const cannotAllowed = new Set(vocabulary.cannotAnswer ?? []);
  const outputsAllowed = new Set(vocabulary.allowedOutputs ?? []);
  const seen = new Set();
  for (const [index, rule] of (registry?.rules ?? []).entries()) {
    const at = `rules[${index}]`;
    if (!rule?.ruleId) errors.push(`${at}:RULE_ID_REQUIRED`);
    else if (seen.has(rule.ruleId)) errors.push(`${at}:DUPLICATE_RULE_ID:${rule.ruleId}`);
    seen.add(rule?.ruleId);
    if (!SOURCE_CLASSES.includes(rule?.sourceClass)) errors.push(`${at}:SOURCE_CLASS_INVALID`);
    if (!Array.isArray(rule?.answers)) errors.push(`${at}:ANSWERS_REQUIRED`);
    if (!Array.isArray(rule?.cannotAnswer) || rule.cannotAnswer.length === 0) {
      errors.push(`${at}:CANNOT_ANSWER_REQUIRED`);
    }
    if (!Array.isArray(rule?.requiredConditions) || rule.requiredConditions.length === 0) {
      errors.push(`${at}:REQUIRED_CONDITIONS_REQUIRED`);
    }
    if (!Array.isArray(rule?.exclusionConditions) || rule.exclusionConditions.length === 0) {
      errors.push(`${at}:EXCLUSION_CONDITIONS_REQUIRED`);
    }
    for (const answer of rule?.answers ?? []) {
      if (!answersAllowed.has(answer)) errors.push(`${at}:UNKNOWN_ANSWER_SCOPE:${answer}`);
    }
    for (const cannot of rule?.cannotAnswer ?? []) {
      if (!cannotAllowed.has(cannot)) errors.push(`${at}:UNKNOWN_CANNOT_ANSWER:${cannot}`);
    }
    for (const output of rule?.allowableOutputs ?? []) {
      if (!outputsAllowed.has(output)) errors.push(`${at}:UNKNOWN_OUTPUT:${output}`);
    }
    const receiptOutputs = (rule?.allowableOutputs ?? []).filter((output) => REPAYMENT_OUTPUTS.includes(output));
    if (receiptOutputs.length && !(rule?.answers ?? []).includes('RECEIPT_OUTCOME')) {
      errors.push(`${at}:RECEIPT_OUTPUT_WITHOUT_RECEIPT_SCOPE`);
    }
    if ((rule?.answers ?? []).includes('RECEIPT_OUTCOME') && rule?.allowableOutputs?.length === 0) {
      errors.push(`${at}:RECEIPT_SCOPE_WITHOUT_OUTPUT`);
    }
  }
  return {ok: errors.length === 0, errors, rules: seen.size};
}

export function ruleScopeIndex(registry) {
  return new Map((registry?.rules ?? []).map((rule) => [rule.ruleId, rule]));
}

export function checkClaimScope({registry, ruleId, claimedPredicate = null, claimedOutput = null}) {
  const rule = ruleScopeIndex(registry).get(ruleId);
  if (!rule) return {ok: false, errors: [`RULE_SCOPE_MISSING:${ruleId}`]};
  const errors = [];
  if (claimedPredicate && !rule.answers.includes(claimedPredicate)) {
    errors.push(`PREDICATE_NOT_IN_SCOPE:${ruleId}:${claimedPredicate}`);
  }
  if (claimedOutput && !rule.allowableOutputs.includes(claimedOutput)) {
    errors.push(`OUTPUT_NOT_ALLOWED:${ruleId}:${claimedOutput}`);
  }
  if (REPAYMENT_OUTPUTS.includes(claimedOutput) && !rule.answers.includes('RECEIPT_OUTCOME')) {
    errors.push(`RECEIPT_OUTPUT_WITHOUT_RECEIPT_SCOPE:${ruleId}`);
  }
  if ((claimedPredicate === 'AMOUNT' || claimedPredicate === 'EXACT_DATE')
      && rule.cannotAnswer.includes(claimedPredicate)) {
    errors.push(`PREDICATE_EXPLICITLY_EXCLUDED:${ruleId}:${claimedPredicate}`);
  }
  return {ok: errors.length === 0, errors, rule};
}
