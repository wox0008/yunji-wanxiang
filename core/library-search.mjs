// Public catalogue fields only: no outcomes, answer keys or reveal-source titles.
export function normalizeLibrarySearch(value) {
  const variants = {'賽':'赛','屆':'届','術':'术','數':'数','門':'门','財':'财','時':'时','驗':'验','盤':'盘','學':'学','歷':'历','體':'体','問':'问','資':'资','葉':'叶','夢':'梦','簡':'简','國':'国','師':'师','庫':'库'};
  return String(value ?? '').normalize('NFKC').toLocaleLowerCase('zh-CN').replace(/[賽屆術數門財時驗盤學歷體問資葉夢簡國師庫]/g, c => variants[c]).replace(/紫薇/g,'紫微').trim();
}

export function matchesLibraryQuery(entry, query) {
  const tokens = normalizeLibrarySearch(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const hay = normalizeLibrarySearch([
    entry.title,entry.description,...(entry.methods||[]),...(entry.caseNames||[]),
    ...(entry.keywords||[]),...(entry.origins||[]).map(o=>o.label),
    ...(entry.providers||[]).map(p=>p.title)
  ].join(' ')).replace(/\s+/g,'');
  return tokens.every(token=>hay.includes(token));
}

export function topicSearchQuery(entry, query) {
  const q=normalizeLibrarySearch(query);
  // Only forward an exact public name fragment; method/source searches select
  // the collection without creating an unrelated empty picker query.
  return q && (entry.caseNames||[]).some(name=>normalizeLibrarySearch(name).includes(q)) ? String(query).trim() : '';
}
