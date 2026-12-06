import { calendarDate } from './chart-date.mjs';
import {isMovingLine,validMovingLines} from './hex-input.mjs';

const DAY = 86400000;
const encoder = new TextEncoder();

export function calendarEvent({ id, day, url, createdAt = new Date() }) {
  const start = new Date(day + 'T00:00:00Z');
  if (!Number.isFinite(+start) || start.toISOString().slice(0,10)!==day) throw Error('回访日期无效');
  const destination = url ? new URL(url) : null;
  if (destination && (!['http:', 'https:'].includes(destination.protocol)||destination.username||destination.password)) throw Error('请通过网页打开云笈万象');
  const stamp = date => date.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
  const escape = value => String(value).replaceAll('\\','\\\\').replaceAll('\r','').replaceAll('\n','\\n')
    .replaceAll(';','\\;').replaceAll(',','\\,');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WOX//Yunji Review//ZH',
    'BEGIN:VEVENT', 'UID:'+escape(id)+'@yunji.wox', 'DTSTAMP:'+stamp(createdAt),
    'DTSTART;VALUE=DATE:'+day.replaceAll('-',''),
    'DTEND;VALUE=DATE:'+new Date(+start+DAY).toISOString().slice(0,10).replaceAll('-',''),
    'SUMMARY:云笈万象 · 回看原断', ...(destination?['URL:'+destination.href]:['DESCRIPTION:请在保存原案的浏览器打开云笈万象回访。']), 'END:VEVENT', 'END:VCALENDAR',
  ];
  return lines.map(line => {
    let current='', bytes=0;
    const folded=[];
    for (const char of line) {
      const size=encoder.encode(char).length;
      if (bytes+size>75) { folded.push(current); current=' '; bytes=1; }
      current+=char;
      bytes+=size;
    }
    folded.push(current);
    return folded.join('\r\n');
  }).join('\r\n')+'\r\n';
}

export function followUpTimeline(records, record, openResolutions = []) {
  const related=records.filter(row=>row.sealedAtUtc && !row.importedAsDuplicate && sameQuestion(row,record))
    .sort((a,b)=>Date.parse(a.sealedAtUtc)-Date.parse(b.sealedAtUtc));
  if (record.importedAsDuplicate && record.sealedAtUtc) related.push(record);
  const prior=new Map();
  const entries=related.flatMap(row=>{
    const school=row.school||'合参';
    const answer=row.reading?.answer;
    const relation=row.reading?.relation;
    const source=relation?.kind==='SUPPLEMENT'&&related.find(r=>r.id===relation.sourceId&&(!relation.sourceSeal||r.sealHash===relation.sourceSeal));
    const previousAnswer=relation?.kind==='SUPPLEMENT'?(source?.reading?.answer||null):(prior.get(school)||null);
    if (answer && !row.importedAsDuplicate) prior.set(school,answer);
    const known=row.knownAtAsk || (Array.isArray(row.caseSnapshot?.facts)?row.caseSnapshot.facts.join('\n'):'');
    const action={SUPPLEMENT:'沿原盘补断',RECAST:'重新起卦',CROSS_METHOD:'换法合参'}[relation?.kind];
    return [{
      kind:'original',id:row.id,at:row.sealedAtUtc,title:school+' · '+(action||'原断'),answer,previousAnswer,
      relation:relation?.kind||null,
      known,basis:row.reading?.text,updates:row.followUpsAtCast||availableForReading(related,row),
    },
    ...(row.followUps||[]).map(note=>({kind:'note',id:row.id,at:note.atUtc,title:'回访小记',text:note.text,
      sources:note.source?[note.source]:[]})),
    ...(row.resolutionHistory||[]).map(item=>({
      kind:'result',id:row.id,at:item.recordedAtUtc,title:item.scope==='LEGACY'?'旧结局 · 登记时刻不详':'结局登记',
      text:[{YES:'成',NO:'不成',UNRESOLVED:'未决'}[item.truth],item.date,item.time,item.source].filter(Boolean).join(' · '),
    }))];
  });
  if (record.recordScope==='OPEN_CASE') {
    for (const item of openResolutions) {
      if (item?.questionId!==record.openQuestionId ||
          String(item.questionRevision)!==String(record.questionSnapshot?.revision)) continue;
      const state={RESOLVED:'已登记',DISPUTED:'存疑',PENDING:'待验'}[item.state];
      if (!state || !Number.isFinite(Date.parse(item.observedAtUtc))) continue;
      const decision={YES:'是',NO:'否'}[item.truth];
      entries.push({kind:'result',at:item.observedAtUtc,title:'核验 · '+state,
        text:[item.state==='RESOLVED'?decision:null,item.eventDate,item.note].filter(Boolean).join(' · '),
        sources:Array.isArray(item.sources)?item.sources:[]});
    }
  }
  return entries.sort((a,b)=>String(a.at).localeCompare(String(b.at)));
}

// Selection uses the question contract. Results never determine eligibility.
export const DRILLS = Object.freeze([
  {key:'wealth', version:'v3.3.0-launch.1', title:'求财 · 账面与实得',
    goal:'辨清账面价值、可转让权益与实际回款。',
    rule:'先锁定所问款项与判据，再断是否取得。',
    pitfall:'上市、账面溢价与回款是不同目标。',
    ids:['TE-01::wealth','TE-05::wealth','TE-06::wealth']},
  {key:'event', version:'v3.3.0-launch.1', title:'谋事 · 终局与期限',
    goal:'按题设区分过程进展、上市与清算。',
    rule:'先明确终局事件及截止点，再取本门依据。',
    pitfall:'申请、获受理与开始交易不能混判。',
    ids:['TE-01::exit_judgment','TE-04::exit_judgment','TE-05::exit_judgment']},
  {key:'timing', version:'classic', title:'应期 · 等待还是行动',
    goal:'先判断方向，再给出窗口与使窗口成立的条件。',
    rule:'按原书记载的月建、日干支和动变复按。',
    pitfall:'方向和应期分开记录，资料缺失保留。',
    ids:['ZY-STOCK-A','ZY-STOCK-B','ZY-STOCK-C']},
  {key:'fusion', version:'v3.4.0-open.1', title:'合参 · 互证与取舍',
    goal:'同题先保存主法，再比较第二法提供的依据。',
    rule:'只比较同事件、同目标和同判断口径的记录。',
    pitfall:'依据同源不能当成独立支持，改断也要保留原判断。',
    ids:['PERSON-POLITICS-JFK::judgment_ziwei']},
]);

const LESSONS = {
  'TE-01::wealth': [['frame','wealth'], '辨认现金回收的判据。', '以题设资金、投资人和实际收款为准。', '上市和账面价值不能直接证明回款。', '有原始投入条件，回款看独立凭证。'],
  'TE-05::wealth': [['frame','wealth'], '按发行定价判断纸面价值。', '固定题设入场成本和比较时点。', '发行定价、首日收盘与落袋是三个口径。', '有题设入场条件及发行文件核验口径。'],
  'TE-06::wealth': [['frame','wealth'], '区分清算顺位与实收。', '找出题目指定的分配人、计划和生效条件。', '清算优先权本身不能证明已经分配。', '有清算文件的核对口径。'],
  'TE-01::exit_judgment': [['frame'], '锁定首次公开交易的事件定义。', '按期限核对题设指定的上市终局。', '提交申请、发行与开始交易可能分属不同日。', '有观察区间和核验事件的定义。'],
  'TE-04::exit_judgment': [['frame'], '辨清上市与进入破产程序。', '先明确互斥终局，再以有效公告核对。', '融资进展、退出安排与最终上市要分看。', '有终局条件和对应的公开记录口径。'],
  'TE-05::exit_judgment': [['frame'], '按同一时点分别判断终局和求财。', '本题用公开交易作为终局标准。', '即使终局相同，介入时点和回款仍需另断。', '有发行和公开交易的核对口径。'],
  'ZY-STOCK-A': [['timing','wealth'], '分开记收货方向和出货窗口。', '按原例月日及原盘记录各自的依据。', '有利的方向不等于当天立即有利。', '原典记月日干支，按原载时间精度复按。'],
  'ZY-STOCK-B': [['timing','wealth'], '给等待条件和撤回判断的条件。', '结合月日和原盘动变写明窗口。', '等到条件成立与无期限持货是两回事。', '原典记月日与反馈，保留原载的时点精度。'],
  'ZY-STOCK-C': [['timing','frame','wealth'], '区分择地、出货和应期。', '分别写下地点选择、行动窗口和所据爻位。', '地点建议和具体兑现日期不能混判。', '按原典叙事和月日干支核验。'],
  'PERSON-POLITICS-JFK::judgment_ziwei': [['fusion'], '比较同一事件的紫微与西占取象。', '先封存主法，按同一事件和期限再看第二法。', '宽泛的变化描述不能代替题设事件。', '有紫微与西占题盘，按各自出生资料口径读盘。'],
  'PERSON-STAR-PRESLEY::judgment_ziwei': [['fusion'], '记录两法相合时分别采用的证据。', '区分各法的原断、原盘和共有事实。', '同一条事实换术语不会增加一份依据。', '有同题的两个方法视图，结局在揭晓页核对。'],
  'PERSON-BUSINESS-JOBS::judgment_ziwei': [['fusion'], '保留两法有分歧时的取舍理由。', '同一窗口下写清保留或修改主断的依据。', '另一个年份或另一个职位的变化不能用来互证。', '有同题的两个方法视图，按题设职位和时段复盘。'],
};

export function drillLesson(id, version) {
  const drill=DRILLS.find(group=>group.version===version && group.ids.includes(id));
  if (!drill) return null;
  const [skills,goal,rule,pitfall,material]=LESSONS[id];
  return {skills,goal,rule,pitfall,material};
}

export function drillLessonHTML(lesson, esc) {
  return [['练习目标','goal'],['断法与口径','rule'],['易混条件','pitfall'],['资料口径','material']]
    .map(([label,key])=>'<p><b>'+label+'</b> · '+esc(lesson[key])+'</p>').join('');
}

function sameQuestion(a,b) {
  if (a.recordScope==='OPEN_CASE' || b.recordScope==='OPEN_CASE') {
    return a.recordScope===b.recordScope && a.openQuestionId===b.openQuestionId &&
      a.questionSnapshot?.revision===b.questionSnapshot?.revision;
  }
  return (a.groupId||a.id)===(b.groupId||b.id) && ['caseId','questionType','questionText','windowEnd'].every(key=>a[key]===b[key]);
}

export function availableForReading(records, record) {
  const cutoff=Date.parse(record.reading?.relation?.knowledgeAtUtc||record.castTimeUtc||record.createdAt||record.sealedAtUtc);
  return records.filter(row=>!row.importedAsDuplicate && sameQuestion(row,record))
    .flatMap(row=>(row.followUps||[]).map(note=>({...note,recordId:row.id})))
    .filter(note=>typeof note.text==='string'&&Date.parse(note.atUtc)<cutoff)
    .sort((a,b)=>Date.parse(a.atUtc)-Date.parse(b.atUtc))
    .map(note=>({recordId:note.recordId,text:note.text,atUtc:note.atUtc,source:note.source||null}));
}

export function followUpsOnly(existing, incoming) {
  const {followUps: oldNotes, followUpDay: oldDay, followUpDraft: oldDraft, ziweiViewDate: oldView, ziweiViewYear: oldYear, baziViewDate: oldBaziView, ...before}=existing;
  const {followUps: newNotes, followUpDay: newDay, followUpDraft: newDraft, ziweiViewDate: newView, ziweiViewYear: newYear, baziViewDate: newBaziView, ...after}=incoming;
  return !!before.sealHash && before.sealHash===after.sealHash && sameJson(before,after);
}

export function freeProgressOnly(existing,incoming) {
  const eligible=r=>r.kind==='real'&&r.recordScope!=='OPEN_CASE'&&r.sealedAtUtc&&
    !r.importedAsDuplicate&&['waiting','done'].includes(r.status);
  if(!eligible(existing)||!eligible(incoming))return false;
  const base=({status,truth,truthDate,truthTime,truthSource,resolutionHistory,settleDraft,...row})=>
    ({...row,groupId:row.groupId||row.id});
  const local=base(existing),remote=base(incoming);
  for(const key of ['reviewNote','reviewedAt']){
    if(!local[key]||!remote[key]){delete local[key];delete remote[key];}
  }
  return followUpsOnly(local,remote);
}

function stableKeys(value) {
  if (Array.isArray(value)) return value.map(stableKeys);
  if (value && typeof value === 'object') {
    const out = Object.create(null);
    for (const k of Object.keys(value).sort()) out[k] = stableKeys(value[k]);
    return out;
  }
  return value;
}
export function sameJson(a, b) { return JSON.stringify(stableKeys(a)) === JSON.stringify(stableKeys(b)); }

export function civilStamp(instant) {
  const ms=typeof instant==='number'?instant:Date.parse(instant);
  return Number.isFinite(ms)?new Date(ms+8*3600000).toISOString().slice(0,19).replace('T',' '):'';
}

export function explicitInstant(value) {
  if (typeof value!=='string' ||
      !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)$/.test(value) ||
      !calendarDate(value.slice(0,10))) return NaN;
  return Date.parse(value);
}

export function caseDatesIssue(row) {
  for (const [field,label] of [['askedAtUtc','问事时间'],['outcomeAtUtc','结果时间']]) {
    if (row[field]!=null && row[field]!=='' && !Number.isFinite(explicitInstant(row[field]))) return label+'无效，请填写带 UTC 偏移的日期时间';
  }
  if (row.windowEnd!=null && row.windowEnd!=='' && !Number.isFinite(freeDeadline(row))) return '结果期限无效';
  if (explicitInstant(row.askedAtUtc)>freeDeadline(row)) return '结果期限早于问事时间';
  return '';
}

export function validateBookBackup(data) {
  if (!data || (!Array.isArray(data.records) && !Array.isArray(data.bankRecords))) throw Error('不是案卷本 JSON');
  for(const field of ['records','bankRecords','importedCases','bankReveals','openResolutions','chartPresets']) {
    if(data[field]!=null && !Array.isArray(data[field]))throw Error('备份中的 '+field+' 格式有误');
  }
  for(const field of ['bankDrafts','bankDraftsArchive','bankCaseBatches','openDrafts','openDraftsArchive','openSeen','openBirthChoices',
    'weeklyStudy','timeSettings','schoolSettings','askDraft','bankDisplayPrefs','privacyPrefs']) {
    const value=data[field];
    if(value==null)continue;
    if(typeof value!=='object' || Array.isArray(value) ||
        ['__proto__','constructor','prototype'].some(key=>Object.hasOwn(value,key))) {
      throw Error('备份中的 '+field+' 格式有误');
    }
  }
  const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
  for(const [id,draft] of Object.entries(data.openDrafts||{})){
    if(!/^[A-Za-z0-9_-]{1,120}$/.test(id)||!object(draft))throw Error('备份中的时事待验草稿格式有误');
  }
  for(const [id,rows] of Object.entries(data.openDraftsArchive||{})){
    if(!/^[A-Za-z0-9_-]{1,120}$/.test(id)||!Array.isArray(rows)||rows.some(r=>
      !object(r)||typeof r.id!=='string'||!object(r.draft)||!Number.isFinite(explicitInstant(r.archivedAtUtc))))throw Error('备份中的时事待验另存稿格式有误');
  }
  for(const row of data.records||[]) {
    if(!row || typeof row.id!=='string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,159}$/.test(row.id) ||
        typeof row.questionText!=='string' || !['casting','reading','ready','waiting','archived','done'].includes(row.status) ||
        (row.sealedAtUtc && (!row.reading || typeof row.reading.answer!=='string')) ||
        ['tags','followUps','followUpsAtCast','resolutionHistory'].some(key=>row[key]!=null && !Array.isArray(row[key]))) {
      throw Error('备份包含无法读取的原断记录');
    }
    const chartIssue=freeChartIssue(row);
    if(chartIssue)throw Error('原盘 '+row.id+' · '+chartIssue);
    if([row.reading,row.readingDraft].some(r=>r?.lineNotes!=null&&
       (!Array.isArray(r.lineNotes)||r.lineNotes.some(note=>!note||typeof note.text!=='string')))) {
      throw Error('原盘 '+row.id+' · 盘注结构不完整');
    }
  }
  const chartMaps=[...(data.bankRecords||[]).map(row=>row?.chartSnapshot),
    ...Object.values(data.bankDrafts||{}).map(row=>row?.charts),
    ...Object.values(data.bankDraftsArchive||{}).map(row=>row?.charts)];
  if(chartMaps.some(snapshotHasMarkup))throw Error('题库盘面含无效标记');
  return data;
}

// Generated plate snapshots carry structured values, never markup.
export function snapshotHasMarkup(value) {
  if(typeof value==='string')return value.includes('<');
  return value!=null && typeof value==='object' && Object.values(value).some(snapshotHasMarkup);
}

export function freeChartIssue(record) {
  const c=record.chart;
  if(c==null)return record.status==='reading'?'缺少盘面':'';
  if([c,record.fp,record.lu,record.tossRecord,record.timeSettings].some(snapshotHasMarkup))return '盘面含无效标记';
  const object=value=>value && typeof value==='object' && !Array.isArray(value);
  const entries=(value,size)=>Array.isArray(value) && value.length===size && value.every(object);
  const hex=value=>object(value) && typeof value.name==='string' && Array.isArray(value.bits) && value.bits.length===6;
  const fp=record.fp;
  if(!object(c)||!fp?.effective||!fp.terms||!fp.year||!fp.month||!fp.day||!fp.hour)return '排盘资料不完整';
  switch(record.chartKind) {
    case 'liuyao':
      return hex(c.ben)&&hex(c.bian)&&entries(c.lines,6)&&c.lines.every(line=>
        Number.isInteger(line.pos)&&line.pos>=1&&line.pos<=6&&Array.isArray(line.fu)&&line.fu.every(object))&&
        validMovingLines(c.moving)&&object(c.shensha)?'':'六爻盘结构不完整或动爻不合法';
    case 'meihua':
      return isMovingLine(c.moving)&&[c.ben,c.hu,c.bian,c.cuo,c.zong].every(hex)?'':'梅花盘结构不完整或动爻不合法';
    case 'qimen':
      return object(c.info)&&object(c.raw)&&['jiuXing','baMen','baShen','tianPan','diPan','anGan'].every(key=>
        c.raw[key]!=null&&typeof c.raw[key]==='object')?'':'奇门盘结构不完整';
    case 'ziwei':
      return entries(c.palaces,12)&&c.palaces.every(p=>
        ['majorStars','minorStars'].every(key=>p[key]==null||Array.isArray(p[key])&&p[key].every(object)))?'':'紫微盘结构不完整';
    case 'bazi':
      return entries(c.pillars,4)&&c.pillars.every(p=>Array.isArray(p.hidden)&&p.hidden.every(object)&&Array.isArray(p.tags))&&
        Array.isArray(c.fourPillars)&&Array.isArray(c.daYun)&&c.daYun.every(object)&&Array.isArray(c.liuNian)&&
        c.liuNian.every(year=>object(year)&&typeof year.name==='string')&&object(c.dayMaster)&&object(c.taiYuan)&&
        object(c.qiYun)&&(!c.flowMonths||Array.isArray(c.flowMonths.items)&&c.flowMonths.items.every(object))?'':'八字盘结构不完整';
    default:
      return '无法识别盘式';
  }
}

export function resolveReviewRecord(records,id,fingerprint) {
  if(!id||!/^[0-9a-f]{20}$/.test(fingerprint||''))return null;
  const matching=records.filter(row=>row.kind==='real'&&row.sealedAtUtc&&
    typeof row.sealHash==='string'&&row.sealHash.slice(0,20)===fingerprint);
  const exact=matching.find(row=>row.id===id);
  if(exact)return exact;
  const moved=matching.filter(row=>row.id.startsWith(id+'-IMP-'));
  return moved.length===1?moved[0]:null;
}

export function freeDeadline(rec) {
  const end=rec.windowEnd;
  const day=calendarDate(end);
  return day ? Date.parse(day+'T23:59:59+08:00') : explicitInstant(end);
}

export function freeTimingIssue(rec, window) {
  if (!window) return '';
  const [from,to]=window;
  if (calendarDate(from)!==from || calendarDate(to)!==to || !from || !to || from>to) return '请填写有效的应期起止日期';
  const anchor=rec.kind==='blind' ? rec.caseData?.askedAtUtc : rec.castTimeUtc || rec.createdAt;
  const start=civilStamp(anchor).slice(0,10), end=civilStamp(freeDeadline(rec)).slice(0,10);
  if (start && from<start) return '应期不能早于本问起点 '+start;
  if (end && to>end) return '应期不能超过结果期限 '+end;
  return '';
}

export function freeEventDateIssue(rec,date) {
  if(rec.kind!=='real'||!date)return '';
  const day=calendarDate(date)||civilStamp(explicitInstant(date)).slice(0,10);
  if(!day)return '发生日期无效';
  const start=civilStamp(rec.castTimeUtc||rec.createdAt).slice(0,10);
  const end=civilStamp(freeDeadline(rec)).slice(0,10);
  if(start&&day<start)return '发生日期早于起盘';
  if(end&&day>end)return '发生日期超过题设期限';
  return '';
}

export function freeSettlementReview(rec) {
  if(rec.kind!=='real'||!['YES','NO'].includes(rec.truth))return null;
  const seal=Date.parse(rec.sealedAtUtc), end=freeDeadline(rec);
  const pending=label=>({state:'PENDING',label});
  const review=label=>({state:'REVIEW',label});
  if(!Number.isFinite(seal)||!Number.isFinite(end))return pending('原断时间或期限待核');
  if(seal>=end)return review('封存已超过题设期限 · 复盘');
  if(rec.truth==='NO')return null;
  if(!rec.truthDate)return pending('发生日期待核');
  if(freeEventDateIssue(rec,rec.truthDate))return pending('发生日期超出原题窗口 · 待复核');
  const day=calendarDate(rec.truthDate);
  const clock=rec.truthTime;
  if(clock&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(clock))return pending('发生时间待核');
  const start=day?Date.parse(day+'T'+(clock||'00:00')+':00+08:00'):Date.parse(rec.truthDate);
  if(!Number.isFinite(start))return pending('发生日期待核');
  const intervalEnd=start+(day?(clock?60000:DAY):1);
  if(intervalEnd<=seal)return review('事件发生在封存前 · 复盘');
  if(start<seal)return pending('发生时间与封存先后待核');
  if(start>end)return pending('发生日期超出原题窗口 · 待复核');
  if(intervalEnd>end+1000)return pending('发生时间与题设期限先后待核');
  return null;
}
