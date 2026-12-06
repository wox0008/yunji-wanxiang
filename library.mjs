import {matchesLibraryQuery,topicSearchQuery} from './core/library-search.mjs';
import { validateCatalog } from './core/library-catalog.mjs';
import { PAPER_ARCHIVE } from './core/reference-workbooks.mjs?v=R10.5.7';

export function createLibrary({esc,rerender,onDataLoaded}) {
  let status='idle',data=null,error='';
  async function init(force=false){
    if(status==='loading'||(status==='ready'&&!force))return;
    status='loading';error='';
    try{
      const r=await fetch('bank/library-catalog.json',{cache:'no-store'});
      if(!r.ok)throw Error('目录读取失败');
      data=validateCatalog(await r.json());status='ready';
    }catch(e){data=null;status='error';error=e.message;}
    (onDataLoaded||rerender)();
  }
  const cue='<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 3 4 4-4 4"/></svg>';
  const CONTEST = {
    title: '2023 年第 14 届全球算命师大赛',
    organizer: '香港青年術數家協會',
    paper: 'https://hkjfma.org/?p=10091',
    answers: 'https://hkjfma.org/?p=10105',
    practice: 'https://shunshi.ai/zh-tw/fortune-teller-contest/2023',
    archive: 'https://shunshi.ai/zh-tw/fortune-teller-contest',
    transcription: 'https://github.com/ChenJiangxi/BaziQA/blob/e702b813b0161e658897c1bb3c0dc09a37640b7c/data/contest8_2023.json',
    license: 'https://github.com/ChenJiangxi/BaziQA/blob/e702b813b0161e658897c1bb3c0dc09a37640b7c/LICENSE',
    cases: [
      {no: 1, questions: '1–5', author: '七仙羽', method: '八字'},
      {no: 2, questions: '6–10', author: '弦月', method: '紫微斗数'},
      {no: 3, questions: '11–15', author: '李子辰', method: '八字'},
      {no: 4, questions: '16–20', author: '大夢', method: '紫微斗数'},
      {no: 5, questions: '21–25', author: '白景泉', method: '紫微斗数'},
      {no: 6, questions: '26–30', author: '簡少年', method: '紫微斗数'},
      {no: 7, questions: '31–35', author: '葉沛峰（柯南）', method: '八字'},
      {no: 8, questions: '36–40', author: '蕭始迪', method: '八字'},
    ],
  };

  let query = '', readerTimer = 0, readerAbort;
  const readers = {
    practice: {title:'2023 赛事',source:'顺时',url:CONTEST.practice},
    archive: {title:'历届赛题',source:'顺时',url:CONTEST.archive},
    paper: {title:'协会原卷',source:'香港青年術數家協會',url:CONTEST.paper, fallback:PAPER_ARCHIVE},
  };
  const contestIndex = {
    id:'contest',title:'历届赛事',description:CONTEST.title,
    methods:['紫微斗数','八字'],keywords:[CONTEST.organizer,'香港青年术数家协会','十四届','八案四十题',...CONTEST.cases.map(c=>c.author)]
  };

  function contestEntry(inLibrary) {
    const label = '<b>历届赛事</b><small>历年赛题 · 同场试断</small>';
    if (!inLibrary) return `<button type="button" class="home-contest" data-ui-click="go({name:'contest'})"><span class="home-topic-text">${label}</span>${cue.replace('<svg ', '<svg class="home-topic-cue" ')}</button>`;
    return `<button type="button" class="library-reference" data-ui-click="go({name:'contest',returnTo:{name:'library'}})"><span class="library-category-content"><span class="library-category-heading"><b>历届赛事</b><small>8 案 · 40 题</small></span><span class="library-category-description">2023 年第 14 届 · 查原卷，留原断</span></span>${cue}</button>`;
  }
  function external(url,text) {
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;
  }
  function contestCredits() {
    return `<main class="screen library-screen contest-screen"><section class="contest-intro"><h2>${esc(CONTEST.title)}</h2><p>主办 ${esc(CONTEST.organizer)}。赛题由各案署名老师提供。</p></section>
      <section class="library-source-body contest-links">${external(CONTEST.paper,'协会原卷')}${external(CONTEST.answers,'协会答案公告')}${external(CONTEST.transcription,'BaziQA 转写与版本')}${external(CONTEST.license,'BaziQA 许可范围')}</section>
      <p class="library-source-note">云笈整理届次、题号、排盘和答卷。协会原卷保留原题与选项全文，作答后以协会答案表核对。</p>
      <h2 class="library-collection-title">出题者与原题号</h2>${CONTEST.cases.map(row=>`<div class="contest-case-credit"><b>第 ${row.no} 案 · ${esc(row.author)}</b><small>${esc(row.method)} · 第 ${esc(row.questions)} 题</small></div>`).join('')}
      <h2 class="library-collection-title">其他届次</h2><section class="library-source-body contest-links">${external('https://hkjfma.org/?page_id=9264','2018 年第 9 届 · 协会原卷')}${external('https://hkjfma.org/?p=10885','2024 年第 15 届 · 协会答案公告')}</section></main>`;
  }
  function renderContest(returnTo, localEntries='') {
    const parent=esc(JSON.stringify({name:'contest',returnTo}));
    return `<main class="screen library-screen contest-screen"><section class="contest-intro"><h2>${esc(CONTEST.title)}</h2><p>${esc(CONTEST.organizer)} · 8 案 40 题</p></section>
      ${localEntries}
      <div class="contest-primary"><button type="button" class="act ghost" data-ui-click='go({name:"contestreader",source:"practice",returnTo:${parent}})'>原站在线阅题</button></div>
      <button type="button" class="paper-link" data-ui-click='go({name:"contestreader",source:"archive",returnTo:${parent}})'><span>浏览其他届次</span>${cue}</button>
      <details class="library-source-group contest-use"><summary><span>来源与练习说明</span>${cue}</summary><div class="library-source-body"><p>照协会原卷题号作答。封存后打开官方答案自行对照；本包提供原卷入口与本机答卷。</p><button type="button" class="paper-link" data-ui-click='go({name:"bankcredits",returnTo:${parent}})'>题库来源与致谢${cue}</button></div></details>
    </main>`;
  }

  function readerInfo(key) { return Object.hasOwn(readers,key) ? readers[key] : null; }
  function renderReader(key) {
    const item=readerInfo(key);if(!item)return '';
    return `<main class="contest-reader"><div class="reader-toolbar"><span>${esc(item.source)} · 在线阅题</span><details class="reader-help"><summary>未能显示？</summary><div><p>检查网络后重新载入，或在原站打开。返回云笈请使用顶部返回键。</p><button type="button" data-ui-click="reloadContestReader()">重新载入</button>${external(item.url,'在原站打开')}${item.fallback && item.fallback!==item.url ? external(item.fallback,'查看原卷文字存档') : ''}</div></details></div>
      ${item.fallback && item.fallback!==item.url ? `<div class="reader-paper-fallback">${external(item.fallback,'原卷文字存档 ↗')}</div>` : ''}
      <p class="small muted">此处连接第三方原站，原站可能记录访问或使用已有 Cookie；返回应用用顶部返回键。</p>
      <p class="reader-status" role="status">正在连接原站…</p>
      <iframe id="contest-reader-frame" title="${esc(item.title)} · ${esc(item.source)}原站" src="${esc(item.url)}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" allow="camera 'none'; microphone 'none'; geolocation 'none'" referrerpolicy="no-referrer"></iframe></main>`;
  }
  function disposeReader() { clearTimeout(readerTimer);readerAbort?.abort(); }
  function bindReader() {
    disposeReader();const frame=document.getElementById('contest-reader-frame');if(!frame)return;
    readerAbort=new AbortController();
    const status=document.querySelector('.reader-status');
    const hint=()=>{if(status){status.hidden=false;status.textContent=navigator.onLine?'如未显示，可展开“未能显示？”重新载入。':'当前没有网络连接。联网后可重新载入。';}};
    frame.addEventListener('load',()=>{clearTimeout(readerTimer);if(!navigator.onLine){hint();return;}if(status)status.hidden=true;},{signal:readerAbort.signal});
    frame.addEventListener('error',hint,{signal:readerAbort.signal});
    window.addEventListener('offline',hint,{signal:readerAbort.signal});
    readerTimer=setTimeout(hint,12000);
    if(!navigator.onLine)hint();
  }
  function reloadReader() {
    const frame=document.getElementById('contest-reader-frame');if(!frame)return;
    const status=document.querySelector('.reader-status');if(status){status.hidden=false;status.textContent='正在连接原站…';}
    bindReader();frame.src=frame.getAttribute('src');
  }

  function sourceDetails(c) {
    return `<details class="library-inline-source"><summary aria-label="${esc(c.title)}的题目来源"><span class="library-category-methods">${esc(c.methods.join(' · '))}</span><span class="library-source-toggle">${c.origins.map(o=>esc(o.label)).join('、')}${cue}</span></summary><div class="library-source-body"><p>WOX 编题与练习设计；事实与出生资料各有出处。</p>${c.providers.length?`<ul>${c.providers.map(p=>`<li>${external(p.url,p.title)}</li>`).join('')}</ul>`:''}<p class="library-source-note">具体篇目及结局依据，随题在验案时查阅。</p></div></details>`;
  }
  function category(c) {
    const arg={version:c.version,query:topicSearchQuery(c,query)};
    const action=c.id==='current'?"go({name:'openbank',returnTo:{name:'library'}})":`bankAction('openLibraryTopic',${JSON.stringify(arg)})`;
    return `<article class="library-collection" data-category="${esc(c.id)}"><button type="button" class="library-category" data-ui-click='${esc(action)}'><span class="library-category-content"><span class="library-category-heading"><b>${esc(c.title)}</b><small>${c.caseCount} 案 · ${c.questionCount} 题</small></span><span class="library-category-description">${esc(c.description)}</span></span>${cue}</button>${sourceDetails(c)}</article>`;
  }
  function results() {
    if(status!=='ready')return `<section class="library-status" role="status"><p>${status==='error'?'目录暂时未载入':'正在整理目录…'}</p>${status==='error'?'<button type="button" class="act ghost" data-ui-click="reloadLibraryCatalog()">重新读取</button>':''}</section>`;
    const showContest=matchesLibraryQuery(contestIndex,query),categories=data.categories.filter(c=>matchesLibraryQuery(c,query));
    const classic=matchesLibraryQuery({title:'古例对照',description:'囤货待价出货',methods:['六爻'],keywords:['求财','增删卜易','云笈原创']},query);
    const count=categories.length+Number(showContest)+Number(classic);
    if(!count)return `<div class="library-empty"><p>没有找到「${esc(query)}」</p><p class="small muted">换个人物、方法、题材或年份试试。</p><button type="button" class="act ghost" data-ui-click="clearLibrarySearch()">清除搜索</button></div>`;
    return `${query.trim()?`<p class="library-result-count">找到 ${count} 类案卷</p>`:''}${showContest?`<article class="library-collection library-contest">${contestEntry(true)}<details class="library-inline-source"><summary aria-label="历届赛事的题目来源"><span class="library-category-methods">紫微斗数 · 八字</span><span class="library-source-toggle">赛题来源${cue}</span></summary><div class="library-source-body"><p>各案出题老师分别署名；在线阅题由顺时提供。</p><button type="button" class="paper-link" data-ui-click="go({name:'bankcredits',returnTo:{name:'library'}})">出题者与原始出处${cue}</button></div></details></article>`:''}${categories.map(category).join('')}${classic?`<article class="library-collection" data-category="classic"><button type="button" class="library-category" data-ui-click="go({name:'classicstudy',returnTo:{name:'library'}})"><span class="library-category-content"><span class="library-category-heading"><b>古例对照</b><small>3 案 · 3 题</small></span><span class="library-category-description">云笈编题 · 六爻囤货、待价与出货</span></span>${cue}</button></article>`:''}`;
  }
  function render() {
    return `<div class="library-search"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><label class="sr-only" for="library-search">搜索题库</label><input type="search" id="library-search" value="${esc(query)}" placeholder="搜人物、方法、题材或年份" autocomplete="off" data-ui-input="searchLibrary(this.value)"><button type="button" class="library-search-clear" aria-label="清除搜索" ${query?'':'hidden'} data-ui-click="clearLibrarySearch()"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><p id="library-search-status" class="sr-only" role="status" aria-live="polite"></p><section id="library-results" class="library-catalog">${results()}</section>`;
  }
  function search(value) {
    query=String(value ?? '');const list=document.getElementById('library-results');
    if(list)list.innerHTML=results();
    const clear=document.querySelector('.library-search-clear');if(clear)clear.hidden=!query;
    const statusNode=document.getElementById('library-search-status');
    if(statusNode)statusNode.textContent=query?(list?.querySelector('.library-result-count,.library-empty p')?.textContent||''):'';
  }
  function clearSearch() {
    const input=document.getElementById('library-search');if(input){input.value='';input.focus();}search('');
  }
  return {init,render,contestEntry,renderContest,contestCredits,readerInfo,renderReader,bindReader,disposeReader,reloadReader,search,clearSearch,info:()=>({status,error})};

}
