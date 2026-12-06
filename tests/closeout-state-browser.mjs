import {isDeepStrictEqual} from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=process.env.YUNJI_AUDIT_ROOT||fileURLToPath(new URL('../',import.meta.url));
if(!process.env.YUNJI_BROWSER_HELPER||!process.env.WOX_TASK_RUN_DIR)throw Error('External scratch launcher and browser helper required');
const rawHelper=fs.readFileSync(process.env.YUNJI_BROWSER_HELPER,'utf8');
const {connect}=await import(pathToFileURL(rawHelper.match(/from '([^'\n]+cdp\.mjs)'/)[1]).href);
const helper=rawHelper.replace('run,snapshot});','run,snapshot,port});')
 .replace(/^const root='[^'\n]+';$/m,()=> 'const root='+JSON.stringify(root)+';')
 .replace(/^import (\{connect,sleep\}) from '([^'\n]+)';$/m,(_,n,s)=>'import '+n+' from '+JSON.stringify(pathToFileURL(s).href)+';');
const {runAudit}=await import('data:text/javascript;base64,'+Buffer.from(helper).toString('base64'));

const j=JSON.stringify;
await runAudit(async({client,url,js,wait,route,store,last,record,button,set,school,method,paipan,check,screenshot,report,run,port})=>{
 report.scope='R4_NEW_SOURCE_FIELDS_MULTI_TAB_FAILURE_LEGACY_MERGE_FOUR_FLOWS_SYNTHETIC_ONLY';
 const meaningful=v=>{if(v==='')return undefined;if(Array.isArray(v))return v.map(meaningful);if(v&&typeof v==='object'){const rows=Object.entries(v).map(([k,x])=>[k,meaningful(x)]).filter(([,x])=>x!==undefined);return rows.length?Object.fromEntries(rows):undefined;}return v;};
 const click=async q=>js('(()=>{const b=document.querySelector('+j(q)+');if(!b||b.disabled)throw Error("Missing target");b.click()})()');
 const choose=async(id,value)=>{await js('document.getElementById('+j(id)+').closest("details")?.setAttribute("open","")');await set(id,value);};
 const close=async()=>{if(await js('!!document.getElementById("modal")')){await click('.modal-head button');await wait('!document.getElementById("modal")&&!history.state?.woxSheet');}};
 const ready=()=>wait('typeof bankPackInfo==="function"&&bankPackInfo().status==="ready"');
 const reload=async()=>{const prior=await js('performance.timeOrigin');await client.send('Page.reload');await wait('performance.timeOrigin!=='+prior+'&&typeof bankPackInfo==="function"&&bankPackInfo().status==="ready"');};
 const importBook=async data=>{await js('void importBookFile({files:[new File(['+j(j(data))+'],"synthetic-closeout.json",{type:"application/json"})],value:""})');};
 const backup=async()=>{await js('exportBook()');await wait('!!document.querySelector("[data-plain-backup-confirm]")');await click('#modal details summary');await click('[data-plain-backup-confirm]');return JSON.parse(await js('window.__downloadBlobs.at(-1).text()'));};
 await js('window.__downloadBlobs=[];window.__originalURL=URL.createObjectURL;URL.createObjectURL=function(b){window.__downloadBlobs.push(b);return window.__originalURL.call(this,b)}');
 await js('go({name:"chartpresets"})');await route('chartpresets');await set('chart-preset-name','合成异常复核盘式');await set('preset-source-name','复核法');await set('preset-content-kind','OWN_ANALYSIS');await set('preset-contributor-host','PRIVATE_OLD_HOST');await click('[data-preset-save]');await click('[data-preset-apply]');
 const profile=(await store()).chartPresets[0];
 await js('go({name:"home"})');await button('记一问');await set('ask-mode','EVENT');await set('ask-text','合成测试：2027 年底前完成任务吗');await set('ask-type','PERSONAL_PLANNED_PURSUIT');await set('ask-deadline','2027-12-31');await set('ask-criterion','以实际验收记录为准');await button('下一步：起卦');await button('确认本问，起卦');await route('cast');const id=(await last()).id;
 await school('梅花');await method('time');await paipan();await set('reading-text','R4_ORIGINAL_BASIS');await click('#seg-answer button[data-v="ABSTAIN"]');await click('#seal-btn');await route('sealed');const original=await record(id),frozen=j(original);
 await button('导出案笺');await choose('case-public-explanation','R4_RETRY_NOTE');
 const rawBefore=await js('localStorage.getItem("xiaowo-practice-app-r9")');
 await js('window.__storageOriginal=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="xiaowo-practice-app-r9")throw new DOMException("Synthetic R4 quota","QuotaExceededError");return window.__storageOriginal.call(this,k,v)}');await button('保存追加说明');
 check('新增说明写入失败未改原案或持久化内容',await js('localStorage.getItem("xiaowo-practice-app-r9")==='+j(rawBefore))&&j(await record(id))===frozen);
 check('写入失败没有显示已保存',await js('document.body.innerText.includes("保存失败")&&!JSON.parse(localStorage.getItem("xiaowo-practice-app-r9")).bankMeta.publicNotes?.['+j(original.sealHash)+']?.some(n=>n.text==="R4_RETRY_NOTE")'));
 await js('Storage.prototype.setItem=window.__storageOriginal');await button('保存追加说明');
 check('恢复可写后同一表单可重试保存',(await store()).bankMeta.publicNotes[original.sealHash].at(-1).text==='R4_RETRY_NOTE');await close();await reload();
 check('刷新恢复已保存说明、引用性质与贡献姓名',(await store()).bankMeta.publicNotes[original.sealHash].at(-1).text==='R4_RETRY_NOTE'&&(await record(id)).methodSource.details.contentKind==='OWN_ANALYSIS'&&(await record(id)).methodSource.details.contributors.host==='PRIVATE_OLD_HOST');
 const {sealFreeOriginal,verifyFreeSeal}=await import(pathToFileURL(path.join(root,'core/record-integrity.mjs')));
 const legacy={...structuredClone(original),id:'P-legacy-r4',caseId:'SELF-legacy-r4'};delete legacy.methodSource;Object.assign(legacy,await sealFreeOriginal(legacy,{version:2}));const legacyBytes=j(legacy);
 await importBook({records:[legacy],bankRecords:[]});await wait('JSON.parse(localStorage.getItem("xiaowo-practice-app-r9")).records.some(r=>r.id==="P-legacy-r4")');
 check('旧版完整格式原断能实际导入且原字节不变',j(await record(legacy.id))===legacyBytes&&await verifyFreeSeal(await record(legacy.id))==='VERIFIED');
 const count=(await store()).records.length;await importBook({records:[legacy],bankRecords:[]});
 await wait('document.body.innerText.includes("导入完成")');check('重复导入旧版不复制原断',(await store()).records.length===count&&j(await record(id))===frozen);
 await js('window.__downloadBlobs=[];window.__originalURL=URL.createObjectURL;URL.createObjectURL=function(b){window.__downloadBlobs.push(b);return window.__originalURL.call(this,b)}');
 const oldBackup=await backup();await close();
 // Two real same-origin pages with independent in-memory state.
 await js('go({name:"sealed",id:'+j(id)+'})');await button('导出案笺');await choose('case-public-explanation','R4_STALE_MUST_NOT_SAVE');
 const target=await client.send('Target.createTarget',{url:new URL('?peer=closeout-r4',url).href});const peer=await connect({port,urlIncludes:'peer=closeout-r4',ensurePage:false});
 try{
  check('第二标签读到同一案卷',await peer.waitFor('typeof bankPackInfo==="function"&&bankPackInfo().status==="ready"&&JSON.parse(localStorage.getItem("xiaowo-practice-app-r9")).records.length==='+count));
  await peer.evalJs('go({name:"chartpresets"})');await peer.evalJs('document.querySelector("[data-preset-edit]").click()');await peer.evalJs('(()=>{const e=document.getElementById("preset-contributor-host");e.value="PRIVATE_NEW_HOST";document.querySelector("[data-preset-save]").click()})()');
  await wait('!!document.querySelector("[data-book-conflict]")');await button('保存追加说明');
  const latest=await store();check('旧标签保存被拒绝且不覆盖另一标签的新来源',latest.chartPresets[0].methodSource.contributors.host==='PRIVATE_NEW_HOST'&&!j(latest.bankMeta.publicNotes).includes('R4_STALE_MUST_NOT_SAVE'));
  check('冲突时旧封存内容仍逐字一致',j(await record(id))===frozen&&j(await record(legacy.id))===legacyBytes);await screenshot('multi-tab-conflict');
 }finally{await client.send('Target.closeTarget',{targetId:target.targetId});peer.close();}
 await close();await js('window.confirm=()=>true');const epoch=await js('performance.timeOrigin');await click('[data-load-current]');await wait('performance.timeOrigin!=='+epoch+'&&typeof bankPackInfo==="function"&&bankPackInfo().status==="ready"');
 check('载入最新后恢复新来源并解除冲突',(await store()).chartPresets[0].methodSource.contributors.host==='PRIVATE_NEW_HOST'&&!await js('!!document.querySelector("[data-book-conflict]")'));
 await importBook(oldBackup);await wait('document.body.innerText.includes("导入完成")');
 check('导入较旧完整备份不覆盖当前较新的常用来源',(await store()).chartPresets[0].methodSource.contributors.host==='PRIVATE_NEW_HOST'&&j(await record(id))===frozen&&j(await record(legacy.id))===legacyBytes);
 await js('window.__downloadBlobs=[];window.__originalURL=URL.createObjectURL;URL.createObjectURL=function(b){window.__downloadBlobs.push(b);return window.__originalURL.call(this,b)}');const mixed=await backup();await close();
 await js('go({name:"privacy"})');await button('清除本应用记录');await set('privacy-clear-confirm','清除');const clearEpoch=await js('performance.timeOrigin');await button('确认清除本应用记录');await wait('performance.timeOrigin!=='+clearEpoch+'&&typeof bankPackInfo==="function"&&bankPackInfo().status==="ready"');await importBook(mixed);await wait('JSON.parse(localStorage.getItem("xiaowo-practice-app-r9"))?.records?.length==='+mixed.records.length);
 check('新旧原断、私人来源及说明整本恢复无损',j(await record(id))===frozen&&j(await record(legacy.id))===legacyBytes&&(await store()).bankMeta.publicNotes[original.sealHash].at(-1).text==='R4_RETRY_NOTE'&&(await store()).chartPresets[0].methodSource.contributors.host==='PRIVATE_NEW_HOST');
 await reload();check('再次刷新仍保持恢复结果',j(await record(id))===frozen&&await verifyFreeSeal(await record(legacy.id))==='VERIFIED');
 // Real navigation of the open-case route with the new default source metadata.
 await js('go({name:"home"})');await button('时事待验');await route('openbank');await wait('document.querySelectorAll(".open-person").length>0');await click('.open-person');await route('opencase');await button('选法立断');
 const caseRoute=await js('history.state.route');await js('(()=>{const b=[...document.querySelectorAll(".open-methods button")].find(x=>x.innerText.includes("梅花"));b.click()})()');await route('cast');const openId=(await last()).id;await paipan();await set('reading-text','R4_OPEN_DRAFT');await click('[aria-label="返回首页"]');await route('home');await reload();
 check('时事待验离页刷新保留盘面、草稿及当次来源',(await record(openId)).readingDraft.text==='R4_OPEN_DRAFT'&&(await record(openId)).methodSource.details.contributors.host==='PRIVATE_NEW_HOST');
 await js('go('+j(caseRoute)+')');await js('(()=>{const b=[...document.querySelectorAll(".open-methods button")].find(x=>x.innerText.includes("梅花"));b.click()})()');await route('board');check('时事待验继续原盘回到已写判断',await js('document.getElementById("reading-text").value==="R4_OPEN_DRAFT"'));await click('#seg-answer button[data-v="ABSTAIN"]');await click('#seal-btn');await route('opencase');
 check('待验独断保存新字段且不改既有原断',!!(await record(openId)).sealedAtUtc&&j(await record(id))===frozen);await click('[aria-label="返回首页"]');await route('home');
 await client.navigate(new URL('index.html?entry=technology&demo=google-ipo',url).href);await ready();await route('bank');await click('[data-ui-click="bankAction(\'start\',\'TE-01::exit_judgment\')"]');await route('bankflow');await button('下一步：选法看盘');await button('梅花');await wait('Object.values(JSON.parse(localStorage.getItem("xiaowo-practice-app-r9")).bankDrafts["TE-01::exit_judgment"].charts).some(c=>!!c.hash)');await button('进入判断');
 const historyKey=(await store()).bankDrafts['TE-01::exit_judgment'].selectedMethods[0];await set('basis-'+historyKey,'R4_HISTORY_BASIS');await click('[aria-label="返回首页"]');await route('home');const bd=(await store()).bankDrafts['TE-01::exit_judgment'];check('历史练习离页确实保存手写依据',bd.temp.basis[historyKey]==='R4_HISTORY_BASIS');await reload();
 report.historyDraftBefore=bd;report.historyDraftAfter=(await store()).bankDrafts['TE-01::exit_judgment'];check('历史练习返回首页刷新后保留同一草稿与参阅资格',isDeepStrictEqual(report.historyDraftAfter,bd)&&report.historyDraftAfter.temp.basis[historyKey]==='R4_HISTORY_BASIS'&&bd.knownCase&&bd.attemptType==='REVIEW');
 await button('每周同题共修');await route('weekly');await click('[data-weekly-start]');await route('workbook');const wb=Object.values((await store()).bankCaseBatches).find(b=>b.studyWeek);const firstQ=await js('document.querySelector("[data-workbook-question]").dataset.workbookQuestion');await click('[data-workbook-question="'+firstQ+'"] [data-choice="A"]');await click('[aria-label="返回上一页"]');await route('weekly');await click('[aria-label="返回首页"]');await route('home');await reload();
 const savedWB=(await store()).bankCaseBatches[wb.batchId];check('共修回退、首页与刷新均保留答卷和来源',savedWB.responses[firstQ].choice==='A'&&savedWB.methodSources[wb.scope].details.contributors.host==='PRIVATE_NEW_HOST');
 fs.writeFileSync(path.join(run,'output','synthetic-final-state.json'),j(await store()));await screenshot('home-final');
 const errors=client.errors().filter(e=>!e.includes('Synthetic R4 quota'));report.runtimeErrors=errors;report.expectedFaults=['Synthetic R4 quota'];check('除主动注入存储故障外无脚本错误',errors.length===0);report.predictionEvidence=false;
});
