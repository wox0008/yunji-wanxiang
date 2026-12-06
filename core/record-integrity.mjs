// A content checksum for the original judgment. Mutable outcomes and reviews stay outside it.
export const RECORD_SEAL_VERSION=3;
const supportedVersion=v=>v===2||v===3;
const HEX=/^[0-9a-f]{64}$/;
const pick=(record,fields)=>Object.fromEntries(fields.split(' ').map(k=>[k,record[k]]));
function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered);
  if (!value || typeof value!=='object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key=>[key,ordered(value[key])]));
}
export const canonicalRecord=value=>JSON.stringify(ordered(value));
export async function hashContent(text) {
  if (!globalThis.crypto?.subtle) throw Error('当前环境无法保存内容指纹');
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
function freeBody(r) {
  const body=pick(r,'sealVersion kind caseId recordScope openCaseId openQuestionId openRole openAttempt independent seenOutcomeBeforeCast questionText questionType windowEnd castTimeUtc castTimeLocked createdAt school method methodLabel chartKind chartHash fp lu timeSettings schoolSettings dstApplied qimenInput tossRecord baziBirth ziweiBirth ziweiInput baziInput natalReference questionSnapshot caseSnapshot caseData knownAtAsk followUpsAtCast methodSeals primaryMethod fusionDifference fusionEvidence reading sealedAtUtc sealedViewDate ziweiAtSeal');
  return r.sealVersion>=3?{...body,methodSource:r.methodSource}:body;
}
function bankBody(r) {
  const batch=r.sealedBatch;
  return {...(r.sealVersion>=3?{methodSources:r.methodSources}:{}),...pick(r,'sealVersion caseId cardId caseBatchId judgmentEventKey eventKey caseIdentity eventIdentity questionIdentity chartIdentity chartIdentities informationCutoffUtc pack questionSnapshot input inputHash chartSnapshot methodCards fusionComparison synthesis answerStatus value submittedAtUtc hintUsed knownCase'),
    methodJudgments:(r.methodJudgments||[]).filter(m=>!m.postReveal),
    sealedBatch:batch&&{...batch,answers:(batch.answers||[]).map(({labelSnapshot,...a})=>a),
      fusionAttempts:(batch.fusionAttempts||[]).map(({labelSnapshot,...a})=>a)}};
}
export async function sealFreeOriginal(record,{version=RECORD_SEAL_VERSION}={}) {
  const r={...record,sealVersion:version};
  const chartHash=r.chart ? await hashContent(canonicalRecord(r.chart)) : null;
  return {sealVersion:r.sealVersion,chartHash,sealHash:await hashContent(canonicalRecord(freeBody({...r,chartHash})))};
}
export function sameFreeJudgment(a,b) {
  return a.kind==='real'&&b.kind==='real'&&a.recordScope!=='OPEN_CASE'&&b.recordScope!=='OPEN_CASE'&&
    !a.importedAsDuplicate&&!b.importedAsDuplicate&&a.id===b.id&&
    (a.groupId||a.id)===(b.groupId||b.id)&&supportedVersion(a.sealVersion)&&a.sealVersion===b.sealVersion&&
    !!a.sealHash&&a.sealHash===b.sealHash&&canonicalRecord(freeBody(a))===canonicalRecord(freeBody(b))&&
    canonicalRecord(a.chart)===canonicalRecord(b.chart);
}
export async function sealBankOriginal(record,{version=RECORD_SEAL_VERSION}={}) {
  const r={...record,sealVersion:version};
  return {sealVersion:r.sealVersion,sealHash:await hashContent(canonicalRecord(bankBody(r)))};
}
function legacyFreeBodies(r) {
  const base=pick(r,'caseId school method chartHash reading sealedAtUtc');
  const view={...base,sealedViewDate:r.sealedViewDate??null};
  const known={...(r.knownAtAsk?{knownAtAsk:r.knownAtAsk}:{}),...(r.followUpsAtCast?{followUpsAtCast:r.followUpsAtCast}:{})};
  const open={questionSnapshot:r.questionSnapshot||null,natalReference:r.natalReference||null,birth:r.baziBirth||r.ziweiBirth||null};
  return [{...view,...known,...open},{...view,...open},view,{...base,...open},base];
}
function legacyManualBody(r) {
  const base=pick(r,'id kind caseId recordScope openCaseId openQuestionId openRole groupId questionSnapshot caseSnapshot questionText questionType windowEnd createdAt castTimeUtc castTimeLocked school status independent openAttempt sealedAtUtc reading primaryMethod methodSeals fusionDifference fusionEvidence');
  return {...base,id:r.importedAsDuplicate?r.id.split('-IMP-')[0]:r.id,groupId:r.openQuestionId,status:'waiting'};
}
export async function verifyFreeSeal(r) {
  if(r.sealVersion===2&&r.methodSource!=null)return 'MISMATCH';
  if (r.sealVersion!=null) {
    if (!supportedVersion(r.sealVersion)||!r.sealedAtUtc||!r.reading||!HEX.test(r.sealHash||'')) return 'MISMATCH';
    const expected=await sealFreeOriginal(r,{version:r.sealVersion});
    return expected.chartHash===r.chartHash&&expected.sealHash===r.sealHash?'VERIFIED':'MISMATCH';
  }
  if (!r.sealHash) return r.sealedAtUtc?'LEGACY_UNVERIFIED':'DRAFT';
  if (!r.sealedAtUtc||!HEX.test(r.sealHash)) return 'MISMATCH';
  if (r.chart) {
    if (!HEX.test(r.chartHash||'')||await hashContent(JSON.stringify(r.chart))!==r.chartHash) return 'MISMATCH';
    for (const body of legacyFreeBodies(r)) if (await hashContent(JSON.stringify(body))===r.sealHash) return 'LEGACY_PARTIAL';
    return 'MISMATCH';
  }
  if (r.recordScope==='OPEN_CASE'&&['BASELINE','FUSION'].includes(r.openRole)&&
      await hashContent(JSON.stringify(legacyManualBody(r)))===r.sealHash) return 'LEGACY_PARTIAL';
  return 'MISMATCH';
}
const revealFields='labelAtReveal outcomeEvidence referenceAtReveal explanation revision score attemptType postReveal exposure exposureReason exposedByCardId';
function revealBody(r,atUtc) {
  return {atUtc,sealHash:r.sealHash,...pick(r,revealFields),answerLabels:r.sealedBatch?.answers?.map(a=>a.labelSnapshot),
    fusionLabels:r.sealedBatch?.fusionAttempts?.map(a=>a.labelSnapshot)};
}
export async function sealBankReveal(r,atUtc){
  return {state:'READY',atUtc,hash:await hashContent(canonicalRecord(revealBody(r,atUtc)))};
}
export async function verifyBankSeal(r) {
  if(r.sealVersion===2&&r.methodSources!=null)return 'MISMATCH';
  if (r.sealVersion==null&&!r.sealHash) return 'LEGACY_UNVERIFIED';
  if (!supportedVersion(r.sealVersion)||!r.sealedBatch?.sealedAtUtc||!HEX.test(r.sealHash||'')||
      !Array.isArray(r.sealedBatch.answers)||!Array.isArray(r.sealedBatch.fusionAttempts)||
      [...r.sealedBatch.answers,...r.sealedBatch.fusionAttempts].some(entry=>!entry||typeof entry!=='object')||
      (r.methodJudgments!=null&&(!Array.isArray(r.methodJudgments)||r.methodJudgments.some(m=>!m||typeof m!=='object')))) return 'MISMATCH';
  if ((await sealBankOriginal(r,{version:r.sealVersion})).sealHash!==r.sealHash)return 'MISMATCH';
  const state=bankRevealState(r);
  if (state==='INVALID') return 'MISMATCH';
  if (state==='READY' && (await sealBankReveal(r,r.answerReveal.atUtc)).hash!==r.answerReveal.hash) return 'MISMATCH';
  return 'VERIFIED';
}

export function bankRevealState(r) {
  if (!r || r.sealVersion==null && !r.sealHash) return 'LEGACY';
  const {answers,fusionAttempts}=r.sealedBatch||{};
  if(!supportedVersion(r.sealVersion)||!Array.isArray(answers)||!Array.isArray(fusionAttempts))return 'INVALID';
  const marker=r.answerReveal;
  if (marker?.state==='READY' && Number.isFinite(Date.parse(marker.atUtc)) && HEX.test(marker.hash||'') &&
      typeof r.score?.state==='string' && r.score.state!=='PENDING_REVEAL') return 'READY';
  if (marker?.state==='PENDING' && marker.atUtc==null && marker.hash==null &&
      r.score?.state==='PENDING_REVEAL' && Object.keys(r.score).length===1 &&
      ['labelAtReveal','outcomeEvidence','referenceAtReveal','explanation','revision'].every(key=>r[key]==null) &&
      [...answers,...fusionAttempts].every(a=>a?.labelSnapshot==null)) return 'PENDING';
  return 'INVALID';
}

function recordLink(records,id,matches) {
  if (typeof id!=='string'||!id) return null;
  const exact=records.find(row=>row.recordId===id);
  if (exact&&matches(exact)) return exact;
  // Older merges left the original id in the index. Recover only an unambiguous original.
  const copies=records.filter(row=>row.recordId?.startsWith(id+'-IMP-')&&matches(row));
  return copies.length===1?copies[0]:null;
}
export function bankRecordForDraft(draft,records) {
  return recordLink(records,draft.submittedRecordId,row=>row.cardId===draft.cardId &&
    (row.caseBatchId||null)===(draft.caseBatchId||null) &&
    (!draft.packId||row.pack?.packId===draft.packId) &&
    (!draft.packVersion||row.pack?.version===draft.packVersion||row.originPackVersion===draft.packVersion) &&
    (!draft.batchSealedAtUtc||row.sealedBatch?.sealedAtUtc===draft.batchSealedAtUtc));
}
export const bankBatchSourceId=batch=>batch?.importedFromBatchId||batch?.batchId;
export function bankBatchRecords(batch,records) {
  const ids=batch?.recordIds, selected=batch?.selectedCardIds;
  if (batch?.status!=='SEALED'||!Array.isArray(ids)||!ids.length||!Array.isArray(selected)||
      ids.length!==selected.length||new Set(ids).size!==ids.length) return null;
  const cards=new Set(selected);
  const sourceId=bankBatchSourceId(batch);
  const rows=ids.map(id=>recordLink(records,id,r=>r.caseBatchId===sourceId && r.caseId===batch.caseId &&
    r.pack?.packId===batch.packId && r.pack?.version===batch.packVersion && cards.has(r.cardId) &&
    r.sealedBatch?.batchId===sourceId && r.sealedBatch?.sealedAtUtc===batch.sealedAtUtc));
  return rows.every(Boolean)&&new Set(rows.map(r=>r.cardId)).size===cards.size&&cards.size===rows.length?rows:null;
}
export async function verifyBookSeals(data) {
  for (const r of data.records||[]) if (await verifyFreeSeal(r)==='MISMATCH') throw Error(`原断 ${r.id} 的内容指纹不匹配，未导入`);
  for (const r of data.bankRecords||[]) if (await verifyBankSeal(r)==='MISMATCH') throw Error(`题库原断 ${r.recordId} 的内容指纹不匹配，未导入`);
}
export function sealScopeLabel(r) {
  return supportedVersion(r.sealVersion)?'题意、盘面与原断均纳入内容指纹':r.sealHash?'旧版指纹 · 未完整覆盖题意、期限与查盘口径':'旧版记录 · 无内容指纹';
}
export function mergeBankReview(existing,incoming,mode) {
  if (canonicalRecord(existing)===canonicalRecord(incoming)) return {kind:'SKIP'};
  const appendNotes=()=>{
    const methods=existing.methodJudgments||[];
    const seen=new Set(methods.map(canonicalRecord));
    const additions=(incoming.methodJudgments||[]).filter(note=>{
      const key=canonicalRecord(note);
      if(!note.postReveal||seen.has(key))return false;
      seen.add(key);
      return true;
    });
    return [...methods,...additions];
  };
  const sameSeal=!!existing.sealHash&&existing.sealHash===incoming.sealHash&&supportedVersion(existing.sealVersion)&&existing.sealVersion===incoming.sealVersion&&
    canonicalRecord(bankBody(existing))===canonicalRecord(bankBody(incoming));
  if(sameSeal&&existing.answerReveal?.state==='READY'&&incoming.answerReveal?.state==='PENDING')return {kind:'SKIP'};
  if(sameSeal&&existing.answerReveal?.state==='PENDING'&&incoming.answerReveal?.state==='READY'){
    return {kind:'REVIEW',patch:{...pick(incoming,revealFields),answerReveal:incoming.answerReveal,sealedBatch:incoming.sealedBatch,
      methodJudgments:appendNotes(),...(mode==='import'?{review:incoming.review,reviewedAt:incoming.reviewedAt}:{})}};
  }
  const {review:_review,reviewedAt:_reviewedAt,methodJudgments:_methods,...a}=existing;
  const {review:_reviewIn,reviewedAt:_reviewedIn,methodJudgments:_methodsIn,...b}=incoming;
  const eq=canonicalRecord;
  const originals=r=>(r.methodJudgments||[]).filter(m=>!m.postReveal);
  if (eq(a)===eq(b)&&eq(originals(existing))===eq(originals(incoming))) {
    const patch={methodJudgments:appendNotes()};
    if (mode==='import') {patch.review=incoming.review;patch.reviewedAt=incoming.reviewedAt;}
    return eq(existing)===eq({...existing,...patch})?{kind:'SKIP'}:{kind:'REVIEW',patch};
  }
  return {kind:mode==='keep'?'SKIP':'COPY',conflict:true};
}
