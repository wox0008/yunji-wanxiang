import {exposureLabel,publicExplanation} from './core/method-provenance.mjs';
import {methodSummary,methodSourceHTML} from './core/method-provenance-ui.mjs';
import {publicEntryLink,sharedStudyCard} from './core/share-privacy.mjs';
import {parseImportedJson} from './core/privacy.mjs';
import { currentStudyWeek, studyEdition, makeStudyCard, readStudyCard } from './core/weekly-study.mjs?v=R10.5.7';
import { PASS, CONTEST_PAPER, CLASSIC_SOURCE } from './core/reference-workbooks.mjs?v=R10.5.7';

const MAX_PEERS = 40;
const noteTime=value=>new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})+'（东八区）';

export function createWeeklyStudy({getState,save,go,rerender,topbar,tabbar,esc,toast,books,downloadJson,getRoute,openSheet}) {
  const href=(action,args)=>esc(action+'('+args.map(v=>JSON.stringify(v)).join(',')+')');
  const local=week=>getState().weeklyStudy?.[week]||{};
  const currentBatch=edition=>books.list().find(b=>b.scope===edition.scope&&b.studyWeek===edition.week);
  const studyParent=()=>{const r=getRoute();return r?.name==='weekly'?r.returnTo:r?.returnTo?.name==='weekly'?r.returnTo.returnTo:null;};
  const studyRoute=week=>({name:'weekly',week,...(studyParent()?{returnTo:studyParent()}:{})});
  const workRoute=(b,tab)=>({name:'workbook',batchId:b.batchId,caseId:b.scope,tab,returnTo:studyRoute(b.studyWeek)});
  function store(week,row) {
    const state=getState(), previous=state.weeklyStudy;
    state.weeklyStudy={...previous,[week]:row};
    if(save()===true)return true;
    state.weeklyStudy=previous;
    toast('未能写入本机，请检查存储');
    return false;
  }
  function currentNote(week) {
    const prior=local(week).note||{};
    const note=Object.fromEntries([['author',32],['reflection',1200],['publicExplanation',1800]].map(([key,max])=>[
      key,String(document.getElementById('weekly-'+key)?.value??prior[key]??'').trim().slice(0,max)
    ]));
    if(note.publicExplanation)note.publicExplanationAtUtc=note.publicExplanation===prior.publicExplanation&&Number.isFinite(Date.parse(prior.publicExplanationAtUtc))?prior.publicExplanationAtUtc:new Date().toISOString();
    return note;
  }
  function weekAction(action,week) {
    return 'data-ui-click="'+href('weeklyAction',[action,week])+'"';
  }
  function entry() {
    const e=studyEdition();
    if(!e)return '';
    return '<button type="button" class="library-reference weekly-entry" data-weekly-entry '+weekAction('open',e.week)+'>'+
      '<span class="library-category-content"><span class="library-category-heading"><b>每周同题共修</b></span>'+
      '<span class="library-category-description">各留原断，封存后交换案笺</span></span><span class="library-arrow" aria-hidden="true">›</span></button>';
  }
  function cardHTML(card,edition) {
    const c=edition.case;
    return '<p class="small muted">'+esc(c.method+' · '+exposureLabel(card)+
      (card.chartDate?' · 查盘 '+card.chartDate:''))+'</p>'+
      methodSourceHTML(card.methodSource,esc,{emptyLabel:'方法来源未附。'})+
      (card.disclosure?'<p class="small muted">'+['basis','timing','boardNotes'].filter(k=>!card.disclosure[k]).map(k=>({basis:'依据',timing:'应期',boardNotes:'盘注'})[k]+'未附').join(' · ')+'</p>':'')+
      '<ul class="practice-reveal-list">'+c.questions.map(q=>{
        const row=card.responses[q.id],answer=row.choice===PASS?'未断':q.choiceText?.[q.choices.indexOf(row.choice)]||row.choice;
        return '<li><b>'+esc(c.kind==='contest'?q.title:'本案判断')+'</b><span>'+esc(answer)+'</span>'+
          (row.basis?'<p>'+esc(row.basis)+'</p>':'')+(row.boardNote?'<p>盘注 '+esc(row.boardNote)+'</p>':'')+
        (row.timing?'<p>应期 '+esc(row.timing)+'</p>':'')+'</li>';
      }).join('')+'</ul>'+
      (card.reflection?'<p class="weekly-reflection"><b>复盘手记</b> '+esc(card.reflection)+'</p>':'')+
      (card.publicExplanation?'<p class="open-preserve"><b>公开追加说明</b> '+esc(card.publicExplanation.text)+'</p><p class="small muted">追加于 '+esc(noteTime(card.publicExplanation.atUtc))+' · 封存后</p>':'');
  }
  function peerComparison(edition,batch,rawPeer) {
    const own=makeStudyCard(batch,edition,local(edition.week).note);
    const peer=readStudyCard(rawPeer,edition);
    if (!own || !peer) return;
    const question=edition.case.questions;
    const line=(row)=>{
      const q=question.find(item=>item.id===row.id);
      const answer=row.value.choice===PASS?'未断':q.choiceText?.[q.choices.indexOf(row.value.choice)]||row.value.choice;
      return '<section><h4>'+esc(row.name)+'</h4><p><b>'+esc(answer)+'</b></p>'+
        (row.value.basis?'<p>'+esc(row.value.basis)+'</p>':'<p class="small muted">未附依据</p>')+
        (row.value.boardNote?'<p>盘注 '+esc(row.value.boardNote)+'</p>':'')+
        (row.value.timing?'<p>应期 '+esc(row.value.timing)+'</p>':'')+'</section>';
    };
    const context=card=>'<section><h4>'+esc(card===own?'我的原断':card.author)+'</h4><p class="small muted">'+esc(exposureLabel(card)+(card.chartDate?' · 查盘 '+card.chartDate:''))+'</p>'+(card.methodSource?.details.name?'<p>'+esc([card.methodSource.details.name,card.methodSource.details.tradition].filter(Boolean).join(' · '))+'</p>':'')+methodSourceHTML(card.methodSource,esc,{emptyLabel:'方法来源未附。'})+
      (card.publicExplanation?'<p><b>公开追加说明</b> '+esc(card.publicExplanation.text)+'</p><small>'+esc(noteTime(card.publicExplanation.atUtc))+' · 封存后</small>':'')+'</section>';
    const sameBasis=own.methodSource&&peer.methodSource&&Object.keys(own.methodSource.actual).length>0&&JSON.stringify(own.methodSource.actual)===JSON.stringify(peer.methodSource.actual)&&own.chartDate===peer.chartDate;
    openSheet('<div class="weekly-compare"><p class="small muted">'+(sameBasis?'所附排盘参数一致，取用方法仍需分别对照。':'先核对双方方法与查盘日期；未附资料的部分不作相同推定。')+'</p><div class="peer-pair">'+context(own)+context(peer)+'</div>'+question.map((q,i)=>
      '<details class="audit" '+(i===0?'open':'')+'><summary>'+esc(q.title)+' · '+(own.responses[q.id].choice===PASS||peer.responses[q.id].choice===PASS?'有未断':own.responses[q.id].choice===peer.responses[q.id].choice?'判断相合':'判断有分歧')+'</summary><div class="body peer-pair">'+
      line({id:q.id,name:'我的原断',value:own.responses[q.id]})+
      line({id:q.id,name:peer.author,value:peer.responses[q.id]})+'</div></details>').join('')+'<p class="small muted">对读比较原断；题目答案与原作者解读请回本案揭晓页分别查阅。</p></div>','逐题对读');
  }
  function invitation(week) {
    return publicEntryLink(location.href,{study:week});
  }
  async function printCard(e,b,invite,shared=null) {
    const route=getRoute(), c=e.case;
    const board=await books.printable(c,b,invite,shared);
    if (getRoute()!==route || !board) return;
    const note=shared||{};
    const url=invitation(e.week);
    const src=c.kind==='contest'?CONTEST_PAPER:CLASSIC_SOURCE;
    const title=invite?'邀断笺':'验案笺';
    const sourceCredit=invite&&c.kind==='classic'
      ? '<span>'+esc(c.source)+' · 封存后查原文</span>'
      : '<a href="'+esc(src)+'" target="_blank" rel="noopener noreferrer">原始出处</a>';
    openSheet('<article class="print-slip"><h1>云笈万象 · '+title+'</h1><p>'+
      esc(e.week+' · '+c.title+' · '+c.method+' · 编题：'+c.author)+'</p>'+
      (invite?'<p>'+esc(c.ask||'按原卷独立判断本案五问，先记原断。')+'</p>':
        '<p>署名 '+esc(note.author||'未署名')+'</p><p class="small muted">'+esc(exposureLabel(note))+'</p>'+methodSourceHTML(note.methodSource,esc,{expanded:true,emptyLabel:'方法来源未附。'})+(note.reflection?'<p><b>复盘手记</b> '+esc(note.reflection)+'</p>':'')+(note.publicExplanation?'<p><b>公开追加说明</b> '+esc(note.publicExplanation.text)+'</p><small>'+esc(noteTime(note.publicExplanation.atUtc))+' · 封存后</small>':''))+
      board+'<p>'+sourceCredit+ (url?' · <a href="'+esc(url)+'">进入本期共修</a>':' · 在云笈万象按期次查找本案')+'</p></article>'+
      '<button type="button" class="act primary" data-print-slip data-ui-click="printCurrentSlip()">打印或存为 PDF</button>',title);
  }
  function render(route) {
    const e=studyEdition(route.week||currentStudyWeek());
    const start=topbar('每周同题共修',route.returnTo||{name:'library'})+'<main class="screen weekly-study">';
    const end='</main>'+tabbar('library');
    if(!e)return start+'<p class="card muted">此期尚未开放。</p>'+end;
    const c=e.case,b=currentBatch(e),sealed=b?.status==='SEALED',data=local(e.week),now=currentStudyWeek();
    const title=c.kind==='contest'?'2023 赛事 · '+c.title:c.title;
    const source=c.kind==='contest'?CONTEST_PAPER:CLASSIC_SOURCE;
    const sourceName=c.kind==='contest'?'香港青年術數家協會原卷':'《增删卜易》原文';
    const sourceCredit=c.kind==='contest'||sealed
      ? '<a class="paper-link" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">'+sourceName+' ↗</a>'
      : '<p class="small muted">'+esc(c.source)+' · 封存后查原文</p>';
    const invite='<div class="weekly-actions"><button type="button" class="paper-link" '+weekAction('invite',e.week)+'>复制本期邀请</button>'+
      '<button type="button" class="paper-link" '+weekAction('printInvite',e.week)+'>查看邀断笺</button></div>';
    const intro='<section class="card"><p class="eyebrow">'+esc(e.week)+' 当周</p><h2>'+esc(title)+'</h2>'+
      '<p class="small muted">'+esc(c.method+' · '+c.author)+'</p>'+
      '<p>'+esc(c.ask||'依原卷判断本案五问，分别写下依据与应期。')+'</p>'+
      sourceCredit+
      '<button type="button" class="act '+(sealed?'ghost':'primary')+'" data-weekly-start '+weekAction('start',e.week)+'>'+
      (sealed?'回看我的答卷':b?'继续本期原断':'先独立断一案')+'</button>'+invite+'</section>';
    const archive=books.list().filter(row=>row.studyWeek&&row.studyWeek!==e.week&&studyEdition(row.studyWeek))
      .map(row=>row.studyWeek).filter((week,i,all)=>all.indexOf(week)===i).slice(0,8);
    const archives=(e.week!==now?'<button type="button" class="paper-link" '+weekAction('open',now)+'>回本周</button>':'')+
      (archive.length?'<details class="card audit"><summary>我练过的往期</summary><div class="body">'+archive.map(week=>
      '<button type="button" class="paper-link" '+weekAction('open',week)+'>'+esc(week)+' 共修</button>').join('')+'</div></details>':'');
    if(!sealed)return start+intro+'<p class="card muted" data-weekly-before>封存自己的原断后，即可交换同道案笺。</p>'+archives+end;
    const own=makeStudyCard(b,e,data.note);
    const peers=(Array.isArray(data.peers)?data.peers:[]).map(card=>readStudyCard(card,e)).filter(Boolean);
    const chart='go('+JSON.stringify(workRoute(b,'chart'))+')';
    return start+intro+'<section class="card"><h2>我的案笺</h2><p class="small muted">可署名，补上一条取用理由、反例、古籍对应或失验心得。</p>'+
      '<label class="f" for="weekly-author">署名</label><input id="weekly-author" maxlength="32" value="'+esc(data.note?.author||'')+'" placeholder="可用同道代称">'+
      '<label class="f" for="weekly-reflection">复盘手记</label><textarea id="weekly-reflection" maxlength="1200">'+esc(data.note?.reflection||'')+'</textarea>'+
      '<details class="audit"><summary>另写公开说明</summary><div class="body"><label class="f" for="weekly-publicExplanation">向同道说明取用或分歧</label><textarea id="weekly-publicExplanation" maxlength="1800">'+esc(data.note?.publicExplanation||'')+'</textarea><p class="small muted">保存时另记追加时间，不作为封存前依据。</p></div></details>'+
      '<div class="weekly-actions"><button type="button" class="chip" '+weekAction('save',e.week)+'>保存手记</button>'+
      '<button type="button" class="act primary" data-weekly-export '+weekAction('export',e.week)+'>下载案笺</button>'+
      '<button type="button" class="chip" '+weekAction('printResult',e.week)+'>查看验案笺</button></div>'+
      (own?'<details class="audit"><summary>预览案笺</summary><div class="body"><p><b>'+esc(own.author)+'</b></p>'+
        '<button type="button" class="paper-link" data-ui-click="'+esc(chart)+'">看我查过的原盘</button>'+cardHTML(own,e)+'</div></details>':'')+
      '</section><section class="card"><h2>同道案笺</h2><p class="small muted">收下同一期的案笺文件，逐题对照彼此的原断。</p>'+
      '<label class="f" for="weekly-peer-file">导入同道案笺</label><input type="file" id="weekly-peer-file" accept=".json,application/json" data-ui-change="weeklyImport(this)">'+
      (peers.length?peers.map(p=>'<details class="audit weekly-peer"><summary>'+esc(p.author)+'</summary><div class="body">'+
        '<button type="button" class="act ghost" data-peer-compare '+weekAction('compare:'+p.id,e.week)+'>与我的原断对读</button>'+cardHTML(p,e)+'</div></details>').join(''):
        '<p class="small muted">还没有同道案笺。</p>')+'</section>'+archives+end;
  }
  let pendingShare=null;
  function shareOptions(){return Object.fromEntries(['author','reflection','basis','timing','boardNotes','method','credit','lineage','explanation'].map(key=>[key,!!document.getElementById('share-'+key)?.checked]));}
  function sharePreview(e,b,kind,options={}){
    const focus=document.activeElement?.id,scroll=document.querySelector('#modal .modal-sheet')?.scrollTop||0;
    pendingShare={week:e.week,batchId:b.batchId,kind};
    const card=sharedStudyCard(makeStudyCard(b,e,local(e.week).note),options);
    const labels={author:'附上署名',reflection:'附上复盘手记',basis:'附上原断依据',timing:'附上应期',boardNotes:'附上盘注',method:'附上用法与来源',credit:'附上方法致谢',lineage:'附上自留师承',explanation:'附上公开追加说明'};
    openSheet('<p>默认只分享本题选择与公开盘面。勾选后，相关文字才会进入下载文件或打印件。</p>'+
      Object.entries(labels).map(([key,label])=>'<label class="preset-check"><input type="checkbox" id="share-'+key+'" '+(options[key]?'checked ':'')+' data-ui-change="weeklyAction(\'previewShare\',\''+e.week+'\')"> '+label+'</label>').join('')+
      '<article data-share-preview><p>'+esc(card.author)+'</p>'+cardHTML(card,e)+'</article>'+
      '<button type="button" class="act primary" '+weekAction('confirmShare',e.week)+'>'+(kind==='export'?'确认下载案笺':'查看打印预览')+'</button>','分享预览');
    if(focus?.startsWith('share-')){document.getElementById(focus)?.focus({preventScroll:true});const body=document.querySelector('#modal .modal-sheet');if(body)body.scrollTop=scroll;}
  }
  async function action(kind,week) {
    const e=studyEdition(week);
    if(!e)return;
    if(kind==='open'){go(studyRoute(week));return;}
    if(kind==='start'){books.open(e.scope,false,e.week,studyRoute(e.week));return;}
    if(kind==='invite'){
      const url=invitation(e.week);
      try {if(!url)throw Error('NO_VERIFIED_PUBLIC_LINK');await navigator.clipboard.writeText(url);toast('已复制本期链接');}
      catch {toast('可把本期日期与应用入口发给同道');}
      return;
    }
    const b=currentBatch(e);
    if(['previewShare','confirmShare'].includes(kind)){
      if(!pendingShare||pendingShare.week!==week||pendingShare.batchId!==b?.batchId||b?.status!=='SEALED'||!document.querySelector('[data-share-preview]'))return;
      const options=shareOptions(),mode=pendingShare.kind;
      if(kind==='previewShare'){sharePreview(e,b,mode,options);return;}
      const card=sharedStudyCard(makeStudyCard(b,e,local(week).note),options);
      pendingShare=null;
      if(mode==='export'){downloadJson('云笈案笺-'+week+'.json',card);toast('案笺已准备下载');}
      else await printCard(e,b,false,card);
      return;
    }
    if (kind==='printInvite') { await printCard(e,null,true); return; }
    if (kind.startsWith('compare:') && b?.status==='SEALED') {
      const peer=(local(e.week).peers||[]).find(row=>row.id===kind.slice('compare:'.length));
      if (peer) peerComparison(e,b,peer);
      return;
    }
    if(b?.status!=='SEALED'||!['save','export','printResult'].includes(kind))return;
    const note=currentNote(week);
    const card=makeStudyCard(b,e,note);
    if(!card)return;
    if(!store(week,{...local(week),note}))return;
    if(kind==='printResult'||kind==='export'){sharePreview(e,b,kind);return;}
    rerender();toast('手记已保存');
  }
  async function importPeer(input) {
    const route=getRoute(),e=studyEdition(route.week||currentStudyWeek());
    const file=input.files?.[0];
    if(!file || route.name!=='weekly' || !e || currentBatch(e)?.status!=='SEALED')return;
    try {
      if(file.size>100*1024)throw Error('案笺文件过大');
      const peer=readStudyCard(parseImportedJson(await file.text(),{maxBytes:100*1024}),e);
      if(!peer)throw Error('案笺期次、原题或格式不符');
      if(getRoute()!==route || currentBatch(e)?.status!=='SEALED')return;
      if(peer.id===currentBatch(e).batchId)throw Error('这张案笺是你自己的');
      const data=local(e.week),peers=Array.isArray(data.peers)?data.peers:[];
      if(peers.some(p=>p.id===peer.id))throw Error('已收录这张案笺');
      if(peers.length>=MAX_PEERS)throw Error('本期案笺已满');
      if(store(e.week,{...data,note:currentNote(e.week),peers:[...peers,peer]})){rerender();toast('已收录同道案笺');}
    } catch(error) {toast(error instanceof SyntaxError?'未能读取案笺，请选择下载的 JSON 文件':error.message);}
    finally {input.value='';}
  }
  function merge(incoming) {
    if(!incoming || typeof incoming!=='object' || Array.isArray(incoming))return 0;
    const state=getState(), next={...state.weeklyStudy};
    let count=0;
    for(const [week,row] of Object.entries(incoming)){
      const e=studyEdition(week);
      if(!e||!row||currentBatch(e)?.status!=='SEALED')continue;
      const prior=next[week]||{};
      const peers=Array.isArray(prior.peers)?[...prior.peers]:[];
      for(const raw of Array.isArray(row.peers)?row.peers:[]){
        const card=readStudyCard(raw,e);
        if(peers.length<MAX_PEERS&&card&&card.id!==currentBatch(e).batchId&&!peers.some(p=>p.id===card.id)){peers.push(card);count++;}
      }
      const note=prior.note||(typeof row.note?.author==='string'&&typeof row.note?.reflection==='string'
        ?{author:row.note.author.slice(0,32),reflection:row.note.reflection.slice(0,1200),...(publicExplanation({text:row.note.publicExplanation,atUtc:row.note.publicExplanationAtUtc})?{publicExplanation:row.note.publicExplanation.slice(0,1800),publicExplanationAtUtc:row.note.publicExplanationAtUtc}:{})}:null);
      if(note&&!prior.note)count++;
      if(peers.length||note)next[week]={peers,...(note?{note}:{})};
    }
    if(count)state.weeklyStudy=next;
    return count;
  }
  return {entry,render,action,importPeer,merge};
}
