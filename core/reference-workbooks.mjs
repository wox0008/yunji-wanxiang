// Public contest metadata, checked against the organizer's 2023 paper.
// No original question/option prose or answer key is included in this module.
export const CONTEST_VERSION = 'HKJFMA-14-2023-R1';
export const CONTEST_PAPER = 'https://hkjfma.org/?p=10091';
export const CONTEST_ANSWERS = 'https://hkjfma.org/?p=10105';
export const PAPER_ARCHIVE=CONTEST_PAPER;
export const KEY_ARCHIVE=CONTEST_ANSWERS;
export const CLASSIC_SOURCE='https://zh.wikisource.org/w/index.php?title=增刪卜易&oldid=2572918';
const people=[
  ["七仙羽", "八字"],
  ["弦月", "紫微"],
  ["李子辰", "八字"],
  ["大夢", "紫微"],
  ["白景泉", "紫微"],
  ["簡少年", "紫微"],
  ["葉沛峰（柯南）", "八字"],
  ["蕭始迪", "八字"],
];
export const CONTEST_CASES=people.map(([author,method],i)=>({
  id:'HK23-'+(i+1),title:'第 '+(i+1)+' 案',no:i+1,method,author,
  birth:null,kind:'contest',
  questions:Array.from({length:5},(_,j)=>({id:'Q'+(i*5+j+1),title:'第 '+(i*5+j+1)+' 题',choices:['A','B','C','D']})),
}));
const classSource='《增删卜易》卷四 · 囤货卖货章';
const classic=[
  {
    id:'ZY-STOCK-A',title:'收货囤存',when:'寅月 · 己亥日',hex:'山雷颐',next:null,source:classSource,
    ask:'原问是收货囤存是否可行。按这一次收货，判断后来能否得价获利。',
    lines:[['兄弟寅木',1],['父母子水',0],['妻财戌土',0,'世'],['妻财辰土',0],['兄弟寅木',0],['父母子水',1,'应']],
    choices:['可得价获利','难以获利'],
  },
  {
    id:'ZY-STOCK-B',title:'持货待价',when:'子月 · 己丑日',hex:'雷泽归妹',next:'兑为泽',source:classSource,
    ask:'原问是货物何时能得价。判断眼下能否得价，还是要等后来的时机。',
    lines:[['父母戌土',0,'应','父母未土',0],['兄弟申金',0,'','兄弟酉金',1],['官鬼午火',1,'','子孙亥水',1],['父母丑土',0,'世','父母丑土',0],['妻财卯木',1,'','妻财卯木',1],['官鬼巳火',1,'','官鬼巳火',1]],
    choices:['眼下可得价','要等后来的时机','一直不得价'],
  },
  {
    id:'ZY-STOCK-C',title:'移地出货',when:'寅月 · 己酉日',hex:'山火贲',next:null,source:classSource,
    ask:'原问是何时可以脱货，后来问到另一处是否适合发卖。判断这次移地出货能否很快成交并得价。',
    lines:[['官鬼寅木',1],['妻财子水',0],['兄弟戌土',0,'应'],['妻财亥水',1],['兄弟丑土',0],['官鬼卯木',1,'世']],
    choices:['可以较快得价出货','难以较快得价出货'],
  },
];
export const CLASSIC_CASES=classic.map(c=>({...c,kind:'classic',method:'六爻',author:'WOX',
  questions:[{id:c.id+'-Q1',title:c.ask,choices:c.choices.map((_,i)=>String.fromCharCode(65+i)),choiceText:c.choices}]}));
const all=[...CONTEST_CASES,...CLASSIC_CASES];
const byId=new Map(all.map(c=>[c.id,c]));
export function workbookSpec(scope) {
  if(scope==='HK23-ROUND')return {scope,kind:'contest',version:CONTEST_VERSION,title:'2023 整卷练习',cases:CONTEST_CASES,trim:true};
  const c=byId.get(scope);
  if(!c)return null;
  return {scope,kind:c.kind,version:c.kind==='contest'?CONTEST_VERSION:'ZSBY-STOCK-R1',title:c.title,cases:[c],trim:false};
}
export const WORKBOOK_KIND='REFERENCE_WORKBOOK_V1';
export const PASS='PASS';
export function scoreWorkbook(spec, responses, keys) {
  const rows=spec.cases.map(c=>{
    const questions=c.questions.map(q=>{
      const accepted=keys[q.id];
      if(!Array.isArray(accepted)||!accepted.length||accepted.some(x=>!q.choices.includes(x)))throw Error('缺少核对答案：'+q.title);
      const choice=responses[q.id]?.choice;
      if(choice!==PASS && !q.choices.includes(choice))throw Error('本题尚未完成：'+q.title);
      const correct=accepted.includes(choice);
      return {id:q.id,choice,accepted:[...new Set(accepted)],correct};
    });
    return {id:c.id,correct:questions.filter(q=>q.correct).length,answered:questions.filter(q=>q.choice!==PASS).length,total:questions.length,questions};
  });
  const total=rows.reduce((a,b)=>a+b.total,0),correct=rows.reduce((a,b)=>a+b.correct,0),answered=rows.reduce((a,b)=>a+b.answered,0);
  let trimmed=null;
  if(spec.trim && rows.length===8 && total===40 && rows.every(r=>r.total===5) && answered===40){
    const ordered=rows.slice().sort((a,b)=>a.correct-b.correct||a.id.localeCompare(b.id));
    trimmed={correct:correct-ordered[0].correct-ordered.at(-1).correct,total:30,excluded:[ordered[0].id,ordered.at(-1).id]};
  }
  return {correct,answered,total,trimmed,rows};
}
export function validWorkbook(raw, id=raw?.batchId) {
  const s=workbookSpec(raw?.scope);
  if(!s||raw.practiceKind!==WORKBOOK_KIND||raw.batchId!==id||!/^WB-[0-9a-f-]{36}$/.test(id)||
    raw.packVersion!==s.version||raw.packId!=='YUNJI-REFERENCE'||raw.caseId!==s.scope||
    !['OPEN','SEALED'].includes(raw.status)||!['FIRST','REVIEW'].includes(raw.attemptType)||
    !Number.isFinite(Date.parse(raw.createdAtUtc))||!raw.responses||typeof raw.responses!=='object'||Array.isArray(raw.responses))return false;
  const questions=new Map(s.cases.flatMap(c=>c.questions.map(q=>[q.id,q])));
  for(const [key,r] of Object.entries(raw.responses)){
    const q=questions.get(key);
    if(!q || !r || (r.choice!=='' && r.choice!==PASS && !q.choices.includes(r.choice)) ||
      typeof r.basis!=='string' || r.basis.length>1500 ||
      (r.boardNote!=null && (typeof r.boardNote!=='string' || r.boardNote.length>240)) ||
      (r.timing!=null && (typeof r.timing!=='string' || r.timing.length>160)))return false;
  }
  return raw.status==='OPEN' || (Number.isFinite(Date.parse(raw.sealedAtUtc)) &&
    [...questions.keys()].every(q=>raw.responses[q]?.choice));
}
