import {methodSnapshot,readMethodSnapshot,publicMethodSnapshot,publicNoteKey,publicExplanation,mergeMethodMeta} from './core/method-provenance.mjs';
import {methodPickerHTML,methodSourceHTML} from './core/method-provenance-ui.mjs';
import {INTRO_EXPOSURE_KEY,readIntroExposures,introExposureFromURL,mergeIntroExposures} from './core/demo-exposure.mjs';
import {publicEntryRoute} from './core/entry-route.mjs?v=R10.6.0-intro.2';
import {readJsonImport} from './core/import-file.mjs';
import {configureUsagePolicy,countUsage,sectionForRoute,usageCountsAvailable} from './core/usage-counts.mjs';
// app.mjs — 云笈万象 · 验案练习 R8（题库/练习闭环/流月）
// R8：题库导入/导出/备份、错题本/复习/筛选、同题多法、紫微流月/流日、八字流月、城市经度、奇门五不遇时。
// 六仪击刑按题包 QIMEN-LIUYI-JIXING-V1 规则输出读取，自由练不自行推算。
// 卦爻辞按维基文库逐页固定版本接入，影印校勘尚未完成。
// 规则层：六爻/梅花/摇卦/干支/农历复用 xuanji-repro-r1（2026-11-08 拷贝）；
// 奇门 = qimen-core.mjs（MIT，2026-05-27 向量对表）；紫微 = iztro 2.6.1（MIT，ziwei-v4 数据集 50/50 抽样+全库 7,697/7,697 对表，yearDivide=normal）。
// 八字 = 本 lab 规则实现（四柱已用三组参考图核对一致；神煞为子集；未与商业软件逐盘对表）。
// 铁规矩：弃权进分母 · 冲突不抹平 · 只考本门会断的 · 不编概率 · 封存哈希不可改 · 最小样本 15。
// 紫微/八字：题库未注册断法 → 可排盘可断，但只作研习记录（NOT_ELIGIBLE），不计准确率。
import { hexReferenceHTML, flightHTML, qimenReferenceHTML } from './core/chart-references-ui.mjs';
import { createAstro } from './core/astro.mjs';
import { createLunar } from './core/lunar.mjs';
import { createGanzhi } from './core/ganzhi.mjs';
import { listHexagrams, getHexagramByTrigrams } from './core/bagua.mjs';
import {hanCount,requireCastNumbers} from './core/hex-input.mjs';
import { timeGua, numberGua, buildLiuyaoChart, NUM_TO_TRIGRAM, BRANCH_NUM } from './core/liuyao.mjs';
import { meihuaTimeGua, meihuaNumberGua, buildMeihuaChart } from './core/meihua.mjs';
import { mulberry32, tossOnce, tossesFromMarks } from './core/yaogua.mjs';
import { createQimen } from './core/qimen-adapter.mjs';
import { createZiwei } from './core/ziwei-adapter.mjs';
import { createBazi } from './core/bazi.mjs';
import { createBankModule } from './bank.mjs?v=R10.6.0';
import { TERMS_VERSION, COPYRIGHT_LINE, ABOUT_TEXT, EULA_TEXT, PRIVACY_TEXT, THIRD_PARTY_LICENSES } from './legal.mjs?v=R10.6.0';

import { createProspective } from './prospective.mjs?v=R10.6.0';
import { createLibrary } from './library.mjs?v=R10.6.0';
import { createWorkbooks } from './workbooks.mjs?v=R10.6.0';
import { createWeeklyStudy } from './weekly-study.mjs?v=R10.6.0';
import { studyEdition } from './core/weekly-study.mjs?v=R10.6.0';
import { createChartPresets } from './chart-presets.mjs?v=R10.6.0';
import { calendarDate, chartDateSteps } from './core/chart-date.mjs';
import { normalizeLibrarySearch } from './core/library-search.mjs';
import { notebookAttrs, notebookMatches } from './core/notebook-search.mjs';
import { validWorkbook, WORKBOOK_KIND } from './core/reference-workbooks.mjs?v=R10.6.0';
import { commitState, zonedBirthInstant, zonedBirthCandidates, firstFreeReadings, mergeOpenExposure } from './core/prospective.mjs?v=R10.6.0';

import { calendarEvent, civilStamp, caseDatesIssue, freeTimingIssue, followUpTimeline, availableForReading, followUpsOnly, freeProgressOnly, validateBookBackup, freeChartIssue, resolveReviewRecord, freeDeadline, freeEventDateIssue, freeSettlementReview, sameJson, DRILLS } from './core/case-tools.mjs?v=R10.6.0';

import {freeQuestionKey,projectFreeResults,recordQuestionOutcome,mergeQuestionOutcomes} from './core/free-results.mjs?v=R10.6.0';
import {sealFreeOriginal,verifyBookSeals,sealScopeLabel,mergeBankReview,bankRecordForDraft,bankBatchRecords,bankBatchSourceId,bankRevealState,sameFreeJudgment} from './core/record-integrity.mjs?v=R10.6.0';
import {publicEntryLink,publicSourceLink} from './core/share-privacy.mjs';
import {installUiActions} from './core/ui-actions.mjs';
import {parseImportedJson,encryptBackup,decryptBackup,isEncryptedBackup,clearAppStorage,MAX_IMPORT_BYTES} from './core/privacy.mjs';

import { SELF_MODES, selfMode, validateSelfQuestion, selfQuestionSnapshot, selfReadingLabel, isSelfReviewOnly } from './core/practitioner-workflow.mjs';
import { natalCandidateComparison } from './core/natal-comparison.mjs';
const APP_VERSION = 'R10.6.0';
let protectedBackupImport=null,activeVoice=null;

const astro = createAstro(window.Astronomy);
const lunar = createLunar(astro);
const ganzhi = createGanzhi(astro);
let qimenEngine = null, ziweiEngine = null, baziEngine = null;
try { qimenEngine = createQimen({ astro, ganzhi, lunar }); } catch (e) { console.error('QIMEN_UNAVAILABLE', e); }
try { ziweiEngine = createZiwei(window.iztro, astro); } catch (e) { console.error('ZIWEI_UNAVAILABLE', e); }
try { baziEngine = createBazi({ astro, ganzhi, lunar }); } catch (e) { console.error('BAZI_UNAVAILABLE', e); }

// —— 时间口径（全局设置；起盘时固化到 rec.timeSettings）——
const TIME_DEFAULTS = { timeMode: 'CIVIL', longitudeDeg: 120, dayBoundary: 'ZI' };
const CITIES = [
  ['北京', 116.41], ['上海', 121.47], ['广州', 113.26], ['深圳', 114.06], ['香港', 114.17],
  ['成都', 104.07], ['重庆', 106.55], ['西安', 108.94], ['武汉', 114.30], ['杭州', 120.15],
  ['南京', 118.80], ['台北', 121.56], ['乌鲁木齐', 87.62], ['拉萨', 91.14], ['哈尔滨', 126.53],
];
let timeSettings = (() => {
  try { const raw = localStorage.getItem('xiaowo-time-settings'); if (raw) return { ...TIME_DEFAULTS, ...JSON.parse(raw) }; } catch (e) {}
  return { ...TIME_DEFAULTS };
})();
function saveTimeSettings() { try { localStorage.setItem('xiaowo-time-settings', JSON.stringify(timeSettings)); } catch (e) {} }
function timeOffsetMinutes(date, s = timeSettings) {
  if (s.timeMode === 'CIVIL') return 480;
  const lon = Number(s.longitudeDeg);
  let m = 480 + ((Number.isFinite(lon) ? lon : 120) - 120) * 4;
  if (s.timeMode === 'TRUE_SOLAR') { try { m += astro.equationOfTimeMinutes(date); } catch (e) {} }
  return m;
}
function shiftedLocalDate(date, s = timeSettings) { return new Date(date.getTime() + (timeOffsetMinutes(date, s) - 480) * 60000); }
function timeModeName(s) { return s.timeMode === 'CIVIL' ? '东八区民用时' : s.timeMode === 'MEAN_SOLAR' ? '平太阳时' : '真太阳时'; }
function castClock(rec) {
  const instant=new Date(rec.castTimeUtc),settings={...timeSettings,longitudeDeg:Number(timeSettings.longitudeDeg)};
  return {instant,settings,fp:ganzhi.computeFourPillars(instant,settings),
    lu:lunar.lunarFromDate(shiftedLocalDate(instant,settings))};
}
function timeSettingsLabel(s, date) {
  const mode = s.timeMode === 'CIVIL' ? '民用时（东八区）' : s.timeMode === 'MEAN_SOLAR' ? '平太阳时' : '真太阳时';
  const off = Math.round(timeOffsetMinutes(date, s));
  const delta = off - 480;
  const deltaText = delta === 0 ? '±0m' : `${delta > 0 ? '+' : ''}${delta}m`;
  const lon=Number(s.longitudeDeg);
  const lonText = s.timeMode === 'CIVIL' ? '' : `（经度 ${Math.abs(lon)}°${lon<0?'W':'E'}，${deltaText}）`;
  const zi = s.dayBoundary === 'ZI' ? '子时换日 23:00（晚子算次日）' : '子时换日 00:00（晚子算当日）';
  return `${mode}${lonText} · ${zi}`;
}
function setTimeMode(v) { flushFreeDraft();timeSettings.timeMode = v; saveTimeSettings(); render(); }
function setLongitude(v) { flushFreeDraft();const n = Number(v); if (Number.isFinite(n) && n >= -180 && n <= 180) timeSettings.longitudeDeg = n; saveTimeSettings(); render(); }
function setDayBoundary(v) { flushFreeDraft();timeSettings.dayBoundary = v; saveTimeSettings(); render(); }

// —— 流派与口径 ——
const SCHOOL_DEFAULTS = { liuyaoConvention: 'backYang', ziweiYearDivide: 'normal', baziQiYunDays: 3, qimenSchool: 'yang', dstMode: 'off' };
let schoolSettings = (() => {
  try { const raw = localStorage.getItem('xiaowo-school-settings'); if (raw) return { ...SCHOOL_DEFAULTS, ...JSON.parse(raw) }; } catch (e) {}
  return { ...SCHOOL_DEFAULTS };
})();
function saveSchoolSettings() { try { localStorage.setItem('xiaowo-school-settings', JSON.stringify(schoolSettings)); } catch (e) {} }
function setLiuyaoConvention(id, v) {
  if(!['backYang','faceYang'].includes(v))return;
  flushFreeDraft();
  schoolSettings.liuyaoConvention = v; saveSchoolSettings();
  const d=recById(id)?.draft;
  if(d?.seed!=null || d?.tosses?.length){toast('当前已起卦，沿用原记法。重摇时使用新记法。');}
  render();
}
function setZiweiYearDivide(v) { schoolSettings.ziweiYearDivide = v; saveSchoolSettings(); render(); }
function setBaziQiYun(v) { schoolSettings.baziQiYunDays = Number(v) || 3; saveSchoolSettings(); render(); }
function setQimenSchool(v) { schoolSettings.qimenSchool = v; saveSchoolSettings(); render(); }
function setDstMode(v) { schoolSettings.dstMode = v; saveSchoolSettings(); render(); }
// 中国 1986–1991 夏令时（tzdata Asia/Shanghai；墙钟口径，开始 02:00 → 结束 02:00）
const DST_WINDOWS = [
  [198605040200, 198609140200], [198704120200, 198709130200], [198804170200, 198809110200],
  [198904160200, 198909170200], [199004150200, 199009160200], [199104140200, 199109150200],
];
function wallKey(dateStr, timeStr) { return Number(String(dateStr).replace(/-/g, '') + String(timeStr).replace(':', '')); }
function isChinaDstWallClock(dateStr, timeStr) {
  const k = wallKey(dateStr, timeStr);
  return DST_WINDOWS.some(([a, b]) => k >= a && k < b);
}
function parseBirthInstant(dateStr, timeStr, dstMode, birthZone, birthOffset) {
  if (birthZone) return {...zonedBirthInstant(dateStr,timeStr,birthZone,birthOffset),dst:false};
  const base = new Date(`${dateStr}T${timeStr}:00+08:00`);
  if(calendarDate(dateStr)!==dateStr||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(timeStr)||!Number.isFinite(+base))throw Error('出生日期或时间无效');
  let dst = false;
  if (dstMode === 'auto' && isChinaDstWallClock(dateStr, timeStr)) { base.setTime(base.getTime() - 3600000); dst = true; }
  return { instant: base, dst };
}

// Reviewed public example for free practice. A historical clock time was not recorded.
const CASES = [
  {
    "caseId": "WOX-OPEN-DEBT-01-FREE",
    "questionType": "OWNED_OR_DUE_RECEIVABLE_RECEIPT",
    "questionText": "科远智慧所涉已生效判决中的 209,998,885.83 元本金，能否在 2025 年 7 月 21 日结束前实际收到？",
    "askedAtUtc": null,
    "windowEnd": "2025-07-21",
    "cohort": "R",
    "answer": "YES",
    "outcomeAtUtc": null,
    "sourceType": "PUBLIC_ANNOUNCEMENT",
    "sourceRef": "https://static.cninfo.com.cn/finalpage/2025-07-22/1224237020.PDF"
  }
];
const TYPE_NAMES = {
  OWNED_OR_DUE_RECEIVABLE_RECEIPT: '应收款能否收回', SALE_PROCEEDS_RECEIPT: '销售回款',
  MARKET_BINARY_SETTLEMENT: '市场二元结算', PERSONAL_FINANCIAL_GAIN: '个人求财',
  PERSONAL_PLANNED_PURSUIT: '个人谋望', PERSONAL_CAREER_APPLICATION_PROSPECT: '求职申请',
  PERSONAL_EVENT: '其他问事',
  LOCAL_RAIN_OCCURRENCE: '本地降雨', LOCAL_CLEAR_SKY: '本地放晴', TIBO_PERSONAL_RESOURCE_RECEIPT: '个人资源到账',
};
// 资格（读前判定，与结局无关）：题型 → 可计分门派。奇门已接入引擎；紫微未注册题库断法，永不计分。
const ELIGIBLE = {
  OWNED_OR_DUE_RECEIVABLE_RECEIPT: ['奇门', '六爻', '梅花'], SALE_PROCEEDS_RECEIPT: ['奇门', '六爻', '梅花'],
  PERSONAL_FINANCIAL_GAIN: ['六爻', '梅花'], PERSONAL_PLANNED_PURSUIT: ['六爻', '梅花'],
};
const MIN_SAMPLE = 15;
const LSKEY = 'xiaowo-practice-app-r9';
const LEGACY_LSKEY = 'xiaowo-practice-proto-r8';
const SCHOOLS = ['六爻', '梅花', '奇门', '紫微', '八字'];
const METHODS = {
  六爻: [['yao', '在线摇卦'], ['manual', '手工录入'], ['time', '时间起卦'], ['number', '数字起卦'], ['name', '卦名选择']],
  梅花: [['time', '时间起卦'], ['number', '数字起卦'], ['char', '字数起卦'], ['three', '三数起卦']],
  奇门: [['time', '时家 · 时盘']],
  紫微: [['instant', '即时盘（占问时刻）'], ['natal', '本命盘（录入出生）']],
  八字: [['natal', '本命盘（录入出生）']],
};
const SUBJECTS = [
  ['今日天气', 'LOCAL_RAIN_OCCURRENCE', '我所在地今日会不会下雨？（期限：今日）'],
  ['失物', 'PERSONAL_PLANNED_PURSUIT', '我丢失的某物能否找回？（期限：一周内）'],
  ['出行', 'PERSONAL_PLANNED_PURSUIT', '我这次出行是否顺利平安？（期限：行程结束）'],
  ['求财', 'PERSONAL_FINANCIAL_GAIN', '我这次求财能否有所得？（期限：一个月内）'],
  ['赛事', 'MARKET_BINARY_SETTLEMENT', '某场比赛某队能否获胜？（期限：比赛日）'],
  ['谋望', 'PERSONAL_PLANNED_PURSUIT', '我所谋望之事能否成就？（期限：三个月内）'],
  ['求职', 'PERSONAL_CAREER_APPLICATION_PROSPECT', '我这次申请某岗位，一个月内能否收到录用通知？'],
  ['应收款', 'OWNED_OR_DUE_RECEIVABLE_RECEIPT', '我追索的这笔已到期应收款，这次催收能否取得还款？（期限：一个月内）'],
];
// 宫干四化（通行十干四化表：禄/权/科/忌）
const PALACE_MUTAGEN = {
  甲: ['廉贞', '破军', '武曲', '太阳'], 乙: ['天机', '天梁', '紫微', '太阴'],
  丙: ['天同', '天机', '文昌', '廉贞'], 丁: ['太阴', '天同', '天机', '巨门'],
  戊: ['贪狼', '太阴', '右弼', '天机'], 己: ['武曲', '贪狼', '天梁', '文曲'],
  庚: ['太阳', '武曲', '太阴', '天同'], 辛: ['巨门', '太阳', '文曲', '文昌'],
  壬: ['天梁', '紫微', '左辅', '武曲'], 癸: ['破军', '巨门', '太阴', '贪狼'],
};
const GONG_BRANCHES = { 1: ['子'], 2: ['未', '申'], 3: ['卯'], 4: ['辰', '巳'], 5: [], 6: ['戌', '亥'], 7: ['酉'], 8: ['丑', '寅'], 9: ['午'] };
const GATE_EL = { 休门: '水', 生门: '土', 伤门: '木', 杜门: '木', 景门: '火', 死门: '土', 惊门: '金', 开门: '金' };
const GONG_EL = { 1: '水', 2: '土', 3: '木', 4: '木', 5: '土', 6: '金', 7: '金', 8: '土', 9: '火' };
const SHENG5 = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE5 = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const QIMEN_STEM_EL = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const QIMEN_STEM_YANG = { 甲: true, 乙: false, 丙: true, 丁: false, 戊: true, 己: false, 庚: true, 辛: false, 壬: true, 癸: false };
function wuBuYuShi(dayStem, timeStem) {
  return !!dayStem && !!timeStem && KE5[QIMEN_STEM_EL[timeStem]] === QIMEN_STEM_EL[dayStem] && QIMEN_STEM_YANG[dayStem] === QIMEN_STEM_YANG[timeStem];
}

let savedBookRaw = null;
let bookReadError = null;
let recoveryDownloadRaw = null;
let pendingBookRecovery = null;
let bookConflict = false;
let conflictBackupRaw = null;
let S = load();
let pendingIntroExposures=introExposureFromURL(new URL(location.href));
configureUsagePolicy(()=>S.privacyPrefs?.countsEnabled!==false);
let lastUsageRoute=null;
let SAVE_ERROR = null;
function emptyBook() {
  return {records:[],seq:0,importedCases:[],bankRecords:[],bankSeq:0,bankDrafts:{}};
}
function readLocalBook(raw) {
  const s=parseImportedJson(raw);
  const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  if(!object(s)||!Array.isArray(s.records))throw Error('案卷列表格式有误');
  for(const key of ['records','importedCases','bankRecords','bankReveals','openResolutions','chartPresets']) {
    if(s[key]!=null&&(!Array.isArray(s[key])||s[key].some(v=>!object(v))))throw Error('记录列表格式有误');
  }
  for(const key of ['bankDrafts','bankDraftsArchive','bankCaseBatches','openDrafts','openDraftsArchive',
    'openSeen','openBirthChoices','weeklyStudy','askDraft','bankDisplayPrefs','privacyPrefs','bankMeta']) {
    if(s[key]!=null&&!object(s[key]))throw Error('记录内容格式有误');
  }
  if(s.records.some(r=>typeof r.id!=='string'||typeof r.questionText!=='string'||
      ['tags','followUps','followUpsAtCast','resolutionHistory'].some(k=>r[k]!=null&&!Array.isArray(r[k]))))
    throw Error('原断记录格式有误');
  s.importedCases??=[];s.bankRecords??=[];s.bankDrafts??={};
  if(!Number.isFinite(Number(s.bankSeq)))s.bankSeq=0;
  return s;
}
function load() {
  let key=LSKEY, raw=null;
  try {
    raw=localStorage.getItem(key);savedBookRaw=raw;
    // Missing and unreadable are different states. Never migrate over unreadable data.
    if(raw!==null)return readLocalBook(raw);
    key=LEGACY_LSKEY;raw=localStorage.getItem(key);
    if(raw!==null){
      const s=readLocalBook(raw);
      s.migratedFrom=LEGACY_LSKEY;s.migratedAtUtc=new Date().toISOString();
      s.bankRecords=[];s.bankSeq=0;s.bankDrafts={};
      const migrated=JSON.stringify(s);
      try {localStorage.setItem(LSKEY,migrated);savedBookRaw=migrated;}catch{}
      return s;
    }
  } catch(error) {
    bookReadError={key,raw,message:error.message};
  }
  return emptyBook();
}
function allCases() { return [...CASES, ...(S.importedCases || [])]; }
function findCase(caseId) { return allCases().find((c) => c.caseId === caseId) || null; }
function bookSaveNotice() {
  if(bookReadError)return '<p>本机记录无法读取，原始内容未删除。当前列表未载入，已暂停保存。</p>'+
    '<button type="button" class="chip" data-book-recovery data-ui-click="showBookRecovery()">恢复记录</button>';
  if (bookConflict) return '<p>另一标签页已保存较新的记录。本页修改仍在，可先导出，再载入最新。</p>'+
    '<div class="row"><button type="button" class="chip" data-backup-page data-ui-click="exportConflictBook()">导出本页备份</button>'+
    '<button type="button" class="chip" data-load-current data-ui-click="loadCurrentBook()">载入最新记录</button></div>';
  return SAVE_ERROR ? '<p>保存失败：'+esc(SAVE_ERROR)+'。可到「库」导出整本备份。</p>' : '';
}
function updateBookSaveNotice() {
  const notice=document.getElementById('book-save-notice');
  if(!notice)return;
  const content=bookSaveNotice();
  if(notice.dataset.content!==content) {
    notice.dataset.content=content;
    notice.innerHTML=content;
  }
  notice.hidden=!content;
  notice.toggleAttribute('data-book-conflict',bookConflict);
}
function bookIsCurrent() {
  const current=localStorage.getItem(LSKEY)===savedBookRaw;
  if(bookConflict===!current)return current;
  bookConflict=!current;
  conflictBackupRaw=null;
  updateBookSaveNotice();
  if(bookConflict && document.visibilityState==='visible')toast('另一标签页已更新，先查看本页的保存提示');
  return current;
}
function observeBookStorage() {
  try { bookIsCurrent(); } catch {}
}
function save() {
  if(bookReadError){updateBookSaveNotice();return false;}
  try {
    const next=JSON.stringify(S);
    if(!bookIsCurrent())return false;
    if(next!==savedBookRaw) {
      localStorage.setItem(LSKEY,next);
      savedBookRaw=next;
    }
    if(SAVE_ERROR) { SAVE_ERROR=null; updateBookSaveNotice(); }
    return true;
  } catch(e) {
    SAVE_ERROR=e.message;
    updateBookSaveNotice();
    console.error('SAVE_FAILED',e);
    return false;
  }
}
function syncIntroExposures() {
  let seen=[];try{seen=readIntroExposures(localStorage);}catch{}
  const changed=mergeIntroExposures(S,[...seen,...pendingIntroExposures]);
  // Do not consume the only recovery marker until the book is durably saved.
  // Retry even when the in-memory merge already happened during a failed save.
  const persisted=(changed||pendingIntroExposures.length)?save():true;
  if(persisted&&pendingIntroExposures.length){
    const url=new URL(location.href);url.searchParams.delete('demo');
    try{history.replaceState(history.state,'',url);pendingIntroExposures=[];}catch{}
  }
  return changed;
}
function refreshIntroExposures(){
  if(syncIntroExposures() && !document.getElementById('modal') && ['workbook','bankflow','casebatch','casebatchcard'].includes(route.name)){
    flushFreeDraft();bank.flushDraft();render();
  }
}
function exportConflictBook() {
  if(exportBook())conflictBackupRaw=JSON.stringify(S);
}
function loadCurrentBook() {
  flushFreeDraft();
  bank.flushDraft();
  const current=JSON.stringify(S);
  if(current!==savedBookRaw && current!==conflictBackupRaw &&
      !confirm('本页有尚未写入的修改。先取消并导出本页备份，或确认直接载入最新记录。'))return;
  location.reload();
}
function saveOrWarn() {
  if (save()) return true;
  toast(bookConflict?'本页未覆盖较新的记录，可先导出本页备份':`保存失败：${SAVE_ERROR || '本机存储不可写'}`);
  return false;
}
function storageProbe() {
  try {
    const k = '__wox_r9_probe';
    localStorage.setItem(k, '1');
    const v = localStorage.getItem(k);
    localStorage.removeItem(k);
    return v === '1';
  } catch (e) { return false; }
}
const STORAGE_OK = storageProbe();
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function pad(n) { return String(n).padStart(2, '0'); }
function fmtD(iso) { return iso ? iso.slice(0, 10) : '—'; }
function toast(msg) { document.querySelectorAll('.toast').forEach(t=>t.remove()); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role','status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
async function sha256(text) { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return 'unavailable-' + Date.now(); } }
function eligibleSchools(type) { return ELIGIBLE[type] || []; }
function isScoredSchool(rec) { return selfMode(rec)==='EVENT' && eligibleSchools(rec.questionType).includes(rec.school) && ['六爻', '梅花', '奇门'].includes(rec.school); }
function recById(id) { return S.records.find((r) => r.id === id); }
function fmtTerm(t) { if (!t) return '—'; return `${t.name} ${new Date(t.ms + 480 * 60000).toISOString().slice(5, 10)}`; }
function cnTime(fp) { const e = fp.effective; return `${e.y}-${pad(e.m)}-${pad(e.d)} ${pad(e.hh)}:${pad(e.mm)}`; }
function pillarsLine(fp) { return `${fp.year.name}年 ${fp.month.name}月 ${fp.day.name}日 ${fp.hour.name}时（日空 ${fp.dayVoid}）`; }
function timeMetaLine(rec) {
  const s = rec.timeSettings || TIME_DEFAULTS;
  const birth=rec.chartKind==='bazi'?rec.baziBirth:rec.chartKind==='ziwei'?rec.ziweiBirth:null;
  if(birth){
    const input=rec.chartKind==='bazi'?rec.baziInput:rec.ziweiInput;
    const lon=input?.longitudeDeg??birth.longitude??s.longitudeDeg;
    const mode=input?.timeMode||s.timeMode;
    const zone=birth.timeZone==='LEGACY_UTC8'||!birth.timeZone?'东八区旧口径':birth.timeZone;
    const offset=birth.utcOffsetMinutes??(mode==='CIVIL'?(input?.utcOffsetMinutes??input?.offsetMinutes):null);
    const cut=(input?.dayBoundary||s.dayBoundary)==='ZI'?'23:00 换日':'00:00 换日';
    const applied=mode==='CIVIL'?zone:timeModeName({timeMode:mode})+' · '+Math.abs(lon)+'°'+(lon<0?'W':'E');
    return '<div class="meta">本命时间口径：'+esc(applied+(Number.isFinite(offset)?' · '+utcOffsetLabel(offset):'')+' · '+cut)+'</div>';
  }
  return `<div class="meta">时间口径：${esc(timeSettingsLabel(s, new Date(rec.castTimeUtc)))}</div>`;
}
function dstMetaLine(rec) {
  return rec && rec.dstApplied ? '<div class="meta">夏令时校正：出生墙钟 -60 分钟（tzdata Asia/Shanghai 1986–1991）</div>' : '';
}

const invitedStudy=studyEdition(new URL(location.href).searchParams.get('study')||'');
const reviewId=new URL(location.href).searchParams.get('review');
const reviewSig=new URL(location.href).searchParams.get('reviewSeal');
const reviewRecord=resolveReviewRecord(S.records,reviewId,reviewSig);
const rememberedRoute=history.state?.route;
let route=reviewRecord&&rememberedRoute?.name==='reviewmissing'?reviewRoute(reviewRecord):
  rememberedRoute || (reviewId ? reviewRecord?reviewRoute(reviewRecord):{name:'reviewmissing'} :
  invitedStudy?{name:'weekly',week:invitedStudy.week}:publicEntryRoute(new URL(location.href))||{name:'home'});
let caseQuery = '';
let caseFavOnly = false;
let caseSchool = '';
let caseStatus = '';
const scrollMemo = new Map();
const bankRoutes = new Set(['bank','bankflow','bankdetail','casebatch','casebatchcard','casebatchreveal']);
function writePageHistory(method, page, parent) {
  try { history[method]({ route: page, parent }, ''); } catch (e) {}
}
function rememberCurrentPage() {
  scrollMemo.set(routeKey(route), window.scrollY);
}
function showHistoryPage(page) {
  route = page;
  if (bankRoutes.has(page.name)) bank.restoreNavigation(page);
  render(); scrollToRestored(page);
}
function routeKey(r) {
  if (!r) return 'home';
  return [r.name, r.questionId || '', r.tab || '', r.cardId || r.id || r.recordId || '', r.batchId || r.caseId || '', r.name==='workbook'?r.caseId||'':'', r.week || '', r.source || '', r.packVersion || ''].join('|');
}
function scrollToRestored(r) {
  const y = scrollMemo.get(routeKey(r)) || 0;
  requestAnimationFrame(() => window.scrollTo(0, y));
}
function go(r, opts = {}) {
  cancelFileImport();
  if (sheetClosing) { afterSheetClose = () => go(r, opts); return; }
  const current = history.state;
  if (document.getElementById('modal')) closeSheet('replace');
  if (!opts.skipDraftFlush) flushFreeDraft();
  try { bank.flushDraft(); } catch (e) {}
  rememberCurrentPage();
  if (['cast','board'].includes(r.name)) {
    if (route.name === 'cases') r = {...r, returnTo:{name:'cases'}};
    else if (route.id === r.id && route.returnTo) r = {...r, returnTo:route.returnTo};
  }
  const catalogParent = route.catalogReturnTo || (['bank','openbank'].includes(route.name) &&
    ['library','drills'].includes(route.returnTo?.name) ? route.returnTo : null);
  if (catalogParent && ['bank','bankflow','bankdetail','casebatch','casebatchcard','casebatchreveal','openbank','opencase','openrecord'].includes(r.name)) {
    r = {...r, catalogReturnTo:catalogParent};
    if (['bank','openbank'].includes(r.name) && !r.returnTo) r.returnTo = catalogParent;
  }
  if (bankRoutes.has(r.name) && !r.packVersion) {
    const version = bank.packInfo().version;
    if (version) r = {...r, packVersion:version};
  }
  const samePage = routeKey(r) === routeKey(route);
  const replace = opts.replace || samePage || current?.woxSheet;
  writePageHistory(replace ? 'replaceState' : 'pushState', r, replace ? current?.parent : route);
  route = r;
  render(); scrollToRestored(route);
}
function returnToPage(fallback) {
  const parent = history.state?.parent;
  const key = page => routeKey({...page, packVersion:undefined});
  if (parent && key(parent) === key(fallback) &&
      (!fallback.packVersion || parent.packVersion === fallback.packVersion)) {
    history.back();
  } else {
    go(fallback, {replace:true});
  }
}
function tabbar(active) {
  const tabs = [['home', '练', '今日练习'], ['cases', '验', '回看原断'], ['score', '财', '我的成绩'], ['library', '库', '云笈题库']];
  return `<nav class="tabbar" aria-label="主导航">${tabs.map(([k, ic, l]) => `<button type="button" class="${active === k ? 'on' : ''}" aria-label="${ic}，${l}"${active === k ? ' aria-current="page"' : ''} data-ui-click="go({name:'${k}'})"><span class="ic" aria-hidden="true">${ic}</span><span class="tab-label" aria-hidden="true">${l}</span></button>`).join('')}</nav>`;
}
function topbar(title, back = {name:'home'}, extra = '', sub = '') {
  const heading = `<div class="topbar-main"><h1 title="${esc(title)}">${esc(title)}</h1>${sub ? `<div class="topbar-sub" title="${esc(sub)}">${esc(sub)}</div>` : ''}</div>`;
  if (!back) return `<header class="topbar topbar--home">${heading}<div class="topbar-actions">${extra}</div></header>`;
  const backIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>';
  const homeIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7M5 9v11h5v-6h4v6h5V9"/></svg>';
  return `<header class="topbar topbar--page${extra ? ' topbar--extra' : ''}"><div class="topbar-start"><button class="back" type="button" aria-label="返回上一页" data-ui-click='returnToPage(${esc(JSON.stringify(back))})'>${backIcon}<span>返回</span></button></div>${heading}<div class="topbar-actions">${extra}<button class="home-button" type="button" aria-label="返回首页" title="返回首页" data-ui-click="go({name:'home'})">${homeIcon}</button></div></header>`;
}

function missingPage(title = '记录未找到', back = {name:'cases'}) {
  return topbar(title, back) + `<div class="screen"><div class="card"><p class="desc">这个入口已失效，请返回重新选择。已有记录仍保留在卦例本。</p><button class="act primary" data-ui-click="go({name:'cases'})">打开卦例本</button></div></div>` + tabbar('cases');
}
function currentRecordRoute(r) {
  if (!['ask','cast','board','sealed','reveal','settle','detail','openrecord'].includes(r.name)) return r;
  const rec = recById(r.id); if (!rec) return r;
  // Old browser entries must not reopen editable forms after the original was sealed.
  if (rec.sealedAtUtc && ['ask','cast','board'].includes(r.name)) {
    return {...r,name:rec.recordScope==='OPEN_CASE'?'openrecord':rec.status==='done'?'detail':'sealed'};
  }
  if (!rec.sealedAtUtc && ['sealed','reveal','settle','detail','openrecord'].includes(r.name)) {
    return {...r,name:rec.chart?'board':'cast'};
  }
  return r;
}
function refreshDataPage(names) {
  // Late catalogue responses must not dismiss question, note or export dialogs.
  if(!names.includes(route.name)||document.getElementById('modal'))return;
  flushFreeDraft();
  render();
}
function render() {
  syncIntroExposures();
  stopVoice();
  closeSheet('replace');
  const app = document.getElementById('app');
  const r = currentRecordRoute(route);
  if (r !== route) { route=r; writePageHistory('replaceState', route, history.state?.parent); }
  let html = '';
  if (r.name === 'home') html = renderHome();
  else if (r.name === 'contest') {
    const back = r.returnTo || {name:'home'};
    html = topbar('历届赛事', back) + library.renderContest(back,workbooks.contestEntries()) + tabbar(back.name === 'library' ? 'library' : 'home');
  }
  else if (r.name === 'workbook') html=workbooks.render(r);
  else if (r.name === 'weekly') html=weeklyStudy.render(r);
  else if (r.name === 'drills') html=renderDrills();
  else if (r.name === 'chartpresets') html=chartPresets.render(r.returnTo);
  else if (r.name === 'classicstudy') html=workbooks.classicList(r.returnTo);
  else if (r.name === 'contestreader') {
    const reader=library.readerInfo(r.source);
    html=reader ? topbar(reader.title,r.returnTo || {name:'contest'})+library.renderReader(r.source) : missingPage('阅题入口未找到',{name:'contest'});
  }
  else if (r.name === 'bankcredits') html = topbar('题库来源与致谢', r.returnTo || {name:'about'}) + library.contestCredits() + tabbar('library');
  else if (r.name === 'openbank') html = prospective.renderList(r.returnTo || r.catalogReturnTo);
  else if (r.name === 'opencase') html = prospective.renderCase(r);
  else if (r.name === 'openrecord') html = prospective.renderRecord(r.id,r.returnTo);
  else if (r.name === 'bank') html = bank.renderPicker(r.returnTo || r.catalogReturnTo);
  else if (r.name === 'bankflow') html = bank.renderFlow(r.cardId, r.again);
  else if (r.name === 'bankdetail') html = bank.renderDetail(r.recordId);
  else if (r.name === 'cases') html = renderCases();
  else if (r.name === 'casebatch') html = bank.renderCaseBatch(r.caseId);
  else if (r.name === 'casebatchcard') html = bank.renderCaseBatchCard(r.batchId, r.cardId);
  else if (r.name === 'casebatchreveal') html = bank.renderCaseBatchReveal(r.batchId);
  else if (r.name === 'score') html = renderScore();
  else if (r.name === 'library') html = renderLibrary();
  else if (r.name === 'draw') html = renderDraw();
  else if (r.name === 'ask') html = renderAsk(r.id);
  else if (r.name === 'cast') html = renderCast(r.id);
  else if (r.name === 'board') html = renderBoard(r.id);
  else if (r.name === 'sealed') html = renderSealed(r.id);
  else if (r.name === 'reveal') html = renderReveal(r.id);
  else if (r.name === 'settle') html = renderSettle(r.id);
  else if (r.name === 'detail') html = renderDetail(r.id);
  else if (r.name === 'reviewmissing') html = topbar('回看原断',{name:'cases'})+'<main class="screen"><div class="card"><p>这份原断保存在建立回访的设备。请在原设备打开，或先恢复备份。</p><button class="act ghost" data-ui-click="go({name:\'cases\'})">回卦例本</button></div></main>'+tabbar('cases');
  else if (r.name === 'about') html = renderAbout();
  else if (r.name === 'usageguide') html = renderUsageGuide();
  else if (r.name === 'terms') html = renderTerms();
  else if (r.name === 'privacy') html = renderPrivacy();
  else if (r.name === 'licenses') html = renderLicenses();
  if (!html) html = missingPage();
  library.disposeReader();
  app.innerHTML = '<aside class="banner book-save-notice" id="book-save-notice" aria-live="polite" hidden></aside>'+html;
  updateBookSaveNotice();
  if(r.name==='contestreader')library.bindReader();
  restoreFreeDraft();
  if (r.name === 'cases') applyCaseFilter();
  if (r.name === 'ask') askElig();
  if (r.name === 'about') setTimeout(loadBuildInfo, 0);
  const usageKey=routeKey(r);
  if(usageKey!==lastUsageRoute){
    lastUsageRoute=usageKey;
    countUsage('page_view',sectionForRoute(r));
    if(['cast','bankflow','casebatchcard','workbook'].includes(r.name))countUsage('practice_open');
  }
}

// ——————————————— 首页 ———————————————
function renderHome() {
  const menu = `<button id="home-menu-button" class="home-menu-button" type="button" aria-label="更多入口与说明" aria-haspopup="dialog" aria-expanded="false" data-ui-click="showHomeMenu()"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>`;
  const practiceTools = [
    ['draw', '历史盲练', '依原法起盘'],
    ['ask', '记一问', '留待验案'],
    ['weekly', '每周同题共修', '先独断 · 再对读']
  ].map(([route, title, description]) => `<button type="button" data-ui-click="go({name:'${route}'${route==='weekly'?",returnTo:{name:'home'}":''}})">
    <span class="home-topic-text"><b>${title}</b><small>${description}</small></span>
    <svg class="home-topic-cue" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 3 4 4-4 4"/></svg>
  </button>`).join('');
  return topbar('云笈万象', null, menu) + `<main class="screen home-screen">
    ${!STORAGE_OK ? `<div class="note" style="border-color:#ecc8c2;color:var(--red)">本机存储不可用：练习记录无法保存。请检查浏览器存储权限。</div>` : ''}
    ${bank.homeCard(prospective.homeEntry() + library.contestEntry(), practiceTools)}
  </main>` + tabbar('home');
}

function showHomeMenu() {
  openSheet(`<nav class="home-menu-links" aria-label="更多入口">
    <button data-ui-click="go({name:'library'})"><b>云笈题库</b><small>选案、查来源与备份</small></button>
    <button data-ui-click="go({name:'chartpresets'})"><b>我的盘式</b><small>保存常用口径与显示</small></button>
    <details class="home-menu-explainer"><summary>封存考卷 V <span class="chip">锁定</span></summary><p>指标与阈值预注册后才允许打开；打开后不得改指标。练习只使用 R 卷。</p></details>
    <div class="home-menu-legal">
      <button data-ui-click="go({name:'about'})">About WO<small>项目介绍</small></button>
      <button type="button" data-ui-click="go({name:'usageguide'})">使用说明</button>
      <button data-ui-click="go({name:'terms'})">使用条款</button>
      <button type="button" data-ui-click="go({name:'privacy'})">隐私说明</button>
      <button data-ui-click="go({name:'licenses'})">第三方许可</button>
      <a class="home-menu-english" href="intro/en.html" lang="en" hreflang="en">English introduction</a>
    </div>
  </nav><p class="home-menu-copyright">${COPYRIGHT_LINE}</p>`, '更多入口与说明');
  document.getElementById('modal')?.classList.add('home-menu-overlay');
  document.getElementById('home-menu-button')?.setAttribute('aria-expanded','true');
}

function appFooter() {
  return `<footer class="app-footer">
    <span>${COPYRIGHT_LINE}</span><span class="foot-sep" aria-hidden="true">·</span>
    <button type="button" class="foot-link" data-ui-click="go({name:'about'})">About WO</button><span class="foot-sep" aria-hidden="true">·</span>
    <button type="button" class="foot-link" data-ui-click="go({name:'terms'})">使用条款</button><span class="foot-sep" aria-hidden="true">·</span>
    <button type="button" class="foot-link" data-ui-click="go({name:'licenses'})">第三方许可</button><span class="foot-sep" aria-hidden="true">·</span>
    <button type="button" class="foot-link" data-ui-click="go({name:'privacy'})">隐私说明</button>
  </footer>`;
}
function legalParagraphs(text) {
  return String(text || '').split(/\n{2,}/).map((p) => `<p class="legal-p">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
}
function renderAbout() {
  return topbar('About WO', { name: 'home' }) + `
  <div class="screen">
    <div class="card legal-card">
      <div class="spread"><h2>About WO</h2><span class="chip">${COPYRIGHT_LINE}</span></div>
      ${legalParagraphs(ABOUT_TEXT)}
      <div class="small muted" style="margin-top:8px">权利归属：WOX。</div>
      <div class="about-contact"><h3>交流与联系</h3><p class="small muted">交流、投稿与版权事宜</p><a href="mailto:WOX00018@gmail.com">WOX00018@gmail.com</a></div>
      <details class="audit" id="build-info"><summary>版本与构建信息</summary><div class="body" id="build-info-body">读取中…</div></details>
    </div>
    <div class="card">
      <button type="button" class="home-row" data-ui-click="go({name:'bankcredits'})"><span class="home-row-main"><b>题库来源与致谢</b><small>主办方、出题者、转写整理及许可</small></span><span class="home-row-arrow" aria-hidden="true">›</span></button>
    </div>
    <div class="card">
      <div class="spread"><h2>条款与许可</h2><span class="chip">版本 ${esc(TERMS_VERSION)}</span></div>
      <button type="button" class="home-row" data-ui-click="go({name:'terms'})"><span class="home-row-ic">条</span><span class="home-row-main"><b>使用条款</b><small>研习用途、开放许可、第三方材料与责任范围。</small></span><span class="home-row-arrow">›</span></button>
      <button type="button" class="home-row" data-ui-click="go({name:'privacy'})"><span class="home-row-main"><b>隐私说明</b><small>本机记录、加密备份与资料删除</small></span><span class="home-row-arrow">›</span></button>
      <button type="button" class="home-row" style="margin-top:8px" data-ui-click="go({name:'licenses'})"><span class="home-row-ic">许</span><span class="home-row-main"><b>第三方许可</b><small>Astronomy Engine、iztro、qimen-core 的完整许可证文本。</small></span><span class="home-row-arrow">›</span></button>
    </div>
    ${appFooter()}
  </div>` + tabbar('home');
}
function renderUsageGuide() {
  return topbar('使用说明', { name: 'home' }) + `
  <main class="screen" id="usage-guide">
    <article class="card legal-card" aria-label="云笈万象使用说明">
      <p class="legal-p">在云笈万象，你可以用历史旧案练手，也可以为正在发生的事留一份原断。等结果出来，回到同一案，对照当时的盘面、判断和依据。</p>


      <section aria-labelledby="usage-audience">
        <h2 class="legal-h" id="usage-audience">适用对象</h2>
        <dl class="usage-audience">
          <dt>有基础的研习者</dt><dd>选熟悉的方法练一案，留下判断、依据与应期，再对照结果回看得失。</dd>
          <dt>教师、共修主持者</dt><dd>组织先独断、后对读；各自封存，再交换愿意公开的案笺，讨论相合、分歧与失验。</dd>
          <dt>开发者、文献校勘者</dt><dd>核对排盘口径、原典版本与题目来源，贡献出处校勘或可复现的修复。</dd>
          <dt>职业占师</dt><dd>理清所问，记录原盘、原断和回访；沿原盘补断、另起一盘或同人另问，并选取内容导出案笺。</dd>
        </dl>
      </section>

      <h2 class="legal-h">一、从一题开始</h2>
      <p class="legal-p">初次使用，点「开始练习」选一道题。题库有未完成的草稿时，点「继续练习」回到原题。想问自己的事，用「记一问」选择事件判断、应期判断、方案比较或阶段解读。事件与应期须写明结果期限和验案条件；比较写清两个方案；解读保留阶段依据。原始问法和整理后的正式断题都会保存。想跟踪公开事件，从「时事待验」选题。</p>

      <h2 class="legal-h">二、看盘时随手记依据</h2>
      <p class="legal-p">起盘前核对时间和排盘口径，常用设置可存入「我的盘式」，也可选填方法、流派与出处；自留师承在分享时另选。新案会保存当次来源，改盘式不改旧案。奇门可点宫查原典和规则；奇门、紫微宫位可记盘注，封存前可编辑、删除。按「盘面事实 → 原法与出处 → 支持／相反证据 → 条件」整理推导笔记，随原断一同保存。紫微可切换运限，八字可点大运、流年查看对应盘面。</p>
      <p class="legal-p">题目提供西占盘时，点相位可定位星体，并把相位和容许度记入原断。封存后，可按指定日期和时刻对照本命与行运。</p>

<p class="legal-p">出生时辰未知时可先保存资料，或输入出生日期、IANA 时区与共同查盘日生成八字／紫微候选对照。13 个代表时刻不覆盖每分钟边界；选用某盘仍标为候选假设。遇到夏令时重复时刻，须按资料选择有效 UTC 偏移。</p>
      <h2 class="legal-h">三、先留原断，再合参或揭晓</h2>
      <p class="legal-p">写下判断和依据，有应期可一并记录时间窗口。做多法题时，先分别保存各法的判断，再对照主盘与参盘，记下相合、分歧和取舍。做历史盲练时，先在本机封存原断，再揭晓结果。云端答案暂不可用时，从卦例本继续揭晓。后续有新看法，可另记一份，随时回看原断。</p>

      <h2 class="legal-h">四、到「验」回访，到「财」找下一练</h2>
      <p class="legal-p">从「验」打开卦例本，回看原盘和原断，也可搜索推导笔记与盘注。待验的事可追加带出处的进展。点「加入日历」可下载回访提醒，用日历应用打开。同一问的各法共用结局，各自保留原断。回填时记录实际发生日，和封存同日可补时刻。旧结局有冲突时先核实，再登记一次。</p>
      <p class="legal-p">到「财」看成绩和下一练。应期判断单列窗口命中，比较与解读归档回访、不计成败分。揭晓后保存错因，可继续同技能的未见新案；成绩页的快捷练习优先打开到期复盘。想专练一项，从「库」进入「专题研习」，按求财、谋事、应期或合参选题。查看过提示的作答会单列，方便与独立首断对照。</p>

      <h2 class="legal-h">五、与同道对读，给自己留一份备份</h2>
      <p class="legal-p">打开已封存的案卷，可点「同题续断」沿原盘补断、重新起卦或换法合参。需要交付一案时，点「导出案笺」，逐项选择依据、应期、盘注、方法出处、师承与回访，再下载文字案笺或打印。公开说明另记追加时间，原断保持原样。同一人的独立问题可用「同一人另开一问」，沿用出生资料，另立案号。</p>
      <p class="legal-p">从首页或「库」进入「每周同题共修」。封存自己的原断后，可下载或导入同一期案笺，逐题对照彼此的判断、依据、应期与所用口径；提示后、已知答案和旧版未记录分别注明，未附的内容不推定为没有。</p>
      <p class="legal-p">续问会显示沿用的问事人、出生资料和来源，可取消沿用生辰或换一位问事人。修改代称时先核对是否同一人；不再继续的新问可点「放弃此草稿」，已有案卷保留。</p>
      <p class="legal-p">练习记录保存在当前浏览器。换设备或清理浏览器数据前，先到「库」的「资料与备份」点「导出备份」，再在新浏览器选择「恢复备份」，找回草稿、原断、盘式和显示偏好。</p>
    </article>
  </main>` + tabbar('home');
}
async function loadBuildInfo() {
  const el = document.getElementById('build-info-body');
  if (!el) return;
  try {
    const res = await fetch('build.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error(String(res.status));
    const b = await res.json();
    window.__woxBuild = b;
    const packs = (b.packs || []).map((p) => `${esc(p.id)} ${esc(p.version)}`).join(' · ');
    const rules = (b.rules || []).map((r) => `${esc(r.id)} ${esc(r.version || '')}`).join(' · ');
    el.innerHTML = `<div class="small">构建号：<b>${esc(b.buildId || '—')}</b></div>
      <div class="small">分发号：<b>${esc(b.distributionId || '—')}</b></div>
      <div class="small muted">渠道 ${esc(b.channel || '—')} · 批次 ${esc(b.batch || '—')} · ${esc(b.generatedAtUtc || '')}</div>
      <div class="small muted">应用 ${esc(b.appVersion || '—')} · 条款 ${esc(b.termsVersion || '—')}</div>
      ${packs ? `<div class="small muted">题包：${packs}</div>` : ''}
      ${rules ? `<div class="small muted">规则：${rules}</div>` : ''}
      ${b.source?.sha256 ? `<div class="small muted">源码指纹 ${esc(String(b.source.sha256).slice(0, 16))}…</div>` : ''}
      <button type="button" class="act ghost" style="margin-top:8px" data-ui-click="copyBuildInfo()">复制构建信息</button>
      <img class="build-seal" src="assets/build-seal.png" alt="构建标识" hidden>`;
  } catch (e) {
    el.innerHTML = '<div class="small muted">源码模式：未生成构建标识；分发包内可查看与复制完整构建信息。</div>';
  }
}
function copyBuildInfo() {
  const b = window.__woxBuild;
  if (!b) { toast('构建信息未加载'); return; }
  const text = JSON.stringify(b, null, 2);
  const done = () => toast('构建信息已复制');
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => { window.prompt('复制构建信息', text); });
  else window.prompt('复制构建信息', text);
}
function renderTerms() {  const sections = EULA_TEXT.split(/\n{2,}/).map((block) => {
    const i = block.indexOf('\n');
    if (i < 0) return `<h3 class="legal-h">${esc(block)}</h3>`;
    return `<h3 class="legal-h">${esc(block.slice(0, i))}</h3><p class="legal-p">${esc(block.slice(i + 1))}</p>`;
  }).join('');
  return topbar('使用条款', { name: 'home' }) + `
  <div class="screen">
    <div class="card legal-card">
      <div class="spread"><h2>云笈万象 · 使用条款</h2><span class="chip">版本 ${esc(TERMS_VERSION)}</span></div>
      <div class="small muted" style="margin-top:4px">条款版本单独记录；查看本页不会弹出提醒。</div>
      ${sections}
      <div class="small muted" style="margin-top:10px">第三方组件继续适用其原有许可证：<button type="button" class="foot-link" data-ui-click="go({name:'licenses'})">第三方许可</button>。依法不得排除的权利不受本条款限制。</div>
      <div class="small muted" style="margin-top:4px">${COPYRIGHT_LINE} · 权利归属 WOX</div>
    </div>
    ${appFooter()}
  </div>` + tabbar('home');
}
function renderPrivacy() {
  return topbar('隐私说明',{name:'home'})+`<main class="screen"><article class="card legal-card" data-privacy-page>
    <h2>隐私与本机记录</h2><p class="small muted">R10.6.0 · 2026-11-11</p>${legalParagraphs(PRIVACY_TEXT)}</article>
    <section class="card"><h2>使用次数</h2><p class="small">托管版可按日汇总页面访问、进入练习、封存与揭晓次数。不附题号、原断、出生资料或访客标识；次数不代表独立人数。浏览器的禁止跟踪设置也会被尊重。${usageCountsAvailable()?'服务端开关与限额另行控制。':'此版本未启用计数。'}</p>
    <label><input type="checkbox" data-ui-change="setUsageCounts(this.checked)" ${S.privacyPrefs?.countsEnabled!==false?'checked':''}>允许汇总使用次数</label></section>
    <section class="card"><h2>本机记录管理</h2><p class="small">案卷、草稿和出生资料目前以明文保存在这个浏览器。导出加密备份后，可清除本应用的案卷与偏好。</p>
    <button type="button" class="act ghost" data-ui-click="exportEncryptedBook()">加密备份</button>
    <button type="button" class="act warn" data-ui-click="showPrivacyClear()">清除本应用记录</button></section>${appFooter()}</main>`+tabbar('home');
}
function setUsageCounts(enabled){
  const result=commitState(S,save,()=>{S.privacyPrefs={countsEnabled:enabled===true};});
  if(!result.ok)toast(result.error);
  render();
}
function showPrivacyClear(){
  openSheet(`<p>将清除当前浏览器中本应用的全部案卷、草稿、出生资料、共修记录、旧版记录及偏好。已下载文件、其他设备和其他应用的数据不会被删除。云端旧版作答记录需由托管方另行处理，本次清除不删除云端资料。</p><p>请先完成备份，并关闭其他正在编辑本应用的标签页。</p><label class="f" for="privacy-clear-confirm">输入“清除”继续</label><input id="privacy-clear-confirm" autocomplete="off"><button type="button" class="act warn" data-ui-click="confirmPrivacyClear()">确认清除本应用记录</button>`,'清除本机记录');
}
function confirmPrivacyClear(){
  if(document.getElementById('privacy-clear-confirm')?.value!=='清除'){toast('请输入“清除”');return;}
  try{
    clearAppStorage(localStorage,savedBookRaw);stopVoice();cancelFileImport();protectedBackupImport=null;pendingBookImport=null;
    S={records:[],seq:0,importedCases:[],bankRecords:[],bankSeq:0,bankDrafts:{}};savedBookRaw=null;
    history.replaceState({route:{name:'home'}},'');location.reload();
  }catch(e){toast('未完成清除：'+e.message);}
}

function renderLicenses() {
  return topbar('第三方许可', { name: 'home' }) + `
  <div class="screen">
    <div class="card">
      <div class="spread"><h2>第三方许可</h2><span class="chip">原文本</span></div>
      <div class="small muted" style="margin-top:4px">以下许可证文本保持原样，不因使用条款而改变。</div>
    </div>
    <div class="card legal-card"><h2>古籍文本来源</h2><p class="small">《周易》《奇门宝鉴御定》《遁甲演义》原文属公有领域。本版使用维基文库转录，保留逐页版本、异文与疑字说明；转录归属及许可按来源页面的 <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> 标注。各卦及各条规则内可打开固定来源页。</p></div>
    ${THIRD_PARTY_LICENSES.map((x) => `<div class="card legal-card">
      <div class="spread"><h2>${esc(x.name)}</h2><span class="chip">${esc(x.license)}</span></div>
      <div class="small muted" style="margin-top:4px">${esc(x.copyright)}</div>
      ${x.url ? `<div class="small"><a href="${esc(x.url)}" target="_blank" rel="noreferrer">${esc(x.url)}</a></div>` : ''}
      <pre class="license-text">${esc(x.text)}</pre>
    </div>`).join('')}
    ${appFooter()}
  </div>` + tabbar('home');
}

// ——————————————— 盲练抽题 ———————————————
function renderDraw() {
  const used = new Set(S.records.filter((r) => r.kind === 'blind').map((r) => r.caseId));
  const pool = allCases().filter((c) => !used.has(c.caseId));
  return topbar('历史案例盲练', { name: 'home' }) + `
  <div class="screen">
    <div class="card"><h2>盲练规则</h2><div class="desc">一题一断。案卷只给你问事与期限，真实结局封存揭晓前不可见。按本门起卦排盘，断语提交即封存（时间戳+哈希），不可修改。</div></div>
    ${pool.length === 0 ? `<div class="card"><div class="desc">题库都已抽过。可到「题库」导入你自有的真实案卷，或用「记一问」练真题。</div><button class="act ghost" data-ui-click="go({name:'library'})">去题库导入</button></div>` : `
    <div class="card"><div class="desc">剩余 ${pool.length} / ${allCases().length} 题（应收款等可计分；市场结算无注册原法，作研习记录）</div>
      <button class="act primary" data-ui-click="drawCase()">随机抽一题</button>
      <div class="small muted" style="margin-top:10px">也可指定：</div>
      ${pool.map((c) => `<button class="act ghost" data-case-id="${esc(c.caseId)}" data-ui-click="drawSpecific(this.dataset.caseId)">${esc(TYPE_NAMES[c.questionType] || c.questionType)} · ${esc(c.caseId)}</button>`).join('')}`
    }
  </div>` + tabbar('home');
}
function drawCase() {
  const used = new Set(S.records.filter((r) => r.kind === 'blind').map((r) => r.caseId));
  const pool = allCases().filter((c) => !used.has(c.caseId));
  if (!pool.length) return;
  drawSpecific(pool[Math.floor(Math.random() * pool.length)].caseId);
}
function drawSpecific(caseId) {
  const c = findCase(caseId); if (!c) return;
  const dateIssue=caseDatesIssue(c);
  if(dateIssue){toast('此案暂不能起盘：'+dateIssue+'。请核对源资料后重新导入。');return;}
  const used = new Set(S.records.filter((r) => r.kind === 'blind').map((r) => r.caseId));
  if (used.has(caseId)) { toast('此案已抽过'); return; }
  const id='P'+((Number(S.seq)||0)+1);
  const result=commitState(S,save,()=>{S.seq=(Number(S.seq)||0)+1;
  S.records.push({ id, kind: 'blind', seenOutcomeBeforeCast:S.records.some(r=>r.caseId===c.caseId&&r.status==='done'), caseId: c.caseId, caseData: { ...c }, status: 'casting', questionText: c.questionText, questionType: c.questionType, castTimeUtc: c.askedAtUtc || new Date().toISOString(), castTimeLocked: !!c.askedAtUtc, windowEnd: c.windowEnd, createdAt: new Date().toISOString() });
  });if(!result.ok){toast(result.error);return;}
  go({ name: 'cast', id });
}

// ——————————————— 真题记问 ———————————————
function canEditQuestion(r){return !!r&&r.kind==='real'&&!r.recordScope&&!r.groupId&&!r.sealedAtUtc;}
function askDraftFor(id=route.id){
  const rec=recById(id),q=rec?.questionSnapshot;
  return canEditQuestion(rec)?rec.askEditDraft||{text:q?.originalQuestion||rec.questionText,formalQuestion:q?.formalQuestion||q?.statement||rec.questionText||'',mode:selfMode(rec),type:rec.questionType,deadline:rec.windowEnd,known:rec.knownAtAsk,criterion:q?.criterion||'',optionA:q?.optionA||'',optionB:q?.optionB||'',subjectAlias:q?.subjectAlias||'',subjectAliasConfirmed:q?.subjectAlias||'',subjectId:q?.subjectId}:S.askDraft;
}

function storeAskDraft(value){const r=recById(route.id);if(canEditQuestion(r))r.askEditDraft=value;else S.askDraft=value;}
function askSubjectInfo(draft){
  if(!draft?.subjectId&&!draft?.birthDraft)return null;
  const source=recById(draft.birthDraft?.natalCarriedFrom)||S.records.find(r=>
    draft.subjectId&&(r.questionSnapshot?.subjectId===draft.subjectId||r.caseId===draft.subjectId));
  return {alias:draft.subjectAliasConfirmed??source?.questionSnapshot?.subjectAlias??'原问事人',source,birth:draft.birthDraft};
}
function askSubjectHTML(draft){
  const info=askSubjectInfo(draft);if(!info)return '';
  const birth=info.birth;
  return '<aside class="ask-subject-context" aria-label="沿用资料"><p class="small">沿用问事人：<b>'+esc(info.alias||'原问事人')+'</b>'+(
    birth?'<br>出生资料：'+esc([birth.birthDate,birth.birthTime,birth.birthZone].filter(Boolean).join(' · ')):'')+
    (info.source?'<br>来源：'+esc(info.source.questionText):'')+'</p><div class="row">'+
    (birth?'<button type="button" class="chip" data-ui-click="changeAskSubject(\'birth\')">取消沿用生辰</button>':'')+
    '<button type="button" class="chip" data-ui-click="changeAskSubject(\'person\')">换一位问事人</button></div></aside>';
}
function renderAskChange(){closeSheet();render();}
function discardAskDraft(){
  if(route.name!=='ask'||route.id)return;
  flushFreeDraft();
  openSheet('<p>放弃这份尚未起盘的新问，包括沿用的问事人和出生资料。已有案卷保留。</p><button type="button" class="act warn" data-ui-click="confirmDiscardAskDraft()">确认放弃草稿</button><button type="button" class="act ghost" data-ui-click="closeSheet()">继续填写</button>','放弃当前草稿');
}
function confirmDiscardAskDraft(){
  if(route.name!=='ask'||route.id)return;
  const result=commitState(S,save,()=>{S.askDraft={};});
  if(!result.ok){toast(result.error);return;}
  closeSheet();render();
}
function changeAskSubject(kind){
  if(route.name!=='ask'||!['same','different','person','birth'].includes(kind))return;
  const rec=route.id?recById(route.id):null;
  if(route.id&&(!canEditQuestion(rec)||!['same','different'].includes(kind)))return;
  const draft=askForm();
  if(kind==='same')draft.subjectAliasConfirmed=draft.subjectAlias||'';
  else if(kind==='birth')delete draft.birthDraft;
  else {
    delete draft.subjectId;delete draft.birthDraft;delete draft.subjectAliasConfirmed;
    if(rec)draft.resetSubject=true;
    if(kind==='person')draft.subjectAlias='';
  }
  const result=commitState(S,save,()=>{if(rec)rec.askEditDraft=draft;else S.askDraft=draft;});
  if(!result.ok){toast(result.error);return;}
  renderAskChange();
}
function checkAskSubject(draft){
  const info=askSubjectInfo(draft);
  if(!info||String(draft.subjectAlias||'').trim()===String(info.alias||'').trim())return true;
  openSheet('<p>当前资料属于'+esc(info.alias||'原问事人')+'。这次是修改代称，还是另一人的问题？</p><button type="button" class="act primary" data-ui-click="changeAskSubject(\'different\')">另一人，不沿用原资料</button><button type="button" class="act ghost" data-ui-click="changeAskSubject(\'same\')">同一人，只修改代称</button>','核对问事人');
  return false;
}
const ASK_FIELDS=[['ask-text','text'],['ask-formal','formalQuestion'],['ask-mode','mode'],['ask-type','type'],['ask-deadline','deadline'],['ask-known','known'],['ask-criterion','criterion'],['ask-option-a','optionA'],['ask-option-b','optionB'],['ask-subject','subjectAlias']];
function askForm(){
  const out={...askDraftFor()};
  for(const [id,key] of ASK_FIELDS){const el=document.getElementById(id);if(el)out[key]=el.value;}
  const confirmation=document.getElementById('ask-confirm-text');
  if(confirmation)out.formalQuestion=confirmation.value;
  return out;
}

function restoreAskForm(){
  const draft=askDraftFor();
  for(const [id,key] of ASK_FIELDS){
    const e=document.getElementById(id);if(e&&draft?.[key]!=null)e.value=draft[key];
  }
  if(draft?.known)document.getElementById('ask-known-panel').open=true;
  updateAskMode();
  document.querySelectorAll('.subject-chips button').forEach((b,i)=>{
    const chosen=i===draft?.shortcut&&draft.text===SUBJECTS[i][2]&&draft.type===SUBJECTS[i][1];
    b.classList.toggle('on',chosen);b.setAttribute('aria-pressed',String(chosen));
  });
  const undo=document.getElementById('ask-template-undo');if(undo)undo.hidden=!draft?.undo;
}
function renderAsk(id) {
  const rec=recById(id);
  if(id&&!canEditQuestion(rec))return missingPage('此问不能编辑');
  const types = Object.keys(TYPE_NAMES);
  return topbar(rec?'修改本问':'记一问 · 真题验案',rec?{name:'cast',id}:{name:'home'}) + `
  <div class="screen">
    <div class="card">
      ${rec?'':askSubjectHTML(askDraftFor())}
      <label class="f" for="ask-mode">本次问法</label>
      <select id="ask-mode" data-ui-change="changeAskMode()">${Object.entries(SELF_MODES).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')}</select>
      <p class="small muted" id="ask-mode-help"></p>
      <label class="f" style="margin-top:0">今日所问（点快捷事项，或直接写）</label>
      <div class="subject-chips">${SUBJECTS.map(([l], i) => `<button type="button" aria-pressed="false" data-ui-click="pickSubject(${i})">${l}</button>`).join('')}</div>
      <textarea id="ask-text" aria-label="今日所问" style="margin-top:10px" placeholder="一句具体的事，含期限。例：我这次申请某岗位，一个月内能否收到录用通知？"></textarea>
      <button type="button" class="paper-link" id="ask-template-undo" data-ui-click="undoAskTemplate()" hidden>撤销模板替换</button>
      <details class="audit"><summary>整理正式断题（选填，保留原问）</summary><div class="body"><label class="f" for="ask-formal">本次真正要判断的一件事</label><textarea id="ask-formal" placeholder="留空使用原问"></textarea></div></details>
      <div id="ask-event-fields"><label class="f">题型</label>
      <select id="ask-type" aria-label="题型"><option value="">请选择题型</option>${types.map((t) => `<option value="${t}">${TYPE_NAMES[t]}</option>`).join('')}</select>
      <label class="f">结果期限（到这天结果应见分晓）</label>
      <input type="date" id="ask-deadline" aria-label="结果期限">
      <label class="f" for="ask-criterion">验案条件（怎样才算发生）</label><textarea id="ask-criterion" maxlength="800" placeholder="例：期限内收到正式录用通知，以邮件为凭；口头意向不算。"></textarea></div>
      <div id="ask-compare-fields" hidden><label class="f" for="ask-option-a">方案 A</label><input id="ask-option-a"><label class="f" for="ask-option-b">方案 B</label><input id="ask-option-b"></div>
      <label class="f" for="ask-subject">问事人代称（选填）</label><input id="ask-subject" placeholder="便于在卦例本查找同一人">
      <details class="audit" id="ask-known-panel"><summary>已知事实（选填）</summary>
        <div class="body"><label class="f" for="ask-known">此刻已经知道的事</label><textarea id="ask-known" maxlength="800"></textarea></div>
      </details>
      <div class="note" id="ask-elig"></div>
      <button class="act primary" data-ui-click="submitAsk()">下一步：起卦</button>
      ${rec?'':'<button type="button" class="paper-link ask-discard" data-ui-click="discardAskDraft()">放弃此草稿</button>'}
    </div>
  </div>` + tabbar('home');
}
function updateAskMode(){
  const mode=document.getElementById('ask-mode')?.value||'EVENT';
  document.getElementById('ask-event-fields').hidden=!['EVENT','TIMING'].includes(mode);
  document.getElementById('ask-compare-fields').hidden=mode!=='COMPARE';
  document.getElementById('ask-mode-help').textContent=({EVENT:'判断一件事是否在期限内发生，并按预先写好的条件验案。',TIMING:'判断事件发生的时间窗口；单独核对应期，不混入成败准确率。',COMPARE:'写清两个可选方案，保留选择与条件，后续用回访复盘。',INTERPRET:'记录阶段特点、依据与适用条件；保存研习原断，后续回访。'})[mode];
}
function changeAskMode(){storeAskDraft(askForm());save();updateAskMode();askElig();}
function pickSubject(i) {
  const item=SUBJECTS[i];if(!item||!document.getElementById('ask-text'))return;
  const before=askForm(),[,type,text]=item;
  if(before.text===text&&before.type===type)return;
  const result=commitState(S,save,()=>storeAskDraft({...before,text,type,statement:'',formalQuestion:'',criterion:'',shortcut:i,
    undo:before.text.trim()?{text:before.text,type:before.type,statement:before.statement,formalQuestion:before.formalQuestion,criterion:before.criterion,shortcut:before.shortcut}:before.undo}));
  if(!result.ok){toast(result.error);return;}
  restoreAskForm();askElig();
}
function undoAskTemplate(){
  const current=askForm();if(!current.undo)return;
  const {undo,...rest}=current;
  const result=commitState(S,save,()=>storeAskDraft({...rest,...undo}));
  if(!result.ok){toast(result.error);return;}
  restoreAskForm();askElig();document.getElementById('ask-text')?.focus();
}
function askElig() {
  const mode=document.getElementById('ask-mode')?.value||'EVENT';
  if(mode!=='EVENT'){document.getElementById('ask-elig').textContent=mode==='TIMING'?'按实际发生日期核对应期窗口，不计成败准确率。':'按所选方案或解读条件回访，不计成败准确率。';return;}
  const typeSelect=document.getElementById('ask-type');
  if(!typeSelect)return;
  const t=typeSelect.value;
  if(!t){document.getElementById('ask-elig').textContent='';return;}
  const registered = eligibleSchools(t);
  const engineReady = { 六爻: true, 梅花: true, 奇门: !!qimenEngine, 紫微: !!ziweiEngine, 八字: !!baziEngine };
  const ms = registered.filter((s) => engineReady[s] !== false);
  const missing = registered.filter((s) => engineReady[s] === false);
  document.getElementById('ask-elig').innerHTML = ms.length
    ? `资格（读前判定，与结局无关）：此题本门可答 —— <b>${ms.join(' / ')}</b>${missing.length ? `（${missing.join(' / ')}引擎未加载）` : ''}。计分只认带本门依据的断语。`
    : `资格：此题型暂无注册的原法断法，<b>不计准确率</b>，可作条件与阶段研习。`;
}
function submitAsk() {
  const draft=askForm();
  if(!validateAsk(draft))return;
  if(!checkAskSubject(draft))return;
  const original=draft.text.trim();
  if(['COMPARE','INTERPRET'].includes(draft.mode)){confirmAsk();return;}
  const statement=draft.formalQuestion || draft.statement || (askHasAlternatives(original)?'':original);
  openSheet(`<p class="small">结果期限：<b>${esc(draft.deadline)}</b>（东八区）</p>
    <label class="f" for="ask-confirm-text">本次断哪一件事</label>
    <textarea id="ask-confirm-text" maxlength="4000" placeholder="例：在期限内收到异地邀约的书面录用通知">${esc(statement)}</textarea>
    <p class="small muted">写清对象、所问和成事条件。「成」指这件事在期限内发生。其他问法可另记一问。</p>
    <button type="button" class="act primary" data-ui-click="confirmAsk()">确认本问，起卦</button>`,'确认本问');
  document.getElementById('ask-confirm-text')?.focus();
}
function askHasAlternatives(text){
  return /还是|或者|或是|二选一|以及何时|并且何时|[、，,；;]\s*(?:何时|什么时候)/.test(text);
}
function validateAsk(draft){
  const issue=validateSelfQuestion(draft);
  if(issue){toast(issue);return false;}
  if(['EVENT','TIMING'].includes(draft.mode)){
    const end=freeDeadline({windowEnd:draft.deadline});
    if(!Number.isFinite(end)||end<Date.now()){toast('真实问事的结果期限不能早于今天');return false;}
  }
  return true;
}
function confirmAsk() {
  if(route.name!=='ask')return;
  const draft=askForm();
  if(!validateAsk(draft))return;
  if(!checkAskSubject(draft))return;
  const text=(draft.formalQuestion||draft.text).trim();
  if(['EVENT','TIMING'].includes(draft.mode)&&(!text||askHasAlternatives(text))){toast('请把本次要判断的结果写成一件事');return;}
  if(draft.subjectAlias&&!draft.subjectId)draft.subjectId='PERSON-'+crypto.randomUUID();
  const questionSnapshot={...selfQuestionSnapshot({...draft,formalQuestion:text}),statement:text,deadlinePrecision:'DAY',timeBasis:'UTC+08:00',confirmedAtUtc:new Date().toISOString()};
  const type=questionSnapshot.type||'SELF_REVIEW',deadline=questionSnapshot.deadline||null,knownAtAsk=(draft.known||'').trim().slice(0,800);
  const rec=route.id?recById(route.id):null;
  if(route.id&&!canEditQuestion(rec)){toast('此问已封存或属于同题复断');return;}
  const id=rec?.id||'P'+((Number(S.seq)||0)+1), now=new Date().toISOString();
  const result=commitState(S,save,()=>{
    if(rec){
      if(sameJson({...rec.questionSnapshot,confirmedAtUtc:undefined},{...questionSnapshot,confirmedAtUtc:undefined})){
        questionSnapshot.confirmedAtUtc=rec.questionSnapshot.confirmedAtUtc;
      }
      const changed=!sameJson(rec.questionSnapshot,questionSnapshot)||rec.questionText!==text||rec.questionType!==type||rec.windowEnd!==deadline||(rec.knownAtAsk||'')!==knownAtAsk;
      if(changed&&(rec.chart||rec.draft?.seed!=null||rec.draft?.tosses?.length||draft.resetSubject&&rec.draft)){
        rec.previousDrafts??=[];
        rec.previousDrafts.push({questionText:rec.questionText,questionType:rec.questionType,windowEnd:rec.windowEnd,
          knownAtAsk:rec.knownAtAsk,chart:rec.chart,reading:rec.readingDraft,castDraft:structuredClone(rec.draft),recordedAtUtc:now});
        for(const key of ['chart','chartKind','readingDraft','baziViewDate','ziweiViewDate','ziweiViewYear'])delete rec[key];
        if(rec.draft)Object.assign(rec.draft,{tosses:[],seed:null,spin:false,conventionId:null});
        rec.status='casting';
      }
      if(draft.resetSubject){
        const school=rec.draft?.school||rec.school||'六爻',method=rec.draft?.method||rec.method||'yao';
        rec.draft={school,method,seed:null,tosses:[],gender:'男',birthDate:'',birthTime:'',spin:false};
        for(const key of ['baziBirth','ziweiBirth','natalReference','qimenInput','ziweiInput','baziInput','dstApplied'])delete rec[key];
        rec.status='casting';
      }
      Object.assign(rec,{questionText:text,questionType:type,windowEnd:deadline,questionSnapshot,knownAtAsk:knownAtAsk||undefined});
      delete rec.askEditDraft;
    }else{
      S.seq=(Number(S.seq)||0)+1;
      S.records.push({id,kind:'real',caseId:'SELF-'+crypto.randomUUID(),...(draft.birthDraft?{draft:structuredClone(draft.birthDraft)}:{}),status:'casting',questionText:text,questionType:type,questionSnapshot,castTimeUtc:now,castTimeLocked:false,windowEnd:deadline,createdAt:now,
        ...(knownAtAsk?{knownAtAsk}:{}),followUpsAtCast:[]});
      S.askDraft={};
    }
  });
  if(!result.ok){toast(result.error);return;}
  if(!rec){route={...route,id};writePageHistory('replaceState',route,history.state?.parent);}
  go({name:rec?.status==='reading'?'board':'cast',id},{skipDraftFlush:true,replace:!!rec});
}
function ensureDraft(rec) {
  if (!rec.draft) rec.draft = { school: '六爻', method: 'yao', seed: null, tosses: [], gender: '男', birthDate: '', birthTime: '', spin: false };
  const d = rec.draft;
  d.tosses??=[];
  if (!d.gender) d.gender = '男';
  if (d.birthDate == null) d.birthDate = '';
  if (d.birthTime == null) d.birthTime = '';
  if (d.birthLongitude == null) d.birthLongitude=rec.natalReference?.longitude??'';
  if (d.spin == null) d.spin = false;
  return d;
}
function renderTimeSettingsCard(rec, {settings:s,instant:date,fp}) {
  const natal=isNatalDraft(rec.draft);
  const modeName = s.timeMode === 'CIVIL' ? '民用时' : s.timeMode === 'MEAN_SOLAR' ? '平太阳时' : '真太阳时';
  return `<details class="card time-settings">
    <summary>时间口径 <span class="small muted">${esc(timeSettingsLabel(s, date))}</span></summary>
    <div class="desc" style="margin-top:6px">默认东八区民用时；真太阳时按经度与均时差换算。改口径后本页起卦时间/四柱即时更新，排盘时固化到本盘。</div>
    <label class="f">时制</label>
    <select id="time-mode" data-ui-change="setTimeMode(this.value)">
      <option value="CIVIL" ${s.timeMode === 'CIVIL' ? 'selected' : ''}>民用时（东八区）</option>
      <option value="MEAN_SOLAR" ${s.timeMode === 'MEAN_SOLAR' ? 'selected' : ''}>平太阳时</option>
      <option value="TRUE_SOLAR" ${s.timeMode === 'TRUE_SOLAR' ? 'selected' : ''}>真太阳时</option>
    </select>
    ${s.timeMode !== 'CIVIL' && !natal ? `<label class="f">经度（东经为正）</label><input type="number" step="0.1" id="time-lon" value="${Number(s.longitudeDeg)}" data-ui-change="setLongitude(this.value)">
    <label class="f">常见城市（选后仍可手改经度）</label>
    <select data-ui-change="if(this.value) setLongitude(this.value)">
      <option value="">自定义</option>
      ${CITIES.map(([name, lon]) => `<option value="${lon}" ${Number(s.longitudeDeg) === lon ? 'selected' : ''}>${name} ${lon}°E</option>`).join('')}
    </select>` : ''}
    ${s.timeMode!=='CIVIL'&&natal?'<p class="small muted">本命太阳时经度在下方出生资料中填写。</p>':''}
    <label class="f">子时换日</label>
    <div class="seg">
      <button class="${s.dayBoundary === 'ZI' ? 'on' : ''}" data-ui-click="setDayBoundary('ZI')">23:00（晚子算次日）</button>
      <button class="${s.dayBoundary === 'MIDNIGHT' ? 'on' : ''}" data-ui-click="setDayBoundary('MIDNIGHT')">00:00（晚子算当日）</button>
    </div>
    <div class="small muted" style="margin-top:8px">当前：${esc(timeSettingsLabel(s, date))}；起卦本地时间 ${cnTime(fp)}（${modeName}）。</div>
  </details>`;
}
function renderSchoolSettingsCard(id, d) {
  const s = schoolSettings;
  const rows = [];
  if (d.school === '六爻') {
    rows.push(`<label class="f">摇卦记法</label>
      <select data-ui-change="setLiuyaoConvention('${id}',this.value)">
        <option value="backYang" ${s.liuyaoConvention === 'backYang' ? 'selected' : ''}>背为阳（通行）</option>
        <option value="faceYang" ${s.liuyaoConvention === 'faceYang' ? 'selected' : ''}>字为阳（少数）</option>
      </select>
      <div class="small muted">已起卦沿用原记法，重摇后使用这里的设置。纳甲：京房。</div>`);
  }
  if (d.school === '紫微') {
    rows.push(`<label class="f">换年口径</label>
      <select data-ui-change="setZiweiYearDivide(this.value)">
        <option value="normal" ${s.ziweiYearDivide === 'normal' ? 'selected' : ''}>正月初一换年（主流排盘软件）</option>
        <option value="exact" ${s.ziweiYearDivide === 'exact' ? 'selected' : ''}>立春换年（iztro 默认）</option>
      </select>
      <div class="small muted">可点十二宫查看宫干飞化；流派事件断法另行研究。</div>`);
  }
  if (d.school === '八字') {
    rows.push(`<label class="f">起运折算</label>
      <select data-ui-change="setBaziQiYun(this.value)">
        <option value="3" ${Number(s.baziQiYunDays) === 3 ? 'selected' : ''}>3天=1年（通行）</option>
        <option value="2" ${Number(s.baziQiYunDays) === 2 ? 'selected' : ''}>2天=1年</option>
      </select>
      <div class="small muted">只影响大运起始年龄；四柱不变。</div>`);
  }
  if (d.school === '奇门') {
    rows.push(`<label class="f">奇门流派</label>
      <select data-ui-change="setQimenSchool(this.value)">
        <option value="yang" ${s.qimenSchool === 'yang' ? 'selected' : ''}>阳盘 · 转盘（已接入）</option>
        <option value="yin" ${s.qimenSchool === 'yin' ? 'selected' : ''}>阴盘 · 月将（未接入）</option>
        <option value="fei" ${s.qimenSchool === 'fei' ? 'selected' : ''}>飞盘（未接入）</option>
      </select>
      <div class="small muted">阴盘/飞盘需独立引擎；本 lab 未接入，不生成替代盘。</div>`);
  }
  if (d.school === '梅花') {
    rows.push(`<div class="small muted">梅花起卦法见「起卦方式」：时间 / 数字 / 字数 / 三数。外应、声音起卦需现场信息，未接入。</div>`);
  }
  if(isNatalDraft(d))rows.push(`<div data-legacy-dst ${d.birthZone?'hidden':''}><label class="f">夏令时校正（中国 1986–1991）</label>
    <div class="seg">
      <button class="${s.dstMode === 'off' ? 'on' : ''}" data-ui-click="setDstMode('off')">不校正</button>
      <button class="${s.dstMode === 'auto' ? 'on' : ''}" data-ui-click="setDstMode('auto')">自动校正</button>
    </div>
    <div class="small muted">适用于未填时区的旧口径。符合夏令时区间时减 60 分钟。</div></div>
    <p class="small muted" data-iana-dst ${d.birthZone?'':'hidden'}>已填写出生地时区，按当地历史钟时确定 UTC 偏移。</p>`);
  return `<details class="card school-settings"><summary>流派与口径</summary>${rows.join('')}<button type="button" class="paper-link" data-ui-click="${esc('go({name:"chartpresets",returnTo:'+JSON.stringify(route)+'})')}">我的盘式</button></details>`;
}
function castSchools(rec){
  if(rec.recordScope==='OPEN_CASE')return prospective.methodsForRecord(rec);
  if(rec.revisionOf?.kind==='RECAST')return [rec.revisionOf.sourceSchool];
  if(rec.revisionOf?.kind==='CROSS_METHOD')return SCHOOLS.filter(s=>s!==rec.revisionOf.sourceSchool);
  return SCHOOLS;
}
function renderCast(id) {
  const rec = recById(id); if (!rec) return topbar('案卷不存在', { name: 'home' }) + `<div class="screen"><div class="card">案卷不存在。</div></div>`;
  if(!Number.isFinite(Date.parse(rec.castTimeUtc)))return missingPage('起卦时间待核',{name:rec.kind==='blind'?'draw':'cases'});
  const d = ensureDraft(rec);
  const clock=castClock(rec),{fp,lu,settings}=clock;
  const elig = eligibleSchools(rec.questionType);
  const methods = METHODS[d.school] || [];
  return topbar('起卦', rec.recordScope === 'OPEN_CASE' ? {name:'opencase',caseId:rec.openCaseId,questionId:rec.openQuestionId,tab:'reading'} : route.returnTo || (canEditQuestion(rec)?{name:'ask',id}:{name:rec.kind==='blind'?'draw':'cases'})) + `
  <div class="screen">
    <div class="card">
      <div class="row"><span class="chip">${esc(rec.recordScope === 'OPEN_CASE' ? rec.caseSnapshot.person : rec.kind === 'real' ? '问事' : '历史案例')}</span><span class="chip blue">${esc(TYPE_NAMES[rec.questionType] || (rec.recordScope === 'OPEN_CASE' ? rec.questionSnapshot.label : SELF_MODES[selfMode(rec)]))}</span></div>
      <p class="qtext" style="margin-top:10px">${esc(rec.questionText)}</p>
      ${canEditQuestion(rec)?`<button type="button" class="paper-link" data-ui-click="go({name:'ask',id:'${id}'})">修改本问</button>`:''}
      <div class="meta" style="margin-top:8px">起卦时间：<b data-cast-clock>${cnTime(fp)}</b>（${timeModeName(settings)}）${rec.castTimeLocked ? ' · 历史问事时间锁定' : ' · 本次起卦时刻'} ｜ ${lu ? lu.label : '农历—'}</div>
      ${d.targetViewDate?'<div class="meta">同题查盘日期：'+esc(d.targetViewDate)+'</div>':''}
      <div class="meta">干支：${pillarsLine(fp)}</div>
      <div class="meta">节气：${fmtTerm(fp.terms.prev)} ~ ${fmtTerm(fp.terms.next)} ${isSelfReviewOnly(rec)?'｜研习回访':`｜ 期限：${esc(rec.windowEnd || '未设定')}`}</div>
      ${rec.kind === 'blind' ? `<div class="hidden-answer">🔒 真实结局已封存 · 断语封存后才可揭晓</div>` : ''}
    </div>
    ${chartPresetLink()}
    ${renderTimeSettingsCard(rec, clock)}

    <div class="card">
      <h2>选门派</h2>
      <div class="seg" id="seg-school" style="display:grid;grid-template-columns:repeat(2,1fr)">
        ${castSchools(rec).map((s) => {
          const scoreable = rec.recordScope === 'OPEN_CASE' || (selfMode(rec)==='EVENT' && elig.includes(s) && !['紫微','八字'].includes(s));
          const cls = d.school === s ? 'on' : '';
          return `<button class="${cls}" data-ui-click="pickSchool('${id}','${s}')">${s}${scoreable ? '' : '<span class="small muted"> · 研习</span>'}</button>`;
        }).join('')}
      </div>
      <div class="small muted" style="margin-top:8px">${rec.recordScope === 'OPEN_CASE' ? '依本门方法写原断，到期按同一题目验案。' : d.school === '紫微' ? '紫微：题库未注册紫微断法 → 只作研习记录，不计准确率。' : d.school === '八字' ? '八字：题库未注册八字断法 → 只作研习记录，不计准确率。' : selfMode(rec)!=='EVENT' ? '本次问法单独留存和回访，不计成败准确率。' : elig.includes(d.school) ? `此题 ${d.school} 有注册原法 → 可计分。` : `此题 ${d.school} 无注册原法 → 不计分，作研习记录。`}</div>
      <label class="f">起卦方式</label>
      <select id="method-select" data-ui-change="changeMethod('${id}',this.value)">
        ${methods.map(([v, l]) => `<option value="${v}" ${d.method === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select>
      ${renderSchoolSettingsCard(id, d)}
      <div id="cast-area" style="margin-top:12px">${renderCastArea(rec, d, fp, lu)}</div>
      <button class="act teal" id="paipan-btn" data-ui-click="paipan('${id}')" ${canPaipan(d) ? '' : 'disabled'}>开始排盘</button>
    </div>
  </div>` + tabbar('home');
}
function renderCastArea(rec, d, fp, lu) {
  const id = rec.id;
  if (d.school === '奇门') {
    if (!qimenEngine) return `<div class="note" style="border-color:#ecc8c2;color:var(--red)">奇门引擎未加载成功（vendor/qimen-core.mjs）。请检查文件是否完整。</div>`;
    if (schoolSettings.qimenSchool !== 'yang') return `<div class="note" style="border-color:#ecc8c2;color:var(--red)">${schoolSettings.qimenSchool === 'yin' ? '阴盘（月将）' : '飞盘'}需独立引擎，本 lab 未接入；不会生成替代盘。请改回阳盘转盘。</div>`;
    return `<div class="note">时家奇门 · 时盘（转盘）：以起卦时刻定局——四柱 → 节气三元 → 阴阳遁局数 → 值符/值使 → 九宫。点「开始排盘」看盘。</div>
      <div class="small muted" style="margin-top:8px">口径：以页面上方「时间口径」为准；晚子时按所选换日。奇门盘为传统规则计算，不是玄机未公开模型。</div>`;
  }
  if (d.school === '紫微' || d.school === '八字') {
    if (d.school === '紫微' && !ziweiEngine) return `<div class="note" style="border-color:#ecc8c2;color:var(--red)">紫微引擎未加载成功（vendor/iztro-2.6.1.min.js）。请检查文件是否完整。</div>`;
    if (d.school === '八字' && !baziEngine) return `<div class="note" style="border-color:#ecc8c2;color:var(--red)">八字引擎未加载成功（core/bazi.mjs）。请检查文件是否完整。</div>`;
    const genderLabel = d.school === '八字' ? '性别（决定大运顺逆）' : '性别（只影响大限顺逆，不改本命星曜落位）';
    const genderSel = `<label class="f">${genderLabel}</label>
      <div class="seg" id="seg-gender">
        <button data-v="男" class="${d.gender === '男' ? 'on' : ''}" data-ui-click="pickGender('${id}','男')">男</button>
        <button data-v="女" class="${d.gender === '女' ? 'on' : ''}" data-ui-click="pickGender('${id}','女')">女</button>
      </div>`;
    if (isNatalDraft(d)) {
      const desc = d.school === '八字' ? '八字本命盘：录入命主出生地的当地时间。' : '本命盘：录入命主出生地的当地时间。';
      const note = d.school === '八字'
        ? '四柱已用三组参考图核对一致；十神/藏干/纳音/星运/自坐按参考图核对；神煞为子集；起运按 3天=1年 折算。'
        : '换年口径：正月初一（与主流排盘软件一致；已对 ziwei-v4 数据集 50/50 抽样、全库 7,697/7,697 逐宫主星+四化一致）。';
      return `<div class="desc">${desc}</div>${genderSel}
        ${d.natalCarriedFrom ? '<p class="small muted">已沿用旧案出生资料，请核对后排盘。</p>' : ''}
        ${rec.kind==='real'&&!rec.recordScope?'<button type="button" class="paper-link" data-ui-click="'+esc('chooseBirthSource('+JSON.stringify(id)+')')+'">从旧案沿用出生资料</button>':''}
        <label class="f">出生日期</label><input type="date" id="zw-birth-date" value="${esc(d.birthDate || '')}" data-ui-input="syncZiweiDraft('${id}')">
        <label class="f">出生时间</label><input type="time" id="zw-birth-time" value="${esc(d.birthTime || '')}" data-ui-input="syncZiweiDraft('${id}')">
        <label class="f" for="birth-zone">出生地时区</label><input id="birth-zone" list="birth-zones" value="${esc(d.birthZone || '')}" placeholder="留空沿用旧版东八区口径" data-ui-change="syncZiweiDraft('${id}')"><datalist id="birth-zones">${['Asia/Shanghai','Asia/Taipei','Asia/Singapore','America/New_York','America/Los_Angeles','Africa/Johannesburg','Europe/London'].map(z=>`<option value="${z}">`).join('')}</datalist>
        <div id="birth-offset-field">${birthOffsetHTML(d,id)}</div>
        ${timeSettings.timeMode!=='CIVIL'?`<label class="f" for="birth-longitude">出生地经度（东正西负）</label><input type="number" inputmode="decimal" step="any" min="-180" max="180" id="birth-longitude" value="${esc(d.birthLongitude)}" data-ui-input="syncZiweiDraft('${id}')" placeholder="例：纽约 −74.0"><p class="small muted">按所填出生地换算太阳时；更改时区后需重新核对经度。</p>`:''}
        <p class="small muted" id="birth-input-status" role="status">${esc(natalInputIssue(d))}</p>
        ${d.birthTimeAssumption?'<p class="note">当前为候选时辰假设，真实出生时间尚未确认。</p>':''}
        ${!d.birthTime?`<button type="button" id="save-birth-draft" class="paper-link" data-ui-click="saveBirthDraft('${id}')">保存资料，稍后补时辰</button>`:''}
        <label class="f" for="birth-source">出生资料出处（选填）</label><input id="birth-source" value="${esc(d.birthSource||'')}" data-ui-input="syncZiweiDraft('${id}')">
        <details class="audit"><summary>出生时辰不确定：对比候选盘</summary><div class="body"><p class="small muted">按同一生日、出生时区与查盘日，对比 12 时辰代表时刻及晚子时。只汇总盘面异同，代表时刻不能覆盖交节等分钟边界，也不校定真实出生时辰。</p><label class="f" for="candidate-date">共同查盘日</label><input id="candidate-date" type="date" value="${esc(d.comparisonDate||d.targetViewDate||civilStamp(rec.castTimeUtc).slice(0,10))}" data-ui-change="syncZiweiDraft('${id}')"><button class="act ghost" data-ui-click="compareNatal('${id}')">生成候选对比</button><div id="natal-comparison">${natalComparisonHTML(rec)}</div></div></details>
        <div class="small muted" style="margin-top:8px">${note}</div>`;
    }
    return `<div class="desc">即时盘：以「起卦时间」作命盘时刻，用于占问（不录入出生）。</div>${genderSel}
      <div class="note">即时盘是把本命盘结构套在问事时刻上的传统做法；性别只影响大限顺逆，不影响本命星曜落位。</div>`;
  }
  if (d.school === '梅花' && d.method === 'char') {
    return `<div class="desc">字数起卦：字数取上卦，字数 + 时支取下卦，合数取动爻（通行口径）。</div>
      <label class="f">所报字句</label><input type="text" id="mh-char" placeholder="例：今日求财">
      <div class="small muted" style="margin-top:6px">只计汉字，标点/空格不计；时支按当前起卦时间。</div>`;
  }
  if (d.school === '梅花' && d.method === 'three') {
    return `<div class="desc">三数起卦：数一取上卦、数二取下卦、数三取动爻（通行口径）。</div>
      <label class="f">数一（上卦）</label><input type="number" min="1" step="1" inputmode="numeric" id="num-1" placeholder="例：8">
      <label class="f">数二（下卦）</label><input type="number" min="1" step="1" inputmode="numeric" id="num-2" placeholder="例：5">
      <label class="f">数三（动爻）</label><input type="number" min="1" step="1" inputmode="numeric" id="num-3" placeholder="例：3">`;
  }
  if (d.method === 'yao') {
    const n = d.tosses.length;
    const spinning = !!d.spin;
    const last = d.tosses[n - 1];
    const coins = spinning ? [0, 1, 2].map(() => (Math.random() < 0.5 ? '字' : '背')) : (last ? last.coins : ['字', '字', '字']);
    const label = n >= 6 ? '六爻已成' : spinning ? `点击落定 · 第 ${n + 1} 爻` : `摇卦 · 第 ${n + 1} 爻`;
    const conv = coinConvention(d);
    const convText = conv === 'faceYang'
      ? '字为阳（少数）：三字=重○ · 二字一背=拆 · 一字二背=单 · 三背=交×'
      : '背为阳（通行）：一背二字=单 · 二背一字=拆 · 三背=重○ · 三字=交×';
    return `
      <div class="desc" style="text-align:center">请集中精力默想所占之事。点击铜钱开始旋转，再次点击落定，反复六次。<br><span class="small muted">${convText}</span></div>
      <div class="coins ${spinning ? 'spinning' : ''}" role="button" tabindex="0" data-kbd-click aria-label="点击摇卦" data-ui-click="tossCoin('${id}')">
        ${coins.map((c) => `<div class="coin ${c === '背' ? 'back' : ''} ${spinning ? 'coin-spin' : ''}">${spinning ? '?' : c}</div>`).join('')}
      </div>
      <div style="text-align:center"><button class="act primary" style="display:inline-block;width:auto;padding:11px 28px" data-ui-click="tossCoin('${id}')" ${n >= 6 ? 'disabled' : ''}>${label}</button></div>
      <div class="small muted" style="text-align:center;margin-top:6px">已得 ${n}/6 爻 ${n > 0 || spinning ? `<button type="button" class="paper-link" data-ui-click="confirmResetToss('${id}')">重摇</button>` : ''} · <a class="sound-toggle" data-ui-click="toggleSound()" style="cursor:pointer">${soundOn ? '🔊 音效' : '🔇 静音'}</a></div>
      ${tossLinesHTML(d.tosses, spinning)}
      ${n > 0 ? `<div style="margin-top:10px">${d.tosses.map((t, i) => `<div class="tossrow"><span>${'初二三四五六'[i]}爻</span><span>${t.coins.join('')} → ${t.name}${t.moving ? ' · 动' + t.mark : ''}</span></div>`).join('')}</div>` : ''}`;
  }
  if (d.method === 'manual') {
    return `<div class="desc">手工录入六爻（初爻→上爻）：单=少阳 · 拆=少阴 · 重=老阳动○ · 交=老阴动×</div>
      ${[0, 1, 2, 3, 4, 5].map((i) => `<label class="f">${'初二三四五六'[i]}爻</label><select id="mark-${i}"><option value="">请选择</option>${['单', '拆', '重', '交'].map((m) => `<option value="${m}">${m}</option>`).join('')}</select>`).join('')}`;
  }
  if (d.method === 'time') {
    const g = d.school === '六爻' ? timeGua({ yearBranch: fp.year.branch, lunarMonth: lu.month, lunarDay: lu.day, hourBranch: fp.hour.branch }) : meihuaTimeGua({ yearBranch: fp.year.branch, lunarMonth: lu.month, lunarDay: lu.day, hourBranch: fp.hour.branch });
    return `<div class="note">以起卦时间自动起卦：年支${fp.year.branch} + 农历月${lu.month} + 日${lu.day} + 时支${fp.hour.branch}。<br>上卦 ${g.upper} · 下卦 ${g.lower} · 动爻 ${Array.isArray(g.moving) ? g.moving.join(',') : g.moving}。点「开始排盘」看盘。</div>`;
  }
  if (d.method === 'number') {
    return `<div class="desc">报两个数起卦（先天卦数：乾1 兑2 离3 震4 巽5 坎6 艮7 坤8）</div>
      <label class="f">数一（上卦）</label><input type="number" min="1" step="1" inputmode="numeric" id="num-1" placeholder="例：8">
      <label class="f">数二（下卦）</label><input type="number" min="1" step="1" inputmode="numeric" id="num-2" placeholder="例：5">`;
  }
  if (d.method === 'name') {
    const hexes = listHexagrams();
    return `<div class="desc">直接选卦名并指定动爻</div>
      <label class="f">卦名</label><select id="hex-name">${hexes.map((h) => `<option value="${h.name}">${h.name}（${h.palace}宫·${h.pattern}）</option>`).join('')}</select>
      <label class="f">动爻（可多选，不选为静卦）</label>
      <div class="row">${[1, 2, 3, 4, 5, 6].map((p) => `<label class="small"><input type="checkbox" id="mv-${p}" value="${p}"> ${'初二三四五六'[p - 1]}爻</label>`).join('')}</div>`;
  }
  return '';
}
function isNatalDraft(d){return !!d&&(d.school==='八字'||d.school==='紫微'&&d.method==='natal');}
function birthLongitude(d){const value=String(d.birthLongitude??'').trim(),n=Number(value);return value&&Number.isFinite(n)&&Math.abs(n)<=180?n:null;}
function utcOffsetLabel(minutes){
  const sec=Math.round(Math.abs(minutes)*60);
  return 'UTC'+(minutes<0?'−':'+')+pad(Math.floor(sec/3600))+':'+pad(Math.floor(sec/60)%60)+(sec%60?':'+pad(sec%60):'');
}
function birthOffsetHTML(d,id){
  if(!d.birthZone||!d.birthDate||!d.birthTime)return '';
  let candidates;
  try{candidates=zonedBirthCandidates(d.birthDate,d.birthTime,d.birthZone);}catch{return '';}
  if(candidates.length<2)return '';
  return '<label class="f" for="birth-offset">重复钟时的 UTC 偏移</label><select id="birth-offset" data-ui-change="'+
    esc('syncZiweiDraft('+JSON.stringify(id)+')')+'"><option value="">选择已核实的偏移</option>'+
    candidates.map(c=>'<option value="'+c.offsetMinutes+'"'+(c.offsetMinutes===d.birthOffset?' selected':'')+'>'+
      utcOffsetLabel(c.offsetMinutes)+' · '+c.instant.toISOString().slice(11,16)+' UTC</option>').join('')+'</select>';
}
function natalClock(d){
  return parseBirthInstant(d.birthDate,d.birthTime,schoolSettings.dstMode,d.birthZone,d.birthOffset);
}
function birthPreview(d){
  if(!d.birthZone||!d.birthDate||!d.birthTime)return '';
  try{return '出生地历史钟时 · '+utcOffsetLabel(natalClock(d).offsetMinutes);}
  catch(error){return error.message;}
}
function natalInputIssue(d){
  if(!d.birthDate||!d.birthTime)return '完整本命盘需要出生日期与时辰；未知时辰可留空保存，稍后补齐。';
  try{natalClock(d);}catch(error){return error.message;}
  if(timeSettings.timeMode!=='CIVIL'&&birthLongitude(d)===null)return '太阳时排盘需要明确的出生地经度（−180° 至 180°）。';
  try{parseBirthInstant(d.birthDate,d.birthTime,schoolSettings.dstMode,d.birthZone,d.birthOffset);}catch(e){return e.message;}
  return '';
}
function saveBirthDraft(id){
  const r=recById(id);if(!r||r.status!=='casting')return;
  captureCastValues(r);
  if(saveOrWarn()){toast('出生资料已保存，可从卦例本继续');go({name:'cases'},{skipDraftFlush:true});}
}
function canPaipan(d) {
  if (d.school === '六爻' && d.method === 'manual') return Array.from({length:6},(_,i)=>d.castValues?.['mark-'+i]).every(v=>['单','拆','重','交'].includes(v));
  if (d.school === '奇门' && !qimenEngine) return false;
  if (d.school === '奇门' && schoolSettings.qimenSchool !== 'yang') return false;
  if (d.school === '紫微' && !ziweiEngine) return false;
  if (d.school === '八字' && !baziEngine) return false;
  if (isNatalDraft(d)) return !natalInputIssue(d);
  if (d.school === '六爻' && d.method === 'yao') return d.tosses.length === 6;
  return true;
}
function syncZiweiInputs(d) {
  const previous=[d.birthDate,d.birthTime,d.birthZone||''].join('|');
  const bz=document.getElementById('birth-zone'),lon=document.getElementById('birth-longitude');
  if(bz){const zone=bz.value.trim();if(zone!==(d.birthZone||'')){d.birthLongitude='';if(lon)lon.value='';if(d.castValues)d.castValues['birth-longitude']='';}d.birthZone=zone;}
  if(lon)d.birthLongitude=lon.value;
  const bs=document.getElementById('birth-source'); if(bs)d.birthSource=bs.value.trim();
  const bd = document.getElementById('zw-birth-date'); if (bd) d.birthDate = bd.value;
  const bt = document.getElementById('zw-birth-time'); if (bt) d.birthTime = bt.value;
  if(previous!==[d.birthDate,d.birthTime,d.birthZone||''].join('|')){
    delete d.birthOffset; delete d.birthTimeAssumption; delete d.candidateComparison;
    if(d.castValues)delete d.castValues['birth-offset'];
  }
  else if(bd&&document.getElementById('birth-offset')){
    const value=document.getElementById('birth-offset').value;
    const selected=value===''?null:Number(value);
    if(d.birthOffset!==selected)delete d.birthTimeAssumption;
    d.birthOffset=selected;
  }
}
function syncZiweiDraft(id) {
  const rec = recById(id); const d = ensureDraft(rec);
  syncZiweiInputs(d);
  const cd=document.getElementById('candidate-date');
  if(cd&&cd.value!==d.comparisonDate){d.comparisonDate=cd.value;delete d.candidateComparison;}
  save();
  updateBirthInput(rec,d);
  const comparison=document.getElementById('natal-comparison');if(comparison)comparison.innerHTML=natalComparisonHTML(rec);
}
function updateBirthInput(rec,d) {
  const field=document.getElementById('birth-offset-field');
  if(field){
    const html=birthOffsetHTML(d,rec.id);
    if(field.__birthOffsetHTML!==html){field.innerHTML=html;field.__birthOffsetHTML=html;}
  }
  const legacy=document.querySelector('[data-legacy-dst]'),iana=document.querySelector('[data-iana-dst]');
  if(legacy)legacy.hidden=!!d.birthZone;
  if(iana)iana.hidden=!d.birthZone;
  const btn = document.getElementById('paipan-btn'); if (btn) btn.disabled = !canPaipan(d);
  const status=document.getElementById('birth-input-status');if(status)status.textContent=natalInputIssue(d)||birthPreview(d);
  const hold=document.getElementById('save-birth-draft');if(hold)hold.hidden=!!d.birthTime;
}
function setZiweiYear(id,year) { setZiweiDate(id,String(year)+'-06-15'); }
function setZiweiDate(id,value) {
  const rec=recById(id),date=calendarDate(value),min=calendarDate(rec?.chart?.solarDate);
  if(!rec||rec.chartKind!=='ziwei'||rec.revisionOf?.kind==='SUPPLEMENT'||!date||(min&&date<min))return;
  flushFreeDraft();
  const wasOpen=document.querySelector('[data-free-original]')?.open;
  const result=commitState(S,save,()=>{rec.ziweiViewDate=date;rec.ziweiViewYear=Number(date.slice(0,4));});
  if(!result.ok){toast(result.error);return;}
  rememberCurrentPage();render();
  const original=document.querySelector('[data-free-original]');if(wasOpen&&original)original.open=true;
  scrollToRestored(route);
}
function pickGender(id, gender) {
  const rec = recById(id); const d = ensureDraft(rec);
  syncZiweiInputs(d); d.gender = gender; save(); render();
}
function pickSchool(id, school) {
  const rec = recById(id); const d = ensureDraft(rec);
  if(d.school===school||!METHODS[school]||!castSchools(rec).includes(school))return;
  const method=d.methodsBySchool?.[school]||METHODS[school][0][0];
  switchCastInput(rec,school,method);
}
function changeMethod(id, method) {
  const rec = recById(id); const d = ensureDraft(rec);
  if(d.method===method||!METHODS[d.school]?.some(([key])=>key===method))return;
  switchCastInput(rec,d.school,method);
}
function switchCastInput(rec,school,method) {
  flushFreeDraft();
  const d=ensureDraft(rec);
  const result=commitState(S,save,()=>{
    d.inputsByMethod??={};
    d.methodsBySchool??={};
    d.inputsByMethod[d.school+'|'+d.method]=d.castValues||{};
    d.methodsBySchool[d.school]=d.method;
    Object.assign(d,{school,method,spin:false,castValues:d.inputsByMethod[school+'|'+method]||{}});
  });
  if(!result.ok){toast(result.error);return;}
  render();
}
function tossLinesHTML(tosses, spinning) {
  return `<div class="toss-lines">${Array.from({ length: 6 }, (_, i) => {
    const done = i < tosses.length;
    const t = tosses[i];
    return `<div class="toss-line ${done ? 'on' : ''} ${spinning && i === tosses.length ? 'active' : ''}">
      <span class="tl-idx">${'初二三四五六'[i]}</span>
      <span class="tl-yao">${done ? yaoHTML(t.bit, t.moving, t.moving ? t.mark : '') : '<span class="tl-empty"></span>'}</span>
      <span class="tl-name">${done ? t.name + (t.moving ? '·动' : '') : (spinning && i === tosses.length ? '旋转中' : '—')}</span>
    </div>`;
  }).join('')}</div>`;
}
let soundOn = (() => { try { return localStorage.getItem('xiaowo-proto-sound') !== 'off'; } catch (e) { return true; } })();
let audioCtx = null;
function playTone(freq, dur, gain) {
  if (!soundOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = audioCtx;
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    const t = ctx.currentTime; const gg = gain || 0.04;
    g.gain.setValueAtTime(gg, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur);
  } catch (e) {}
}
function haptic(pattern) { try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {} }
function toggleSound() {
  soundOn = !soundOn;
  try { localStorage.setItem('xiaowo-proto-sound', soundOn ? 'on' : 'off'); } catch (e) {}
  render();
}
function nthToss(seed, n, convention = 'backYang') { const rand = mulberry32(seed); let t; for (let i = 0; i <= n; i++) t = tossOnce(rand, convention); return t; }
function tossCoin(id) {
  const rec = recById(id); const d = ensureDraft(rec);
  if (d.tosses.length >= 6) return;
  const convention = coinConvention(d);
  if (!d.spin) {
    if (d.seed == null) d.seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    if (!d.conventionId) d.conventionId = convention;
    d.spin = true;
    haptic(10); playTone(560, 0.06, 0.03);
    save(); render(); return;
  }
  d.tosses.push(nthToss(d.seed, d.tosses.length, convention));
  d.spin = false;
  haptic([12, 30, 18]); playTone(320, 0.09, 0.05);
  save(); render();
}
function coinConvention(d) {
  return (d.seed!=null||d.tosses?.length?d.conventionId:null)||schoolSettings.liuyaoConvention||'backYang';
}
function confirmResetToss(id) {
  openSheet('<p>保留已摇的钱面和记法，另起一次。</p><button type="button" class="act primary" data-ui-click="'+
    esc('resetToss('+JSON.stringify(id)+')')+'">确认重摇</button>','重新摇卦');
}
function resetToss(id) {
  const rec=recById(id);
  if(!rec||rec.sealedAtUtc||route.name!=='cast'||route.id!==id)return;
  const d=ensureDraft(rec);
  const result=commitState(S,save,()=>{
    if(d.seed!=null||d.tosses.length){
      rec.castAttempts??=[];
      rec.castAttempts.push({tosses:structuredClone(d.tosses),seed:d.seed,conventionId:coinConvention(d),
        castTimeUtc:rec.castTimeUtc,recordedAtUtc:new Date().toISOString()});
    }
    Object.assign(d,{tosses:[],seed:null,spin:false,conventionId:null});
  });
  if(!result.ok){toast(result.error);return;}
  closeSheet();render();
}

function paipan(id) {
  const rec = recById(id); if(!rec||rec.sealedAtUtc||!['casting','reading'].includes(rec.status))return;
  if(rec.revisionOf?.kind==='SUPPLEMENT')return;
  captureCastValues(rec);
  const d = ensureDraft(rec);
  if(!Number.isFinite(Date.parse(rec.castTimeUtc))){toast('起卦时间待核，请检查原问资料');return;}
  if (!canPaipan(d)) { toast(isNatalDraft(d)&&natalInputIssue(d)||'请先补齐本门排盘所需资料'); return; }
  const original = structuredClone(rec);
  const {instant:castInstant,settings,fp,lu}=castClock(rec);
  const ss = ganzhi.dayShenSha(fp.day.branch, fp.day.stem);
  const targetViewDate=calendarDate(d.targetViewDate)||calendarDate(rec.baziViewDate)||calendarDate(rec.ziweiViewDate);
  let chart, chartKind, methodLabel, tossRecord = null, qimenInput = null, ziweiInput = null, baziInput = null;
  let ziweiBirth=null,baziBirth=null,dstApplied=false;
  try {
    if (d.school === '六爻') {
      chartKind = 'liuyao';
      let bits = null, moving = [], hexName = null;
      if (d.method === 'yao') {
        if (d.tosses.length !== 6) { toast('请先摇满六爻'); return; }
        bits = d.tosses.map((t) => t.bit); moving = d.tosses.map((t, i) => (t.moving ? i + 1 : null)).filter(Boolean);
        methodLabel = '在线摇卦'; tossRecord = { seed: d.seed, conventionId:coinConvention(d),
          coins:d.tosses.map(t=>[...t.coins]),summary: d.tosses.map((t, i) => `${'初二三四五六'[i]}爻:${t.coins.join('')}=${t.name}`).join(' ') };
      } else if (d.method === 'manual') {
        const marks = [0, 1, 2, 3, 4, 5].map((i) => document.getElementById('mark-' + i).value);
        const tosses = tossesFromMarks(marks);
        bits = tosses.map((t) => t.bit); moving = tosses.map((t, i) => (t.moving ? i + 1 : null)).filter(Boolean);
        methodLabel = '手工录入（单/拆/重/交）'; tossRecord = { seed: null, summary: marks.join('') };
      } else if (d.method === 'time') {
        const g = timeGua({ yearBranch: fp.year.branch, lunarMonth: lu.month, lunarDay: lu.day, hourBranch: fp.hour.branch });
        hexName = getHexagramByTrigrams(g.upper, g.lower).name; moving = g.moving;
        methodLabel = `时间起卦（年支${g.detail.y}+月${g.detail.lunarMonth}+日${g.detail.lunarDay}+时支${g.detail.h}）`;
      } else if (d.method === 'number') {
        const n1 = Number(document.getElementById('num-1').value), n2 = Number(document.getElementById('num-2').value);
        requireCastNumbers(n1,n2);
        const g = numberGua(n1, n2); hexName = getHexagramByTrigrams(g.upper, g.lower).name; moving = g.moving;
        methodLabel = `数字起卦（${n1}/${n2}）`;
      } else if (d.method === 'name') {
        hexName = document.getElementById('hex-name').value;
        moving = [1, 2, 3, 4, 5, 6].filter((p) => document.getElementById('mv-' + p).checked);
        methodLabel = `卦名选择（${hexName}）`;
      }
      chart = buildLiuyaoChart({ fourPillars: fp, shensha: ss, hexName, bits, moving, methodLabel, tossRecord });
    } else if (d.school === '梅花') {
      chartKind = 'meihua';
      let g;
      if (d.method === 'time') {
        g = meihuaTimeGua({ yearBranch: fp.year.branch, lunarMonth: lu.month, lunarDay: lu.day, hourBranch: fp.hour.branch });
        methodLabel = `时间起卦（年支${g.detail.y}+月${g.detail.lunarMonth}+日${g.detail.lunarDay}+时支${g.detail.h}）`;
      } else if (d.method === 'char') {
        const raw = (document.getElementById('mh-char')?.value || '').trim();
        const chars=hanCount(raw);
        if (!chars) { toast('请至少输入一个汉字'); return; }
        const hourNum = BRANCH_NUM[fp.hour.branch];
        const upNum = (chars % 8) || 8;
        const downNum = ((chars + hourNum) % 8) || 8;
        const mv = ((chars + hourNum) % 6) || 6;
        g = { upper: NUM_TO_TRIGRAM[upNum], lower: NUM_TO_TRIGRAM[downNum], moving: mv };
        methodLabel = `字数起卦（${chars}字 + 时支${fp.hour.branch}${hourNum}）`;
      } else if (d.method === 'three') {
        const n1 = Number(document.getElementById('num-1').value);
        const n2 = Number(document.getElementById('num-2').value);
        const n3 = Number(document.getElementById('num-3').value);
        requireCastNumbers(n1,n2,n3);
        g = { upper: NUM_TO_TRIGRAM[(n1 % 8) || 8], lower: NUM_TO_TRIGRAM[(n2 % 8) || 8], moving: (n3 % 6) || 6 };
        methodLabel = `三数起卦（${n1}/${n2}/${n3}）`;
      } else {
        const n1 = Number(document.getElementById('num-1').value), n2 = Number(document.getElementById('num-2').value);
        requireCastNumbers(n1,n2);
        g = meihuaNumberGua(n1, n2); methodLabel = `数字起卦（${n1}/${n2}）`;
      }
      chart = buildMeihuaChart({ upper: g.upper, lower: g.lower, moving: g.moving, methodLabel });
    } else if (d.school === '奇门') {
      chartKind = 'qimen';
      if (!qimenEngine) { toast('奇门引擎未加载'); return; }
      if (schoolSettings.qimenSchool !== 'yang') { toast('该奇门流派未接入'); return; }
      const res = qimenEngine({instant:castInstant,...settings});
      chart = res.chart; qimenInput = res.input;
      methodLabel = `时家 · 四柱（${chart.info.ju}）`;
    } else if (d.school === '紫微') {
      chartKind = 'ziwei';
      if (!ziweiEngine) { toast('紫微引擎未加载'); return; }
      let instant; let natalOffset = 480; let birthLabel = '';
      if (d.method === 'natal') {
        const bdEl = document.getElementById('zw-birth-date');
        const btEl = document.getElementById('zw-birth-time');
        const bd = (bdEl && bdEl.value) || d.birthDate;
        const bt = (btEl && btEl.value) || d.birthTime;
        if (!bd || !bt) { toast('请录入出生日期与时间'); return; }
        const parsed = natalClock(d);
        instant = parsed.instant; natalOffset = parsed.offsetMinutes ?? 480;
        if (!Number.isFinite(instant.getTime())) { toast('出生时间格式不对'); return; }
        d.birthDate = bd; d.birthTime = bt; birthLabel = `${bd} ${bt}${parsed.dst ? '（夏令时）' : ''}`;
        dstApplied = parsed.dst;
        ziweiBirth = birthSnapshot(d,parsed);
      } else {
        instant = new Date(rec.castTimeUtc);
        birthLabel = cnTime(ganzhi.computeFourPillars(instant, { timeMode: settings.timeMode, longitudeDeg: Number(settings.longitudeDeg), dayBoundary: settings.dayBoundary }));
      }
      const res = ziweiEngine({ instant, utcOffsetMinutes:natalOffset, gender: d.gender || '男', yearDivide: schoolSettings.ziweiYearDivide, timeMode: settings.timeMode, longitudeDeg: d.method==='natal' ? (birthLongitude(d)??120) : Number(settings.longitudeDeg), dayBoundary: settings.dayBoundary });
      chart = res.chart; ziweiInput = res.input;
      const ydText = schoolSettings.ziweiYearDivide === 'exact' ? '立春换年' : '正月初一换年';
      methodLabel = d.method === 'natal' ? `本命盘（${birthLabel} · ${d.gender || '男'} · ${ydText}）` : `即时盘（${birthLabel} · ${d.gender || '男'} · ${ydText}）`;
    } else if (d.school === '八字') {
      chartKind = 'bazi';
      if (!baziEngine) { toast('八字引擎未加载'); return; }
      const bdEl = document.getElementById('zw-birth-date');
      const btEl = document.getElementById('zw-birth-time');
      const bd = (bdEl && bdEl.value) || d.birthDate;
      const bt = (btEl && btEl.value) || d.birthTime;
      if (!bd || !bt) { toast('请录入出生日期与时间'); return; }
      const parsed = natalClock(d);
      const instant = parsed.instant;
      if (!Number.isFinite(instant.getTime())) { toast('出生时间格式不对'); return; }
      d.birthDate = bd; d.birthTime = bt;
      dstApplied = parsed.dst;
      const asOfDate=targetViewDate?new Date(targetViewDate+'T12:00:00+08:00'):castInstant;
      const res = baziEngine({ instant, utcOffsetMinutes:parsed.offsetMinutes ?? 480, gender: d.gender || '男', timeMode: settings.timeMode, longitudeDeg: birthLongitude(d)??120, dayBoundary: settings.dayBoundary, qiYunDays:Number(schoolSettings.baziQiYunDays),asOfDate });
      chart = res.chart; baziInput = res.input;
      baziBirth = birthSnapshot(d,parsed);
      methodLabel = `本命盘（${bd} ${bt}${parsed.dst ? '（夏令时）' : ''} · ${d.gender || '男'} · ${schoolSettings.baziQiYunDays}天=1年）`;
    }
  } catch (e) { toast('排盘失败：' + e.message); return; }
  rec.timeSettings=settings;
  rec.schoolSettings={...schoolSettings,...(tossRecord?.conventionId?{liuyaoConvention:tossRecord.conventionId}:{})};
  rec.school = d.school; rec.method = d.method; rec.methodLabel = methodLabel;
  rec.chart = chart; rec.chartKind = chartKind; rec.fp = fp; rec.lu = lu; rec.tossRecord = tossRecord;
  rec.qimenInput = qimenInput; rec.ziweiInput = ziweiInput; rec.baziInput = baziInput;
  Object.assign(rec,{ziweiBirth,baziBirth,dstApplied});
  if(!Object.hasOwn(rec,'methodSource'))rec.methodSource=methodSnapshot(S.chartPresets?.find(p=>p.id===S.bankMeta?.defaultMethodPresetId),freeMethodActual(rec));
  rec.status = 'reading';
  if(original.chart&&!sameJson(original.chart,chart)){
    for(const key of ['baziViewDate','ziweiViewDate','ziweiViewYear'])delete rec[key];
    if(isNatalDraft(d)&&calendarDate(d.viewDate)){rec.baziViewDate=d.viewDate;rec.ziweiViewDate=d.viewDate;}
  }
  if(chartKind==='ziwei'&&targetViewDate)rec.ziweiViewDate=targetViewDate;
  if(chartKind==='bazi'&&targetViewDate)rec.baziViewDate=targetViewDate;
  if(original.chart&&original.readingDraft&&!sameJson(original.chart,chart)){
    rec.previousDrafts??=[];
    rec.previousDrafts.push({questionText:original.questionText,chart:original.chart,reading:original.readingDraft,recordedAtUtc:new Date().toISOString()});
    delete rec.readingDraft;
  }
  if (!save()) { for (const k of Object.keys(rec)) delete rec[k]; Object.assign(rec,original); toast('排盘尚未保存，请导出备份后重试'); return; }
  go({ name: 'board', id });
}
function birthSnapshot(d,parsed){
  return {date:d.birthDate,time:d.birthTime,gender:d.gender||'男',timeZone:d.birthZone||'LEGACY_UTC8',
    longitude:birthLongitude(d),source:d.birthSource||null,instantUtc:parsed.instant.toISOString(),
    utcOffsetMinutes:parsed.offsetMinutes??null};
}

// ——————————————— 排盘看盘 + 断语 ———————————————
function yaoHTML(bit, moving, mark) {
  const bars = bit ? `<span class="yao-bars"><span class="bar"></span></span>` : `<span class="yin"><span class="bar"></span><span class="bar"></span></span>`;
  return `${bars}${moving ? `<span class="marks">${mark}</span>` : ''}`;
}
function hexCard(hex, tag, primary) {
  return `<div class="hexcard ${primary ? 'primary' : ''}"><div class="name">${esc(hex.name)}</div><div class="tag">${tag}</div>
    <div style="margin-top:6px">${[5, 4, 3, 2, 1, 0].map((i) => `<div style="margin:2px 0">${yaoHTML(hex.bits[i], false, '')}</div>`).join('')}</div></div>`;
}
function qimenBoardHTML(rec) {
  const c = rec.chart; const info = c.info; const raw = c.raw;
  const order = [4, 9, 2, 3, 5, 7, 8, 1, 6];
  const palaceName = { 1: '坎一宫', 2: '坤二宫', 3: '震三宫', 4: '巽四宫', 5: '中五宫', 6: '乾六宫', 7: '兑七宫', 8: '艮八宫', 9: '离九宫' };
  const displayOrder = ['9', '2', '7', '6', '1', '8', '3', '4'];
  const markerFor = (g) => {
    const i = displayOrder.indexOf(String(g)); if (i < 0) return '';
    const a = String(c.dayMarkerArr?.[i] || '').trim(); const b = String(c.timeMarkerArr?.[i] || '').trim();
    return [a ? `日${a}` : '', b ? `时${b}` : ''].filter(Boolean).join(' ');
  };
  const parts = (s) => String(s || '').split('\n').filter(Boolean);
  const cell = (g) => {
    const star = raw.jiuXing[g] || ''; const gate = raw.baMen[g] || ''; const god = raw.baShen[g] || '';
    const tian = parts(raw.tianPan[g]); const di = parts(raw.diPan[g]); const an = raw.anGan[g] || '';
    return `<div class="qm-cell ${g === 5 ? 'qm-center' : ''}" role="button" tabindex="0" data-kbd-click aria-label="${esc(palaceName[g] || g)}" data-ui-click="showQimenPalace('${rec.id}', ${g})">
      <div class="qm-head"><span class="qm-god">${esc(god)}</span><span class="qm-star">${esc(star)}</span></div>
      <div class="qm-body"><span class="qm-tian">${esc(tian.join(' '))}</span><span class="qm-gate">${esc(gate)}</span></div>
      <div class="qm-foot"><span class="qm-di">${esc(di.join(' '))}</span><span class="qm-mark">${esc(markerFor(g))}</span></div>
      <div class="qm-an">${an ? `暗${esc(an)}` : ''}</div>
      <div class="qm-name">${palaceName[g]}</div>
    </div>`;
  };
  const ma = ganzhi.dayShenSha(rec.fp.hour.branch, rec.fp.day.stem)['驿马'] || '';
  const siZhu = info.siZhu || {};
  return `<div class="card">
    <table class="qm-info">
      <tr><th>事项</th><td colspan="3">${esc(rec.questionText.length > 46 ? rec.questionText.slice(0, 46) + '…' : rec.questionText)}</td></tr>
      <tr><th>日期</th><td colspan="3">${cnTime(rec.fp)}（${timeModeName(rec.timeSettings || TIME_DEFAULTS)}） ｜ ${rec.lu ? esc(rec.lu.label) : '农历—'}</td></tr>
      <tr><th>节气</th><td colspan="3">${fmtTerm(rec.fp.terms.prev)} ~ ${fmtTerm(rec.fp.terms.next)}</td></tr>
      <tr><th>类型</th><td colspan="3">时家 · 四柱 · <b>${esc(info.ju)}</b></td></tr>
      <tr><th>口径</th><td colspan="3">${esc(timeSettingsLabel(rec.timeSettings || TIME_DEFAULTS, new Date(rec.castTimeUtc)))}</td></tr>
      <tr><th>旬首</th><td>${esc(info.xunshou)}</td><th>值符</th><td>${esc(String(info.fu || '').replace('值符：', ''))}</td></tr>
      <tr><th>值使</th><td>${esc(String(info.shi || '').replace('值使：', ''))}</td><th>马星</th><td>${esc(ma)}</td></tr>
      <tr><th>空亡</th><td>${esc(info.kong)}</td><th>四柱</th><td>${esc([siZhu.year, siZhu.month, siZhu.day, siZhu.time].join(' '))}</td></tr>
      ${wuBuYuShi(siZhu.day?.[0], siZhu.time?.[0]) ? '<tr><th>提示</th><td colspan="3">五不遇时（时干克日干，参考）</td></tr>' : ''}
    </table>
    <div class="qm-grid ${S.bankDisplayPrefs?.qimenEmphasis?'qm-emphasis':''}">${order.map(cell).join('')}</div>
    <div class="small muted" style="margin-top:8px">九宫：上排 巽4·离9·坤2 / 中排 震3·中5·兑7 / 下排 艮8·坎1·乾6。本盘为阳盘转盘（时家·四柱）；参考图「热卜」为阴盘奇门（月将），流派不同，局数与盘面不可逐项对齐。</div>
  </div>`;
}
function ziweiViewAt(rec) {
  const date=calendarDate(rec.ziweiViewDate)||calendarDate(rec.sealedViewDate)||(!rec.sealedAtUtc&&rec.method==='natal'?calendarDate(rec.draft?.viewDate):null)||
    (rec.ziweiViewYear?`${Number(rec.ziweiViewYear)}-06-15`:civilStamp(rec.castTimeUtc||Date.now()).slice(0,10));
  if(date===rec.sealedViewDate&&rec.ziweiAtSeal)return {date,h:rec.ziweiAtSeal};
  try{return {date,h:rec.ziweiInput?ziweiEngine.horoscope(rec.ziweiInput,date):null};}catch{return {date,h:null};}
}
function ziweiBoardHTML(rec) {
  const c=rec.chart,{date:viewDate,h}=ziweiViewAt(rec);
  const viewYear=Number(viewDate.slice(0,4));
  const pos = { 巳: [1, 1], 午: [1, 2], 未: [1, 3], 申: [1, 4], 辰: [2, 1], 酉: [2, 4], 卯: [3, 1], 戌: [3, 4], 寅: [4, 1], 丑: [4, 2], 子: [4, 3], 亥: [4, 4] };
  const mutCls = { 禄: 'zw-mut-lu', 权: 'zw-mut-quan', 科: 'zw-mut-ke', 忌: 'zw-mut-ji' };
  const mutLetter = (arr, star) => ['禄', '权', '科', '忌'][(arr || []).indexOf(star)];
  const dyMut = h?.decadal?.mutagen || [], lnMut = h?.yearly?.mutagen || [], xnMut = h?.age?.mutagen || [];
  const starLine = (s, major) => {
    const badges = [];
    if (s.mutagen) badges.push(`<i>生${esc(s.mutagen)}</i>`);
    if (dyMut.includes(s.name)) badges.push(`<b class="zw-mut-badge">运${mutLetter(dyMut, s.name)}</b>`);
    if (lnMut.includes(s.name)) badges.push(`<b class="zw-mut-badge">年${mutLetter(lnMut, s.name)}</b>`);
    if (xnMut.includes(s.name)) badges.push(`<b class="zw-mut-badge">小${mutLetter(xnMut, s.name)}</b>`);
    return `<span class="zw-star ${major ? 'zw-major-star' : 'zw-minor-star'} ${s.mutagen ? mutCls[s.mutagen] || '' : ''}">${esc(s.name)}${badges.join('')}${s.brightness ? `<em>${esc(s.brightness)}</em>` : ''}</span>`;
  };
  const mingIdx = c.palaces.findIndex((p) => p.name === '命宫');
  const sanfang = mingIdx >= 0 ? [mingIdx, (mingIdx + 4) % 12, (mingIdx + 8) % 12, (mingIdx + 6) % 12] : [];
  const cells = c.palaces.map((p, i) => {
    const [r, col] = pos[p.earthlyBranch] || [1, 1];
    const majors = (p.majorStars || []).map((s) => starLine(s, true)).join('');
    const minors = (p.minorStars || []).map((s) => starLine(s, false)).join('');
    const dec = p.decadal?.range ? `${p.decadal.range[0]}–${p.decadal.range[1]}` : '';
    const dyName = h?.decadal?.palaceNames?.[i] || '';
    const lnName = h?.yearly?.palaceNames?.[i] || '';
    const xnName = h?.age?.palaceNames?.[i] || '';
    const flux = [h?.decadal?.stars?.[i], h?.yearly?.stars?.[i]].map((arr) => (arr || []).map((s) => s.name).join(' '));
    const twelve = [p.changsheng12, p.boshi12, p.jiangqian12, p.suiqian12].filter(Boolean).join(' · ');
    return `<div class="zw-cell ${p.name === '命宫' ? 'zw-ming' : ''} ${p.isBodyPalace ? 'zw-shen' : ''} ${sanfang.includes(i) ? 'zw-sanfang' : ''}" role="button" tabindex="0" data-kbd-click aria-label="${esc(p.name)} ${esc(p.earthlyBranch)}" style="grid-row:${r};grid-column:${col}" data-ui-click="showZiweiPalace('${rec.id}', ${i})">
      <div class="zw-name">${esc(p.name)}<span>${esc(p.heavenlyStem)}${esc(p.earthlyBranch)}</span></div>
      <div class="zw-layer">${[dyName ? `大限 ${esc(dyName)}` : '', lnName ? `流年 ${esc(lnName)}` : '', xnName ? `小限 ${esc(xnName)}` : ''].filter(Boolean).join(' · ')}</div>
      <div class="zw-major">${majors || '<span class="zw-empty">空宫</span>'}</div>
      <div class="zw-minor">${minors}</div>
      <div class="zw-twelve">${esc(twelve)}</div>
      <div class="zw-dec">${dec ? `大限 ${dec}` : ''}${p.ages?.length ? ` · 小限 ${p.ages.join(', ')}` : ''}${p.isBodyPalace ? ' · 身宫' : ''}</div>
      ${flux[0] || flux[1] ? `<div class="zw-flux">${flux[0] ? `运 ${esc(flux[0])}` : ''}${flux[1] ? ` 流 ${esc(flux[1])}` : ''}</div>` : ''}
    </div>`;
  }).join('');
  const curDec = h ? `${h.decadal.heavenlyStem}${h.decadal.earthlyBranch}` : '';
  const center = `<div class="zw-center" style="grid-row:2/4;grid-column:2/4">
    <div class="zw-center-title">紫微斗数</div>
    <div class="zw-center-row">阳历 ${esc(c.solarDate)} · ${esc(c.time)}</div>
    <div class="zw-center-row">农历 ${esc(c.lunarDate)}</div>
    <div class="zw-center-row">四柱 ${esc(c.chineseDate)}</div>
    <div class="zw-center-row"><b>${esc(c.fiveElementsClass)}</b></div>
    <div class="zw-center-row">命主 ${esc(c.soul)} · 身主 ${esc(c.body)}</div>
    <div class="zw-center-row">命宫 ${esc(c.earthlyBranchOfSoulPalace)} · 身宫 ${esc(c.earthlyBranchOfBodyPalace)}</div>
    <div class="zw-center-row">大限 ${esc(curDec)}${h ? ` · 四化 ${esc(h.decadal.mutagen.join(''))}` : ''}</div>
    <div class="zw-center-row">流年 ${h ? `${esc(h.yearly.heavenlyStem + h.yearly.earthlyBranch)} · 四化 ${esc(h.yearly.mutagen.join(''))}` : ''}</div>
    <div class="zw-center-row">小限 ${h ? `${h.age.nominalAge}岁 ${esc(h.age.heavenlyStem + h.age.earthlyBranch)} · 四化 ${esc(h.age.mutagen.join(''))}` : ''}</div>
    <div class="zw-center-row">流月 ${h ? `${esc(h.monthly.heavenlyStem + h.monthly.earthlyBranch)} · 四化 ${esc(h.monthly.mutagen.join(''))}` : ''}</div>
    <div class="zw-center-row">流日 ${h ? `${esc(h.daily.heavenlyStem + h.daily.earthlyBranch)} · 四化 ${esc(h.daily.mutagen.join(''))}` : ''}</div>
    <div class="zw-center-row">${esc(c.gender)} · ${esc(c.zodiac)} · ${esc(c.sign)}</div>
  </div>`;
  const birthYear = Number(String(c.solarDate || '').split('-')[0]) || new Date().getFullYear();
  const min=calendarDate(c.solarDate), max=rec.contestView?'2023-08-08':'';
  const chooseDate=date=>rec.contestView?'workbookAction("date",'+JSON.stringify(date)+')':'setZiweiDate('+JSON.stringify(rec.id)+','+JSON.stringify(date)+')';
  const dateSel='<input type="date" id="zw-date" aria-label="查盘日期" min="'+esc(min)+'" value="'+esc(viewDate)+'" data-ui-change="setZiweiDate('+esc(JSON.stringify(rec.id))+',this.value)">';
  const dateButton=(year,active,inner)=>{
    const date=year+'-06-15';
    const allowed=!rec.contestSealed&&rec.revisionOf?.kind!=='SUPPLEMENT'&&(!min||date>=min)&&(!max||date<=max);
    const cls='zw-track-item '+(active?'on':'');
    return allowed?'<button type="button" class="'+cls+'" aria-pressed="'+active+'" data-chart-year="'+year+'" data-ui-click="'+esc(chooseDate(date))+'">'+inner+'</button>':'<div class="'+cls+'">'+inner+'</div>';
  };
  const decList=c.palaces.filter(p=>p.decadal?.range).map(p=>({range:p.decadal.range,stem:p.decadal.heavenlyStem,branch:p.decadal.earthlyBranch,name:p.name})).sort((a,b)=>a.range[0]-b.range[0]);
  const dyTrack=decList.map(d=>dateButton(birthYear+d.range[0]-1,d.stem+d.branch===curDec,
    '<b>'+esc(d.stem+d.branch)+'</b><span>'+d.range[0]+'–'+d.range[1]+'岁</span><em>'+esc(d.name)+'</em>')).join('');
  const curDecPalace=decList.find(d=>d.stem+d.branch===curDec);
  const decStartYear=curDecPalace?birthYear+curDecPalace.range[0]-1:viewYear;
  const lnTrack=Array.from({length:10},(_,k)=>{
    const year=decStartYear+k;
    const yp=ganzhi.computeFourPillars(new Date(Date.UTC(year,6,1)),{timeMode:'CIVIL',dayBoundary:'ZI'});
    return dateButton(year,h ? yp.year.name===h.yearly.heavenlyStem+h.yearly.earthlyBranch : year===viewYear,'<b>'+year+'</b><span>'+(year-birthYear+1)+'岁</span><em>'+esc(yp.year.name)+'</em>');
  }).join('');
  const sanfangText = sanfang.map((i) => `${c.palaces[i].name}(${c.palaces[i].earthlyBranch})`).join(' · ');
  const identity = `<div class="meta">门派：<b>紫微</b> ｜ 方式：${esc(rec.methodLabel)}</div>
    ${rec.contestView ? '' : `<div class="meta">起卦：${cnTime(rec.fp)}（${timeModeName(rec.timeSettings || TIME_DEFAULTS)}） ｜ ${rec.lu ? esc(rec.lu.label) : '农历—'}</div>`}
    <div class="meta">命盘：${esc(c.solarDate)} ${esc(c.time)}（${esc(c.timeRange)}） ｜ ${esc(c.gender)} ｜ ${esc(c.fiveElementsClass)}</div>
    <div class="meta">四柱：${esc(c.chineseDate)} ｜ 命主 ${esc(c.soul)} ｜ 身主 ${esc(c.body)} ｜ 命宫 ${esc(c.earthlyBranchOfSoulPalace)} ｜ 身宫 ${esc(c.earthlyBranchOfBodyPalace)}</div>
    ${rec.contestView?'':timeMetaLine(rec)+dstMetaLine(rec)}${(rec.baziBirth||rec.ziweiBirth)?.timeZone && (rec.baziBirth||rec.ziweiBirth).timeZone!=='LEGACY_UTC8' ? `<div class="meta">本命时区：${esc((rec.baziBirth||rec.ziweiBirth).timeZone)} · 出生地当地时间</div>`:''}`;
  return `<div class="card">
    ${rec.contestView?'':identity}
    ${rec.contestView||rec.revisionOf?.kind==='SUPPLEMENT'?'':`<div class="row" style="margin-top:8px"><span class="small muted">查盘日期</span>${dateSel}</div>${chartDateSteps(esc,viewDate,chooseDate,min)}`}
    ${rec.sealedViewDate?`<p class="small muted">原断查盘日 ${esc(rec.sealedViewDate)}${viewDate!==rec.sealedViewDate?` <button type="button" class="chip" data-ui-click="${esc(chooseDate(rec.sealedViewDate))}">回原查盘日</button>`:''}</p>`:''}
    <div class="zw-grid ${!rec.contestView&&S.bankDisplayPrefs?.ziweiMainOnly?'zw-main-first':''}">${cells}${center}</div>
    <details style="margin-top:12px"><summary>排盘口径</summary><div class="small muted" style="margin-top:8px">${rec.contestView?identity:''}三方四正：${esc(sanfangText)}（已高亮）。亮度为 iztro 默认表（与站方私有亮度表不同，仅参考）；换年：${rec.ziweiInput?.yearDivide === 'exact' ? '立春' : '正月初一'}；大限/小限为虚岁区间。原法事件断法尚未齐备，当前保存使用者原断。</div></details>
  </div>
  <div class="card"><h2>大限</h2><div class="zw-track">${dyTrack}</div></div>
  <div class="card"><h2>流年（当前大限）</h2><div class="zw-track">${lnTrack}</div></div>`;
}
function setBaziView(id,date) {
  if(calendarDate(date)!==date)return;
  if(id==='WORKBOOK-CHART'){workbooks.action('date',date);return;}
  const rec=recById(id),min=calendarDate(rec?.baziBirth?.date);
  if(!rec?.baziInput||rec.sealedAtUtc||rec.revisionOf?.kind==='SUPPLEMENT'||min&&date<min)return;
  flushFreeDraft();
  const updated=commitState(S,save,()=>{rec.baziViewDate=date;});
  if(!updated.ok){toast(updated.error);return;}
  rememberCurrentPage();render();scrollToRestored(route);
  document.querySelector('[data-bazi-year][aria-pressed="true"]')?.focus({preventScroll:true});
}
function baziChartAt(rec){
  if(!rec.baziViewDate||!rec.baziInput||rec.sealedAtUtc||rec.contestView||rec.revisionOf?.kind==='SUPPLEMENT')return rec.chart;
  const input=rec.baziInput;
  return baziEngine({...input,instant:new Date(input.instantUtc),asOfDate:new Date(rec.baziViewDate+'T12:00:00+08:00')}).chart;
}
function baziBoardHTML(rec) {
  const c=baziChartAt(rec);
  const canBrowse=rec.contestView?!rec.contestSealed:!!rec.baziInput&&!rec.sealedAtUtc&&rec.revisionOf?.kind!=='SUPPLEMENT';
  const birthDate=calendarDate(rec.baziBirth?.date)||calendarDate(String(c.solar||'').split(' ')[0]);
  const birthYear=c.birthYear||Number(birthDate?.slice(0,4));
  const track=(body,when,active)=>{
    const allowed=canBrowse&&!!calendarDate(when)&&(!birthDate||when>=birthDate)&&(!rec.contestView||when<='2023-08-08');
    const cls='bz-track-item'+(active?' on':'');
    return allowed?'<button type="button" class="'+cls+'" aria-pressed="'+active+'" data-bazi-year="'+when.slice(0,4)+
      '" data-ui-click="'+esc('setBaziView('+JSON.stringify(rec.id)+','+JSON.stringify(when)+')')+'">'+body+'</button>':
      '<div class="'+cls+'">'+body+'</div>';
  };
  const STEM_EL = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
  const BR_EL = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
  const wx = (el) => `bz-wx-${({ 木: 'mu', 火: 'huo', 土: 'tu', 金: 'jin', 水: 'shui' }[el] || 'tu')}`;
  const stemCls = (s) => wx(STEM_EL[s]);
  const branchCls = (b) => wx(BR_EL[b]);
  const rows = [
    ['主星', (p) => esc(p.tenGod)],
    ['天干', (p) => `<b class="${stemCls(p.stem)}">${esc(p.stem)}</b>`],
    ['地支', (p) => `<b class="${branchCls(p.branch)}">${esc(p.branch)}</b>`],
    ['藏干', (p) => p.hidden.map((h) => `${esc(h.stem)}<span>${esc(h.tenGod)}</span>`).join('<br>')],
    ['星运', (p) => esc(p.stage)],
    ['自坐', (p) => esc(p.selfStage)],
    ['空亡', (p) => esc(p.void)],
    ['纳音', (p) => esc(p.naYin)],
    ['神煞', (p) => p.tags.map((t) => `<i>${esc(t)}</i>`).join('') || '—'],
  ];
  const table = `<table class="bz-table"><thead><tr><th></th><th>年柱</th><th>月柱</th><th>日柱</th><th>时柱</th></tr></thead><tbody>
    ${rows.map(([label, fn]) => `<tr><th>${label}</th>${c.pillars.map((p) => `<td>${fn(p)}</td>`).join('')}</tr>`).join('')}
  </tbody></table>`;
  const dy = c.daYun.map((d,i)=>track(`<b>${esc(d.startAge)}岁</b><span class="${stemCls(d.stem)}">${esc(d.stem)}</span><span class="${branchCls(d.branch)}">${esc(d.branch)}</span><em>${esc(d.tenGod)}</em>`,
    d.startDate||`${birthYear+d.startAge-1}-07-01`,i===c.currentDaYun)).join('');
  const ln = c.liuNian.map(l=>track(`<b>${esc(l.year)}</b><span>${esc(l.age)}岁</span><span class="${stemCls(l.name[0])}">${esc(l.name[0])}</span><span class="${branchCls(l.name[1])}">${esc(l.name[1])}</span><em>${esc(l.tenGod)}</em>`,
    l.viewDate||`${l.year}-07-01`,l.current)).join('');
  return `<div class="card">
    <div class="meta">门派：<b>八字</b> ｜ 方式：${esc(rec.methodLabel)}</div>
    ${rec.contestView ? '' : `<div class="meta">起卦：${cnTime(rec.fp)}（${timeModeName(rec.timeSettings || TIME_DEFAULTS)}） ｜ ${rec.lu ? esc(rec.lu.label) : '农历—'}</div>`}
    <div class="meta">命盘：${esc(rec.contestView ? rec.contestBirthLabel : c.solar)} ｜ ${esc(c.lunar)} ｜ ${esc(c.gender)} ｜ 日主 ${esc(c.dayMaster.stem)}（${esc(c.dayMaster.element)}·${esc(c.dayMaster.yinYang)}）</div>
    <div class="meta">四柱：${c.fourPillars.map((n) => `<b>${esc(n)}</b>`).join(' ')} ｜ 胎元 ${esc(c.taiYuan.name)}（${esc(c.taiYuan.naYin)}）</div>
    ${rec.contestView?'':timeMetaLine(rec)+dstMetaLine(rec)}${(rec.baziBirth||rec.ziweiBirth)?.timeZone && (rec.baziBirth||rec.ziweiBirth).timeZone!=='LEGACY_UTC8' ? `<div class="meta">本命时区：${esc((rec.baziBirth||rec.ziweiBirth).timeZone)} · 出生地当地时间</div>`:''}
    <div class="meta">起运：${esc(c.qiYun.text)}${c.qiYun.startDate?' · '+esc(c.qiYun.startDate)+' 交首运':''}</div>
    ${canBrowse&&!rec.contestView?`<label class="f" for="bazi-view-date">查盘日期（东八区）</label><input type="date" id="bazi-view-date" min="${esc(birthDate)}" value="${esc(c.viewDate||rec.baziViewDate)}" data-ui-change="${esc('setBaziView('+JSON.stringify(rec.id)+',this.value)')}">`:''}
    ${rec.sealedViewDate&&!rec.contestView?`<div class="meta">原断查盘日：${esc(rec.sealedViewDate)}${rec.sealVersion?'':' · 旧版保留原盘快照'}</div>`:''}
    ${c.luckState==='BEFORE_FIRST'?'<p class="small muted">尚未起运 · 下列为各步大运预览</p>':c.luckState==='OUT_OF_RANGE'?'<p class="small muted">查盘日超出已排大运范围</p>':''}
    ${table}
    <details style="margin-top:12px"><summary>排盘口径</summary><div class="small muted" style="margin-top:8px">四柱已用三组参考图核对一致；十神/藏干/纳音/星运/自坐已核对；神煞为子集；空亡按各柱自身旬空（不同软件口径可能不同）；命宫/身宫未实现。原法事件断法尚未齐备，当前保存使用者原断。</div></details>
  </div>
  <div class="card"><h2>大运</h2><div class="bz-track">${dy}</div>${c.qiYun.startDate?'<p class="small muted">按交运日期切换；岁数为习惯标注。</p>':''}</div>
  <div class="card"><h2>流年（${c.currentDaYun>=0?'当前大运':'查盘日'} · 立春换年）</h2><div class="bz-track">${ln}</div></div>
  ${c.flowMonths ? `<div class="card"><h2>流月（${esc(c.flowMonths.year)} · 按节月）</h2><div class="bz-track">${c.flowMonths.items.map((m) => `<div class="bz-track-item ${m.name === c.flowMonths.current ? 'on' : ''}"><b>${esc(m.name)}</b><span>${esc(m.branch)}月</span><em>${esc(m.tenGod)}</em></div>`).join('')}</div></div>` : ''}`;
}
const LINE_NOTE_ROLES=['取用','支持','相悖'];
function lineNoteText(line) {
  return ('初二三四五上'[line.pos-1]||line.pos)+'爻 · '+line.relation+' '+line.gz+
    (line.shi?' · 世':line.ying?' · 应':'')+(line.moving?' · 动':'');
}
function markFreeLine(id,position,role) {
  const rec=recById(id);
  if(route.name!=='board'||route.id!==id||rec?.status!=='reading'||rec.chartKind!=='liuyao')return;
  const line=rec.chart.lines.find(l=>l.pos===position);
  if(!line)return;
  if(!role){
    const buttons=LINE_NOTE_ROLES.map(r=>'<button type="button" class="chip" data-free-line-role="'+r+'" data-ui-click="'+
      esc('markFreeLine('+JSON.stringify(id)+','+position+','+JSON.stringify(r)+')')+'">'+r+'</button>').join('');
    openSheet('<p>'+esc(lineNoteText(line))+'</p><div class="row">'+buttons+'</div>','记一条爻位依据');
    return;
  }
  if(!LINE_NOTE_ROLES.includes(role))return;
  flushFreeDraft();
  const result=commitState(S,save,()=>{
    rec.readingDraft??={};
    const previous=rec.readingDraft.lineNotes||[];
    rec.readingDraft.lineNotes=[...previous.filter(n=>n.position!==position),{position,role,text:lineNoteText(line)}];
  });
  if(!result.ok){toast(result.error);return;}
  closeSheet('replace');render();toast('已记本爻依据');
}
function focusFreeLine(position) {
  const row=[...document.querySelectorAll('[data-free-line-row]')].find(el=>Number(el.dataset.freeLineRow)===position);
  if(!row)return;
  for(const cell of row.parentElement.rows)cell.classList.toggle('practice-line-picked',cell===row);
  row.tabIndex=-1;
  row.scrollIntoView({block:'center'});
  row.focus({preventScroll:true});
}

function boardHTML(rec) {
  if(!rec.chart||freeChartIssue(rec))return '<div class="card note">原盘暂不可读取，原断仍可查阅。</div>';
  try { return renderFreeChart(rec); }
  catch { return '<div class="card note">原盘暂不可读取，原断仍可查阅。</div>'; }
}
function renderFreeChart(rec) {
  if (rec.chartKind === 'qimen') return qimenBoardHTML(rec);
  if (rec.chartKind === 'ziwei') return ziweiBoardHTML(rec);
  if (rec.chartKind === 'bazi') return baziBoardHTML(rec);
  const fp = rec.fp, lu = rec.lu, chart = rec.chart;
  const head = `
    <div class="meta">事项：${esc(rec.questionText.length > 40 ? rec.questionText.slice(0, 40) + '…' : rec.questionText)}</div>
    <div class="meta">门派：<b>${esc(rec.school)}</b> ｜ 方式：${esc(rec.methodLabel)}</div>
    <div class="meta">起卦：${cnTime(fp)}（${timeModeName(rec.timeSettings || TIME_DEFAULTS)}） ｜ ${lu ? esc(lu.label) : '农历—'}</div>
    <div class="meta">节气：${esc(fmtTerm(fp.terms.prev))} ~ ${esc(fmtTerm(fp.terms.next))}</div>
    <div class="meta">干支：${esc(pillarsLine(fp))}</div>
    ${timeMetaLine(rec)}${dstMetaLine(rec)}`;
  if (rec.chartKind === 'liuyao') {
    const ss = chart.shensha;
    const lines = chart.lines.slice().sort((a, b) => b.pos - a.pos);
    const rows = lines.map((l) => {
      const fu = l.fu.length ? l.fu.map((f) => `<div class="fu">伏${esc(f.relation)} ${esc(f.gz)}（${esc(f.element)}）</div>`).join('') : '';
      const benBit = chart.ben.bits[l.pos - 1];
      const name=esc(l.relation)+'<br><span class="row-labels">'+esc(l.gz)+' '+esc(l.element)+'</span>';
      const clickable=rec.status==='reading' && route.name==='board';
      const label=clickable?'<button type="button" class="practice-line-mark" data-free-line="'+l.pos+'" aria-label="'+esc('记注 '+lineNoteText(l))+'" data-ui-click="'+
        esc('markFreeLine('+JSON.stringify(rec.id)+','+l.pos+')')+'">'+name+'</button>':name;
      return `<tr data-free-line-row="${esc(l.pos)}">
        <td>${esc(l.beast)}</td>
        <td>${label}</td>
        <td>${yaoHTML(benBit, l.moving, l.moving ? (benBit ? '○' : '×') : '')}<div>${l.shi ? '<span class="shi">世</span>' : ''}${l.ying ? '<span class="shi">应</span>' : ''}</div>${fu}</td>
        <td>${esc(l.bianRelation)}<br><span class="row-labels">${esc(l.bianGz)} ${esc(l.bianElement)}</span></td>
        <td>${yaoHTML(chart.bian.bits[l.pos - 1], false, '')}</td>
      </tr>`;
    }).join('');
    return `<div class="card">${head}
      <div class="meta">神煞：驿马-${esc(ss['驿马'])} 桃花-${esc(ss['桃花'])} 日禄-${esc(ss['日禄'])} 贵人-${esc(ss['贵人'])}</div>
      ${rec.tossRecord ? `<div class="meta">摇卦记录：${esc(rec.tossRecord.summary)}${rec.tossRecord.seed != null ? `（种子 ${esc(rec.tossRecord.seed)}）` : ''}</div>` : ''}
      <div class="meta"><b>${esc(chart.ben.name)}</b>（${esc(chart.ben.upper)}/${esc(chart.ben.lower)}，${esc(chart.ben.palace)}宫·${esc(chart.ben.pattern)}） → 变 <b>${esc(chart.bian.name)}</b> ｜ 世${esc(chart.ben.shi)} 应${esc(chart.ben.ying)} ｜ 动爻 [${esc(chart.moving.join(', ') || '静卦')}]</div>
      <table class="chart" style="margin-top:8px">
        <thead><tr><th>六兽</th><th>本卦六亲·纳甲</th><th>爻象</th><th>变卦六亲·纳甲</th><th>变爻象</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${(rec.reading?.lineNotes||rec.readingDraft?.lineNotes||[]).length?`<ul class="practice-board-notes" aria-label="盘上记注">${(rec.reading?.lineNotes||rec.readingDraft?.lineNotes||[]).map(n=>'<li><button type="button" class="paper-link" data-ui-click="'+esc('focusFreeLine('+Number(n.position)+')')+'">'+esc(n.role+' · '+n.text)+'</button></li>').join('')}</ul>`:''}
    </div>${hexReferenceHTML(chart)}`;
  }
  return `<div class="card">${head}
    <div class="meta">体卦：<b>${esc(chart.ti)}</b>（${esc(chart.tiTrigram)}） ｜ 用卦：<b>${esc(chart.yong)}</b>（${esc(chart.yongTrigram)}） ｜ 动爻：第 ${esc(chart.moving)} 爻</div>
    <div class="hexrow" style="margin-top:10px">${hexCard(chart.ben, '本卦', true)}${hexCard(chart.hu, '互卦')}${hexCard(chart.bian, '变卦')}${hexCard(chart.cuo, '错卦')}${hexCard(chart.zong, '综卦')}</div>
  </div>${hexReferenceHTML(chart)}`;
}
let pickedAnswer = null;
function chartSummary(rec) {
  if(!rec.chart||freeChartIssue(rec))return '';
  let c;try{c=rec.chartKind==='bazi'?baziChartAt(rec):rec.chart;}catch{return '';}
  const chips = [];
  if (rec.chartKind === 'liuyao') {
    chips.push(`<span class="chip blue">${esc(c.ben.name)} → ${esc(c.bian.name)}</span>`);
    chips.push(`<span class="chip">世${esc(c.ben.shi)} 应${esc(c.ben.ying)}</span>`);
    chips.push(`<span class="chip ${c.moving.length ? 'orange' : ''}">动 ${esc(c.moving.join(',') || '静')}</span>`);
  } else if (rec.chartKind === 'meihua') {
    chips.push(`<span class="chip blue">${esc(c.ben.name)}</span>`);
    chips.push(`<span class="chip">体${esc(c.tiTrigram)} 用${esc(c.yongTrigram)}</span>`);
    chips.push(`<span class="chip orange">动${esc(c.moving)}</span>`);
  } else if (rec.chartKind === 'qimen') {
    chips.push(`<span class="chip blue">${esc(c.info.ju)}</span>`);
    chips.push(`<span class="chip">${esc(c.info.fu)}</span>`);
    chips.push(`<span class="chip">${esc(c.info.shi)}</span>`);
    chips.push(`<span class="chip orange">空 ${esc(c.info.kong)}</span>`);
  } else if (rec.chartKind === 'ziwei') {
    chips.push(`<span class="chip blue">${esc(c.fiveElementsClass)}</span>`);
    chips.push(`<span class="chip">命宫 ${esc(c.earthlyBranchOfSoulPalace)} · 身宫 ${esc(c.earthlyBranchOfBodyPalace)}</span>`);
    try {
      const {h}=ziweiViewAt(rec);
      if (h) chips.push(`<span class="chip teal">大限 ${esc(h.decadal.heavenlyStem + h.decadal.earthlyBranch)} · 流年 ${esc(h.yearly.heavenlyStem + h.yearly.earthlyBranch)}</span>`);
    } catch (e) {}
  } else if (rec.chartKind === 'bazi') {
    chips.push(`<span class="chip blue">${esc(c.fourPillars.join(' '))}</span>`);
    chips.push(`<span class="chip">日主 ${esc(c.dayMaster.stem)}</span>`);
    const dy = c.daYun && c.daYun[c.currentDaYun];
    if(dy)chips.push(`<span class="chip teal">大运 ${esc(dy.name)}${dy.startDate?' · '+esc(dy.startDate):''}</span>`);
    else if(c.luckState==='BEFORE_FIRST')chips.push('<span class="chip">尚未起运</span>');
    if(c.flowYear)chips.push(`<span class="chip">流年 ${esc(c.flowYear)}</span>`);
  }
  return `<div class="sticky-summary"><span class="chip purple">${esc(rec.school)}</span>${chips.join('')}</div>`;
}
function getTimingCandidates(ra) {
  if (ra && Array.isArray(ra.timingCandidates) && ra.timingCandidates.length) return ra.timingCandidates;
  if (ra && (ra.timingText || ra.timingWindow)) return [{ text: ra.timingText || '', window: ra.timingWindow || null, primary: true }];
  return [];
}
function timingRowHTML(c, i) {
  return `<div class="timing-row" data-i="${i}">
    <div class="timing-line">
      <input type="text" class="tc-text" placeholder="午月 / 申日 / 卦数 5、2" value="${esc(c.text || '')}">
      <label class="tc-primary"><input type="radio" name="tc-primary" ${c.primary ? 'checked' : ''} data-ui-change="markTimingPrimary(this)"> 主</label>
      <button class="tc-del" data-ui-click="removeTimingCandidate(this)">×</button>
    </div>
    <div class="timing-line">
      <input type="date" class="tc-t0" value="${esc(c.window?.[0] || '')}" aria-label="应期起日"> <span class="muted">至</span> <input type="date" class="tc-t1" value="${esc(c.window?.[1] || '')}" aria-label="应期止日">
    </div>
  </div>`;
}
function timingRowsHTML(ra) {
  const cs = getTimingCandidates(ra);
  return (cs.length ? cs : [{ text: '', window: null, primary: true }]).map(timingRowHTML).join('');
}
function addTimingCandidate() {
  const box = document.getElementById('timing-rows'); if (!box) return;
  const div = document.createElement('div');
  div.className = 'timing-row';
  div.innerHTML = `<div class="timing-line"><input type="text" class="tc-text" placeholder="另一个候选（如 申日 / 卦数 7）"><label class="tc-primary"><input type="radio" name="tc-primary" data-ui-change="markTimingPrimary(this)"> 主</label><button class="tc-del" data-ui-click="removeTimingCandidate(this)">×</button></div><div class="timing-line"><input type="date" class="tc-t0"> <span class="muted">至</span> <input type="date" class="tc-t1"></div>`;
  box.appendChild(div);
}
function removeTimingCandidate(btn) { const row = btn.closest('.timing-row'); if (row) row.remove(); }
function markTimingPrimary(input) {
  const box = document.getElementById('timing-rows'); if (!box) return;
  [...box.querySelectorAll('input[name="tc-primary"]')].forEach((r) => { if (r !== input) r.checked = false; });
}
function collectTimingCandidates(rec, answer) {
  const rows = [...document.querySelectorAll('#timing-rows .timing-row')];
  const out = [];
  for (const row of rows) {
    const text = row.querySelector('.tc-text').value.trim();
    const t0 = row.querySelector('.tc-t0').value;
    const t1 = row.querySelector('.tc-t1').value;
    if (!text && !t0 && !t1) continue;
    if ((t0 && !t1) || (!t0 && t1)) throw new Error('应期窗口需同时填写起止日期');
    if (t0 && t1 && t0 > t1) throw new Error('应期窗口起日不能晚于止日');
    const window=t0&&t1?[t0,t1]:null;
    const issue=['YES','TIMING'].includes(answer)&&freeTimingIssue(rec,window);
    if(issue)throw Error(issue+'。窗口外推测可写在断语里。');
    out.push({ text, window, primary: row.querySelector('input[name="tc-primary"]').checked });
  }
  if (out.length && !out.some((c) => c.primary)) {
    const pick = out.find((c) => c.window) || out[0];
    pick.primary = true;
  }
  return out;
}
let sheetHistoryPushed = false;
let sheetClosing = false;
let afterSheetClose = null;
function openSheet(html, title = '详情') {
  if (sheetClosing) { afterSheetClose = () => openSheet(html, title); return; }
  const replacing = !!document.getElementById('modal');
  if (replacing) closeSheet(true);
  const prev = document.activeElement;
  const wrap = document.createElement('div');
  wrap.id = 'modal';
  wrap.className = 'modal-backdrop';
  wrap.onclick = (e) => { if (e.target === wrap) closeSheet(); };
  wrap.innerHTML = `<div class="modal-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><b>${esc(title)}</b><button data-ui-click="closeSheet()" aria-label="关闭">×</button></div><div class="modal-body">${html}</div></div>`;
  wrap.__prevFocus = prev;
  wrap.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
    if (e.key !== 'Tab') return;
    const focusables = [...wrap.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter((el) => !el.disabled && el.getClientRects().length);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && (document.activeElement === first || !wrap.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  document.body.appendChild(wrap);
  document.body.classList.add('sheet-open');
  try { history[replacing ? 'replaceState' : 'pushState']({ route, parent: route, woxSheet: true }, ''); sheetHistoryPushed = true; } catch (e) { sheetHistoryPushed = false; }
  const first = wrap.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  if (first) first.focus();
}
function closeSheet(fromPop = false) {
  protectedBackupImport=null;
  document.getElementById('home-menu-button')?.setAttribute('aria-expanded','false');
  const m = document.getElementById('modal');
  document.body.classList.remove('sheet-open');
  if (!m) return;
  const prev=m.__prevFocus;m.remove();
  if(prev&&typeof prev.focus==='function'&&document.contains(prev))prev.focus();
  if(fromPop==='replace'){sheetHistoryPushed=false;return;}
  if(!fromPop&&sheetHistoryPushed){
    sheetHistoryPushed=false;sheetClosing=true;
    try{history.back();}catch{sheetClosing=false;}
  }else sheetHistoryPushed=false;
}
window.addEventListener('popstate', (e) => {
  if(sheetClosing){sheetClosing=false;const next=afterSheetClose;afterSheetClose=null;if(next)next();return;}
  flushFreeDraft();
  const page = e.state?.route || {name:'home'};
  if (document.getElementById('modal')) {
    closeSheet(true);
    if (routeKey(route) === routeKey(page)) return;
  }
  if (e.state?.woxSheet) writePageHistory('replaceState', page, e.state.parent);
  try { bank.flushDraft(); } catch (err) {}
  rememberCurrentPage();
  showHistoryPage(page);
});
function showZiweiPalace(id, idx) {
  const rec = id==='WORKBOOK-CHART' && route.name==='workbook' ? workbookChartView : recById(id);
  if (!rec || !rec.chart) return;
  const c = rec.chart; const p = c.palaces[idx]; if (!p) return;
  const {h}=ziweiViewAt(rec);
  const sf = [idx, (idx + 4) % 12, (idx + 8) % 12, (idx + 6) % 12];
  const sfText = sf.map((i) => `${c.palaces[i].name}(${c.palaces[i].earthlyBranch})`).join(' · ');
  const major = (p.majorStars || []).map((s) => `${s.name}${s.mutagen ? `·${s.mutagen}` : ''}${s.brightness ? `(${s.brightness})` : ''}`).join('、') || '空宫';
  const minor = (p.minorStars || []).map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`).join('、') || '—';
  const twelve = [p.changsheng12, p.boshi12, p.jiangqian12, p.suiqian12].filter(Boolean).join(' · ');
  const dyName = h?.decadal?.palaceNames?.[idx] || '—';
  const lnName = h?.yearly?.palaceNames?.[idx] || '—';
  const xnName = h?.age?.palaceNames?.[idx] || '—';
  const mnName = h?.monthly?.palaceNames?.[idx] || '—';
  const dnName = h?.daily?.palaceNames?.[idx] || '—';
  const dyStars = (h?.decadal?.stars?.[idx] || []).map((s) => s.name).join(' ') || '—';
  const lnStars = (h?.yearly?.stars?.[idx] || []).map((s) => s.name).join(' ') || '—';
  const pm = PALACE_MUTAGEN[p.heavenlyStem];
  openSheet(`
    <div class="meta"><b>${esc(p.name)}</b> · ${esc(p.heavenlyStem)}${esc(p.earthlyBranch)}${p.isBodyPalace ? ' · 身宫' : ''}</div>
    <div class="meta">主星：${esc(major)}</div>
    <div class="meta">辅星：${esc(minor)}</div>
    <div class="meta">十二神：${esc(twelve)}</div>
    <div class="meta">大限 ${esc(dyName)} · 流年 ${esc(lnName)} · 小限 ${esc(xnName)}</div>
    <div class="meta">流月 ${esc(mnName)} · 流日 ${esc(dnName)}</div>
    <div class="meta">运星 ${esc(dyStars)} ｜ 流星 ${esc(lnStars)}</div>
    <div class="meta">大限 ${p.decadal?.range ? `${p.decadal.range[0]}–${p.decadal.range[1]} 岁` : '—'} ｜ 小限 ${esc((p.ages || []).join(', ') || '—')}</div>
    <hr class="sep">
    <div class="meta"><b>三方四正</b>：${esc(sfText)}</div>
    ${flightHTML(c,idx,target=>`showZiweiPalace('${id}',${target})`)}
    ${chartNoteControls(rec,p.name+' · '+p.heavenlyStem+p.earthlyBranch+' · 主星 '+major+' · 大限 '+dyName+' / 流年 '+lnName)}
  `);
}
function qimenHints(rec, g, star, gate, tian) {
  const out = [];
  const ge = GATE_EL[gate]; const go = GONG_EL[g];
  if (ge && go) {
    if (KE5[ge] === go) out.push('门迫（门克宫，参考）');
    else if (KE5[go] === ge) out.push('门制（宫克门，参考）');
    else if (SHENG5[ge] === go) out.push('门生宫（参考）');
    else if (SHENG5[go] === ge) out.push('宫生门（参考）');
    else out.push('门宫比和（参考）');
  }
  const tianStems = String(tian || '').split('\n').map((s) => s.trim()).filter(Boolean);
  if (tianStems.some((s) => '乙丙丁'.includes(s)) && ['开门', '休门', '生门'].includes(gate)) out.push('三奇得吉门（参考）');
  const branches = GONG_BRANCHES[g] || [];
  const kong = String(rec.chart.info?.kong || '');
  const ma = ganzhi.dayShenSha(rec.fp.hour.branch, rec.fp.day.stem)['驿马'] || '';
  if (branches.some((b) => kong.includes(b))) out.push('时旬空（参考）');
  if (branches.includes(ma)) out.push('时马（参考）');
  const dayStem = rec.chart.info?.siZhu?.day?.[0];
  const timeStem = rec.chart.info?.siZhu?.time?.[0];
  if (wuBuYuShi(dayStem, timeStem)) out.push('五不遇时（时干克日干，参考）');
  return out;
}
function showQimenPalace(id, g) {
  const rec = recById(id); if (!rec || rec.chartKind !== 'qimen') return;
  const raw = rec.chart.raw;
  const name = { 1: '坎一宫', 2: '坤二宫', 3: '震三宫', 4: '巽四宫', 5: '中五宫', 6: '乾六宫', 7: '兑七宫', 8: '艮八宫', 9: '离九宫' }[g];
  const star = raw.jiuXing[g] || '—'; const gate = raw.baMen[g] || '—'; const god = raw.baShen[g] || '—';
  const tian = raw.tianPan[g] || '—'; const di = raw.diPan[g] || '—'; const an = raw.anGan[g] || '—';
  const hints = qimenHints(rec, g, star, gate, tian);
  openSheet(`
    <div class="meta"><b>${esc(name)}</b> ｜ 八神 ${esc(god)} ｜ 九星 ${esc(star)} ｜ 八门 ${esc(gate)}</div>
    <div class="meta">天盘干：${esc(String(tian).replace(/\n/g, ' / '))} ｜ 地盘干：${esc(String(di).replace(/\n/g, ' / '))} ｜ 暗干：${esc(an)}</div>
    <hr class="sep">
    <div class="meta"><b>本宫提示</b></div>
    <div class="small" style="margin-top:4px">${hints.map((h) => `· ${esc(h)}`).join('<br>')}</div>
    <hr class="sep">${qimenReferenceHTML(rec.chart,g)}
    ${chartNoteControls(rec,name+' · '+star+' / '+gate+' / '+god+' · 天盘 '+tian+' / 地盘 '+di)}
  `);
}
function renderBoard(id) {
  const rec = recById(id); if (!rec || !rec.chart) return topbar('排盘', { name: 'cases' }) + `<div class="screen"><div class="card">尚未排盘。</div></div>`;
  pickedAnswer = rec.readingDraft?.answer || rec.reading?.answer || (['INTERPRET','TIMING'].includes(selfMode(rec))?selfMode(rec):null);
  const scored = isScoredSchool(rec);
  const ra = rec.readingDraft || rec.reading || {};
  const ruleHint = rec.school === '奇门' ? '值符值使 / 门星神 / 天地盘干 / 空马' : rec.school === '紫微' ? '命宫三方四正 / 主星四化 / 大限流年' : rec.school === '八字' ? '日主旺衰 / 十神格局 / 大运流年' : rec.school==='梅花' ? '体用 / 本互变 / 生克与应期' : '用神旺衰 / 世应 / 动变与空破';
  const ph = rec.school === '奇门' ? '例：值符天辅落坤二，值使杜门落巽四；用神宫得三奇，门星神相生……断可成。' : rec.school === '紫微' ? '例：命宫巨门在亥，三方会太阳太阴；化禄入财帛，大限走本命财帛……断可成。' : rec.school === '八字' ? '例：日主丙火生丑月，官杀混杂；大运癸酉，流年丙午……断可成。' : rec.school==='梅花' ? '例：先辨体用，再按本、互、变分别写下生克与事态变化，并说明应期依据。' : '例：用神妻财午火持世，得月建生扶，动化回头生，财有根；应爻兄弟劫财但旬空无力……断可成。';
  const relation=rec.revisionOf;
  const comparisonDate=rec.chartKind==='ziwei'?ziweiViewAt(rec).date:rec.chartKind==='bazi'?(rec.baziViewDate||rec.chart.viewDate):null;
  const changedDate=relation?.targetViewDate&&comparisonDate&&relation.targetViewDate!==comparisonDate;
  const back=relation?.kind==='SUPPLEMENT'?{name:'sealed',id:relation.sourceId}:{name:'cast',id};
  return topbar(relation?.kind==='SUPPLEMENT'?'沿原盘补断':'看盘立断', back) + `
  <div class="screen">
    ${changedDate?'<p class="note">本盘查盘日 '+esc(comparisonDate)+'，与原断 '+esc(relation.targetViewDate)+' 不同。合参时请分辨观察时段。</p>':''}
    ${chartPresetLink()}
    ${boardHTML(rec)}
    ${chartSummary(rec)}
    ${rec.knownAtAsk||rec.followUpsAtCast?.length?`<details class="audit card" data-reading-context><summary>起盘时所知</summary><div class="body">
      ${rec.knownAtAsk?'<p class="open-preserve">'+esc(rec.knownAtAsk)+'</p>':''}
      ${(rec.followUpsAtCast||[]).map(fact=>followUpFactHTML(fact)).join('')}
    </div></details>`:''}
    <div class="card">
      <h2>你的断语</h2>
      <details class="reading-question" data-reading-question><summary>核对完整题意</summary><p class="qtext">${esc(rec.questionText)}</p>
        ${rec.questionSnapshot?.originalQuestion&&rec.questionSnapshot.originalQuestion!==rec.questionText?'<p class="small muted">来问原话 · '+esc(rec.questionSnapshot.originalQuestion)+'</p>':''}</details>
      ${rec.windowEnd?`<p class="small reading-deadline">结果期限：<b>${esc(rec.windowEnd.includes('T')?civilStamp(rec.windowEnd)+'（东八区）':rec.windowEnd)}</b></p>`:''}
      <div class="desc">看着盘下断。先写断语（${ruleHint}），再从中提取成败与应期。没有把握可暂不断，同样记录在案。${scored || rec.recordScope === 'OPEN_CASE' ? '' : '<br>本题保留原断，暂不计入原法评测。'}</div>
      ${rec.questionSnapshot?.criterion?'<p class="note">验案条件：'+esc(rec.questionSnapshot.criterion)+'</p>':''}
      ${rec.questionSnapshot?.originalQuestion&&rec.questionSnapshot.originalQuestion!==rec.questionText?'<details class="audit"><summary>原始问法</summary><p>'+esc(rec.questionSnapshot.originalQuestion)+'</p></details>':''}
      ${currentNatalBirth(rec)&&rec.draft?.birthTimeAssumption?'<p class="note">当前使用候选出生时辰：'+esc(rec.draft.birthTimeAssumption.time)+'。真实出生时间尚未确认。</p>':''}
      ${reasoningGuideHTML(rec)}
      <label class="f">断语（本门规则，自由叙述）</label>
      <textarea id="reading-text" placeholder="${esc(ph)}">${esc(ra.text || '')}</textarea>
      <div class="row" style="margin-top:6px"><button class="act ghost" style="width:auto;margin-top:0;padding:8px 14px" data-ui-click="startVoice('reading-text')">🎤 语音输入</button><span class="small muted">浏览器语音识别；敏感内容请勿口述</span></div>
      <label class="f">本题判断</label>
      <div class="seg" id="seg-answer">
        ${readingOptions(rec).concat([{value:'ABSTAIN',label:'暂不断'}]).map(o=>`<button data-v="${o.value}" class="${pickedAnswer===o.value?'on':''}" data-ui-click="pickAnswer(this)">${esc(o.label)}</button>`).join('')}
      </div>
      <div ${isSelfReviewOnly(rec)?'hidden':''}><label class="f">应期候选（干支 / 卦数；可多个，选一个「主」）</label>
      <div id="timing-rows">${timingRowsHTML(ra)}</div>
      <button class="act ghost" data-ui-click="addTimingCandidate()">+ 加一候选</button>
      <div class="small muted" style="margin-top:6px">每个候选可选填计分窗口；主候选用于应期主判，其余作候选命中参考。不填窗口 → 只留叙述、不判。</div></div>
      <button class="act primary" id="seal-btn" data-ui-click="sealReading('${id}')">${isSelfReviewOnly(rec)?'保存原断，留待回访':'保存原断，留待验案'}</button>
      <div class="small muted" style="margin-top:8px">本机保留盘面、原断与保存时间；修订另存，不覆盖原断。</div>
    </div>
  </div>` + tabbar('home');
}
function pickAnswer(btn) {
  pickedAnswer = btn.dataset.v;
  document.querySelectorAll('#seg-answer button').forEach((b) => b.className = '');
  btn.className = 'on';
  flushFreeDraft();
}
async function sealReading(id) {
  const rec = recById(id);
  if (!rec || rec.status !== 'reading' || rec.sealedAtUtc || sealingIds.has(id)) return;
  const issue=rec.chart?freeChartIssue(rec):'缺少盘面';
  if(issue){toast(issue+'，请重新起盘');return;}
  flushFreeDraft();
  const text = document.getElementById('reading-text')?.value.trim() || '';
  const answer = pickedAnswer;
  const options = readingOptions(rec).map(o=>o.value);
  if (![...options,'ABSTAIN'].includes(answer)) { toast('先选判断，或暂不断'); return; }
  if (answer !== 'ABSTAIN' && !text) { toast('请写下本门依据'); return; }
  let timingCandidates;
  try { timingCandidates = collectTimingCandidates(rec,answer); } catch(e) { toast(e.message); return; }
  const primary = timingCandidates.find(c=>c.primary) || timingCandidates[0] || null;
  if(selfMode(rec)==='TIMING'&&answer!=='ABSTAIN'&&!primary?.window){toast('应期判断需要一个完整的主时间窗口');return;}
  const reading = {text,answer,...(selfMode(rec)==='COMPARE'?{choice:answer}:{}),timingText:primary?.text||'',timingWindow:primary?.window||null,timingCandidates};
  for(const key of ['lineNotes','chartNotes','evidenceSteps'])if(rec.readingDraft?.[key])reading[key]=structuredClone(rec.readingDraft[key]);
  if(currentNatalBirth(rec)&&rec.draft?.birthTimeAssumption)reading.birthTimeAssumption=structuredClone(rec.draft.birthTimeAssumption);
  if(rec.revisionOf)reading.relation=structuredClone(rec.revisionOf);
  sealingIds.add(id);
  try {
    const before=structuredClone(rec);
    const view=rec.chartKind==='ziwei'?ziweiViewAt(rec):null;
    const chart=rec.chartKind==='bazi'?baziChartAt(rec):rec.chart;
    if(rec.chartKind==='ziwei'&&!view?.h)throw Error('当前查盘日无法排出运限，请先核对日期');
    const original=JSON.parse(JSON.stringify({...rec,chart,reading,sealedAtUtc:new Date().toISOString(),
      sealedViewDate:view?.date||chart.viewDate||rec.baziViewDate||rec.draft?.targetViewDate||null,
      ...(view?.h?{ziweiAtSeal:view.h}:{})}));
    const eligibility=rec.recordScope==='OPEN_CASE'?prospective.sealEligibility(rec,original.sealedAtUtc):{};
    if(original.methodSource)original.methodSource={...original.methodSource,actual:freeMethodActual(original)};
    Object.assign(original,eligibility);
    const seal=await sealFreeOriginal(original);
    if(rec!==recById(id)||rec.sealedAtUtc||rec.status!=='reading')return;
    if(!sameJson(rec,before))throw Error('本问资料已修改，请核对后重新封存');
    if(rec.recordScope==='OPEN_CASE'&&!sameJson(eligibility,prospective.sealEligibility(rec,original.sealedAtUtc)))throw Error('参阅状态已变，请重新核对后封存');
    const result = commitState(S,save,()=>{
      Object.assign(rec,seal,eligibility,{reading:original.reading,chart:original.chart,methodSource:original.methodSource,sealedAtUtc:original.sealedAtUtc,
        sealedViewDate:original.sealedViewDate,ziweiAtSeal:original.ziweiAtSeal,status:rec.kind==='blind'?'ready':isSelfReviewOnly(rec)?'archived':'waiting'});
      delete rec.readingDraft;
    });
    if (!result.ok) { toast(result.error); return; }
    pickedAnswer = null;
    countUsage('seal_original');
    if (rec.recordScope === 'OPEN_CASE') prospective.afterSeal(rec);
    else if(route.id===id)go({name:'sealed',id});
  } catch(e) { toast(e.message); }
  finally { sealingIds.delete(id); }
}
function answerLabel(a) { return a === 'ABSTAIN' ? '暂不断' : a === 'YES' ? '是' : a === 'NO' ? '否' : ({EARLY:'11月10日介入',LATER:'11月17日介入',CASH:'暂不介入'}[a] || a); }
function chartLabel(rec) {
  if (!rec.chart) return '未排盘';
  if (freeChartIssue(rec)) return '原盘待核';
  if (rec.chartKind === 'liuyao' || rec.chartKind === 'meihua') return rec.chart.ben?.name || '—';
  if (rec.chartKind === 'qimen') return rec.chart.info?.ju || '奇门盘';
  if (rec.chartKind === 'ziwei') return `${rec.chart.fiveElementsClass || '紫微'}·${rec.chart.earthlyBranchOfSoulPalace || ''}命`;
  if (rec.chartKind === 'bazi') return `${rec.chart.fourPillars?.[2] || '—'}日 · ${rec.chart.dayMaster?.stem || ''}`;
  return '—';
}
function reviewRoute(rec) {
  if (rec.recordScope==='OPEN_CASE') return {name:'openrecord',id:rec.id,returnTo:{name:'cases'}};
  return {name:isSelfReviewOnly(rec)?'sealed':rec.status==='done'?'detail':'settle',id:rec.id};
}
function reviewLink(rec) {
  return publicEntryLink(location.href,{review:rec.id,reviewSeal:String(rec.sealHash||'').slice(0,20)});
}
function followUpDayFor(rec) {
  return calendarDate(rec.followUpDay) || (rec.recordScope==='OPEN_CASE'
    ? civilStamp(rec.questionSnapshot?.endAtUtc).slice(0,10)
    : calendarDate(rec.windowEnd?.slice(0,10)));
}
function freeOriginalHTML(rec) {
  if(!rec.chart)return '';
  const title=rec.reading?.lineNotes?.length?'回看原盘与盘注':'回看原盘';
  return '<details class="card audit" data-free-original><summary>'+title+'</summary><div class="body">'+
    boardHTML(rec)+reasoningGuideHTML(rec,true)+(rec.reading?.birthTimeAssumption?'<p class="note">出生时辰为候选假设：'+esc(rec.reading.birthTimeAssumption.time)+'</p>':'')+natalMetadataHTML(rec)+'</div></details>';
}
function followUpFactHTML(fact) {
  if(typeof fact==='string')return '<p class="open-preserve">'+esc(fact)+'</p>';
  if(!fact?.text)return '';
  let source=null;
  try{const url=new URL(fact.source);if(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password)source=url.href;}catch{}
  return '<p class="open-preserve">'+esc(fact.text)+'</p><p class="small muted">'+esc(civilStamp(fact.atUtc)||'记录时间未详')+
    (source?' · <a href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">查看来源</a>':'')+'</p>';
}
function followUpHTML(rec) {
  if (rec.kind!=='real' || !rec.sealedAtUtc) return '';
  const draft=rec.followUpDraft;
  const day=draft?.day ?? followUpDayFor(rec);
  const timeline=followUpTimeline(S.records,rec,S.openResolutions||[]);
  const action=(name)=>esc(name+'('+JSON.stringify(rec.id)+')');
  const label=answer=>rec.questionSnapshot?.options?.find(o=>o.value===answer)?.label ||
    (rec.questionSnapshot?.selfMode?selfReadingLabel({...rec,reading:{...rec.reading,answer,choice:answer}}):rec.recordScope!=='OPEN_CASE'?({YES:'成',NO:'不成'}[answer]||answerLabel(answer)):answerLabel(answer));
  return `<details class="card audit follow-up" data-follow-up="${esc(rec.id)}"${draft?' open':''}><summary>回访与原断</summary><div class="body">
    <ol class="follow-up-timeline">${timeline.map(item=>`<li><small><time datetime="${esc(item.at)}">${esc(civilStamp(item.at)||'日期未录')}</time></small>
      ${item.kind==='original'?'<button type="button" class="paper-link" data-ui-click="'+esc('go('+JSON.stringify({
        name:rec.recordScope==='OPEN_CASE'?'openrecord':S.records.find(r=>r.id===item.id)?.status==='done'?'detail':'sealed',id:item.id,
      })+')')+'">'+esc(item.title)+'</button>':'<b>'+esc(item.title)+'</b>'}
      ${item.answer?'<p data-timeline-answer>'+esc(item.relation==='SUPPLEMENT'&&item.previousAnswer&&item.previousAnswer!==item.answer
        ? '补断 · '+label(item.previousAnswer)+' → '+label(item.answer) : '判断 · '+label(item.answer))+'</p>':''}
      ${item.kind==='original'&&(item.known || item.basis || item.updates?.length)?`<details><summary>当时所据</summary>
        ${item.known?'<p class="open-preserve">已知事实 · '+esc(item.known)+'</p>':''}
        ${item.updates?.map(fact=>followUpFactHTML(fact)).join('')||''}
        ${item.basis?'<p class="open-preserve">原断依据 · '+esc(item.basis)+'</p>':''}</details>`:''}
      ${item.text?'<p>'+esc(item.text)+'</p>':''}
      ${(item.sources||[]).filter(url=>typeof url==='string'&&/^https?:\/\//.test(url)).map((url,i)=>
        '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">核验来源 '+(i+1)+'</a>').join(' · ')}</li>`).join('')}</ol>
    <label class="f" for="follow-up-note">本次进展（选填）</label><textarea id="follow-up-note" maxlength="800">${esc(draft?.text||'')}</textarea>
    <details class="audit"${draft?.source?' open':''}><summary>附上来源（选填）</summary><div class="body">
      <label class="f" for="follow-up-source">来源网址</label><input id="follow-up-source" type="url" maxlength="2048" value="${esc(draft?.source||'')}" placeholder="https://"></div></details>
    <button type="button" class="act ghost" data-follow-up-save data-ui-click="${action('saveFollowUp')}">保存回访小记</button>
    ${(day || followUpDayFor(rec))?`<label class="f" for="follow-up-day">回访日期</label><input type="date" id="follow-up-day" value="${esc(day)}">
    <button type="button" class="act ghost" data-follow-up-calendar data-ui-click="${action('downloadFollowUp')}">加入日历</button>`:''}
    </div></details>`;
}
function flushFollowUpDraft() {
  const panel=document.querySelector('[data-follow-up]');
  const rec=panel&&recById(panel.dataset.followUp);
  if(!rec?.sealedAtUtc)return;
  const draft={text:panel.querySelector('#follow-up-note').value,
    source:panel.querySelector('#follow-up-source').value,
    day:panel.querySelector('#follow-up-day')?.value ?? ''};
  const hasDraft=draft.text||draft.source||draft.day!==(followUpDayFor(rec)||'');
  if(hasDraft && sameJson(draft,rec.followUpDraft) || !hasDraft && !rec.followUpDraft)return;
  if(hasDraft)rec.followUpDraft=draft;
  else delete rec.followUpDraft;
  save();
}
function saveFollowUp(id) {
  const rec=recById(id);
  const text=document.getElementById('follow-up-note')?.value.trim().slice(0,800);
  if (!rec?.sealedAtUtc || rec.kind!=='real' || !text) { toast('先写下本次进展'); return; }
  const day=calendarDate(document.getElementById('follow-up-day')?.value);
  const source=document.getElementById('follow-up-source')?.value.trim();
  if (source) {
    try {
      if (!['http:','https:'].includes(new URL(source).protocol) || source.length>2048) throw Error();
    } catch { toast('请输入有效的来源网址'); return; }
  }
  const result=commitState(S,save,()=>{
    rec.followUps=[...(rec.followUps||[]),{text,atUtc:new Date().toISOString(),...(source?{source}:{})}];
    if (day) rec.followUpDay=day;
    delete rec.followUpDraft;
  });
  if (!result.ok) { toast(result.error); return; }
  render();
  const panel=document.querySelector('[data-follow-up]');
  if (panel) panel.open=true;
  toast('回访小记已保存');
}
function latestCasePublicNote(rec){
  const key=publicNoteKey(rec),notes=key&&S.bankMeta?.publicNotes?.[key];
  return Array.isArray(notes)?notes.map(publicExplanation).filter(Boolean).filter(n=>Date.parse(n.atUtc)>=Date.parse(rec.sealedAtUtc)).at(-1):null;
}
function saveCasePublicNote(id){
  const rec=resolvedFreeRecord(id),key=publicNoteKey(rec);if(!rec?.sealedAtUtc||!key)return;
  const text=document.getElementById('case-public-explanation')?.value.trim().slice(0,1800);
  if(!text){toast('填写公开说明后再保存；分享时可不附说明');return;}
  if(text===latestCasePublicNote(rec)?.text){toast('说明已保存');return;}
  const notes=S.bankMeta?.publicNotes?.[key]||[];
  if(notes.length>=200){toast('本案已保存 200 次追加说明，请先整理备份');return;}
  const result=commitState(S,save,()=>{S.bankMeta??={};S.bankMeta.publicNotes??={};S.bankMeta.publicNotes[key]=[...notes,{text,atUtc:new Date().toISOString(),phase:'POST_SEAL'}];});
  if(!result.ok){toast(result.error);return;}
  previewCaseSlip(id);toast('追加说明已另存，原断保持不变');
}
window.saveCasePublicNote=saveCasePublicNote;
function openCaseSlip(id) {
  const rec=resolvedFreeRecord(id);
  if(!rec?.sealedAtUtc||!rec.reading||rec.recordScope)return;
  const action=name=>esc(name+'('+JSON.stringify(id)+')');
  const birth=rec.baziBirth||rec.ziweiBirth;
  const checkbox=(key,label)=>'<label class="preset-check"><input type="checkbox" id="case-slip-'+key+
    '" data-ui-change="'+action('previewCaseSlip')+'"> '+label+'</label>';
  openSheet('<label class="f" for="case-slip-question">交付用题意</label><textarea id="case-slip-question" maxlength="4000" data-ui-input="'+
    action('previewCaseSlip')+'">'+esc(rec.questionText)+'</textarea>'+
    '<p class="small muted">可删减题意或使用代称。原断仍保存在案内。</p>'+
    '<label class="f" for="case-slip-author">署名或代称（选填）</label><input type="text" id="case-slip-author" maxlength="80" data-ui-input="'+action('previewCaseSlip')+'">'+
    checkbox('basis','附原断依据')+checkbox('timing','附应期')+(rec.chart&&!freeChartIssue(rec)?checkbox('chart','附原盘（含盘面所需信息）'):'')+
    (birth?checkbox('birth','附出生资料'):'')+(rec.reading.lineNotes?.length||rec.reading.chartNotes?.length?checkbox('notes','附盘注'):'')+
    (rec.followUps?.length||rec.followUpsAtCast?.length?checkbox('progress','附回访记录'):'')+
    (rec.methodSource?checkbox('method','附用法与来源')+checkbox('credit','附方法致谢')+checkbox('lineage','附自留师承'):'')+
    '<details class="audit"><summary>另写公开说明</summary><div class="body"><p class="small muted">追加说明单独记时，原断依据保持原样。</p><label class="f" for="case-public-explanation">公开说明</label><textarea id="case-public-explanation" maxlength="1800">'+esc(latestCasePublicNote(rec)?.text||'')+'</textarea><button type="button" class="chip" data-ui-click="'+action('saveCasePublicNote')+'">保存追加说明</button></div></details>'+
    checkbox('explanation','附已保存的公开说明')+
    '<div id="case-slip-preview" class="card" data-case-slip-preview></div>'+
    '<button type="button" class="act primary" data-ui-click="'+action('printCaseSlip')+'">打印或存为 PDF</button>'+
    '<button type="button" class="act ghost" data-ui-click="'+action('downloadCaseSlip')+'">下载文字案笺</button>','单案案笺');
  previewCaseSlip(id);
}
function slipPlate(rec){
  const container=document.createElement('template');
  const view={...rec,questionText:'',methodLabel:rec.school,tossRecord:null,reading:null,readingDraft:null,
    ziweiViewDate:rec.sealedViewDate||rec.ziweiViewDate};
  container.innerHTML=boardHTML(view);
  const plate=container.content.querySelector('.card');
  if(!plate)return '<p>原盘暂不可读取。</p>';
  for(const el of plate.querySelectorAll('.meta,details,button,input,textarea,select,a,script,iframe,link,.chart-date-steps'))el.remove();
  for(const el of [plate,...plate.querySelectorAll('*')]){
    for(const name of el.getAttributeNames())if(name.startsWith('data-')||name.startsWith('on')||['id','role','tabindex'].includes(name))el.removeAttribute(name);
  }
  return plate.outerHTML;
}
function previewCaseSlip(id) {
  const preview=document.getElementById('case-slip-preview'),rec=resolvedFreeRecord(id);
  if(!preview||!rec?.sealedAtUtc||!rec.reading)return;
  const value=key=>document.getElementById('case-slip-'+key)?.value.trim()||'';
  const checked=key=>!!document.getElementById('case-slip-'+key)?.checked;
  const row=(label,text)=>text?'<p><b>'+label+'</b> · '+esc(text)+'</p>':'';
  const birth=rec.baziBirth||rec.ziweiBirth;
  const answer=rec.questionSnapshot?.selfMode?selfReadingLabel(rec):({YES:'成',NO:'不成'})[rec.reading.answer]||answerLabel(rec.reading.answer);
  const source=rec.kind==='blind'?publicSourceLink(rec.caseData?.sourceRef):null;
  const sharedMethod=publicMethodSnapshot(rec.methodSource,{method:checked('method'),credit:checked('credit'),lineage:checked('lineage')}),publicNote=latestCasePublicNote(rec);
  const notes=[...(rec.reading.lineNotes||[]),...(rec.reading.chartNotes||[])].map(n=>row('盘注',[n.fact,n.role,n.text].filter(Boolean).join(' · '))).join('');
  const facts=[...(rec.followUpsAtCast||[]),...(rec.followUps||[])];
  preview.innerHTML='<article class="print-slip"><h1>云笈万象 · 案笺</h1>'+
    row('本问',value('question'))+row('判断',answer)+row('结果期限',rec.windowEnd)+
    row('方法',rec.school)+row('原断时间',civilStamp(rec.sealedAtUtc)+'（东八区）')+row('署名',value('author'))+
    (checked('basis')?row('原断依据',rec.reading.text)+GUIDE_FIELDS.map(([key,label])=>row(label,rec.reading.evidenceSteps?.[key])).join(''):'')+
    (checked('timing')?getTimingCandidates(rec.reading).map(c=>row(c.primary?'主应期':'应期候选',[c.text,c.window?.join(' 至 ')].filter(Boolean).join(' · '))).join(''):'')+
    (sharedMethod?methodSourceHTML(sharedMethod,esc,{expanded:true}):'')+
    (checked('explanation')&&publicNote?row('公开追加说明',publicNote.text)+row('追加于',civilStamp(publicNote.atUtc)+'（东八区，封存后）'):'')+
    (rec.reading.birthTimeAssumption?row('时辰状态','本案采用候选时辰假设，真实时辰待核实'):'')+
    (checked('chart')?row('原盘',chartLabel(rec))+slipPlate(rec):'')+
    (checked('birth')&&birth?row('出生资料',[birth.date,birth.time,birth.gender,birth.timeZone,
      Number.isFinite(birth.utcOffsetMinutes)?utcOffsetLabel(birth.utcOffsetMinutes):null,
      birth.longitude!=null?'经度 '+birth.longitude:null].filter(Boolean).join(' · ')):'')+
    (checked('notes')?notes:'')+
    (checked('progress')?facts.map(fact=>{
      if(typeof fact==='string')return row('回访',fact);
      const u=publicSourceLink(fact?.source);
      return row('回访',[civilStamp(fact?.atUtc),fact?.text].filter(Boolean).join(' · '))+
        (fact?.source?(u?'<p>回访出处 · <a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(u)+'</a></p>':row('回访出处','来源链接未附：请回原案核对访问凭据或链接格式')):'');
    }).join(''):'')+
    (source?'<p>出处 · <a href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">原始资料</a></p>':row('案卷来源',rec.kind==='blind'?(rec.caseData?.sourceRef?'题库原案 · 出处链接未附，请回原案核对访问凭据或链接格式':'题库原案'):'自录问事'))+
    row('应用版本',APP_VERSION)+'</article>';
}
function downloadCaseSlip(id){
  previewCaseSlip(id);
  const article=document.querySelector('#case-slip-preview .print-slip');
  if(article)downloadFile('云笈万象-本案案笺.txt',article.innerText,'text/plain;charset=utf-8');
}
function printCaseSlip(id) {
  previewCaseSlip(id);
  printSlipArticle(document.querySelector('#case-slip-preview .print-slip'));
}
function printSlipArticle(article) {
  if(!article)return;
  let sharedStyles='';
  for(const sheet of document.styleSheets){try{sharedStyles+=Array.from(sheet.cssRules,r=>r.cssText).join('\n');}catch{}}
  const printable=article.cloneNode(true);for(const d of printable.querySelectorAll('details'))d.open=true;
  const styles=sharedStyles+'\nhtml,body{height:auto!important;min-height:0!important;background:#fff!important}'+
'body{margin:24px auto;padding:0 20px;max-width:760px;color:#27231d;font:16px/1.55 system-ui,sans-serif}'+
    'h1{font-size:22px}p{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#523521}table{border-collapse:collapse;width:100%}'+
    'td,th{padding:5px;border:1px solid #bdb2a4;vertical-align:top}'+
    '.qm-grid{display:grid;grid-template-columns:repeat(3,1fr)}.zw-grid{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,auto)}'+
    '.qm-cell,.zw-cell,.hexcard{border:1px solid #bdb2a4;padding:6px;min-width:0}.hexrow{display:flex;gap:6px}.hexcard{flex:1}'+
    '.yao-bars,.yin{display:flex;gap:3px}.bar{display:inline-block;height:4px;background:#222;width:26px}.yin .bar{width:11px}'+
    '.qm-grid,.zw-grid,table,.print-slip>.card{break-inside:avoid}.zw-scroll,.zw-track,.bz-track{overflow:visible}.zw-track,.bz-track{flex-wrap:wrap}.zw-track-item,.bz-track-item{flex:0 0 calc(20% - 4px);min-width:0}';
  const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="referrer" content="no-referrer">'+
    '<title>云笈万象 · 案笺</title><style>'+styles+'</style><body>'+printable.outerHTML+'</body></html>';
  const page=window.open('about:blank','_blank');
  if(!page){
    if(downloadFile('云笈万象-案笺.html',html,'text/html;charset=utf-8'))toast('案笺已下载，打开后可打印');
    return;
  }
  page.opener=null;
  const doc=page.document;
  doc.title='云笈万象 · 案笺';
  doc.documentElement.lang='zh-CN';
  const style=doc.createElement('style');style.textContent=styles;doc.head.append(style);
  const referrer=doc.createElement('meta');referrer.name='referrer';referrer.content='no-referrer';doc.head.append(referrer);
  doc.body.replaceChildren(doc.importNode(printable,true));
  page.focus();page.print();
}
function downloadFollowUp(id) {
  const rec=recById(id),day=calendarDate(document.getElementById('follow-up-day')?.value);
  if (!rec?.sealedAtUtc || rec.kind!=='real' || !day) { toast('先选择有效回访日期'); return; }
  try {
    const event=calendarEvent({id:rec.sealHash||id,day,url:reviewLink(rec)});
    const result=commitState(S,save,()=>{
      rec.followUpDay=day;
      if(rec.followUpDraft && !rec.followUpDraft.text && !rec.followUpDraft.source)delete rec.followUpDraft;
    });
    if (!result.ok) { toast(result.error); return; }
    downloadFile('云笈万象-回访-'+day+'.ics',event,'text/calendar;charset=utf-8');
    toast('用日历应用打开下载的文件');
  } catch (error) { toast(error.message); }
}
function renderSealed(id) {
  const rec = recById(id); if (!rec) return missingPage();
  const blind = rec.kind === 'blind';
  const hexName = chartLabel(rec);
  return topbar('已封存', { name: 'cases' }) + `
  <div class="screen">
    <div class="verdict neutral">断语已封存 · 不可修改</div>
    <div class="card">
      <div class="spread"><h2>${esc(rec.school)} · ${esc(hexName)}</h2><span class="chip ${blind ? 'blue' : 'orange'}">${blind ? '待揭晓' : isSelfReviewOnly(rec)?'已归档 · 待回访':'待应期'}</span></div>
      <p class="qtext" style="margin-top:6px">${esc(rec.questionText)}</p>${questionContractHTML(rec)}
      <hr class="sep">
      <div class="small">你的断语：<b>${esc(readingLabel(rec))}</b>${isScoredSchool(rec) || rec.recordScope === 'OPEN_CASE' ? '' : ' <span class="chip orange">研习</span>'}</div>
      ${rec.reading.text ? `<div class="small muted" style="margin-top:4px">断语：${esc(rec.reading.text)}</div>` : ''}
      ${(() => { const cs = getTimingCandidates(rec.reading); return cs.length ? `<div class="small muted" style="margin-top:4px">应期候选：${cs.map((c) => `${c.primary ? '主·' : ''}${esc(c.text || '—')}${c.window ? `[${c.window[0]}~${c.window[1]}]` : ''}`).join(' ｜ ')}</div>` : ''; })()}
      <details><summary>保存信息</summary><div class="sealbox">保存时间 ${esc(rec.sealedAtUtc)}<br>${esc(rec.sealHash)}<br>${esc(rec.chartHash)}<br>${esc(sealScopeLabel(rec))}</div></details>
    </div>
    ${freeOriginalHTML(rec)}
    ${followUpHTML(rec)}
    ${practitionerActions(rec)}
    ${blind ? `<button class="act primary" data-ui-click="go({name:'reveal',id:'${id}'})">揭晓真实结局 · 验课复盘</button>` : `
    <div class="note">${isSelfReviewOnly(rec)?'按原有选择和条件追加回访，比较与解读不计成败准确率。':'结果成熟后回填结局，也可先留下回访小记。'}</div>
    ${isSelfReviewOnly(rec)?'':`<button class="act ghost" data-ui-click="go({name:'settle',id:'${id}'})">回填真实结局</button>`}
    <button class="act ghost" data-ui-click="go({name:'cases'})">回到卦例本</button>`}
    <button class="act ghost" data-ui-click="siblingCast('${id}')">同题续断</button>
    <button type="button" class="paper-link" data-ui-click="openCaseSlip('${id}')">导出案笺</button>
  </div>` + tabbar('cases');
}

// ——————————————— 判据 ———————————————
function judge(rec) {
  if(selfMode(rec)!=='EVENT')return {cls:'na',label:selfMode(rec)==='TIMING'?'单独核对应期 · 不计成败分':'研习回访 · 不计成败分',transition:'SELF_REVIEW'};
  if (rec.settlementConflict) return {cls:'na',label:'同题结局冲突 · 待核',transition:'DISPUTED'};
  if (rec.chart&&freeChartIssue(rec)) return {cls:'na',label:'原盘待核 · 不计分',transition:'INVALID_CHART'};
  if (!isScoredSchool(rec)) return { cls: 'na', label: '不计分 · 本门无注册原法', transition: 'NOT_ELIGIBLE' };
  const a=rec.reading.answer, truth=rec.truth;
  const review=freeSettlementReview(rec);
  if(review)return {cls:'na',label:review.label,transition:'EVENT_DATE_REVIEW'};
  if (a === 'ABSTAIN') return { cls: 'neutral', label: '弃权 · 计入分母，按未答', transition: 'KEEP_ABSTAIN' };
  if (!truth || truth === 'UNRESOLVED') return { cls: 'na', label: '结局未决 · 保留不折叠', transition: 'UNRESOLVED' };
  if (a === truth) return { cls: 'good', label: '断对了', transition: 'KEEP_CORRECT' };
  return { cls: 'bad', label: '断错了', transition: 'KEEP_WRONG' };
}
function timingJudge(rec) {
  const cs = getTimingCandidates(rec.reading || {});
  if (!cs.length || !rec.truthDate || rec.truth!=='YES' || !['YES','TIMING'].includes(rec.reading?.answer) || freeSettlementReview(rec)) return null;
  const d=calendarDate(rec.truthDate)||civilStamp(rec.truthDate).slice(0,10);
  const results = cs.map((c) => ({ ...c, hit: c.window&&!freeTimingIssue(rec,c.window) ? (d >= c.window[0] && d <= c.window[1]) : null }));
  const primary = results.find((c) => c.primary) || results.find((c) => c.window) || results[0];
  const primaryHit = primary ? primary.hit : null;
  const anyHit = results.some((c) => c.hit === true);
  const text = primary && primary.window && primaryHit!==null
    ? (primaryHit ? `主应期命中：真实发生 ${d} 落在窗口内` : `主应期未中：真实发生 ${d}，窗口 ${primary.window[0]}~${primary.window[1]}`)
    : '主应期窗口待核或未填写';
  return { results, primary, primaryHit, anyHit, text };
}

// ——————————————— 揭晓（盲练）———————————————
function renderReveal(id) {
  const rec = recById(id); if (!rec) return missingPage();
  const c = rec.caseData || findCase(rec.caseId);
  if (rec.status === 'ready') {
    if (!c) { toast('案卷数据缺失，无法揭晓'); return detailBody(rec, '验课复盘', true); }
    rec.status = 'done'; rec.truth = c.answer; rec.truthDate = c.outcomeAtUtc; rec.truthSource = { type: c.sourceType, ref: c.sourceRef }; if(save())countUsage('reveal_result');
  }
  return detailBody(rec, '验课复盘', true);
}

// ——————————————— 卦例本 ———————————————
function downloadJson(name, obj) {
  return downloadFile(name,JSON.stringify(obj,null,2),'application/json');
}
function downloadFile(name, text, type) {
  try {
    const blob = new Blob([text], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  } catch (e) { toast('导出失败：' + e.message); return false; }
}
let activeFileImport=null;
let fileImportEpoch=0;
function cancelFileImport(){fileImportEpoch++;activeFileImport?.abort();activeFileImport=null;}
async function readJsonFile(input){
  cancelFileImport();const controller=new AbortController();activeFileImport=controller;
  const initialRoute=route;
  try{
    const value=await readJsonImport(input.files?.[0],{signal:controller.signal});
    if(controller.signal.aborted||route!==initialRoute)throw Error('页面已切换，未导入');
    return value;
  }finally{if(activeFileImport===controller)activeFileImport=null;}
}

function normalizeImportedCase(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const caseId = String(raw.caseId || '').trim();
  const questionText = String(raw.questionText || '').trim();
  const answer = raw.answer === 'YES' || raw.answer === 'NO' ? raw.answer : null;
  if (!caseId || caseId.length>160 || /[<>\"'\\\x00-\x1f]/.test(caseId) || !questionText || questionText.length>4000 || !answer) return null;
  return {
    caseId, questionText,
    questionType: String(raw.questionType || 'PERSONAL_PLANNED_PURSUIT'),
    askedAtUtc: raw.askedAtUtc || null,
    windowEnd: raw.windowEnd || null,
    answer,
    outcomeAtUtc: raw.outcomeAtUtc || null,
    sourceType: String(raw.sourceType || 'SELF_REPORTED'),
    sourceRef: String(raw.sourceRef || '（导入时未填来源）'),
    origin: 'imported',
  };
}
async function importCasesFile(input) {
  try {
    const data = await readJsonFile(input);
    const arr = Array.isArray(data) ? data : data.cases;
    if (!Array.isArray(arr)||arr.length>5000) throw new Error('需要不超过 5000 条的 cases 数组');
    const incoming=[];
    const dateIssues=[];
    const existing = new Set(allCases().map((c) => c.caseId));
    let added = 0, skipped = 0;
    for (const raw of arr) {
      const c = normalizeImportedCase(raw);
      if (!c || existing.has(c.caseId)) { skipped++; continue; }
      const issue=caseDatesIssue(c);
      if(issue){dateIssues.push(c.caseId+'：'+issue);skipped++;continue;}
      incoming.push(c); existing.add(c.caseId); added++;
    }
    const result=commitState(S,save,()=>{S.importedCases=[...(S.importedCases||[]),...incoming];});
    if(!result.ok)throw Error(result.error);
    toast(`导入 ${added} 条，跳过 ${skipped} 条`); render();
    if(dateIssues.length)openSheet('<p>以下日期待核：</p><ul>'+dateIssues.slice(0,12).map(i=>'<li>'+esc(i)+'</li>').join('')+
      '</ul>'+(dateIssues.length>12?'<p>另有 '+(dateIssues.length-12)+' 条日期待核。</p>':''),'导入结果');
  } catch (e) { toast('导入失败：' + e.message); }
  finally { input.value = ''; }
}
function downloadCaseTemplate() {
  downloadJson('云笈万象-案卷模板.json', {
    cases: [{
      caseId: 'IMPORT-EXAMPLE-001',
      questionType: 'PERSONAL_PLANNED_PURSUIT',
      questionText: '（示例，请替换为你的真实问事，含期限）',
      askedAtUtc: '2025-01-01T02:00:00.000Z',
      windowEnd: '2025-02-01',
      answer: 'YES',
      outcomeAtUtc: '2025-02-01T12:00:00.000Z',
      sourceType: 'SELF_REPORTED',
      sourceRef: '（请填来源：公告/邮件/凭证）',
    }],
  });
}
function deleteImportedCase(caseId) {
  const before = (S.importedCases || []).length;
  S.importedCases = (S.importedCases || []).filter((c) => c.caseId !== caseId);
  if (S.importedCases.length === before) return;
  save(); toast('已从题库移除（已有记录保留快照）'); render();
}
function bookBackup() {
  syncIntroExposures();
  if(bookReadError)throw Error('本机原始记录尚未恢复，不能导出空案卷');
  flushFreeDraft();
  bank.flushDraft();
  return {
    schema: 'xiaowo-practice-r9',
    schemaVersion: 3,
    exportKind: 'FULL_BOOK',
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    records: S.records,
    openDrafts:S.openDrafts||{},openDraftsArchive:S.openDraftsArchive||{},openSeen:S.openSeen||{},
    openBirthChoices:S.openBirthChoices||{}, openResolutions:S.openResolutions||[],
    importedCases: S.importedCases || [],
    seq: S.seq,
    bankRecords: S.bankRecords || [],
    bankSeq: S.bankSeq || 0,
    bankPack: bank.exportMeta(),
    bankMeta: S.bankMeta || {},
    bankDrafts: S.bankDrafts || {},
    bankDraftsArchive: S.bankDraftsArchive || {},
    bankReveals: S.bankReveals || [],
    bankCaseBatches: S.bankCaseBatches || {},
    bankPackChoice: S.bankPackChoice || null,
    chartPresets:S.chartPresets||[], weeklyStudy:S.weeklyStudy||{},
    askDraft:askDraftFrom(S.askDraft), bankDisplayPrefs:displayPrefsFrom(S.bankDisplayPrefs),
    privacyPrefs:{countsEnabled:S.privacyPrefs?.countsEnabled!==false},
    timeSettings: { ...timeSettings },
    schoolSettings: { ...schoolSettings },
  };
}
function downloadPlainBook(){
  if(!document.querySelector('[data-plain-backup-confirm]'))return false;
  const ok=downloadJson(`云笈万象-卦例本-${new Date().toISOString().slice(0,10)}.json`,bookBackup());
  if(ok){if(bookConflict)conflictBackupRaw=JSON.stringify(S);closeSheet();}return ok;
}
function exportBook(){
  if(bookReadError){showBookRecovery();return false;}
  openSheet(`<p>整本备份包括出生资料、问题、原断、草稿与手记，请留作个人恢复，不作为分享案笺。</p>
    <button type="button" class="act primary" data-ui-click="exportEncryptedBook()">密码加密备份</button>
    <details class="audit"><summary>仍需明文文件</summary><p>明文文件可被任何持有者读取，云盘和聊天工具也可能保留副本。</p>
    <button type="button" class="act ghost" data-plain-backup-confirm data-ui-click="downloadPlainBook()">确认下载明文备份</button></details>`,'备份方式');
  return false;
}
function exportEncryptedBook(){
  if(bookReadError){showBookRecovery();return;}
  openSheet(`<p>备份在本机加密。请用至少 12 个字符的长密码并妥善保存；遗失密码无法恢复。当前浏览器中的记录仍是明文。</p>
    <label class="f" for="backup-password">备份密码</label><input id="backup-password" type="password" autocomplete="off" minlength="12" maxlength="1024">
    <label class="f" for="backup-password-repeat">再输入一次</label><input id="backup-password-repeat" type="password" autocomplete="off" maxlength="1024">
    <p id="backup-error" class="small" role="status"></p><button type="button" class="act primary" id="backup-encrypt-button" data-ui-click="downloadEncryptedBook()">加密并下载</button>`,'加密备份');
}
async function downloadEncryptedBook(){
  const modal=document.getElementById('modal'),input=document.getElementById('backup-password'),repeat=document.getElementById('backup-password-repeat'),button=document.getElementById('backup-encrypt-button');
  if(!modal||!input||!repeat||!button||button.disabled)return;
  if(input.value!==repeat.value){document.getElementById('backup-error').textContent='两次密码不一致';return;}
  button.disabled=true;const password=input.value;input.value='';repeat.value='';
  try{
    const encrypted=await encryptBackup(bookBackup(),password);
    if(document.getElementById('modal')!==modal)return;
    if(downloadJson(`云笈万象-加密备份-${new Date().toISOString().slice(0,10)}.json`,encrypted)){closeSheet();toast('加密备份已准备下载');}
  }catch(e){if(document.getElementById('modal')===modal)document.getElementById('backup-error').textContent=e.message;}
  finally{button.disabled=false;}
}
function requestBackupPassword(envelope){
  openSheet(`<p>此文件为密码加密备份。解密仅在本机进行；密码不会保存。成功解密后仍先按原有规则检查记录与冲突。</p><label class="f" for="restore-password">备份密码</label><input id="restore-password" type="password" autocomplete="off" maxlength="1024"><p id="restore-error" class="small" role="status"></p><button type="button" class="act primary" id="backup-decrypt-button" data-ui-click="restoreEncryptedBook()">解密并检查</button>`,'恢复加密备份');
  protectedBackupImport=envelope;
}
async function restoreEncryptedBook(){
  const envelope=protectedBackupImport,modal=document.getElementById('modal'),input=document.getElementById('restore-password'),button=document.getElementById('backup-decrypt-button');
  if(!envelope||!input||!button||button.disabled)return;
  const password=input.value;input.value='';button.disabled=true;
  try{
    const data=await decryptBackup(envelope,password);
    if(protectedBackupImport!==envelope||document.getElementById('modal')!==modal)return;
    validateBookBackup(data);await verifyBookSeals(data);
    if(protectedBackupImport!==envelope||document.getElementById('modal')!==modal)return;
    closeSheet();await prepareBookImport(data,true);
  }catch(e){if(document.getElementById('modal')===modal)document.getElementById('restore-error').textContent=e.message;}
  finally{button.disabled=false;}
}

let pendingBookImport = null;
function resolveBookImport(mode) {
  const pending = pendingBookImport;
  pendingBookImport = null;
  closeSheet();
  if (!pending || mode === 'cancel') return;
  applyBookImport(pending.data, mode);
}
function askDraftFrom(raw) {
  if (typeof raw?.text !== 'string' || raw.type&&raw.type!=='SELF_REVIEW'&&!Object.hasOwn(TYPE_NAMES, raw.type)) return null;
  const deadline=raw.deadline===''?'':calendarDate(raw.deadline);
  if (raw.deadline && !deadline) return null;
  const known=typeof raw.known==='string'?raw.known.slice(0,800):'';
  const shortcut=Number.isInteger(raw.shortcut)&&SUBJECTS[raw.shortcut]?raw.shortcut:undefined;
  const undo=typeof raw.undo?.text==='string'&&(!raw.undo.type||Object.hasOwn(TYPE_NAMES,raw.undo.type))?
    {text:raw.undo.text,type:raw.undo.type||'',statement:typeof raw.undo.statement==='string'?raw.undo.statement.slice(0,4000):'',formalQuestion:raw.undo.formalQuestion||'',criterion:raw.undo.criterion||'',
      shortcut:Number.isInteger(raw.undo.shortcut)&&SUBJECTS[raw.undo.shortcut]?raw.undo.shortcut:undefined}:undefined;
  return {text:raw.text,type:raw.type||'',deadline,statement:typeof raw.statement==='string'?raw.statement.slice(0,4000):'',
    ...Object.fromEntries(['mode','formalQuestion','criterion','optionA','optionB','subjectAlias','subjectId','subjectAliasConfirmed'].filter(k=>typeof raw[k]==='string').map(k=>[k,raw[k]])),...(raw.birthDraft&&typeof raw.birthDraft==='object'?{birthDraft:raw.birthDraft}:{}),...(known?{known}:{}),...(shortcut!=null?{shortcut}:{}),...(undo?{undo}:{})};
}
function hasAskDraft(draft) {
  return !!draft && (['text','formalQuestion','deadline','known','criterion','optionA','optionB','subjectAlias'].some(key=>typeof draft[key]==='string'&&draft[key].trim()) || !!draft.subjectId || !!draft.birthDraft || !!draft.mode&&draft.mode!=='EVENT');
}
const DEFAULT_BANK_DISPLAY={pickerTab:'event',ziweiLayer:'natal',ziweiZoom:false};
function displayPrefsFrom(raw) {
  const prefs={};
  for (const key of ['ziweiZoom','ziweiMainOnly','qimenEmphasis','westernTransits']) {
    if (typeof raw?.[key]==='boolean') prefs[key]=raw[key];
  }
  if (['natal','decadal','yearly'].includes(raw?.ziweiLayer)) prefs.ziweiLayer=raw.ziweiLayer;
  if (['event','chart','fusion','analysis'].includes(raw?.pickerTab)) prefs.pickerTab=raw.pickerTab;
  if (['ALL','PROJECT_ORIGINAL','CONTEST_ORIGINAL','ADAPTED','CONTRIBUTED','UNKNOWN'].includes(raw?.pickerOrigin)) prefs.pickerOrigin=raw.pickerOrigin;
  return prefs;
}
function hasImportedBookCopy(rows, incoming) {
  return rows.some(row=>row.importedAsDuplicate && row.id.startsWith(incoming.id+'-IMP-') &&
    sameJson({...row,id:incoming.id,groupId:incoming.groupId,importedAsDuplicate:incoming.importedAsDuplicate},incoming));
}
function validImportedBatch(id,row) {
  if(row?.practiceKind===WORKBOOK_KIND)return validWorkbook(row,id);
  return !!row&&row.batchId===id&&typeof row.caseId==='string'&&typeof row.packId==='string'&&
    typeof row.packVersion==='string'&&['OPEN','SEALED'].includes(row.status)&&
    Array.isArray(row.recordIds)&&Array.isArray(row.selectedCardIds)&&
    (row.importedFromBatchId==null||typeof row.importedFromBatchId==='string'&&row.status==='SEALED');
}
function sameBatchIdentity(a,b) {
  return a.practiceKind===b.practiceKind&&a.caseId===b.caseId&&a.packId===b.packId&&a.packVersion===b.packVersion;
}
function hasImportedWorkbookCopy(batches,id,incoming) {
  return incoming.practiceKind===WORKBOOK_KIND&&Object.values(batches).some(row=>{
    if(row?.importedFromBatchId!==id)return false;
    const {importedFromBatchId,...copy}=row;
    return sameJson({...copy,batchId:id},incoming);
  });
}
function mergeBook(data, mode) {
  let added = 0, replaced = 0, duplicated = 0, skipped = 0;
  const idx = new Map(S.records.map((r, i) => [r.id, i]));
  for (const raw of data.records || []) {
    if (!raw || !raw.id) { skipped++; continue; }
    if (!idx.has(raw.id)) { S.records.push(raw); idx.set(raw.id, S.records.length - 1); added++; continue; }
    const existing = S.records[idx.get(raw.id)];
    if (sameJson(existing, raw) || hasImportedBookCopy(S.records,raw)) { skipped++; continue; }
    const mergeResult=freeProgressOnly(existing,raw);
    const sameProgress=mergeResult||followUpsOnly(existing,raw);
    const sameJudgment=mergeResult||sameFreeJudgment(existing,raw);
    if (sameProgress||sameJudgment) {
      const updated={...existing};
      if(sameJudgment&&!isSelfReviewOnly(existing))mergeQuestionOutcomes(updated,raw);
      const old=Array.isArray(existing.followUps)?existing.followUps:[];
      const incoming=Array.isArray(raw.followUps)?raw.followUps.filter(n=>typeof n?.text==='string'&&Number.isFinite(Date.parse(n.atUtc))):[];
      const notes=[...old];
      for(const note of incoming) if(!notes.some(prior=>sameJson(prior,note)))notes.push(note);
      if(notes.length!==old.length)updated.followUps=notes;
      if(calendarDate(raw.followUpDay)&&(mode==='import'||!calendarDate(existing.followUpDay)))updated.followUpDay=raw.followUpDay;
      if(raw.followUpDraft&&(mode==='import'||!existing.followUpDraft))updated.followUpDraft=raw.followUpDraft;
      if(mergeResult){
        for(const key of ['reviewNote','reviewedAt'])if(raw[key]&&!existing[key])updated[key]=raw[key];
      }
      const changed=!sameJson(existing,updated);
      if(changed){Object.assign(existing,updated);replaced++;}
      if(sameProgress||mode==='keep'){if(!changed)skipped++;continue;}
    }
    if (mode==='keep') { skipped++; continue; }
    if (mode==='both' || existing.sealedAtUtc || raw.sealedAtUtc) {
      const id=raw.id+'-IMP-'+crypto.randomUUID();
      S.records.push({...raw,id,groupId:id,importedAsDuplicate:true});
      added++;duplicated++;
    } else { S.records[idx.get(raw.id)]=raw; replaced++; }
  }
  S.bankRecords = Array.isArray(S.bankRecords) ? S.bankRecords : [];
  const bankIndex = new Map(S.bankRecords.map(row=>[row.recordId,row]));
  const recordIds=new Map();
  for (const raw of data.bankRecords || []) {
    const incoming=bank.normalizeImportedRecord(raw);
    if (!incoming) { skipped++; continue; }
    const id=incoming.recordId;
    let existing=bankIndex.get(id);
    if (!existing) {
      S.bankRecords.push(incoming);
      bankIndex.set(id,incoming);
      recordIds.set(id,id);
      added++;
      continue;
    }
    let decision=mergeBankReview(existing,incoming,mode);
    if(decision.conflict){
      for(const copy of S.bankRecords){
        if(!copy.importedAsDuplicate||!copy.recordId.startsWith(id+'-IMP-'))continue;
        const prior=mergeBankReview({...copy,recordId:id,importedAsDuplicate:incoming.importedAsDuplicate},incoming,mode);
        if(prior.conflict)continue;
        existing=copy;decision=prior;break;
      }
    }
    if(!decision.conflict){
      recordIds.set(id,existing.recordId);
      if(decision.kind==='REVIEW'){Object.assign(existing,decision.patch);replaced++;}
      else skipped++;
    } else if(decision.kind==='COPY'){
      const copy={...incoming,recordId:id+'-IMP-'+crypto.randomUUID(),importedAsDuplicate:true};
      S.bankRecords.push(copy);
      recordIds.set(id,copy.recordId);
      added++;duplicated++;
    } else {
      recordIds.set(id,null);
      skipped++;
    }
  }
  const linkedId=id=>recordIds.has(id)?recordIds.get(id):id;
  const relinkDraft=draft=>{
    if(!draft.submittedRecordId)return draft;
    const id=linkedId(draft.submittedRecordId);
    const row=bankRecordForDraft({...draft,submittedRecordId:id},S.bankRecords);
    return row?{...draft,recordId:row.recordId,submittedRecordId:row.recordId}:null;
  };
  if (Array.isArray(data.importedCases)) {
    S.importedCases = Array.isArray(S.importedCases) ? S.importedCases : [];
    const cids = new Set(allCases().map((c) => c.caseId));
    for (const raw of data.importedCases) {
      const c = normalizeImportedCase(raw);
      if (c && !cids.has(c.caseId)) { S.importedCases.push(c); cids.add(c.caseId); }
    }
  }
  S.bankDrafts = S.bankDrafts && typeof S.bankDrafts === 'object' ? S.bankDrafts : {};
  S.bankDraftsArchive = S.bankDraftsArchive && typeof S.bankDraftsArchive === 'object' ? S.bankDraftsArchive : {};
  if (data.bankDrafts && typeof data.bankDrafts === 'object') {
    for (const [cardId, raw] of Object.entries(data.bankDrafts)) {
      const incoming=raw?.cardId===cardId?relinkDraft(raw):null;
      if (!incoming) { skipped++; continue; }
      const existing = S.bankDrafts[cardId];
      if (!existing) { S.bankDrafts[cardId] = incoming; added++; continue; }
      if (sameJson(existing, incoming)) { skipped++; continue; }
      if (mode === 'import') { S.bankDrafts[cardId] = incoming; replaced++; }
      else if (mode === 'both') {
        S.bankDraftsArchive[`${incoming.packVersion || 'IMPORTED'}|${cardId}|${Date.now().toString(36)}`] = incoming;
        duplicated++;
      } else skipped++;
    }
  }
  const archive=data.bankDraftsArchive;
  if (archive && typeof archive==='object' && !Array.isArray(archive)) {
    for (const [key,raw] of Object.entries(archive)) {
      if (['__proto__','constructor','prototype'].includes(key) || !raw ||
          typeof raw.cardId!=='string' || typeof raw.packVersion!=='string') continue;
      const value=relinkDraft(raw);
      if(!value){skipped++;continue;}
      if (!Object.hasOwn(S.bankDraftsArchive,key)) { S.bankDraftsArchive[key]=value; added++; }
      else if (!sameJson(S.bankDraftsArchive[key],value)) {
        if (mode==='import') { S.bankDraftsArchive[key]=value; replaced++; }
        else if (mode==='both') {
          S.bankDraftsArchive[key+'|import|'+crypto.randomUUID()]=value;
          duplicated++;
        }
      }
    }
  }
  if (data.bankCaseBatches && typeof data.bankCaseBatches === 'object') {
    S.bankCaseBatches = S.bankCaseBatches && typeof S.bankCaseBatches === 'object' ? S.bankCaseBatches : {};
    for (const [batchId, raw] of Object.entries(data.bankCaseBatches)) {
      if(['__proto__','constructor','prototype'].includes(batchId)||!validImportedBatch(batchId,raw)){
        skipped++;continue;
      }
      let incoming=raw;
      const sealedBankBatch=raw.practiceKind!==WORKBOOK_KIND&&raw.status==='SEALED';
      if(sealedBankBatch){
        const rows=bankBatchRecords({...raw,recordIds:raw.recordIds.map(linkedId)},S.bankRecords);
        if(!rows){skipped++;continue;}
        incoming={...raw,recordIds:rows.map(r=>r.recordId)};
      }
      const local=S.bankCaseBatches[batchId];
      if(!local){S.bankCaseBatches[batchId]=incoming;added++;continue;}
      if(mode==='keep'||sameJson(local,incoming)||hasImportedWorkbookCopy(S.bankCaseBatches,batchId,incoming)){
        skipped++;continue;
      }
      if(incoming.practiceKind===WORKBOOK_KIND&&local.practiceKind===WORKBOOK_KIND){
        if(mode==='import'&&local.status==='OPEN'&&sameBatchIdentity(local,incoming)){
          S.bankCaseBatches[batchId]=incoming;replaced++;continue;
        }
        if(mode==='both'||incoming.status==='SEALED'){
          const copyId='WB-'+crypto.randomUUID();
          S.bankCaseBatches[copyId]={...incoming,batchId:copyId,importedFromBatchId:batchId};
          added++;duplicated++;continue;
        }
      }
      if(mode==='import'&&local.status==='OPEN'&&sameBatchIdentity(local,incoming)&&sealedBankBatch){
        S.bankCaseBatches[batchId]=incoming;replaced++;continue;
      }
      if(sealedBankBatch){
        const origin=bankBatchSourceId(incoming);
        const alreadyLinked=Object.values(S.bankCaseBatches).some(row=>row?.status==='SEALED'&&
          bankBatchSourceId(row)===origin&&sameBatchIdentity(row,incoming)&&sameJson(row.recordIds,incoming.recordIds));
        if(!alreadyLinked){
          const id='CASEBATCH-'+crypto.randomUUID();
          S.bankCaseBatches[id]={...incoming,batchId:id,importedFromBatchId:origin};
          added++;duplicated++;continue;
        }
      }
      skipped++;
    }
  }
  if (Array.isArray(data.bankReveals)) {
    S.bankReveals = Array.isArray(S.bankReveals) ? S.bankReveals : [];
    const seen = new Set(S.bankReveals.map((r) => `${r.eventKey}|${r.cardId}|${r.revealedAtUtc}`));
    for (const r of data.bankReveals) {
      const k = `${r?.eventKey}|${r?.cardId}|${r?.revealedAtUtc}`;
      if (r && r.eventKey && r.cardId && !seen.has(k)) {
        S.bankReveals.push(r.recordId?{...r,recordId:linkedId(r.recordId)}:r);
        seen.add(k);added++;
      }
    }
  }
  if (mode === 'import') {
    if (data.timeSettings) timeSettings={...TIME_DEFAULTS,...data.timeSettings};
    if (data.schoolSettings) schoolSettings={...SCHOOL_DEFAULTS,...data.schoolSettings};
    if (data.bankPackChoice) S.bankPackChoice = data.bankPackChoice;
  }
  S.openDrafts??={};S.openDraftsArchive??={};S.openBirthChoices??={};
  const keepDraftCopy=(id,draft,archivedAtUtc=new Date().toISOString())=>{
    const copies=S.openDraftsArchive[id]??=[];
    if(sameJson(S.openDrafts[id],draft)||copies.some(r=>sameJson(r.draft,draft)))return false;
    copies.push({id:crypto.randomUUID(),draft,archivedAtUtc});
    return true;
  };
  for(const [id,draft] of Object.entries(data.openDrafts||{})){
    const local=S.openDrafts[id];
    if(!local){S.openDrafts[id]=draft;added++;}
    else if(sameJson(local,draft))skipped++;
    else if(mode==='import'){S.openDrafts[id]=draft;replaced++;}
    else if(mode==='both'&&keepDraftCopy(id,draft))duplicated++;
    else skipped++;
  }
  for(const [id,rows] of Object.entries(data.openDraftsArchive||{})){
    for(const row of rows)if(keepDraftCopy(id,row.draft,row.archivedAtUtc))added++;else skipped++;
  }
  S.openSeen=mergeOpenExposure(S.openSeen,data.openSeen);
  for(const [id,value] of Object.entries(data.openBirthChoices||{}))if(!Object.hasOwn(S.openBirthChoices,id))S.openBirthChoices[id]=value;
  S.openResolutions??=[]; const resolutionIds=new Set(S.openResolutions.map(r=>r.id));
  for(const r of data.openResolutions||[]) if(r?.id && r.questionId && !resolutionIds.has(r.id)){S.openResolutions.push(r);resolutionIds.add(r.id);}
  const ask=askDraftFrom(data.askDraft), currentAsk=askDraftFrom(S.askDraft);
  if (ask && (mode==='import' || !hasAskDraft(currentAsk))) S.askDraft=ask;
  const prefs=displayPrefsFrom(data.bankDisplayPrefs), currentPrefs=displayPrefsFrom(S.bankDisplayPrefs);
  S.bankDisplayPrefs=mode==='import'?{...currentPrefs,...prefs}:{...prefs,...currentPrefs};
  // Restoring a backup can opt out, never silently opt in.
  if(data.privacyPrefs?.countsEnabled===false)S.privacyPrefs={countsEnabled:false};
  added+=chartPresets.merge(data.chartPresets)+weeklyStudy.merge(data.weeklyStudy);
  S.seq = Math.max(Number(S.seq) || 0, Number(data.seq) || 0, ...S.records.map(r=>Number(String(r.id).match(/^P(\d+)$/)?.[1])||0));
  const importMax = (S.bankRecords || []).reduce((m, r) => {
    const hit = String(r.recordId || '').match(/^BR-(\d+)/);
    return hit ? Math.max(m, Number(hit[1])) : m;
  }, 0);
  S.bankSeq = Math.max(Number(S.bankSeq) || 0, Number(data.bankSeq) || 0, importMax);
  return {added,replaced,duplicated,skipped};
}
function applyBookImport(data, mode, recovery=false) {
  const before=S,timeBefore=timeSettings,schoolBefore=schoolSettings,readErrorBefore=bookReadError;
  const written=[];
  let counts;
  try {
    if(!bookIsCurrent())throw Error('请先载入最新记录');
    if(bookReadError){
      if(!recovery||localStorage.getItem(bookReadError.key)!==bookReadError.raw)
        throw Error('请先完成原始记录恢复');
      bookReadError=null;
    }
    S=structuredClone(before);
    counts=mergeBook(data,mode);
    mergeIntroExposures(S,data.bankMeta?.introExposures);
    mergeMethodMeta(S,data.bankMeta);
    for(const [key,value,prior] of [
      ['xiaowo-time-settings',timeSettings,timeBefore],
      ['xiaowo-school-settings',schoolSettings,schoolBefore],
    ]) {
      if(sameJson(value,prior))continue;
      const old=localStorage.getItem(key),next=JSON.stringify(value);
      localStorage.setItem(key,next);
      written.push({key,old,next});
    }
    if(!save())throw Error(bookConflict?'另一标签页已保存较新记录':SAVE_ERROR||'本机未能保存');
  } catch(error) {
    S=before; timeSettings=timeBefore; schoolSettings=schoolBefore;bookReadError=readErrorBefore;
    for(const {key,old,next} of written.reverse()) {
      try {
        if(localStorage.getItem(key)!==next)continue;
        if(old===null)localStorage.removeItem(key);
        else localStorage.setItem(key,old);
      } catch {}
    }
    updateBookSaveNotice();
    toast('导入失败：'+error.message+'。原有记录已保留。');
    return;
  }
  if(recovery){pendingBookRecovery=null;recoveryDownloadRaw=null;closeSheet('replace');}
  const {added,replaced,duplicated,skipped}=counts;
  toast(`导入完成：新增 ${added}，更新 ${replaced}，双留 ${duplicated}，跳过 ${skipped}`);
  render();
}
async function prepareBookImport(data,verified=false) {
    const initialRoute=route,epoch=fileImportEpoch;
    if(!verified){validateBookBackup(data);await verifyBookSeals(data);}
    if(route!==initialRoute||fileImportEpoch!==epoch)throw Error('页面已切换或另一个文件已打开，未导入');
    if(bookReadError){
      if(typeof bookReadError.raw!=='string')throw Error('请先恢复浏览器存储访问，再重新载入');
      pendingBookRecovery={data,error:bookReadError};
      openSheet('<p>备份检查通过。恢复将用所选备份替换当前无法读取的案卷；请先把原始记录保存到设备。</p>'+
        '<button type="button" class="act ghost" data-download-raw data-ui-click="downloadRecoveryRaw()">下载原始记录</button>'+
        '<label class="f"><input type="checkbox" id="recovery-original-saved"> 我已确认原始记录文件保存在设备中</label>'+
        '<button type="button" class="act primary" data-confirm-recovery data-ui-click="confirmBookRecovery()">恢复选中的备份</button>','恢复本机记录');
      return;
    }
    const existingRecords = new Map(S.records.map((r) => [r.id, r]));
    const conflicts = [];
    for (const r of data.records || []) {
      if (r && r.id && existingRecords.has(r.id) && !sameJson(existingRecords.get(r.id), r) && !followUpsOnly(existingRecords.get(r.id),r) &&
          !freeProgressOnly(existingRecords.get(r.id),r) && !hasImportedBookCopy(S.records,r)) conflicts.push({ type: 'record', id: r.id });
    }
    const existingBank = new Map((S.bankRecords || []).map((r) => [r.recordId, r]));
    for (const r of data.bankRecords || []) {
      if (r && r.recordId && existingBank.has(r.recordId) && !sameJson(existingBank.get(r.recordId), r)) conflicts.push({ type: 'bank', id: r.recordId });
    }
    for (const [cardId, incoming] of Object.entries(data.bankDrafts || {})) {
      const existing = (S.bankDrafts || {})[cardId];
      if (incoming && existing && !sameJson(existing, incoming)) conflicts.push({ type: 'draft', id: cardId });
    }
    for (const [key,value] of Object.entries(data.bankDraftsArchive||{})) {
      if (value && Object.hasOwn(S.bankDraftsArchive||{},key) && !sameJson(S.bankDraftsArchive[key],value))
        conflicts.push({type:'draft',id:'历史版本 · '+String(value.cardId||'').slice(0,100)});
    }
    for(const [id,incoming] of Object.entries(data.bankCaseBatches||{})){
      const local=S.bankCaseBatches?.[id];
      if(local&&validImportedBatch(id,incoming)&&!sameJson(local,incoming)&&
          !hasImportedWorkbookCopy(S.bankCaseBatches,id,incoming)){
        conflicts.push({type:'workbook',id:(incoming.scope||incoming.caseId)+' · '+(incoming.status==='SEALED'?'导入已封存':'导入草稿')});
      }
    }
    for(const [id,incoming] of Object.entries(data.openDrafts||{})){
      const local=S.openDrafts?.[id];
      if(local&&!sameJson(local,incoming)&&!S.openDraftsArchive?.[id]?.some(r=>sameJson(r.draft,incoming)))
        conflicts.push({type:'draft',id:'时事待验 · '+(prospective.question(id)?.label||id)});
    }
    const prefs=displayPrefsFrom(data.bankDisplayPrefs), currentPrefs=displayPrefsFrom(S.bankDisplayPrefs);
    const hasLocalDisplay=Object.keys(currentPrefs).some(key=>!Object.hasOwn(DEFAULT_BANK_DISPLAY,key)||currentPrefs[key]!==DEFAULT_BANK_DISPLAY[key]);
    const fresh=data.schema==='xiaowo-practice-r9' && data.exportKind==='FULL_BOOK' && !S.records.length && !existingBank.size &&
      !Object.keys(S.bankDrafts||{}).length && !Object.keys(S.bankDraftsArchive||{}).length &&
      !Object.keys(S.bankCaseBatches||{}).length && !(S.chartPresets?.length) && !hasLocalDisplay &&
      !Object.keys(S.weeklyStudy||{}).length && !Object.keys(S.openDrafts||{}).length &&
      !Object.keys(S.openDraftsArchive||{}).length && !S.openResolutions?.length &&
      !localStorage.getItem('xiaowo-time-settings') && !localStorage.getItem('xiaowo-school-settings') &&
      !hasAskDraft(askDraftFrom(S.askDraft));
    if (fresh && !conflicts.length) { applyBookImport(data,'import'); return; }
    if (data.timeSettings && !sameJson(timeSettings, { ...TIME_DEFAULTS, ...data.timeSettings })) conflicts.push({ type: 'settings', id: '时间口径' });
    if (data.schoolSettings && !sameJson(schoolSettings, { ...SCHOOL_DEFAULTS, ...data.schoolSettings })) conflicts.push({ type: 'settings', id: '流派口径' });
    const ask=askDraftFrom(data.askDraft), currentAsk=askDraftFrom(S.askDraft);
    if (ask && hasAskDraft(currentAsk) && !sameJson(ask,currentAsk)) conflicts.push({type:'draft',id:'记一问'});
    if (Object.keys(prefs).some(key=>Object.hasOwn(currentPrefs,key)&&prefs[key]!==currentPrefs[key])) conflicts.push({type:'settings',id:'盘面显示'});
    if (conflicts.length) {
      pendingBookImport = { data, conflicts };
      openSheet(`<div class="meta"><b>导入冲突</b>：${conflicts.length} 条同 id 但内容不同</div>
        <div class="small muted" style="margin-top:6px">已封存的原断和答卷保留原件。采用导入时，冲突原断另存副本。</div>
        <div class="small" style="margin-top:4px">${conflicts.slice(0, 6).map((c) => `${esc(c.type === 'workbook' ? '答卷' : c.type === 'bank' ? '题库' : c.type === 'draft' ? '草稿' : c.type === 'settings' ? '设置' : '旧案')} ${esc(c.id)}`).join('<br>')}${conflicts.length > 6 ? `<br>…另有 ${conflicts.length - 6} 条` : ''}</div>
        <button class="act primary" data-ui-click="resolveBookImport('keep')">保留本机（跳过冲突项）</button>
        <button class="act ghost" data-ui-click="resolveBookImport('import')">采用导入</button>
        <button class="act ghost" data-ui-click="resolveBookImport('both')">两份都留（导入项加后缀）</button>
        <button class="act ghost" data-ui-click="resolveBookImport('cancel')">取消</button>`, '导入冲突');
      return;
    }
    applyBookImport(data, 'keep');
}
function showBookRecovery(){
  if(!bookReadError)return;
  const hasRaw=typeof bookReadError.raw==='string';
  openSheet('<p>原始内容无法读取，应用已暂停写入。请先下载原始记录留存；此文件可能含个人资料，仅留作本机修复。</p>'+
    (hasRaw?'<button type="button" class="act ghost" data-download-raw data-ui-click="downloadRecoveryRaw()">下载原始记录</button>'+
      '<label class="f" for="recovery-book-file">选择已有的整本备份</label><input type="file" id="recovery-book-file" accept=".json,application/json" data-ui-change="importBookFile(this)">':
      '<p>浏览器暂不允许读取存储。请恢复访问后重新载入；当前不会建立空案卷覆盖。</p>')+
    '<p class="small muted">没有备份时，请保留原始文件，勿清除浏览器数据。</p>','恢复本机记录');
}
function downloadRecoveryRaw(){
  if(!bookReadError||typeof bookReadError.raw!=='string')return;
  if(downloadFile('云笈万象-待修复原始记录-'+new Date().toISOString().slice(0,10)+'.txt',bookReadError.raw,'text/plain;charset=utf-8')){
    recoveryDownloadRaw=bookReadError.raw;toast('原始文件已准备下载，请确认保存在设备中');
  }
}
function confirmBookRecovery(){
  const pending=pendingBookRecovery;
  if(!pending||pending.error!==bookReadError||!document.querySelector('[data-confirm-recovery]'))return;
  if(recoveryDownloadRaw!==bookReadError.raw||!document.getElementById('recovery-original-saved')?.checked){
    toast('请先下载并确认原始记录已保存');return;
  }
  applyBookImport(pending.data,'import',true);
}
async function importBookFile(input){
  try{
    const data=await readJsonFile(input);
    if(isEncryptedBackup(data)){requestBackupPassword(data);return;}
    await prepareBookImport(data);
  }catch(e){toast('导入失败：'+e.message);}
  finally{input.value='';}
}
function renderDrills() {
  const labels={
    'TE-01':'Google','TE-04':'Solyndra','TE-05':'Rivian','TE-06':'eToys',
    'ZY-STOCK-A':'收货囤存','ZY-STOCK-B':'持货待价','ZY-STOCK-C':'移地出货',
    'PERSON-POLITICS-JFK':'肯尼迪','PERSON-STAR-MONROE':'梦露','PERSON-STAR-PRESLEY':'猫王','PERSON-BUSINESS-JOBS':'乔布斯',
  };
  const selected=DRILLS.find(item=>item.key===route.drill);
  const filters=[['','全部'],...DRILLS.map(item=>[item.key,item.title.split(' · ')[0]])];
  return topbar('专题研习',route.returnTo||{name:'library'})+
    '<main class="screen"><div class="practice-choice-row drill-filters" aria-label="按练习目标选题">'+filters.map(([key,label])=>
      '<button class="chip" type="button" aria-pressed="'+((selected?.key||'')===key)+'" data-ui-click="'+
      esc('go('+JSON.stringify({...route,drill:key})+',{replace:true})')+'">'+esc(label)+'</button>').join('')+'</div>'+
    (selected?[selected]:DRILLS).map(drill=>'<section class="card"><h2>'+esc(drill.title)+'</h2><p>'+esc(drill.goal)+'</p>'+
      drill.ids.map(id=>{
        const launch=drill.version==='classic'?'workbookOpen('+JSON.stringify(id)+')':
          'bankAction("drill",'+JSON.stringify({version:drill.version,id})+')';
        const sealed=drill.version==='classic'?workbooks.list().some(row=>row.scope===id&&row.status==='SEALED'):
          (S.bankRecords||[]).some(row=>row.cardId===id&&!row.importedAsDuplicate);
        const draft=drill.version==='classic'?workbooks.list().some(row=>row.scope===id&&row.status==='OPEN'):
          S.bankDrafts?.[id]&&!S.bankDrafts[id].submittedRecordId;
        return '<button type="button" class="paper-link drill-entry" data-drill="'+esc(id)+'" data-ui-click="'+esc(launch)+'"><span>'+
          esc(labels[id.split('::')[0]]||id)+'</span><small>'+ (draft?'续练':sealed?'已练':'开始')+' <span aria-hidden="true">›</span></small></button>';
      }).join('')+'</section>').join('')+'</main>'+tabbar('library');
}
function archivedDraftsHTML() {
  const rows=Object.values(S.bankDraftsArchive||{}).filter(row=>row&&typeof row.cardId==='string');
  if (!rows.length) return '';
  return '<details class="card audit"><summary>旧版草稿归档 · '+rows.length+' 份</summary><div class="body">'+
    rows.slice().reverse().map((row,i)=>{
      const notes=Object.values(row.temp?.basis||{}).filter(value=>typeof value==='string'&&value.trim());
      for (const judgment of Array.isArray(row.methodJudgments)?row.methodJudgments:[]) {
        if (typeof judgment?.basis==='string'&&judgment.basis.trim()) notes.push(judgment.basis);
      }
      return '<details class="audit"><summary>'+esc(row.packVersion||'旧版')+' · 草稿 '+(i+1)+'</summary><div class="body">'+
        (notes.length?[...new Set(notes)].map(note=>'<p class="open-preserve">'+esc(note)+'</p>').join(''):
          '<p class="small muted">已保留起盘与练习进度。</p>')+'</div></details>';
    }).join('')+'</div></details>';
}
function renderLibrary() {
  const builtin = CASES.length;
  const imported = S.importedCases || [];
  const used = new Set(S.records.filter((r) => r.kind === 'blind').map((r) => r.caseId));
  return topbar('云笈题库', {name:'home'}) + `
  <main class="screen library-screen library-home">
    ${weeklyStudy.entry()}
    <button type="button" class="library-reference" data-ui-click="go({name:'drills',returnTo:{name:'library'}})"><span class="library-category-content"><b>专题研习</b><small>按一门功夫练几案</small></span><span class="library-arrow" aria-hidden="true">›</span></button>
    ${library.render()}
    <details class="library-tools" id="library-tools"><summary>资料与备份</summary><div class="library-tools-body">
    ${bank.renderLibrarySection()}
    ${archivedDraftsHTML()}
    <details class="card library-import"><summary>导入自有案卷</summary><div class="body">
    <div class="card">
      <div class="spread"><h2>本机旧案题库</h2><span class="chip blue">内置 ${builtin} · 导入 ${imported.length}</span></div>
      <div class="small muted" style="margin-top:6px">内置案卷为公开已决记录；导入案卷由你提供，真实性与来源由你负责。盲练只使用未抽过的案卷。</div>
      <label class="f">导入案卷</label>
      <input type="file" accept=".json,application/json" data-ui-change="importCasesFile(this)">
      <button class="act ghost" data-ui-click="downloadCaseTemplate()">下载导入模板</button>
    </div>
    <div class="card">
      <h2>已导入案卷</h2>
      ${imported.length ? imported.map((c) => `<div class="spread" style="margin-top:8px"><span class="small" style="flex:1">${esc(c.caseId)} · ${esc(TYPE_NAMES[c.questionType] || c.questionType)}${used.has(c.caseId) ? ' · 已抽' : ''}</span><button class="tc-del" data-case-id="${esc(c.caseId)}" data-ui-click="deleteImportedCase(this.dataset.caseId)">×</button></div>`).join('') : '<div class="desc">还没有导入案卷。</div>'}
      <div class="small muted" style="margin-top:8px">删除只影响抽题池；已抽过的记录保存了案卷快照，不受影响。</div>
    </div>

    </div></details>
    <details class="card"><summary>方法与资料</summary><div class="body" id="method-reference-status"><p>六爻、梅花、奇门、八字与紫微可在历史盲练或记一问使用；题库保留原盘与原断。</p><p><b>卦爻辞</b>：六十四卦与三百八十四爻，六爻、梅花看盘页展开查阅。</p><p><b>奇门</b>：点宫查干应及《宝鉴》《演义》的基础格局，两书口径分列；尚非完整格局库。</p><p><b>紫微</b>：点宫看禄权科忌飞入与自化，可继续点目标宫。已接宫干飞化，尚非完整飞星派事件断法。</p><p><b>阴盘、飞盘</b>：仍在核对独立排盘口径与对照盘，暂不开放自动排盘。</p><p class="small muted">文本与规则出处在对应盘面内查看。旧题库按原快照与原评分口径保留。</p></div></details>
    ${appFooter()}
    </div></details>
  </main>` + tabbar('library');
}
function renderCases() {
  const list = projectFreeResults(S.records).filter(r => r.recordScope !== 'OPEN_CASE').reverse();
  return topbar('卦例本') + `
  <main class="screen notebook">
    <div class="card notebook-controls">
      <label class="sr-only" for="case-search">搜索全部卦例</label>
      <input type="search" id="case-search" placeholder="搜问事、盘面、应期、回访或复盘" value="${esc(caseQuery)}" data-ui-input="filterCases(this.value)">
      <div class="notebook-filters">
        <select id="case-school" aria-label="按门派筛选" data-ui-change="setCaseSchool(this.value)">
          <option value="">全部门派</option>
          ${[...SCHOOLS, '西占', '合参'].map(s=>`<option value="${s}" ${caseSchool===s?'selected':''}>${s}</option>`).join('')}
        </select>
        <select id="case-status" aria-label="按状态筛选" data-ui-change="setCaseStatus(this.value)">
          ${[['','全部状态'],['wrong','错题'],['review','待复习'],['waiting','待应期或待揭晓'],['verify','待核结果'],['due','复习到期'],['archived','研习归档'],['done','已验']].map(([value,label])=>`<option value="${value}" ${caseStatus===value?'selected':''}>${label}</option>`).join('')}
        </select>
      </div>
      <div class="notebook-tools">
        <button type="button" class="chip ${caseFavOnly?'on':''}" aria-pressed="${caseFavOnly}" data-ui-click="toggleFavFilter()">只看收藏</button>
        <button type="button" class="chip" data-book-status="verify" data-ui-click="toggleBookStatus('verify')">待核结果 <span>0</span></button>
        <button type="button" class="chip" data-book-status="due" data-ui-click="toggleBookStatus('due')">复习到期 <span>0</span></button>
        <small id="book-count" class="muted" role="status"></small>
      </div>
    </div>
    <div id="notebook-results">
    ${prospective.bookSection()}
    ${workbooks.bookSection()}
    ${bank.renderCasesSection()}
    ${list.length ? '<section data-book-group><h2 class="notebook-group-title">历史盲练与真题</h2>' : ''}
    ${list.map((rec) => {
      const st = rec.status === 'archived' ? ['blue','已归档 · 待回访'] : rec.status === 'casting' ? ['orange', '起卦中'] : rec.status === 'reading' ? ['orange', '待断语'] : rec.status === 'ready' ? ['blue', '待揭晓'] : rec.status === 'waiting' ? ['orange', '待应期'] : ['green', '已验'];
      const j = rec.status === 'done' ? judge(rec) : null;
      const wrong = !!(j && j.cls === 'bad');
      const dateReview=freeSettlementReview(rec);
      const review=(wrong && !rec.reviewedAt)||!!dateReview;
      const hexName = chartLabel(rec);
      const groupCount = groupRecords(rec).length;
      const waiting = ['casting','reading','ready','waiting'].includes(rec.status);
      const verify=rec.settlementConflict || dateReview?.state==='PENDING' || (rec.status==='waiting' && !!rec.sealedAtUtc && freeDeadline(rec)<=Date.now());
      const attrs = notebookAttrs(esc, {
        text:[rec.questionText,rec.questionSnapshot?.subjectAlias,rec.questionSnapshot?.originalQuestion,hexName,rec.knownAtAsk,rec.reviewNote,...freeReadingSearchText(rec),...(rec.followUps||[]).flatMap(n=>[n.text,n.source]),...(rec.followUpsAtCast||[]).flatMap(n=>typeof n==='string'?[n]:[n?.text,n?.source]),...(rec.tags||[])],
        schools:[rec.school], states:[waiting&&'waiting',verify&&'verify',wrong&&'wrong',review&&'review',rec.status==='done'&&'done',rec.status==='archived'&&'archived'], favorite:rec.favorite,
      });
      const action = 'openCase('+JSON.stringify(rec.id)+')';
      return `<div class="caseitem" role="button" tabindex="0" data-kbd-click ${attrs} data-ui-click="${esc(action)}">
        <div class="t">${esc(rec.questionText)}</div>${rec.questionSnapshot?.subjectAlias?'<p class="small muted">问事人：'+esc(rec.questionSnapshot.subjectAlias)+'</p>':''}
        <div class="m row"><span class="chip ${st[1] === '已验' && j ? (j.cls === 'good' ? 'green' : j.cls === 'bad' ? 'red' : 'orange') : st[0]}">${st[1]}${j && j.cls !== 'na' ? ' · ' + j.label : ''}</span><span class="chip teal">${esc(rec.school || '—')} · ${esc(hexName)}</span><span class="chip">${rec.kind === 'blind' ? '历史盲练' : '真题'}</span>${rec.settlementConflict?'<span class="chip orange">同题结局冲突</span>':dateReview?'<span class="chip orange">'+esc(dateReview.label)+'</span>':''}${wrong && !rec.reviewedAt ? '<span class="chip red">错题</span>' : ''}${rec.reviewedAt ? '<span class="chip green">已复习</span>' : ''}${groupCount > 1 ? `<span class="chip purple">同题 ${groupCount} 盘</span>` : ''}<button class="fav ${rec.favorite ? 'on' : ''}" data-ui-click="event.stopPropagation();toggleFavorite('${rec.id}')">${rec.favorite ? '★' : '☆'}</button></div>
        ${(rec.tags || []).length ? `<div class="row" style="margin-top:4px">${rec.tags.map((t) => `<span class="chip purple">${esc(t)}</span>`).join('')}</div>` : ''}
      </div>`;
    }).join('')}
    ${list.length?'</section>':''}
    </div>
    <p id="book-empty" class="card muted" hidden></p>
  </main>` + tabbar('cases');
}
function freeReadingSearchText(rec){
  const reading=(rec.sealedAtUtc?rec.reading:rec.readingDraft||rec.reading)||{};
  const notes=[...(Array.isArray(reading.lineNotes)?reading.lineNotes:[]),...(Array.isArray(reading.chartNotes)?reading.chartNotes:[])];
  return [reading.text,...GUIDE_FIELDS.map(([key])=>reading.evidenceSteps?.[key]),...notes.flatMap(n=>[n?.fact,n?.role,n?.text]),
    ...getTimingCandidates(reading).flatMap(c=>[c.text,...(c.window||[])])].filter(value=>typeof value==='string');
}
function groupRecords(rec) {
  const gid=rec.groupId||rec.id,key=freeQuestionKey(rec);
  return projectFreeResults(S.records).filter(r=>(r.groupId||r.id)===gid&&freeQuestionKey(r)===key&&!r.importedAsDuplicate);
}
function filterCases(v) { caseQuery = v || ''; applyCaseFilter(); }
function applyCaseFilter() {
  const list = document.getElementById('notebook-results');
  if (!list) return;
  const tokens = normalizeLibrarySearch(caseQuery).split(/\s+/).filter(Boolean);
  const active = tokens.length || caseSchool || caseStatus || caseFavOnly;
  const rows = [...list.querySelectorAll('[data-book-item]')];
  for (const row of rows) row.hidden = !notebookMatches(row.dataset,tokens,caseSchool,caseStatus,caseFavOnly);
  for (const group of list.querySelectorAll('[data-book-group]')) {
    group.hidden = !group.querySelector('[data-book-item]:not([hidden])');
    if (active && !group.hidden && group.tagName==='DETAILS') group.open = true;
  }
  for (const tool of list.querySelectorAll('[data-book-idle]')) tool.hidden = !!active;
  for (const button of document.querySelectorAll('[data-book-status]')) {
    const status = button.dataset.bookStatus;
    const selected = caseStatus===status;
    button.classList.toggle('on',selected);
    button.setAttribute('aria-pressed',String(selected));
    button.querySelector('span').textContent = rows.filter(row=>row.dataset.status.split(' ').includes(status)).length;
  }
  const count = rows.filter(row=>!row.hidden).length;
  document.getElementById('book-count').textContent = count+' 条';
  const empty = document.getElementById('book-empty');
  empty.hidden = count>0;
  empty.textContent = rows.length ? '没有符合条件的记录。' : '还没有卦例。到「练」完成一案或记一问。';
}
function toggleBookStatus(value) { setCaseStatus(caseStatus===value?'':value); }
function setCaseSchool(v) { caseSchool = v || ''; const el = document.getElementById('case-school'); if (el) el.value = caseSchool; applyCaseFilter(); }
function setCaseStatus(v) { caseStatus = v || ''; const el = document.getElementById('case-status'); if (el) el.value = caseStatus; applyCaseFilter(); }
function markReviewed(id) { const rec = recById(id); if (!rec) return; rec.reviewedAt = new Date().toISOString(); save(); toast('已标记复习'); render(); }
function toggleFavFilter() { caseFavOnly = !caseFavOnly; render(); }
function toggleFavorite(id) { const rec = recById(id); if (!rec) return; rec.favorite = !rec.favorite; save(); render(); }
function addTag(id) {
  const rec = recById(id); if (!rec) return;
  const el = document.getElementById('tag-input'); const tag = (el ? el.value : '').trim();
  if (!tag) return;
  rec.tags = [...new Set([...(rec.tags || []), tag])];
  save(); render();
}
function removeTag(id, i) {
  const rec = recById(id); if (!rec || !Array.isArray(rec.tags)) return;
  rec.tags.splice(i, 1); save(); render();
}
function stopVoice(){
  if(activeVoice){activeVoice.onresult=null;activeVoice.onerror=null;try{activeVoice.abort();}catch{}activeVoice=null;}
}
function startVoice(targetId){
  if(!['reading-text','review-note'].includes(targetId)||!document.getElementById(targetId))return;
  if(!(window.SpeechRecognition||window.webkitSpeechRecognition)){toast('此浏览器不支持语音输入');return;}
  openSheet(`<p>浏览器语音识别可能把音频发送给其服务商。请勿口述姓名、出生资料或私人案情；也可以继续键盘输入。</p><button type="button" class="act primary" data-ui-click="beginVoice('${targetId}')">同意并开始语音</button><button type="button" class="act ghost" data-ui-click="closeSheet()">取消</button>`,'语音与隐私');
}
function beginVoice(targetId){
  const modal=document.getElementById('modal');
  if(modal?.querySelector('[aria-label="语音与隐私"]')==null||!['reading-text','review-note'].includes(targetId))return;
  const el=document.getElementById(targetId),SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!el||!SR)return;
  closeSheet();stopVoice();
  try{
    const sr=new SR();activeVoice=sr;sr.lang='zh-CN';sr.interimResults=false;sr.continuous=false;
    sr.onresult=e=>{if(activeVoice!==sr||!el.isConnected||document.visibilityState==='hidden')return;const text=[...e.results].map(r=>r[0].transcript).join('');el.value=(el.value?el.value+' ':'')+text;el.dispatchEvent(new Event('input',{bubbles:true}));};
    sr.onerror=e=>{if(activeVoice===sr)toast('语音识别失败：'+(e.error||'未知'));};
    sr.onend=()=>{if(activeVoice===sr)activeVoice=null;};sr.start();toast('请说话…');
  }catch{activeVoice=null;toast('语音输入启动失败');}
}
window.addEventListener('pagehide',stopVoice);

function resolvedFreeRecord(id){return projectFreeResults(S.records).find(r=>r.id===id);}
function openCase(id) {
  const rec = resolvedFreeRecord(id); if (!rec) return;
  if (rec.recordScope === 'OPEN_CASE' && rec.sealedAtUtc) { prospective.openRecord(rec); return; }
  if (rec.status === 'casting') go({ name: 'cast', id });
  else if (rec.status === 'reading') go({ name: 'board', id });
  else if (rec.status === 'ready'||rec.status==='archived') go({ name: 'sealed', id });
  else if (rec.status === 'waiting') go({ name: 'settle', id });
  else go({ name: 'detail', id });
}
function carriedNatalDraft(rec, school=rec.school==='八字'?'紫微':'八字') {
  const birth=rec.baziBirth||rec.ziweiBirth;
  if(!birth?.date||!birth.time||!['男','女'].includes(birth.gender)||!rec.sealedAtUtc)return null;
  const zone=birth.timeZone==='LEGACY_UTC8'?'':birth.timeZone||'';
  return {
    school,method:'natal',seed:null,tosses:[],spin:false,gender:birth.gender,birthDate:birth.date,birthTime:birth.time,
    birthZone:zone,birthSource:birth.source||'',birthOffset:birth.utcOffsetMinutes??null,
    birthLongitude:birth.longitude??'',natalCarriedFrom:rec.id,...(rec.reading?.birthTimeAssumption?{birthTimeAssumption:structuredClone(rec.reading.birthTimeAssumption)}:{}),
  };
}
function chooseBirthSource(id,selected) {
  const rec=recById(id);
  if(route.name!=='cast'||route.id!==id||rec?.sealedAtUtc||rec?.kind!=='real'||rec.recordScope||!isNatalDraft(rec.draft))return;
  const choices=S.records.filter(r=>r.id!==id&&!r.recordScope&&r.kind==='real'&&carriedNatalDraft(r)).slice(-40).reverse();
  if(!choices.length){toast('卦例本暂无可沿用的已封存出生资料');return;}
  const row=choices.find(r=>r.id===selected);
  const d=row&&carriedNatalDraft(row,rec.draft.school);
  const attrs=action=>esc(action+'('+JSON.stringify(id)+',this.value)');
  openSheet('<label class="f" for="birth-from-case">选择旧案</label><select id="birth-from-case" data-ui-change="'+attrs('chooseBirthSource')+'"><option value="">请选择</option>'+
    choices.map(r=>'<option value="'+esc(r.id)+'"'+(r===row?' selected':'')+'>'+esc(r.questionText.slice(0,80))+'</option>').join('')+'</select>'+
    (d?'<p class="small">'+esc([d.birthDate,d.birthTime,d.gender,d.birthZone||'东八区旧口径',
      d.birthOffset!=null?utcOffsetLabel(d.birthOffset):'',d.birthLongitude!==''?'经度 '+d.birthLongitude:''].filter(Boolean).join(' · '))+'</p>'+
      (d.birthTimeAssumption?'<p class="note">候选时辰假设，真实出生时间尚未确认。</p>':'')+'<p class="small muted">'+esc(d.birthSource||'旧案未录出处')+'</p><button type="button" class="act primary" data-ui-click="'+
      esc('applyBirthSource('+JSON.stringify(id)+','+JSON.stringify(row.id)+')')+'">确认沿用出生资料</button>':''),'沿用出生资料');
}
function applyBirthSource(id,sourceId) {
  const rec=recById(id),source=recById(sourceId);
  if(route.name!=='cast'||route.id!==id||rec?.sealedAtUtc||rec?.recordScope||!isNatalDraft(rec?.draft)||
      !source||source.recordScope||source.kind!=='real')return;
  const from=carriedNatalDraft(source,rec.draft.school);
  if(!from)return;
  const {birthDate,birthTime,birthZone,birthSource,birthOffset,birthLongitude,gender,natalCarriedFrom,birthTimeAssumption}=from;
  const result=commitState(S,save,()=>Object.assign(rec.draft,{birthDate,birthTime,birthZone,birthSource,birthOffset,birthLongitude,gender,natalCarriedFrom,birthTimeAssumption}));
  if(!result.ok){toast(result.error);return;}
  closeSheet();render();
}
function siblingCast(id) {
  const rec=recById(id);if(!rec)return;
  if(rec.recordScope==='OPEN_CASE'){prospective.afterSeal(rec);return;}
  if(!rec.sealedAtUtc){toast('先保存本盘原断');return;}
  const choices=[['SUPPLEMENT','沿原盘补断','同一张盘，另留判断'],['RECAST','重新起卦','同题按本门另起一盘'],
    ['CROSS_METHOD','换法合参','沿用题意与查盘日，先保存另一法']];
  openSheet('<div class="home-menu-links">'+choices.filter(([kind])=>kind!=='SUPPLEMENT'||rec.chart&&!freeChartIssue(rec))
    .map(([kind,title,sub])=>'<button type="button" data-ui-click="'+esc('startSibling('+JSON.stringify(id)+','+JSON.stringify(kind)+')')+
      '"><b>'+title+'</b><small>'+sub+'</small></button>').join('')+'</div>','同题续断');
}
function startSibling(id,kind) {
  const rec=recById(id);
  if(!rec?.sealedAtUtc||rec.recordScope||!['SUPPLEMENT','RECAST','CROSS_METHOD'].includes(kind))return;
  const supplement=kind==='SUPPLEMENT';
  if(supplement&&(!rec.chart||freeChartIssue(rec)))return;
  const nid='P'+((Number(S.seq)||0)+1),now=new Date().toISOString();
  const seen=!!rec.seenOutcomeBeforeCast||projectFreeResults(S.records).some(r=>freeQuestionKey(r)===freeQuestionKey(rec)&&r.status==='done');
  const targetViewDate=calendarDate(rec.sealedViewDate)||calendarDate(rec.chart?.viewDate)||'';
  const revisionOf={kind,sourceId:id,sourceSeal:rec.sealHash||null,sourceSchool:rec.school,knowledgeAtUtc:now,
    targetViewDate:targetViewDate||null};
  const school=kind==='CROSS_METHOD'?(rec.school==='八字'?'紫微':rec.school==='紫微'?'八字':rec.school==='六爻'?'梅花':'六爻'):rec.school;
  const method=kind==='RECAST'&&METHODS[school]?.some(([key])=>key===rec.method)?rec.method:METHODS[school]?.[0]?.[0];
  const natal=['紫微','八字'].includes(school)?carriedNatalDraft(rec,school):null;
  const draft={seed:null,tosses:[],spin:false,gender:'男',school,method,...natal,...(targetViewDate?{targetViewDate}:{})};
  const result=commitState(S,save,()=>{
    S.seq=(Number(S.seq)||0)+1;
    const followUpsAtCast=rec.kind==='real'?availableForReading(S.records,{...rec,castTimeUtc:now}):null;
    const plate=supplement?Object.fromEntries(['chart','chartKind','fp','lu','timeSettings','schoolSettings','school','method','methodLabel','tossRecord',
      'qimenInput','ziweiInput','baziInput','ziweiBirth','baziBirth','dstApplied','sealedViewDate','ziweiAtSeal'].map(key=>[key,rec[key]])):{};
    S.records.push({id:nid,kind:rec.kind,caseId:rec.caseId,caseData:structuredClone(rec.caseData||null),groupId:rec.groupId||rec.id,
      draft,revisionOf,questionSnapshot:structuredClone(rec.questionSnapshot),
      ...(rec.knownAtAsk?{knownAtAsk:rec.knownAtAsk}:{}),
      ...(rec.questionSnapshot?{questionSnapshot:structuredClone(rec.questionSnapshot)}:{}),
      ...(followUpsAtCast?{followUpsAtCast}:{}),
      status:supplement?'reading':'casting',questionText:rec.questionText,questionType:rec.questionType,windowEnd:rec.windowEnd,createdAt:now,
      castTimeUtc:rec.kind==='real'&&!supplement?now:rec.castTimeUtc,castTimeLocked:supplement||rec.castTimeLocked,
      seenOutcomeBeforeCast:seen,reviewedAt:null,...structuredClone(plate)});
  });
  if(!result.ok){toast(result.error);return;}go({name:supplement?'board':'cast',id:nid});
}

let pickedTruth = null;
function renderSettle(id) {
  const rec = resolvedFreeRecord(id); if (!rec) return missingPage();
  if(isSelfReviewOnly(rec))return renderSealed(id);
  if (rec.recordScope === 'OPEN_CASE') return prospective.renderCase({caseId:rec.openCaseId,questionId:rec.openQuestionId,tab:'verify'});
  pickedTruth=rec.settleDraft?.truth || rec.truth || null;
  return topbar(rec.status==='done'?'修订真实结局':'回填真实结局', { name: 'cases' }) + `
  <div class="screen">
    <div class="card">
      <p class="qtext">${esc(rec.questionText)}</p>${questionContractHTML(rec)}
      <div class="small muted" style="margin-top:6px">${esc(rec.school)} · ${esc(chartLabel(rec))} · 期限 ${esc(rec.windowEnd)} · 封存于 ${esc(civilStamp(rec.sealedAtUtc))}（东八区）</div>
      <div class="note">${rec.settlementConflict?'旧案的同题结局有冲突，确认后登记一次，旧条目仍可回看。':'结局适用于同一问的全部原断。以实际发生或确证未发生为准。'}</div>
      <label class="f">真实结局</label>
      <div class="seg" id="seg-truth">
        <button data-v="YES" data-ui-click="pickTruth(this)">成</button>
        <button data-v="NO" data-ui-click="pickTruth(this)">不成</button>
        <button data-v="UNRESOLVED" data-ui-click="pickTruth(this)">未决</button>
      </div>
      <label class="f">发生日期（若已发生）</label>
      <input type="date" id="settle-date">
      <div id="settle-time-row" hidden>
        <label class="f" for="settle-time">发生时刻（东八区，选填）</label>
        <input type="time" id="settle-time">
        <p class="small muted">与封存同日时，可填时刻核对先后。</p>
      </div>
      <label class="f">来源（链接 / 凭证描述）</label>
      <input type="text" id="settle-source" placeholder="例：录用通知邮件，2026-11-20 收到">
      <button class="act primary" data-ui-click="settleCase('${id}')">回填并验课</button>
    </div>
    ${freeOriginalHTML(rec)}
    ${followUpHTML(rec)}
    ${practitionerActions(rec)}
  </div>` + tabbar('cases');
}
function showTruthChoice() {
  const timeRow=document.getElementById('settle-time-row');
  if(timeRow){
    const rec=recById(route.id);
    const date=document.getElementById('settle-date').value;
    timeRow.hidden=pickedTruth!=='YES'||!date||!groupRecords(rec).some(r=>date===civilStamp(r.sealedAtUtc).slice(0,10));
  }
  const css={YES:'on-yes',NO:'on-no',UNRESOLVED:'on-abstain'};
  document.querySelectorAll('#seg-truth button').forEach(btn=>{
    const active=btn.dataset.v===pickedTruth;
    btn.className=active?css[pickedTruth]:'';
    btn.setAttribute('aria-pressed',String(active));
  });
}
function pickTruth(btn) {
  pickedTruth=btn.dataset.v;
  showTruthChoice();
  flushFreeDraft();
}
function settleCase(id) {
  const rec=recById(id); if(!rec || !rec.sealedAtUtc || isSelfReviewOnly(rec)) return;
  if(rec.recordScope==='OPEN_CASE'){prospective.openRecord(rec);return;}
  const truth=pickedTruth, src=document.getElementById('settle-source')?.value.trim()||'', date=document.getElementById('settle-date')?.value||null;
  if(!['YES','NO','UNRESOLVED'].includes(truth)){toast('先选真实结局');return;}
  if(truth!=='UNRESOLVED'&&!src){toast('请给来源，验案要能追溯');return;}
  const now = new Date().toISOString(), end=freeDeadline(rec);
  if(date && (calendarDate(date)!==date || date>civilStamp(now).slice(0,10))){toast('发生日期不能晚于今天');return;}
  const timeField=document.getElementById('settle-time');
  const time=truth==='YES' && date && !timeField?.parentElement.hidden ? timeField?.value||null : null;
  if(time&&Date.parse(date+'T'+time+':00+08:00')>Date.now()){toast('发生时刻不能晚于现在');return;}
  const first=groupRecords(rec).sort((a,b)=>Date.parse(a.castTimeUtc)-Date.parse(b.castTimeUtc))[0]||rec;
  const dateIssue=truth==='YES'?freeEventDateIssue(first,date):'';
  if(dateIssue){toast(dateIssue+'。可先记入回访，再按原题窗口验案。');return;}
  if(truth==='NO'&&Date.now()<end){toast('期限尚未结束，可先记为未决');return;}
  const result=commitState(S,save,()=>{
    recordQuestionOutcome(rec,{truth,date,time,source:src,recordedAtUtc:now});
  });
  if(!result.ok){toast(result.error);return;}
  pickedTruth=null;go({name:'detail',id});
}
function renderDetail(id) { const rec = resolvedFreeRecord(id); if (!rec) return missingPage(); return detailBody(rec, '验课复盘', false); }
function detailBody(rec, title, fromReveal) {
  const j = judge(rec); const tj = timingJudge(rec);
  const dateReview=freeSettlementReview(rec);
  const truthLabel = rec.truth === 'UNRESOLVED' ? '未决' : rec.truth === 'YES' ? '成' : rec.truth === 'NO' ? '不成' : '—';
  return topbar(title, { name: 'cases' }) + `
  <div class="screen">
    <div class="verdict ${j.cls}">${dateReview?esc(dateReview.label):j.label}</div>
    ${(dateReview?.state==='PENDING'||rec.settlementConflict)?`<button type="button" class="act ghost" data-review-event-date data-ui-click="${esc('go('+JSON.stringify({name:'settle',id:rec.id})+')')}">按原题期限重新回填</button>`:''}
    ${boardHTML(rec)}
    <div class="card"><p class="qtext">${esc(rec.questionText)}</p>${questionContractHTML(rec)}${reasoningGuideHTML(rec,true)}${natalMetadataHTML(rec)}${rec.reading?.birthTimeAssumption?'<p class="note">出生时辰为候选假设：'+esc(rec.reading.birthTimeAssumption.time)+'</p>':''}</div>
    <div class="card">
      <h2>原断与应验</h2>
      <div class="small" style="margin-top:6px">你断：<b>${esc(readingLabel(rec))}</b> → 真实：<b>${truthLabel}</b></div>
      ${rec.reading.text ? `<div class="small muted" style="margin-top:6px">你的断语：${esc(rec.reading.text)}</div>` : ''}
      ${rec.reading.timingText ? `<div class="small muted" style="margin-top:4px">你断应期：${esc(rec.reading.timingText)}</div>` : ''}
      ${tj ? `<div class="small" style="margin-top:6px">应期层：${esc(tj.text)}（主${tj.primaryHit === true ? '命中' : tj.primaryHit === false ? '未中' : '未判'}；任一候选${tj.anyHit ? '有命中' : '未命中'}）</div>
        <div class="small muted" style="margin-top:3px">${tj.results.map((c) => `${c.primary ? '主' : '候'} ${esc(c.text || '—')}${c.window ? ` [${c.window[0]}~${c.window[1]}]` : ''} → ${c.hit === null ? '未判' : c.hit ? '命中' : '未中'}`).join(' ｜ ')}</div>` : `<div class="small muted" style="margin-top:6px">应期层：未声明计分窗口或未录发生日 → 不判（只留干支/卦数叙述）。</div>`}

      <hr class="sep">
      <div class="small">真实结局来源：${esc(rec.truthSource ? rec.truthSource.type : '—')}<br>${rec.truthSource && /^https?:/.test(rec.truthSource.ref) ? `<a href="${esc(rec.truthSource.ref)}" target="_blank" rel="noopener">${esc(rec.truthSource.ref)}</a>` : esc(rec.truthSource ? rec.truthSource.ref : '—')}${rec.truthDate ? ` · ${fmtD(rec.truthDate)}` : ''}</div>
      <details class="audit"><summary>保存信息与判据</summary><div class="body">
        caseId ${esc(rec.caseId)} · 门派 ${esc(rec.school)} · 方式 ${esc(rec.methodLabel)}<br>
        sealedAtUtc ${esc(rec.sealedAtUtc)}<br>sealHash ${esc(rec.sealHash)}<br>chartHash ${esc(rec.chartHash)}<br>${esc(sealScopeLabel(rec))}<br>
        口径：全分母 P_all · 弃权不删分母 · 冲突不折叠 · 概率=null · 计分仅认本门注册原法断语（依题目注册判据判定）
      </div></details>
    </div>
    ${followUpHTML(rec)}
    ${practitionerActions(rec)}
    ${rec.kind==='real'&&!rec.importedAsDuplicate?`<button class="act ghost" data-ui-click="go({name:'settle',id:'${rec.id}'})">${rec.status==='done'?'修订真实结局':'回填真实结局'}</button>`:''}
    <div class="card">
      <h2>复盘心得</h2>
      <div class="desc">验案后记下：当时哪一步看对了/看错了？下次同类盘怎么改？不参与计分。</div>
      <textarea id="review-note" placeholder="例：用神取错——把忌神当用神；下次先定世应再取用。">${esc(rec.reviewNote || '')}</textarea>
      <div class="row" style="margin-top:6px"><button class="act ghost" style="width:auto;margin-top:0;padding:8px 14px" data-ui-click="startVoice('review-note')">🎤 语音输入</button><span class="small muted">浏览器语音识别；敏感内容请勿口述</span></div>
      <button class="act ghost" data-ui-click="saveReview('${rec.id}')">保存复盘心得</button>
      <div class="small muted" id="review-saved">${rec.reviewNote ? '已保存' : '未保存'}</div>
    </div>
    <div class="card">
      <h2>标签</h2>
      <div class="row" id="tag-list">${(rec.tags || []).map((t, i) => `<span class="chip purple">${esc(t)} <a data-ui-click="removeTag('${rec.id}',${i})" style="cursor:pointer">×</a></span>`).join('') || '<span class="small muted">还没有标签</span>'}</div>
      <div class="row" style="margin-top:8px"><input type="text" id="tag-input" placeholder="例：应期 / 用神 / 心态 / 门派" style="flex:1"><button class="act ghost" style="width:auto;margin-top:0;padding:9px 14px" data-ui-click="addTag('${rec.id}')">添加</button></div>
    </div>
    ${groupRecords(rec).length > 1 ? `<div class="card">
      <h2>同题多法</h2>
      <div class="small muted">同题 ${groupRecords(rec).length} 盘 · 每法首次原断计入练习统计，补断单独留档。</div>
      ${groupRecords(rec).map((r) => `<div class="spread" style="margin-top:6px"><span class="small">${esc(r.school || '—')} · ${esc(r.methodLabel || '')}</span><span class="chip ${r.status === 'done' ? (judge(r).cls === 'good' ? 'green' : judge(r).cls === 'bad' ? 'red' : 'orange') : ''}">${r.status === 'done' ? judge(r).transition : r.status === 'ready' ? '待揭晓' : r.status === 'waiting' ? '待应期' : r.status}</span></div>`).join('')}
    </div>` : ''}
    ${judge(rec).cls === 'bad' ? `<button class="act ghost" data-ui-click="markReviewed('${rec.id}')">${rec.reviewedAt ? '已复习 · 再标记' : '标记已复习'}</button>` : ''}
    <button class="act ghost" data-ui-click="siblingCast('${rec.id}')">同题续断</button>
    <button type="button" class="paper-link" data-ui-click="openCaseSlip('${rec.id}')">导出案笺</button>
    <button class="act primary" data-ui-click="go({name:'score'})">看我的成绩</button>
    ${fromReveal ? `<button class="act ghost" data-ui-click="go({name:'draw'})">再抽一题</button>` : `<button class="act ghost" data-ui-click="go({name:'cases'})">回卦例本</button>`}
  </div>` + tabbar('cases');
}
function saveReview(id) {
  const rec = recById(id); if (!rec) return;
  const el = document.getElementById('review-note');
  const result=commitState(S,save,()=>{rec.reviewNote=(el?el.value:'').trim();});
  if(!result.ok){toast(result.error);return;}
  toast('复盘心得已保存');
  const s = document.getElementById('review-saved'); if (s) s.textContent = rec.reviewNote ? '已保存' : '未保存';
}

// ——————————————— 成绩 ———————————————
function recentPracticeHTML(projected) {
  const free=projected.filter(r=>r.recordScope!=='OPEN_CASE'&&r.sealedAtUtc&&!r.importedAsDuplicate).map(r=>({
    text:r.questionText,date:r.sealedAtUtc,action:'openCase('+JSON.stringify(r.id)+')',
    state:r.settlementConflict?'结局待核':r.status==='archived'?'已归档 · 待回访':r.status==='done'?'已验':r.status==='ready'?'待揭晓':'待验',
    tags:r.tags||[],scope:'free'}));
  const banked=(S.bankRecords||[]).filter(r=>!r.importedAsDuplicate&&!r.fixture).map(r=>({
    text:r.questionSnapshot?.practiceQuestion||'题库练习',date:r.submittedAtUtc,
    action:'bankAction("openRecord",'+JSON.stringify(r.recordId)+')',state:{PENDING:'待揭晓',INVALID:'揭晓待核'}[bankRevealState(r)]||'已保存',scope:'bank'}));
  const latest=[...free,...banked].sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
  if(!latest)return '';
  const drill=latest.scope==='free'&&latest.tags.some(t=>String(t).includes('应期'))?'timing':null;
  return `<section class="card practice-recent" data-practice-recent><div class="spread"><h2>最近一练</h2><span class="chip">${esc(latest.state)}</span></div>
    <p>${esc(latest.text)}</p><button type="button" class="paper-link" data-ui-click="${esc(latest.action)}">回看这一断</button>
    ${drill?`<button type="button" class="paper-link" data-ui-click="go({name:'drills',drill:'timing',returnTo:{name:'score'}})">下一练：应期</button>`:''}</section>`;
}
function renderScore() {
  const projected=projectFreeResults(S.records);
  const pending=projected.filter(r=>r.recordScope!=='OPEN_CASE'&&!r.importedAsDuplicate&&r.status==='waiting');
  const pendingCount=new Set(pending.map(freeQuestionKey)).size;
  const disputedCount=new Set(pending.filter(r=>r.settlementConflict).map(freeQuestionKey)).size;
  const firsts=firstFreeReadings(projected);

  const settled=firsts.filter(r=>r.status==='done' && isScoredSchool(r) && ['YES','NO'].includes(r.truth));
  const scored=settled.filter(r=>!freeSettlementReview(r)&&!freeChartIssue(r));
  const verificationPending=settled.filter(r=>freeSettlementReview(r)?.state==='PENDING').length;
  const retrospective=settled.filter(r=>freeSettlementReview(r)?.state==='REVIEW').length;
  const E = scored.length;
  const events=new Set(scored.map(freeQuestionKey)).size;
  const issued = scored.filter((r) => r.reading.answer !== 'ABSTAIN').length;
  const correct = scored.filter((r) => r.reading.answer !== 'ABSTAIN' && r.truth !== 'UNRESOLVED' && r.reading.answer === r.truth).length;
  const abstain = E - issued;
  const pct = (n, d) => d ? ((n / d) * 100).toFixed(1) + '%' : '—';
  const enough = events >= MIN_SAMPLE;
  const timingCases = firsts.filter(r=>r.status==='done' && (isScoredSchool(r)||selfMode(r)==='TIMING'&&r.reading?.answer==='TIMING') && !freeSettlementReview(r) && !freeChartIssue(r) && r.truth==='YES' && r.truthDate && getTimingCandidates(r.reading).some(c=>c.window));
  const primaryHits = timingCases.filter((r) => { const tj = timingJudge(r); return tj && tj.primaryHit === true; }).length;
  const anyHits = timingCases.filter((r) => { const tj = timingJudge(r); return tj && tj.anyHit; }).length;
  const byType = {}, bySchool = {};
  for (const r of scored) {
    const k = r.questionType; byType[k] = byType[k] || { E: 0, correct: 0, issued: 0, events:new Set() }; byType[k].E++; byType[k].events.add(freeQuestionKey(r));
    const s = r.school; bySchool[s] = bySchool[s] || { E: 0, correct: 0, issued: 0, events:new Set() }; bySchool[s].E++; bySchool[s].events.add(freeQuestionKey(r));
    if (r.reading.answer !== 'ABSTAIN') { byType[k].issued++; bySchool[s].issued++; if (r.truth !== 'UNRESOLVED' && r.reading.answer === r.truth) { byType[k].correct++; bySchool[s].correct++; } }
  }
  return topbar('我的成绩') + `
  <div class="screen">
    ${recentPracticeHTML(projected)}
    ${bank.coachingHTML()}
    <details class="card score-breakdown"><summary>查看成绩明细</summary><div class="body">
    ${prospective.scoreSection()}
    ${workbooks.scoreSection()}
    ${bank.renderScoreSection()}
    <div class="card" style="padding:10px"><div class="spread"><h2 style="font-size:14px">五门自由练习成绩</h2><span class="chip">本机旧案</span></div></div>
    ${!enough ? `<div class="note">已验 ${events} 个不同事件（${E} 份原断），未达最小样本 ${MIN_SAMPLE} 个事件：<b>样本不足，不下结论</b>。下面数字只作练习记录，不是能力结论。</div>` : `<div class="note">已验 ${events} 个不同事件（${E} 份原断）；正式结论仍须按预注册口径在验证集上判定。</div>`}
    <div class="kpi" style="margin-top:12px">
      <div class="box main"><div class="num">${pct(correct, E)}</div><div class="lbl">已决原断命中率</div></div>
      <div class="box"><div class="num">${pct(issued, E)}</div><div class="lbl">覆盖率</div></div>
      <div class="box"><div class="num">${pct(correct, issued)}</div><div class="lbl">已答准确率</div></div>
    </div>
    <div class="card" style="margin-top:12px">
      <div class="spread"><h2>已决与待验</h2><span class="chip blue">弃权不删分母</span></div>
      <div class="small" style="margin-top:6px">已决原断 ${E} 份 = 已答 ${issued} + 暂不断 ${abstain}；待验 ${pendingCount} 个事件${disputedCount?`（含 ${disputedCount} 个结局冲突）`: ''}</div>
      <div class="small muted" style="margin-top:4px">时间待核 ${verificationPending} 份 · 事后复盘 ${retrospective} 份</div>
      <div class="small muted" style="margin-top:4px">只统计适用原法的同题同法首次原断；修订、重复导入和已知结局后再断另留档，不增加成绩分母。</div>
    </div>
    <div class="card">
      <h2>应期层</h2>
      <div class="small" style="margin-top:6px">有窗口已决 ${timingCases.length} 份原断 · 主应期命中 ${primaryHits}/${timingCases.length} · 任一候选命中 ${anyHits}/${timingCases.length}</div>
      <div class="small muted" style="margin-top:4px">只统计事件已发生、已录日期且原断声明了应期窗口的案卷。${new Set(timingCases.map(freeQuestionKey)).size < MIN_SAMPLE ? ' 样本不足，不下结论。' : ''}</div>
    </div>
    <div class="card">
      <h2>按门派分层</h2>
      ${Object.keys(bySchool).length === 0 ? `<div class="desc">还没有已验案卷。</div>` : Object.entries(bySchool).map(([s, v]) => `<div class="spread" style="margin-top:8px"><span class="small">${esc(s)}</span><span class="small">${v.events.size} 事件 · ${v.correct}/${v.E} 份 · 覆盖 ${pct(v.issued, v.E)}</span></div>`).join('')}
    </div>
    <div class="card">
      <h2>按题型分层</h2>
      ${Object.keys(byType).length === 0 ? `<div class="desc">还没有已验案卷。</div>` : Object.entries(byType).map(([t, v]) => `<div class="spread" style="margin-top:8px"><span class="small">${esc(TYPE_NAMES[t] || t)}</span><span class="small">${v.events.size} 事件 · ${v.correct}/${v.E} 份 · 覆盖 ${pct(v.issued, v.E)}</span></div>`).join('')}
      <div class="small muted" style="margin-top:8px">各层同时报告事件数和原断数，跨层不合并比较。</div>
    </div>
    <div class="card">
      <h2>逐案转移</h2>
      ${scored.length === 0 ? `<div class="desc">去练一题就有记录。</div>` : scored.map((r) => { const j = judge(r); return `<div class="spread" style="margin-top:6px"><span class="small" style="flex:1">${esc(r.caseId)} · ${esc(r.school)}</span><span class="chip ${j.cls === 'good' ? 'green' : j.cls === 'bad' ? 'red' : 'orange'}">${j.transition}</span></div>`; }).join('')}
    </div>
    <button class="act warn" data-ui-click="resetAll()">清空自由练盘与记一问记录</button>
    </div></details>
  </div>` + tabbar('score');
}
function resetAll() {
  if(!confirm('清空自由练盘与「记一问」的记录？时事待验和题库练习记录会保留。'))return;
  const result=commitState(S,save,()=>{S.records=S.records.filter(row=>row.recordScope==='OPEN_CASE');});
  if(!result.ok){toast(result.error);return;}
  go({name:'home'});
}

document.addEventListener('change', (e) => { if (e.target && e.target.id === 'ask-type') askElig(); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const el = e.target && e.target.closest ? e.target.closest('[data-kbd-click]') : null;
  if (!el) return;
  e.preventDefault();
  el.click();
});

// iOS ignores interactive-widget=resizes-content: only the visual viewport shrinks.
function syncKeyboardInset() {
  const vv = window.visualViewport;
  if (!vv) return;
  const inset = Math.round(window.innerHeight - vv.height - (vv.offsetTop || 0));
  const open = Number.isFinite(inset) && inset > 80;
  document.documentElement.style.setProperty('--kb-inset', `${open ? inset : 0}px`);
  document.body.classList.toggle('kb-open', open);
  if (!open) return;
  const el = document.activeElement;
  if (!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
  const r = el.getBoundingClientRect();
  if (r.bottom > vv.height - 12 || r.top < 0) {
    const top = Math.max(12, Math.round(vv.height * 0.18));
    window.scrollBy(0, r.top - top);
  }
}
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncKeyboardInset);
  window.visualViewport.addEventListener('scroll', syncKeyboardInset);
}
document.addEventListener('focusin', (e) => {
  if (!document.body.classList.contains('kb-open')) return;
  if (!e.target || !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  setTimeout(() => syncKeyboardInset(), 60);
});

const bank = createBankModule({
  appVersion: APP_VERSION,
  getState: () => S,
  save: () => save(),
  saveOrWarn: () => saveOrWarn(),
  go: (r) => go(r),
  bindLoadedPack: (version) => {
    if (!bankRoutes.has(route.name) || route.packVersion || history.state?.woxSheet) return;
    route = {...route, packVersion:version};
    writePageHistory('replaceState', route, history.state?.parent);
  },
  rememberPickerQuery: (query) => {
    if (route.name !== 'bank') return;
    route = {...route, pickerQuery:query};
    writePageHistory('replaceState', route, history.state?.parent);
  },
  rerender: () => render(),
  onDataLoaded: () => refreshDataPage([...bankRoutes,'home','score','cases','library','drills']),
  esc, toast, sha256, topbar, tabbar, openSheet, closeSheet,
  legalFooter: () => appFooter(),
  downloadJson,
  getQimen: () => qimenEngine,
  getLunar: () => lunar,
  getGanzhi: () => ganzhi,
  getTimeSettings: () => timeSettings,
  chartPresetLink:()=>chartPresetLink(),
  getRoute:()=>route,
  shiftedLocalDate,
});

const prospective = createProspective({getState:()=>S,save,go,rerender:render,onDataLoaded:()=>refreshDataPage(['openbank','opencase','openrecord','score','cases']),esc,toast,sha256,topbar,tabbar,legalFooter:appFooter,boardHTML,followUpHTML});
window.prospectiveAction=(name,arg)=>prospective.action(name,arg);
window.prospectiveInput=(qid,key,value)=>prospective.input(qid,key,value);
window.prospectiveInfo=()=>prospective.info();
let workbookChartView=null;
function applyChartSettings(preset) {
  const parent=route.returnTo;
  if (['board','bankflow','casebatchcard','workbook'].includes(parent?.name)) {
    const result=commitState(S,save,()=>{
      S.bankDisplayPrefs={...S.bankDisplayPrefs,...preset.display};
      const draft=S.bankDrafts?.[parent.cardId];
      if (draft && !draft.submittedRecordId) draft.ziweiLayer=preset.display.ziweiLayer;
    });
    if (!result.ok) toast(result.error);
    return result.ok;
  }
  const keys=['xiaowo-time-settings','xiaowo-school-settings'];
  const old=keys.map(key=>localStorage.getItem(key));
  try {
    localStorage.setItem(keys[0],JSON.stringify(preset.time));
    localStorage.setItem(keys[1],JSON.stringify(preset.school));
    const result=commitState(S,save,()=>{S.bankDisplayPrefs={...S.bankDisplayPrefs,...preset.display};S.bankMeta??={};S.bankMeta.defaultMethodPresetId=preset.id;});
    if (!result.ok) throw Error(result.error);
    timeSettings={...preset.time};
    schoolSettings={...preset.school};
    return true;
  } catch (error) {
    for (const [i,key] of keys.entries()) {
      try { if(old[i]===null)localStorage.removeItem(key);else localStorage.setItem(key,old[i]); } catch {}
    }
    toast('盘式未能套用，请检查本机存储');
    return false;
  }
}

function chartPresetLink() {
  const action='go('+JSON.stringify({name:'chartpresets',returnTo:route})+')';
  return '<div class="chart-tools"><button type="button" class="chip" data-chart-presets data-ui-click="'+esc(action)+'">我的盘式</button></div>';
}
const chartPresets=createChartPresets({
  getState:()=>S, getSettings:()=>({time:timeSettings,school:schoolSettings,display:S.bankDisplayPrefs||{}}),
  applySettings:applyChartSettings, save, topbar, tabbar, esc, toast,
  renderPage:(reason)=>{
    if (reason==='applied' && ['board','cast','bankflow','casebatchcard','workbook'].includes(route.returnTo?.name)) returnToPage(route.returnTo);
    else render();
  },
});
window.chartPresetAction=(kind,id)=>chartPresets.action(kind,id);

function renderWorkbookChart(c, proposedDate, sealed=false) {
  const b=c.birth;
  const selected=calendarDate(proposedDate)===proposedDate&&proposedDate>=b.date&&proposedDate<='2023-08-08'
    ? proposedDate : '2023-06-21';
  const instant=new Date(b.date+'T'+b.clock+':00'+b.offset);
  const offset=Number(b.offset.slice(1,3))*60+Number(b.offset.slice(4,6));
  const options={instant, gender:b.gender, timeMode:'CIVIL', dayBoundary:'ZI', utcOffsetMinutes:b.offset[0]==='-'?-offset:offset};
  try {
    const isZW=c.method==='紫微';
    const rendered=isZW ? ziweiEngine({...options,yearDivide:'normal'}) : baziEngine({...options,asOfDate:new Date(selected+'T12:00:00Z')});
    const chart=rendered.chart;
    workbookChartView={id:'WORKBOOK-CHART',contestView:true,contestSealed:sealed,chart,chartKind:isZW?'ziwei':'bazi',ziweiInput:rendered.input,
      ziweiViewDate:selected,baziInput:isZW?null:rendered.input,contestBirthLabel:b.date+' '+b.statedTime,methodLabel:'按题设排参考盘',
      castTimeUtc:instant.toISOString(),timeSettings:{...TIME_DEFAULTS},
      ...(isZW?{ziweiBirth:{timeZone:b.zone}}:{baziBirth:{timeZone:b.zone}})};
    const html=isZW?ziweiBoardHTML(workbookChartView):baziBoardHTML(workbookChartView);
    return (sealed?'':chartPresetLink())+'<section class="card practice-chart-settings"><div class="practice-date-row"><label class="f" for="workbook-view-date">'+(sealed?'原查盘日期':'查盘日期')+'</label>'+
      '<input id="workbook-view-date" type="date" '+(sealed?'readonly ':'')+'min="'+esc(b.date)+'" max="2023-08-08" value="'+esc(selected)+'" data-ui-change="workbookAction(\'date\',this.value)"></div>'+
      (sealed?'':chartDateSteps(esc,selected,date=>'workbookAction("date",'+JSON.stringify(date)+')',b.date,'2023-08-08'))+
      '<details class="audit"><summary>题设与排盘口径</summary><div class="body">'+esc(b.place+' · '+b.zone+' · '+b.offset+'。以题设当地钟时或时辰入盘；'+(b.branchOnly?'所取时辰中点仅用于计算。':'')+
       '参考盘用民用时、晚子换日于 23 时，紫微以正月初一换年；流派口径以原卷为准。')+'</div></details></section>'+html;
  }catch(e){
    workbookChartView=null;
    return '<section class="card"><h2>暂未排出参考盘</h2><p>可核对原卷资料，用自己的盘继续作答。</p></section>';
  }
}
const workbooks=createWorkbooks({getState:()=>S,save,go,getRoute:()=>route,rerender:render,topbar,tabbar,esc,toast,chartHTML:renderWorkbookChart,openSheet,closeSheet});
window.workbookOpen=(scope)=>workbooks.open(scope,false,null,['drills','classicstudy'].includes(route.name)?{...route}:null);
window.workbookAction=(kind,arg)=>workbooks.action(kind,arg);
window.workbookNote=(id,value)=>workbooks.note(id,value);
const weeklyStudy=createWeeklyStudy({getState:()=>S,save,go,rerender:render,topbar,tabbar,esc,toast,books:workbooks,downloadJson,getRoute:()=>route,openSheet});
window.weeklyAction=(kind,week)=>weeklyStudy.action(kind,week);
window.weeklyImport=input=>weeklyStudy.importPeer(input);
const library=createLibrary({esc,rerender:render,onDataLoaded:()=>refreshDataPage(['library','contest','contestreader','bankcredits'])});
window.reloadLibraryCatalog=()=>library.init(true);
window.libraryCatalogInfo=()=>library.info();
window.searchLibrary=value=>library.search(value);
window.clearLibrarySearch=()=>library.clearSearch();
window.reloadContestReader=()=>library.reloadReader();

const sealingIds = new Set();
function captureCastValues(rec) {
  if(!rec||rec.sealedAtUtc||!['casting','reading'].includes(rec.status))return;
  const d=ensureDraft(rec);d.castValues??={};
  for(const el of document.querySelectorAll('#cast-area input[id], #cast-area select[id]')){
    if(/^(?:zw-birth-|birth-)/.test(el.id))continue;
    d.castValues[el.id]=el.type==='checkbox'?el.checked:el.value;
  }
  syncZiweiInputs(d);
}
function flushFreeDraft() {
  flushFollowUpDraft();
  const rec=recById(route.id), before=JSON.stringify(route.name==='ask'?askDraftFor():rec?.draft||rec?.readingDraft||rec?.settleDraft);
  if(route.name==='cast' && rec&&!rec.sealedAtUtc)captureCastValues(rec);
  else if(route.name==='board' && rec?.status==='reading' && document.getElementById('reading-text')){
    rec.readingDraft={...rec.readingDraft,text:document.getElementById('reading-text').value,answer:pickedAnswer,
      evidenceSteps:Object.fromEntries(GUIDE_FIELDS.map(([key])=>[key,document.getElementById('evidence-'+key)?.value||''])),
      timingCandidates:[...document.querySelectorAll('#timing-rows .timing-row')].map(row=>({text:row.querySelector('.tc-text').value,window:[row.querySelector('.tc-t0').value,row.querySelector('.tc-t1').value],primary:row.querySelector('input[type=radio]').checked}))};
  } else if(route.name==='ask' && document.getElementById('ask-text')){
    storeAskDraft(askForm());
  } else if(route.name==='settle' && rec && document.getElementById('settle-source')){
    rec.settleDraft={truth:pickedTruth,source:document.getElementById('settle-source').value,date:document.getElementById('settle-date').value,
      time:document.getElementById('settle-time').value};
  } else return;
  const after=JSON.stringify(route.name==='ask'?askDraftFor():route.name==='cast'?rec.draft:route.name==='board'?rec.readingDraft:rec.settleDraft);
  if(before!==after)save();
}
function restoreFreeDraft() {
  const rec=route.name==='settle'?resolvedFreeRecord(route.id):recById(route.id);
  if(route.name==='cast' && rec){
    for(const [id,value] of Object.entries(rec.draft?.castValues||{})){
      if(/^(?:zw-birth-|birth-)/.test(id))continue;
      const e=document.getElementById(id);if(!e || !e.closest('#cast-area'))continue;
      if(e.type==='checkbox')e.checked=!!value;else e.value=value;
    }
    if(rec.draft)updateBirthInput(rec,rec.draft);
  }
  if(route.name==='ask')restoreAskForm();
  if(route.name==='settle' && rec){
    const d=rec.settleDraft||{date:calendarDate(rec.truthDate),time:rec.truthTime,source:rec.truthSource?.ref};
    for(const [id,value] of [['settle-date',d.date],['settle-time',d.time],['settle-source',d.source]]){const e=document.getElementById(id);if(e)e.value=value||'';}
  }
  if(route.name==='settle')showTruthChoice();
}
for(const event of ['input','change']) document.addEventListener(event,e=>{
  if(e.target.id==='ask-confirm-text'&&route.name==='ask'){flushFreeDraft();return;}
  if(e.target.matches('#follow-up-note,#follow-up-source,#follow-up-day')){flushFollowUpDraft();return;}
  if(!['ask','cast','board','settle'].includes(route.name) || !e.target.closest('.screen'))return;
  if(e.target.id==='settle-date'){
    document.getElementById('settle-time').value='';
    showTruthChoice();
  }
  flushFreeDraft();
  if(route.name==='cast'){const rec=recById(route.id),btn=document.getElementById('paipan-btn');if(btn&&rec)btn.disabled=!canPaipan(rec.draft);}
});


function currentNatalBirth(rec){return rec?.chartKind==='bazi'?rec.baziBirth||null:rec?.chartKind==='ziwei'?rec.ziweiBirth||null:null;}
function questionContractHTML(rec){
  const q=rec.questionSnapshot;if(!q?.selfMode)return '';
  return '<div class="question-contract" data-question-contract><p class="small">问法：'+esc(SELF_MODES[selfMode(rec)])+'</p>'+(q.criterion?'<p class="note">验案条件：'+esc(q.criterion)+'</p>':'')+(q.originalQuestion&&q.originalQuestion!==rec.questionText?'<details class="audit"><summary>原始问法</summary><p class="open-preserve">'+esc(q.originalQuestion)+'</p></details>':'')+'</div>';
}
function natalMetadataHTML(rec){
  const b=rec.chartKind==='bazi'?rec.baziBirth:rec.chartKind==='ziwei'?rec.ziweiBirth:null;
  if(!b)return '';
  return '<p class="small">出生资料：'+esc([b.date,b.time,b.timeZone==='LEGACY_UTC8'?'东八区旧版口径'+(rec.dstApplied?'（夏令时）':''):b.timeZone,b.utcOffsetMinutes==null?'':utcOffsetLabel(b.utcOffsetMinutes),b.source?'出处：'+b.source:'出处未填'].filter(Boolean).join(' · '))+'</p><p class="small">原断查盘日：'+esc(rec.sealedViewDate||'未指定')+'</p>';
}
function offsetLabel(minutes){return 'UTC'+(minutes>=0?'+':'−')+String(Math.floor(Math.abs(minutes)/60)).padStart(2,'0')+':'+String(Math.abs(minutes)%60).padStart(2,'0');}

const NATAL_FACT_LABELS={yearPillar:'年柱',monthPillar:'月柱',dayPillar:'日柱',hourPillar:'时柱',dayun:'大运',liunian:'流年',mingGong:'命宫',shenGong:'身宫',fiveElementsClass:'五行局',decadal:'大限',yearly:'流年宫'};
function comparisonBasis(rec){return JSON.stringify({school:rec.draft?.school,gender:rec.draft?.gender,birthDate:rec.draft?.birthDate,birthZone:rec.draft?.birthZone,birthLongitude:rec.draft?.birthLongitude,date:rec.draft?.comparisonDate,timeSettings,schoolSettings});}
function natalComparisonHTML(rec){
  const saved=rec.draft?.candidateComparison;if(!saved)return '';
  if(saved.basis!==comparisonBasis(rec))return '<p class="note">排盘口径或出生资料已改变，请重新生成候选对比。</p>';
  const c=saved.result,common=Object.entries(c.commonFacts),label=k=>NATAL_FACT_LABELS[k]||k;
  return '<section class="candidate-results"><h3>'+esc(c.asOfDate)+' · '+c.rows.length+' 个候选分支</h3><p class="note">'+(c.allResolved?'全部候选均完成计算。':'有候选未能计算，下列共同项仅覆盖已算出的子集。')+' 此表是盘面事实对比；事业、财运等断语仍须说明本门规则和条件。</p><h4>共同盘面事实</h4>'+(common.length?'<ul>'+common.map(([k,v])=>'<li>'+esc(label(k))+'：'+esc(v)+'</li>').join('')+'</ul>':'<p>没有全部相同的已比较字段。</p>')+'<p class="small">差异项：'+esc(c.differingKeys.map(label).join('、')||'无')+'</p>'+c.rows.map((row,i)=>'<details class="audit"><summary>'+esc(row.time)+' · '+(row.offsetMinutes==null?'偏移未定':offsetLabel(row.offsetMinutes))+' · '+(row.status==='RESOLVED'?'已排盘':'未完成')+'</summary><div class="body">'+(row.error?'<p class="note">'+esc(row.error)+'</p>':Object.entries(row.facts).map(([k,v])=>'<p class="small">'+esc(label(k))+'：'+esc(v)+'</p>').join(''))+(row.status==='RESOLVED'?'<button class="act ghost" data-ui-click="'+esc('useNatalCandidate('+JSON.stringify(rec.id)+','+i+')')+'">以此候选继续研习</button>':'')+'</div></details>').join('')+'</section>';
}
function compareNatal(id){
  const rec=recById(id);if(!rec||rec.sealedAtUtc)return;captureCastValues(rec);
  const asOfDate=document.getElementById('candidate-date')?.value||rec.draft.comparisonDate;
  try{
    const result=natalCandidateComparison({draft:rec.draft,asOfDate,timeSettings,schoolSettings,baziEngine,ziweiEngine});
    const saved=commitState(S,save,()=>{rec.draft.comparisonDate=asOfDate;rec.draft.candidateComparison={basis:comparisonBasis(rec),result};});
    if(!saved.ok){toast(saved.error);return;}
    document.getElementById('natal-comparison').innerHTML=natalComparisonHTML(rec);
  }catch(e){toast(e.message);}
}
function useNatalCandidate(id,index){
  const rec=recById(id),saved=rec?.draft?.candidateComparison;
  if(!saved||saved.basis!==comparisonBasis(rec)){toast('资料已变，请重新生成候选');return;}
  const row=saved.result.rows[index];if(row?.status!=='RESOLVED')return;
  const result=commitState(S,save,()=>{const d=rec.draft;d.birthTime=row.time;d.birthOffset=row.offsetMinutes;d.targetViewDate=saved.result.asOfDate;d.viewDate=d.targetViewDate;d.birthTimeAssumption={birthDate:d.birthDate,birthZone:d.birthZone,time:row.time,offsetMinutes:row.offsetMinutes,asOfDate:saved.result.asOfDate,label:'候选时辰，非已确认出生时间'};d.castValues??={};d.castValues['zw-birth-time']=row.time;d.castValues['birth-offset']=String(row.offsetMinutes);rec.baziViewDate=d.viewDate;rec.ziweiViewDate=d.viewDate;});
  if(!result.ok){toast(result.error);return;}render();toast('已选候选，核对后排盘；保存时保留假设标记');
}
function readingOptions(rec){
  if(rec.questionSnapshot?.kind==='TIMING')return rec.questionSnapshot.options;
  const mode=selfMode(rec);
  if(mode==='COMPARE')return [{value:'A',label:rec.questionSnapshot.optionA},{value:'B',label:rec.questionSnapshot.optionB}];
  if(mode==='INTERPRET')return [{value:'INTERPRET',label:'保存阶段解读'}];
  if(mode==='TIMING')return [{value:'TIMING',label:'以主应期窗口为判断'}];
  return [{value:'YES',label:rec.recordScope==='OPEN_CASE'?'是':'成'},{value:'NO',label:rec.recordScope==='OPEN_CASE'?'否':'不成'}];
}
function readingLabel(rec){return rec.questionSnapshot?.selfMode?selfReadingLabel(rec):answerLabel(rec.reading?.answer);}
const GUIDE_FIELDS=[['observation','盘面事实','先记录实际出现的爻、星、宫、干支或运限，不预填吉凶。'],['method','原法与出处','写所用规则、书名篇章或应用参考条目。'],['support','支持判断的依据','哪条盘面事实，通过哪条规则支持判断？'],['opposition','相反证据','盘面哪些因素反对这个判断？'],['conditions','适用条件与未知项','资料缺失、流派分歧、条件改变后如何重看？']];
function reasoningGuideHTML(rec,readonly=false){
  const reading=readonly?rec.reading:rec.readingDraft||rec.reading||{},steps=reading.evidenceSteps||{};
  const editable=!readonly&&!rec.sealedAtUtc&&rec.status==='reading';
  return (editable?methodPickerHTML(S.chartPresets,rec.methodSource,{id:'reading-method-source',action:'setReadingMethodSource('+JSON.stringify(rec.id)+',this.value)',esc}):methodSourceHTML(rec.methodSource,esc))+'<details class="audit reasoning-guide"><summary>推导笔记：盘面 → 原法 → 证据 → 判断</summary><div class="body"><p class="small muted">逐步记录自己的推导；应用参考供查阅，笔记不会自动认证为原法结论。</p>'+GUIDE_FIELDS.filter(([key])=>!readonly||steps[key]).map(([key,label,hint])=>'<label class="f" for="evidence-'+key+'">'+label+'</label>'+(readonly?'<p class="open-preserve">'+esc(steps[key])+'</p>':'<textarea id="evidence-'+key+'" rows="2" maxlength="1800" placeholder="'+esc(hint)+'">'+esc(steps[key]||'')+'</textarea>')).join('')+(reading.chartNotes?.length?'<h4>盘面标注</h4>'+reading.chartNotes.map((n,i)=>'<div class="chart-note" data-chart-note-index="'+i+'"><p class="small open-preserve">'+esc(n.fact)+' · '+esc(n.role)+'：'+esc(n.text)+'</p>'+(editable?'<div class="row"><button type="button" class="chip" data-ui-click="'+esc('editChartNote('+JSON.stringify(rec.id)+','+i+')')+'">编辑</button><button type="button" class="chip" data-ui-click="'+esc('confirmChartNoteRemoval('+JSON.stringify(rec.id)+','+i+')')+'">删除</button></div>':'')+'</div>').join(''):'')+'</div></details>';
}
function freeMethodActual(rec){
  const relevant=({'六爻':['liuyaoConvention'],'紫微':['ziweiYearDivide','dstMode'],'八字':['baziQiYunDays','dstMode'],'奇门':['qimenSchool']})[rec.school]||[];
  const settings=Object.fromEntries(relevant.filter(k=>rec.schoolSettings?.[k]!=null).map(k=>[k,rec.schoolSettings[k]]));
  const birth=rec.baziBirth||rec.ziweiBirth;
  const input=rec.baziInput||rec.ziweiInput||rec.qimenInput||{};
  const time={...rec.timeSettings,...(birth?{timeZone:birth.timeZone,utcOffsetMinutes:birth.utcOffsetMinutes}:{})};
  for(const key of ['timeMode','longitudeDeg','dayBoundary','utcOffsetMinutes'])if(input[key]!=null)time[key]=input[key];
  if(time.timeMode==='CIVIL')delete time.longitudeDeg;
  if(birth?.timeZone&&birth.timeZone!=='LEGACY_UTC8')delete settings.dstMode;
  if(rec.baziInput?.qiYunDays!=null)settings.baziQiYunDays=rec.baziInput.qiYunDays;
  if(rec.ziweiInput?.yearDivide)settings.ziweiYearDivide=rec.ziweiInput.yearDivide;
  return {school:rec.school,method:rec.method,chartKind:rec.chartKind,timeSettings:time,schoolSettings:settings,
    chartDate:rec.sealedViewDate||rec.baziViewDate||rec.ziweiViewDate||''};
}
function setReadingMethodSource(id,presetId){
  const rec=recById(id);if(!rec||rec.sealedAtUtc||rec.status!=='reading'||presetId==='__CURRENT')return;
  const preset=S.chartPresets?.find(p=>p.id===presetId);if(presetId&&!preset)return;
  flushFreeDraft();
  const result=commitState(S,save,()=>{rec.methodSource=methodSnapshot(preset,freeMethodActual(rec));});
  if(!result.ok){toast(result.error);return;}render();
}
window.setReadingMethodSource=setReadingMethodSource;
const CHART_NOTE_ROLES=['用神／主体','支持证据','相反证据','应期线索','待核'];
function chartNoteControls(rec,fact){
  if(rec.sealedAtUtc||rec.status!=='reading')return '';
  return '<hr class="sep"><label class="f" for="chart-note-role">这处盘面的作用</label><select id="chart-note-role"><option>用神／主体</option><option>支持证据</option><option>相反证据</option><option>应期线索</option><option>待核</option></select><label class="f" for="chart-note-text">解释与依据</label><textarea id="chart-note-text"></textarea><button class="act primary" data-ui-click="'+esc('saveChartNote('+JSON.stringify(rec.id)+','+JSON.stringify(fact)+')')+'">记入推导笔记</button>';
}
function saveChartNote(id,fact){
  const rec=recById(id);if(!rec||rec.sealedAtUtc||rec.status!=='reading')return;
  const text=document.getElementById('chart-note-text')?.value.trim(),role=document.getElementById('chart-note-role')?.value;
  if(!text){toast('请写下此处盘面的解释');return;}flushFreeDraft();
  const result=commitState(S,save,()=>{rec.readingDraft??={};rec.readingDraft.chartNotes??=[];rec.readingDraft.chartNotes.push({fact,role,text:text.slice(0,1800)});});
  if(!result.ok){toast(result.error);return;}renderChartNotes(rec.readingDraft.chartNotes.length-1);toast('盘注已记入推导笔记');
}
function editableChartNote(id,index){
  const rec=recById(id);
  return rec&&!rec.sealedAtUtc&&rec.status==='reading'&&Number.isInteger(index)&&index>=0&&rec.readingDraft?.chartNotes?.[index]?rec:null;
}
function editChartNote(id,index){
  const rec=editableChartNote(id,index);if(!rec)return;
  flushFreeDraft();const note=rec.readingDraft.chartNotes[index];
  openSheet('<p class="small open-preserve">'+esc(note.fact)+'</p><label class="f" for="chart-note-role">这处盘面的作用</label><select id="chart-note-role">'+CHART_NOTE_ROLES.map(role=>'<option'+(role===note.role?' selected':'')+'>'+esc(role)+'</option>').join('')+'</select><label class="f" for="chart-note-text">解释与依据</label><textarea id="chart-note-text" maxlength="1800">'+esc(note.text)+'</textarea><button type="button" class="act primary" data-ui-click="'+esc('updateChartNote('+JSON.stringify(id)+','+index+')')+'">保存盘注</button>','修改盘注');
}
function updateChartNote(id,index){
  const rec=editableChartNote(id,index);if(!rec)return;
  const text=document.getElementById('chart-note-text')?.value.trim(),role=document.getElementById('chart-note-role')?.value;
  if(!text||!CHART_NOTE_ROLES.includes(role)){toast('请填写解释并选择作用');return;}
  flushFreeDraft();
  const result=commitState(S,save,()=>{Object.assign(rec.readingDraft.chartNotes[index],{text:text.slice(0,1800),role});});
  if(!result.ok){toast(result.error);return;}renderChartNotes(index);
}
function confirmChartNoteRemoval(id,index){
  const rec=editableChartNote(id,index);if(!rec)return;
  flushFreeDraft();const note=rec.readingDraft.chartNotes[index];
  openSheet('<p class="small open-preserve">'+esc(note.fact)+' · '+esc(note.text)+'</p><p>只删除这条尚未封存的盘注。</p><button type="button" class="act warn" data-ui-click="'+esc('deleteChartNote('+JSON.stringify(id)+','+index+')')+'">确认删除盘注</button><button type="button" class="act ghost" data-ui-click="closeSheet()">保留</button>','删除盘注');
}
function deleteChartNote(id,index){
  const rec=editableChartNote(id,index);if(!rec)return;
  flushFreeDraft();
  const result=commitState(S,save,()=>{rec.readingDraft.chartNotes.splice(index,1);});
  if(!result.ok){toast(result.error);return;}renderChartNotes(Math.max(0,index-1));
}
function renderChartNotes(index){
  closeSheet();render();
  const guide=document.querySelector('.reasoning-guide');if(guide)guide.open=true;
  document.querySelector('[data-chart-note-index="'+index+'"]')?.scrollIntoView({block:'nearest'});
}
function practitionerActions(rec){
  if(rec.kind!=='real'||rec.recordScope)return '';
  return '<div class="card"><h3>另记一问</h3><button class="act ghost" data-ui-click="'+esc('newSubjectQuestion('+JSON.stringify(rec.id)+')')+'">同一人另开一问</button></div>';
}
function openSupplement(id){
  const rec=recById(id);if(!rec?.sealedAtUtc)return;
  const panel=document.querySelector('[data-follow-up]');if(panel){panel.open=true;panel.scrollIntoView({block:'start',behavior:'smooth'});panel.querySelector('textarea')?.focus();toast('沿用原盘追加回访，原断保持封存');}
}
function newSubjectQuestion(id){
  const rec=recById(id);if(!rec||rec.kind!=='real'||rec.recordScope)return;
  if(hasAskDraft(S.askDraft)){toast('已有未完成的新问，请先完成或清空原草稿');go({name:'ask'});return;}
  const birth=carriedNatalDraft(rec,rec.school),q=rec.questionSnapshot||{};
  if(birth){delete birth.targetViewDate;delete birth.viewDate;}
  const result=commitState(S,save,()=>{S.askDraft={text:'',type:'',mode:'EVENT',deadline:'',known:'',subjectAlias:q.subjectAlias||'',subjectAliasConfirmed:q.subjectAlias||'',subjectId:q.subjectId||rec.caseId,...(birth?{birthDraft:{...birth,school:rec.school,method:rec.method}}:{})};});
  if(!result.ok){toast(result.error);return;}go({name:'ask'});
}


Object.assign(window, { showBookRecovery, downloadRecoveryRaw, confirmBookRecovery, discardAskDraft, confirmDiscardAskDraft, changeAskSubject, editChartNote, updateChartNote, confirmChartNoteRemoval, deleteChartNote, changeAskMode, compareNatal, useNatalCandidate, saveChartNote, newSubjectQuestion, openSupplement, undoAskTemplate, saveBirthDraft, setUsageCounts, downloadPlainBook, exportEncryptedBook, downloadEncryptedBook, restoreEncryptedBook, showPrivacyClear, confirmPrivacyClear, beginVoice, exportConflictBook, loadCurrentBook, setBaziView, saveFollowUp, downloadFollowUp, showHomeMenu, go, returnToPage, drawCase, drawSpecific, pickSubject, submitAsk, pickSchool, changeMethod, tossCoin, resetToss, paipan, pickAnswer, sealReading, pickTruth, settleCase, openCase, resetAll, pickGender, syncZiweiDraft, setZiweiYear, setZiweiDate, toggleSound, saveReview, setTimeMode, setLongitude, setDayBoundary, addTimingCandidate, removeTimingCandidate, markTimingPrimary, closeSheet, filterCases, toggleFavFilter, toggleFavorite, addTag, removeTag, startVoice, showZiweiPalace, showQimenPalace, setLiuyaoConvention, setZiweiYearDivide, setBaziQiYun, setQimenSchool, setDstMode, importCasesFile, importBookFile, exportBook, toggleBookStatus, markFreeLine, focusFreeLine, downloadCaseTemplate, deleteImportedCase, setCaseSchool, setCaseStatus, markReviewed, siblingCast, saveOrWarn, resolveBookImport, copyBuildInfo });
window.bankAction = (name, arg) => bank.action(name, arg);
window.bankInput = (kind, key, value) => bank.inputDraft(kind, key, typeof value === 'object' && value !== null ? value.value : (value ?? ''));
window.bankPackInfo = () => bank.packInfo();
window.bankEventAware = () => bank.eventAwareResult();
const uiActionNames=["showBookRecovery","downloadRecoveryRaw","confirmBookRecovery","discardAskDraft","confirmDiscardAskDraft","changeAskSubject","editChartNote","updateChartNote","confirmChartNoteRemoval","deleteChartNote","changeAskMode","compareNatal","useNatalCandidate","saveChartNote","newSubjectQuestion","openSupplement","undoAskTemplate", "saveBirthDraft", "setUsageCounts", "addTag", "addTimingCandidate", "bankAction", "bankEventAware", "bankInput", "bankPackInfo", "beginVoice", "changeMethod", "chartPresetAction", "clearLibrarySearch", "closeSheet", "confirmPrivacyClear", "copyBuildInfo", "deleteImportedCase", "downloadCaseTemplate", "downloadEncryptedBook", "downloadFollowUp", "downloadPlainBook", "drawCase", "drawSpecific", "exportBook", "exportConflictBook", "exportEncryptedBook", "filterCases", "focusFreeLine", "go", "importBookFile", "importCasesFile", "libraryCatalogInfo", "loadCurrentBook", "markFreeLine", "markReviewed", "markTimingPrimary", "openCase", "paipan", "pickAnswer", "pickGender", "pickSchool", "pickSubject", "pickTruth", "prospectiveAction", "prospectiveInfo", "prospectiveInput", "reloadContestReader", "reloadLibraryCatalog", "removeTag", "removeTimingCandidate", "resetAll", "resetToss", "resolveBookImport", "restoreEncryptedBook", "returnToPage", "saveFollowUp", "saveOrWarn", "saveReview", "sealReading", "searchLibrary", "setBaziQiYun", "setBaziView", "setCaseSchool", "setCaseStatus", "setDayBoundary", "setDstMode", "setLiuyaoConvention", "setLongitude", "setQimenSchool", "setTimeMode", "setZiweiDate", "setZiweiYear", "setZiweiYearDivide", "settleCase", "showHomeMenu", "showPrivacyClear", "showQimenPalace", "showZiweiPalace", "siblingCast", "startVoice", "submitAsk", "syncZiweiDraft", "toggleBookStatus", "toggleFavFilter", "toggleFavorite", "toggleSound", "tossCoin", "weeklyAction", "weeklyImport", "workbookAction", "workbookNote", "workbookOpen"];
installUiActions({...Object.fromEntries(uiActionNames.map(name=>[name,window[name]])),confirmAsk,confirmResetToss,startSibling,chooseBirthSource,applyBirthSource,
  setReadingMethodSource,saveCasePublicNote,openCaseSlip,previewCaseSlip,printCaseSlip,downloadCaseSlip,printCurrentSlip:()=>printSlipArticle(document.querySelector("#modal .print-slip"))},document,()=>toast("操作未完成，请返回后重试"));
writePageHistory('replaceState', route, history.state?.parent);
if (bankRoutes.has(route.name) && route.packVersion) bank.restoreNavigation(route);
else bank.init();
countUsage('app_open',sectionForRoute(route));
render();
prospective.init();
library.init();

// —— 草稿离页补存（刷新/切换底栏/隐藏页面）——
for (const ev of ['pagehide', 'beforeunload']) {
  window.addEventListener(ev, () => { flushFreeDraft(); try { bank.flushDraft(); } catch (e) {} });
}
window.addEventListener('storage',e=>{
  if(e.storageArea===localStorage && e.key===INTRO_EXPOSURE_KEY)refreshIntroExposures();
  if(e.storageArea===localStorage && (e.key===LSKEY || e.key===null))observeBookStorage();
});
window.addEventListener('pageshow',()=>{observeBookStorage();refreshIntroExposures();});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { stopVoice(); flushFreeDraft(); try { bank.flushDraft(); } catch (e) {} }
  else {observeBookStorage();refreshIntroExposures();}
});
