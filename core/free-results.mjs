const isFreeReal=r=>r.kind==='real'&&r.recordScope!=='OPEN_CASE';
export function freeQuestionKey(r) {
  if (!isFreeReal(r)) return JSON.stringify(['historical',r.caseId||r.id]);
  return JSON.stringify(['real',r.groupId||r.id,r.caseId,r.questionType,r.questionText,r.windowEnd]);
}
const isTruth=t=>['YES','NO','UNRESOLVED'].includes(t);
const outcomeTime=o=>Number.isFinite(Date.parse(o.recordedAtUtc))?Date.parse(o.recordedAtUtc):-Infinity;
function outcomesOf(r) {
  const history=(r.resolutionHistory||[]).filter(x=>isTruth(x?.truth)&&
    (Number.isFinite(Date.parse(x.recordedAtUtc))||x.scope==='LEGACY'&&x.recordedAtUtc===null));
  if(history.length)return history;
  return isTruth(r.truth)?[{truth:r.truth,date:r.truthDate||null,time:r.truthTime||null,
    source:r.truthSource?.ref||null,recordedAtUtc:null,scope:'LEGACY'}]:[];
}
function conflicts(a,b) {
  return a.truth!==b.truth || (a.truth==='YES'&&((a.date&&b.date&&a.date!==b.date)||(a.time&&b.time&&a.time!==b.time)));
}
function latest(outcomes) {
  const at=outcomes.reduce((latest,o)=>Math.max(latest,outcomeTime(o)),-Infinity);
  return outcomes.filter(o=>outcomeTime(o)===at);
}
function morePrecise(a,b) {
  return Number(!!b.date)-Number(!!a.date)||Number(!!b.time)-Number(!!a.time);
}
function combinedOutcome(rows) {
  const histories=rows.map(outcomesOf);
  const outcomes=histories.flat();
  if (!outcomes.length) return null;
  const shared=latest(outcomes.filter(o=>o.scope==='QUESTION'));
  const relevant=shared.length?outcomes.filter(o=>outcomeTime(o)>=outcomeTime(shared[0])):histories.flatMap(latest);
  const decisive=relevant.filter(o=>o.truth!=='UNRESOLVED');
  const disagreement=items=>items.some(a=>items.some(b=>conflicts(a,b)));
  if(disagreement(decisive)||disagreement(shared))return {conflict:true};
  return {outcome:shared.sort(morePrecise)[0]||decisive.sort(morePrecise)[0]||relevant[0]};
}
function outcomeFields(result) {
  if(result.conflict)return {status:'waiting',truth:'UNRESOLVED',truthDate:null,truthTime:null,truthSource:null};
  const o=result.outcome;
  return {status:o.truth==='UNRESOLVED'?'waiting':'done',truth:o.truth,truthDate:o.date||null,truthTime:o.time||null,
    truthSource:{type:'SELF_REPORTED',ref:o.source||'未决'}};
}
export function mergeQuestionOutcomes(existing,incoming) {
  const key=o=>JSON.stringify([o.truth,o.date||null,o.time||null,o.source||null,outcomeTime(o),o.scope||null]);
  const history=outcomesOf(existing);
  const seen=new Set(history.map(key));
  const additions=outcomesOf(incoming).filter(o=>{
    const k=key(o);
    if(seen.has(k))return false;
    seen.add(k);
    return true;
  });
  if(!additions.length)return;
  existing.resolutionHistory=[...history,...additions].sort((a,b)=>outcomeTime(a)-outcomeTime(b));
  Object.assign(existing,outcomeFields(combinedOutcome([existing])));
}
export function projectFreeResults(records) {
  const groups=new Map();
  for(const r of records) {
    if(!isFreeReal(r)||!r.sealedAtUtc||r.importedAsDuplicate)continue;
    const key=freeQuestionKey(r);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(r);
  }
  const byKey=new Map([...groups].map(([key,rows])=>[key,combinedOutcome(rows)]));
  return records.map(r=>{
    if(!isFreeReal(r)||!r.sealedAtUtc||r.importedAsDuplicate)return r;
    const result=byKey.get(freeQuestionKey(r));
    if(!result)return r;
    return {...r,...outcomeFields(result),...(result.conflict?{settlementConflict:true}:{})};
  });
}
export function recordQuestionOutcome(r,{truth,date,time,source,recordedAtUtc}) {
  r.resolutionHistory??=[];
  r.resolutionHistory.push({truth,date,...(time?{time}:{}),source,recordedAtUtc,scope:'QUESTION'});
  Object.assign(r,{truth,truthDate:date,truthTime:time,truthSource:{type:'SELF_REPORTED',ref:source||'未决'},status:truth==='UNRESOLVED'?'waiting':'done'});
  delete r.settleDraft;
}
