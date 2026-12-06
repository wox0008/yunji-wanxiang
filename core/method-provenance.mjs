import {CONTENT_KINDS,normalizeContributors} from './source-attribution.mjs';
// User-declared reading sources. These labels never choose an engine or scoring rule.
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
export const SOURCE_TYPES=[['BOOK','书籍'],['ARTICLE','文章'],['TEACHER','师承'],['SELF','个人整理'],['OTHER','其他']];
export function normalizeMethodSource(raw){
  if(!plain(raw))return null;
  const limits={name:80,tradition:80,sourceText:1200,lineage:800,publicCredit:120};
  const out=Object.fromEntries(Object.entries(limits).map(([k,n])=>[k,text(raw[k],n)]).filter(([,v])=>v));
  if(CONTENT_KINDS.some(([v])=>v===raw.contentKind))out.contentKind=raw.contentKind;
  const contributors=normalizeContributors(raw.contributors);if(Object.keys(contributors).length)out.contributors=contributors;
  if(!Object.keys(out).length)return null;
  if(SOURCE_TYPES.some(([v])=>v===raw.sourceType))out.sourceType=raw.sourceType;
  return out;
}
function actualSettings(raw){
  if(!plain(raw))return {};
  const out={};
  for(const key of ['school','method','chartKind','chartDate','calendar','engine','source'])if(typeof raw[key]==='string')out[key]=text(raw[key],240);
  for(const key of ['timeSettings','schoolSettings'])if(plain(raw[key])){
    const keys=key==='timeSettings'?['timeMode','longitudeDeg','dayBoundary','timeZone','utcOffsetMinutes']:['liuyaoConvention','ziweiYearDivide','baziQiYunDays','qimenSchool','dstMode'];
    out[key]=Object.fromEntries(keys.filter(k=>['string','boolean'].includes(typeof raw[key][k])||Number.isFinite(raw[key][k])).map(k=>[k,typeof raw[key][k]==='string'?text(raw[key][k],120):raw[key][k]]));
  }
  return out;
}
export function readMethodSnapshot(raw){
  if(!plain(raw)||raw.kind!=='YUNJI_METHOD_SOURCE_V1')return null;
  const details=normalizeMethodSource(raw.details);if(!details)return null;
  return {kind:raw.kind,presetId:text(raw.presetId,80),presetName:text(raw.presetName,32),revision:Number.isSafeInteger(raw.revision)&&raw.revision>0?raw.revision:1,
    recordedAtUtc:Number.isFinite(Date.parse(raw.recordedAtUtc))?raw.recordedAtUtc:null,details,actual:actualSettings(raw.actual)};
}
export function methodSnapshot(preset,actual={},atUtc=new Date().toISOString()){
  if(!preset)return null;
  return readMethodSnapshot({kind:'YUNJI_METHOD_SOURCE_V1',presetId:preset.id,presetName:preset.name,revision:preset.revision||1,
    recordedAtUtc:atUtc,details:preset.methodSource,actual});
}
export function publicMethodSnapshot(snapshot,{method=false,lineage=false,credit=false}={}){
  const value=readMethodSnapshot(snapshot);if(!value||!method&&!lineage&&!credit)return null;
  const details={};
  if(method)for(const k of ['name','tradition','sourceType','sourceText','contentKind'])if(value.details[k])details[k]=value.details[k];
  if(lineage&&value.details.lineage)details.lineage=value.details.lineage;
  if(credit&&value.details.publicCredit)details.publicCredit=value.details.publicCredit;
  if(credit&&value.details.contributors)details.contributors=value.details.contributors;
  if(!Object.keys(details).length)return null;
  return {...value,presetId:'',presetName:'',details,actual:method?value.actual:{}};
}
export function exposureOf(batch){
  if(batch?.exposure?.status==='UNRECORDED'||!batch?.exposureRecorded&&!batch?.lessonViewed&&!batch?.known)return {status:'UNRECORDED'};
  return {status:'RECORDED',hintUsed:!!batch?.lessonViewed,outcomeKnown:!!batch?.known,
    repeated:batch?.attemptType==='REVIEW'&&!batch?.lessonViewed&&!batch?.known};
}
export function exposureLabel(card){
  const e=card?.exposure;
  if(!e||e.status==='UNRECORDED')return card?.attemptType==='REVIEW'?'复盘 · 参阅原因未记录':'首断 · 参阅详情未记录';
  const reasons=[e.hintUsed?'已看提示':'',e.outcomeKnown?'已知答案':'',e.repeated?'重复练习':''].filter(Boolean);
  return reasons.length?'复盘 · '+reasons.join('、'):'独立首断';
}
export function publicExplanation(raw){
  if(!plain(raw)||!Number.isFinite(Date.parse(raw.atUtc)))return null;
  const value=text(raw.text,1800);return value?{text:value,atUtc:raw.atUtc,phase:'POST_SEAL'}:null;
}
export function publicNoteKey(record){return /^[0-9a-f]{64}$/.test(record?.sealHash||'')?record.sealHash:null;}
export function mergeMethodMeta(state,incoming){
  if(!plain(incoming))return;
  state.bankMeta??={};
  if(!state.bankMeta.defaultMethodPresetId&&typeof incoming.defaultMethodPresetId==='string'&&/^CP-[0-9a-f-]{36}$/.test(incoming.defaultMethodPresetId))state.bankMeta.defaultMethodPresetId=incoming.defaultMethodPresetId;
  if(!plain(incoming.publicNotes))return;
  const next={...state.bankMeta.publicNotes};
  for(const [key,notes] of Object.entries(incoming.publicNotes)){
    if(!/^[0-9a-f]{64}$/.test(key)||!Array.isArray(notes))continue;
    const prior=Array.isArray(next[key])?next[key]:[];
    const all=[...prior,...notes].map(publicExplanation).filter(Boolean),seen=new Set();
    next[key]=all.filter(n=>{const v=JSON.stringify(n);if(seen.has(v))return false;seen.add(v);return true;}).sort((a,b)=>a.atUtc.localeCompare(b.atUtc));
  }
  state.bankMeta.publicNotes=next;
}
