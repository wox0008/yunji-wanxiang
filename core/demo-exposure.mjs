// WOX — AGPL-3.0-only. Fixed public demonstration IDs only; no network or visitor ID.
export const INTRO_EXPOSURE_KEY='xiaowo-intro-exposure-v1';
const examples=Object.freeze({'classic-stock':['ZY-STOCK-A'],'google-ipo':['TE-01']});
const allowed=Object.keys(examples);
export const introExposureIds=value=>Array.isArray(value)?allowed.filter(id=>value.includes(id)):[];
export function introExposureFromURL(url){
 const values=url.searchParams.getAll('demo');
 return values.length===1?introExposureIds(values):[];
}
export function readIntroExposures(storage){
 try{const raw=storage.getItem(INTRO_EXPOSURE_KEY);return raw&&raw.length<1024?introExposureIds(JSON.parse(raw)):[];}catch{return [];}
}
export function rememberIntroExposure(storage,ids){
 const next=introExposureIds([...readIntroExposures(storage),...introExposureIds(ids)]);
 if(!next.length)return false;
 try{const raw=JSON.stringify(next);if(storage.getItem(INTRO_EXPOSURE_KEY)!==raw)storage.setItem(INTRO_EXPOSURE_KEY,raw);return storage.getItem(INTRO_EXPOSURE_KEY)===raw;}catch{return false;}
}
export function mergeIntroExposures(state,ids){
 const previous=introExposureIds(state.bankMeta?.introExposures);
 const next=introExposureIds([...previous,...introExposureIds(ids)]);
 if(JSON.stringify(previous)===JSON.stringify(next))return false;
 state.bankMeta={...state.bankMeta,introExposures:next};return true;
}
export function hasIntroExposure(state,...caseIds){
 return introExposureIds(state.bankMeta?.introExposures).some(id=>examples[id].some(c=>caseIds.includes(c)));
}
