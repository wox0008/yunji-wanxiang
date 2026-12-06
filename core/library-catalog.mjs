import { questionProvenance, ORIGIN_LABELS } from './question-provenance.mjs';

export const CATALOG_SECTIONS = Object.freeze([
  {id:'people', title:'人物事件', description:'人生节点 · 流年际遇', version:'v3.4.0-open.1', path:'v3.4.0-open.1', methods:['紫微','八字','西占']},
  {id:'investment', title:'科技投资', description:'介入时机 · 求财谋事 · 企业终局', version:'v3.3.0-launch.1', path:'v3.3.0-launch.1', methods:['奇门','梅花']},
  {id:'wealth', title:'求财谋事', description:'债务回收 · 股票 · 预测市场', version:'v3.4.1-open.1', path:'v3.4.1-open.1', methods:['奇门','梅花']},
  {id:'current', title:'时事待验', description:'当下人物 · 先断后验', methods:['六爻','梅花','奇门','八字','紫微']},
]);
const PROVIDER_NAMES = {
  'book.douban.com':'豆瓣读书', 'simple.wikipedia.org':'维基百科（简易英语版）',
  'about.fb.com':'Meta 公司资料', 'appliedantitrust.com':'Applied Antitrust',
  'big5.sse.com.cn':'上海证券交易所', 'static.sse.com.cn':'上海证券交易所',
  'file.cdn.minimax.io':'MiniMax 公司资料', 'www.minimax.io':'MiniMax 公司资料',
  'm.jiemian.com':'界面新闻', 'trellis.law':'Trellis 法律资料',
  'www.cyberport.hk':'香港数码港', 'www.energy.gov':'美国能源部',
  'www.infoq.cn':'InfoQ', 'www.iporesults.hkex.com.hk':'香港交易所',
  'www.nbd.com.cn':'每日经济新闻', 'www.paulweiss.com':'Paul, Weiss 律师事务所',
  'www.qimingvc.com':'启明创投', 'www.unitree.com':'宇树科技',
  'ethw.org':'工程与科技史维基', 'frankclifford.co.uk':'Frank Clifford',
  'nvidianews.nvidia.com':'NVIDIA 新闻', 'www.nasdaq.com':'纳斯达克',
  'www.simonandschuster.com':'Simon & Schuster', 'www.ustr.gov':'美国贸易代表办公室',
  'www.astro.com':'Astro-Databank', 'en.wikipedia.org':'维基百科', 'zh.wikipedia.org':'维基百科',
  'static.cninfo.com.cn':'巨潮资讯', 'www.cninfo.com.cn':'巨潮资讯',
  'www.sec.gov':'SEC EDGAR', 'www.hkexnews.hk':'香港交易所披露易',
  'www1.hkexnews.hk':'香港交易所披露易', 'www.sse.com.cn':'上海证券交易所',
  'www.szse.cn':'深圳证券交易所', 'www.szse.com.cn':'深圳证券交易所',
  'googlepress.blogspot.com':'Google 新闻档案', 'polymarket.com':'Polymarket',
  'gamma-api.polymarket.com':'Polymarket', 'kalshi.com':'Kalshi',
  'api.elections.kalshi.com':'Kalshi', 'www.tesla.com':'Tesla', 'ir.tesla.com':'Tesla 投资者关系',
  'investor.nvidia.com':'NVIDIA 投资者关系', 'www.whitehouse.gov':'白宫公开资料',
};

// The public index contains provider-level citations only. Event URLs, article
// titles, labels, dates and quotations remain in the original reveal flow.
export function provider(value) {
  const raw=typeof value==='string'?value:value?.url||value?.sourceRef;
  try {
    const u=new URL(raw);
    if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return null;
    const title=PROVIDER_NAMES[u.hostname]||u.hostname.replace(/^www\./,'');
    let url=u.origin+'/';
    if(u.hostname==='www.astro.com')url='https://www.astro.com/astro-databank/';
    if(['big5.sse.com.cn','static.sse.com.cn'].includes(u.hostname))url='https://www.sse.com.cn/';
    if(u.hostname==='file.cdn.minimax.io')url='https://www.minimax.io/';
    if(u.hostname==='static.cninfo.com.cn')url='https://www.cninfo.com.cn/';
    if(u.hostname==='gamma-api.polymarket.com')url='https://polymarket.com/';
    if(u.hostname==='api.elections.kalshi.com')url='https://kalshi.com/';
    return {title,url};
  } catch { return null; }
}
function collectProviders(value,out) {
  if(!value)return;
  if(typeof value==='string'){const p=provider(value);if(p)out.set(p.url,p);return;}
  if(Array.isArray(value)){for(const v of value)collectProviders(v,out);return;}
  if(typeof value==='object')for(const [k,v] of Object.entries(value)){
    if(['url','sourceRef','sources','birthSource','deathSource','eventSource','inputSources'].includes(k))collectProviders(v,out);
  }
}
export function projectCategory(spec, doc) {
  const isOpen=spec.id==='current';
  const cases=doc.cases||[], cards=isOpen?cases.flatMap(c=>c.questions||[]):doc.cards||[];
  const byCase=new Map(cases.map(c=>[c.caseId||c.id,c]));
  const counts=new Map(),providers=new Map();
  for(const card of cards){
    const c=byCase.get(card.caseId)||{};
    const provenance=isOpen
      ? {kind:card.provenance?.origin==='ORIGINAL'&&card.provenance?.author==='WOX'?'PROJECT_ORIGINAL':'UNKNOWN'}
      : questionProvenance(card,c,doc.manifest);
    counts.set(provenance.kind,(counts.get(provenance.kind)||0)+1);
    for(const value of [provenance.backgroundSources,provenance.outcomeSources,card.inputSources,card.outcomeEvidence,card.sources,c.inputSources,c.birthData,c.evidence,c.event,c.sources,c.birth?.sources])collectProviders(value,providers);
  }
  return {
    id:spec.id,title:spec.title,description:spec.description,version:isOpen?null:spec.version,
    caseCount:new Set(cards.map(c=>c.caseId)).size,questionCount:cards.length,methods:[...spec.methods],
    caseNames:[...new Set(cases.flatMap(c=>[c.subject?.name,c.subject?.nameZh,c.person?.name,typeof c.person==='string'?c.person:null,c.name].filter(v=>typeof v==='string'&&v.trim())))],
    origins:[...counts].sort(([a],[b])=>a.localeCompare(b)).map(([kind,count])=>({kind,label:ORIGIN_LABELS[kind]||'来源待补',count})),
    providers:[...providers.values()].sort((a,b)=>a.url.localeCompare(b.url)),
  };
}
export function validateCatalog(doc) {
  if(doc?.schemaVersion!=='YunjiLibraryCatalog_v1'||!Array.isArray(doc.categories)||doc.categories.length!==CATALOG_SECTIONS.length)throw Error('目录格式不完整');
  for(let i=0;i<doc.categories.length;i++){
    const c=doc.categories[i],s=CATALOG_SECTIONS[i];
    if(c.id!==s.id||c.title!==s.title||c.version!==(s.version||null)||!Number.isSafeInteger(c.caseCount)||c.caseCount<0||!Number.isSafeInteger(c.questionCount)||c.questionCount<0||!Array.isArray(c.providers)||!Array.isArray(c.origins)||!Array.isArray(c.methods))throw Error('目录条目不完整');
    if(c.origins.reduce((n,x)=>n+x.count,0)!==c.questionCount)throw Error('题目归属统计不一致');
    if(c.providers.some(p=>!provider(p)))throw Error('资料源格式不完整');
  }
  return doc;
}
