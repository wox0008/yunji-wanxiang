export function latestPracticeDraft(drafts, pack, availablePacks=[]) {
  const registered=new Set(availablePacks.filter(p=>p.packId!=='PBL-PRACTICE-FIXTURES').map(p=>`${p.packId}|${p.version}`));
  if(pack?.packId&&pack.packId!=='PBL-PRACTICE-FIXTURES')registered.add(`${pack.packId}|${pack.version}`);
  const stamp=d=>{const t=Date.parse(d.updatedAtUtc||d.startedAtUtc||'');return Number.isFinite(t)?t:0;};
  return Object.values(drafts||{}).filter(d=>d&&typeof d.cardId==='string'&&!d.submittedRecordId
    &&registered.has(`${d.packId}|${d.packVersion}`)
    &&(d.packVersion!==pack?.version||d.packId!==pack?.packId||pack.cardById.has(d.cardId)))
    .sort((a,b)=>stamp(b)-stamp(a)||a.cardId.localeCompare(b.cardId))[0]||null;
}
