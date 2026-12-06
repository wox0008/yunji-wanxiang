import {methodSnapshot,readMethodSnapshot} from './core/method-provenance.mjs';
import {methodPickerHTML,methodSourceHTML} from './core/method-provenance-ui.mjs';
import {hasIntroExposure} from './core/demo-exposure.mjs';
import {countUsage} from './core/usage-counts.mjs';
import {
  CONTEST_CASES, CLASSIC_CASES, CONTEST_PAPER, CONTEST_ANSWERS, KEY_ARCHIVE, CLASSIC_SOURCE,
  WORKBOOK_KIND, PASS, workbookSpec, validWorkbook, scoreWorkbook,
} from './core/reference-workbooks.mjs?v=R10.5.7';

import { calendarDate } from './core/chart-date.mjs';
import { drillLesson, drillLessonHTML } from './core/case-tools.mjs?v=R10.5.7';
import { studyEdition } from './core/weekly-study.mjs?v=R10.5.7';
import { notebookAttrs } from './core/notebook-search.mjs';

export function createWorkbooks({getState, save, go, getRoute, rerender, topbar, tabbar, esc, toast, chartHTML, openSheet, closeSheet}) {
  let resultData=null, keyState='idle';
  const list=()=>Object.values(getState().bankCaseBatches||{}).filter(x=>validWorkbook(x))
    .sort((a,b)=>String(b.createdAtUtc).localeCompare(String(a.createdAtUtc)));
  const byId=id=>list().find(x=>x.batchId===id);
  const prior=(spec,id)=>list().some(a=>a.batchId!==id && (a.status==='SEALED'||a.known||a.lessonViewed||a.attemptType==='REVIEW') &&
    workbookSpec(a.scope).cases.some(c=>spec.cases.some(x=>x.id===c.id)));
  const introKnown=spec=>hasIntroExposure(getState(),...spec.cases.map(c=>c.id));
  const backFor=spec=>({name:spec.kind==='contest'?'contest':'classicstudy'});
  const when=v=>String(v||'').slice(0,10);
  function selectedCase(b,id) {
    const cases=workbookSpec(b.scope).cases, c=cases.find(x=>x.id===id)||cases[0];
    const localBirth=Array.isArray(b.sourceCases)?b.sourceCases.find(x=>x?.id===c.id)?.birth:null;
    const usable=localBirth&&typeof localBirth.date==='string'&&calendarDate(localBirth.date)===localBirth.date
      && typeof localBirth.clock==='string' && /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(localBirth.clock)
      && typeof localBirth.offset==='string' && /^[+-](?:0[0-9]|1[0-4]):[0-5][0-9]$/.test(localBirth.offset)
      && ['男','女'].includes(localBirth.gender) && typeof localBirth.place==='string' && typeof localBirth.zone==='string';
    return c.kind==='contest'&&usable
      ? {...c,birth:localBirth} : c;
  }
  const progress=(b,c)=>c.questions.filter(q=>b.responses[q.id]?.choice).length;
  const complete=b=>workbookSpec(b.scope).cases.every(c=>progress(b,c)===c.questions.length);
  const sealStat=b=>b.status==='SEALED' && resultData && workbookSpec(b.scope).kind!=='contest' ? scoreWorkbook(workbookSpec(b.scope),b.responses,resultData.ANSWER_KEYS) : null;
  const href=(url, label)=>'<a class="paper-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>';
  function update(next) {
    const s=getState(), old=s.bankCaseBatches;
    s.bankCaseBatches={...old,[next.batchId]:next};
    if(save()===true)return true;
    s.bankCaseBatches=old;
    toast('本机未能保存，请检查存储后重试');
    return false;
  }
  function open(scope, again=false, studyWeek=null, returnTo=null) {
    const spec=workbookSpec(scope);
    if(!spec || studyWeek && studyEdition(studyWeek)?.scope!==scope)return;
    const matches=list().filter(x=>x.scope===scope && (x.studyWeek||null)===studyWeek);
    let b=matches.find(x=>x.status==='OPEN') || (!again && matches[0]);
    if(!b) {
      b={practiceKind:WORKBOOK_KIND,batchId:'WB-'+crypto.randomUUID(),packId:'YUNJI-REFERENCE',
        packVersion:spec.version,caseId:scope,scope,status:'OPEN',createdAtUtc:new Date().toISOString(),
        exposureRecorded:true,attemptType:prior(spec)||introKnown(spec)?'REVIEW':'FIRST',...(introKnown(spec)?{known:true}:{}),responses:{},...(studyWeek?{studyWeek}:{})};
      b.methodSources=Object.fromEntries(spec.cases.map(c=>[c.id,methodSnapshot(getState().chartPresets?.find(p=>p.id===getState().bankMeta?.defaultMethodPresetId),methodActual(c,b))]));
      if(!update(b))return;
    } else if(b.status==='OPEN' && (introKnown(spec)&&!b.known || b.attemptType!=='REVIEW'&&prior(spec,b.batchId))) {
      b={...b,attemptType:'REVIEW',...(introKnown(spec)?{known:true}:{})};
      if(!update(b))return;
    }
    go({name:'workbook',batchId:b.batchId,caseId:spec.cases[0].id,tab:'answer',returnTo:studyWeek?(returnTo?.name==='weekly'&&returnTo.week===studyWeek?returnTo:{name:'weekly',week:studyWeek}):returnTo||backFor(spec)});
  }
  const jump=(b,c,tab='answer',replace=true)=>{
    const route=getRoute();
    go({name:'workbook',batchId:b.batchId,caseId:c.id,tab,returnTo:route.returnTo||backFor(workbookSpec(b.scope))},{replace});
  };
  let keyPromise;
  function loadKey() {
    if (keyState==='ready') return Promise.resolve(resultData);
    if (keyPromise) return keyPromise;
    keyState='loading';
    keyPromise=import('./core/reference-workbook-results.mjs').then(data=>{
      resultData=data; keyState='ready'; return data;
    },()=>{keyState='error'; return null;}).finally(()=>{
      keyPromise=null;
      const r=getRoute();
      if(r.name==='score'||(r.name==='workbook'&&byId(r.batchId)?.status==='SEALED'))rerender();
    });
    return keyPromise;
  }
  async function printable(c,batch,invite,shared=null) {
    const chart=c.kind==='classic'?classicBoard(c):c.birth?chartHTML(c,batch?.chartDates?.[c.id],true):href(CONTEST_PAPER,'协会原卷');
    if (invite) return chart;
    const b=byId(batch?.batchId);
    if (!b || b.status!=='SEALED' || !workbookSpec(b.scope).cases.some(row=>row.id===c.id)) return '';
    const data=await loadKey();
    const printableBatch=shared?{...b,responses:shared.responses}:b;
    return chart+(data?resultHTML(printableBatch,workbookSpec(b.scope),c.id):'<p>原断已封存，答案暂未载入。</p>'+originalHTML(printableBatch,c));
  }
  function entry(scope, text='开始本案', cls='act ghost') {
    const b=list().find(x=>x.scope===scope && !x.studyWeek), status=b?.status==='SEALED'?'回看本案':b?'继续本案':text;
    return '<button type="button" class="'+cls+'" data-contest-workbook="'+esc(scope)+'" data-ui-click="workbookOpen(\''+esc(scope)+'\')">'+esc(status)+'</button>';
  }
  function contestEntries() {
    return '<section class="contest-workbook-entry"><div class="contest-primary">'+entry('HK23-ROUND','整卷练习 · 40 题','act primary')+
      '<p class="small muted">也可按本门先练一案。对照原卷，在云笈留存原断。</p></div>'+
      ['紫微','八字'].map(method=>'<h2 class="library-collection-title">'+method+'</h2>'+CONTEST_CASES.filter(c=>c.method===method).map(c=>
        '<div class="contest-case-credit"><div><b>'+esc(c.title+' · '+c.author)+'</b><small>第 '+c.questions[0].id.slice(1)+'–'+c.questions.at(-1).id.slice(1)+' 题</small></div>'+
          entry(c.id,'练本案','chip')+'</div>').join('')).join('')+'</section>';
  }
  function classicList(returnTo) {
    return topbar('古例对照',returnTo||{name:'library'})+'<main class="screen practice-workbook"><section class="card"><h2>囤货、待价与出货</h2>'+
      '<p class="small muted">云笈编题 · 《增删卜易》三案。读原盘，先断，再对照书中所记。</p>'+
      CLASSIC_CASES.map(c=>'<div class="contest-case-credit"><div><b>'+esc(c.title)+'</b><small>六爻 · '+esc(c.when)+'</small></div>'+entry(c.id,'练本案','chip')+'</div>').join('')+
      '</section></main>'+tabbar('library');
  }
  function classicBoard(c) {
    return '<section class="card practice-original-board"><h2>'+esc(c.hex)+(c.next?' → '+esc(c.next):'')+'</h2><p class="small muted">'+esc(c.when)+' · 古籍原盘</p>'+
      '<table class="practice-yao-table"><thead><tr><th scope="col">爻位</th><th scope="col">本卦</th>'+(c.next?'<th scope="col">之卦</th>':'')+'</tr></thead><tbody>'+
      c.lines.map(([v,bit,mark,after,changed],i)=>'<tr><th scope="row">'+'上五四三二初'[i]+'</th><td><span class="practice-yao-line '+(bit?'yang':'yin')+'" aria-label="'+(bit?'阳爻':'阴爻')+'"></span> '+esc(v)+' '+esc(mark||'')+(after&&bit!==changed?' · 动':'')+'</td>'+
        (c.next?'<td><span class="practice-yao-line '+(changed?'yang':'yin')+'" aria-label="'+(changed?'阳爻':'阴爻')+'"></span> '+esc(after)+'</td>':'')+'</tr>').join('')+
      '</tbody></table><p class="small muted">原书仅记月建和日干支。</p></section>';
  }
  function methodActual(c,b){
    if(c.kind==='classic')return {school:c.method,source:c.source,calendar:'原书月建、日干支'};
    if(!c.birth)return {school:c.method,source:'2023 赛事原卷',calendar:'原站阅盘，本包不含出生资料'};
    const offset=Number(c.birth.offset.slice(1,3))*60+Number(c.birth.offset.slice(4,6));
    return {school:c.method,source:'2023 赛事原卷',chartDate:b.chartDates?.[c.id]||'2023-06-21',calendar:'原卷出生资料',
      timeSettings:{timeMode:'CIVIL',dayBoundary:'ZI',timeZone:c.birth.zone,utcOffsetMinutes:c.birth.offset[0]==='-'?-offset:offset},
      schoolSettings:c.method==='紫微'?{ziweiYearDivide:'normal'}:{baziQiYunDays:3}};
  }
  function render(r) {
    let b=byId(r.batchId);const spec=b && workbookSpec(b.scope);
    if(b?.status==='OPEN' && !b.known && introKnown(spec)){
      const next={...b,known:true,attemptType:'REVIEW'};if(update(next))b=next;
    }
    if(!b)return topbar('答卷未找到',r.returnTo||{name:'contest'})+'<main class="screen practice-workbook"><div class="card">请返回选案。</div></main>'+tabbar('home');
    const c=selectedCase(b,r.caseId), sealed=b.status==='SEALED';
    const tab=r.tab==='chart'?'chart':r.tab==='original'&&sealed?'original':'answer';
    const title=spec.kind==='contest'?'赛事答卷':'古例对照', back=r.returnTo||backFor(spec);
    const done=spec.cases.reduce((n,item)=>n+progress(b,item),0);
    const tabs=spec.cases.length>1 ? '<div class="practice-round-nav"><label class="sr-only" for="workbook-case-select">切换命例</label>'+
      '<select id="workbook-case-select" data-ui-change="workbookAction(\'case\',this.value)">'+spec.cases.map(item=>
        '<option value="'+item.id+'" '+(item.id===c.id?'selected':'')+'>'+esc(item.title+' · '+item.method+' · '+progress(b,item)+'/'+item.questions.length)+'</option>').join('')+
      '</select><span class="small muted">'+(sealed?'已封存 · ':'')+'全卷 '+done+'/'+spec.cases.reduce((sum,item)=>sum+item.questions.length,0)+'</span></div>' : '';
    const lesson=drillLesson(b.scope,'classic');
    const rowHeader='<div class="spread"><h2>'+esc(c.title)+'</h2><span class="chip">'+
      esc(c.method+(b.lessonViewed?' · 提示后':b.attemptType==='REVIEW'?' · 复盘':''))+'</span></div>';
    const context=spec.kind==='contest'
      ? '<p class="small muted">'+esc(c.author)+' · 2023 第十四届</p><p class="practice-birth">'+esc(c.birth ? c.birth.gender+'命 · '+c.birth.date+' · '+c.birth.statedTime+' · '+c.birth.place : '题设出生资料见协会原卷')+'</p>'+
        '<button type="button" class="paper-link" data-workbook-paper data-ui-click="workbookAction(\'paper\')">看协会原卷 · 第 '+c.questions[0].id.slice(1)+'–'+c.questions.at(-1).id.slice(1)+' 题 ↗</button>'
      : '<p class="small muted">云笈编题 · '+esc(c.source)+'</p><p class="practice-birth">'+esc(c.ask)+'</p>';
    if(sealed && spec.kind==='classic' && tab==='answer' && keyState==='idle')queueMicrotask(loadKey);
    const view='<nav class="practice-choice-row" aria-label="答卷视图">'+
      viewButton('chart',sealed?'原盘':'看盘',tab)+
      (sealed?viewButton('original','原断',tab):'')+
      viewButton('answer',sealed?'答案':'答卷 '+progress(b,c)+'/'+c.questions.length,tab)+'</nav>';
    let body;
    if(tab==='chart') {
      body=spec.kind==='contest'&&!c.birth
        ? '<section class="card"><p>请查协会原卷，以自己的盘完成答卷。</p>'+href(CONTEST_PAPER,'协会原卷')+'</section>'
        : (spec.kind==='classic'?classicBoard(c):chartHTML(c,b.chartDates?.[c.id],sealed))+(sealed?'':chartStrip(b,c));
    }else if(sealed) {
      body=tab==='original'?originalHTML(b,c):resultHTML(b,spec,c.id);
    }else {
      body='<section class="card practice-answer-form">'+(spec.kind==='contest'?'<p class="small muted">照原卷题号选择。选项和原断随答保存。</p>':'')+
        c.questions.map(q=>questionHTML(q,b.responses[q.id])).join('')+'</section>';
    }
    const seal=sealed?'': '<section class="practice-seal"><button type="button" class="act primary" data-workbook-seal '+(complete(b)?'':'disabled')+' data-ui-click="workbookAction(\'seal\')">'+(spec.kind==='contest'?'封存答卷': '封存本案并揭晓')+'</button>'+
      (complete(b)?'':'<button type="button" class="paper-link" data-workbook-pending data-ui-click="workbookAction(\'pending\')">到首道待答题</button>')+
      (!b.known?'<button type="button" class="paper-link" data-ui-click="workbookAction(\'known\')">已知答案，记为复盘</button>':'<p class="small muted">本次按复盘保存。</p>')+
      '</section>';
    return topbar(title,back)+'<main class="screen practice-workbook">'+tabs+
      '<section class="card practice-sheet-head">'+rowHeader+context+
      (lesson?'<button type="button" class="paper-link" data-workbook-guidance data-ui-click="workbookAction(\'lesson\')">'+
        (sealed?'本题研习':'看本题研习提示'+(b.lessonViewed?'（已看）':''))+'</button>':'')+
      view+'</section>'+(sealed?methodSourceHTML(b.methodSources?.[c.id],esc):methodPickerHTML(getState().chartPresets,b.methodSources?.[c.id],{id:'workbook-method-source',action:"workbookAction('methodSource',this.value)",esc}))+body+seal+
      (sealed&&b.studyWeek?'<button type="button" class="act ghost" data-ui-click="'+esc('weeklyAction("open",'+JSON.stringify(b.studyWeek)+')')+'">回本期共修，交换案笺</button>':'')+'</main>'+
      tabbar(sealed?'cases':spec.kind==='contest'?'home':'library');
  }

  function viewButton(tab, label, active) {
    return '<button type="button" class="act ghost '+(tab===active?'wb-on':'')+'" aria-pressed="'+(tab===active)+'" data-workbook-'+tab+
      ' data-ui-click="workbookAction(\'view\',\''+tab+'\')">'+esc(label)+'</button>';
  }
  function currentQuestion(b,c) {
    return c.questions.find(q=>q.id===b.viewedQuestions?.[c.id]) ||
      c.questions.find(q=>!b.responses[q.id]?.choice) || c.questions[0];
  }
  function chartStrip(b,c) {
    const q=currentQuestion(b,c);
    const value=b.responses[q.id]?.choice;
    const label=value===PASS?'未断':value?q.choiceText?.[q.choices.indexOf(value)]||value:'待答';
    return '<div class="practice-chart-strip"><label class="sr-only" for="workbook-current-question">正在查看的题目</label>'+
      '<select id="workbook-current-question" data-ui-change="workbookAction(\'activeQuestion\',this.value)">'+c.questions.map(row=>
      '<option value="'+row.id+'" '+(row.id===q.id?'selected':'')+'>'+esc(c.kind==='contest'?row.title:'本案判断')+'</option>').join('')+'</select>'+
      '<span>'+esc(label)+'</span><button type="button" class="chip" data-workbook-jot data-ui-click="workbookAction(\'jot\')">记原断</button></div>';
  }
  function annotations(row) {
    return (row?.boardNote?'<p>盘注 '+esc(row.boardNote)+'</p>':'')+(row?.timing?'<p>应期 '+esc(row.timing)+'</p>':'');
  }
  function originalHTML(b,c) {
    return '<section class="card"><h2>已封存原断</h2><p class="small muted">'+esc(when(b.sealedAtUtc))+' · '+(b.attemptType==='REVIEW'?'复盘':'本案首断')+
      '</p><ul class="practice-reveal-list">'+c.questions.map(q=>{
        const row=b.responses[q.id];
        const answer=row.choice===PASS?'暂不判断':q.choiceText?.[q.choices.indexOf(row.choice)]||row.choice;
        return '<li><b>'+esc(c.kind==='contest'?q.title:'本案判断')+'</b><span>'+esc(answer)+'</span>'+
          (row.basis?'<p>'+esc(row.basis)+'</p>':'')+annotations(row)+'</li>';
      }).join('')+'</ul></section>';
  }
  function focusQuestion(id) {
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const el=[...document.querySelectorAll('[data-workbook-question]')].find(node=>node.dataset.workbookQuestion===id);
      if(el){el.tabIndex=-1;el.scrollIntoView({block:'center'});el.focus({preventScroll:true});}
    }));
  }
  function jot(b,c) {
    const q=currentQuestion(b,c), row=b.responses[q.id]||{};
    openSheet('<label class="f" for="workbook-jot-choice">判断</label><select id="workbook-jot-choice">'+
      [' ',...q.choices,PASS].map((value)=>{
        const label=value===' '?'稍后选择':value===PASS?'暂不判断':q.choiceText?.[q.choices.indexOf(value)]||value;
        return '<option value="'+value.trim()+'" '+(value===row.choice?'selected':'')+'>'+esc(label)+'</option>';
      }).join('')+'</select><label class="f" for="workbook-jot-basis">原断与依据</label><textarea id="workbook-jot-basis" maxlength="1500">'+
      esc(row.basis||'')+'</textarea>'+
      '<label class="f" for="workbook-jot-board">盘注（可选）</label><input id="workbook-jot-board" maxlength="240" value="'+esc(row.boardNote||'')+'">'+
      '<label class="f" for="workbook-jot-timing">应期（可选）</label><input id="workbook-jot-timing" maxlength="160" value="'+esc(row.timing||'')+'">'+
      '<button type="button" class="act primary" data-workbook-jot-save data-ui-click="workbookAction(\'saveJot\')">保存本题</button>',
      c.kind==='contest'?q.title+' · 原断':'本案原断');
  }
  function questionHTML(q,row) {
    const choice=row?.choice||'';
    return '<fieldset class="practice-question" data-workbook-question="'+esc(q.id)+'"><legend>'+esc(q.title)+'</legend>'+
      '<div class="practice-options '+(q.choiceText?'practice-options-text':'')+'">'+[...q.choices,PASS].map((v,i)=>
        '<button type="button" class="chip '+(v===choice?'on':'')+'" aria-pressed="'+(v===choice)+'" data-choice="'+v+'" data-ui-click="workbookAction(\'choose\',\''+q.id+'|'+v+'\')">'+
          esc(v===PASS?'未断':q.choiceText?.[i]||v)+'</button>').join('')+
      '</div><details class="practice-basis" '+(row?.basis?'open':'')+'><summary>原断与依据（可选）</summary>'+
      '<textarea aria-label="'+esc(q.title)+'原断与依据" maxlength="1500" data-ui-input="workbookNote(\''+q.id+'\',this.value)" placeholder="写下判断依据或应期">'+esc(row?.basis||'')+'</textarea></details></fieldset>';
  }
  function resultHTML(b,spec,caseId) {
    if(spec.kind==='contest')return '<section class="card"><h2>原断已封存</h2><p>按题号查主办方答案，自行对照原断。</p>'+href(CONTEST_ANSWERS,'协会答案公告')+'</section>'+originalHTML(b,selectedCase(b,caseId));
    let a=null;
    try{a=sealStat(b);}catch{}
    if(!a)return '<section class="card"><h2>原断已封存</h2><p class="small muted">'+
      (keyState==='error'||keyState==='ready'?'答案暂未能载入。':'正在读取答案…')+'</p>'+
      (keyState==='error'?'<button class="act ghost" data-ui-click="workbookAction(\'reload\')">重试读取</button>':'')+'</section>';
    return '<section class="card"><h2>'+esc(spec.kind==='contest'?'本卷结果':'原断与验案')+'</h2>'+
      '<p class="practice-pair-result">相合 <b>'+a.correct+'/'+a.total+'</b> · 已答 '+a.answered+'/'+a.total+(b.attemptType==='REVIEW'?' · 复盘':'')+'</p>'+
      (a.trimmed?'<p class="small muted">按当届规则：<b>'+a.trimmed.correct+'/30</b>。去掉最高、最低各一案。</p>':spec.trim?'<p class="small muted">完整作答 40 题才显示当届去高低分成绩。</p>':'')+'</section>'+
      a.rows.filter(row=>row.id===caseId).map(row=>{
        const c=spec.cases.find(x=>x.id===row.id), detail=resultData.CLASSIC_REVEAL[c.id];
        return '<section class="card"><h2>'+esc(c.title)+(spec.trim?' · '+row.correct+'/'+row.total:'')+'</h2>'+
          (spec.kind==='contest'?'<p class="small muted">出题：'+esc(c.author)+' · '+esc(c.method)+'</p>':'')+
          '<ul class="practice-reveal-list">'+row.questions.map(x=>{
            const q=c.questions.find(q=>q.id===x.id), own=b.responses[x.id];
            const word=v=>v===PASS?'暂不判断':q.choiceText?.[q.choices.indexOf(v)]||v;
            return '<li><b>'+esc(spec.kind==='contest'?q.title:'本案判断')+'</b><span>原断 '+esc(word(x.choice))+' · '+(spec.kind==='classic'?'书中反馈':'官方答案')+' '+esc(x.accepted.map(word).join('／'))+'</span>'+
              (own.basis?'<p>'+esc(own.basis)+'</p>':'')+annotations(own)+'</li>';
          }).join('')+'</ul>'+
          (detail?'<div class="practice-original-result"><p><b>书中原断</b>　'+esc(detail.judgment)+'</p><p><b>书中反馈</b>　'+esc(detail.outcome)+'</p><p>'+esc(detail.compare)+'</p></div>':'')+
          '</section>';
      }).join('')+
      '<div class="card practice-source-note">'+(spec.kind==='contest'
        ? '<p class="small muted">主办：香港青年術數家協會。题面与选项见原卷，云笈仅整理答卷与盘面。</p>'+
          href(CONTEST_PAPER,'协会原卷')+href(CONTEST_ANSWERS,'协会答案公告')+href(KEY_ARCHIVE,'官方答案表存档')
        : href(CLASSIC_SOURCE,'《增删卜易》原文（卷四）'))+'</div>'+
      (b.studyWeek?'':'<button class="act ghost" data-workbook-again data-ui-click="workbookAction(\'again\')">再练一遍（复盘）</button>');
  }
  function note(qid,value) {
    const r=getRoute(), b=byId(r.batchId);
    if(r.name!=='workbook'||b?.status!=='OPEN')return;
    const c=selectedCase(b,r.caseId);
    if(!c.questions.some(q=>q.id===qid))return;
    const prior=b.responses[qid]||{choice:'',basis:''};
    update({...b,responses:{...b.responses,[qid]:{...prior,basis:String(value).slice(0,1500)}},viewedQuestions:{...b.viewedQuestions,[c.id]:qid}});
  }
  function action(kind,arg='') {
    const r=getRoute(), b=byId(r.batchId);
    if(r.name!=='workbook'||!b)return;
    const spec=workbookSpec(b.scope),c=selectedCase(b,r.caseId);
    if(kind==='reload' && b.status==='SEALED'){loadKey();return;}
    if(kind==='again' && b.status==='SEALED'){open(b.scope,true);return;}
    if(kind==='paper' && spec.kind==='contest'){go({name:'contestreader',source:'paper',returnTo:r});return;}
    if(kind==='view' && ['chart','answer','original'].includes(arg)){
      jump(b,c,arg);
      if(b.status==='OPEN' && arg==='answer' && b.viewedQuestions?.[c.id])focusQuestion(b.viewedQuestions[c.id]);
      return;
    }
    if(kind==='case'){const dest=spec.cases.find(x=>x.id===arg);if(dest)jump(b,dest,r.tab);return;}
    if(kind==='lesson'){
      const lesson=drillLesson(b.scope,'classic');
      if(!lesson)return;
      if(b.status==='OPEN' && !b.lessonViewed && !update({...b,lessonViewed:true,attemptType:'REVIEW'}))return;
      openSheet(drillLessonHTML(lesson,esc)+(b.status==='OPEN'?'<p class="small muted">本次按提示后研习记录。</p>':''),'本题研习');
      return;
    }
    if(b.status!=='OPEN')return;
    if(kind==='methodSource'){
      if(arg==='__CURRENT')return;const p=getState().chartPresets?.find(x=>x.id===arg);if(arg&&!p)return;
      if(update({...b,methodSources:{...b.methodSources,[c.id]:methodSnapshot(p,methodActual(c,b))}}))rerender();return;
    }
    if(kind==='pending') {
      const pending=spec.cases.find(item=>progress(b,item)<item.questions.length);
      const q=pending?.questions.find(row=>!b.responses[row.id]?.choice);
      if(q){jump(b,pending);focusQuestion(q.id);}
      return;
    }
    if(kind==='activeQuestion' && c.questions.some(q=>q.id===arg)){
      if(update({...b,viewedQuestions:{...b.viewedQuestions,[c.id]:arg}}))rerender();
      return;
    }
    if(kind==='jot'){jot(b,c);return;}
    if(kind==='saveJot'){
      const q=currentQuestion(b,c);
      const choice=document.getElementById('workbook-jot-choice')?.value;
      const basis=document.getElementById('workbook-jot-basis')?.value;
      if(typeof basis!=='string' || !['',...q.choices,PASS].includes(choice))return;
      const boardNote=String(document.getElementById('workbook-jot-board')?.value||'').trim().slice(0,240);
      const timing=String(document.getElementById('workbook-jot-timing')?.value||'').trim().slice(0,160);
      if(update({...b,responses:{...b.responses,[q.id]:{choice,basis:basis.slice(0,1500),boardNote,timing}},
        viewedQuestions:{...b.viewedQuestions,[c.id]:q.id}})){
        closeSheet('replace');rerender();
        document.querySelector('[data-workbook-jot]')?.focus({preventScroll:true});
        toast('已保存本题');
      }
      return;
    }
    if(kind==='date' && spec.kind==='contest' && c.birth){
      if(!arg || calendarDate(arg)!==arg || arg<c.birth.date || arg>'2023-08-08'){
        toast('选择出生后、该届比赛截止前的日期');rerender();return;
      }
      if(update({...b,chartDates:{...b.chartDates,[c.id]:arg}}))rerender();return;
    }
    if(kind==='known'){
      if(update({...b,known:true,attemptType:'REVIEW'}))rerender();
      return;
    }
    if(kind==='choose'){
      const [qid,v]=String(arg).split('|'), q=c.questions.find(x=>x.id===qid);
      if(!q || (v!==PASS && !q.choices.includes(v)))return;
      const old=b.responses[qid];
      if(update({...b,responses:{...b.responses,[qid]:{...old,choice:v,basis:old?.basis||''}},viewedQuestions:{...b.viewedQuestions,[c.id]:qid}})){
        rerender();
        document.querySelector('[data-workbook-question="'+qid+'"] [data-choice="'+v+'"]')?.focus({preventScroll:true});
      }return;
    }
    if(kind==='seal'){
      if(!complete(b)){toast('请完成本案全部题目');return;}
      const next={...b,status:'SEALED',sealedAtUtc:new Date().toISOString(),
        ...(introKnown(spec)?{known:true}:{}),
        attemptType:b.known || introKnown(spec) || b.attemptType==='REVIEW' || prior(spec,b.batchId)?'REVIEW':'FIRST',
        sources:spec.kind==='contest'?{paper:CONTEST_PAPER,answers:CONTEST_ANSWERS,archive:KEY_ARCHIVE}: {original:CLASSIC_SOURCE},
        methodSources:Object.fromEntries(spec.cases.map(c=>{const m=readMethodSnapshot(b.methodSources?.[c.id]);return [c.id,m?{...m,actual:methodActual(c,b)}:null];})),
        sourceCases:spec.cases.map(x=>({id:x.id,author:x.author,method:x.method,birth:x.birth||null,questionIds:x.questions.map(q=>q.id)}))};
      if(!update(next))return;
      countUsage('seal_original');
      rerender();window.scrollTo(0,0);if(spec.kind==='classic')loadKey().then(data=>{if(data)countUsage('reveal_result');});
    }
  }
  function recordLinks(rows, returnTo) {
    return rows.map(b=>{
      const spec=workbookSpec(b.scope),c=spec.cases[0];
      let a;try{a=sealStat(b);}catch{}
      const route={name:'workbook',batchId:b.batchId,caseId:c.id,tab:'answer',returnTo:{name:returnTo}};
      const attrs=returnTo==='cases'?' '+notebookAttrs(esc,{
        text:[spec.title,b.studyWeek,b.studyWeek&&'每周共修',spec.kind==='contest'?'赛事 历届赛事 2023':'古例 六爻',
          ...spec.cases.flatMap(row=>[row.title,row.author,row.ask,row.source,row.hex]),
          ...Object.values(b.responses).map(row=>row.basis)],
        schools:spec.cases.map(row=>row.method),states:[b.status==='SEALED'?'done':'waiting'],
      }):'';
      return '<button type="button" class="paper-link"'+attrs+' data-ui-click="'+esc('go('+JSON.stringify(route)+')')+'"><span>'+
        esc((b.studyWeek?'共修 · ':spec.kind==='contest'?'赛事 · ':'古例 · ')+spec.title+' · '+(a?a.correct+'/'+a.total:b.status==='SEALED'?'已封存':'进行中')+
          (b.attemptType==='REVIEW'?' · 复盘':'')+' · '+when(b.sealedAtUtc||b.createdAtUtc))+'</span></button>';
    }).join('');
  }
  function bookSection(){
    const rows=list();if(!rows.length)return '';
    return '<details class="card audit practice-workbook-records" data-book-group><summary>赛事与古例答卷 · '+rows.length+'</summary><div class="body">'+recordLinks(rows,'cases')+'</div></details>';
  }
  function scoreSection(){
    const rows=list().filter(b=>b.status==='SEALED');
    if(!rows.length)return '';
    if(keyState==='idle')queueMicrotask(loadKey);
    return '<section class="card"><h2>赛事与古例</h2>'+recordLinks(rows.slice(0,8),'score')+'</section>';
  }
  return {open,render,action,note,list,contestEntries,classicList,bookSection,scoreSection,printable};
}
