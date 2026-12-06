import {normalizeContributors} from './source-attribution.mjs';
import {publicSourceLink} from './share-privacy.mjs';
// Authorship concerns the authored question; referenced facts retain their sources.
const OWNED_PACKS = new Set(['PBL-PRACTICE-PERSON', 'PBL-PRACTICE-MULTIDOMAIN', 'PBL-PRACTICE-TECH-EQUITY']);
export const ORIGIN_LABELS = Object.freeze({ PROJECT_ORIGINAL: '云笈原创', CONTEST_ORIGINAL: '赛事原题', ADAPTED: '引用改编', CONTRIBUTED: '同道投稿', UNKNOWN: '来源待补' });
export function sourceLink(value, fallback = '资料出处') {
  const item = typeof value === 'string' ? {url:value} : (value || {});
  try {
    const safe=publicSourceLink(item.url || item.sourceRef);if(!safe)return null;
    const u = new URL(safe);
    if (!['https:', 'http:'].includes(u.protocol)) return null;
    return {url:u.href, title:item.title || item.name || (u.hostname === 'www.astro.com' ? 'Astro-Databank 出生资料' : u.hostname === 'static.cninfo.com.cn' ? '巨潮资讯公告' : u.hostname.includes('wikipedia.org') ? '人物公开资料' : u.hostname) || fallback, publishedDate:item.publishedDate || item.date || null};
  } catch { return null; }
}
function sources(values) {
  return [...new Map(values.map(x=>sourceLink(x)).filter(Boolean).map(x=>[x.url,x])).values()];
}
export function questionProvenance(card = {}, caseRow = {}, pack = {}) {
  if (card.questionProvenance?.schemaVersion === 'YunjiQuestionProvenance_v1') return structuredClone(card.questionProvenance);
  const declared = card.questionSource || caseRow.questionSource;
  const isOriginal = OWNED_PACKS.has(pack.packId) && (card.construction?.constructedQuestion === true || caseRow.construction?.constructedQuestion === true) && !declared;
  const kind = declared ? (ORIGIN_LABELS[declared.kind] ? declared.kind : 'UNKNOWN') : isOriginal ? 'PROJECT_ORIGINAL' : 'UNKNOWN';
  const evidence = card.outcomeEvidence || {};
  return {
    schemaVersion:'YunjiQuestionProvenance_v1', kind, label:ORIGIN_LABELS[kind],
    author:isOriginal ? 'WOX' : (declared?.author || null),
    contributors:normalizeContributors({author:isOriginal?'WOX':declared?.author,...declared?.contributors}),
    workTitle:isOriginal ? '云笈万象原创题库' : (declared?.title || null),
    questionSource:declared ? sourceLink(declared) : null,
    attributionBasis:isOriginal ? '本项目题包内明确声明 constructedQuestion；原创归属指设问与练习设计。' : null,
    packId:pack.packId || null, packVersion:pack.version || null,
    backgroundSources:sources([...(caseRow.inputSources || []), ...(card.inputSources || []), ...(caseRow.birthData?.url ? [caseRow.birthData] : [])]),
    outcomeSources:sources([evidence, ...(evidence.sources || []), ...(card.label?.sourceRef ? [card.label.sourceRef] : []), ...(caseRow.evidence?.url ? [caseRow.evidence] : []), ...(caseRow.event?.sourceRef ? [caseRow.event.sourceRef] : [])]),
  };
}
export function matchesOrigin(card, caseRow, pack, filter) {
  return !filter || filter === 'ALL' || questionProvenance(card, caseRow, pack).kind === filter;
}
