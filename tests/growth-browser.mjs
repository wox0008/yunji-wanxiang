import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=process.env.YUNJI_AUDIT_ROOT||fileURLToPath(new URL('..',import.meta.url));
if(!process.env.YUNJI_BROWSER_HELPER||!process.env.WOX_TASK_RUN_DIR)throw Error('External scratch launcher and browser helper required');
const helper=fs.readFileSync(process.env.YUNJI_BROWSER_HELPER,'utf8')
 .replace(/^const root='[^'\n]+';$/m,()=> 'const root='+JSON.stringify(root)+';')
 .replace(/^import (\{connect,sleep\}) from '([^'\n]+)';$/m,(_,n,s)=>'import '+n+' from '+JSON.stringify(pathToFileURL(s).href)+';');
const {runAudit}=await import('data:text/javascript;base64,'+Buffer.from(helper).toString('base64'));
const j=JSON.stringify;
await runAudit(async({client,url,js,wait,route,store,click,button,set,check,screenshot,report,run})=>{
 report.scope='GROWTH_ENTRY_AND_INTRO_SYNTHETIC_DATA';
 const settle=()=>js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))');
 const nav=async relative=>{await client.navigate(new URL(relative,url).href);await wait('document.readyState==="complete"');};
 const ready=()=>wait('typeof bankPackInfo==="function"&&bankPackInfo().status==="ready"');
 const headerBack=async()=>{await click('.topbar button[data-ui-click]');};
 // Keep an existing free-question draft and bank draft while an external introduction chooses a pack.
 await button('开始练习');await route('bank');await button('做一道入门练习');await route('bankflow');
 await js('go({name:"home"})');await route('home');
 check('先有真实创建的未完成题库草稿',Object.keys((await store()).bankDrafts||{}).length>0);
 await button('记一问');await route('ask');await set('ask-text','仅用于入口回归的合成未完成问题');
 await js('go({name:"home"})');await route('home');
 const before=(await store()).askDraft;
 const priorBank=(await store()).bankDrafts||{};
 await nav('intro/cases.html');await click('a[href="../index.html?entry=technology"]');await ready();await route('bank');
 check('介绍页科技入口绑定首发十案版本',await js('bankPackInfo().version==="v3.3.0-launch.1"'));
 check('专题入口保留原有问题草稿',JSON.stringify((await store()).askDraft)===JSON.stringify(before));
 check('专题入口不改写已有题库草稿',JSON.stringify((await store()).bankDrafts||{})===JSON.stringify(priorBank));
 const version=await js('bankPackInfo().version');await client.send('Page.reload');await ready();
 check('刷新保留指定题包',await js('bankPackInfo().version=== '+j(version)));
 await headerBack();await route('home');await button('记一问');await route('ask');
 check('回首页仍能从实际入口接续草稿',await js('document.querySelector("#ask-text").value==="仅用于入口回归的合成未完成问题"'));
 await nav('intro/cases-en.html');await click('a[href="../index.html?entry=classical"]');await route('classicstudy');await ready();
 check('英文介绍古例入口进入正确目录',await js('document.body.innerText.includes("囤货、待价与出货")'));
 await click('[data-contest-workbook="ZY-STOCK-A"]');await route('workbook');
 await click('[data-workbook-chart]');await settle();await js('window.scrollTo(0,0)');await screenshot('practice-1');
 await click('[data-workbook-answer]');await button('已知答案，记为复盘');
 await click('[data-workbook-question="ZY-STOCK-A-Q1"] [data-choice="B"]');
 await js('(()=>{const e=document.querySelector("[data-workbook-question] textarea");e.value="教学填写（已知结局）：辰戌土财爻衰而无生扶，原书不主张收货。保留反例，再核原断。";e.dispatchEvent(new Event("input",{bubbles:true}));})()');
 await click('[data-workbook-question] summary');await settle();await js('window.scrollTo(0,0)');await screenshot('practice-2');
 await click('[data-workbook-seal]');await wait('document.body.innerText.includes("货物积存四年")');await settle();await js('window.scrollTo(0,0)');await screenshot('practice-3');
 const row=Object.values((await store()).bankCaseBatches).find(x=>x.scope==='ZY-STOCK-A');
 check('截图示范真实封存且明确记为复盘',row.status==='SEALED'&&row.attemptType==='REVIEW'&&row.responses['ZY-STOCK-A-Q1'].basis.includes('教学填写'));
 const frozen=j(row);await headerBack();await route('classicstudy');await headerBack();await route('home');
 check('古例答卷经目录返回原首页',await js('history.state.route.name==="home"'));
 await nav('intro/cases.html');await click('a[href="../index.html?entry=classical"]');await route('classicstudy');
 await click('[data-contest-workbook="ZY-STOCK-A"]');await route('workbook');await wait('document.body.innerText.includes("货物积存四年")');
 check('介绍页再次进入同案保留封存原断',j(Object.values((await store()).bankCaseBatches).find(x=>x.scope==='ZY-STOCK-A'))===frozen);
 if(process.env.YUNJI_CAPTURE_ONLY==='1'){report.demoPractice={scope:row.scope,attemptType:row.attemptType,synthetic:true,sealed:true};return;}
 report.layout=[];
 for(const [width,height] of [[320,740],[390,844],[430,932],[1280,900]]){
  await client.setViewport(width,height,width<700,1);
  for(const page of ['index','en','cases','cases-en','guide','guide-en','example','example-en']){
   await nav('intro/'+page+'.html');await settle();
   const m=await js('({overflow:document.documentElement.scrollWidth>innerWidth+1,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src),heading:document.querySelector("h1")?.textContent,back:!!document.querySelector(".app-return"),links:[...document.querySelectorAll(".site-header a")].map(x=>({text:x.textContent,w:x.getBoundingClientRect().width,h:x.getBoundingClientRect().height}))})');
   report.layout.push({page,width,...m});check(page+' '+width+'px 无横向溢出且有标题返程',!m.overflow&&!!m.heading&&m.back);
   // Gallery files are supplied after this first capture, then checked by final acceptance.
   if(process.env.YUNJI_FINAL_GROWTH==='1')check(page+' '+width+'px 图片载入完整',m.broken.length===0);
   if((width===390&&['index','en','example','example-en'].includes(page))||(width===1280&&['index','example-en'].includes(page)))await screenshot(page+'-'+width);
  }
 }
 await click('.app-return');await ready();await route('home');
 check('英文示范页的小房子返回可运行应用',await js('!!document.querySelector(".home-screen")'));
 report.runtimeErrors=client.errors();check('无脚本运行错误',report.runtimeErrors.length===0);
 report.demoPractice={scope:row.scope,attemptType:row.attemptType,synthetic:true,sealed:true};
});
