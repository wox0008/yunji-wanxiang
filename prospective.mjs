import {methodSourceHTML} from './core/method-provenance-ui.mjs';
import { commitState, validateQuestion, validateResolution, resultTruth, compareInvestment, scoreForecast, forecastMetrics, eligibleFusion, latestResolution, safeSourceUrl, pairedComparisons, openExposureKey, openExposureAt, openReadingIndependent } from './core/prospective.mjs?v=R10.6.0';

import { FUSION_DIFFERENCES } from './core/practice-learning.mjs?v=R10.6.0';
import { notebookAttrs } from './core/notebook-search.mjs';

import {sealFreeOriginal} from './core/record-integrity.mjs';

export function createProspective(ctx) {
  const { esc, toast, go, topbar, tabbar } = ctx;
  let pack=null, loading=false, failure='', sealing=false;
  const state=()=>ctx.getState();
  const now=()=>new Date().toISOString();
  const label=v=>({YES:'是',NO:'否',ABSTAIN:'暂不断',EARLY:'11月10日介入',LATER:'11月17日介入',CASH:'暂不介入'}[v]||v||'未选择');
  const date=v=>v?new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Singapore',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(v)):'';
  const eachCase=id=>pack?.cases.find(c=>c.id===id);
  const question=id=>pack?.cases.flatMap(c=>c.questions).find(q=>q.id===id);
  const rows=q=>state().records.filter(r=>r.recordScope==='OPEN_CASE'&&r.openQuestionId===q.id&&String(r.questionSnapshot?.revision)===String(q.revision));
  const latestRows=q=>{const m=new Map();for(const r of rows(q))if(r.openRole==='METHOD')m.set(r.school,r);return [...m.values()];};
  const latestSealed=q=>{const m=new Map();for(const r of rows(q))if(r.openRole==='METHOD'&&r.sealedAtUtc)m.set(r.school,r);return [...m.values()];};
  const resolution=q=>{const r=latestResolution(state().openResolutions||[],q.id,q.revision);const issues=r?.state==='RESOLVED'?validateResolution(q,r,now()):[];return issues.length?{...r,state:'PENDING',validationIssues:issues}:r;};
  const draft=q=>state().openDrafts?.[q.id]||{};
  const closed=q=>Date.now()>=Date.parse(q.closeAtUtc);
  const commit=mutate=>{const r=commitState(state(),ctx.save,mutate);if(!r.ok)toast(r.error);return r.ok;};
  function noteExposure(q) {
    if(openExposureAt(state().openSeen,q))return true;
    return commit(()=>{state().openSeen??={};state().openSeen[openExposureKey(q)]=now();});
  }
  const errorBox=(back={name:'home'})=>topbar('时事待验',back)+`<div class="screen"><div class="card"><h2>${loading?'正在载入题目':'题目暂未载入'}</h2><p class="desc">${loading?'稍候即可开始。':'请重试，已有原断仍保留在卦例本。'}</p>${failure?`<details><summary>查看原因</summary><p>${esc(failure)}</p></details>`:''}<button class="act primary" data-ui-click="prospectiveAction('retry')">重新载入</button></div></div>`+tabbar('home');
  const sources=list=>`<ul class="source-list">${list.map(s=>{const u=safeSourceUrl(s.url);return `<li>${u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>`:esc(s.title)}${s.publishedAt?`<small>${esc(s.publishedAt)}</small>`:''}</li>`;}).join('')}</ul>`;
  const questionRoute=(q,tab='case')=>({name:'opencase',caseId:q.caseId,questionId:q.id,tab});
  const counter=()=>{const q=pack?.cases.flatMap(c=>c.questions)||[];return {questions:q.length,submitted:q.filter(x=>rows(x).some(r=>r.sealedAtUtc)).length,resolved:q.filter(x=>resolution(x)?.state==='RESOLVED').length};};
  function initialize() {
    if (loading) return;
    loading=true;failure='';
    fetch('bank/open-cases-r1.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('题包读取失败');return r.json();}).then(data=>{
      if(data.schema!=='YUNJI_OPEN_CASES_V1'||!Array.isArray(data.cases))throw Error('题包格式不匹配');
      const ids=new Set();for(const c of data.cases)for(const q of c.questions){const e=validateQuestion(q);if(e.length)throw Error(e.join('；'));if(ids.has(q.id))throw Error('题号重复');ids.add(q.id);}
      pack=data;loading=false;(ctx.onDataLoaded||ctx.rerender)();
    }).catch(e=>{loading=false;failure=e.message;(ctx.onDataLoaded||ctx.rerender)();});
  }
  function homeEntry() {
    return `<button data-ui-click="go({name:'openbank'})"><span class="home-topic-text"><b>时事待验</b><small>谋事 · 求财 · 择时</small></span><svg class="home-topic-cue" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 3 4 4-4 4"/></svg></button>`;
  }

  function renderList(back={name:'home'}) {
    if(!pack)return errorBox(back);
    const n=counter();
    return topbar('时事待验',back)+`<div class="screen open-list"><div class="open-intro"><p class="eyebrow">云笈原创</p><h2>先立一断，再等应验</h2><p class="desc">同一人物，分开问谋事、求财与择时。</p><p class="small muted">${pack.cases.length} 案 · ${n.questions} 问 · 已立断 ${n.submitted} 问</p></div>
      ${pack.cases.map(c=>`<button class="open-person" data-ui-click="prospectiveAction('case','${c.id}')"><span class="open-person-name">${esc(c.person)}</span><span><strong>${esc(c.title)}</strong><small>${esc(c.subtitle)}</small></span><span aria-hidden="true">›</span></button>`).join('')}
      <details class="card"><summary>怎样练这一类题</summary><p class="desc">先核对案情，选一法独断。需要合参时，先保存各法原断，再记录取舍。到期按题目约定验案，未决继续保留。</p><p class="small muted">${esc(pack.submissionLabel)}。之后仍可研习，记录另标复盘；不回写首次原断。</p></details>${ctx.legalFooter()}</div>`+tabbar('home');
  }
  function rules(q) {
    return `<details class="card open-rules"><summary>本题怎么判</summary><ol>${q.conditions.map(c=>`<li>${esc(c)}</li>`).join('')}</ol><p class="small muted">首轮立断截至 ${date(q.closeAtUtc)}（新加坡时间）。</p></details>`;
  }
  function birthInfo(c) {
    const b=c.birth,choice=state().openBirthChoices?.[c.id];
    return `<details class="card"><summary>本命资料</summary><p>${esc(b.date)} · ${esc(b.time||choice?.time||'时辰未定')} · ${esc(b.place)}</p><p class="desc">${esc(b.note)}</p>${!b.time&&b.candidateTime?`<button class="act ghost" data-ui-click="prospectiveAction('birth','${c.id}')">${choice?'已采用传记时间':esc(b.candidateLabel)}</button>`:''}<p class="small muted">人物本命只作为相应人物的参照，不代作公司或求测者的本命。</p>${sources(b.sources)}</details>`;
  }
  function eightSteps() {
    return `<details class="card"><summary>八步合参规则</summary><ol class="open-eight"><li>问清所占：主体、目标、期限。</li><li>核实背景：事实与待核信息分开。</li><li>选适用方法：不为凑数强配本命。</li><li>固定输入：资料、时辰、起卦方式留存。</li><li>依原法排盘：盘面和口径一起保存。</li><li>各法独断：先存原断，再看其他意见。</li><li>合参取舍：说清相合、相悖与主次。</li><li>到期验案：应验、失验、未决都保留。</li></ol></details>`;
  }
  function renderCase(route) {
    if(!pack)return errorBox(route.returnTo||{name:'openbank'});
    const c=eachCase(route.caseId);if(!c)return topbar('案卷未找到',{name:'openbank'})+`<div class="screen"><p>请返回题库重新选择。</p></div>`;
    const q=c.questions.find(x=>x.id===route.questionId)||c.questions[0],tab=route.tab||'case';
    if(rows(q).some(r=>r.sealedAtUtc)&&(tab==='verify'||tab==='reading'&&draft(q).fusionOpen)&&!noteExposure(q)){
      return topbar(c.person,{name:'openbank'})+'<div class="screen"><p class="note">本机记录暂不能保存，请恢复后再查看原断。</p></div>'+tabbar('home');
    }
    const statuses=resolution(q),sealed=rows(q).some(r=>r.sealedAtUtc);
    return topbar(c.person,route.returnTo||{name:'openbank'})+`<div class="screen open-case">
      <label class="sr-only" for="open-question">选择本案问题</label><select id="open-question" class="open-question-select" data-ui-change="prospectiveAction('question',this.value)">${c.questions.map(x=>`<option value="${x.id}" ${x.id===q.id?'selected':''}>${esc(x.label)} · ${esc(x.prompt)}</option>`).join('')}</select>
      <div class="open-question-heading"><div class="row"><span class="chip">云笈原创</span><span class="chip ${statuses?.state==='RESOLVED'?'green':'orange'}">${statuses?.state==='RESOLVED'?'已验':statuses?.state==='DISPUTED'?'存疑':sealed?'已立断 · 待验':'待立断'}</span></div><h2>${esc(q.prompt)}</h2><p class="small muted">观察至 ${esc(q.deadlineLabel)}</p></div>
      <nav class="open-tabs" aria-label="案内页面">${[['case','案情'],['reading','推演'],['verify','验案']].map(([key,title])=>`<button ${tab===key?'aria-current="page"':''} class="${tab===key?'on':''}" data-ui-click="prospectiveAction('tab','${q.id}|${key}')">${title}</button>`).join('')}</nav>
      ${tab==='case'?renderFacts(c,q):tab==='reading'?renderReading(c,q):renderVerification(c,q)}
      ${ctx.legalFooter()}</div>`+tabbar('home');
  }
  function renderFacts(c,q) {
    return `<div class="card"><h3>眼下知道什么</h3>${c.facts.map(f=>`<p class="desc">${esc(f)}</p>`).join('')}<details><summary>资料出处</summary>${sources(q.sources)}<p class="small muted">背景整理于 ${date(q.backgroundAsOfUtc)}。题目由 WOX 原创设问，事实资料归其原来源。</p></details></div>${rules(q)}${birthInfo(c)}${eightSteps()}
      <button class="act primary" data-ui-click="prospectiveAction('tab','${q.id}|reading')">${rows(q).length?'继续推演':'选法立断'}</button>`;
  }
  function methodsFor(c) {return c&&(c.birth.time||state().openBirthChoices?.[c.id]?.time)?['六爻','梅花','奇门','八字','紫微']:['六爻','梅花','奇门'];}
  function answerChoices(q,prefix,value) {
    const items=q.kind==='TIMING'?q.options:[{value:'YES',label:'是'},{value:'NO',label:'否'}];
    return `<div class="seg open-answer">${[...items,{value:'ABSTAIN',label:'暂不断'}].map(x=>`<button type="button" class="${x.value===value?'on':''}" data-ui-click="prospectiveAction('answer','${q.id}|${prefix}|${x.value}')">${esc(x.label)}</button>`).join('')}</div>`;
  }
  function renderReading(c,q) {
    const d=draft(q),records=latestRows(q),sealed=latestSealed(q),fusionOk=eligibleFusion(sealed,q).ok;
    const baseline=rows(q).find(r=>r.openRole==='BASELINE'&&r.sealedAtUtc);
    const late=closed(q)?`<p class="note">首轮已截止。本次可继续研习，另记为复盘。</p>`:'';
    const notes=methodsFor(c).length===3?`<p class="small muted">本命时辰尚未选定；${c.birth.candidateTime?'可在案情页查看并采用传记时间。':'八字、紫微先保留空缺。'}</p>`:'';
    const copies=state().openDraftsArchive?.[q.id]||[];
    const archives=copies.length?'<details class="card"><summary>另存草稿 · '+copies.length+'</summary>'+
      copies.map(row=>'<p class="small">'+esc(date(row.archivedAtUtc)+' · '+String(row.draft.baselineText||row.draft.fusionText||row.draft.resultNote||'本题草稿').slice(0,100))+'</p>'+
        '<button type="button" class="paper-link" data-ui-click="'+esc('prospectiveAction("restoreDraft",'+JSON.stringify(q.id+'|'+row.id)+')')+'">恢复此稿</button>').join('')+'</details>':'';
    return `${late}<div class="card"><h3>先各自断，再合参</h3><div class="open-methods">${methodsFor(c).map(s=>{const r=records.find(x=>x.school===s);return `<button data-ui-click="prospectiveAction('method','${q.id}|${s}')"><strong>${s}</strong><small>${r?.sealedAtUtc?'已存 · 可另起':r?'继续本盘':'起盘立断'}</small></button>`;}).join('')}</div>${notes}<p class="small muted">${sealed.length} 门已存原断。查看其他原断后的补断另作标记。</p></div>
      <details class="card" ${d.baselineOpen?'open':''}><summary data-ui-click="prospectiveAction('baselineOpen','${q.id}')">${baseline?'现实判断已存':'先记现实判断（可选）'}</summary>${baseline?`<p class="desc">已独立记录，合参时一起对照。</p>`:`<label class="f">只据现实资料，你怎样判断</label>${answerChoices(q,'baseline',d.baselineAnswer)}<textarea id="open-baseline" aria-label="现实判断依据" data-ui-input="prospectiveInput('${q.id}','baselineText',this.value)" placeholder="写下现实条件与判断依据">${esc(d.baselineText||'')}</textarea><button class="act ghost" data-ui-click="prospectiveAction('saveBaseline','${q.id}')">保存现实判断</button>`}</details>
      ${sealed.length?`<details class="card" data-open-originals data-ui-toggle="if(this.open) prospectiveAction('seen','${q.id}')"><summary>查看已存原断</summary>${openExposureAt(state().openSeen,q)?sealed.map(r=>`<div class="open-original"><b>${esc(r.school)} · ${esc(label(r.reading.answer))}</b><p>${esc(r.reading.text)}</p><small>${date(r.sealedAtUtc)}${!openReadingIndependent(r,state().openSeen)?' · 参阅后补断':''}</small><button class="act ghost" data-ui-click="prospectiveAction('record','${r.id}')">看原盘</button></div>`).join(''):'<p class="small muted">打开后，本题后续作答记为参阅。</p>'}</details>`:''}
      ${d.fusionOpen?renderFusion(q,sealed):`<button class="act primary" data-ui-click="prospectiveAction('fusion','${q.id}')" ${fusionOk?'':'disabled'}>${fusionOk?'进入合参':'保存两门原断后合参'}</button>`}
      ${archives}${rules(q)}${eightSteps()}`;
  }
  function renderFusion(q,records) {
    const d=draft(q),prior=rows(q).filter(r=>r.openRole==='FUSION');
    return `<div class="card open-fusion"><h3>存其相合，辨其相悖</h3><div class="open-comparison">${records.map(r=>`<div><b>${esc(r.school)} · ${esc(label(r.reading.answer))}</b><p>${esc(r.reading.text)}</p></div>`).join('')}</div>
      <label class="f" for="open-primary">以何法为主</label><select id="open-primary" data-ui-change="prospectiveInput('${q.id}','primary',this.value)"><option value="">请选择主法</option>${records.map(r=>`<option value="${r.id}" ${d.primary===r.id?'selected':''}>${esc(r.school)}</option>`).join('')}</select>
      <label class="f">合参结论</label>${answerChoices(q,'fusion',d.fusionAnswer)}<label class="f" for="open-fusion-text">为何这样取舍</label><textarea id="open-fusion-text" data-ui-input="prospectiveInput('${q.id}','fusionText',this.value)" placeholder="哪些依据相合，哪里相悖，为什么采用这一个结论">${esc(d.fusionText||'')}</textarea><label class="f" for="open-window">应期与条件（选填）</label><input type="text" id="open-window" value="${esc(d.fusionWindow||'')}" data-ui-input="prospectiveInput('${q.id}','fusionWindow',this.value)" placeholder="写在本题期限内的观察节点">
      <details class="audit"><summary>补记新增依据与分歧</summary><div class="body"><label class="f" for="open-difference">分歧所在</label><select id="open-difference" data-ui-change="prospectiveInput('${q.id}','fusionDifference',this.value)"><option value="">可不选</option>${Object.entries(FUSION_DIFFERENCES).map(([k,v])=>`<option value="${k}" ${d.fusionDifference===k?'selected':''}>${esc(v)}</option>`).join('')}</select><label class="f" for="open-new-evidence">新增依据</label><textarea id="open-new-evidence" maxlength="1200" data-ui-input="prospectiveInput('${q.id}','fusionEvidence',this.value)">${esc(d.fusionEvidence||'')}</textarea></div></details>
      <button class="act primary" data-ui-click="prospectiveAction('saveFusion','${q.id}')">${prior.length?'另存合参修订':'封存合参，留待验案'}</button><p class="small muted">${prior.length?'此前合参原断保留。': '原断及取舍一起保存，之后修订另留一条。'}</p></div>`;
  }
  function openFusionJourney(record) {
    if(record.openRole!=='FUSION')return '';
    const methods=(record.methodSeals||[]).flatMap(ref=>{
      const row=state().records.find(r=>r.id===ref.recordId && r.sealHash===ref.sealHash);
      if(!row)return [];
      const target={name:'openrecord',id:row.id,returnTo:{name:'openrecord',id:record.id,returnTo:{name:'cases'}}};
      const title=(row.id===record.primaryMethod?'主法 · ':'')+row.school+' · '+label(row.reading?.answer);
      return ['<li><button type="button" class="paper-link" data-ui-click="'+esc('go('+JSON.stringify(target)+')')+'">'+esc(title)+'</button><p>'+esc(row.reading?.text)+'</p></li>'];
    });
    const result=scoreForecast(record,resolution(record.questionSnapshot));
    const wording={PENDING:'待验',DISPUTED:'存疑',REVIEW:'复盘',CORRECT:'应验',INCORRECT:'未应验',ABSTAINED:'暂不断',TIMING_MATCH:'择时符合',TIMING_MISS:'择时未符'};
    return '<details class="card audit practice-fusion-journey"><summary>改断经过</summary><div class="body"><ol>'+methods.join('')+
      (record.fusionEvidence?'<li><b>新增依据</b><p>'+esc(record.fusionEvidence)+'</p></li>':'')+
      (record.fusionDifference?'<li><b>分歧所在</b><p>'+esc(FUSION_DIFFERENCES[record.fusionDifference])+'</p></li>':'')+
      '<li><b>合参取舍</b><p>'+esc(record.reading?.text)+'</p></li><li><b>验案结果</b><p>'+esc(wording[result.state]||'待验')+'</p></li></ol></div></details>';
  }
  function recordPanel(record, returnTo) {
    const q=record.questionSnapshot;
    if(!noteExposure(q))return topbar('原断暂不可查看',returnTo||{name:'cases'})+
      '<div class="screen"><p class="note">本机记录暂不能保存，请恢复后再查看原断。</p></div>'+tabbar('cases');
    return topbar(`${record.school}原断`,returnTo||questionRoute(q,'reading'))+`<div class="screen">${record.chart?ctx.boardHTML(record):''}<div class="card"><h2>${esc(q.prompt)}</h2><p><b>${esc(label(record.reading?.answer))}</b></p><p class="open-preserve">${esc(record.reading?.text)}</p><p class="small muted">${date(record.sealedAtUtc)} · 原断已存</p></div>${record.openRole==='METHOD'?methodSourceHTML(record.methodSource,esc):''}${openFusionJourney(record)}${ctx.followUpHTML?.(record)||''}
    <button type="button" class="act ghost" data-ui-click="${esc('go('+JSON.stringify(questionRoute(q,'verify'))+')')}">核对结果</button></div>`+tabbar('cases');
  }
  function renderVerification(c,q) {
    const rs=rows(q).filter(r=>r.sealedAtUtc),r=resolution(q),d=draft(q),due=Date.now()>=Date.parse(q.endAtUtc);
    const results=rs.map(x=>({record:x,score:scoreForecast(x,r)}));
    const resultLabel=s=>({PENDING:'待验',DISPUTED:'存疑',REVIEW:'复盘',CORRECT:'应验',INCORRECT:'未应验',ABSTAINED:'暂不断',TIMING_MATCH:'择时符合',TIMING_MISS:'择时未符'}[s]||s);
    const price=q.rule.type==='PRICE_RETURN'||q.rule.type==='ENTRY_COMPARISON';
    return `<div class="card"><h3>${r?.state==='RESOLVED'?'本机验案记录':due?'可以核对结果了':'原断留存，静候应期'}</h3><p class="desc">${due?'按本题约定录入结果和出处，先核资料再验断。':`观察至 ${esc(q.deadlineLabel)}；现在不生成成败。`}</p>
      ${results.length?results.map(({record:x,score:s})=>`<div class="open-result-row"><span>${esc(x.school)} · ${esc(label(x.reading.answer))}</span><b>${resultLabel(s.state)}</b></div>`).join(''):`<p class="small muted">尚未立断。先到推演页保存判断。</p>`}
      ${r?.validationIssues?.length?`<p class="note">已有验案记录待核：${r.validationIssues.map(esc).join('；')}。原记录保留。</p>`:''}
      ${r?`<p class="desc open-preserve">${esc(r.note)}</p>${sources((r.sources||[]).map((url,i)=>({url,title:`验案来源 ${i+1}`})))}`:''}</div>
      ${due?`<details class="card" ${d.resolveOpen?'open':''}><summary>登记结果${r?'或补充更正':''}</summary>
      ${price?`<p class="small muted">按未复权价格填写；拆股和现金分红另记，不重复复权。</p><div class="open-price-grid">${[['early','11月10日开盘'],['later','11月17日开盘'],['exit','12月31日收盘'],['earlySplit','介入后拆股倍数'],['laterSplit','11月17日介入拆股倍数'],['earlyDividend','每初始股现金分红'],['laterDividend','11月17日介入每股分红']].filter(([key])=>q.kind==='TIMING'||!key.startsWith('later')).map(([key,title])=>`<label>${title}<input type="number" step="any" min="0" id="open-price-${key}" value="${esc(d['price_'+key]??(key.includes('Split')?1:key.includes('Dividend')?0:''))}" data-ui-input="prospectiveInput('${q.id}','price_${key}',this.value)"></label>`).join('')}</div>`:`<label class="f" for="open-truth">核实结果</label><select id="open-truth" data-ui-change="prospectiveInput('${q.id}','truth',this.value)"><option value="">请选择</option><option value="YES" ${d.truth==='YES'?'selected':''}>是</option><option value="NO" ${d.truth==='NO'?'selected':''}>否</option></select><label class="f" for="open-event-date">相关事件日期（选填）</label><input type="date" id="open-event-date" value="${esc(d.eventDate||'')}" data-ui-input="prospectiveInput('${q.id}','eventDate',this.value)">`}
      <label class="f" for="open-sources">依据链接${q.rule.minimumSources>1?'（双方官方各一条）':''}</label><textarea id="open-sources" data-ui-input="prospectiveInput('${q.id}','sources',this.value)" placeholder="每行一个链接">${esc(d.sources||'')}</textarea><label class="f" for="open-result-note">结果与依据</label><textarea id="open-result-note" data-ui-input="prospectiveInput('${q.id}','resultNote',this.value)">${esc(d.resultNote||'')}</textarea><label class="open-check"><input type="checkbox" id="open-confirm" ${d.confirmed?'checked':''} data-ui-change="prospectiveInput('${q.id}','confirmed',this.checked)">已按本题全部结案条件核对</label><button class="act primary" data-ui-click="prospectiveAction('resolve','${q.id}')">保存验案</button><p class="small muted">这是本机自录结果，来源链接不会自动变成核实结论。</p></details>`:''}
      <details class="card"><summary>资料不足或有争议</summary><label class="f" for="open-dispute">说明原因</label><textarea id="open-dispute" data-ui-input="prospectiveInput('${q.id}','disputeNote',this.value)">${esc(d.disputeNote||'')}</textarea><div class="row"><button class="act ghost" data-ui-click="prospectiveAction('dispute','${q.id}')">记为存疑</button><button class="act ghost" data-ui-click="prospectiveAction('pending','${q.id}')">继续待验</button></div></details>
      ${rs.length?ctx.followUpHTML?.(rs.at(-1))||'':''}
      ${rules(q)}<details class="card"><summary>原断与修订留档</summary><p class="small muted">${esc(pack.localSealNote)}</p>${rs.map(x=>`<div class="open-original"><b>${esc(x.school)} · ${esc(label(x.reading.answer))}</b><p class="open-preserve">${esc(x.reading.text)}</p><small>${date(x.sealedAtUtc)}${closed(q)&&Date.parse(x.sealedAtUtc)>=Date.parse(q.closeAtUtc)?' · 截止后复盘':''}</small><details><summary>保存信息</summary><code>${esc(x.sealHash)}</code></details></div>`).join('')}<p class="small muted">验案修订 ${(state().openResolutions||[]).filter(x=>x.questionId===q.id).length} 条，旧条目保留。</p></details>`;
  }
  function makeRecord(c,q,school,role) {
    const seq=(Number(state().seq)||0)+1;
    const seen=openExposureAt(state().openSeen,q);
    return {id:`P${seq}`,kind:'real',caseId:c.id,recordScope:'OPEN_CASE',openCaseId:c.id,openQuestionId:q.id,openRole:role,
      groupId:q.id,questionSnapshot:structuredClone(q),caseSnapshot:{person:c.person,facts:c.facts,sources:c.sources,birth:c.birth},questionText:q.prompt,questionType:'OPEN_PROSPECTIVE',windowEnd:q.endAtUtc,
      createdAt:now(),castTimeUtc:now(),castTimeLocked:false,school,status:'casting',independent:role==='FUSION'?true:!seen,
      openAttempt:closed(q)?'REVIEW':rows(q).some(r=>r.school===school&&r.sealedAtUtc)?'REVISION':'FIRST'};
  }
  function startMethod(q,school) {
    const c=eachCase(q.caseId);if(!methodsFor(c).includes(school)){toast('本命资料尚不完整');return;}
    const pending=rows(q).find(r=>r.school===school&&!r.sealedAtUtc);if(pending){go({name:pending.chart?'board':'cast',id:pending.id});return;}
    const r=makeRecord(c,q,school,'METHOD');
    const birth={...c.birth,...state().openBirthChoices?.[c.id]};
    r.draft={school,method:school==='六爻'?'yao':school==='梅花'||school==='奇门'?'time':'natal',seed:null,tosses:[],spin:false,gender:'男',birthDate:birth.date||c.birth.date,birthTime:birth.time||'',birthZone:c.birth.timeZone,birthSource:c.birth.sources.map(s=>s.url).join('\n')};
    r.natalReference={...birth,timeZone:c.birth.timeZone};
    if(commit(()=>{state().seq=(Number(state().seq)||0)+1;state().records.push(r);}))go({name:'cast',id:r.id});
  }
  function sealEligibility(record,atUtc) {
    const q=record.questionSnapshot;
    return {independent:record.openRole==='FUSION'||!openExposureAt(state().openSeen,q),
      openAttempt:Date.parse(atUtc)>=Date.parse(q?.closeAtUtc)?'REVIEW':record.openAttempt};
  }
  function input(qid,key,value) {
    if(!question(qid))return;
    commit(()=>{state().openDrafts??={};state().openDrafts[qid]??={};state().openDrafts[qid][key]=value;});
  }
  async function saveReading(q,role) {
    if(sealing)return;sealing=true;
    try {
      const c=eachCase(q.caseId),d=draft(q),isFusion=role==='FUSION';
      const prefix=isFusion?'fusion':'baseline',answer=d[prefix+'Answer'],text=String(d[prefix+'Text']||'').trim();
      const options=q.kind==='TIMING'?q.options.map(x=>x.value):['YES','NO'];
      if(![...options,'ABSTAIN'].includes(answer))throw Error('先选判断，或暂不断');
      if(answer!=='ABSTAIN'&&!text)throw Error('请先写下依据');
      const originals=latestSealed(q);
      if(isFusion){const e=eligibleFusion(originals,q);if(!e.ok)throw Error(e.reason);if(!originals.some(r=>r.id===d.primary))throw Error('请选择主法');}
      const r=makeRecord(c,q,isFusion?'合参':'现实判断',role);
      r.status='waiting';r.sealedAtUtc=now();r.reading={answer,text,timingText:d.fusionWindow||''};
      Object.assign(r,sealEligibility(r,r.sealedAtUtc));
      if(isFusion){
        r.primaryMethod=d.primary;
        r.methodSeals=originals.map(x=>({recordId:x.id,school:x.school,sealHash:x.sealHash}));
        r.fusionDifference=Object.hasOwn(FUSION_DIFFERENCES,d.fusionDifference)?d.fusionDifference:null;
        r.fusionEvidence=String(d.fusionEvidence||'').trim().slice(0,1200);
      }
      Object.assign(r,await sealFreeOriginal(r));
      if(r.independent!==sealEligibility(r,r.sealedAtUtc).independent)throw Error('参阅状态已变，请重新核对后封存');
      r.id='P'+((Number(state().seq)||0)+1);
      if(commit(()=>{state().seq=(Number(state().seq)||0)+1;state().records.push(r);state().openDrafts??={};state().openDrafts[q.id]={...d,fusionOpen:false};})){toast(isFusion?'合参已存，留待验案':'现实判断已保存');go(questionRoute(q,isFusion?'verify':'reading'));}
    } catch(e){toast(e.message);} finally {sealing=false;}
  }
  function settle(q,kind) {
    const d=draft(q),r={id:crypto.randomUUID(),questionId:q.id,questionRevision:q.revision,state:kind,truth:d.truth||null,confirmed:!!d.confirmed,eventDate:d.eventDate||null,observedAtUtc:now(),sources:String(d.sources||'').split(/\n/).map(s=>s.trim()).filter(Boolean),note:kind==='RESOLVED'?String(d.resultNote||'').trim():String(d.disputeNote||'').trim(),sourceType:'USER_RECORDED'};
    if(q.rule.type==='PRICE_RETURN'||q.rule.type==='ENTRY_COMPARISON'){
      r.prices={};for(const key of ['early','later','exit','earlySplit','laterSplit','earlyDividend','laterDividend']){const raw=d['price_'+key];r.prices[key]=raw==null||raw===''?(key.includes('Split')?1:key.includes('Dividend')?0:NaN):Number(raw);}
    }
    const errors=validateResolution(q,r,now());if(errors.length){toast(errors[0]);return;}
    if(kind==='RESOLVED')r.truth=resultTruth(q,r);
    if(commit(()=>{state().openResolutions??=[];state().openResolutions.push(r);})){toast(kind==='RESOLVED'?'验案已记录':kind==='DISPUTED'?'已保留争议':'继续待验');go(questionRoute(q,'verify'));}
  }
  async function action(name,arg='') {
    if(name==='retry'){initialize();return;}
    if(name==='case'){const c=eachCase(arg);if(c)go(questionRoute(c.questions[0]));return;}
    if(name==='birth'){
      const c=eachCase(arg);if(c?.birth.candidateTime&&commit(()=>{state().openBirthChoices??={};state().openBirthChoices[c.id]={time:c.birth.candidateTime,precision:'BIOGRAPHY_REPORTED',adoptedAtUtc:now()};})){toast('已采用传记时间；会随本命原断记录');ctx.rerender();}return;
    }
    if(name==='record'){const r=state().records.find(x=>x.id===arg);if(r)go({name:'openrecord',id:r.id});return;}
    const [qid,a,b]=String(arg).split('|'),q=question(qid);if(!q)return;
    if(name==='question'){go(questionRoute(q));return;}
    if(name==='tab'){go(questionRoute(q,a));return;}
    if(name==='method'){startMethod(q,a);return;}
    if(name==='restoreDraft'){
      const copies=state().openDraftsArchive?.[q.id]||[],index=copies.findIndex(r=>r.id===a);
      if(index<0)return;
      if(commit(()=>{
        const incoming=copies[index],local=state().openDrafts?.[q.id];
        const next=copies.filter(r=>r!==incoming);
        if(local&&!next.some(r=>JSON.stringify(r.draft)===JSON.stringify(local))){
          next.push({id:crypto.randomUUID(),draft:local,archivedAtUtc:now()});
        }
        state().openDrafts??={};state().openDrafts[q.id]=incoming.draft;
        state().openDraftsArchive[q.id]=next;
      })){toast('已恢复此稿，当前稿另存');ctx.rerender();}
      return;
    }
    if(name==='seen'){
      if(openExposureAt(state().openSeen,q))return;
      if(noteExposure(q)){
        ctx.rerender();
        const panel=document.querySelector('[data-open-originals]');if(panel)panel.open=true;
      }else{
        const panel=document.querySelector('[data-open-originals]');if(panel)panel.open=false;
      }
      return;
    }
    if(name==='baselineOpen'){return;}
    if(name==='answer'){input(q.id,a+'Answer',b);if(a==='baseline')input(q.id,'baselineOpen',true);ctx.rerender();return;}
    if(name==='fusion'){
      const check=eligibleFusion(latestSealed(q),q);if(!check.ok){toast(check.reason);return;}
      if(noteExposure(q)&&commit(()=>{state().openDrafts??={};state().openDrafts[q.id]={...draft(q),fusionOpen:true};}))ctx.rerender();return;
    }
    if(name==='saveBaseline'){await saveReading(q,'BASELINE');return;}
    if(name==='saveFusion'){await saveReading(q,'FUSION');return;}
    if(name==='resolve')settle(q,'RESOLVED');
    if(name==='dispute')settle(q,'DISPUTED');
    if(name==='pending')settle(q,'PENDING');
  }
  function scoreSection() {
    const metrics=forecastMetrics(state().records,state().openResolutions||[],now(),state().openSeen),
      paired=pairedComparisons(state().records,state().openResolutions||[],now(),state().openSeen),n=counter(),pct=v=>v==null?'—':(v*100).toFixed(1)+'%';
    return `<div class="card"><h2>时事待验</h2><p class="desc">已立断 ${n.submitted} 题 · 已登记结果 ${n.resolved} 题</p>${metrics.length?`<div class="open-metrics">${metrics.map(m=>`<div><b>${esc(m.arm)}</b><span>已决 ${m.resolved} · 待验 ${m.pending} · 存疑 ${m.disputed}</span><span>已答准确率 ${pct(m.accuracy)} · 覆盖率 ${pct(m.coverage)}</span><details><summary>细项</summary><p>敏感性／召回率 ${pct(m.sensitivity)} · 特异性 ${pct(m.specificity)}</p><p>择时 ${m.timingMatched}/${m.timing} · 修订 ${m.revisions} · 参阅后补断 ${m.referenced}</p></details></div>`).join('')}</div>`:`<p class="small muted">结果尚未成熟，暂不计算命中。</p>`}${paired.length?`<details class="open-paired"><summary>同题合参对照</summary><p class="desc">只比较相同题目、首次原断；两边都有明确判断的已决题才计算差值。</p>${paired.map(p=>`<p><b>${esc(p.arm)}与合参</b><br>共同已决 ${p.eligible} 题 · 共同已答 ${p.answered} 题<br>单法应验 ${p.singleCorrect}，合参应验 ${p.fusionCorrect}；差值 ${p.delta==null?'—':(p.delta>0?'+':'')+(p.delta*100).toFixed(1)+' 个百分点'}<br>仅合参应验 ${p.fusionOnly} · 仅单法应验 ${p.singleOnly}</p>`).join('')}</details>`:''}<details><summary>统计口径</summary><p class="desc">每题每法只取首次原断；修订、重复导入、参阅后补断另列。未知结果不算错，弃权保留并计入覆盖率分母。敏感性即召回率，与特异性均基于已答已决题。择时单列。本机自录练习不等于方法效度证明；同一人物的多题也不是独立人物样本。</p></details></div>`;
  }
  function bookSection() {
    const records = state().records.filter(r=>r.recordScope==='OPEN_CASE' && r.questionSnapshot).slice().reverse();
    return '<section data-book-group><h2 class="notebook-group-title">时事待验</h2>'+records.map(r=>{
      const q = r.questionSnapshot;
      const checked = resolution(q)?.state==='RESOLVED';
      const due = !!r.sealedAtUtc && !checked && Date.now()>=Date.parse(q.endAtUtc);
      const attrs = notebookAttrs(esc,{
        text:[q.prompt,q.label,r.caseSnapshot?.person,r.reading?.text,r.fusionEvidence,FUSION_DIFFERENCES[r.fusionDifference],...(r.reading?.lineNotes||[]).map(n=>n.text),...(r.reading?.timingCandidates||[]).map(c=>c.text)],
        schools:[r.school],states:[checked?'done':'waiting',due&&'verify'],
      });
      const target = r.sealedAtUtc ? {name:'openrecord',id:r.id,returnTo:{name:'cases'}} : {name:r.chart?'board':'cast',id:r.id};
      return `<div class="caseitem notebook-open-row" ${attrs}>
        <button type="button" class="paper-link" data-ui-click="${esc('go('+JSON.stringify(target)+')')}"><b>${esc(q.prompt)}</b><small>${esc(r.school||'待选方法')} · ${checked?'已验':r.sealedAtUtc?'原断已存':'继续立断'}</small></button>
        ${due?`<button type="button" class="chip" data-ui-click="${esc('go('+JSON.stringify({...questionRoute(q,'verify'),returnTo:{name:'cases'}})+')')}">去验案</button>`:''}
      </div>`;
    }).join('')+'</section>';
  }
  function info(){return {status:pack?'ready':loading?'loading':'error',failure,caseCount:pack?.cases.length||0,questionCount:pack?.cases.flatMap(c=>c.questions).length||0,version:pack?.version};}
  return {init:initialize,renderList,renderCase,renderRecord:(id,returnTo)=>{const r=state().records.find(x=>x.id===id);return r?.recordScope==='OPEN_CASE'&&r.questionSnapshot?recordPanel(r,returnTo):topbar('原断未找到',{name:'cases'})+'<div class="screen"><div class="card"><p>请返回卦例本重新选择。</p></div></div>'+tabbar('cases');},homeEntry,scoreSection,bookSection,action,input,info,question,sealEligibility,methodsForRecord:r=>methodsFor(eachCase(r.openCaseId)),afterSeal:r=>go(questionRoute(r.questionSnapshot,'reading')),openRecord:r=>go(questionRoute(r.questionSnapshot,'verify'))};
}
