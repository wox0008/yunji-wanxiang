import {freeQuestionKey} from './free-results.mjs';

// Prospective questions share the existing app store. These functions never infer outcomes.
export function commitState(state, save, mutate) {
  const before = structuredClone(state);
  try {
    mutate();
    if (save() !== true) throw new Error('保存失败，请导出备份后重试');
    return { ok: true };
  } catch (error) {
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, before);
    return { ok: false, error: error.message };
  }
}

export function safeSourceUrl(value) {
  try { const u = new URL(String(value || '').trim()); return ['https:', 'http:'].includes(u.protocol) ? u.href : null; }
  catch { return null; }
}
const validInstant = value => typeof value === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
export function openExposureKey(q) { return q.id+'@'+encodeURIComponent(String(q.revision)); }
export function mergeOpenExposure(local={}, incoming={}) {
  const seen={...local};
  for(const [key,at] of Object.entries(incoming||{})){
    if(!validInstant(at)||['__proto__','constructor','prototype'].includes(key))continue;
    if(!validInstant(seen[key])||Date.parse(at)<Date.parse(seen[key]))seen[key]=at;
  }
  return seen;
}
export function openExposureAt(seen,q) {
  if(!q?.id)return null;
  return [seen?.[openExposureKey(q)],seen?.[q.id]].filter(validInstant)
    .sort((a,b)=>Date.parse(a)-Date.parse(b))[0]||null;
}
export function openReadingIndependent(record,seen) {
  if(record.independent===false)return false;
  const at=openExposureAt(seen,record.questionSnapshot);
  // A later read leaves a previously saved original eligible.
  return !at || !(Date.parse(at)<Date.parse(record.sealedAtUtc));
}
export function validateQuestion(q) {
  const errors = [];
  if (!q?.id || !q.prompt || !q.revision) errors.push('题目身份不完整');
  if (!validInstant(q?.closeAtUtc) || !validInstant(q?.endAtUtc) || Date.parse(q.closeAtUtc) >= Date.parse(q.endAtUtc)) errors.push('题目期限不完整');
  if (!['BINARY', 'TIMING'].includes(q?.kind)) errors.push('题目类型不支持');
  if (!q?.sources?.length || q.sources.some(s => !safeSourceUrl(s.url))) errors.push('题目需要可追溯来源');
  if (q?.provenance?.origin !== 'ORIGINAL' || !q.provenance.author) errors.push('题目归属不完整');
  if (q?.truth != null || q?.expectedAnswer != null || q?.outcome != null) errors.push('开放题不得内置未来答案');
  return errors;
}

export function compareInvestment(input) {
  const { early, later, exit } = input;
  const positive = x => typeof x === 'number' && Number.isFinite(x) && x > 0;
  if (![early, later, exit].every(positive)) throw new Error('请填写三项大于零的实际价格');
  const es = input.earlySplit ?? 1, ls = input.laterSplit ?? 1;
  const ed = input.earlyDividend ?? 0, ld = input.laterDividend ?? 0;
  if (![es, ls].every(positive) || ![ed, ld].every(x => typeof x === 'number' && Number.isFinite(x) && x >= 0)) throw new Error('拆股倍数或现金分红无效');
  const returns = { EARLY: (exit * es + ed) / early - 1, LATER: (exit * ls + ld) / later - 1, CASH: 0 };
  const max = Math.max(...Object.values(returns));
  return { returns, winners: Object.keys(returns).filter(k => Math.abs(returns[k] - max) < 1e-10), fees: 0, currency: 'USD' };
}

export function validateResolution(q, r, now = new Date().toISOString()) {
  const errors = [];
  if (!r || !['PENDING', 'RESOLVED', 'DISPUTED'].includes(r.state)) return ['请选择验案状态'];
  if (r.questionId !== q.id || String(r.questionRevision) !== String(q.revision)) errors.push('验案与原题版本不一致');
  if (r.state === 'PENDING') return errors;
  if (r.state === 'DISPUTED') { if (!String(r.note || '').trim()) errors.push('请写下存疑原因'); return errors; }
  if (!validInstant(now) || !validInstant(r.observedAtUtc)) return [...errors,'验案时间无效'];
  if (Date.parse(r.observedAtUtc)>Date.parse(now)) errors.push('验案记录时间晚于当前时间');
  if (Date.parse(now) < Date.parse(q.endAtUtc)) errors.push('尚未到本题观察期限');
  if (!r.confirmed) errors.push('请逐项核对结案条件后确认');
  if (!r.sources?.length || r.sources.length < (q.rule?.minimumSources || 1) || r.sources.some(s => !safeSourceUrl(s))) errors.push('请补全规定来源的链接');
  const hosts=(r.sources||[]).map(s=>{try{return new URL(s).hostname.toLowerCase();}catch{return '';}});
  const matches=(host,allowed)=>host===allowed||host.endsWith('.'+allowed);
  for(const group of q.rule?.requiredHostGroups||[])if(!hosts.some(h=>group.some(a=>matches(h,a))))errors.push('缺少本题规定的官方来源');
  if (!String(r.note || '').trim()) errors.push('请记录结果及对应依据');
  if (q.rule?.type === 'PRICE_RETURN' || q.rule?.type === 'ENTRY_COMPARISON') {
    try { compareInvestment(q.rule.type==='PRICE_RETURN'?{...r.prices,later:r.prices?.early,laterSplit:r.prices?.earlySplit,laterDividend:r.prices?.earlyDividend}:r.prices); } catch (e) { errors.push(e.message); }
  } else if (!['YES', 'NO'].includes(r.truth)) errors.push('请选择已核结果');
  if (r.eventDate && (!/^\d{4}-\d{2}-\d{2}$/.test(r.eventDate) || r.eventDate > new Date(now).toISOString().slice(0,10))) errors.push('发生日期无效');
  return errors;
}

export function resultTruth(q, resolution) {
  if (resolution?.state !== 'RESOLVED' || !resolution.confirmed) return null;
  if (q.rule.type === 'PRICE_RETURN') return compareInvestment({...resolution.prices,later:resolution.prices.early,laterSplit:resolution.prices.earlySplit,laterDividend:resolution.prices.earlyDividend}).returns.EARLY > 0 ? 'YES' : 'NO';
  if (q.rule.type === 'ENTRY_COMPARISON') return compareInvestment(resolution.prices).winners;
  return resolution.truth;
}

export function eligibleFusion(records, q) {
  if (records.length < 2) return { ok: false, reason: '先保存至少两门原断' };
  if (records.some(r => !r.sealedAtUtc || !r.sealHash || r.openRole !== 'METHOD' || r.openQuestionId !== q.id || String(r.questionSnapshot?.revision) !== String(q.revision))) return { ok: false, reason: '合参须使用同题同版的已封存原断' };
  if (new Set(records.map(r => r.school)).size < 2) return { ok: false, reason: '至少选择两门不同方法' };
  return { ok: true };
}

export function scoreForecast(record, resolution, now=new Date().toISOString()) {
  const q = record.questionSnapshot;
  if (!record.sealedAtUtc || !q) return { state: 'DRAFT' };
  if (!validInstant(record.sealedAtUtc) || !validInstant(q.closeAtUtc)) return { state: 'REVIEW' };
  if (Date.parse(record.sealedAtUtc) >= Date.parse(q.closeAtUtc) || record.importedAsDuplicate || record.openAttempt === 'REVIEW') return { state: 'REVIEW' };
  if (!resolution || resolution.state === 'PENDING') return { state: 'PENDING' };
  if (resolution.state === 'DISPUTED') return { state: 'DISPUTED' };
  if (resolution.questionId !== q.id || String(resolution.questionRevision) !== String(q.revision) || !resolution.confirmed) return { state: 'PENDING' };
  // Imported manual outcomes are still validated; a stored truth flag is insufficient.
  if (validateResolution(q,resolution,now).length) return { state: 'PENDING' };
  const truth = resultTruth(q,resolution), answer = record.reading?.answer;
  if (!answer || answer === 'ABSTAIN') return { state: 'ABSTAINED', truth };
  if (Array.isArray(truth)) return { state: truth.includes(answer) ? 'TIMING_MATCH' : 'TIMING_MISS', truth };
  return { state: truth === answer ? 'CORRECT' : 'INCORRECT', truth };
}

export function latestResolution(resolutions, questionId, revision) {
  return resolutions.filter(r => r.questionId === questionId && String(r.questionRevision) === String(revision)).sort((a,b) => String(a.observedAtUtc).localeCompare(String(b.observedAtUtc)) || String(a.id).localeCompare(String(b.id))).at(-1) || null;
}

export function forecastMetrics(records, resolutions, now=new Date().toISOString(), seenAt={}) {
  const groups = new Map();
  const rows = records.filter(r => r.recordScope === 'OPEN_CASE' && r.sealedAtUtc && !r.importedAsDuplicate)
    .sort((a,b) => String(a.sealedAtUtc).localeCompare(String(b.sealedAtUtc)) || String(a.id).localeCompare(String(b.id)));
  const seen = new Set(), seals = new Set();
  for (const r of rows) {
    if (r.sealHash && seals.has(r.sealHash)) continue;
    if (r.sealHash) seals.add(r.sealHash);
    const arm = r.openRole === 'FUSION' ? '合参' : r.openRole === 'BASELINE' ? '现实判断' : r.school;
    if (!groups.has(arm)) groups.set(arm,{ arm, total:0,resolved:0,pending:0,disputed:0,correct:0,issued:0,abstained:0,revisions:0,referenced:0,tp:0,tn:0,fp:0,fn:0,timing:0,timingMatched:0 });
    const g=groups.get(arm), key=`${r.openQuestionId}|${r.questionSnapshot?.revision}|${arm}`;
    if (seen.has(key)) { g.revisions++; continue; }
    seen.add(key);
    const s=scoreForecast(r,latestResolution(resolutions,r.openQuestionId,r.questionSnapshot?.revision),now);
    if (s.state === 'REVIEW') { g.revisions++; continue; }
    if (r.openRole!=='FUSION' && !openReadingIndependent(r,seenAt)) { g.referenced++; continue; }
    g.total++;
    if (s.state === 'PENDING') { g.pending++; continue; }
    if (s.state === 'DISPUTED') { g.disputed++; continue; }
    if (r.questionSnapshot?.kind === 'TIMING') { g.timing++; if (s.state === 'TIMING_MATCH') g.timingMatched++; continue; }
    g.resolved++;
    if (s.state === 'ABSTAINED') { g.abstained++; continue; }
    if (!['CORRECT','INCORRECT'].includes(s.state)) continue;
    g.issued++; if (s.state === 'CORRECT') g.correct++;
    if (s.truth === 'YES') { if (r.reading.answer === 'YES') g.tp++; else g.fn++; }
    if (s.truth === 'NO') { if (r.reading.answer === 'NO') g.tn++; else g.fp++; }
  }
  return [...groups.values()].map(g=>({...g,accuracy:g.issued ? g.correct/g.issued:null,coverage:g.resolved ? g.issued/g.resolved:null,
    sensitivity:g.tp+g.fn ? g.tp/(g.tp+g.fn):null,specificity:g.tn+g.fp ? g.tn/(g.tn+g.fp):null}));
}

export function pairedComparisons(records,resolutions,now=new Date().toISOString(),seenAt={}) {
  const questions=new Map(),results=new Map();
  for(const r of [...records].sort((a,b)=>String(a.sealedAtUtc).localeCompare(String(b.sealedAtUtc)))) {
    if(r.recordScope!=='OPEN_CASE'||!r.sealedAtUtc||r.importedAsDuplicate||r.questionSnapshot?.kind!=='BINARY')continue;
    const q=r.questionSnapshot,key=q.id+'|'+q.revision,arm=r.openRole==='FUSION'?'合参':r.openRole==='BASELINE'?'现实判断':r.school;
    if(!questions.has(key))questions.set(key,new Map());const arms=questions.get(key);
    if(!arms.has(arm))arms.set(arm,r);
  }
  for(const arms of questions.values()) {
    const f=arms.get('合参');if(!f)continue;const q=f.questionSnapshot,resolution=latestResolution(resolutions,q.id,q.revision),sf=scoreForecast(f,resolution,now);
    if(!['CORRECT','INCORRECT','ABSTAINED'].includes(sf.state))continue;
    for(const [arm,r] of arms) {
      if(arm==='合参'||!openReadingIndependent(r,seenAt))continue;
      const s=scoreForecast(r,resolution,now);if(!['CORRECT','INCORRECT','ABSTAINED'].includes(s.state))continue;
      if(!results.has(arm))results.set(arm,{arm,eligible:0,answered:0,singleCorrect:0,fusionCorrect:0,bothCorrect:0,fusionOnly:0,singleOnly:0,bothWrong:0});
      const m=results.get(arm);m.eligible++;
      if(s.state==='ABSTAINED'||sf.state==='ABSTAINED')continue;m.answered++;
      const a=s.state==='CORRECT',b=sf.state==='CORRECT';m.singleCorrect+=Number(a);m.fusionCorrect+=Number(b);
      m[a?(b?'bothCorrect':'singleOnly'):(b?'fusionOnly':'bothWrong')]++;
    }
  }
  return [...results.values()].map(m=>({...m,delta:m.answered?(m.fusionCorrect-m.singleCorrect)/m.answered:null,coverage:m.eligible?m.answered/m.eligible:null}));
}

export function firstFreeReadings(records) {
  const selected=[],seen=new Set();
  for(const r of [...records].filter(r=>r.recordScope!=='OPEN_CASE'&&r.sealedAtUtc&&!r.importedAsDuplicate).sort((a,b)=>String(a.sealedAtUtc).localeCompare(String(b.sealedAtUtc)))) {
    const key=freeQuestionKey(r)+'|'+r.school;
    if(seen.has(key))continue;seen.add(key);
    if(r.seenOutcomeBeforeCast)continue;
    selected.push(r);
  }
  return selected;
}

// Resolve birth wall time with IANA data, rejecting missing/ambiguous clocks rather than guessing.
export function zonedBirthCandidates(date, time, timeZone) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d{2}:\d{2}$/.test(time || '')) throw new Error('请填写明确的出生日期与时间');
  const target=Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(target) || new Date(target).toISOString().slice(0,16) !== `${date}T${time}`) throw new Error('出生日期或时间无效');
  if (typeof timeZone !== 'string' || !/^[A-Za-z]/.test(timeZone)) throw new Error('时区无效，请使用 IANA 时区名称');
  let fmt;
  try { fmt=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}); } catch { throw new Error('时区无效，请使用 IANA 时区名称'); }
  const wall = ms => {const p=Object.fromEntries(fmt.formatToParts(new Date(ms)).map(x=>[x.type,x.value]));return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);};
  const offsets=new Set();for(let d=-36;d<=36;d+=6){const ms=target+d*3600000;offsets.add((wall(ms)-ms)/60000);}
  return [...offsets].map(offsetMinutes=>({instant:new Date(target-offsetMinutes*60000),offsetMinutes,timeZone}))
    .filter(x=>wall(x.instant.getTime())===target).sort((a,b)=>+a.instant-+b.instant);
}

export function zonedBirthInstant(date, time, timeZone, offsetMinutes) {
  const candidates=zonedBirthCandidates(date,time,timeZone);
  if (!candidates.length) throw new Error('此时区在该日不存在这个时刻，请核对夏令时');
  if(offsetMinutes!=null&&offsetMinutes!==''){
    const selected=candidates.find(c=>c.offsetMinutes===Number(offsetMinutes));
    if(!selected)throw Error('UTC 偏移与所填出生时刻不符，请重新核对');
    return selected;
  }
  if (candidates.length>1) throw new Error('此时刻因夏令时重复，请先核实具体 UTC 偏移');
  return candidates[0];
}
