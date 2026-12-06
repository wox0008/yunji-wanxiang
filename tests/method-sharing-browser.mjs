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
await runAudit(async({client,url,js,wait,route,store,last,record,button,set,school,method,paipan,check,screenshot:capture,report,run,port})=>{
 report.scope='METHOD_SNAPSHOT_SELECTIVE_SHARING_PEER_COMPARISON_BACKUP_REAL_BROWSER_SYNTHETIC_ONLY';
 report.exportMatrix=[];
 const savePDF=async(name,session=client)=>{const pdf=await session.send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false});const file=path.join(run,'render',name+'.pdf');fs.writeFileSync(file,Buffer.from(pdf.data,'base64'));return file;};
 const nativeButton=async label=>{const point=await js('(()=>{const b=[...document.querySelectorAll("button")].find(e=>e.innerText.includes('+j(label)+'));if(!b)throw Error("Missing native target");b.scrollIntoView({block:"center"});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');await client.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});await client.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});};
 const printWindow=async()=>{await js('window.__printOpen=window.open;window.open=function(...args){const p=window.__printOpen.apply(this,args);if(p)p.print=()=>{};return p}');await nativeButton('打印或存为 PDF');await js('window.open=window.__printOpen');const page=await connect({port,urlIncludes:'about:blank',ensurePage:false});const ready=await page.waitFor('!!document.querySelector(".print-slip")',{timeoutMs:3000});if(!ready){report.printTargets=await client.send('Target.getTargets');report.printDocument=await page.evalJs('({url:location.href,body:document.body.innerText.slice(0,700)})');page.close();throw Error('Actual print document unavailable');}return page;};
 const combos=[['default',[]],['source',['method']],['lineage',['lineage']],['timing',['timing']]];
 const includesFor=(kind,mode)=>({include:mode==='source'?['公开书目与篇章','转述']:mode==='lineage'?['PRIVATE_TEACHER']:mode==='timing'?[kind==='free'?'PRIVATE_TIMING':'PRIVATE_WEEKLY_TIMING']:[],exclude:[...(mode==='lineage'?[]:['PRIVATE_TEACHER']),...(mode==='timing'?[]:[kind==='free'?'PRIVATE_TIMING':'PRIVATE_WEEKLY_TIMING']),'PRIVATE_BASIS','PRIVATE_WEEKLY_BASIS','PRIVATE_BOARD_NOTE','PRIVATE_INTERPRETER','PRIVATE_EDITOR','PRIVATE_HOST','PUBLIC_EXPLANATION','PUBLIC_WEEKLY_EXPLANATION']});
 const selectFree=async keys=>{for(const key of ['basis','timing','chart','birth','notes','progress','method','credit','lineage','explanation'])if(await js('!!document.getElementById('+j('case-slip-'+key)+')&&document.getElementById('+j('case-slip-'+key)+').checked!=='+keys.includes(key)))await click('#case-slip-'+key);};
 const selectWeekly=async keys=>{for(const key of ['author','reflection','basis','timing','boardNotes','method','credit','lineage','explanation'])if(await js('document.getElementById('+j('share-'+key)+').checked!=='+keys.includes(key)))await click('#share-'+key);};
 const assertSelection=(label,text,rules)=>check(label,rules.include.every(t=>text.includes(t))&&rules.exclude.every(t=>!text.includes(t)));

 const screenshot=async name=>{await js("Promise.all(document.getAnimations().filter(a=>a.effect?.getComputedTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))");await capture(name);};
 const click=async selector=>js('(()=>{const x=document.querySelector('+j(selector)+');if(!x||x.disabled)throw Error("Missing audit target");x.click();})()');
 const choose=async(id,value)=>{await js('document.getElementById('+j(id)+').closest("details")?.setAttribute("open","")');await set(id,value);};
 const close=async()=>{if(await js('!!document.getElementById("modal")')){await click('.modal-head button');await wait('!document.getElementById("modal")&&!history.state?.woxSheet');}};
 const ready=()=>wait('typeof bankPackInfo==="function"&&bankPackInfo().status==="ready"');
 const settle=()=>js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 const checkWidth=async label=>{for(const width of [320,390,430,1440]){await client.setViewport(width,844,width<700,1);await settle();check(label+' '+width+'px 无横向溢出',await js('document.documentElement.scrollWidth<=innerWidth+1'));}await client.setViewport(390,844,true,1);};
 await client.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:path.join(run,'output')});
 await screenshot('home-before');
 await js('go({name:"chartpresets"})');await route('chartpresets');
 await set('chart-preset-name','合成来源盘式');
 await choose('preset-source-name','取用法');await set('preset-source-tradition','合成校验口径');await set('preset-source-sourceText','公开书目与篇章');await set('preset-source-lineage','PRIVATE_TEACHER');await set('preset-source-publicCredit','同道代称');await set('preset-source-type','BOOK');
 await choose('preset-content-kind','PARAPHRASE');await choose('preset-contributor-author','PUBLIC_BOOK_AUTHOR');await set('preset-contributor-interpreter','PRIVATE_INTERPRETER');await set('preset-contributor-editor','PRIVATE_EDITOR');await set('preset-contributor-host','PRIVATE_HOST');
 await click('[data-preset-save]');
 const preset=(await store()).chartPresets[0];check('盘式来源实际保存',preset.methodSource.lineage==='PRIVATE_TEACHER');
 await click('[data-preset-apply]');check('套用盘式为新案保留默认来源',(await store()).bankMeta.defaultMethodPresetId===preset.id);
 await checkWidth('我的盘式');await screenshot('method-presets');
 await js('go({name:"home"})');await route('home');await button('记一问');await route('ask');
 await set('ask-mode','EVENT');await set('ask-text','合成测试：在 2027 年底前完成项目吗？');await set('ask-type','PERSONAL_PLANNED_PURSUIT');await set('ask-deadline','2027-12-31');await set('ask-criterion','以验收记录为准');await button('下一步：起卦');await button('确认本问，起卦');await route('cast');const id=(await last()).id;
 await school('梅花');await method('time');await paipan();
 check('自由新案采用当次来源且实际口径齐备',(await record(id)).methodSource.details.name==='取用法'&&(await record(id)).methodSource.actual.school==='梅花');
 await choose('reading-method-source','');check('显式不填写来源不会丢失盘面',(await record(id)).methodSource===null&&!!(await record(id)).chart);
 await choose('reading-method-source',preset.id);await set('reading-text','PRIVATE_BASIS 本题合成原断');
 await js('(()=>{const e=document.querySelector(".tc-text");e.value="PRIVATE_TIMING 春季";e.dispatchEvent(new Event("input",{bubbles:true}));})()');
 await checkWidth('方法来源与原断');await screenshot('free-method-source');
 await click('#seg-answer button[data-v="YES"]');await click('#seal-btn');await route('sealed');
 await js('document.querySelector("[data-follow-up]").open=true');await set('follow-up-note','PUBLIC_PROGRESS');await set('follow-up-source','https://mp.weixin.qq.com/s?__biz=PUBLIC_SAMPLE&mid=123&idx=1&sn=PUBLIC_SAMPLE#wechat_redirect');await click('[data-follow-up-save]');
 await js('document.querySelector("[data-follow-up]").open=true');await set('follow-up-note','PUBLIC_SECOND_PROGRESS');await set('follow-up-source','https://source.example/a?id=1&access_token=PRIVATE_ACCESS_VALUE');await click('[data-follow-up-save]');
 const original=await record(id),frozen=j(original);
 check('新原断封存为 v3 并保存方法来源',original.sealVersion===3&&original.methodSource.details.lineage==='PRIVATE_TEACHER');
 await button('导出案笺');await wait('!!document.querySelector("#case-slip-preview")');
 const preview=()=>js('document.querySelector("#case-slip-preview").innerText');
 check('单案分享默认不带依据应期或师承',!(await preview()).includes('PRIVATE_'));
 await click('#case-slip-timing');check('只选择应期不带出依据', (await preview()).includes('PRIVATE_TIMING')&&!(await preview()).includes('PRIVATE_BASIS'));
 await click('#case-slip-method');check('方法来源默认不带自留师承',(await preview()).includes('公开书目')&&!(await preview()).includes('PRIVATE_TEACHER'));
 await click('#case-slip-lineage');check('明确选择才带师承',(await preview()).includes('PRIVATE_TEACHER'));await click('#case-slip-lineage');
 await click('#case-slip-credit');check('贡献署名单独选择，不带出自留师承',(await preview()).includes('PUBLIC_BOOK_AUTHOR')&&(await preview()).includes('PRIVATE_INTERPRETER')&&!(await preview()).includes('PRIVATE_TEACHER'));await click('#case-slip-credit');
 await choose('case-public-explanation','PUBLIC_EXPLANATION 补充说明');await button('保存追加说明');await click('#case-slip-explanation');
 check('公开说明单独记时，原断字节未变',(await preview()).includes('PUBLIC_EXPLANATION')&&(await preview()).includes('封存后')&&j(await record(id))===frozen);
 await js('window.__downloadBlobs=[];window.__realBlobURL=URL.createObjectURL;URL.createObjectURL=function(b){window.__downloadBlobs.push(b);return window.__realBlobURL.call(this,b)}');
 await button('下载文字案笺');const slip=await js('window.__downloadBlobs.at(-1).text()');check('文字下载与预览选择相符',slip.includes('PRIVATE_TIMING')&&slip.includes('PUBLIC_EXPLANATION')&&!slip.includes('PRIVATE_BASIS')&&!slip.includes('PRIVATE_TEACHER'));

 // Actual application print windows and actual Chrome PDF output, not an HTML-only preview.
 await js('window.__originalOpen=window.open;window.open=function(...a){const w=window.__originalOpen.apply(this,a);if(w)w.print=()=>{};return w}');
 for(const [mode,keys] of combos){
  await selectFree(keys);const text=await preview(),rules=includesFor('free',mode);assertSelection('单案 '+mode+' 预览按选择筛选',text,rules);
  await button('下载文字案笺');const txt=await js('window.__downloadBlobs.at(-1).text()');assertSelection('单案 '+mode+' 实际 TXT 按选择筛选',txt,rules);
  fs.writeFileSync(path.join(run,'output','free-'+mode+'.txt'),txt);
  const page=await printWindow();
  try{const noClip=await page.evalJs('[...document.querySelectorAll(".zw-track,.bz-track")].every(t=>[...t.children].every(c=>c.getBoundingClientRect().right<=t.getBoundingClientRect().right+1))');check('单案 '+mode+' 打印轨道完整显示',noClip);const body=await page.evalJs('document.body.innerText');assertSelection('单案 '+mode+' 实际打印文档按选择筛选',body,rules);report.exportMatrix.push({kind:'free',mode,file:await savePDF('free-'+mode,page),...rules});await page.send('Page.close');}finally{page.close();}
 }
 await selectFree(['progress']);await button('下载文字案笺');const cited=await js('window.__downloadBlobs.at(-1).text()');
 check('实际导出保留微信文章身份并明确拒绝凭据链接',cited.includes('__biz=PUBLIC_SAMPLE&mid=123&idx=1&sn=PUBLIC_SAMPLE#wechat_redirect')&&!cited.includes('PRIVATE_ACCESS_VALUE')&&cited.includes('来源链接未附'));
 const sourcePage=await printWindow();try{check('打印出处实际链接未被截断',await sourcePage.evalJs('document.querySelector("a[href*=\"mp.weixin\"]")?.getAttribute("href")==="https://mp.weixin.qq.com/s?__biz=PUBLIC_SAMPLE&mid=123&idx=1&sn=PUBLIC_SAMPLE#wechat_redirect"'));report.exportMatrix.push({kind:'free',mode:'source-links',file:await savePDF('free-source-links',sourcePage),include:['__biz=PUBLIC_SAMPLE&mid=123&idx=1&sn=PUBLIC_SAMPLE#wechat_redirect'],exclude:['PRIVATE_ACCESS_VALUE']});await sourcePage.send('Page.close');}finally{sourcePage.close();}
 await js('window.open=()=>null');await button('打印或存为 PDF');const fallback=await js('window.__downloadBlobs.at(-1).text()');check('弹窗被阻止时提供可打印 HTML 且保留原案',fallback.startsWith('<!doctype html>')&&fallback.includes('PUBLIC_PROGRESS')&&j(await record(id))===frozen);
 await js('window.__workingBlobURL=URL.createObjectURL;URL.createObjectURL=()=>{throw Error("Synthetic download blocked")}');await button('下载文字案笺');check('下载失败明确提示并仍可操作本案',await js('document.body.innerText.includes("导出失败")&&!!document.getElementById("case-slip-preview")'));await js('URL.createObjectURL=window.__workingBlobURL;window.open=window.__originalOpen');
 await checkWidth('单案分享');await screenshot('free-share-selected');await close();
 await js('go({name:"chartpresets"})');await route('chartpresets');await click('[data-preset-edit]');await choose('preset-source-name','改后取用');await click('[data-preset-save]');
 check('修改盘式不反向改写封存记录',j(await record(id))===frozen);
 // Current real edition; all answers here are synthetic UI data, not predictive evidence.
 await js('go({name:"weekly"})');await route('weekly');await click('[data-weekly-start]');await route('workbook');
 let b=Object.values((await store()).bankCaseBatches).find(x=>x.studyWeek);
 await choose('workbook-method-source',preset.id);
 const questionIds=await js('[...document.querySelectorAll("[data-workbook-question]")].map(e=>e.dataset.workbookQuestion)');
 for(const qid of questionIds){await click('[data-workbook-question="'+qid+'"] [data-choice="A"]');await js('(()=>{const e=document.querySelector('+j('[data-workbook-question="'+qid+'"] textarea')+');e.value="PRIVATE_WEEKLY_BASIS";e.dispatchEvent(new Event("input",{bubbles:true}));})()');}
 await click('[data-workbook-chart]');await click('[data-workbook-jot]');await set('workbook-jot-board','PRIVATE_BOARD_NOTE');await set('workbook-jot-timing','PRIVATE_WEEKLY_TIMING');await button('保存本题');await wait('!document.getElementById("modal")');
 await click('[data-workbook-answer]');await button('已知答案');await click('[data-workbook-seal]');await wait('Object.values(JSON.parse(localStorage.getItem("xiaowo-practice-app-r9")).bankCaseBatches).some(b=>b.studyWeek&&b.status==="SEALED")');
 b=Object.values((await store()).bankCaseBatches).find(x=>x.studyWeek);const bookFrozen=j(b);
 await button('回本期共修');await route('weekly');
 await set('weekly-author','合成同道');await set('weekly-reflection','PRIVATE_REFLECTION');await choose('weekly-publicExplanation','PUBLIC_WEEKLY_EXPLANATION');await button('保存手记');
 await click('[data-weekly-export]');await wait('!!document.querySelector("[data-share-preview]")');
 const peerPreview=()=>js('document.querySelector("[data-share-preview]").innerText');
 check('共修默认隐藏所有自由文本',!(await peerPreview()).includes('PRIVATE_')&&!(await peerPreview()).includes('PUBLIC_WEEKLY_EXPLANATION'));
 await click('#share-timing');await click('#share-method');await click('#share-explanation');
 check('共修公开说明与实际参阅原因可见',(await peerPreview()).includes('已知答案')&&(await peerPreview()).includes('PUBLIC_WEEKLY_EXPLANATION'));
 check('共修逐项筛选不带依据盘注师承',(await peerPreview()).includes('PRIVATE_WEEKLY_TIMING'));
 const publicPreview=await peerPreview();check('共修预览无未勾选文字泄露',!['PRIVATE_WEEKLY_BASIS','PRIVATE_BOARD_NOTE','PRIVATE_TEACHER','PRIVATE_REFLECTION'].some(x=>publicPreview.includes(x)));
 await checkWidth('共修分享');await screenshot('weekly-share-selected');await button('确认下载案笺');
 const card=JSON.parse(await js('window.__downloadBlobs.at(-1).text()'));
 check('共修实际 JSON 保留来源、追加时间与分享范围',card.kind==='YUNJI_WEEKLY_CARD_V2'&&card.methodSource.details.name==='改后取用'&&card.publicExplanation.atUtc&&card.disclosure.timing&&!card.disclosure.basis);
 check('共修实际 JSON 不含未选私密字段',!['PRIVATE_WEEKLY_BASIS','PRIVATE_BOARD_NOTE','PRIVATE_TEACHER','PRIVATE_REFLECTION'].some(x=>j(card).includes(x)));
 await close();
 card.id='WB-00000000-0000-4000-8000-000000000011';card.author='对读同道';card.responses[questionIds[0]].choice='B';card.chartDate='2022-06-21';card.methodSource.actual.chartDate=card.chartDate;
 await js('(()=>{const input=document.getElementById("weekly-peer-file");Object.defineProperty(input,"files",{configurable:true,value:[new File(['+j(j(card))+'],"peer.json",{type:"application/json"})]});input.dispatchEvent(new Event("change",{bubbles:true}));})()');
 await wait('document.querySelectorAll(".weekly-peer").length===1');await click('.weekly-peer>summary');await click('[data-peer-compare]');
 const pair=await js('document.querySelector(".modal-body").innerText');check('对读区分相悖及未附依据，展示双方口径',pair.includes('判断有分歧')&&pair.includes('未附依据')&&pair.includes('2022-06-21')&&pair.includes('封存后'));
 await checkWidth('共修对读');await screenshot('peer-comparison');await close();

 // Compare all four public JSON/print combinations against actual files.
 for(const [mode,keys] of combos){
  await button('查看验案笺');await selectWeekly(keys);await button('查看打印预览');await wait('!!document.querySelector(".print-slip")');
  const rules=includesFor('weekly',mode),body=await js('document.querySelector(".print-slip").innerText');assertSelection('共修 '+mode+' 打印预览按选择筛选',body,rules);
  const page=await printWindow();try{check('共修 '+mode+' 打印轨道完整显示',await page.evalJs('[...document.querySelectorAll(".zw-track,.bz-track")].every(t=>[...t.children].every(c=>c.getBoundingClientRect().right<=t.getBoundingClientRect().right+1))'));report.exportMatrix.push({kind:'weekly',mode,file:await savePDF('weekly-'+mode,page),...rules});await page.send('Page.close');}finally{page.close();}await close();
  await click('[data-weekly-export]');await selectWeekly(keys);await button('确认下载案笺');const payload=JSON.parse(await js('window.__downloadBlobs.at(-1).text()'));assertSelection('共修 '+mode+' 实际 JSON 按选择筛选',j(payload),{...rules,include:rules.include.map(t=>t==='转述'?'PARAPHRASE':t)});fs.writeFileSync(path.join(run,'output','weekly-'+mode+'.json'),j(payload));await close();
 }
 // Print preview must use the same selected fields as JSON.
 await button('查看验案笺');await click('#share-timing');await click('#share-method');await click('#share-explanation');await button('查看打印预览');await wait('!!document.querySelector(".print-slip")');
 const printed=await js('document.querySelector(".print-slip").innerText');check('打印只含选择的字段，原答案与解读仍分列',printed.includes('PRIVATE_WEEKLY_TIMING')&&!['PRIVATE_WEEKLY_BASIS','PRIVATE_BOARD_NOTE','PRIVATE_TEACHER','PRIVATE_REFLECTION'].some(x=>printed.includes(x)));
 await screenshot('weekly-print-selected');await close();
 check('共享、对读、追加说明均未改封存答卷',j(Object.values((await store()).bankCaseBatches).find(x=>x.studyWeek))===bookFrozen&&j(await record(id))===frozen);
 await js('exportBook()');await click('#modal details summary');await click('[data-plain-backup-confirm]');
 const backup=JSON.parse(await js('window.__downloadBlobs.at(-1).text()'));
 check('整本备份仍保留私人来源和全部原断',j(backup).includes('PRIVATE_TEACHER')&&j(backup).includes('PRIVATE_WEEKLY_BASIS')&&j(backup).includes('PUBLIC_EXPLANATION'));
 await close();await js('go({name:"privacy"})');await route('privacy');await button('清除本应用记录');await set('privacy-clear-confirm','清除');const beforeReload=await js('performance.timeOrigin');await button('确认清除本应用记录');await wait('performance.timeOrigin!=='+beforeReload+'&&typeof bankPackInfo==="function"&&bankPackInfo().status==="ready"');
 await js('void importBookFile({files:[new File(['+j(j(backup))+'],"sharing-restore.json",{type:"application/json"})],value:""})');
 await wait('JSON.parse(localStorage.getItem("xiaowo-practice-app-r9"))?.records?.some(r=>r.id==='+j(id)+')===true');
 check('恢复后旧原断与答卷逐字一致',j(await record(id))===frozen&&j(Object.values((await store()).bankCaseBatches).find(x=>x.studyWeek))===bookFrozen);
 fs.writeFileSync(path.join(run,'output','synthetic-restored-sharing.json'),j({restored:await store(),backup}));
 check('恢复后来源、公开说明与同道案笺完整',isDeepStrictEqual((await store()).bankMeta.publicNotes,backup.bankMeta.publicNotes)&&isDeepStrictEqual((await store()).weeklyStudy,backup.weeklyStudy));
 const restoredDocument=await js('performance.timeOrigin');await client.send('Page.reload');await wait('performance.timeOrigin!=='+restoredDocument+'&&typeof bankPackInfo==="function"&&bankPackInfo().status==="ready"');
 check('整本恢复后再刷新仍保留公开说明、默认来源与原断',isDeepStrictEqual((await store()).bankMeta.publicNotes,backup.bankMeta.publicNotes)&&(await store()).bankMeta.defaultMethodPresetId===preset.id&&j(await record(id))===frozen);
 await js('go({name:"home"})');await route('home');await screenshot('home-after');
 report.runtimeErrors=client.errors();check('完整操作无脚本运行错误',report.runtimeErrors.length===0);
 report.predictionEvidence=false;
});
