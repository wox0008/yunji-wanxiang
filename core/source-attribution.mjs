// Declared contributions only; missing roles are never inferred from a school label.
export const CONTENT_KINDS=[['QUOTE','原文引用'],['PARAPHRASE','转述'],['OWN_ANALYSIS','本人理解']];
export const CONTRIBUTOR_ROLES=[['author','原作者'],['interpreter','讲解者'],['editor','整理者'],['host','共修主持'],['adapter','练习适配']];
export function normalizeContributors(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 return Object.fromEntries(CONTRIBUTOR_ROLES.filter(([key])=>typeof raw[key]==='string'&&raw[key].trim()).map(([key])=>[key,raw[key].trim().slice(0,120)]));
}
export const contributorRows=raw=>{const clean=normalizeContributors(raw);return CONTRIBUTOR_ROLES.filter(([key])=>clean[key]).map(([key,label])=>[label,clean[key]]);};
