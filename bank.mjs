import {methodSnapshot} from './core/method-provenance.mjs';
import {methodPickerHTML,methodSourceHTML} from './core/method-provenance-ui.mjs';
import {hasIntroExposure} from './core/demo-exposure.mjs';
import {countUsage} from './core/usage-counts.mjs';
import {commitState} from './core/prospective.mjs?v=R10.6.0';
import {sealBankOriginal,sealBankReveal,bankRevealState,bankRecordForDraft,bankBatchRecords,bankBatchSourceId} from './core/record-integrity.mjs?v=R10.6.0';

const WORKBUDDY_ANSWER_SOURCE = null;
// bank.mjs — 云笈万象 R9.2 · 时象题库 v3.0.0 多领域 + v3.1.0 人物只读接入层
// 负责：题包校验、四段八步练习、单法判断先存/合参后揭晓、调用 practice-scorer、
// 记录快照、复盘、到期复习、成绩分栏、导出/导入合并。
// 不修改题包源文件；V 卷不进入应用；隐藏答案只作自学防偷看，不称严格盲测。
import { DRILLS, drillLesson, drillLessonHTML, snapshotHasMarkup } from './core/case-tools.mjs?v=R10.6.0';
import { calendarDate, chartDateSteps } from './core/chart-date.mjs';
import { ASPECTS, natalAspects, computeTransits, transitWindow } from './core/western-view.mjs?v=R10.5.7';
import { notebookAttrs } from './core/notebook-search.mjs';
import { latestPracticeDraft } from './core/practice-resume.mjs';
import { REVIEW_TAGS, FUSION_REASONS, FUSION_DIFFERENCES, distinctReviewTags, pairedFusionGain, practiceLearningSummary, practiceReviewDue, practiceReviewCompleted, forwardHoldEventKey, isForwardHold, practiceEventKey } from './core/practice-learning.mjs?v=R10.6.0';
import { qimenReferences } from './core/chart-references.mjs';
import { hexReferenceHTML, flightHTML, qimenReferenceHTML } from './core/chart-references-ui.mjs';
import { hexagramFromBits } from './core/bagua.mjs';
import { buildMeihuaChart, meihuaTimeGua } from './core/meihua.mjs';
import {contributorRows} from './core/source-attribution.mjs';
import { questionProvenance, matchesOrigin, ORIGIN_LABELS, sourceLink } from './core/question-provenance.mjs';

export const BANK_MODULE_VERSION = 'R10.6.0';
const PACK_ROOT = 'bank/practice-delivery/';
const PACK_ROOT_NEXT = 'bank/practice-delivery-r96/';
const PACK_CHOICE_EPOCH = 'R9.9.12-v3.1.8';
const FALLBACK_ACTIVE = {"packId": "PBL-PRACTICE-TECH-EQUITY", "version": "v3.3.0-launch.1", "path": "v3.3.0-launch.1/", "label": "科技投资 · 经典十案", "manifestSha256": "69894015afaf9caf18de2a768bba4880ba85b3f033393d9e80f561f2ced5dfef"};
const FIXTURE_PACK_ID = 'PBL-PRACTICE-FIXTURES';
const REGISTERED_QIMEN_RULES = ['六儀擊刑', '三奇入墓', '門迫', '五不遇時', '九星伏吟', '八門伏吟', '九星反吟', '八門反吟'];

const MODE_NAMES = { BINARY: '二元判断', RULE_APPLICATION: '规则练习', ANALYSIS: '辨析分析' };
const TARGET_NAMES = {
  PRINCIPAL_IN_WINDOW: '本金·期限内到账',
  FULL_CLAIM_IN_WINDOW: '本息全额·期限内到账',
  EVENTUAL_FULL: '最终本息全额',
  rule_diagnosis: '规则诊断',
  clause_family: '条款族诊断',
  AUDIT_TARGET_REVERSE_ENGINEERED: '目标反推审计',
  AUDIT_WINDOW_BINDING: '审计·窗口绑定',
  AUDIT_INTEREST_UNPAID: '审计·利息未付',
  AUDIT_ANNOUNCEMENT_PROXY: '审计·公告代理',
  PROFITABLE_FORWARD_HOLD: '股票求财·持有期正收益',
  PLAN_TARGET_POSITIVE_RETURN: '谋事求财·目标正收益',
  YES_SIDE_BET_PROFITABLE: '预测市场·YES 押注盈利',
  BAZI_ANNUAL_TEN_GOD_CATEGORY: '八字·流年十神',
  ZIWEI_SOUL_MAJOR_STARS: '紫微·命宫主星',
  ZIWEI_SOUL_BRANCH: '紫微·命宫地支',
  ZIWEI_YEARLY_MUTAGEN_JI: '紫微·流年化忌',
  WESTERN_NATAL_ASC_SIGN: '西占·上升星座',
  ZIWEI_BODY_MAJOR_STARS: '紫微·身宫主星',
  ZIWEI_BODY_PALACE_NAME: '紫微·身宫宫位',
  ZIWEI_DECADAL_GANZHI: '紫微·大限干支',
  ZIWEI_YEARLY_MUTAGEN_LU: '紫微·流年化禄',
  WESTERN_NATAL_MOON_SIGN: '西占·月亮星座',
  WESTERN_NATAL_SUN_HOUSE: '西占·太阳落宫',
  WESTERN_TRANSIT_TIGHTEST_PLANET: '西占·事件年最紧行运',
  PERSON_PUBLIC_EVENT_OCCURRENCE: '人物公开事件·是否发生',
};
const OPTION_NAMES = {
  NO_MATCHED_RECEIPT_RULE: '无匹配到账条款',
  ROLE_LOCATION_UNRESOLVED: '角色定位未决',
  ROLE_UNRESOLVED: '角色未决',
  TEXT_PREDICATE_UNRESOLVED: '文本谓词未决',
  SEASONAL_SUBJECT_UNRESOLVED: '季节主体未决',
  CONDITIONAL_RECEIPT_JUDGMENT: '条件到账判断',
  RECEIPT_CONDITIONAL: '条件到账',
  RECEIPT_DETERMINED: '可判到账',
  RECEIPT_UNRESOLVED_TEXT: '到账文本未决',
  RECEIPT_UNRESOLVED_SEASON: '到账季节未决',
  NONE: '无',
  LITIGATION_ONLY: '仅诉讼',
  EFFORT_ONLY: '仅催收动作',
  RESISTANCE_ONLY: '仅阻力',
  EFFORT_AND_LITIGATION_ONLY: '仅催收与诉讼',
  SEASONAL_SUBJECT_UNBOUND: '季节主体未绑定',
};
const ORIGIN_NAMES = {
  HISTORICAL_RECOMPUTATION_CONSTRUCTED_QUESTION: '历史重算·构造事前问',
  HISTORICAL_RECOMPUTATION_SIMULATED_QUIET_CAST: '历史重算·模拟静占（切点前24h，非真实起卦）',
  HISTORICAL_RECOMPUTATION: '历史重算·已故公开人物命盘（非真实起卦）',
  PUBLIC_RECORD_PRACTICE: '历史案例练习',
};
const MODE_NAMES_PERSON = { RULE_APPLICATION: '读盘练习', BINARY: '人物判断' };
const DOMAIN_ZH = { PERSON: '人物', DEBT: '债务', EQUITY: '股权', PREDICTION_MARKET: '预测市场', TECH_EQUITY: '股权投资' };
const GROUP_ZH = { STAR: '星运', BUSINESS: '商业', POLITICS: '政治' };
const METHOD_ZH = { BAZI: '八字', ZIWEI: '紫微', WESTERN: '西占', QIMEN: '奇门', MEIHUA: '梅花' };
const METHOD_DEFS = [
  { key: 'PACK_QIMEN', name: '题库历史原盘', school: '奇门', provenance: 'PACK_HISTORICAL_SNAPSHOT', note: '题包内与提问时刻绑定的时家奇门四柱盘快照，只读不重算。' },
  { key: 'PACK_MEIHUA', name: '题库历史梅花盘', school: '梅花', provenance: 'PACK_HISTORICAL_SIMULATED_QUIET_CAST', note: '题包切点/结算前 24 小时模拟静占；不是当时真实起卦。' },
  { key: 'PACK_BAZI_AUDIT', name: '题包八字盘（快照）', school: '八字', provenance: 'PACK_CHART_SNAPSHOT', note: '题包快照：四柱、日主与流年干支；不在本机重算，外国出生盘时区见题包。' },
  { key: 'PACK_ZIWEI_AUDIT', name: '题包紫微盘（快照）', school: '紫微', provenance: 'PACK_CHART_SNAPSHOT', note: '题包快照：十二宫、命宫主星与流年四化；本机重算缺时区字段，本题只读快照。' },
  { key: 'PACK_WESTERN_AUDIT', name: '题包西占盘（快照）', school: '西占', provenance: 'PACK_CHART_SNAPSHOT', note: '题包快照：行星黄经、宫位、ASC 与宫头；只读绘制本命盘，不补算。' },
  { key: 'RECOMPUTED_QIMEN', name: '按约定重算', school: '奇门', provenance: 'RECOMPUTED_QIMEN', note: '本机 qimen-core 按题包同一时刻/口径重算，并与快照对表。' },
  { key: 'CURRENT_QIMEN', name: '当前真实起卦·奇门', school: '奇门', provenance: 'CURRENT_CAST_QIMEN', note: '以现在为起卦时刻另起一盘；不是历史原盘，只作补法。' },
  { key: 'CURRENT_MEIHUA', name: '当前真实起卦·梅花', school: '梅花', provenance: 'CURRENT_CAST_MEIHUA', note: '以现在为起卦时刻按时间起梅花卦；不是历史原盘，只作补法。' },
];
const GATE_EL = { 休门: '水', 生门: '土', 伤门: '木', 杜门: '木', 景门: '火', 死门: '土', 惊门: '金', 开门: '金' };
const GONG_EL = { 1: '水', 2: '土', 3: '木', 4: '木', 5: '土', 6: '金', 7: '金', 8: '土', 9: '火' };
const SHENG5 = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE5 = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const QIMEN_STEM_EL = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const QIMEN_STEM_YANG = { 甲: true, 乙: false, 丙: true, 丁: false, 戊: true, 己: false, 庚: true, 辛: false, 壬: true, 癸: false };
const BOARD_NOTE_ROLES = {use:'取用', support:'支持', oppose:'相悖'};
const PALACE_NAMES = { 1: '坎一宫', 2: '坤二宫', 3: '震三宫', 4: '巽四宫', 5: '中五宫', 6: '乾六宫', 7: '兑七宫', 8: '艮八宫', 9: '离九宫' };
const PALACE_ORDER = ['9', '2', '7', '6', '1', '8', '3', '4'];

function stripPrefix(value, prefix) { return String(value ?? '').replace(prefix, '').trim(); }
function normalizeCell(value) { return String(value ?? '').split('\n').map((s) => s.trim()).filter(Boolean).join(' / '); }
function dateInput(iso) { if (!iso) return ''; const d = new Date(iso); if (!Number.isFinite(d.getTime())) return ''; return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function addDaysIso(days) { return new Date(Date.now() + days * 86400000).toISOString(); }
function shortHash(hash) { return hash ? `${hash.slice(0, 10)}…${hash.slice(-6)}` : '—'; }
function parseShaFile(text) {
  return String(text || '').split(/\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const m = line.match(/^([0-9a-f]{64})\s+\*?(.+)$/i);
    return m ? { hash: m[1].toLowerCase(), path: m[2].trim() } : null;
  }).filter(Boolean);
}
function stableKeys(value) {
  if (Array.isArray(value)) return value.map(stableKeys);
  if (value && typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value).sort()) out[k] = stableKeys(value[k]);
    return out;
  }
  return value;
}
function sameJson(a, b) { return JSON.stringify(stableKeys(a)) === JSON.stringify(stableKeys(b)); }
const WESTERN_SIGNS = ['白羊', '金牛', '双子', '巨蟹', '狮子', '处女', '天秤', '天蝎', '射手', '摩羯', '水瓶', '双鱼'];
function signOfLon(lon) { const v = ((Number(lon) % 360) + 360) % 360; return WESTERN_SIGNS[Math.floor(v / 30)] || '—'; }
function degInSign(lon) { const v = ((Number(lon) % 360) + 360) % 360; return (v % 30).toFixed(2); }

export function createBankModule(ctx) {
  const { getState, save, saveOrWarn, go, rerender, esc, toast, sha256, topbar, tabbar, openSheet, closeSheet, legalFooter } = ctx;
  const B = { status: 'loading', error: null, pack: null, active: null, integrity: null, lastLoadedAtUtc: null, display: null, ruleBinding: null, fixtures: null };
  const ui = { pickerTab: 'event', pickerTabReady: false, prefsReady: false, wxPoint: null, pickerQuery: '', pickerMethod: '', pickerStatus: '', pickerTopic: '', pickerMode: '', expandedCases: new Set(), judgeMethod: '' };
  let activeDraft = null;

  function S() { return getState(); }
  function ensureState() {
    const s = S();
    if (!Array.isArray(s.bankRecords)) s.bankRecords = [];
    if (!Number.isFinite(Number(s.bankSeq))) s.bankSeq = 0;
    if (!s.bankDrafts || typeof s.bankDrafts !== 'object') s.bankDrafts = {};
    if (!s.bankMeta || typeof s.bankMeta !== 'object') s.bankMeta = {};
    if (!s.bankDisplayPrefs || typeof s.bankDisplayPrefs !== 'object') s.bankDisplayPrefs = {};
    if (!['event', 'chart', 'fusion', 'analysis'].includes(s.bankDisplayPrefs.pickerTab)) s.bankDisplayPrefs.pickerTab = 'event';
    if (!['natal', 'decadal', 'yearly'].includes(s.bankDisplayPrefs.ziweiLayer)) s.bankDisplayPrefs.ziweiLayer = 'natal';
    if (typeof s.bankDisplayPrefs.ziweiZoom !== 'boolean') s.bankDisplayPrefs.ziweiZoom = false;
    if (!Array.isArray(s.bankReveals)) s.bankReveals = [];
    if (!s.bankCaseBatches || typeof s.bankCaseBatches !== 'object') s.bankCaseBatches = {};
    return s;
  }
  function records() { return ensureState().bankRecords; }
  function recordById(id) { return records().find((r) => r.recordId === id) || null; }
  function nowIso() { return new Date().toISOString(); }
  function newId(prefix) { const rnd = globalThis.crypto?.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36); return String(prefix || 'ID') + '-' + rnd; }
  function persist() { return save(); }
  function persistOrWarn() { return saveOrWarn ? saveOrWarn() : save(); }
  function pack() { return B.pack; }
  function packCard(cardId) { return B.pack?.cardById.get(cardId) || null; }
  function packCase(caseId) { return B.pack?.caseById.get(caseId) || null; }
  function isJudgmentCard(card) { return !!(card?.judgmentOnly || card?.excludedFromMethodAccuracy || card?.scoringEligibility === 'HUMAN_JUDGMENT_ONLY'); }
  function judgmentNoteHTML(card) {
    if (!isJudgmentCard(card)) return '';
    if (isTechEquityCard(card)) return card.mode === 'ANALYSIS'
      ? '<div class="note">股权投资择时题：按当前奇门或梅花起盘写下判断与条件；揭晓后只做复盘，不计对错。</div>'
      : '<div class="note">股权投资判断题：只判是/否；本卡不进入方法准确率，也不构成方法效度证据。</div>';
    return '<div class="note">人类判断卡：只判是/否；本卡不进入方法准确率，也不构成方法效度证据。</div>';
  }
  function isPersonCard(card) { return String(card?.domain || B.pack?.caseById.get(card?.caseId)?.domain || '').toUpperCase() === 'PERSON'; }
  function isQimenCard(card) { return /QIMEN/i.test(String(card?.method || '')) || /^QIMEN_/.test(String(card?.targetType || '')) || (card?.mode === 'RULE_APPLICATION' && ['rule_diagnosis', 'clause_family'].includes(card?.targetType)); }
  function isFixturePack() { return !!B.pack?.fixturePack; }
  function isFixtureRecord(record) { return !!record?.fixture || record?.pack?.packId === FIXTURE_PACK_ID; }
  function cardInputMissing(card) {
    return card?.inputState === 'MISSING' || (Array.isArray(card?.missingInputs) && card.missingInputs.length > 0);
  }
  function displayCase(caseId) { return B.display?.cases?.[caseId] || null; }
  function targetName(key) { return B.display?.targets?.[key] || TARGET_NAMES[key] || key || '—'; }
  function modeName(key) { return B.display?.modes?.[key] || MODE_NAMES[key] || key || '—'; }
  function modeTextFor(mode, ref) {
    if (mode === 'ANALYSIS' && (isTechEquityCard(ref) || isTechRecord(ref))) return '择时复盘';
    return modeName(mode);
  }
  function domainName(key) { return B.display?.domains?.[key] || key || '—'; }
  function topicName(key) { return B.display?.topics?.[key] || key || ''; }
  function originOf(card) { return questionProvenance(card, packCase(card.caseId) || {}, B.pack || {}); }
  function originFilter() { return ensureState().bankDisplayPrefs.pickerOrigin || 'PROJECT_ORIGINAL'; }
  function sourceDetails(p, revealed = false) {
    if (!p) return '';
    const link = x => { const s = sourceLink(x); return s ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>` : ''; };
    const background = (p.backgroundSources || []).map(s => revealed ? link(s) : esc(s.title)).join(' · ');
    return `<details class="audit question-source"><summary>题目来源</summary><div class="body">
      <div>${esc(p.label || ORIGIN_LABELS[p.kind] || '来源待补')}${p.author ? ` · 编题：${esc(p.author)}` : ''}</div>
      ${p.workTitle ? `<div>${esc(p.workTitle)}</div>` : ''}
      ${contributorRows(p.contributors).filter(([label])=>label!=='原作者').map(([label,name])=>`<div>${esc(label)}：${esc(name)}</div>`).join('')}
      ${p.questionSource ? `<div>原题出处：${revealed ? link(p.questionSource) : esc(p.questionSource.title)}</div>` : ''}
      ${background ? `<div>事实资料：${background}</div>` : ''}
      ${revealed && (p.outcomeSources || []).length ? `<div>结局依据：${p.outcomeSources.map(link).join(' · ')}</div>` : ''}
    </div></details>`;
  }
  function terminalDetails(t) {
    if (!t) return '';
    const names = {IPO:'IPO 上市',LIQUIDATION:'破产清算',OTHER_TERMINAL:'其他终局',DUE_UNDECIDED:'到期未决'};
    return `<div class="terminal-facts"><div>本题所问：${esc(names[t.terminalType] || t.terminalType || '—')}</div><div>实际终局：${esc(names[t.terminalOutcome] || t.terminalOutcome || '—')}</div></div>`;
  }
  async function loadDisplay(root = PACK_ROOT) {
    try { return JSON.parse(await fetchText(`${root}DISPLAY-MAP.json`)); } catch (e) { return null; }
  }
  async function loadRuleBinding() {
    try {
      const text = await fetchText(`${PACK_ROOT_NEXT}qimen-rule-binding-v2/QIMEN-RULE-BINDING.json`);
      const doc = JSON.parse(text);
      doc.__fileSha256 = await sha256(text);
      return doc;
    } catch (e) { return null; }
  }
  async function loadFixtures() {
    try { return JSON.parse(await fetchText(`${PACK_ROOT_NEXT}fixtures-v1/fixtures.json`)); } catch (e) { return null; }
  }
  function ruleBindingMeta() {
    const r = B.ruleBinding;
    return r ? {
      schemaVersion: r.schemaVersion || null, ruleRef: r.ruleBundleRef || null,
      ruleVersion: r.ruleVersion || null, generatedAtUtc: r.generatedAtUtc || null,
      fileSha256: r.__fileSha256 || null,
      chosenProfile: r.profiles?.chosen || null, alternateProfile: r.profiles?.alternate || null,
    } : null;
  }
  function qimenInputKey(chart) {
    const fp = chart?.fourPillars || [];
    if (fp.length < 4 || !fp[0] || !fp[1] || !fp[2] || !fp[3] || !chart?.ju || !chart?.xunshou) return null;
    return `QP1|${fp[0]}|${fp[1]}|${fp[2]}|${fp[3]}|${chart.ju}|${chart.xunshou}`;
  }
  function qimenMissingHeavenStems(chart) {
    return (chart?.palaces || [])
      .filter((p) => !String(p.heavenStem ?? '').trim())
      .map((p) => ({ palace: Number(p.palace), earthStem: p.earthStem ?? null }));
  }
  function evaluateQimenRules(card, chart, methodKey) {
    const meta = ruleBindingMeta();
    const basePillars = chart?.fourPillars || [];
    const base = {
      methodKey, cardId: card?.cardId || null, caseId: card?.caseId || null,
      chartProvenance: chart?.provenance || null, chartFourPillars: chart?.fourPillars || null,
      chartXunshou: chart?.xunshou || null, chartJu: chart?.ju || null,
      dayGan: basePillars[2] ? String(basePillars[2]).charAt(0) : null,
      timeGan: basePillars[3] ? String(basePillars[3]).charAt(0) : null,
      xunshou: chart?.xunshou || null,
      currentInstrumentDerived: String(chart?.xunshou || '').trim().slice(-1) || null,
      checkedAtUtc: nowIso(), rule: meta,
      plate: 'HEAVEN', earthPlateUsed: false,
      matched: false, inputKeyMatch: false, dayGanMatch: false, timeGanMatch: false,
      xunshouMatch: false, currentInstrumentMatch: false, juMatch: false,
      yearGanZhiMatch: false, monthGanZhiMatch: false, dayGanZhiMatch: false, timeGanZhiMatch: false,
    };
    if (!/QIMEN/i.test(String(methodKey))) {
      return { ...base, status: 'METHOD_NOT_BOUND', message: '该法不引用奇门结构性规则输出。', details: [`当前方法 ${methodKey}。`] };
    }
    if (!B.ruleBinding) {
      return { ...base, status: 'MISSING_RULE', message: '题包未提供 QIMEN-RULE-BINDING v2；本宫不自行推断。', details: [] };
    }
    if (!chart) return { ...base, status: 'NO_CHART', message: '盘面不存在，无法判断规则是否适用。', details: [] };
    const inputKey = qimenInputKey(chart);
    if (chart.provenance !== 'PACK_HISTORICAL_SNAPSHOT') {
      return {
        ...base, status: 'NOT_APPLICABLE', reason: 'NO_BOUND_RESULT_FOR_CHART_INPUT', inputKey, inputMatch: false,
        message: '当前起卦无绑定结果（不适用）', detail: '题包未提供该盘的结构性规则输出',
        details: [`盘源：${chart.label || chart.provenance || methodKey}。不套用历史题包或任何案例的规则输出。`],
      };
    }
    const missing = qimenMissingHeavenStems(chart);
    if (missing.length) {
      return {
        ...base, status: 'MISSING_INPUT', reason: 'HEAVEN_STEM_MISSING', inputKey: null, inputMatch: false,
        missingPalaces: missing,
        message: `缺天盘干：${missing.map((x) => `${x.palace}宫`).join('、')}；结构性规则不适用。`,
        detail: `同宫地盘干 ${missing.map((x) => `${x.palace}宫${x.earthStem || '—'}`).join('、')} 仅作反例保留，不得替代天盘干。`,
        details: ['不得用同宫地盘干、默认天盘干或相邻宫天盘干代入。'],
      };
    }
    if (!inputKey) {
      return { ...base, status: 'INPUT_MISMATCH', inputKey, inputMatch: false, message: '盘面四柱/局/旬首不完整，无法按盘面输入绑定。', details: [] };
    }
    const bound = B.ruleBinding.byInputKey?.[inputKey] || null;
    if (!bound) {
      return {
        ...base, status: 'NOT_APPLICABLE', reason: 'NO_BOUND_RESULT_FOR_CHART_INPUT', inputKey, inputMatch: false,
        message: '当前起卦无绑定结果（不适用）', detail: '题包未提供该盘的结构性规则输出',
        details: [`inputKey ${inputKey} 不在 QIMEN-RULE-BINDING v2 的 byInputKey 内；不按 caseId 套用历史结果。`],
      };
    }
    const fp = chart.fourPillars || [];
    const clock = bound.chartClock || {};
    const diffs = [];
    if (clock.fourPillars) {
      for (const [i, k] of ['year', 'month', 'day', 'time'].entries()) {
        if (clock.fourPillars[k] !== fp[i]) diffs.push(`四柱 ${k} ${clock.fourPillars[k] || '—'} ≠ 盘面 ${fp[i] || '—'}`);
      }
    }
    if (clock.ju && clock.ju !== chart.ju) diffs.push(`局 ${clock.ju} ≠ 盘面 ${chart.ju}`);
    if (clock.xunshou && clock.xunshou !== chart.xunshou) diffs.push(`旬首 ${clock.xunshou} ≠ 盘面 ${chart.xunshou}`);
    if (diffs.length) {
      return { ...base, status: 'INPUT_MISMATCH', inputKey, inputMatch: false, message: '盘面输入与规则绑定条件不一致，不套用该绑定。', details: diffs };
    }
    const cardRO = card?.reference?.ruleOutputs || null;
    if (cardRO && cardRO.inputKey !== inputKey) {
      return {
        ...base, status: 'INPUT_MISMATCH', inputKey, cardRuleInputKey: cardRO.inputKey ?? null, inputMatch: false,
        message: '本卡题包规则输出与盘面输入不一致，不套用。',
        details: [`卡内 ${cardRO.inputKey || '—'} ≠ 盘面 ${inputKey}`],
      };
    }
    const chosen = bound.chosen || {};
    const alternate = bound.alternate || {};
    const outputs = cardRO ? (cardRO.outputs || []) : (chosen.outputs || []);
    const alternateOutputs = cardRO ? (cardRO.alternateOutputs || []) : (alternate.outputs || []);
    const sourceDisagreement = cardRO?.sourceDisagreement || bound.sourceDisagreement || { present: false, note: '' };
    const earthPlateFallback = cardRO?.earthPlateFallback || bound.earthPlateFallback || { used: false, candidates: [] };
    if (earthPlateFallback.used) {
      return {
        ...base, status: 'EARTH_PLATE_USED', inputKey, inputMatch: false,
        message: '题包规则输出声明使用了地盘干替代天盘干；本应用拒绝消费该输出。', details: [],
      };
    }
    const clockMatch = {
      yearGanZhi: !clock.fourPillars || clock.fourPillars.year === fp[0],
      monthGanZhi: !clock.fourPillars || clock.fourPillars.month === fp[1],
      dayGanZhi: !clock.fourPillars || clock.fourPillars.day === fp[2],
      timeGanZhi: !clock.fourPillars || clock.fourPillars.time === fp[3],
      ju: !clock.ju || clock.ju === chart.ju,
      xunshou: !clock.xunshou || clock.xunshou === chart.xunshou,
      dayGan: !clock.dayGan || clock.dayGan === base.dayGan,
      timeGan: !clock.timeGan || clock.timeGan === base.timeGan,
      currentInstrument: !clock.currentInstrument || clock.currentInstrument === base.currentInstrumentDerived,
    };
    return {
      ...base, status: 'BOUND', inputKey, inputMatch: true,
      dayGan: clock.dayGan || base.dayGan, timeGan: clock.timeGan || base.timeGan,
      xunshou: clock.xunshou || base.xunshou,
      currentInstrumentDerived: clock.currentInstrument || base.currentInstrumentDerived,
      matched: true, inputKeyMatch: true,
      dayGanMatch: clockMatch.dayGan, timeGanMatch: clockMatch.timeGan,
      xunshouMatch: clockMatch.xunshou, currentInstrumentMatch: clockMatch.currentInstrument,
      juMatch: clockMatch.ju,
      yearGanZhiMatch: clockMatch.yearGanZhi, monthGanZhiMatch: clockMatch.monthGanZhi,
      dayGanZhiMatch: clockMatch.dayGanZhi, timeGanZhiMatch: clockMatch.timeGanZhi,
      ruleRef: meta?.ruleRef || null, ruleVersion: meta?.ruleVersion || null,
      profile: chosen.profile || meta?.chosenProfile || null,
      alternateProfile: alternate.profile || meta?.alternateProfile || null,
      chosenScope: chosen.scope || null, alternateScope: alternate.scope || null,
      outputs, alternateOutputs, sourceDisagreement, earthPlateFallback,
      unavailableRules: cardRO?.unavailableRules || bound.unavailableRules || [],
      renderedFrom: cardRO ? 'CARD_REFERENCE_RULE_OUTPUTS' : 'QIMEN_RULE_BINDING_V2',
      bindingCaseIds: bound.caseIds || [], bindingCardIds: bound.cardIds || [],
      note: cardRO?.note || 'App 直接消费题包规则对象；按盘面输入匹配绑定，禁止按案例编号套用历史结果，禁止本地重算或用地盘干替代天盘干。',
      message: '盘面输入与题包规则绑定一致，按题包规则输出展示。',
    };
  }
  function qimenRuleBindingsOf(draft) {
    if (!draft) return {};
    if (!draft.qimenRuleBindings || typeof draft.qimenRuleBindings !== 'object') {
      draft.qimenRuleBindings = draft.jixingBindings && typeof draft.jixingBindings === 'object' ? draft.jixingBindings : {};
      delete draft.jixingBindings;
    }
    return draft.qimenRuleBindings;
  }
  function ensureQimenRuleBinding(draft, card, methodKey) {
    if (!draft || !methodKey || !String(methodKey).includes('QIMEN')) return null;
    const store = qimenRuleBindingsOf(draft);
    if (store[methodKey]) return store[methodKey];
    const chart = draft.charts?.[methodKey];
    if (!chart) return null;
    const binding = evaluateQimenRules(card, chart, methodKey);
    store[methodKey] = binding;
    return binding;
  }
  function qimenBindingFor(card, chart, methodKey, record, draft) {
    if (record) {
      const saved = record.jixing?.bindings?.[methodKey] || record.qimenRuleBinding?.bindings?.[methodKey] || record.jixingSnapshot?.bindings?.[methodKey];
      if (saved) return saved;
      return {
        status: 'SNAPSHOT_MISSING', methodKey, message: '本记录保存时未含规则绑定快照；不回填当前规则版本。',
        details: ['重开时只恢复原盘与记录内绑定，不读取另一版本替换。'], rule: record.jixing?.rule || record.qimenRuleBinding?.rule || record.jixingSnapshot?.rule || null,
      };
    }
    if (!chart) return { status: 'NO_CHART', methodKey, message: '盘面不存在，无法判断规则是否适用。', details: [] };
    const cached = qimenRuleBindingsOf(draft)[methodKey];
    if (cached) return cached;
    return evaluateQimenRules(card, chart, methodKey);
  }
  function methodDef(key) { return METHOD_DEFS.find((m) => m.key === key) || null; }
  function isTechEquityPack() { return B.pack?.packId === 'PBL-PRACTICE-TECH-EQUITY'; }
  function isTechEquityCard(card) { return card?.questionType === 'TECH_EQUITY_EXIT'; }
  function isTechRecord(record) { return record?.pack?.packId === 'PBL-PRACTICE-TECH-EQUITY'; }
  function isTechPaymentPending(record) {
    return isTechRecord(record) && record?.questionSnapshot?.mode === 'BINARY'
      && record?.labelAtReveal?.status === 'UNKNOWN';
  }
  function methodCodeFor(key, card) {
    const k = String(key || '');
    if (k.includes('QIMEN')) return 'QIMEN';
    if (k.includes('MEIHUA')) return 'MEIHUA';
    if (k.includes('ZIWEI')) return 'ZIWEI';
    if (k.includes('WESTERN')) return 'WESTERN';
    if (k.includes('BAZI')) return 'BAZI';
    return card?.method || null;
  }
  function caseRevealRecords(card) {
    if (!isTechEquityCard(card)) return [];
    return records().filter((r) => r.caseId === card.caseId
      && r.pack?.packId === B.pack?.packId && r.pack?.version === B.pack?.version
      && r.cardId !== card.cardId && !!r.labelAtReveal);
  }
  function uniqueRecords(list) {
    const seen = new Set();
    return list.filter((r) => r && !seen.has(r.recordId) && (seen.add(r.recordId), true));
  }
  function labelStatusText(s) { return s === 'RESOLVED' ? '已核' : s === 'UNKNOWN' ? '未决' : (s || '—'); }
  function focusAnswer(kind, arg) {
    setTimeout(() => {
      const key = String(arg).split('|')[0];
      const hit = [...document.querySelectorAll('button,select')].find((b) => String(b.getAttribute('data-ui-click') || b.getAttribute('data-ui-change') || '').includes(`${kind}','${arg}`))
        || document.getElementById(`method-value-${key}`);
      if (hit) hit.focus();
    }, 0);
  }
  function methodBasisPlaceholder(key) {
    if (/ZIWEI/i.test(key)) return '例：命宫/身宫、三方四正、运限落宫、本命/流年四化……';
    if (/WESTERN/i.test(key)) return '例：ASC、行星落宫、行运相位与 orb、宫头口径……';
    if (/QIMEN/i.test(key)) return '例：值符/值使落宫、用神取法、旬空/击刑、目标口径……';
    if (/BAZI/i.test(key)) return '例：日主、十神、流年干支、目标口径……';
    return '例：本门读盘依据、目标口径、期限判断……';
  }
  function methodEngineLabel(m) {
    const s = String(m || '').toUpperCase();
    if (!s) return '—';
    if (s.includes('IZTRO') || s.includes('ZIWEI')) return '紫微';
    if (s.includes('QIMEN')) return '奇门';
    if (s.includes('BAZI')) return '八字';
    if (s.includes('WESTERN') || s.includes('ASTRONOMY')) return '西占';
    if (s.includes('MEIHUA')) return '梅花';
    return m;
  }
  function sourceLabel(def) {
    return {
      PACK_HISTORICAL_SNAPSHOT: '题包历史盘',
      PACK_HISTORICAL_SIMULATED_QUIET_CAST: '题包模拟静占',
      PACK_CHART_SNAPSHOT: '题包快照',
      RECOMPUTED_QIMEN: '按约定重算',
      CURRENT_CAST_QIMEN: '当前起卦（不适用历史盘）',
      CURRENT_CAST_MEIHUA: '当前起卦（不适用历史盘）',
    }[def?.provenance] || def?.name || '盘源';
  }
  function sourceShortLabel(def) {
    if (def?.provenance === 'PACK_CHART_SNAPSHOT') return '题包盘';
    if (def?.provenance === 'PACK_HISTORICAL_SNAPSHOT') return '题库历史原盘';
    if (def?.provenance === 'PACK_HISTORICAL_SIMULATED_QUIET_CAST') return '题包模拟静占';
    return sourceLabel(def);
  }
  function sourceTag(def) {
    const p = String(def?.provenance || '');
    if (p.startsWith('PACK_')) return '题包';
    if (p.startsWith('CURRENT')) return '补法';
    return '本机';
  }
  function primarySourceOf(defs) {
    return defs.find((d) => d.provenance === 'PACK_HISTORICAL_SNAPSHOT' || d.provenance === 'PACK_CHART_SNAPSHOT' || d.provenance === 'PACK_HISTORICAL_SIMULATED_QUIET_CAST') || defs[0] || null;
  }
  function dropMethodState(draft, key) {
    invalidateSynthesis(draft);
    delete draft.charts[key];
    if (draft.qimenRuleBindings) delete draft.qimenRuleBindings[key];
    if (draft.methodDraft) delete draft.methodDraft[key];
    if (draft.temp?.basis) delete draft.temp.basis[key];
    if (draft.methodCards) delete draft.methodCards[key];
    draft.methodJudgments = (draft.methodJudgments || []).filter((x) => x.methodKey !== key);
  }
  function invalidateSynthesis(draft) {
    if(draft.synthesis)draft.priorSynthesis=draft.synthesis;
    draft.synthesis=null;
    draft.synthesisDraft=null;
    draft.batchSavedAtUtc=null;
  }
  function savedMethodsFor(draft,keys) {
    return keys.map(key=>(draft.methodJudgments||[]).find(m=>m.methodKey===key &&
      !m.postReveal && draft.charts?.[key]?.hash && m.chartHash===draft.charts[key].hash)).filter(Boolean);
  }
  function synthesisBasis(draft,keys) {
    return JSON.stringify(savedMethodsFor(draft,keys).map(m=>[m.methodKey,draft.methodCards?.[m.methodKey]||draft.cardId,
      m.chartHash,m.judgment,m.basis,m.timing,m.conditions,m.chartNotes,m.savedAtUtc]));
  }
  function validSynthesis(draft,keys) {
    return keys.length>1&&savedMethodsFor(draft,keys).length===keys.length&&
      draft.synthesis?.basisKey===synthesisBasis(draft,keys);
  }
  function recordsForCard(cardId) { return records().filter((r) => r.cardId === cardId); }
  function latestRecord(cardId) {
    const byTime = (a, b) => Date.parse(a.submittedAtUtc || 0) - Date.parse(b.submittedAtUtc || 0);
    const own = recordsForCard(cardId).sort(byTime);
    return own.at(-1) || null;
  }
  function eventKeyOf(card) {
    if (!card) return null;
    if (card.judgmentEventKey) return card.judgmentEventKey;
    if (card.eventIdentity?.deadline) {
      return `${card.eventRef || card.caseId}|${card.targetType || card.eventIdentity.target || 'UNSPECIFIED_TARGET'}|${card.eventIdentity.deadline}`;
    }
    return null;
  }
  function questionWindowKey(target) {
    const t = target || {};
    if (t.window) return `${t.window.startUtc || '—'}~${t.window.endUtc || '—'}`;
    if (t.entryDate) return `${t.entryDate}~${t.endDate || '—'}`;
    if (t.resolutionUtc) return `结算:${t.resolutionUtc}`;
    if (t.year) return `年:${t.year}`;
    if (t.deadlineUtc) return `期限:${t.deadlineUtc}`;
    return '';
  }
  function questionKey(card) {
    const event = eventKeyOf(card);
    if (event) return `EVENT:${event}`;
    return [card?.eventRef || card?.caseId || '—', card?.targetType || '—', questionWindowKey(card?.target), card?.questionType || '—', card?.mode || '—'].join('|');
  }
  function questionKeyFromRecord(record) {
    if (record?.eventKey && eventKeyOf(packCard(record.cardId))) return record.eventKey;
    const q = record?.questionSnapshot || {};
    return [q.eventRef || q.caseId || record?.caseId || '—', q.targetType || '—', questionWindowKey(q.target), q.questionType || '—', q.mode || '—'].join('|');
  }
  function packScopedRecord(r) {
    if (!B.pack) return true;
    return r.pack?.packId === B.pack.packId && r.pack?.version === B.pack.version;
  }
  function recordsForQuestion(card) {
    const key = questionKey(card);
    const ev = eventKeyOf(card);
    return records().filter((r) => {
      const stored=practiceEventKey(r);
      if(isForwardHold(card)||isForwardHold(r))return ev&&stored===ev || !stored&&r.cardId===card.cardId;
      return (r.questionKey || questionKeyFromRecord(r)) === key || !!(ev && stored===ev);
    });
  }
  function methodFamilyOfCard(card) {
    if (isMeihuaChart(card)) return 'MEIHUA';
    return String(card?.method || '').toUpperCase() || 'UNKNOWN';
  }
  function siblingMethodCandidates(card) {
    const key = questionKey(card);
    const seen = new Set(availableMethods(card).map((m) => m.key));
    const family = methodFamilyOfCard(card);
    const out = [];
    for (const other of (B.pack?.cards || [])) {
      if (other.cardId === card.cardId) continue;
      if (questionKey(other) !== key) continue;
      if (methodFamilyOfCard(other) === family) continue;
      const methodKey = availableMethods(other).map((m) => m.key).find((k) => k.startsWith('PACK_'));
      if (!methodKey || seen.has(methodKey)) continue;
      seen.add(methodKey);
      out.push({ card: other, methodKey, def: methodDef(methodKey) });
    }
    return out;
  }
  function sourceCardFor(draft, key, fallbackCard) {
    const siblingId = draft?.methodCards?.[key];
    return (siblingId && packCard(siblingId)) || fallbackCard;
  }

  const packDecoder = new TextDecoder();
  async function fetchText(url) {
    return packDecoder.decode(await fetchBuffer(url));
  }
  async function fetchBuffer(url) {
    const expected = globalThis.__WO_GZIP_ASSETS?.[url];
    if (expected && typeof DecompressionStream === 'function') {
      try {
        const compressed = await fetch(`bank/_transport/${expected}.json.gz`, { cache: 'no-store' });
        if (!compressed.ok || !compressed.body) throw Error('COMPRESSED_ASSET_UNAVAILABLE');
        const stream = compressed.body.pipeThrough(new DecompressionStream('gzip'));
        const bytes = await new Response(stream).arrayBuffer();
        if (await sha256Bytes(bytes) === expected) return bytes;
      } catch {
        // Older webviews and interrupted transfers can still read the original file.
      }
    }
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw Error(`FETCH_${res.status}:${url}`);
    return res.arrayBuffer();
  }
  async function sha256Bytes(buffer) {
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  const sharedPackReads = new Map();
  function loadShared(key, read) {
    if (sharedPackReads.has(key)) return sharedPackReads.get(key);
    const pending = read().then(value => {
      if (value === null && sharedPackReads.get(key) === pending) sharedPackReads.delete(key);
      return value;
    });
    sharedPackReads.set(key, pending);
    return pending;
  }
  async function readPackIndex(url) {
    try { return JSON.parse(await fetchText(url)); } catch { return null; }
  }
  async function resolveActive() {
    const activeUrl = `${PACK_ROOT}ACTIVE.json`;
    const candidatesUrl = `${PACK_ROOT_NEXT}CANDIDATES.json`;
    const [doc, candidates] = await Promise.all([
      loadShared(activeUrl, () => readPackIndex(activeUrl)),
      loadShared(candidatesUrl, () => readPackIndex(candidatesUrl)),
    ]);
    const raw = [
      ...(doc?.active ? [{ ...doc.active, root: 'main' }] : []),
      ...((doc?.available || []).map((x) => ({ ...x, root: 'main' }))),
      ...((candidates?.packs || []).map((x) => ({ ...x, root: x.root || 'next' }))),
    ].filter((x) => x && x.path && x.version);
    const seen = new Set();
    const options = raw.filter((x) => { const k = `${x.version}|${x.root}|${x.path}`; if (seen.has(k)) return false; seen.add(k); return true; });
    const s = ensureState();
    const choice = s.bankPackChoice; // A display-name update must not reset an existing selection.
    if (choice) {
      const hit = options.find((x) => x.version === choice || x.path === choice);
      if (hit) return { active: hit, options };
    }
    const preferred = (candidates?.packs || []).find((x) => x.default);
    if (preferred) return { active: { ...preferred, root: preferred.root || 'next' }, options };
    if (doc?.active?.path) return { active: { ...doc.active, root: 'main' }, options };
    return { active: { ...FALLBACK_ACTIVE, root: 'next' }, options: [{ ...FALLBACK_ACTIVE, root: 'next' }] };
  }

  async function loadPack(active) {
    const root = active.root === 'next' ? PACK_ROOT_NEXT : PACK_ROOT;
    const base = `${root}${String(active.path || 'v3.0.0/').replace(/^\/+/, '').replace(/\/?$/, '/')}`;
    const [manifestBytes, filesText, versionBytes] = await Promise.all([
      fetchBuffer(`${base}manifest.json`),
      fetchText(`${base}FILES.sha256`),
      fetchBuffer(`${base}VERSION`),
    ]);
    const manifestSha256 = await sha256Bytes(manifestBytes);
    if (active.manifestSha256 && manifestSha256 !== active.manifestSha256) throw Error(`MANIFEST_HASH_MISMATCH:${manifestSha256}`);
    const manifest = JSON.parse(packDecoder.decode(manifestBytes));
    const version = packDecoder.decode(versionBytes).trim();
    if (version !== active.version) throw Error(`PACK_VERSION_MISMATCH:${version}!=${active.version}`);
    if (manifest.version !== active.version) throw Error(`MANIFEST_VERSION_MISMATCH:${manifest.version}`);
    if (manifest.packId !== active.packId) throw Error(`PACK_ID_MISMATCH:${manifest.packId}`);
    const entries = parseShaFile(filesText);
    if (!entries.length) throw Error('FILES_SHA256_EMPTY');
    const alreadyFetched = new Map([['manifest.json', manifestBytes], ['VERSION', versionBytes]]);
    const dataPaths = new Set(['cases.json', 'cards.json', 'SEALING-CONTRACT.json']);
    const verifiedData = new Map();
    const checks = await Promise.all(entries.map(async entry => {
      const bytes = alreadyFetched.get(entry.path) ?? await fetchBuffer(`${base}${entry.path}`);
      const actual = await sha256Bytes(bytes);
      const ok = actual === entry.hash;
      if (ok && dataPaths.has(entry.path)) verifiedData.set(entry.path, bytes);
      return { path: entry.path, expected: entry.hash, actual, ok };
    }));
    for (const file of manifest.files || []) {
      const listed = entries.find((e) => e.path === file.path);
      if (!listed || listed.hash !== file.sha256) checks.push({ path: `manifest:${file.path}`, expected: file.sha256, actual: listed?.hash || null, ok: false });
    }
    const bad = checks.filter((c) => !c.ok);
    if (bad.length) throw Error(`PACK_INTEGRITY_FAILED:${bad.map((b) => b.path).join(',')}`);
    async function readVerified(path) {
      const bytes = verifiedData.get(path);
      return bytes ? packDecoder.decode(bytes) : fetchText(`${base}${path}`);
    }
    const [casesRaw, cardsRaw] = await Promise.all([
      readVerified('cases.json'),
      readVerified('cards.json'),
    ]);
    const cases = JSON.parse(casesRaw).cases;
    const cards = JSON.parse(cardsRaw).cards;
    if (!Array.isArray(cases) || !Array.isArray(cards)) throw Error('PACK_DATA_SHAPE_INVALID');
    if (cases.length !== manifest.counts?.uniqueCases) throw Error(`CASE_COUNT_MISMATCH:${cases.length}`);
    if (cards.length !== manifest.counts?.cards) throw Error(`CARD_COUNT_MISMATCH:${cards.length}`);
    const vRows = [...cases, ...cards].filter((row) => String(row.cohort || '').toUpperCase() === 'V');
    if (vRows.length) throw Error(`V_COHORT_BLOCKED:${vRows.length}`);
    const cardById = new Map(cards.map((c) => [c.cardId, c]));
    if (cardById.size !== cards.length) throw Error('CARD_ID_DUPLICATE');
    const caseById = new Map(cases.map((c) => [c.caseId, c]));
    if (caseById.size !== cases.length) throw Error('CASE_ID_DUPLICATE');

    const firstCardByCase = new Map();
    for (const card of cards) {
      if (!firstCardByCase.has(card.caseId)) firstCardByCase.set(card.caseId, card);
    }
    const scoringCaseById = new Map();
    for (const caseRow of cases) {
      const card = firstCardByCase.get(caseRow.caseId);
      if (!card) throw Error(`CARD_MISSING_FOR_CASE:${caseRow.caseId}`);
      for (const field of ['episodeId', 'subjectRef', 'eventRef', 'informationCutoffUtc']) {
        if (caseRow[field] && card[field] && caseRow[field] !== card[field]) {
          throw Error(`CASE_CARD_BINDING_MISMATCH:${caseRow.caseId}:${field}`);
        }
      }
      const episodeId = caseRow.episodeId || card.episodeId;
      const subjectRef = caseRow.subjectRef || card.subjectRef;
      const eventRef = caseRow.eventRef || card.eventRef;
      const informationCutoffUtc = caseRow.informationCutoffUtc || card.informationCutoffUtc || caseRow.cutoffUtc || caseRow.askedAtUtc;
      if (!episodeId || !subjectRef || !eventRef || !informationCutoffUtc) {
        throw Error(`SCORING_BINDING_MISSING:${caseRow.caseId}`);
      }
      scoringCaseById.set(caseRow.caseId, { ...caseRow, episodeId, subjectRef, eventRef, informationCutoffUtc });
    }
    for (const card of cards) {
      const first = firstCardByCase.get(card.caseId);
      if (card.episodeId !== first.episodeId || card.eventRef !== first.eventRef || card.subjectRef !== first.subjectRef) {
        throw Error(`CARD_BINDING_INCONSISTENT:${card.cardId}`);
      }
      // The frozen pack omitted the date-only forward window from its key.
      const hold=forwardHoldEventKey(card);
      if(hold){
        card.judgmentEventKey=hold;
        card.eventIdentity={...card.eventIdentity,deadline:calendarDate(card.target.endDate),deadlineBasis:'DATE_ONLY_END'};
      }
    }
    const byMode = cards.reduce((acc, card) => { acc[card.mode] = (acc[card.mode] || 0) + 1; return acc; }, {});
    const labelStatus = cards.reduce((acc, card) => { const st = card.label?.status || 'UNKNOWN'; acc[st] = (acc[st] || 0) + 1; return acc; }, {});
    const caseDomain = new Map(cases.map((row) => [row.caseId, row.domain || 'DEBT']));
    const byDomain = cases.reduce((acc, row) => { const d = row.domain || 'DEBT'; acc[d] = (acc[d] || 0) + 1; return acc; }, {});
    const cardsByDomain = cards.reduce((acc, card) => { const d = caseDomain.get(card.caseId) || 'DEBT'; acc[d] = (acc[d] || 0) + 1; return acc; }, {});
    const byGroup = cases.reduce((acc, row) => { if (row.group) acc[row.group] = (acc[row.group] || 0) + 1; return acc; }, {});
    const cardsByMethod = cards.reduce((acc, card) => { if (card.method) acc[card.method] = (acc[card.method] || 0) + 1; return acc; }, {});
    const cardsByType = cards.reduce((acc, card) => { const k = card.mode === 'BINARY' ? 'JUDGMENT' : 'READING'; acc[k] = (acc[k] || 0) + 1; return acc; }, {});
    const judgmentCards = cards.filter((card) => isJudgmentCard(card)).length;
    const actualCounts = {
      uniqueCases: cases.length, cards: cards.length, byMode, byDomain, cardsByDomain, byGroup, cardsByMethod, cardsByType, judgmentCards,
      labelValues: { RESOLVED: labelStatus.RESOLVED || 0, UNKNOWN: labelStatus.UNKNOWN || 0 }, labelStatus,
    };
    const optionLabelMismatches = cards.filter((card) => card.mode === 'RULE_APPLICATION' && card.label?.status === 'RESOLVED' && Array.isArray(card.options) && !card.options.includes(card.label.value)).map((card) => ({
      cardId: card.cardId, labelValue: card.label.value, referenceReading: card.reference?.readingStatus || null, options: card.options,
    }));
    for (const card of cards) if (optionLabelMismatches.some((row) => row.cardId === card.cardId)) card.__optionLabelMismatch = true;
    const manifestLabel = manifest.counts?.labelValues || {};
    const countsMismatch = (manifestLabel.RESOLVED !== undefined && manifestLabel.RESOLVED !== actualCounts.labelValues.RESOLVED)
      || (manifestLabel.UNKNOWN !== undefined && manifestLabel.UNKNOWN !== actualCounts.labelValues.UNKNOWN);
    const scorerUrl = new URL(`./${base}scoring/practice-scorer.mjs`, import.meta.url).href;
    const scorerMod = await import(scorerUrl);
    if (typeof scorerMod.scorePracticeSession !== 'function') throw Error('SCORER_ENTRY_MISSING');
    const scoringRevision = scorerMod.PRACTICE_SCORE_REVISION || null;
    const sealingContract = entries.some(e => e.path === 'SEALING-CONTRACT.json') ? JSON.parse(await readVerified('SEALING-CONTRACT.json')) : null;
    const fixturePack = manifest.packId === FIXTURE_PACK_ID || manifest.purpose === 'FUNCTIONAL_ACCEPTANCE_ONLY_NOT_EVIDENCE';
    if (fixturePack) for (const card of cards) card.__fixture = true;

    return {
      base, root, manifest, version, packId: manifest.packId, revision: manifest.revision,
      manifestSha256, cases, cards, cardById, caseById, scoringCaseById,
      scorer: scorerMod.scorePracticeSession, scoringRevision, fixturePack, sealingContract,
      integrity: {
        ok: true, checkedAtUtc: nowIso(), total: checks.length, okCount: checks.filter((c) => c.ok).length,
        checks, manifestSha256, version, counts: actualCounts, actualCounts, manifestCounts: manifest.counts,
        countsMismatch, vGuard: 'PASS',
        adapter: cases[0]?.episodeId ? 'CASE_BINDING_VERIFIED_IN_PACK' : 'CASE_BINDING_DERIVED_FROM_CARD',
        spoilerFields: cards[0]?.spoilerFields || null, optionLabelMismatches,
      },
    };
  }

  const verifiedPacks = new Map();
  function loadCachedPack(active) {
    if (!active.manifestSha256) return loadPack(active);
    const key = JSON.stringify([active.root, active.path, active.version, active.packId, active.manifestSha256]);
    const existing = verifiedPacks.get(key);
    if (existing) {
      verifiedPacks.delete(key);
      verifiedPacks.set(key, existing);
      return existing;
    }
    const pending = loadPack(active);
    verifiedPacks.set(key, pending);
    if (verifiedPacks.size > 3) verifiedPacks.delete(verifiedPacks.keys().next().value);
    void pending.catch(() => {
      if (verifiedPacks.get(key) === pending) verifiedPacks.delete(key);
    });
    return pending;
  }

  let loadGeneration = 0;
  async function init(force = false) {
    ensureState();
    if (B.status === 'ready' && !force) return;
    const generation = ++loadGeneration;
    B.status = 'loading'; B.error = null;
    try {
      const resolved = await resolveActive();
      const active = resolved.active;
      if (generation !== loadGeneration) return;
      const root = active.root === 'next' ? PACK_ROOT_NEXT : PACK_ROOT;
      const [verified, display, ruleBinding, fixtures] = await Promise.all([
        loadCachedPack(active),
        loadShared(`display:${root}`, () => loadDisplay(root)),
        Promise.resolve(null), // Older pack-specific rule bindings are not bundled.
        Promise.resolve(null), // Internal acceptance fixtures are not distributed.
      ]);
      if (generation !== loadGeneration) return;
      // Revealing an answer mutates the active card. Keep the verified cache pristine.
      const cards = typeof structuredClone === 'function'
        ? structuredClone(verified.cards) : JSON.parse(JSON.stringify(verified.cards));
      const loaded = { ...verified, cards, cardById: new Map(cards.map(card => [card.cardId, card])) };
      B.active = active;
      B.availablePacks = resolved.options;
      B.pack = loaded;
      B.integrity = loaded.integrity;
      B.display = display;
      B.ruleBinding = ruleBinding;
      B.fixtures = fixtures;
      B.status = 'ready';
      ctx.bindLoadedPack?.(loaded.version);
      B.lastLoadedAtUtc = nowIso();
      activeDraft = null;
      const s = ensureState();
      s.bankMeta = {
        ...s.bankMeta,
        packId: loaded.packId, version: loaded.version, revision: loaded.revision,
        manifestSha256: loaded.manifestSha256, consumedAtUtc: B.lastLoadedAtUtc,
        integrity: 'OK', files: `${loaded.integrity.okCount}/${loaded.integrity.total}`,
        vGuard: 'PASS', empiricalValidity: loaded.manifest.empiricalValidity || 'NOT_ESTABLISHED',
        scoringRevision: loaded.scoringRevision || null, fixturePack: !!loaded.fixturePack,
      };
    } catch (e) {
      if (generation !== loadGeneration) return;
      console.error('BANK_LOAD_FAILED', e);
      B.status = 'error'; B.error = e.message;
      B.pack = null; B.integrity = null;
    }
    if(ctx.onDataLoaded)ctx.onDataLoaded();else rerender();
  }

  function statusLine() {
    if (B.status === 'loading') return '题库加载中…';
    if (B.status === 'error') return `题库未加载：${B.error}`;
    const p = B.pack;
    const used = new Set(records().map((r) => r.cardId)).size;
    const due = records().filter(isDue).length;
    return `${p.version} · ${p.cases.length} 案 ${p.cards.length} 卡 · 已练 ${used} 卡${due ? ` · 到期 ${due}` : ''}${p.fixturePack ? ' · 功能夹具（不计准确率）' : ''}`;
  }
  function fixtureBannerHTML() {
    if (!isFixturePack()) return '';
    return '<div class="banner fixture-banner">功能夹具，不进入正式题库与准确率</div>';
  }

  const isDue = record => practiceReviewDue(record);
  const reviewCompleted = practiceReviewCompleted;
  function eventVerdictState(record) {
    const score = record?.score;
    if (!score) return null;
    const arm = `HUMAN:${record.attemptType === 'REVIEW' ? 'REVIEW' : 'FIRST'}`;
    const units = score.byDimension?.[arm]?.eventJudgment?.units;
    if (!Array.isArray(units) || !units.length) return score.state;
    const unit = units.find(u=>u.eventKey===practiceEventKey(record)||u.eventKey===record.judgmentEventKey);
    return unit?.state || score.state;
  }
  function displayVerdictState(record) {
    if(recordScoringIssue(record))return 'NEEDS_REVIEW';
    const state = eventVerdictState(record) || record?.score?.state;
    if (isTechRecord(record) && record?.questionSnapshot?.mode === 'ANALYSIS') return 'NOT_APPLICABLE';
    return state;
  }
  function verdictChip(record) {
    if(pendingAnswer(record))return {key:'pending',label:'待揭晓',cls:'orange'};
    if(bankRevealState(record)==='INVALID')return {key:'pending',label:'揭晓待核',cls:'orange'};
    const state = displayVerdictState(record);
    if (state === 'CORRECT') return { key: 'correct', label: '断对', cls: 'green' };
    if (state === 'WRONG') return { key: isDue(record) ? 'due' : (reviewCompleted(record) ? 'wrong-reviewed' : 'wrong'), label: '断错', cls: 'red' };
    if (state === 'NEEDS_REVIEW') return {key:'pending',label:'成绩待核',cls:'orange'};
    if (state === 'ABSTAINED') return { key: 'abstained', label: '弃权', cls: 'orange' };
    if (state === 'UNRESOLVED') return isTechPaymentPending(record)
      ? { key: 'payment-pending', label: '回款待核', cls: 'purple' }
      : { key: 'unresolved', label: '未决', cls: 'purple' };
    if (state === 'NOT_APPLICABLE') return isTechRecord(record)
      ? { key: 'timing-review', label: '择时复盘', cls: '' }
      : { key: 'analysis', label: '辨析', cls: '' };
    if (state === 'MISSING_INPUT') return { key: 'missing', label: '缺资料', cls: 'orange' };
    if (state === 'ERROR') return { key: 'error', label: '评分错误', cls: 'red' };
    return { key: 'scored', label: state || '已练', cls: '' };
  }
  function cardState(cardId) {
    const draft = ensureState().bankDrafts[cardId];
    if (draft && !draft.submittedRecordId) return { key: 'draft', label: '进行中', cls: 'blue' };
    const latest = latestRecord(cardId);
    if (!latest) return { key: 'new', label: '未练', cls: '' };
    return verdictChip(latest);
  }
  function stateCounts(rows) {
    const out = { n: rows.length, correct: 0, wrong: 0, abstained: 0, unresolved: 0, missing: 0, analysis: 0, error: 0 };
    for (const row of rows) {
      const state = displayVerdictState(row);
      if (state === 'CORRECT') out.correct++;
      else if (state === 'WRONG') out.wrong++;
      else if (state === 'ABSTAINED') out.abstained++;
      else if (state === 'UNRESOLVED') out.unresolved++;
      else if (state === 'MISSING_INPUT') out.missing++;
      else if (state === 'NOT_APPLICABLE') out.analysis++;
      else if (state === 'ERROR') out.error++;
    }
    return out;
  }

  // ---------- 盘面 ----------
  function packQimenChart(card) {
    const ci = card?.chartInput;
    if (!ci) throw Error('PACK_CHART_MISSING');
    const chart = {
      kind: 'qimen', key: 'PACK_QIMEN', provenance: 'PACK_HISTORICAL_SNAPSHOT',
      label: '题库历史原盘（题包快照）', school: '奇门',
      input: {
        instantUtc: ci.instantUtc, place: ci.place, timezone: ci.timezone, timeMode: ci.timeMode,
        dayBoundary: ci.dayBoundary, method: ci.method, boardType: ci.boardType,
        lateZiHourMode: ci.lateZiHourMode, longitudeDeg: null,
      },
      fourPillars: [ci.fourPillars.year, ci.fourPillars.month, ci.fourPillars.day, ci.fourPillars.time],
      ju: ci.ju, chiefStar: ci.chiefStar, chiefGate: ci.chiefGate, xunshou: ci.xunshou, kong: ci.kong,
      palaceOrder: ci.palaceOrder || PALACE_ORDER,
      palaces: (ci.palaces || []).map((p) => ({ ...p })),
      frozenAtUtc: nowIso(),
    };
    chart.sourceHash = null;
    return chart;
  }
  function qimenFromEngine(result) {
    const info = result.chart.info;
    const raw = result.chart.raw;
    const palaces = (result.chart.palaceOrder || PALACE_ORDER).map((g, index) => {
      const n = Number(g);
      return {
        palace: n, star: raw.jiuXing[n] || '', gate: raw.baMen[n] || '', god: raw.baShen[n] || '',
        heavenStem: raw.tianPan[n] || '', earthStem: raw.diPan[n] || '', hiddenStem: raw.anGan[n] || '',
        dayMarker: result.chart.dayMarkerArr?.[index] || null, timeMarker: result.chart.timeMarkerArr?.[index] || null,
      };
    });
    palaces.push({
      palace: 5, star: raw.jiuXing[5] || '', gate: raw.baMen[5] || '', god: raw.baShen[5] || '',
      heavenStem: raw.tianPan[5] || '', earthStem: raw.diPan[5] || '', hiddenStem: raw.anGan[5] || '',
      dayMarker: null, timeMarker: null,
    });
    return {
      kind: 'qimen', school: '奇门', input: { ...result.input },
      fourPillars: [info.siZhu.year, info.siZhu.month, info.siZhu.day, info.siZhu.time],
      ju: info.ju, chiefStar: info.fu, chiefGate: info.shi, xunshou: info.xunshou, kong: info.kong,
      palaceOrder: result.chart.palaceOrder || PALACE_ORDER, palaces, frozenAtUtc: nowIso(),
    };
  }
  function compareQimen(packChart, reChart) {
    const diffs = [];
    const fp = (c) => (c.fourPillars || []).join('');
    if (fp(packChart) !== fp(reChart)) diffs.push(`四柱 ${fp(packChart)} ≠ ${fp(reChart)}`);
    if (packChart.ju !== reChart.ju) diffs.push(`局 ${packChart.ju} ≠ ${reChart.ju}`);
    if (stripPrefix(packChart.chiefStar, '值符：') !== stripPrefix(reChart.chiefStar, '值符：')) diffs.push(`值符 ${packChart.chiefStar} ≠ ${reChart.chiefStar}`);
    if (stripPrefix(packChart.chiefGate, '值使：') !== stripPrefix(reChart.chiefGate, '值使：')) diffs.push(`值使 ${packChart.chiefGate} ≠ ${reChart.chiefGate}`);
    if (packChart.xunshou !== reChart.xunshou) diffs.push(`旬首 ${packChart.xunshou} ≠ ${reChart.xunshou}`);
    if (packChart.kong !== reChart.kong) diffs.push(`空亡 ${packChart.kong} ≠ ${reChart.kong}`);
    const reMap = new Map((reChart.palaces || []).map((p) => [Number(p.palace), p]));
    for (const p of packChart.palaces || []) {
      const q = reMap.get(Number(p.palace));
      if (!q) { diffs.push(`${PALACE_NAMES[p.palace]} 重算缺失`); continue; }
      for (const [key, label] of [['star', '星'], ['gate', '门'], ['god', '神'], ['heavenStem', '天盘'], ['earthStem', '地盘'], ['hiddenStem', '暗干']]) {
        if (normalizeCell(p[key]) !== normalizeCell(q[key])) {
          diffs.push(`${PALACE_NAMES[p.palace]}${label} ${normalizeCell(p[key]) || '—'} ≠ ${normalizeCell(q[key]) || '—'}`);
        }
      }
    }
    return { ok: diffs.length === 0, diffs };
  }
  function packMeihuaChart(card) {
    const ci = card?.chartInput;
    if (!ci || !/MEIHUA/i.test(String(ci.method || ''))) throw Error('PACK_MEIHUA_CHART_MISSING');
    const instant = new Date(ci.instantUtc);
    if (!Number.isFinite(instant.getTime())) throw Error('PACK_MEIHUA_INSTANT_INVALID');
    const settings = { timeMode: ci.timeMode || 'CIVIL', longitudeDeg: 120, dayBoundary: ci.dayBoundary || 'ZI' };
    const fp = ctx.getGanzhi().computeFourPillars(instant, settings);
    const lu = ctx.getLunar().lunarFromDate(ctx.shiftedLocalDate(instant, settings));
    const gua = meihuaTimeGua({ yearBranch: fp.year.branch, lunarMonth: lu.month, lunarDay: lu.day, hourBranch: fp.hour.branch });
    const chart = buildMeihuaChart({ upper: gua.upper, lower: gua.lower, moving: gua.moving, methodLabel: ci.method });
    const diffs = [];
    if (ci.chartName && ci.chartName !== chart.ben.name) diffs.push(`卦名 ${ci.chartName} ≠ ${chart.ben.name}`);
    if (ci.movingLine && Number(ci.movingLine) !== chart.moving) diffs.push(`动爻 ${ci.movingLine} ≠ ${chart.moving}`);
    if (ci.bodyTrigram && ci.bodyTrigram !== chart.tiTrigram) diffs.push(`体卦 ${ci.bodyTrigram} ≠ ${chart.tiTrigram}`);
    if (ci.useTrigram && ci.useTrigram !== chart.yongTrigram) diffs.push(`用卦 ${ci.useTrigram} ≠ ${chart.yongTrigram}`);
    return {
      kind: 'meihua', key: 'PACK_MEIHUA', provenance: 'PACK_HISTORICAL_SIMULATED_QUIET_CAST',
      label: '题库历史梅花盘（切点前24h模拟静占）', school: '梅花',
      input: {
        instantUtc: ci.instantUtc, place: ci.place, timezone: 'Asia/Shanghai', timeMode: ci.timeMode,
        longitudeDeg: 120, dayBoundary: ci.dayBoundary, method: ci.method, castOrigin: ci.castOrigin || null,
      },
      fourPillars: [fp.year.name, fp.month.name, fp.day.name, fp.hour.name],
      lunarDate: `农历${lu.year}年${lu.monthName}${lu.dayName}`,
      upper: chart.tiTrigram, lower: chart.yongTrigram, moving: chart.moving, ti: chart.ti, yong: chart.yong,
      ben: { name: chart.ben.name, bits: chart.ben.bits }, hu: { name: chart.hu.name, bits: chart.hu.bits },
      bian: { name: chart.bian.name, bits: chart.bian.bits }, cuo: { name: chart.cuo.name, bits: chart.cuo.bits },
      zong: { name: chart.zong.name, bits: chart.zong.bits },
      phases: ci.phases || null, direction: ci.direction || null, readingStatus: ci.readingStatus || null,
      chartName: ci.chartName || chart.ben.name, agreement: { ok: diffs.length === 0, diffs },
      note: '梅花求财占第十作用于个人求财；不是原生股票/预测市场规则，不生成概率或投资建议。',
      frozenAtUtc: nowIso(),
    };
  }
  function personBirth(card) { return packCase(card?.caseId)?.birthData || {}; }
  function packBaziChart(card) {
    const ci = card?.chartInput || {};
    const b = personBirth(card);
    const fp = ci.fourPillars || {};
    const partialYearOnly = ci.timeDependent === false && !!fp.year;
    if (!fp.year || !fp.month || !fp.day || !fp.hour) {
      if (!partialYearOnly) throw Error('PACK_BAZI_CHART_MISSING');
    }
    return {
      kind: 'bazi', key: 'PACK_BAZI_AUDIT', provenance: 'PACK_CHART_SNAPSHOT',
      label: partialYearOnly ? '题包八字盘（仅年柱可用）' : '题包八字盘（快照）', school: '八字',
      input: {
        instantUtc: ci.instantUtc || b.instantUtc, place: ci.place || b.place, timezone: ci.tz || b.tz,
        timeMode: ci.timeMode, dayBoundary: ci.dayBoundary, lat: b.lat, lon: b.lon, rating: b.rating,
      },
      fourPillars: [fp.year || null, fp.month || null, fp.day || null, fp.hour || null], dayMaster: ci.dayMaster || null,
      annual: ci.annual || null, method: ci.method || null, partial: !fp.month || !fp.day || !fp.hour,
      birth: { localDate: b.localDate, localTime: b.localTime, place: b.place, tz: b.tz, rating: b.rating, source: b.dataSource },
      note: partialYearOnly
        ? '夹具只提供年柱：缺出生时辰，月柱/日柱/时柱不计算，不用默认时辰或正午替代。'
        : '只读题包四柱与流年快照；外国出生盘的本机复算需补 IANA 时区字段。',
      frozenAtUtc: nowIso(),
    };
  }
  function packZiweiChart(card) {
    const ci = card?.chartInput || {};
    const b = personBirth(card);
    if (!Array.isArray(ci.palaces) || !ci.palaces.length) throw Error('PACK_ZIWEI_CHART_MISSING');
    const soul = ci.soulPalace || ci.palaces.find((p) => p.name === '命宫') || null;
    const bodyPalace = ci.bodyPalace || (ci.bodyBranch ? (ci.palaces.find((p) => p.branch === ci.bodyBranch) || null) : null);
    const soulBranch = soul?.branch || ci.soulBranch || null;
    const bodyBranch = bodyPalace?.branch || ci.bodyBranch || null;
    return {
      kind: 'ziwei', key: 'PACK_ZIWEI_AUDIT', provenance: 'PACK_CHART_SNAPSHOT',
      label: '题包紫微盘（快照）', school: '紫微',
      input: {
        instantUtc: b.instantUtc, place: b.place, timezone: b.tz, localDate: ci.localDate,
        timeIndex: ci.timeIndex, gender: ci.gender, lat: b.lat, lon: b.lon, rating: b.rating,
        yearDivide: ci.yearDivide, horoscopeDivide: ci.horoscopeDivide, ageDivide: ci.ageDivide,
        fixLeap: ci.fixLeap, dayDivide: ci.dayDivide,
      },
      palaces: ci.palaces.map((p) => ({ ...p })),
      fiveElementsClass: ci.fiveElementsClass || null,
      soulPalace: ci.soulPalace || null, bodyPalace: ci.bodyPalace || null,
      sanfangSizhengByPalace: ci.sanfangSizhengByPalace || null,
      displayCapabilities: ci.displayCapabilities || null,
      soulBranch, soulStars: soul?.majorStars || [],
      bodyBranch, bodyPalaceName: bodyPalace?.name || null,
      bodyStars: bodyPalace?.majorStars || [], bodyPalaceEmpty: !!bodyPalace && !(bodyPalace.majorStars || []).length,
      decadal: ci.decadal || null,
      yearly: ci.yearly || null, method: ci.method || null,
      birth: { localDate: b.localDate, localTime: b.localTime, place: b.place, tz: b.tz, rating: b.rating, source: b.dataSource },
      note: '只读题包紫微盘快照；本视图不自行补算题包未提供的宫位、星曜或流年层。',
      frozenAtUtc: nowIso(),
    };
  }
  function westernCuspsFor(card, ci) {
    if (Array.isArray(ci.cusps) && ci.cusps.length === 12 && ci.cusps.every((v) => Number.isFinite(Number(v)))) {
      return { cusps: ci.cusps.map(Number), from: null };
    }
    const key = card?.chartIdentity?.stableChartKey;
    if (!key) return { cusps: [], from: null };
    const sibling = (B.pack?.cards || []).find((c) => c.cardId !== card.cardId
      && c.chartIdentity?.stableChartKey === key
      && Array.isArray(c.chartInput?.cusps) && c.chartInput.cusps.length === 12
      && c.chartInput.cusps.every((v) => Number.isFinite(Number(v))));
    return sibling
      ? { cusps: sibling.chartInput.cusps.map(Number), from: sibling.cardId }
      : { cusps: [], from: null };
  }
  function packWesternChart(card) {
    const ci = card?.chartInput || {};
    const b = personBirth(card);
    if (!Array.isArray(ci.points) || !ci.points.length) throw Error('PACK_WESTERN_CHART_MISSING');
    const asc = ci.points.find((p) => p.body === 'ASC') || null;
    const cuspInfo = westernCuspsFor(card, ci);
    return {
      kind: 'western', key: 'PACK_WESTERN_AUDIT', provenance: 'PACK_CHART_SNAPSHOT',
      label: '题包西占盘（快照）', school: '西占',
      input: {
        instantUtc: ci.instantUtc || b.instantUtc, place: b.place, timezone: b.tz,
        lat: ci.lat ?? b.lat, lon: ci.lon ?? b.lon, system: ci.system, rating: b.rating,
      },
      points: ci.points.map((p) => ({ ...p })), cusps: cuspInfo.cusps, cuspsFrom: cuspInfo.from,
      ascSign: asc ? signOfLon(asc.lonDeg) : null, ascDeg: asc?.lonDeg ?? null,
      transits: Array.isArray(ci.transits) ? ci.transits.map((t) => ({ ...t })) : [],
      transitDate: ci.transitDate || null, appView: card?.appView || null,
      birth: { localDate: b.localDate, localTime: b.localTime, place: b.place, tz: b.tz, rating: b.rating, source: b.dataSource },
      note: cuspInfo.from
        ? '本卡未带宫头；按同一张盘的识盘卡补齐 12 宫头（同源字段，非重算）。'
        : (card?.appView === 'PENDING_TRANSITS'
          ? ((ci.transits||[]).length?'行运相位来自题包快照。':'此题包没有提供行运相位。')
          : '只读题包给出的行星黄经与宫头字段绘制本命盘；不补宫头、不画本命相位线，不称本机重算。'),
      frozenAtUtc: nowIso(),
    };
  }
  function meihuaChartNow(instant) {
    const settings = ctx.getTimeSettings();
    const ganzhi = ctx.getGanzhi();
    const lunar = ctx.getLunar();
    const fp = ganzhi.computeFourPillars(instant, { timeMode: settings.timeMode, longitudeDeg: Number(settings.longitudeDeg), dayBoundary: settings.dayBoundary });
    const lu = lunar.lunarFromDate(ctx.shiftedLocalDate(instant, settings));
    const gua = meihuaTimeGua({ yearBranch: fp.year.branch, lunarMonth: lu.month, lunarDay: lu.day, hourBranch: fp.hour.branch });
    const chart = buildMeihuaChart({ upper: gua.upper, lower: gua.lower, moving: gua.moving, methodLabel: '当前时刻起卦' });
    return {
      kind: 'meihua', school: '梅花', input: {
        instantUtc: instant.toISOString(), place: '当前所在地', timezone: 'Asia/Shanghai',
        timeMode: settings.timeMode, longitudeDeg: Number(settings.longitudeDeg), dayBoundary: settings.dayBoundary,
      },
      fourPillars: [fp.year.name, fp.month.name, fp.day.name, fp.hour.name],
      lunarDate: `农历${lu.year}年${lu.monthName}${lu.dayName}`,
      upper: chart.tiTrigram, lower: chart.yongTrigram, moving: chart.moving,
      ti: chart.ti, yong: chart.yong,
      ben: { name: chart.ben.name, bits: chart.ben.bits }, hu: { name: chart.hu.name, bits: chart.hu.bits },
      bian: { name: chart.bian.name, bits: chart.bian.bits }, cuo: { name: chart.cuo.name, bits: chart.cuo.bits },
      zong: { name: chart.zong.name, bits: chart.zong.bits },
      frozenAtUtc: nowIso(),
    };
  }
  function legacyCoreProjectionFromChart(chart) {
    const input = chart?.input || {};
    const out = {};
    for (const k of ['instantUtc', 'place', 'timezone', 'localDate', 'localTime', 'timeIndex', 'gender', 'lat', 'lon', 'yearDivide', 'horoscopeDivide', 'ageDivide', 'dayDivide', 'fixLeap', 'timeMode', 'dayBoundary', 'system']) {
      const v = input[k];
      if (v !== undefined && v !== null) out[k] = v;
    }
    if (Array.isArray(chart?.fourPillars) && chart.fourPillars.length) {
      out.fourPillars = chart.fourPillars;
      if (chart.ju != null) out.ju = chart.ju;
      if (chart.xunshou != null) out.xunshou = chart.xunshou;
    }
    return out;
  }
  function coreProjectionFromCard(card) {
    const ci = card?.chartInput || {};
    const b = packCase(card?.caseId)?.birthData || {};
    const out = {};
    const pairs = [
      ['instantUtc', ci.instantUtc ?? b.instantUtc],
      ['place', ci.place ?? b.place],
      ['timezone', ci.timezone ?? ci.tz ?? b.tz],
      ['localDate', ci.localDate ?? b.localDate],
      ['localTime', ci.localTime ?? b.localTime],
      ['timeIndex', ci.timeIndex],
      ['gender', ci.gender ?? b.gender],
      ['lat', ci.lat ?? b.lat], ['lon', ci.lon ?? b.lon],
      ['yearDivide', ci.yearDivide], ['horoscopeDivide', ci.horoscopeDivide], ['ageDivide', ci.ageDivide],
      ['dayDivide', ci.dayDivide], ['fixLeap', ci.fixLeap],
      ['timeMode', ci.timeMode], ['dayBoundary', ci.dayBoundary], ['system', ci.system],
    ];
    for (const [k, v] of pairs) if (v !== undefined && v !== null) out[k] = v;
    if (ci.fourPillars) {
      out.fourPillars = [ci.fourPillars.year, ci.fourPillars.month, ci.fourPillars.day, ci.fourPillars.time];
      if (ci.ju != null) out.ju = ci.ju;
      if (ci.xunshou != null) out.xunshou = ci.xunshou;
    }
    return out;
  }
  function legacyCoreMatches(chart, card) {
    const a = legacyCoreProjectionFromChart(chart);
    const b = coreProjectionFromCard(card);
    const keys = Object.keys(a).filter((k) => b[k] !== undefined);
    if (!keys.length) return false;
    for (const k of keys) {
      if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) return false;
    }
    return true;
  }
  async function ensureChart(draft, card, key) {
    const def = methodDef(key);
    const src = sourceCardFor(draft, key, card);
    const packBound = String(def?.provenance || '').startsWith('PACK_');
    const nextSourceHash = packBound ? await sha256(JSON.stringify(src.chartInput || {})) : null;
    const identity = src.chartIdentity || null;
    const nextPayloadHash = identity?.payloadSha256 || nextSourceHash;
    const nextCoreHash = identity?.coreInputSha256 || null;
    const existingChart = draft.charts[key];
    let refreshInfo = null;
    if (existingChart && !existingChart.error) {
      if (!packBound) {
        ensureQimenRuleBinding(draft, src, key);
        return existingChart;
      }
      const samePayload = !!existingChart.sourceHash && existingChart.sourceHash === nextPayloadHash;
      const sameKnownCore = !!(nextCoreHash && existingChart.coreInputSha256 && nextCoreHash === existingChart.coreInputSha256);
      const oldPackPair = !nextCoreHash && !existingChart.coreInputSha256;
      if (samePayload && (sameKnownCore || !nextCoreHash)) {
        ensureQimenRuleBinding(draft, src, key);
        return existingChart;
      }
      const sameCore = sameKnownCore || (!nextCoreHash && !existingChart.coreInputSha256) || (!existingChart.coreInputSha256 && legacyCoreMatches(existingChart, src));
      if (sameCore) {
        // core 未变、payload 变：同一张盘，只刷新视图；旧判断与草稿版本保留。
        refreshInfo = {
          methodKey: key, reason: 'PAYLOAD_ONLY_CHANGED', decision: 'REFRESH_CHART_VIEW_KEEP_RECORD',
          previousPayloadSha256: existingChart.sourceHash || null, payloadSha256: nextPayloadHash,
          previousPackVersion: existingChart.inputIdentity?.packVersion || draft.packVersion || null,
          packVersion: B.pack?.version || null, atUtc: nowIso(),
        };
      } else {
        // core 输入变了：旧盘与依赖它的判断必须失效，不得沿用。
        delete draft.charts[key];
        if (draft.qimenRuleBindings) delete draft.qimenRuleBindings[key];
        draft.methodJudgments = (draft.methodJudgments || []).filter((x) => x.methodKey !== key);
        if (draft.methodDraft) delete draft.methodDraft[key];
        if (draft.temp?.basis) delete draft.temp.basis[key];
        draft.chartInvalidated = {
          methodKey: key, reason: 'CHART_CORE_INPUT_CHANGED', atUtc: nowIso(),
          previousCoreInputSha256: existingChart.coreInputSha256 || null, nextCoreInputSha256: nextCoreHash,
          previousSourceHash: existingChart.sourceHash || null, nextPayloadHash,
        };
      }
    }
    let chart = null;
    if (key === 'PACK_QIMEN') {
      chart = packQimenChart(src);
      chart.sourceHash = nextPayloadHash;
    } else if (key === 'PACK_MEIHUA') {
      chart = packMeihuaChart(src);
      chart.sourceHash = nextPayloadHash;
    } else if (key === 'PACK_BAZI_AUDIT') {
      chart = packBaziChart(src);
      chart.sourceHash = nextPayloadHash;
    } else if (key === 'PACK_ZIWEI_AUDIT') {
      chart = packZiweiChart(src);
      chart.sourceHash = nextPayloadHash;
    } else if (key === 'PACK_WESTERN_AUDIT') {
      chart = packWesternChart(src);
      chart.sourceHash = nextPayloadHash;
    } else if (key === 'RECOMPUTED_QIMEN') {
      const engine = ctx.getQimen();
      if (!engine || !src.chartInput) throw Error('QIMEN_RECOMPUTE_UNAVAILABLE');
      const ci = src.chartInput;
      const result = engine({ instant: new Date(ci.instantUtc), timeMode: ci.timeMode, longitudeDeg: 120, dayBoundary: ci.dayBoundary });
      chart = qimenFromEngine(result);
      chart.key = key; chart.provenance = def.provenance; chart.label = '按约定重算（本机引擎）';
      const packChart = await ensureChart(draft, src, 'PACK_QIMEN');
      chart.agreement = compareQimen(packChart, chart);
      chart.note = '同一时刻、同一时间口径；只用于对表，不替代题库原盘。';
    } else if (key === 'CURRENT_QIMEN') {
      const engine = ctx.getQimen();
      if (!engine) throw Error('QIMEN_ENGINE_UNAVAILABLE');
      const settings = ctx.getTimeSettings();
      const result = engine({ instant: new Date(), timeMode: settings.timeMode, longitudeDeg: Number(settings.longitudeDeg), dayBoundary: settings.dayBoundary });
      chart = qimenFromEngine(result);
      chart.key = key; chart.provenance = def.provenance; chart.label = '当前真实起卦·奇门（非历史原盘）';
      chart.note = '起卦时刻与题目时刻不同，只作补法；不得当作历史原盘读数。';
    } else if (key === 'CURRENT_MEIHUA') {
      chart = meihuaChartNow(new Date());
      chart.key = key; chart.provenance = def.provenance; chart.label = '当前真实起卦·梅花（非历史原盘）';
      chart.note = '起卦时刻与题目时刻不同，只作补法；不得当作历史原盘读数。';
    } else {
      throw Error(`METHOD_UNKNOWN:${key}`);
    }
    chart.key = chart.key || key;
    chart.label = chart.label || def.name;
    chart.provenance = chart.provenance || def.provenance;
    chart.sourceCardId = String(def.provenance || '').startsWith('PACK_') ? src.cardId : null;
    chart.sourceHash = nextPayloadHash;
    chart.coreInputSha256 = nextCoreHash || existingChart?.coreInputSha256 || null;
    chart.chartIdentity = identity ? JSON.parse(JSON.stringify(identity)) : (existingChart?.chartIdentity || null);
    chart.stableChartKey = identity?.stableChartKey || existingChart?.stableChartKey || null;
    chart.cacheKey = identity?.cacheKey || existingChart?.cacheKey || null;
    if (refreshInfo) chart.viewRefresh = refreshInfo;
    chart.hash = await sha256(JSON.stringify({ ...chart, hash: undefined, frozenAtUtc: undefined }));
    chart.inputIdentity = {
      packId: B.pack?.packId || null, packVersion: B.pack?.version || null,
      cardId: src.cardId || null, sourceHash: chart.sourceHash || nextSourceHash || null,
      coreInputSha256: chart.coreInputSha256, payloadSha256: chart.sourceHash || null,
      stableChartKey: chart.stableChartKey, cacheKey: chart.cacheKey,
      viewKey: identity?.viewKey || null,
      inputKey: chart.fourPillars && chart.ju && chart.xunshou
        ? `QP1|${chart.fourPillars.join('|')}|${chart.ju}|${chart.xunshou}` : null,
    };
    draft.charts[key] = chart;
    if(existingChart?.hash&&existingChart.hash!==chart.hash){
      invalidateSynthesis(draft);
      draft.methodJudgments=(draft.methodJudgments||[]).filter(m=>m.methodKey!==key);
    }
    if (refreshInfo) {
      draft.originPackVersion = draft.originPackVersion || (existingChart?.inputIdentity?.packVersion || draft.packVersion || null);
      draft.chartViewRefresh = refreshInfo;
      draft.chartViewRefreshes = draft.chartViewRefreshes || {};
      draft.chartViewRefreshes[key] = refreshInfo;
    }
    ensureQimenRuleBinding(draft, src, key);
    return chart;
  }
  async function ensureCharts(draft, card) {
    draft.chartErrors = draft.chartErrors || {};
    draft.selectedMethods = Array.isArray(draft.selectedMethods) ? draft.selectedMethods : [];
    for (const key of [...draft.selectedMethods]) {
      try {
        await ensureChart(draft, card, key);
        delete draft.chartErrors[key];
      } catch (e) {
        draft.chartErrors[key] = e.message;
        draft.selectedMethods = draft.selectedMethods.filter((k) => k !== key);
      }
    }
    const caseRow = packCase(card.caseId);
    const ci = card.chartInput || {};
    const birth = caseRow?.birthData || {};
    draft.canonicalInput = card.chartInput ? {
      instantUtc: ci.instantUtc || birth.instantUtc,
      place: ci.place || birth.place,
      timezone: ci.tz || ci.timezone || birth.tz || caseRow?.timezone,
      timeMode: ci.timeMode, dayBoundary: ci.dayBoundary,
      method: ci.method || card.method, boardType: ci.boardType, lateZiHourMode: ci.lateZiHourMode,
      localDate: ci.localDate || birth.localDate, localTime: ci.localTime || birth.localTime,
      timeIndex: ci.timeIndex, gender: ci.gender || birth.gender,
      lat: ci.lat ?? birth.lat, lon: ci.lon ?? birth.lon, rating: birth.rating,
      system: ci.system, yearDivide: ci.yearDivide, dayDivide: ci.dayDivide,
    } : (draft.charts.CURRENT_QIMEN?.input || draft.charts.CURRENT_MEIHUA?.input || null);
    draft.inputHash = draft.canonicalInput ? await sha256(JSON.stringify(draft.canonicalInput)) : null;
    persist();
    return draft;
  }
  function isMeihuaChart(card) { return /MEIHUA/i.test(String(card?.chartInput?.method || card?.method || '')); }
  function availableMethods(card) {
    const method = String(card?.method || '').toUpperCase();
    const meihua = isMeihuaChart(card);
    const personMethod = ['BAZI', 'ZIWEI', 'WESTERN'].includes(method);
    return METHOD_DEFS.filter((def) => {
      if (def.key === 'PACK_QIMEN') return !!card?.chartInput && !meihua && !personMethod;
      if (def.key === 'PACK_MEIHUA') return !!card?.chartInput && meihua;
      if (def.key === 'PACK_BAZI_AUDIT') return !!card?.chartInput && method === 'BAZI';
      if (def.key === 'PACK_ZIWEI_AUDIT') return !!card?.chartInput && method === 'ZIWEI';
      if (def.key === 'PACK_WESTERN_AUDIT') return !!card?.chartInput && method === 'WESTERN';
      if (def.key === 'RECOMPUTED_QIMEN') return !!card?.chartInput && !meihua && !personMethod && !!ctx.getQimen();
      if (def.key === 'CURRENT_QIMEN') return !personMethod && !!ctx.getQimen();
      if (def.key === 'CURRENT_MEIHUA') return (!method || method === 'MEIHUA') && !!ctx.getLunar() && !!ctx.getGanzhi();
      return false;
    });
  }
  function qimenBoardHTML(chart, opts = {}) {
    const map = new Map((chart.palaces || []).map((p) => [Number(p.palace), p]));
    const refKey = opts.refKey || '';
    const [scope,id,method]=refKey.split('|');
    const pinned=scope==='draft'?ensureState().bankDrafts[id]?.qimenFocus?.[method]:null;
    const focus=opts.focusPosition ?? (pinned && pinned.hash===chart.hash?pinned.position:null);
    const candidates = new Set((opts.candidates || []).map(Number));
    const missingStems = (chart.palaces || []).filter((p) => !String(p.heavenStem ?? '').trim()).map((p) => Number(p.palace));
    const cell = (g) => {
      const p = map.get(g);
      if (!p) {
        return `<div class="qm-cell qm-center"><div class="qm-name">中五宫</div><div class="small muted">寄坤二</div></div>`;
      }
      const marks = [p.dayMarker ? `日${p.dayMarker}` : '', p.timeMarker ? `时${p.timeMarker}` : ''].filter(Boolean).join(' ');
      const click = refKey ? ` role="button" tabindex="0" data-kbd-click aria-label="${esc(PALACE_NAMES[g])}" data-ui-click="bankAction('palace','${esc(refKey)}|${g}')"` : '';
      return `<div class="qm-cell ${g === 5 ? 'qm-center' : ''} ${candidates.has(g) ? 'qm-cand' : ''} ${Number(focus)===g?'qm-picked':''}" data-qimen-palace="${g}"${click}>
        <div class="qm-head"><span class="qm-god">${esc(p.god || '—')}</span><span class="qm-star">${esc(p.star || '—')}</span></div>
        <div class="qm-body"><span class="qm-tian">${esc(normalizeCell(p.heavenStem) || '题包未提供')}</span><span class="qm-gate">${esc(p.gate || '—')}</span></div>
        <div class="qm-foot"><span class="qm-di">${esc(normalizeCell(p.earthStem) || '—')}</span><span class="qm-mark">${esc(marks)}</span></div>
        <div class="qm-an">${p.hiddenStem ? `暗${esc(normalizeCell(p.hiddenStem))}` : ''}${candidates.has(g) ? ' · 用神候选' : ''}</div>
        <div class="qm-name">${esc(PALACE_NAMES[g])}</div>
      </div>`;
    };
    return `<div class="bank-chart">
      <table class="qm-info">
        <tr><th>盘源</th><td colspan="3">${esc(chart.label || '')}</td></tr>
        <tr><th>四柱</th><td colspan="3">${esc((chart.fourPillars || []).join(' '))}</td></tr>
        <tr><th>局</th><td colspan="3"><b>${esc(chart.ju || '—')}</b></td></tr>
        <tr><th>值符</th><td>${esc(stripPrefix(chart.chiefStar, '值符：') || '—')}</td><th>值使</th><td>${esc(stripPrefix(chart.chiefGate, '值使：') || '—')}</td></tr>
        <tr><th>旬首</th><td>${esc(chart.xunshou || '—')}</td><th>空亡</th><td>${esc(chart.kong || '—')}</td></tr>
        ${chart.input ? `<tr><th>时刻</th><td colspan="3">${esc(fmtInstant(chart.input.instantUtc))} · ${esc(chart.input.place || '')} · ${esc(timeModeZh(chart.input.timeMode))} / ${esc(dayBoundaryZh(chart.input.dayBoundary))}</td></tr>` : ''}
      </table>
      <div class="qm-grid ${ensureState().bankDisplayPrefs.qimenEmphasis?'qm-emphasis':''}">${[4, 9, 2, 3, 5, 7, 8, 1, 6].map(cell).join('')}</div>
      ${missingStems.length ? `<div class="note" style="margin-top:6px;border-color:#f0c48a;color:var(--orange)"><b>天盘干缺失：</b>${missingStems.map((g) => `${g}宫`).join('、')}；同宫地盘干只作反例保留，不得替代天盘干。</div>` : ''}
      <div class="small muted" style="margin-top:8px">九宫：上排 巽4·离9·坤2 / 中排 震3·中5·兑7 / 下排 艮8·坎1·乾6。点宫看详情；未接完整格局库。</div>
      ${chart.hash ? `<details class="audit"><summary>技术详情</summary><div class="body">盘面哈希 ${esc(shortHash(chart.hash))}</div></details>` : ''}
    </div>`;
  }
  function meihuaBoardHTML(chart, opts = {}) {
    const practicing=opts.refKey?.startsWith('draft|');
    const hasDirection=chart.direction||chart.readingStatus||chart.phases;
    const directionVisible=!practicing||activeDraft?.meihuaHints?.includes(chart.hash);
    const showDirection=esc('bankAction("meihuaDirection",'+JSON.stringify(opts.refKey||'')+')');
    const direction=value=>({FAVORABLE:'有利',UNFAVORABLE:'不利',NEUTRAL:'平',UNDECIDED:'待辨'})[value]||'—';
    const readingLabel=({TRADITIONAL_DIRECTIONAL_JUDGMENT:'方向',TRADITIONAL_CONDITIONED_JUDGMENT:'条件',
      TRADITIONAL_PHASED_JUDGMENT:'分阶段'})[chart.readingStatus];
    const rows = (bits) => [5, 4, 3, 2, 1, 0].map((i) => `<span class="mini-row">${bits[i] ? '<span class="bar"></span>' : '<span class="bar yin-half"></span><span class="bar yin-half"></span>'}</span>`).join('');
    const hex = (h, tag, primary) => h ? `<div class="hexcard ${primary ? 'primary' : ''}"><div class="name">${esc(h.name)}</div><div class="tag">${esc(tag)}</div><div class="mini-yao">${rows(h.bits)}</div></div>` : '';
    return `<div class="bank-chart">
      <table class="qm-info">
        <tr><th>盘源</th><td colspan="3">${esc(chart.label || '梅花')}</td></tr>
        <tr><th>四柱</th><td colspan="3">${esc((chart.fourPillars || []).join(' '))}</td></tr>
        <tr><th>农历</th><td>${esc(chart.lunarDate || '—')}</td><th>动爻</th><td>第 ${esc(chart.moving)} 爻</td></tr>
        <tr><th>体用</th><td>体 ${esc(chart.ti || '—')} · 用 ${esc(chart.yong || '—')}</td><th>时刻</th><td>${esc(fmtInstant(chart.input?.instantUtc))}</td></tr>
      </table>
      <div class="hexrow">${hex(chart.ben, '本卦', true)}${hex(chart.hu, '互卦', false)}${hex(chart.bian, '变卦', false)}</div>
      <div class="hexrow" style="margin-top:6px">${hex(chart.cuo, '错卦', false)}${hex(chart.zong, '综卦', false)}</div>
      ${opts.refKey?`<button class="act ghost" data-ui-click="bankAction('studyReference','${esc(opts.refKey)}|hex')">查卦辞与爻辞${opts.refKey.startsWith('draft|')?'（提示）':''}</button>`:''}
      ${hasDirection?(directionVisible?`<div class="row" data-meihua-direction>${chart.direction?'<span class="chip">方向 '+direction(chart.direction)+'</span>':''}${readingLabel?'<span class="chip">'+readingLabel+'</span>':''}
        ${chart.phases?'<span class="small muted">初 '+direction(chart.phases.initial?.direction)+' · 中 '+((chart.phases.intermediate||[]).map(x=>direction(x.direction)).join(' / ')||'—')+' · 终 '+direction(chart.phases.final?.direction)+'</span>':''}</div>`:
        `<button type="button" class="paper-link" data-ui-click="${showDirection}">查看体用解读（提示）</button>`):''}
      ${chart.agreement && !chart.agreement.ok ? `<div class="small" style="color:var(--orange);margin-top:4px">本机重算与题包盘不一致：${chart.agreement.diffs.map(esc).join('；')}</div>` : ''}
      ${chart.note ? `<div class="small muted" style="margin-top:4px">${esc(chart.note)}</div>` : ''}
      ${chart.hash ? `<details class="audit"><summary>技术详情</summary><div class="body">盘面哈希 ${esc(shortHash(chart.hash))}</div></details>` : ''}
    </div>`;
  }
  function baziBoardHTML(chart) {
    const labels = ['年柱', '月柱', '日柱', '时柱'];
    return `<div class="bz-grid">${(chart.fourPillars || []).map((v, i) => `<div class="bz-cell"><div class="lbl">${labels[i] || '—'}</div><div class="val">${esc(v || '题包未提供')}</div></div>`).join('')}</div>
      <div class="small" style="margin-top:6px">日主 <b>${esc(chart.dayMaster || '题包未提供')}</b>${chart.annual ? ` · 流年 <b>${esc(chart.annual.ganZhi || '—')}</b>（天干 ${esc(chart.annual.stem || '—')}）` : ''}</div>
      ${chart.partial ? '<div class="note" style="margin-top:4px">本盘仅年柱可用：缺出生时辰，月/日/时柱不计算，不用默认时辰或正午替代。</div>' : ''}
      <div class="small muted" style="margin-top:4px">${esc(chart.note || '')}</div>`;
  }
  const ZIWEI_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const ZIWEI_OPPOSITE = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' };
  const ZIWEI_POS = { 巳: [1, 1], 午: [1, 2], 未: [1, 3], 申: [1, 4], 辰: [2, 1], 酉: [2, 4], 卯: [3, 1], 戌: [3, 4], 寅: [4, 1], 丑: [4, 2], 子: [4, 3], 亥: [4, 4] };
  const ZIWEI_MUT_LETTERS = ['禄', '权', '科', '忌'];
  function ziweiMutBadges(star, chart) {
    const out = [];
    const y = (chart.yearly?.mutagen || []).indexOf(star);
    const d = (chart.decadal?.mutagen || []).indexOf(star);
    if (y >= 0) out.push(`<b class="zw-mut-badge">年${ZIWEI_MUT_LETTERS[y]}</b>`);
    if (d >= 0) out.push(`<b class="zw-mut-badge">限${ZIWEI_MUT_LETTERS[d]}</b>`);
    return out.join('');
  }
  function ziweiPalaceByBranch(chart, branch) { return (chart.palaces || []).find((p) => p.branch === branch) || null; }
  function ziweiSanfang(branch) {
    const i = ZIWEI_BRANCHES.indexOf(branch);
    return i < 0 ? [] : [0, 4, 8, 6].map((k) => ZIWEI_BRANCHES[(i + k) % 12]);
  }
  function ziweiSanfangDetail(chart, branch) {
    const p = ziweiPalaceByBranch(chart, branch);
    const sf = p?.sanfangSizheng;
    if (sf) return [sf.target, sf.opposite, sf.wealth, sf.career].filter(Boolean);
    return ziweiSanfang(branch).map((b) => ziweiPalaceByBranch(chart, b)).filter(Boolean);
  }
  function ziweiLayerLabel(chart, layer) {
    if (layer === 'decadal') return chart.decadal ? `大限 ${chart.decadal.ganZhi || '题包未提供干支'}（${chart.decadal.overlayLabel || '本命盘叠加大限四化'}）` : '大限（题包未提供）';
    if (layer === 'yearly') return chart.yearly ? `流年 ${chart.yearly.ganZhi || '题包未提供干支'}（${chart.yearly.overlayLabel || '本命盘叠加流年四化'}）` : '流年（题包未提供）';
    return '本命';
  }
  function ziweiBoardHTML(chart, opts = {}) {
    const palaces = chart.palaces || [];
    const layer = opts.layer || 'natal';
    const zoom = ensureState().bankDisplayPrefs.ziweiZoom;
    const hideDec = !!opts.hideDecadalPalace;
    const d = chart.decadal || null;
    const y = chart.yearly || null;
    const decBranch = d?.natalBranch || null;
    const yearBranch = y?.palaceBranch || null;
    const [boardScope, boardId, boardMethod] = (opts.refKey || '').split('|');
    const focusState=boardScope==='draft'?ensureState().bankDrafts[boardId]?.ziweiFocus?.[boardMethod]:null;
    const pinned=focusState?.[layer] || focusState;
    const focusBranch = opts.focusPosition || (pinned?.hash === chart.hash && pinned?.layer === layer && pinned?.branch) || (layer === 'decadal' && decBranch && !hideDec ? decBranch : layer === 'yearly' ? (yearBranch || chart.soulBranch) : chart.soulBranch);
    const focusDetail = ziweiSanfangDetail(chart, focusBranch);
    const focus = focusDetail.length ? focusDetail.map((p) => p.branch) : ziweiSanfang(focusBranch);
    const decPalace = decBranch ? ziweiPalaceByBranch(chart, decBranch) : null;
    const decGanZhi = d?.ganZhi || '题包未提供干支';
    const decPalaceName = d?.natalPalaceName || decPalace?.name || null;
    const decAge = Array.isArray(d?.ageRange) ? `${d.ageRange[0]}–${d.ageRange[1]}岁` : null;
    const decOrder = d?.decadalOrder != null ? `第${d.decadalOrder}个大限` : null;
    const decLuck = d?.luckPalaceName || null;
    const soul = chart.soulPalace || ziweiPalaceByBranch(chart, chart.soulBranch);
    const body = chart.bodyPalace || (chart.bodyBranch ? ziweiPalaceByBranch(chart, chart.bodyBranch) : null);
    const refKey = opts.refKey || '';
    const cells = palaces.map((p) => {
      const [r, c] = ZIWEI_POS[p.branch] || [1, 1];
      const majors = (p.majorStars || []).map((s) => `<span class="zw-star zw-major-star">${esc(s)}${ziweiMutBadges(s, chart)}</span>`).join('');
      const cls = [p.name === '命宫' || p.isSoulPalace ? 'zw-ming' : '', p.branch === chart.bodyBranch || p.isBodyPalace ? 'zw-shen' : '', focus.includes(p.branch) ? 'zw-sanfang' : '', p.branch === (opts.focusPosition || pinned?.branch) && p.branch === focusBranch ? 'zw-picked' : '', layer === 'decadal' && !hideDec && p.branch === decBranch ? 'zw-decadal' : ''].join(' ');
      return `<div class="zw-cell ${cls}" role="button" tabindex="0" data-kbd-click data-ziwei-branch="${esc(p.branch)}" aria-label="${esc(p.name)} ${esc(p.branch)}" style="grid-row:${r};grid-column:${c}" data-ui-click="bankAction('ziweiPalace','${esc(refKey)}|${esc(p.branch)}')">
        <div class="zw-name">${esc(p.name)}<span>${esc(p.stem || '')}${esc(p.branch || '')}</span></div>
        <div class="zw-layer">${p.branch === chart.soulBranch ? '命宫' : ''}${p.branch === chart.bodyBranch ? `${p.branch === chart.soulBranch ? ' · ' : ''}身宫` : ''}${layer === 'decadal' && !hideDec && p.branch === decBranch ? `${p.branch === chart.soulBranch || p.branch === chart.bodyBranch ? ' · ' : ''}大限落宫` : ''}</div>
        <div class="zw-major">${majors || '<span class="zw-empty">空宫</span>'}</div>
        <div class="zw-dec">${p.branch === chart.soulBranch ? `本命 ${p.name}` : ''}${p.branch === chart.bodyBranch ? `${p.branch === chart.soulBranch ? ' · ' : ''}身宫` : ''}</div>
      </div>`;
    }).join('');
    const yMut = (y?.mutagen || []).map((s, i) => `${ZIWEI_MUT_LETTERS[i]}${s}`).join(' ');
    const dMut = (d?.mutagen || []).map((s, i) => `${ZIWEI_MUT_LETTERS[i]}${s}`).join(' ');
    const sanfangText = focusDetail.length
      ? focusDetail.map((p) => `${p.name}(${p.branch})${(p.majorStars || []).length ? ` ${p.majorStars.join('、')}` : ''}`).join(' · ')
      : '题包未提供本层落宫';
    const soulText = soul ? `${soul.name || '命宫'}(${soul.branch || chart.soulBranch || '—'})${(soul.majorStars || []).length ? ` · ${soul.majorStars.join('、')}` : ' · 空宫'}` : '题包未提供';
    const bodyText = body ? `${body.name || '身宫'}(${body.branch || chart.bodyBranch || '—'})${(body.majorStars || []).length ? ` · ${body.majorStars.join('、')}` : ' · 空宫'}` : '题包未提供';
    const decLabel = d?.decadalLabel || (d ? [decOrder, decAge, decPalaceName ? `本命${decPalaceName}宫` : null, decLuck ? `运限${decLuck}` : null].filter(Boolean).join(' · ') || '题包未提供' : '题包未提供');
    const yearText = y ? `流年 ${y.ganZhi || '题包未提供干支'} · ${y.palaceName || '题包未提供宫名'}${yearBranch ? `(${yearBranch})` : ''}${yMut ? ` · ${yMut}` : ''}` : '流年（题包未提供）';
    const center = `<div class="zw-center" style="grid-row:2/4;grid-column:2/4">
      <div class="zw-center-title">紫微斗数 · 题包快照</div>
      <div class="zw-center-row">${esc(chart.birth?.localDate || chart.input?.localDate || '—')} ${esc(chart.birth?.localTime || '')} · ${esc(chart.input?.place || '')}</div>
      <div class="zw-center-row">五行局 <b>${esc(chart.fiveElementsClass || '题包未提供')}</b></div>
      <div class="zw-center-row">命宫 ${esc(soulText)}</div>
      <div class="zw-center-row">身宫 ${esc(bodyText)}</div>
      <div class="zw-center-row">${esc(ziweiLayerLabel(chart, layer))}</div>
      <div class="zw-center-row" data-ziwei-focus>三方四正 ${esc(sanfangText)}</div>
      ${d ? `<div class="zw-center-row">大限 ${esc(decGanZhi || '题包未提供干支')} · ${esc(decLabel)}${dMut ? ` · ${esc(dMut)}` : ''}</div>` : ''}
      ${y ? `<div class="zw-center-row">${esc(yearText)}</div>` : ''}
      <div class="zw-center-row">${decOrder || decAge ? `${esc(decOrder || '')}${decOrder && decAge ? ' · ' : ''}${esc(decAge || '')}` : '大限次序/年龄段：题包未提供'}</div>
    </div>`;
    const tabs = `<div class="row" style="margin-bottom:6px">
      <button class="chip ${layer === 'natal' ? 'blue' : ''}" data-ui-click="bankAction('ziweiLayer','natal')">本命</button>
      <button class="chip ${layer === 'decadal' ? 'blue' : ''}" ${d && !hideDec ? '' : 'disabled'} data-ui-click="bankAction('ziweiLayer','decadal')">大限</button>
      <button class="chip ${layer === 'yearly' ? 'blue' : ''}" ${y ? '' : 'disabled'} data-ui-click="bankAction('ziweiLayer','yearly')">${y?.ganZhi ? '流年 · 四化/十二宫' : '流年 · 四化'}</button>
      <button class="chip ${zoom ? 'blue' : ''}" aria-pressed="${zoom}" data-ui-click="bankAction('ziweiZoom')">${zoom ? '还原' : '放大'}</button>
    </div>`;
    const zoomNote = zoom ? '<div class="zw-zoom-note">已放大：可左右滑动查看完整十二宫，字号不缩小。</div>' : '';
    const yearlyGrid = layer === 'yearly' && y
      ? (Array.isArray(y.twelvePalaces) && y.twelvePalaces.length
        ? `<div class="zw-full"><div class="spread"><b>${esc(y.twelvePalacesLabel || '完整流年十二宫')}</b><span class="chip">题包字段</span></div>
            <div class="zw-full-grid">${y.twelvePalaces.map((p) => `<div class="zw-year-cell"><div class="zw-name">${esc(p.yearlyPalaceName || '题包未提供')}<span>${esc(p.natalPalaceName || '')}${p.natalBranch ? ` · ${esc(p.natalBranch)}` : ''}</span></div><div class="zw-major">${(p.majorStars || []).map((s) => `<span class="zw-star">${esc(s)}</span>`).join('') || '<span class="zw-empty">空宫</span>'}</div>${(p.yearlyStars || []).length ? `<div class="small muted">流年星 ${esc((p.yearlyStars || []).join('、'))}</div>` : ''}</div>`).join('')}</div>
            <div class="small muted" style="margin-top:4px">完整流年十二宫按题包 twelvePalaces 渲染；不是另起独立本命盘。</div></div>`
        : '<div class="note">题包未提供完整流年十二宫；只显示本命盘叠加流年四化，不给出完整年盘的印象。</div>')
      : '';
    const decadalGrid = layer === 'decadal' && d && !hideDec && Array.isArray(d.twelvePalaces) && d.twelvePalaces.length
      ? `<div class="zw-full"><div class="spread"><b>大限十二宫</b><span class="chip">题包字段</span></div>
          <div class="zw-full-grid">${d.twelvePalaces.map((p) => `<div class="zw-year-cell"><div class="zw-name">${esc(p.decadalPalaceName || '题包未提供')}<span>${esc(p.natalPalaceName || '')}${p.natalBranch ? ` · ${esc(p.natalBranch)}` : ''}</span></div><div class="zw-major">${(p.majorStars || []).map((s) => `<span class="zw-star">${esc(s)}</span>`).join('') || '<span class="zw-empty">空宫</span>'}</div></div>`).join('')}</div></div>`
      : '';
    const packDecName = d?.palaceName || null;
    const decMismatch = !!(packDecName && decPalace && packDecName !== decPalace.name && !d?.natalPalaceName);
    return `${tabs}${zoomNote}<div class="zw-scroll ${zoom ? 'zoomed' : ''}"><div class="zw-grid">${cells}${center}</div></div>
      ${d ? `<div class="small" style="margin-top:6px">本命落宫：<b>${hideDec ? '作答后揭晓' : `${esc(decPalaceName || '未定位')}${decBranch ? `（${esc(decBranch)}）` : ''}`}</b> · 运限层级：<b>大限</b>${decLuck ? ` · 运限宫 ${esc(decLuck)}` : ''}${decOrder ? ` · ${esc(decOrder)}` : ' · 大限次序：题包未提供'}${decAge ? ` · ${esc(decAge)}` : ' · 年龄段：题包未提供'}</div>` : ''}
      ${decMismatch ? `<div class="note" style="margin-top:4px;border-color:#f0c48a;color:var(--orange)">字段不一致：题包 decadal.palaceName=${esc(packDecName)}，但按 decadal 地支 ${esc(decBranch)} 定位为 ${esc(decPalace.name)}；本视图按地支落宫展示，待供给端修正。</div>` : ''}
      ${yearlyGrid}${decadalGrid}
      ${d?.indexMeaning ? `<details class="audit"><summary>字段说明</summary><div class="body">decadal.palaceIndex=${esc(String(d.palaceIndex ?? '—'))} · ${esc(d.indexMeaning)}；palaceIndex 是框架内位置，不是“第几限”。</div></details>` : ''}
      <div class="small muted" style="margin-top:8px">点宫看详情；本层高亮三方四正：${esc(sanfangText)}。四化标注“年/限”层级；题包未提供的字段会直接显示“未提供”，不自行补算。</div>`;
  }
  const WESTERN_BODY_CN = { Sun: '太阳', Moon: '月亮', Mercury: '水星', Venus: '金星', Mars: '火星', Jupiter: '木星', Saturn: '土星', Uranus: '天王', Neptune: '海王', Pluto: '冥王', ASC: '上升', MC: '中天' };
  function norm360(v) { return ((Number(v) % 360) + 360) % 360; }
  function circDiff(a, b) { const d = Math.abs(norm360(a) - norm360(b)); return Math.min(d, 360 - d); }
  function westernWheelPoint(lon, asc, r, cx = 180, cy = 170) {
    const a = ((180 - norm360(Number(lon) - asc)) * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  }
  function westernWheelSVG(chart, opts = {}) {
    const points = Array.isArray(chart.points) ? chart.points : [];
    const ascPoint = points.find((p) => p.body === 'ASC') || null;
    const mcPoint = points.find((p) => p.body === 'MC') || null;
    const asc = Number(ascPoint?.lonDeg);
    const mc = Number(mcPoint?.lonDeg);
    if (points.length !== 12 || !Number.isFinite(asc)) {
      return '<div class="note">题包未提供完整本命盘（points 不足 12），不合成。</div>';
    }
    const cusps = Array.isArray(chart.cusps) && chart.cusps.length === 12 && chart.cusps.every((v) => Number.isFinite(Number(v)))
      ? chart.cusps.map(Number) : null;
    const cx = 180; const cy = 170; const rOut = 150; const rZodIn = 122; const rHouse = 64;
    const parts = [];
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${rOut}" fill="#fcf7ec" stroke="#c9b79b" stroke-width="1"/>`);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${rZodIn}" fill="none" stroke="#ddcfb8" stroke-width="1"/>`);
    for (let k = 0; k < 12; k++) {
      const lon = k * 30;
      const a = westernWheelPoint(lon, asc, rZodIn, cx, cy);
      const b = westernWheelPoint(lon, asc, rOut, cx, cy);
      parts.push(`<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#d9cbb6" stroke-width="1"/>`);
      const mid = westernWheelPoint(lon + 15, asc, 136, cx, cy);
      parts.push(`<text x="${mid.x.toFixed(2)}" y="${(mid.y + 3).toFixed(2)}" text-anchor="middle" class="wx-sign">${esc(WESTERN_SIGNS[k])}</text>`);
    }
    if (cusps) {
      cusps.forEach((lon) => {
        const a = westernWheelPoint(lon, asc, 34, cx, cy);
        const b = westernWheelPoint(lon, asc, rZodIn, cx, cy);
        parts.push(`<line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#c9b79b" stroke-width="0.8"/>`);
      });
      for (let i = 0; i < 12; i++) {
        const start = cusps[i];
        const end = cusps[(i + 1) % 12];
        const span = norm360(end - start) || 30;
        const mid = westernWheelPoint(start + span / 2, asc, rHouse, cx, cy);
        parts.push(`<text x="${mid.x.toFixed(2)}" y="${(mid.y + 3).toFixed(2)}" text-anchor="middle" class="wx-house">${i + 1}</text>`);
      }
    }
    const axis = (lon, label) => {
      const p = westernWheelPoint(lon, asc, rOut, cx, cy);
      parts.push(`<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(2)}" y2="${p.y.toFixed(2)}" stroke="#8f2f24" stroke-width="1" stroke-dasharray="4 3" opacity="0.75"/>`);
      const lab = westernWheelPoint(lon, asc, 160, cx, cy);
      parts.push(`<text x="${lab.x.toFixed(2)}" y="${(lab.y + 3).toFixed(2)}" text-anchor="middle" class="wx-axis">${esc(label)}</text>`);
    };
    axis(asc, '上升');
    axis(norm360(asc + 180), '下降');
    if (Number.isFinite(mc)) {
      axis(mc, '天顶');
      axis(norm360(mc + 180), '天底');
    }
    const planets = points.filter((p) => p.body !== 'ASC' && p.body !== 'MC')
      .map((p) => ({ ...p, lon: Number(p.lonDeg) }))
      .filter((p) => Number.isFinite(p.lon))
      .sort((a, b) => a.lon - b.lon);
    if (opts.aspectLine) {
      const p=points.find(row=>row.body===opts.aspectLine.natal);
      const q=(opts.transitPoints||points).find(row=>row.body===opts.aspectLine.transit);
      if (p && q) {
        const a=westernWheelPoint(p.lonDeg,asc,65,cx,cy);
        const b=westernWheelPoint(q.lonDeg,asc,opts.transitPoints?115:65,cx,cy);
        parts.push(`<line class="wx-aspect-line" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`);
      }
    }
    if (opts.transitPoints) {
      parts.push('<circle cx="180" cy="170" r="118" fill="none" stroke="#647d71" stroke-dasharray="2 3"/>');
      for (const p of opts.transitPoints) {
        const a=westernWheelPoint(p.lonDeg,asc,116,cx,cy);
        const selected=opts.aspectLine?.transit===p.body;
        parts.push(`<circle class="${selected?'wx-transit-selected':'wx-transit-marker'}" cx="${a.x}" cy="${a.y}" r="${selected?5:3}">
          <title>行运 ${esc(WESTERN_BODY_CN[p.body]||p.body)} · ${p.lonDeg.toFixed(2)}°</title></circle>`);
      }
    }
    const groups = planets.reduce((acc, p) => {
      const g = acc[acc.length - 1];
      if (g && circDiff(p.lon, g[g.length - 1].lon) < 14) g.push(p); else acc.push([p]);
      return acc;
    }, []);
    if (groups.length > 1) {
      const lastGroup = groups[groups.length - 1];
      const firstGroup = groups[0];
      if (circDiff(lastGroup[lastGroup.length - 1].lon, firstGroup[0].lon) < 14) {
        const merged = lastGroup.concat(firstGroup);
        groups.pop();
        groups.shift();
        groups.push(merged);
      }
    }
    const placements = [];
    for (const group of groups) {
      const dense = group.length > 4;
      const base = dense ? 64 : 70;
      const step = group.length > 1 ? Math.min(14, ((dense ? 112 : 118) - base) / (group.length - 1)) : 0;
      group.forEach((p, lane) => placements.push({ p, r: base + lane * step, dense }));
    }
    const placedLabels = [];
    for (const item of placements.slice().sort((a, b) => a.p.lon - b.p.lon)) {
      const { p, r, dense } = item;
      const cn = WESTERN_BODY_CN[p.body] || p.body;
      const sign = p.sign || signOfLon(p.lon);
      const deg = Number(p.degInSign ?? degInSign(p.lon));
      const at = westernWheelPoint(p.lon, asc, r, cx, cy);
      const baseLabel = westernWheelPoint(p.lon, asc, r + 7, cx, cy);
      const anchor = baseLabel.x < cx - 24 ? 'end' : baseLabel.x > cx + 24 ? 'start' : 'middle';
      const w = Math.max(10, cn.length * 9.5);
      const h = 13.2;
      const attempts = [[0, 0], [0, -8], [0, 8], [12, 0], [-12, 0], [0, -16], [24, 0], [-24, 0]];
      let label = null;
      for (const [dx, dy] of attempts) {
        const x = baseLabel.x + dx;
        const y = baseLabel.y - 4 + dy;
        const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
        if (left < 4 || left + w > 356 || y - 10 < 4 || y + 3 > 336) continue;
        const box = { x: left, y: y - 10, w, h };
        if (placedLabels.every((b) => !(box.x < b.x + b.w && b.x < box.x + w && box.y < b.y + h && b.y < box.y + h))) {
          label = { x, y, anchor, box };
          break;
        }
      }
      if (!label) {
        const x = baseLabel.x; const y = baseLabel.y - 4;
        const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
        label = { x, y, anchor, box: { x: left, y: y - 10, w, h } };
      }
      placedLabels.push(label.box);
      const active = opts.selectedBody === p.body || opts.aspectTarget===p.body || opts.aspectLine?.natal===p.body ||
        (!opts.transitPoints && opts.aspectLine?.transit===p.body);
      parts.push(`<g class="wx-hit${active ? ' on' : ''}" role="button" tabindex="0" data-kbd-click aria-label="${esc(cn)} ${esc(sign)} ${deg.toFixed(2)}度 ${esc(String(p.house ?? '—'))}宫" data-ui-click="bankAction('wxPoint','${esc(opts.refKey || '')}|${esc(p.body)}')">
        <circle cx="${at.x.toFixed(2)}" cy="${at.y.toFixed(2)}" r="2.8" fill="#8f2f24"><title>${esc(cn)} ${esc(sign)} ${deg.toFixed(2)}° · ${esc(String(p.house ?? '—'))}宫</title></circle>
        <text x="${label.x.toFixed(2)}" y="${label.y.toFixed(2)}" text-anchor="${label.anchor}" class="wx-planet">${esc(cn)}</text>
      </g>`);
    }
    const legend = planets.map((p) => {
      const cn = WESTERN_BODY_CN[p.body] || p.body;
      const sign = p.sign || signOfLon(p.lon);
      const deg = Number(p.degInSign ?? degInSign(p.lon));
      return `<span>${esc(cn)} ${esc(sign)} ${deg.toFixed(2)}° · ${esc(String(p.house ?? '—'))}宫</span>`;
    }).join('');
    const cuspNote = cusps ? '' : '<div class="note" style="margin-top:6px">题包未提供 12 宫头：本卡只画无宫线盘，行星宫位沿用题包 points.house，不补造宫头。</div>';
    const cuspFromNote = cusps && chart.cuspsFrom
      ? '<div class="small muted" style="margin-top:4px">宫头来源：同一张盘的识盘卡（同源字段，只读，非重算）。</div>' : '';
    const mixNote = cusps && circDiff(cusps[0], asc) > 0.5
      ? '<div class="note" style="margin-top:6px">题包宫头起点与上升点有差异：宫线按题包宫头绘制，上升轴按题包上升点绘制。</div>' : '';
    return `${cuspNote}<div class="wx-wheel-wrap"><svg class="wx-wheel" viewBox="0 0 360 340" role="img" aria-label="西方本命盘：上升在左，黄经逆时针增加">${parts.join('')}</svg></div>
      <div class="wx-legend">${legend}</div>${cuspFromNote}${mixNote}`;
  }
  const aspectNames={conjunction:'合相',sextile:'六合',square:'刑相',trine:'拱相',opposition:'对冲'};
  const planetName=body=>WESTERN_BODY_CN[body]||body;
  const aspectKey=row=>[row.transit,row.natal,row.aspect].join(':');
  const westernViews=new Map();
  const transitCache=new Map();
  const aspectWindows=new WeakMap();
  function westernWorkbench(chart,refKey) {
    const view=westernViews.get(refKey)||{};
    const natal=view.layer==='natal';
    const review=refKey?.startsWith('record|');
    const anchor=calendarDate((chart.transitDate||'').slice(0,10));
    const minDate=calendarDate((chart.input?.instantUtc||'').slice(0,10));
    const supported=review && minDate && minDate>='1800-01-01' && chart.input?.system==='placidus' && !!globalThis.Astronomy;
    const date=supported && calendarDate(view.date)===view.date && view.date>=minDate && view.date<='2200-12-31'?view.date:'';
    const action=(name,value)=>esc('bankAction("'+name+'",'+JSON.stringify([refKey,value])+')');
    const clock=/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(view.clock||'')?view.clock:'00:00';
    const orb=[2,3,5].includes(view.orb)?view.orb:3;
    let dynamic=null,error='';
    const instant=date?new Date(date+'T'+clock+':00Z'):null;
    if (instant && +instant<Date.parse(chart.input.instantUtc)) error='查盘时刻须在出生之后。';
    if (instant && !error) {
      try {
        const cacheKey=[refKey,chart.hash,date,clock,orb].join('|');
        if (!transitCache.has(cacheKey)) {
          if (transitCache.size>=30) transitCache.delete(transitCache.keys().next().value);
          transitCache.set(cacheKey,computeTransits(globalThis.Astronomy,chart.points,instant,orb));
        }
        dynamic=transitCache.get(cacheKey);
      } catch { error='该日行运未能计算，可切回题包原盘。'; }
    }
    const baseRows=natal?natalAspects(chart.points):dynamic?.rows||chart.transits||[];
    const rows=baseRows.filter(row=>!view.filter || row.aspect===view.filter);
    const selected=rows.find(row=>aspectKey(row)===view.selected);
    let windowHTML='';
    if (dynamic && !natal && selected) {
      try {
        if (!aspectWindows.has(selected)) aspectWindows.set(selected,transitWindow(globalThis.Astronomy,selected,instant));
        const window=aspectWindows.get(selected);
        const show=ms=>new Date(ms).toISOString().slice(0,16).replace('T',' ');
        if (window) windowHTML=`<p class="small" data-transit-window>相位窗口（UTC） ${window.start.clipped?'早于 ':''}${show(window.start.time)} 至 ${window.end.clipped?'晚于 ':''}${show(window.end.time)}<br>
          精确相位 ${window.exact.length?window.exact.map(show).join('、'):'本次查找范围内无穿越'} · 前后各查 60 天</p>`;
      } catch { windowHTML='<p class="small muted">该相位窗口暂不可用。</p>'; }
    }
    const table=`<details class="audit western-workbench" ${(view.open ?? ensureState().bankDisplayPrefs.westernTransits!==false)?'open':''} data-ui-toggle="bankAction('wxOpen',[${esc(JSON.stringify(refKey))},this.open])">
      <summary>相位与行运</summary><div class="body">
      <div class="seg"><button type="button" aria-pressed="${natal}" data-ui-click="${action('wxLayer','natal')}">本命相位</button>
      <button type="button" aria-pressed="${!natal}" data-ui-click="${action('wxLayer','transit')}">行运相位</button></div>
      ${supported?`<label class="f" for="wx-date-${esc(refKey)}">复盘查行运（UTC）</label>
        <div class="western-date-row"><input id="wx-date-${esc(refKey)}" data-western-date type="date" min="${minDate}" max="2200-12-31" value="${date || anchor}" data-ui-change="bankAction('wxDate',[${esc(JSON.stringify(refKey))},this.value])">
        <input type="time" aria-label="行运时刻 UTC" value="${clock}" data-ui-change="bankAction('wxClock',[${esc(JSON.stringify(refKey))},this.value])">
        <button type="button" class="chip" data-ui-click="${action('wxDate',date||anchor)}" ${date||anchor?'':'disabled'}>查此时</button>
        <button type="button" class="chip" data-ui-click="${action('wxDate','')}">题包原盘</button></div>
        ${date?chartDateSteps(esc,date,next=>'bankAction("wxDate",'+JSON.stringify([refKey,next])+')',minDate,'2200-12-31'):''}`:''}
      <p class="small muted">${error|| (natal?'按题包黄经计算 · 主要相位容许度 5°':dynamic?'行运外圈 · 地心视黄经 · '+date+' '+clock+' UTC':anchor?'题包行运 · '+anchor:'题包未给行运日期')}</p>
      ${dynamic&&!natal?`<label class="f">行运容许度<select aria-label="行运容许度" data-ui-change="bankAction('wxOrb',[${esc(JSON.stringify(refKey))},Number(this.value)])">${[2,3,5].map(n=>'<option '+(n===orb?'selected':'')+' value="'+n+'">'+n+'°</option>').join('')}</select></label>`:''}
      <label class="f">筛选相位<select aria-label="筛选相位" data-ui-change="bankAction('wxFilter',[${esc(JSON.stringify(refKey))},this.value])">
        <option value="">全部相位</option>${ASPECTS.map(([key])=>`<option value="${key}" ${key===view.filter?'selected':''}>${aspectNames[key]}</option>`).join('')}</select></label>
      ${selected?`<p class="small" tabindex="-1" data-western-selected>${esc(planetName(selected.transit)+' · '+(aspectNames[selected.aspect]||selected.aspect)+' · '+planetName(selected.natal))}</p>
        ${refKey?.startsWith('draft|')?`<button type="button" class="paper-link" data-western-note data-ui-click="${action('wxNote',(natal?'N:':'T:')+aspectKey(selected))}">记这条相位</button>`:''}`:''}
      ${windowHTML}
      ${rows.length?`<ul class="wx-aspect-list">${rows.map(row=>`<li><button type="button" class="paper-link" aria-pressed="${row===selected}" data-ui-click="${action('wxSelect',aspectKey(row))}">
        <span>${esc(planetName(row.transit)+' '+(aspectNames[row.aspect]||row.aspect)+' '+planetName(row.natal))}</span><small>${Number(row.orb).toFixed(2)}° ${esc(row.phase||'')}</small></button></li>`).join('')}</ul>`:'<p class="small muted">当前条件下无相位。</p>'}
      </div></details>`;
    return {table,aspectLine:natal||dynamic?selected:null,aspectTarget:selected?.natal,transitPoints:!natal?dynamic?.positions:null};
  }
  function westernBoardHTML(chart, opts = {}) {
    const points = chart.points || [];
    const work=westernWorkbench(chart,opts.refKey);
    const bodyName = WESTERN_BODY_CN;
    const sel = opts.selectedBody ? points.find((p) => p.body === opts.selectedBody) : null;
    const selCn = sel ? (bodyName[sel.body] || sel.body) : '';
    const selTransits = sel && Array.isArray(chart.transits)
      ? chart.transits.filter((t) => t.transit === sel.body || t.natal === sel.body) : [];
    const pointDetail = sel ? `<div class="card wx-point-detail" tabindex="-1">
      <div class="spread"><h2>${esc(selCn)} · 行星详情</h2><button class="chip" data-ui-click="bankAction('wxPoint','${esc(opts.refKey || '')}|${esc(sel.body)}')">收起</button></div>
      <div class="meta" style="margin-top:6px">黄经 <b>${Number(sel.lonDeg).toFixed(4)}°</b> · ${esc(sel.sign || signOfLon(sel.lonDeg))} ${esc(String(sel.degInSign ?? degInSign(sel.lonDeg)))}° · 第 ${esc(String(sel.house ?? '—'))} 宫</div>
      ${selTransits.length ? `<div class="small" style="margin-top:6px"><b>题包行运相位</b></div>${selTransits.map((t) => `<div class="small muted">${esc(bodyName[t.transit] || t.transit)} 对 ${esc(bodyName[t.natal] || t.natal)} · ${esc(t.aspect || '—')} · orb ${esc(String(t.orb ?? '—'))}°</div>`).join('')}` : '<div class="small muted" style="margin-top:6px">该行星在题包行运表中无相位记录。</div>'}
      ${chartNoteControls((opts.refKey||'')+'|'+sel.body,chart,sel.body,'natal')}
    </div>` : '';
    return `${westernWheelSVG(chart, {...opts,aspectLine:work.aspectLine,aspectTarget:work.aspectTarget,transitPoints:work.transitPoints})}${work.table}
      <div class="small muted" style="margin-top:4px">点行星看落座与度数，点相位在盘上定位。</div>
      ${pointDetail}
      <div class="small muted" style="margin-top:4px">脚注：${esc(fmtInstant(chart.input?.instantUtc))} · lat ${esc(String(chart.input?.lat ?? '—'))} / lon ${esc(String(chart.input?.lon ?? '—'))} · ${esc(chart.input?.system || '—')}。本命与宫头采用题包快照。复盘行运在相位工具内单独查看。</div>
      <div class="kpi" style="margin-top:8px">
        <div class="box main"><div class="num">${esc(chart.ascSign || '—')}</div><div class="lbl">上升 ASC</div></div>
        <div class="box"><div class="num">${esc(degInSign(chart.ascDeg))}°</div><div class="lbl">ASC 度数</div></div>
        <div class="box"><div class="num">${esc(chart.input?.system || '—')}</div><div class="lbl">宫制</div></div>
      </div>
      <table class="wx-table"><thead><tr><th>点</th><th>星座</th><th>度数</th><th>宫</th></tr></thead><tbody>
      ${points.map((p) => `<tr><td>${esc(bodyName[p.body] || p.body || '—')}</td><td>${esc(signOfLon(p.lonDeg))}</td><td>${esc(degInSign(p.lonDeg))}°</td><td>${esc(String(p.house ?? '—'))}</td></tr>`).join('')}
      </tbody></table>
      ${chart.appView==='PENDING_TRANSITS'&&!chart.transits?.length?'<p class="small muted">题包未提供行运相位。</p>':''}`;
  }
  function chartHTML(chart,opts) {
    if(snapshotHasMarkup(chart))return '<div class="note">原盘暂不可读取，原断仍可查阅。</div>';
    try { return renderBankChart(chart,opts); }
    catch { return '<div class="note">原盘暂不可读取，原断仍可查阅。</div>'; }
  }
  function renderBankChart(chart, opts) {
    if (!chart) return '';
    if (chart.kind === 'meihua') return meihuaBoardHTML(chart, opts);
    if (chart.kind === 'bazi') return baziBoardHTML(chart);
    if (chart.kind === 'ziwei') return ziweiBoardHTML(chart, opts);
    if (chart.kind === 'western') return westernBoardHTML(chart, { ...opts, selectedBody: ui.wxPoint && ui.wxPoint.refKey === opts?.refKey ? ui.wxPoint.body : null });
    return qimenBoardHTML(chart, opts);
  }

  // ---------- 流程 ----------
  function methodValueOptions(card) {
    if (card.mode === 'RULE_APPLICATION') return [...(card.options || []), 'UNDECIDED', 'ABSTAIN'];
    if (card.mode === 'BINARY') return ['YES', 'NO', 'UNDECIDED', 'ABSTAIN'];
    return [];
  }
  function valueLabel(value, card) {
    const personEvent = card?.targetType === 'PERSON_PUBLIC_EVENT_OCCURRENCE';
    const techEvent = card?.questionType === 'TECH_EQUITY_EXIT';
    if (value === 'YES') return (personEvent || techEvent) ? '是' : '成';
    if (value === 'NO') return (personEvent || techEvent) ? '否' : '败';
    if (value === 'UNDECIDED') return '未定';
    if (value === 'ABSTAIN') return '弃权';
    if (value === 'ANALYSIS') return '完成分析';
    return OPTION_NAMES[value] || value || '—';
  }
  function newDraft(cardId, again) {
    const card = packCard(cardId);
    const prior = uniqueRecords([...recordsForQuestion(card), ...caseRevealRecords(card)]);
    const knownCase = hasIntroExposure(S(),card.caseId);
    const attemptType = (again || prior.length || knownCase) ? 'REVIEW' : 'FIRST';
    const available = availableMethods(card).map((m) => m.key);
    const selected = available.includes('PACK_QIMEN') ? ['PACK_QIMEN']
      : available.includes('PACK_MEIHUA') ? ['PACK_MEIHUA']
      : available.includes('PACK_BAZI_AUDIT') ? ['PACK_BAZI_AUDIT']
      : available.includes('PACK_ZIWEI_AUDIT') ? ['PACK_ZIWEI_AUDIT']
      : available.includes('PACK_WESTERN_AUDIT') ? ['PACK_WESTERN_AUDIT']
      : (available.includes('RECOMPUTED_QIMEN') ? ['RECOMPUTED_QIMEN'] : []);
    return {
      cardId, packId: B.pack?.packId || null, packVersion: B.pack?.version || null,
      eventKey: questionKey(card), step: 1, attemptType, postReveal: attemptType === 'REVIEW',
      priorRecordIds: prior.map((r) => r.recordId), priorEventCards: [...new Set(prior.map((r) => r.cardId))],
      selectedMethods: selected, methodCards: {}, charts: {}, chartErrors: {}, qimenRuleBindings: {},
      methodJudgments: [], fusionViewedMethods: [], methodDraft: {}, temp: {},
      ziweiLayer: ensureState().bankDisplayPrefs?.ziweiLayer || 'natal',
      synthesis: null, synthesisDraft: null, hintUsed: false, hintText: null, knownCase, startedAtUtc: nowIso(),
    };
  }
  function stashSupersededDraft(cardId) {
    const s = ensureState();
    const d = s.bankDrafts[cardId];
    if (!d) return false;
    if (d.packId === (B.pack?.packId || null) && d.packVersion === (B.pack?.version || null)) return false;
    // 新包仍含此卡时保留草稿原版本；盘面身份由 ensureChart 判定新建盘或仅刷新视图。
    if (packCard(cardId)) return false;
    s.bankDraftsArchive = s.bankDraftsArchive || {};
    s.bankDraftsArchive[`${d.packVersion || 'LEGACY'}|${cardId}`] = d;
    delete s.bankDrafts[cardId];
    return true;
  }
  function applyIntroExposure(draft) {
    if(!draft.submittedRecordId && !draft.knownCase && hasIntroExposure(S(),packCard(draft.cardId)?.caseId)) {
      Object.assign(draft,{knownCase:true,attemptType:'REVIEW',postReveal:true});return true;
    }
    return false;
  }
  function getDraft(cardId, again) {
    const s = ensureState();
    const card = packCard(cardId);
    if (again) {
      const draft = newDraft(cardId, true);
      s.bankDrafts[cardId] = draft;
      persist();
      return draft;
    }
    stashSupersededDraft(cardId);
    if (!s.bankDrafts[cardId]) {
      s.bankDrafts[cardId] = newDraft(cardId, false);
      persist();
      return s.bankDrafts[cardId];
    }
    const draft = s.bankDrafts[cardId];
    let changed = applyIntroExposure(draft);
    if (!draft.methodCards || typeof draft.methodCards !== 'object') { draft.methodCards = {}; changed = true; }
    if (!draft.qimenRuleBindings || typeof draft.qimenRuleBindings !== 'object') {
      draft.qimenRuleBindings = draft.jixingBindings && typeof draft.jixingBindings === 'object' ? draft.jixingBindings : {};
      delete draft.jixingBindings;
      changed = true;
    }
    const key = questionKey(card);
    if (!draft.submittedRecordId && draft.eventKey!==key) { draft.eventKey = key; changed = true; }
    if (!draft.submittedRecordId && draft.attemptType === 'FIRST') {
      const prior = uniqueRecords([...recordsForQuestion(card), ...caseRevealRecords(card)]);
      if (prior.length) {
        draft.attemptType = 'REVIEW'; draft.postReveal = true;
        draft.priorRecordIds = prior.map((r) => r.recordId);
        draft.priorEventCards = [...new Set(prior.map((r) => r.cardId))];
        changed = true;
      }
    }

    if (changed) persist();
    return draft;
  }
  function caseBatchList() { return Object.values(ensureState().bankCaseBatches || {}); }
  function caseBatchById(batchId) { return caseBatchList().find((b) => b && b.batchId === batchId) || null; }
  function linkedCaseBatch(record,preferred=null) {
    if(!record.caseBatchId)return null;
    for(const batch of [preferred,...caseBatchList()]){
      if(bankBatchSourceId(batch)!==record.caseBatchId)continue;
      const rows=bankBatchRecords(batch,records());
      if(rows?.includes(record))return {batch,rows};
    }
    return null;
  }
  function caseBatchesForCase(caseId) {
    return caseBatchList()
      .filter((b) => b && !b.importedFromBatchId && b.caseId === caseId && b.packId === B.pack?.packId && b.packVersion === B.pack?.version)
      .sort((a, b) => Date.parse(b.createdAtUtc || 0) - Date.parse(a.createdAtUtc || 0));
  }
  function caseBatchCurrent(caseId) {
    const list = caseBatchesForCase(caseId);
    return list.find((b) => b.status !== 'SEALED') || list[0] || null;
  }
  function casePriorRecords(caseId) {
    return records().filter((r) => r.caseId === caseId && r.pack?.packId === B.pack?.packId);
  }
  function newCaseBatch(caseId, selected) {
    const s = ensureState();
    const cards = B.pack.cards.filter((c) => c.caseId === caseId).map((c) => c.cardId);
    if (!cards.length) throw Error('CASE_HAS_NO_CARDS');
    const prior = casePriorRecords(caseId);
    const batch = {
      batchId: newId('CASEBATCH'), caseId, packId: B.pack.packId, packVersion: B.pack.version,
      selectedCardIds: selected ? cards.filter(id=>selected.includes(id)) : cards,
      knownCase:hasIntroExposure(s,caseId),attemptType:prior.length||hasIntroExposure(s,caseId)?'REVIEW':'FIRST',
      status: 'OPEN', createdAtUtc: nowIso(), updatedAtUtc: nowIso(), sealedAtUtc: null, recordIds: [], sealing: false,
    };
    s.bankCaseBatches = s.bankCaseBatches || {};
    s.bankCaseBatches[batch.batchId] = batch;
    if (!persistOrWarn()) {
      delete s.bankCaseBatches[batch.batchId];
      throw Error('本机未能保存练习草稿');
    }
    return batch;
  }
  function ensureCaseBatch(caseId) {
    const current = caseBatchCurrent(caseId);
    return current || newCaseBatch(caseId);
  }
  function caseBatchCards(batch) {
    const order = new Map(batch.selectedCardIds.map((id, i) => [id, i]));
    return B.pack.cards.filter((c) => c.caseId === batch.caseId && order.has(c.cardId))
      .sort((a, b) => order.get(a.cardId) - order.get(b.cardId));
  }
  function caseBatchDraft(batch, cardId, create = true) {
    const s = ensureState();
    let draft = s.bankDrafts[cardId];
    if (draft?.submittedRecordId) draft = create ? getDraft(cardId, true) : null;
    else if (!draft && create) draft = getDraft(cardId, false);
    if (!draft) return null;
    if (batch.knownCase && !draft.knownCase) {
      Object.assign(draft, {knownCase:true, attemptType:'REVIEW', postReveal:true});
      persist();
    }
    if (draft.caseBatchId !== batch.batchId) {
      draft.caseBatchId = batch.batchId;
      draft.batchSavedAtUtc = null;
      persist();
    }
    return draft;
  }
  function caseBatchSaved(batch, draft) {
    if(!draft||draft.caseBatchId!==batch.batchId||!draft.batchSavedAtUtc)return false;
    const keys=draft.selectedMethods||[];
    return keys.length===1?savedMethodsFor(draft,keys).length===1:validSynthesis(draft,keys);
  }
  function caseBatchSavedCount(batch) {
    return caseBatchCards(batch).filter((c) => caseBatchSaved(batch, ensureState().bankDrafts[c.cardId])).length;
  }
  let draftPersistTimer = null;
  function persistDraftSoon() {
    if (draftPersistTimer) return;
    draftPersistTimer = setTimeout(() => { draftPersistTimer = null; persist(); }, 150);
  }
  function flushDraft() {
    if (draftPersistTimer) { clearTimeout(draftPersistTimer); draftPersistTimer = null; }
    if (activeDraft) { captureInputs(activeDraft); persist(); }
  }
  function inputDraft(kind, key, value) {
    const d = activeDraft;
    if (!d) return;
    d.temp = d.temp || {};
    const methodField=['basis','timing','conditions'].includes(kind);
    const prior=d.temp[kind]?.[key]??d.methodJudgments?.find(m=>m.methodKey===key)?.[kind]??'';
    if(methodField&&prior===value)return;
    if (kind === 'basis') { d.temp.basis = d.temp.basis || {}; d.temp.basis[key] = value; }
    else if (kind === 'timing' || kind === 'conditions') { d.temp[kind] = d.temp[kind] || {}; d.temp[kind][key] = value; }
    else if (kind === 'tradeoff' || kind === 'newEvidence' || kind === 'difference') d.temp[kind] = value;
    else if (kind === 'analysis') d.temp.analysis = value;
    else if (kind === 'qimen') { d.qimenNotes = d.qimenNotes || {}; d.qimenNotes[key] = value; }
    d.updatedAtUtc = nowIso();
    if (d.caseBatchId) d.batchSavedAtUtc = null;
    if (methodField&&d.synthesis)invalidateSynthesis(d);
    persistDraftSoon();
  }
  function captureInputs(draft) {
    if (!draft) return;
    draft.temp = draft.temp || {};
    draft.temp.basis = draft.temp.basis || {};
    for (const key of draft.selectedMethods || []) {
      const el = document.getElementById(`basis-${key}`);
      if (el) draft.temp.basis[key] = el.value;
      const tm = document.getElementById(`timing-${key}`);
      if (tm) { draft.temp.timing = draft.temp.timing || {}; draft.temp.timing[key] = tm.value; }
      const cd = document.getElementById(`conditions-${key}`);
      if (cd) { draft.temp.conditions = draft.temp.conditions || {}; draft.temp.conditions[key] = cd.value; }
    }
    const tradeoff = document.getElementById('bank-tradeoff');
    if (tradeoff) draft.temp.tradeoff = tradeoff.value;
    const difference=document.getElementById('fusion-difference');
    const evidence=document.getElementById('fusion-new-evidence');
    if(difference)draft.temp.difference=difference.value;
    if(evidence)draft.temp.newEvidence=evidence.value;
    const analysis = document.getElementById('bank-analysis');
    if (analysis) draft.temp.analysis = analysis.value;
    const qs = document.getElementById('qimen-support');
    const qc = document.getElementById('qimen-contradict');
    const qt = document.getElementById('qimen-timing');
    const qsym = document.getElementById('qimen-symbol');
    const qrep = document.getElementById('qimen-represents');
    if (qs || qc || qt || qsym || qrep) {
      draft.qimenNotes = draft.qimenNotes || {};
      if (qs) draft.qimenNotes.support = qs.value;
      if (qc) draft.qimenNotes.contradict = qc.value;
      if (qt) draft.qimenNotes.timing = qt.value;
      if (qsym) draft.qimenNotes.symbol = qsym.value;
      if (qrep) draft.qimenNotes.represents = qrep.value;
    }
  }
  function hintFor(card) {
    if (isTechEquityCard(card)) return card.practiceHint || '以判断日前的公开资料入题；选奇门或梅花按当前时间起盘，写下判断依据、应期与改判条件。';
    if (isPersonCard(card)) {
      if (isJudgmentCard(card)) return '这是人类判断练习，本题不提供机器答案。先读题面事件与年份，再按公开记录判是/否；本题只判人类练习对错，不并入方法准确率。';
      if (card.targetType === 'BAZI_ANNUAL_TEN_GOD_CATEGORY') return '按题包快照：先看日主天干，再看流年天干与日主的十神关系；只做盘面读数分类，不做事件断语。';
      if (String(card.targetType).startsWith('ZIWEI')) {
        if (card.targetType === 'ZIWEI_DECADAL_PALACE') return '紫微大限：先按大限地支定位本命落宫，再看该宫主星与三方四正。运限宫名是运限层名称，不等于本命宫名；题包未提供的字段不补算。';
        if (card.targetType === 'ZIWEI_DAYUN') return '紫微大限干支：先取大限干支，再核对本命落宫与年龄段；题包没有完整年盘时只读已有字段，不自行补盘。';
        return '紫微：本命看命宫、身宫与三方四正；大限看运限落宫与限四化；流年层只读题包提供的流年干支与流年四化，不把流年四化当作本命四化，也不把流年层当作完整十二宫年盘。';
      }
      if (card.targetType === 'WESTERN_NATAL_ASC_SIGN') return '按题包快照读 ASC 黄经所在的 30° 星座区间；上升对出生时间敏感，A 级出生资料精度低于 AA。';
      return '按题包快照读盘，只声明计算口径，不做事件预测。';
    }
    if (card.mode === 'BINARY') {
      if (/QIMEN/i.test(String(card.method || ''))) {
        return `奇门：先定用神（值符、值使、日干、时干或目标对应的门星神），再看用神落宫的旺衰、门宫生克与旬空/击刑/门迫；最后只判题面目标——“${targetName(card.targetType)}”在期限内是否达成，不泛化吉凶。`;
      }
      return `先锁定目标：${targetName(card.targetType)}；观察窗 ${card.target?.window?.startUtc || '—'} 至 ${card.target?.window?.endUtc || '—'}。只判窗内“是否足额收到题面目标”；不把迟延履行金、诉讼费或窗口后到账自动并入，除非题面目标明确包含。`;
    }
    if (card.mode === 'RULE_APPLICATION') {
      if (/QIMEN/i.test(String(card.method || ''))) {
        return '奇门读盘题：先按题面要求定位值符/值使/日干/时干或六仪击刑等结构性规则，再核对落宫与天盘干；缺天盘干时不得用同宫地盘干代替。';
      }
      return '先判角色/主体能否唯一定位，再判条款族能否适用；角色不唯一时不要强行给“可判到账”。先选诊断状态，再写依据。';
    }
    return '先问目标数字在提问时点是否可知；若用事后金额反推目标，结论会变成同义反复。写出你采用的判断目标和理由。';
  }
  function fmtInstant(v) {
    if (!v) return '—';
    return String(v).replace('T', ' ').replace(/\.000Z$/, 'Z');
  }
  function fmtWhen(v) {
    if (!v) return '—';
    const d = new Date(v);
    if (!Number.isFinite(d.getTime())) return String(v);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  const TIME_MODE_ZH = { CIVIL: '民用时（东八区）', MEAN_SOLAR: '平太阳时', TRUE_SOLAR: '真太阳时' };
  const DAY_BOUNDARY_ZH = { ZI: '晚子算次日（23:00 换日）', MIDNIGHT: '晚子算当日（00:00 换日）' };
  function timeModeZh(v) { return TIME_MODE_ZH[v] || v || '—'; }
  function dayBoundaryZh(v) { return DAY_BOUNDARY_ZH[v] || v || '—'; }
  const DEADLINE_BASIS_TEXT = {
    WINDOW_END: '事件窗口末',
    CALENDAR_YEAR_END: '日历年末',
    DATE_ONLY_END: '日期末',
    NO_DEADLINE: '不设期限',
    NOT_APPLICABLE: '不适用',
  };
  function timeSemanticsOf(card, caseRow) {
    return card?.timeSemantics || caseRow?.timeSemantics || null;
  }
  function judgmentPointOf(card, caseRow) {
    const ts = timeSemanticsOf(card, caseRow);
    if (ts) return ts.judgmentAtUtc || ts.askedAtUtc || null;
    return card.informationCutoffUtc || caseRow?.informationCutoffUtc || caseRow?.cutoffUtc
      || card.target?.judgmentAtUtc || card.judgmentAtUtc || card.askedAtUtc || caseRow?.askedAtUtc || null;
  }
  function eventDeadlineOf(card) {
    if(card.eventIdentity?.deadlineBasis==='DATE_ONLY_END'||forwardHoldEventKey(card))return null;
    return card.eventIdentity?.deadline
      || card.target?.window?.endUtc
      || card.target?.resolutionUtc
      || (card.target?.endDate ? `${card.target.endDate}T23:59:59.000Z` : null)
      || null;
  }
  function deadlineTextOf(ts, card) {
    if (isTechEquityCard(card)) return ts?.targetEndDate || card?.target?.endDate || '题面未固定期限';
    if (ts) {
      if (ts.eventDeadlineUtc) return fmtInstant(ts.eventDeadlineUtc);
      return DEADLINE_BASIS_TEXT[ts.deadlineBasis] || '题面未固定期限';
    }
    const deadline = eventDeadlineOf(card);
    return deadline ? fmtInstant(deadline) : '题面未固定期限';
  }
  function timeFactsHTML(card, caseRow) {
    if (isTechEquityCard(card)) {
      const ts = timeSemanticsOf(card, caseRow) || {};
      const rows = [
        ['判断日', ts.judgmentDate || card.cutoffDate || '—'],
        ['事件截止', ts.targetEndDate || card.target?.endDate || '—'],
        ['起盘', '练习时当前起盘'],
      ];
      return `<div class="time-facts" role="group" aria-label="时间语义">${rows.map(([k, v]) => `<div class="time-fact"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div><div class="small muted" style="margin-top:2px">资料截止 ${esc(card.cutoffDate || '—')}；历史起卦时间留空，不以当前盘充当历史盘。</div>`;
    }
    const ts = timeSemanticsOf(card, caseRow);
    if (!ts) return '';
    const rows = [];
    if (ts.judgmentAtUtc) rows.push(['判断时点', fmtInstant(ts.judgmentAtUtc)]);
    else if (ts.askedAtUtc) rows.push(['信息截止', fmtInstant(ts.askedAtUtc)]);
    if (ts.targetYear) rows.push(['目标年份', String(ts.targetYear)]);
    rows.push(['事件截止', deadlineTextOf(ts, card)]);
    if (ts.windowStartUtc && ts.windowEndUtc && ts.windowStartUtc !== ts.eventDeadlineUtc) {
      rows.push(['事件窗口', `${fmtInstant(ts.windowStartUtc)} ~ ${fmtInstant(ts.windowEndUtc)}`]);
    }
    const basis = DEADLINE_BASIS_TEXT[ts.deadlineBasis] || null;
    return `<div class="time-facts" role="group" aria-label="时间语义">${rows.map(([k, v]) => `<div class="time-fact"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>${basis ? `<div class="small muted" style="margin-top:2px">期限口径：${esc(basis)}；判断时点不是事件期限。</div>` : ''}`;
  }
  function targetTextOf(card, caseRow) {
    if (isTechEquityCard(card)) return `${targetName(card.targetType)} · 判断日 ${card.cutoffDate || '—'} · 期限 ${card.target?.endDate || '—'}`;
    const t = card.target || {};
    const ts = timeSemanticsOf(card, caseRow);
    if (ts) {
      const year = ts.targetYear ?? t.year;
      const amount = t.amount ? ` · 金额 ${esc(t.amount)}` : '';
      return `${targetName(card.targetType)}${year ? ` · ${year} 年` : ''}${amount}`;
    }
    const judgment = fmtInstant(judgmentPointOf(card, caseRow));
    const deadline = eventDeadlineOf(card) ? fmtInstant(eventDeadlineOf(card)) : '题面未固定期限';
    const windowText = t.window?.startUtc && t.window?.endUtc ? `观察窗 ${fmtInstant(t.window.startUtc)} ~ ${fmtInstant(t.window.endUtc)}` : '';
    if (isPersonCard(card)) {
      return `${targetName(card.targetType)}${t.year ? ` · ${t.year} 年` : ''} · 判断时点 ${judgment} · 事件期限 ${deadline}`;
    }
    const amount = t.amount ? ` · 金额 ${esc(t.amount)}` : '';
    if (windowText) return `${targetName(card.targetType)}${amount} · 判断时点 ${judgment} · ${windowText}`;
    if (t.entryDate) return `${targetName(card.targetType)} · 判断时点 ${judgment} · 期限 ${esc(t.entryDate)} ~ ${esc(t.endDate || '—')}（${esc(t.horizonTradingDays || '—')} 交易日）`;
    if (t.resolutionUtc) return `${targetName(card.targetType)} · 判断时点 ${judgment} · 期限 结算 ${fmtInstant(t.resolutionUtc)}`;
    return `${targetName(card.targetType)} · 判断时点 ${judgment} · 题面未固定期限`;
  }
  function eventTimeReadingHTML(card) {
    const e = card?.eventTimeReading;
    if (!e) return '';
    if (e.method === 'WESTERN') {
      const n = Array.isArray(e.nodes) ? e.nodes.length : 13;
      return `<div class="small muted" style="margin-top:2px">时间读数：${esc(String(n))} 个采样节点（12 个月初 00:00Z + 期限末）；node1 是判断时点，不代表全年盘面。</div>`;
    }
    if (e.method === 'ZIWEI') {
      const ref = e.lunarYearScope?.referenceDate || '—';
      return `<div class="small muted" style="margin-top:2px">时间读数：本命十二宫 + 大限 + 流年四化叠加（全年同一流年四化，流年以 ${esc(ref)} 定盘），不把年初单日当独立盘面。</div>`;
    }
    return '';
  }
  function visibleBriefHTML(card, draft) {
    const caseRow = packCase(card.caseId);
    const birth = caseRow?.birthData;
    const input = draft.canonicalInput;
    const caliber = input ? ([input.timeMode, input.dayBoundary].filter(Boolean).join(' / ') || '题包未提供') : (card.chartInput?.timeMode ? `${card.chartInput.timeMode} / ${card.chartInput.dayBoundary || '—'}` : '题包未提供');
    const ts = timeSemanticsOf(card, caseRow);
    const point = ts?.judgmentAtUtc ? fmtInstant(ts.judgmentAtUtc) : ts?.askedAtUtc ? fmtInstant(ts.askedAtUtc) : null;
    const deadline = deadlineTextOf(ts, card);
    return `<div class="card brief-card">
      <div class="spread"><span class="chip">${esc(modeTextFor(card.mode, card))}</span><span class="chip teal">${esc(targetName(card.targetType))}</span>${caseRow?.practiceTargetAudit?.disposition === 'HISTORICAL_STUDY_ONLY' ? '<span class="chip orange">历史研习 · 不入默认评价</span>' : ''}</div>
      <div class="small" style="margin-top:6px"><b>${esc(card.practiceQuestion || '—')}</b></div>
      <div class="small muted" style="margin-top:4px">${point ? `判断时点 ${esc(point)} · ` : ''}事件截止 ${esc(deadline)}</div>
      ${eventTimeReadingHTML(card)}
      <details class="audit"><summary>资料</summary><div class="body">
        <div>目标：${targetTextOf(card, caseRow)}</div>
        <div style="margin-top:4px">原题：${esc(card.originalQuestion || card.practiceQuestion || '—')}</div>
        ${(card.knownAtCutoff || []).length ? `<div style="margin-top:2px">提问时点已知：${(card.knownAtCutoff || []).map((x) => esc(x)).join('；')}</div>` : ''}
        ${card.construction?.note ? `<div style="margin-top:2px">背景/构造：${esc(card.construction.note)}</div>` : ''}
        ${timeFactsHTML(card, caseRow)}
        ${birth ? `<div style="margin-top:4px">出生：${esc(birth.localDate || '—')} ${esc(birth.localTime || '')} · ${esc(birth.place || '—')} · ${esc(birth.tz || '—')} · Rodden ${esc(birth.rating || '—')}</div>` : ''}
        <div style="margin-top:2px">排盘口径：${esc(caliber)}${input?.method ? ` · 法：${esc(methodEngineLabel(input.method))}` : ''}</div>
        <div style="margin-top:4px">题包：${esc(B.pack?.version || '—')}${draft.packVersion && draft.packVersion !== B.pack?.version ? ` · 草稿原版本 ${esc(draft.packVersion)}（未改写）` : ''} · 修订 ${esc(B.pack?.revision || '—')} · manifest ${esc(shortHash(B.pack?.manifestSha256))}<br>
        caseId：${esc(card.caseId)}<br>cardId：${esc(card.cardId)}<br>targetType：${esc(card.targetType || '—')} · eventRef：${esc(card.eventRef || '—')}<br>
        盘面：${esc(card.chartIdentity?.stableChartKey || '—')}<br>输入哈希：${esc(shortHash(draft.inputHash))} · eventKey：${esc(draft.eventKey || questionKey(card))}</div>
      </div></details>
    </div>`;
  }
  function inputSummaryHTML(draft) {
    const input = draft.canonicalInput;
    if (!input) {
      const chartInput = Object.values(draft.charts || {}).find((c) => c?.input)?.input || null;
      if (chartInput) {
        return `<details class="audit card"><summary>技术详情（当前起盘输入/哈希）</summary><div class="body">
          <div class="spread"><h2>练习时当前起盘</h2><span class="chip blue">CURRENT_CAST</span></div>
          <div class="meta">时刻：<b>${esc(chartInput.instantUtc || '—')}</b> · 地点：${esc(chartInput.place || '—')} · 时区：${esc(chartInput.timezone || '—')}</div>
          <div class="small muted" style="margin-top:4px">历史起卦时间留空；当前盘不当作历史原盘。</div>
        </div></details>`;
      }
      if (isTechEquityPack()) return '<div class="note">本题按练习时当前时间起盘；先选奇门或梅花，再生成盘面。</div>';
      return '<div class="note">题包未提供可冻结输入；请按缺资料记录。</div>';
    }
    return `<details class="audit card"><summary>技术详情（冻结输入/哈希/口径）</summary><div class="body">
      <div class="spread"><h2>输入已冻结</h2><span class="chip green">FROZEN</span></div>
      <div class="meta">时刻：<b>${esc(input.instantUtc || '—')}</b> · 地点：${esc(input.place || '—')} · 时区：${esc(input.timezone || '—')}</div>
      ${input.localDate ? `<div class="meta">当地：${esc(input.localDate)} ${esc(input.localTime || '')}${input.timeIndex !== undefined ? ` · 时辰序 ${esc(String(input.timeIndex))}` : ''} · 出生评级 ${esc(input.rating || '—')}</div>` : ''}
      <div class="meta">口径：${esc(input.timeMode || '—')} / ${esc(input.dayBoundary || '—')} · 法：${esc(methodEngineLabel(input.method))} · 盘：${esc(input.boardType || input.system || '—')}${input.lateZiHourMode ? ` · 晚子：${esc(input.lateZiHourMode)}` : ''}</div>
      ${input.lat !== undefined && input.lon !== undefined ? `<div class="small muted" style="margin-top:2px">出生地经纬度 ${esc(String(input.lat))}, ${esc(String(input.lon))}${input.rating ? ` · Rodden ${esc(input.rating)}` : ''}</div>` : ''}
      <div class="small muted" style="margin-top:4px">输入哈希 ${esc(shortHash(draft.inputHash))}</div>
    </div></details>`;
  }

  function stepperHTML(step) {
    const segs = [
      ['1', '看懂'],
      ['2', '看盘'],
      ['3', '判断'],
      ['4', '揭晓'],
    ];
    const rail = segs.map(([n, title]) => {
      const current = Number(n) === Number(step);
      const done = Number(n) < Number(step);
      const cls = `bank-step ${current ? 'on' : done ? 'done' : ''}`;
      const cur = current ? ' aria-current="step"' : '';
      if (done) return `<button type="button" class="${cls}"${cur} aria-label="返回第${n}段：${title}" data-ui-click="bankAction('step','${n}')"><span class="no">${n}</span><b>${title}</b></button>`;
      return `<div class="${cls}"${cur}><span class="no">${n}</span><b>${title}</b></div>`;
    }).join('');
    return `<div class="bank-steps">${rail}</div>
    <details class="audit bank-step-detail"><summary>四段八步 · 原则</summary><div class="body">
      <b>① 原问题</b> · <b>② 背景与目标澄清</b> · <b>③ 选择适用方法</b> · <b>④ 冻结输入</b> · <b>⑤ 真实排盘</b> · <b>⑥ 各法判断</b> · <b>⑦ 合参与取舍</b> · <b>⑧ 对照与复盘</b><br>
      先锁题面与期限，再选法看盘；单法只留主结论与依据，多法才写取舍；揭晓前不展示结局，提交后不改首答。
    </div></details>`;
  }

  function renderPicker(back = { name: 'home' }) {
    activeDraft = null;
    if (!ui.pickerTabReady) {
      const pref = ensureState().bankDisplayPrefs?.pickerTab;
      if (['event', 'chart', 'fusion', 'analysis'].includes(pref)) ui.pickerTab = pref;
      ui.pickerTabReady = true;
    }
    if (!ui.prefsReady) {
      ui.prefsReady = true;
    }
    if (isTechEquityPack()) ui.pickerTab = 'event';
    const header = topbar('题库练习', back);
    if (B.status === 'loading') return header + `<div class="screen"><div class="card"><div class="spread"><h2>正在校验题包</h2><span class="chip blue">只读</span></div><div class="desc">读取当前题包的清单、案例、卡片和评分核心，并逐文件核对 SHA-256。</div></div></div>` + tabbar('home');
    if (B.status === 'error') return header + `<div class="screen">
      <div class="verdict bad">题库未加载</div>
      <div class="card"><h2>原因</h2><div class="desc">${esc(B.error || '未知错误')}</div>
      <div class="small muted" style="margin-top:6px">请确认应用根 bank/practice-delivery/ 下当前题包目录完整，并通过本地 HTTP 启动器打开（file:// 不能 fetch 题包）。</div>
      <button class="act primary" data-ui-click="bankAction('reload')">重新校验题包</button>
      <button class="act ghost" data-ui-click="go({name:'library'})">去题库页看说明</button></div>
      <div class="note">本机旧案的五门自由练习仍可使用；题库未加载不妨碍旧记录。</div>
    </div>` + tabbar('home');
    const p = B.pack;
    normalizePickerFilters();
    const cards = filteredPickerCards();
    const baseCards = pickerModeCards();
    const topics = [...new Set(baseCards.filter(c=>!ui.pickerMethod || c.method===ui.pickerMethod).map(c=>c.targetType))];
    const methods = [...new Set(baseCards.filter(c=>!ui.pickerTopic || c.targetType===ui.pickerTopic).map(c=>c.method).filter(Boolean))];
    const hasMethodFilter = methods.length > 0;
    const first=!records().some(r=>r.pack?.version===p.version)&&!Object.values(ensureState().bankDrafts||{}).some(d=>d.packVersion===p.version)
      ? pickerModeCards('event').find(c=>!c.__optionLabelMismatch&&!cardInputMissing(c)&&availableMethods(c).length):null;
    const tabCounts = Object.fromEntries(['event','chart','fusion','analysis'].map(t=>[t,pickerModeCards(t).length]));
    const tabs = [['event','断事'],['chart','识盘'],['fusion','合参'],['analysis','辨析']].filter(([t])=>tabCounts[t]>0);

    return header + `<div class="screen">
      ${fixtureBannerHTML()}
      <div class="banner">${isTechEquityPack() ? `科技投资 · ${p.cases.length} 案 · ${p.cards.length} 问` : `原创专题 · ${p.cases.length} 案 · ${p.cards.length} 问`}</div>
      ${first?`<section class="card bank-first-start"><h2>先练一题</h2><p class="desc">按题意核对期限，选一法看盘，留断后再对照结果。</p><button type="button" class="act primary" data-ui-click="bankAction('start','${esc(first.cardId)}')">做一道入门练习</button></section>`:''}
      <div class="card">
        <div class="spread"><h2>开始练习</h2><span class="chip green" id="bank-picker-count" role="status">${cards.length} 问</span></div>
        ${isTechEquityPack() ? '' : `<div class="row bank-tabs" style="margin-top:6px">
          ${tabs.map(([k, v]) => `<button class="chip ${ui.pickerTab === k ? 'on' : ''}" aria-pressed="${ui.pickerTab === k}" data-ui-click="bankAction('pickerTab','${k}')" style="min-height:44px">${v}<span class="small muted" style="margin-left:4px">${tabCounts[k]}</span></button>`).join('')}
        </div>`}
        <div class="small muted" style="margin-top:4px">${isTechEquityPack() ? '每案五问。先断后验，同案揭晓后的作答记作复盘。' : ui.pickerTab === 'event' ? '先看事件案：按案例选一道要断的事，再看盘下断。' : ui.pickerTab === 'chart' ? '识盘小题：练看星、宫位与盘面结构。' : ui.pickerTab === 'analysis' ? '辨析原案的问法、期限与证据，写下自己的取舍。' : '同题多法，先分别立断，再对照取舍。'}</div>
        <div class="small muted" style="margin-top:8px">按题材选案</div>
        <div class="row bank-tabs" style="margin-top:4px;flex-wrap:nowrap;overflow-x:auto">
          <button class="chip ${ui.pickerTopic === '' ? 'on' : ''}" aria-pressed="${ui.pickerTopic === ''}" data-ui-click="bankAction('pickerTopic','')" style="min-height:44px;min-width:44px;flex:0 0 auto;white-space:nowrap">全部题材</button>
          ${topics.map((t) => `<button class="chip ${ui.pickerTopic === t ? 'on' : ''}" aria-pressed="${ui.pickerTopic === t}" data-ui-click="bankAction('pickerTopic','${esc(t)}')" style="min-height:44px;min-width:44px;flex:0 0 auto;white-space:nowrap">${esc(targetName(t))}<span class="facet-count">${baseCards.filter(c=>c.targetType===t&&(!ui.pickerMethod||c.method===ui.pickerMethod)).length}</span></button>`).join('')}
        </div>
        <label class="f" for="bank-q">找一案</label>
        <input type="search" id="bank-q" aria-label="搜索案例或卡片" value="${esc(ui.pickerQuery)}" placeholder="${isTechEquityPack() ? '例 宇树、求财、经营' : '例：梦露、本金、上升、流年'}" data-ui-input="bankAction('pickerQuery',this.value)">
        <div class="row" style="margin-top:8px">
          ${hasMethodFilter ? `<select id="bank-method" data-ui-change="bankAction('pickerFilter')" style="flex:1" aria-label="按方法筛选">
            <option value="">全部方法</option>
            ${methods.map((m) => `<option value="${esc(m)}" ${ui.pickerMethod === m ? 'selected' : ''}>${esc(methodEngineLabel(m))}</option>`).join('')}
          </select>` : ''}
          <select id="bank-status" data-ui-change="bankAction('pickerFilter')" style="flex:1" aria-label="按练习状态筛选">
            ${[['', '全部状态'], ['new', '未练'], ['draft', '进行中'], ['wrong', '错题'], ['due', '到期复习'], ['unresolved', '未决'], ['correct', '断对']].map(([k, v]) => `<option value="${k}" ${ui.pickerStatus === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </div>
        <details class="picker-extra"><summary>题目来源</summary>        <div class="source-filter-row"><label for="bank-origin">来源</label><select id="bank-origin" data-ui-change="bankAction('pickerOrigin',this.value)" aria-label="题目来源筛选">${[['PROJECT_ORIGINAL','云笈原创'],['ALL','全部来源'],...[...new Set(p.cards.map(c=>originOf(c).kind))].filter(k=>k!=='PROJECT_ORIGINAL').map(k=>[k,ORIGIN_LABELS[k]])].map(([k,v])=>`<option value="${k}" ${originFilter()===k?'selected':''}>${v}</option>`).join('')}</select></div></details>
      </div>
      <div id="bank-picker-results">${pickerResultsHTML(cards)}</div>
      <details class="audit"><summary>盘源说明</summary><div class="body">${isTechEquityPack() ? '本题库按练习时的当前时间起奇门或梅花盘；历史起卦时间留空，不把当前盘当历史原盘。' : '五门排盘仍可在「本机旧案 · 五门自由练」使用；题库练习只展示题包提供的盘面快照（奇门/梅花/八字/紫微/西占）；本机重算与当前起卦只作补法，不把补法当历史原盘。'}</div></details>
      ${legalFooter ? legalFooter() : ''}
    </div>` + tabbar('home');
  }
  function pickerResultsHTML(cards){
    return cards.length?caseGroupsHTML(cards):`<div class="card"><h2>暂没有符合条件的题目</h2><div class="desc">${ui.pickerQuery ? `搜索「${esc(ui.pickerQuery)}」没有结果；` : '当前筛选没有结果；'}换搜索词或清除筛选。</div><button class="act ghost" data-ui-click="bankAction('clearPickerFilter')">清除搜索与筛选</button></div>`;
  }
  function updatePickerQuery(value){
    ui.pickerQuery=String(value||'');ctx.rememberPickerQuery(ui.pickerQuery);
    const result=document.getElementById('bank-picker-results'),count=document.getElementById('bank-picker-count');
    if(!result||!count)return;
    const cards=filteredPickerCards();
    result.innerHTML=pickerResultsHTML(cards);count.textContent=cards.length+' 问';
  }
  function pickerModeMatch(card,tab) {
    if(tab==='event')return card.mode==='BINARY'||isTechEquityCard(card);
    if(tab==='chart')return card.mode==='RULE_APPLICATION';
    if(tab==='fusion')return siblingMethodCandidates(card).length>0;
    if(tab==='analysis')return card.mode==='ANALYSIS';
    return false;
  }
  function pickerModeCards(tab=ui.pickerTab) {
    return B.pack.cards.filter(c=>matchesOrigin(c,packCase(c.caseId),B.pack,originFilter())&&pickerModeMatch(c,tab));
  }
  function normalizePickerFilters() {
    const base=pickerModeCards();
    if(ui.pickerMethod&&!base.some(c=>c.method===ui.pickerMethod))ui.pickerMethod='';
    if(ui.pickerTopic&&!base.some(c=>c.targetType===ui.pickerTopic&&(!ui.pickerMethod||c.method===ui.pickerMethod)))ui.pickerTopic='';
  }
  function resetPicker() {
    ui.pickerTab='event';ui.pickerTabReady=true;ui.pickerQuery='';ui.pickerMethod='';ui.pickerMode='';ui.pickerStatus='';ui.pickerTopic='';ui.expandedCases.clear();
    ensureState().bankDisplayPrefs.pickerTab='event';
  }
  function filteredPickerCards() {
    const p = B.pack;
    const q = ui.pickerQuery.trim().toLowerCase();
    return p.cards.filter((card) => {
      if (!matchesOrigin(card, packCase(card.caseId), p, originFilter())) return false;
      if (!pickerModeMatch(card,ui.pickerTab)) return false;
      if (ui.pickerMethod && card.method !== ui.pickerMethod) return false;
      if (ui.pickerMode && card.mode !== ui.pickerMode) return false;
      if (ui.pickerTopic && card.targetType !== ui.pickerTopic) return false;
      const st = cardState(card.cardId);
      if (ui.pickerStatus) {
        if (ui.pickerStatus === 'new' && st.key !== 'new') return false;
        if (ui.pickerStatus === 'draft' && st.key !== 'draft') return false;
        if (ui.pickerStatus === 'wrong' && st.key !== 'wrong' && st.key !== 'due') return false;
        if (ui.pickerStatus === 'due' && st.key !== 'due') return false;
        if (ui.pickerStatus === 'unresolved' && st.key !== 'unresolved') return false;
        if (ui.pickerStatus === 'correct' && st.key !== 'correct') return false;
      }
      if (!q) return true;
      const caseRow = packCase(card.caseId);
      const disp = displayCase(card.caseId);
      const hay = [card.cardId, card.caseId, card.practiceQuestion, card.originalQuestion, card.targetType,
        targetName(card.targetType), modeTextFor(card.mode, card), methodDef(card.method)?.school, methodEngineLabel(card.method),
        domainName(caseRow?.domain || card.domain), topicName(caseRow?.topic), disp?.title, disp?.subtitle,
        caseRow?.parties?.creditor, caseRow?.parties?.debtor,
        caseRow?.subject?.name, caseRow?.subject?.nameZh, caseRow?.group, caseRow?.topic].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }
  function caseGroupsHTML(cards) {
    const groups = new Map();
    for (const card of cards) {
      if (!groups.has(card.caseId)) groups.set(card.caseId, []);
      groups.get(card.caseId).push(card);
    }
    return [...groups.entries()].map(([caseId, list], index) => {
      const caseRow = packCase(caseId);
      const first = list[0];
      const disp = displayCase(caseId);
      const domain = caseRow?.domain || first?.domain || (caseId.startsWith('EQ-') ? 'EQUITY' : caseId.startsWith('PM-') ? 'PREDICTION_MARKET' : caseId.startsWith('PERSON-') ? 'PERSON' : 'DEBT');
      const person = domain === 'PERSON';
      const subjectName = caseRow?.subject?.nameZh || caseRow?.subject?.name || caseRow?.parties?.creditor || caseId;
      const groupText = disp?.subtitle || (person ? `${topicName(caseRow?.topic) || caseRow?.group || ''}${caseRow?.group ? ` · ${caseRow.group}` : ''}` : domainName(domain));
      const title = disp?.title || subjectName;
      const windowText = caseRow?.targetWindow?.startUtc
        ? (person ? `事件年 ${String(caseRow.event?.year || caseRow.targetWindow.startUtc.slice(0, 4))}` : `${caseRow.targetWindow.startUtc} ~ ${caseRow.targetWindow.endUtc}`)
        : isTechEquityCard(first)
          ? `判断日 ${caseRow?.cutoffDate || '—'} ~ ${caseRow?.targetWindow?.endDate || first?.target?.endDate || '—'}`
          : first?.target?.window?.startUtc
          ? `${first.target.window.startUtc} ~ ${first.target.window.endUtc}`
          : first?.target?.entryDate
            ? `${first.target.entryDate} ~ ${first.target.endDate || '—'}（${first.target.horizonTradingDays || '—'} 交易日）`
            : first?.target?.resolutionUtc ? `结算 ${first.target.resolutionUtc}` : '—';
      const hasActive = list.some((c) => ensureState().bankDrafts[c.cardId] && !ensureState().bankDrafts[c.cardId].submittedRecordId);
      const expanded = ui.expandedCases.has(caseId);
      const visibleLimit = isTechEquityCard(first) ? 5 : 4;
      const keepIds = new Set(list.slice(0, visibleLimit).map((c) => c.cardId));
      for (const c of list) {
        const d = ensureState().bankDrafts[c.cardId];
        if (d && !d.submittedRecordId) keepIds.add(c.cardId);
      }
      const visible = expanded ? list : list.filter((c) => keepIds.has(c.cardId));
      const hiddenCount = list.length - visible.length;
      const birth = caseRow?.birthData;
      const methodSummary = isTechEquityCard(first) ? '奇门 / 梅花' : [...new Set(list.map((c) => c.method).filter(Boolean))].map((m) => methodEngineLabel(m)).join(' · ');
      const doneCount = list.filter((c) => !!latestRecord(c.cardId)).length;
      const activeCount = list.filter((c) => { const d = ensureState().bankDrafts[c.cardId]; return d && !d.submittedRecordId; }).length;
      return `<details class="card bank-case" ${index === 0 || hasActive ? 'open' : ''}>
        <summary><span><b>${esc(title)}</b><span class="origin-mark">${esc(originOf(first).label)}</span></span><span class="chip case-count">${list.length} 问</span><button class="chip blue case-batch-entry" data-ui-click="event.stopPropagation();bankAction('caseBatch','${esc(caseId)}')">整案练习</button></summary>
        <div class="small" style="margin-top:4px">${esc(methodSummary || '—')} · 已练 ${doneCount}/${list.length}${activeCount ? ` · 进行中 ${activeCount}` : ''}</div>
        <details class="case-input-details"><summary>${person ? '命盘资料' : '问事资料'}</summary>        <div class="small muted" style="margin-top:2px">${person
          ? `${esc(groupText)} · ${esc(birth?.localDate || '')} ${esc(birth?.localTime || '')} · ${esc(birth?.place || '')} · 时区 ${esc(birth?.tz || '—')} · Rodden ${esc(birth?.rating || '—')} · ${esc(windowText)}`
          : `${esc(caseRow?.parties?.debtor ? `债务人：${caseRow.parties.debtor} · ` : '')}${esc(groupText)} · 窗口：${esc(windowText)}`}</div></details>
        ${visible.map((card) => {
          const mismatch = !!card.__optionLabelMismatch;
          const noMethod = !availableMethods(card).length;
          const st = mismatch ? { key: 'blocked', label: '待修', cls: 'orange' } : (noMethod ? { key: 'blocked', label: '不适用', cls: 'orange' } : cardState(card.cardId));
          const draft = ensureState().bankDrafts[card.cardId];
          const action = mismatch ? '待修' : noMethod ? '不适用' : (st.key === 'new' ? '练一题' : (draft && !draft.submittedRecordId ? '继续' : '复盘'));
          return `<div class="bank-card-row" data-ui-click="bankAction('start','${esc(card.cardId)}')">
            <div class="bank-card-main">
              <div class="row"><span class="chip teal">${esc(domainName(domain))}</span><span class="chip blue">${esc(modeTextFor(card.mode, card))}</span><span class="chip">${esc(targetName(card.targetType))}</span>${st.key !== 'new' ? `<span class="chip ${st.cls}">${esc(st.label)}</span>` : ''}</div>
              <div class="small" style="margin-top:4px">${esc(card.practiceQuestion || card.originalQuestion || card.cardId)}</div>
            </div>
            <button type="button" class="act ghost bank-mini" aria-label="${esc(action+'：'+(card.practiceQuestion||card.originalQuestion||card.cardId))}" data-ui-click="event.stopPropagation();bankAction('start','${esc(card.cardId)}')">${action}</button>
          </div>`;
        }).join('')}
        ${list.length > visibleLimit ? `<button class="act ghost bank-more" data-ui-click="bankAction('toggleCase','${esc(caseId)}')">${expanded ? '收起卡片' : `展开其余 ${hiddenCount} 张`}</button>` : ''}
      </details>`;
    }).join('');
  }

  function renderFlow(cardId, again, opts = {}) {
    if (!B.pack) return renderPicker();
    const card = packCard(cardId);
    const selectedForJudge = ensureState().bankDrafts[cardId]?.selectedMethods || [];
    if (!selectedForJudge.includes(ui.judgeMethod)) ui.judgeMethod = selectedForJudge[0] || '';
    if (!card) return topbar('题库练习', { name: 'bank' }) + `<div class="screen"><div class="verdict bad">卡片不存在：${esc(cardId)}</div><button class="act primary" data-ui-click="go({name:'bank'})">回题库</button></div>` + tabbar('home');
    const draft = getDraft(cardId, !!again);
    if (draft.submittedRecordId && Number(draft.step) === 4) {
      const record=bankRecordForDraft(draft,records());
      return record?renderReveal(record,{fromFlow:true}):missingBankLinks('题库练习');
    }
    activeDraft = draft;
    const step = Number(draft.step) || 1;
    let body = '';
    if (step === 1) body = step1HTML(card, draft);
    else if (step === 2) body = step2HTML(card, draft);
    else if (step === 3) body = step3HTML(card, draft);
    else body = step1HTML(card, draft);
    const caseRow = packCase(card.caseId);
    const disp = displayCase(card.caseId);
    const caseName = disp?.title || (isPersonCard(card)
      ? (caseRow?.subject?.nameZh || caseRow?.subject?.name || card.caseId)
      : (caseRow?.subject?.nameZh || caseRow?.subject?.name || caseRow?.parties?.creditor || card.caseId));
    const prior = latestRecord(card.cardId);
    const extra = prior ? `<button class="topbar-entry" data-ui-click="go({name:'bankdetail',recordId:'${esc(prior.recordId)}'})">记录</button>` : '';
    const headSub = `${targetName(card.targetType)} · ${modeTextFor(card.mode, card)} · ${step}/4`;
    return topbar(caseName, opts.back || { name: 'bank' }, extra, headSub) + `<div class="screen bank-flow">${fixtureBannerHTML()}${stepperHTML(step)}${body}</div>` + tabbar(opts.tab || 'home');
  }

  function step1HTML(card, draft) {
    const caseRow = packCase(card.caseId);
    const person = isPersonCard(card);
    const judgment = isJudgmentCard(card);
    const origin = originOf(card).label;
    const disp = displayCase(card.caseId);
    const modeText = modeTextFor(card.mode, card);
    const techCard = isTechEquityCard(card);
    const unresolvedAtJudgment = !!caseRow?.practiceTargetAudit?.unresolvedAtJudgment;
    const labelChip = techCard
      ? (card.mode === 'ANALYSIS' ? ['purple', '择时复盘 · 不计对错'] : card.label?.status === 'RESOLVED' ? ['green', '标签已核'] : ['purple', '回款待核'])
      : card.label?.status === 'RESOLVED' ? ['green', unresolvedAtJudgment ? '标签已定 · 判断时点未决' : '标签已核'] : ['purple', '标签未决/待核'];
    const caseName = disp?.title || (person ? (caseRow?.subject?.nameZh || caseRow?.subject?.name || card.caseId) : (caseRow?.subject?.nameZh || caseRow?.subject?.name || caseRow?.parties?.creditor || card.caseId));
    const caseSub = disp?.subtitle || '';
    const domain = caseRow?.domain || card.domain || (String(card.caseId).startsWith('EQ-') ? 'EQUITY' : String(card.caseId).startsWith('PM-') ? 'PREDICTION_MARKET' : String(card.caseId).startsWith('PERSON-') ? 'PERSON' : 'DEBT');
    const targetText = targetTextOf(card, caseRow);
    const birth = caseRow?.birthData;
    const questionText = card.originalQuestion && card.originalQuestion !== '—' ? card.originalQuestion : (card.practiceQuestion || '—');
    const siblings = siblingMethodCandidates(card);
    const priorCards = [...new Set((draft.priorEventCards || []))];
    return `${fixtureBannerHTML()}<div class="card">
      <div class="spread"><span class="chip teal">题目</span><span class="chip">${esc(origin)}</span>${person || String(card.cohort || '').toUpperCase() === 'PERSON' ? '<span class="chip orange">历史练习</span>' : ''}</div>
      <p class="qtext" style="margin-top:8px">${esc(questionText)}</p>
      ${questionText!==card.practiceQuestion&&card.practiceQuestion?`<p class="meta">要判：<b>${esc(card.practiceQuestion)}</b></p>`:''}
      <div class="meta">目标：${targetText}</div>
      ${timeFactsHTML(card,caseRow)}
      <button type="button" class="act primary" data-ui-click="bankAction('step','2')">下一步：选法看盘</button>
      ${sourceDetails(originOf(card))}
    </div>
    <details class="card audit"><summary>核对背景、出生资料与已知事实</summary><div class="body">
      <div class="spread"><span class="chip teal">背景与目标</span><span class="chip blue">${esc(modeText)}</span>${judgment ? '<span class="chip orange">人类判断</span>' : ''}<span class="chip ${labelChip[0]}">${esc(labelChip[1])}</span></div>
      <div class="meta">案例：${esc(caseName)} ｜ ${esc(domainName(domain))}${caseSub ? ` ｜ ${esc(caseSub)}` : ''}</div>
      ${person ? `<div class="meta">出生：${esc(birth?.localDate || '—')} ${esc(birth?.localTime || '')} · ${esc(birth?.place || '—')} · 时区 ${esc(birth?.tz || '—')} · ${birth?.rating?'Rodden '+esc(birth.rating):'固定输入练习'}</div>` : ''}
      <div class="small" style="margin-top:6px"><b>提问时点已知：</b></div>
      <ul class="bank-list">${(card.knownAtCutoff || []).map((x) => `<li>${esc(x)}</li>`).join('') || '<li>题包未列。</li>'}</ul>
      <div class="row" style="margin-top:6px">${(card.evaluableDimensions || []).map((x) => `<span class="chip purple">${esc(x)}</span>`).join('')}</div>
      <details class="audit"><summary>技术详情</summary><div class="body">caseId：${esc(card.caseId)}<br>domain：${esc(domain)} · questionType：${esc(card.questionType || '—')}<br>题目修订：${esc(card.questionRevision || '—')}<br>eventRef：${esc(card.eventRef || '—')}<br>机器：${card.machineAnswer == null ? (judgment ? '弃权' : '答案未发行') : '答案已发行'}</div></details>
      ${caseRow?.findings?.length ? `<div class="note" style="margin-top:6px;border-color:#f0c48a;color:var(--orange)"><b>来源/口径冲突：</b>${caseRow.findings.map((x) => esc(x)).join('；')}</div>` : ''}
    </div>
    ${person ? `<div class="card"><div class="spread"><h2>出生盘与时区</h2><span class="chip ${birth?.rating === 'AA' ? 'green' : 'orange'}">${birth?.rating?'Rodden '+esc(birth.rating):'约时参考'}</span></div>
      <div class="small" style="margin-top:4px">出生地本地民用时 ${esc(birth?.localTime || '—')} · IANA 时区 <b>${esc(birth?.tz || '—')}</b> · UTC 偏移 ${esc(birth?.utcOffset || '—')} · 瞬时 ${esc(birth?.instantUtc || '—')}</div>
      <div class="note" style="margin-top:6px">${judgment ? '判断卡按公开记录判是/否；本卡不并入方法准确率。' : (String(card.method) === 'WESTERN' ? '本题只读题包盘面快照（行星黄经/宫位/ASC/宫头），不称本机重算。' : '八字/紫微本机复算不读取 IANA 时区；外国出生盘只读题包快照，复算需另补时区字段。')}</div>
    </div>` : ''}
    </details>
    ${judgment ? `<div class="note">${isTechEquityCard(card) && card.mode === 'ANALYSIS' ? '本题为择时复盘，不计对错；提交前不展示后续事实与参考资料。' : '本题只判人类练习对错，不进入方法准确率、效度或概率结论；提交前不展示标签、结局证据与参考。'}</div>` : ''}
    ${cardInputMissing(card) ? `<div class="note" style="border-color:#f0c48a;color:var(--orange)"><b>缺资料：</b>${esc((card.missingInputs || []).join('、') || card.label?.reason || '题包输入不完整')}。本卡只能记 MISSING_INPUT，不补造输入、不生成盘面。</div>` : ''}
    ${draft.attemptType === 'REVIEW' ? `<div class="note">${draft.knownCase ? '已知此案' : '同一事件 / 目标 / 期限已有记录'}${priorCards.length ? `（${priorCards.map((x) => esc(x)).join('、')}）` : ''}；本次记作<b>复习</b>，不会覆盖首次记录，也不增加首次独立作答。</div>` : ''}
    ${draft.knownCase ? '<div class="note">已标记<b>已知此案</b>：本次按研习/复盘记录，不增加首次独立作答。</div>' : ''}
    ${drillLesson(card.cardId,draft.packVersion)?`<button type="button" class="paper-link" data-drill-guidance data-ui-click="bankAction('drillGuidance')">看本题研习提示${draft.lessonViewed?'（已看）':''}</button>`:''}
    ${siblings.length ? `<div class="note">同题还有 ${siblings.length} 个其他方法卡：${siblings.map((s) => esc(s.def?.name || s.methodKey)).join('、')}。可在第 2 步加入同一练习，先分别保存单法，再合参并统一揭晓。</div>` : ''}
    <div class="card">
      <div class="spread"><h2>提示</h2><span class="chip ${draft.hintUsed ? 'orange' : ''}">${draft.hintUsed ? '已用提示' : '未用'}</span></div>
      ${draft.hintUsed ? `<div class="small" style="margin-top:6px">${esc(draft.hintText || '')}</div>` : `<div class="small muted" style="margin-top:6px">用提示会在成绩里单列“提示后作答”，不混入首次独立作答。</div>`}
      <button class="act ghost" data-ui-click="bankAction('hint','${esc(card.cardId)}')">${draft.hintUsed ? '再看提示' : '请求提示'}</button>
    </div>
    <div class="row" style="margin-top:8px">
      <button class="act ghost" style="flex:1" data-ui-click="bankAction('skipCard','${esc(card.cardId)}')">跳过本题</button>
      ${draft.knownCase ? '' : `<button class="act ghost" style="flex:1" data-ui-click="bankAction('knownCase','${esc(card.cardId)}')">已知此案 · 研习</button>`}
    </div>`;
  }

  function missingInputHTML(card, draft) {
    const person = String(card.caseId).startsWith('FIXTURE-PERSON');
    const qimen = String(card.caseId).startsWith('FIXTURE-QIMEN');
    const missing = (card.missingInputs || []).join('、') || card.label?.reason || 'birthTime';
    const reason = card.reference?.note || card.label?.reason || '题包未提供完成本卡所需的输入。';
    const caseRow = packCase(card.caseId);
    const birth = caseRow?.birthData || {};
    const fixtureFacts = person
      ? `<details class="audit" style="margin-top:4px"><summary>技术详情（原始时间字段）</summary><div class="body small muted">localTime=${esc(String(birth.localTime))} · instantUtc=${esc(String(birth.instantUtc))} · timeIndex=${esc(String(card.chartInput?.timeIndex))} · timePrecision=${esc(String(birth.timePrecision || card.chartInput?.timePrecision || '—'))}</div></details>`
      : qimen
        ? `<details class="audit" style="margin-top:4px"><summary>技术详情（不使用地盘替代）</summary><div class="body small muted">earthPlateFallback.used=false · mustNotSubstitute=true · 同宫地盘干 丁 保留（仅反例）</div></details>`
        : '';
    const explain = person
      ? '出生日期可用；缺出生时辰，紫微命宫与西占上升不可用。不得补造 09:30、12:00 或 timeIndex=0，也不得用正午替代。'
      : qimen
        ? '震三宫天盘干缺失；同宫地盘干 丁 仍保留，但不得用它替代天盘干。值符落宫不依赖该干，仍可单独作答；本卡只能记缺资料。'
        : '题包输入不完整；应用不补造输入，也不替题包推断答案。';
    return `${fixtureBannerHTML()}${visibleBriefHTML(card, draft)}
      <div class="card">
        <div class="spread"><h2>缺资料 · MISSING_INPUT</h2><span class="chip orange">不补造输入</span></div>
        <div class="note" style="margin-top:6px">${esc(explain)}</div>
        <div class="small" style="margin-top:4px">缺输入：<b>${esc(missing)}</b></div>
        ${fixtureFacts}
        <div class="small muted" style="margin-top:4px">${esc(reason)}</div>
        <div class="small muted" style="margin-top:4px">功能夹具，不进入正式题库与准确率。</div>
        <button class="act warn" data-ui-click="bankAction('submitMissing')">记缺资料（MISSING_INPUT）</button>
        <button class="act ghost" data-ui-click="bankAction('step','1')">回上一步</button>
      </div>`;
  }

  function fusionEligibleMethods(card,draft) {
    const keys=(draft.selectedMethods||[]).filter(k=>draft.charts[k]?.hash);
    if(card.mode!=='BINARY' || keys.length<2 || new Set(keys.map(k=>methodDef(k)?.school)).size!==keys.length ||
       new Set(keys.map(k=>conditionFor([k]))).size!==1 || !eventKeyOf(card))return [];
    if(!keys.every(k=>{
      const c=sourceCardFor(draft,k,card);
      return c.mode==='BINARY' && eventKeyOf(c)===eventKeyOf(card) &&
        c.informationCutoffUtc===card.informationCutoffUtc &&
        JSON.stringify(c.knownAtCutoff||[])===JSON.stringify(card.knownAtCutoff||[]);
    }))return [];
    return keys;
  }
  function prepareFusionComparison(card,draft) {
    if(draft.fusionEntry)return;
    draft.fusionEntry=true;
    const keys=fusionEligibleMethods(card,draft);
    if(!keys.length || draft.methodJudgments?.length ||
        Object.values(draft.methodDraft||{}).some(Boolean) || Object.values(draft.temp?.basis||{}).some(Boolean))return;
    const key=keys.includes(draft.fusionPrimaryChoice)?draft.fusionPrimaryChoice:keys[0];
    draft.fusionComparison={key, school:methodDef(key)?.school||key, chosenAtUtc:nowIso(),
      charts:Object.fromEntries(keys.map(k=>[k,draft.charts[k].hash])), first:null};
    ui.judgeMethod=key;
  }
  function validFusionComparison(card,draft) {
    const pair=draft.fusionComparison;
    if(!pair)return null;
    const keys=fusionEligibleMethods(card,draft);
    return keys.length && keys.length===Object.keys(pair.charts).length && keys.includes(pair.key) &&
      keys.every(k=>draft.charts[k].hash===pair.charts[k]) ? pair : null;
  }
  function step2HTML(card, draft) {
    if (cardInputMissing(card)) return missingInputHTML(card, draft);
    const available = availableMethods(card);
    const refreshLabel = card.method === 'WESTERN' ? '刷新视图' : '生成 / 刷新盘面';
    const selected = new Set(draft.selectedMethods || []);
    const person = isPersonCard(card);
    const schools = [...new Set(available.map((d) => d.school))];
    const methodRows = schools.map((school) => {
      const defs = available.filter((d) => d.school === school);
      const chosen = defs.find((d) => selected.has(d.key));
      return `<div class="method-row">
        <div class="method-row-head">
          <button class="method-chip ${chosen ? 'on' : ''}" aria-pressed="${!!chosen}" data-ui-click="bankAction('toggleSchool','${school}')">${school}${chosen ? ' · 已选' : ''}</button>
          ${chosen ? `<span class="small muted">${esc(sourceShortLabel(chosen))}</span>` : ''}
        </div>
        ${chosen ? `<div class="source-row">${defs.map((d) => `<button class="source-chip ${selected.has(d.key) ? 'on' : ''}" aria-pressed="${selected.has(d.key)}" data-ui-click="bankAction('setSource','${school}|${d.key}')">${esc(sourceShortLabel(d))}${d.provenance === 'PACK_CHART_SNAPSHOT' ? '' : `<span class="tag">${sourceTag(d)}</span>`}</button>`).join('')}</div>` : ''}
      </div>`;
    }).join('');
    const addedSiblings = Object.entries(draft.methodCards || {})
      .map(([key, cid]) => ({ key, card: packCard(cid), def: methodDef(key) }))
      .filter((x) => x.card && x.def);
    const siblingCandidates = siblingMethodCandidates(card)
      .filter((s) => !addedSiblings.some((a) => a.key === s.methodKey));
    const siblingPanel = (siblingCandidates.length || addedSiblings.length) ? `<div class="card">
      <div class="spread"><h2>同题其他方法</h2><span class="chip">同事件 · 同目标 · 同期限</span></div>
      <div class="small muted" style="margin-top:4px">同一道题可先把各法分别保存，再在第 3 步合参、统一揭晓。加入后只共用题面与目标，不改各法盘面。</div>
      ${addedSiblings.length ? addedSiblings.map((a) => `<div class="spread" style="margin-top:6px"><span class="small">${esc(a.def.school || a.def.name)} · ${esc(sourceLabel(a.def))}</span><button class="chip blue" data-ui-click="bankAction('removeSiblingMethod','${a.key}')">移除 ×</button></div>`).join('') : '<div class="small muted" style="margin-top:6px">尚未加入同题其他方法。</div>'}
      ${siblingCandidates.length ? `<div class="row" style="margin-top:6px;flex-wrap:wrap">${siblingCandidates.map((s) => `<button class="act ghost" style="width:auto;margin-top:0;padding:8px 12px;min-height:44px" data-ui-click="bankAction('addSiblingMethod','${s.methodKey}|${esc(s.card.cardId)}')">+ ${esc(s.def?.school || s.methodKey)} · ${esc(sourceLabel(s.def))}</button>`).join('')}</div>` : ''}
    </div>` : '';
    const compareKeys=fusionEligibleMethods(card,draft);
    const chosen=compareKeys.includes(draft.fusionPrimaryChoice)?draft.fusionPrimaryChoice:compareKeys[0];
    const mainPanel=compareKeys.length ? `<div class="card practice-main-method">
      ${draft.fusionEntry ? `<p class="small muted">${validFusionComparison(card,draft) ? '已选主法：'+esc(draft.fusionComparison.school) : '已开始判断，继续练习。'}</p>` :
        `<label class="f" for="fusion-main-method">先独断的主法</label><select id="fusion-main-method" data-ui-change="bankAction('fusionMain',this.value)">${compareKeys.map(k=>`<option value="${esc(k)}" ${k===chosen?'selected':''}>${esc(methodDef(k)?.school || k)}</option>`).join('')}</select><p class="small muted">先存主法原断，再看其余盘面。</p>`}
    </div>` : '';
    const firstOnly=compareKeys.length && !draft.fusionEntry;
    const pendingMain=validFusionComparison(card,draft);
    const blocks = (draft.selectedMethods || []).filter(k=>firstOnly?k===chosen:(pendingMain&&!pendingMain.first)?k===pendingMain.key:true).map((key) => {
      const def = methodDef(key);
      const chart = draft.charts[key];
      if (!chart) return `<div class="card"><div class="spread"><h2>${esc(def?.school || key)} · ${esc(sourceShortLabel(def))}</h2><span class="chip orange">未生成</span></div><div class="small muted">点“${esc(refreshLabel)}”再试。</div></div>`;
      const agreement = chart.agreement ? (chart.agreement.ok ? `<span class="chip green">对表一致</span>` : `<span class="chip orange">${chart.agreement.diffs.length} 处差异</span>`) : '';
      const qb = draft.qimenRuleBindings?.[key] || null;
      const chartSourceChip = chart.provenance === 'PACK_HISTORICAL_SNAPSHOT' ? '题包历史盘'
        : chart.provenance === 'PACK_CHART_SNAPSHOT' ? '题包盘'
          : chart.provenance === 'PACK_HISTORICAL_SIMULATED_QUIET_CAST' ? '题包模拟静占'
            : String(chart.provenance || '').startsWith('CURRENT') ? '当前起卦' : '本机重算';
      return `<div class="card">
        <div class="spread"><h2>${esc(def?.school || key)} · ${esc(sourceShortLabel(def))}</h2><span class="row">${agreement}<span class="chip ${chart.provenance === 'PACK_HISTORICAL_SNAPSHOT' ? 'blue' : chart.provenance.startsWith('CURRENT') ? 'orange' : 'teal'}">${esc(chartSourceChip)}</span></span></div>
        <div class="small muted" style="margin-top:4px">${esc(def?.note || '')}</div>
        ${/QIMEN/i.test(key) ? `<div class="small ${qb?.status === 'BOUND' ? '' : 'muted'}" style="margin-top:2px">结构性规则：${esc(ruleStatusLabel(qb?.status || 'NO_CHART'))}${qb && qb.status !== 'BOUND' ? ` · ${esc(qb.message || qb.detail || '')}` : ''}</div>` : ''}
        ${chartHTML(chart, { refKey: `draft|${card.cardId}|${key}`, layer: draft.ziweiLayer, candidates: draft.qimenNotes?.candidates, hideDecadalPalace: card.targetType === 'ZIWEI_DECADAL_PALACE' })}
        ${chart.agreement && !chart.agreement.ok ? `<details class="audit"><summary>重算与原盘的差异（以题库原盘为主）</summary><div class="body">${chart.agreement.diffs.map((d) => `· ${esc(d)}`).join('<br>')}</div></details>` : ''}
        ${chart.errors ? `<div class="small" style="color:var(--red)">${esc(chart.errors)}</div>` : ''}
      </div>`;
    }).join('');
    const errors = Object.entries(draft.chartErrors || {}).map(([k, v]) => `<div class="small" style="color:var(--red)">${esc(methodDef(k)?.name || k)}：${esc(v)}</div>`).join('');
    return `${visibleBriefHTML(card, draft)}${inputSummaryHTML(draft)}
    <div class="card">
      <div class="spread"><span class="chip teal">③ 选择适用方法</span><span class="chip">先法后盘源</span></div>
      <div class="small muted" style="margin-top:4px">先选方法，再选该法的盘源；题包历史盘、按约定重算、当前起卦只在所属方法下出现，不并列成同级方法。${person ? '人物题只读题包盘面快照，快照不称真实起卦。' : ''}</div>
      ${available.length ? `<div class="method-grid">${methodRows}</div>${errors}<button class="act ghost" data-ui-click="bankAction('freeze')">${esc(refreshLabel)}</button>` : `<div class="note">本卡不适用：当前没有可用的盘面方法。</div><button class="act warn" data-ui-click="bankAction('submitMissing')">跳过并记缺资料</button>`}
    </div>
    ${siblingPanel}
    ${mainPanel}
    ${available.length ? (blocks || (isTechEquityCard(card)
      ? `<div class="card"><h2>先选一门方法</h2><div class="desc">在「选择适用方法」里点选奇门或梅花，按当前时间起盘后再进入判断。</div></div>`
      : `<div class="card"><h2>没有可用盘面</h2><div class="desc">题包缺少该卡输入，或本机引擎不可用。可以按缺资料记录。</div><button class="act warn" data-ui-click="bankAction('submitMissing')">记缺资料（NEEDS_INPUT）</button></div>`)) : ''}
    <div class="row">
      <button class="act ghost" style="flex:1" data-ui-click="bankAction('step','1')">上一步</button>
      <button class="act primary" style="flex:1" data-ui-click="bankAction('step','3')" ${draft.selectedMethods?.length ? '' : 'disabled'}>进入判断</button>
    </div>`;
  }

  function ruleStatusLabel(status) {
    return {
      MISSING_RULE: '规则未加载', NO_CHART: '无盘面', METHOD_NOT_BOUND: '本法不绑定',
      NOT_APPLICABLE: '无绑定结果', MISSING_INPUT: '缺输入',
      INPUT_MISMATCH: '盘面输入不一致', EARTH_PLATE_USED: '拒绝地盘替代',
      SNAPSHOT_MISSING: '旧记录无快照', BOUND: '已绑定',
    }[status] || status;
  }
  function ruleStatusHTML(binding, compact) {
    const tone = binding.status === 'BOUND' ? 'var(--green, #2e7d4f)' : 'var(--orange, #b26a00)';
    return `<div class="${compact ? 'small' : 'note'}" style="margin-top:6px;border-color:#f0c48a;color:${tone}"><b>结构性规则 · ${esc(ruleStatusLabel(binding.status))}</b>：${esc(binding.message || '未应用规则输出。')}${binding.detail ? `<br><span class="small">${esc(binding.detail)}</span>` : ''}${binding.details?.length ? `<br><span class="small muted">${binding.details.map((x) => esc(x)).join('；')}</span>` : ''}</div>`;
  }
  function ruleConditionText(o) {
    const c = o?.matchedCondition || {};
    const parts = [];
    if (c.plate) parts.push(`盘 ${c.plate}`);
    if (c.stem) parts.push(`干 ${c.stem}`);
    if (c.currentInstrument) parts.push(`当值 ${c.currentInstrument}`);
    if (c.scope) parts.push(`范围 ${c.scope}`);
    if (c.gate) parts.push(`门 ${c.gate}`);
    if (c.gateElement && c.palaceElement) parts.push(`${c.gateElement}克${c.palaceElement}`);
    if (c.burialProfile) parts.push(`入墓口径 ${c.burialProfile}`);
    if (c.kind) parts.push(`类 ${c.kind}`);
    if (c.allEightAtOriginalPalaces) parts.push('八宫各归本位');
    return parts.join(' · ');
  }
  function ruleOutputItemHTML(o) {
    return `<div class="rule-item">
      <div class="spread"><b>${esc(o.name || '—')}</b>${o.palace ? `<span class="chip">${esc(String(o.palace))}宫</span>` : '<span class="chip">八宫</span>'}</div>
      ${ruleConditionText(o) ? `<div class="small muted">${esc(ruleConditionText(o))}</div>` : ''}
      ${o.rawText ? `<blockquote class="bank-quote">${esc(o.rawText)}</blockquote>` : ''}
      <div class="small muted">${esc(o.source?.title || '')}${o.source?.revision ? ` · rev ${esc(o.source.revision)}` : ''}${o.source?.section ? ` · ${esc(o.source.section)}` : ''}</div>
      ${o.source?.url ? `<div class="small"><a href="${esc(o.source.url)}" target="_blank" rel="noreferrer">${esc(o.source.url)}</a></div>` : ''}
    </div>`;
  }
  function ruleOutputsHTML(binding, card) {
    if (!binding) return '<div class="small muted">无法判断奇门结构性规则是否适用；应用不自行推断。</div>';
    if (binding.status !== 'BOUND') {
      const earth = binding.status === 'MISSING_INPUT'
        ? `<div class="small" style="margin-top:4px">同宫地盘干保留：${esc((binding.missingPalaces || []).map((x) => `${x.palace}宫${x.earthStem || '—'}`).join('、') || '—')}；只作反例，不替代天盘干。</div>`
        : '';
      return `<div class="card"><div class="spread"><h2>奇门结构性规则 · 题包输出</h2><span class="chip orange">${esc(ruleStatusLabel(binding.status))}</span></div>${ruleStatusHTML(binding)}${earth}</div>`;
    }
    const outputs = binding.outputs || [];
    const alternate = binding.alternateOutputs || [];
    const disagree = !!binding.sourceDisagreement?.present;
    const earth = binding.earthPlateFallback || { used: false, candidates: [] };
    const coverage = REGISTERED_QIMEN_RULES.map((name) => {
      const c = outputs.filter((x) => x.name === name).length;
      const a = alternate.filter((x) => x.name === name).length;
      return `${name} 主${c}/备${a}`;
    }).join(' · ');
    return `<div class="card">
      <div class="spread"><h2>奇门结构性规则 · 题包输出</h2><span class="chip green">已绑定</span></div>
      <div class="rule-split">
        <div class="rule-col"><div class="rule-col-head"><b>主口径</b><span>奇門寶鑑御定（动仪）</span></div>${outputs.length ? outputs.map(ruleOutputItemHTML).join('') : '<div class="small muted">无匹配（正常空匹配）</div>'}</div>
        <div class="rule-col"><div class="rule-col-head"><b>备口径</b><span>遁甲演義（当值）</span></div>${alternate.length ? alternate.map(ruleOutputItemHTML).join('') : '<div class="small muted">无匹配（正常空匹配）</div>'}</div>
      </div>
      <div class="small" style="margin-top:6px">规则覆盖：${esc(coverage)}</div>
      ${disagree ? `<div class="note" style="margin-top:6px;border-color:#f0c48a;color:var(--orange)"><b>来源分歧：</b>${esc(binding.sourceDisagreement.note || '两种来源口径不同，保留两说，不合成单一结论。')}</div>` : '<div class="small muted" style="margin-top:4px">主备口径在本盘一致。</div>'}
      <div class="small" style="margin-top:4px">地盘干只作反例，不参与主/备输出。</div>
      ${(binding.unavailableRules || []).length ? `<div class="small muted" style="margin-top:4px">未注册规则（App 不推断）：${esc((binding.unavailableRules || []).map((x) => `${x.name}（${x.status}）`).join('；'))}</div>` : ''}
      <details class="audit"><summary>技术详情（来源 / 地盘反例 / 规则版本）</summary><div class="body">
        <div class="small">规则：${esc(binding.ruleRef || '—')} · ${esc(binding.ruleVersion || '—')} · 文件 sha256：${esc(binding.rule?.fileSha256 || '—')} · 生成 ${esc(binding.rule?.generatedAtUtc || '—')}</div>
        <div class="small">绑定：盘 ${esc(binding.plate || 'HEAVEN')} · inputMatch=${esc(String(binding.inputMatch))} · 主口径 ${esc(binding.profile || '—')} · 备口径 ${esc(binding.alternateProfile || '—')} · 渲染来源 ${esc(binding.renderedFrom || '—')}</div>
        <div class="small">绑定卡：${esc(card?.cardId || binding.cardId || '—')} · caseId ${esc(card?.caseId || binding.caseId || '—')} · 读取 ${esc(binding.checkedAtUtc || '—')}</div>
        <div class="small">地盘候选（used=false）：${esc((earth.candidates || []).map((x) => `${x.palace}宫${x.stem}(${x.reason})`).join('；') || '无')}</div>
        ${outputs.map((x) => `<div class="small" style="margin-top:4px">主 ${esc(x.name)} ${esc(x.palace || '')}：${esc(x.rawText || '')}<br>${esc(x.source?.title || '')} ${esc(x.source?.url || '')}</div>`).join('')}
        ${alternate.map((x) => `<div class="small" style="margin-top:4px">备 ${esc(x.name)} ${esc(x.palace || '')}：${esc(x.rawText || '')}<br>${esc(x.source?.title || '')} ${esc(x.source?.url || '')}</div>`).join('')}
      </div></details>
      <div class="small muted" style="margin-top:4px">${esc(binding.note || '题包未附说明。')}</div>
    </div>`;
  }
  function rulePalaceHTML(binding, g) {
    if (!binding) return '<div class="small muted">无法判断奇门结构性规则是否适用；本宫不自行推断。</div>';
    if (binding.status !== 'BOUND') return ruleStatusHTML(binding);
    const chosen = (binding.outputs || []).filter((x) => Number(x.palace) === Number(g));
    const alt = (binding.alternateOutputs || []).filter((x) => Number(x.palace) === Number(g));
    const earth = (binding.earthPlateFallback?.candidates || []).filter((x) => Number(x.palace) === Number(g));
    return `${chosen.length ? `<div class="small"><b>主口径</b>：${chosen.map((x) => [x.name,ruleConditionText(x),x.source?.title].filter(Boolean).map(esc).join(' · ')).join('；')}</div>` : '<div class="small muted">本宫无主口径匹配。</div>'}
      ${alt.length ? `<div class="small">备口径：${alt.map((x) => [x.name,ruleConditionText(x),x.source?.title].filter(Boolean).map(esc).join(' · ')).join('；')}</div>` : ''}
      ${binding.sourceDisagreement?.present ? '<div class="note" style="margin-top:4px">来源口径分歧：两种来源同时保留，不合成单一结论。</div>' : ''}
      ${earth.length ? `<details class="audit"><summary>反例 / 技术详情</summary><div class="body">地盘候选（used=false，不参与主/备输出）：${earth.map((x) => `${esc(x.palace)}宫 ${esc(x.stem || '—')}`).join('；')}</div></details>` : ''}`;
  }
  function ruleOutputsRevealHTML(record, card) {
    const bindings = record.jixing?.bindings || record.qimenRuleBinding?.bindings || record.jixingSnapshot?.bindings || {};
    const keys = Object.keys(bindings);
    if (keys.length) return keys.map((k) => ruleOutputsHTML(bindings[k], card)).join('');
    const usedQimen = (record.methodJudgments || []).some((m) => /QIMEN/i.test(m.methodKey || '') || /奇门/.test(m.school || ''));
    if (!usedQimen) return '';
    return `<div class="card"><div class="spread"><h2>奇门结构性规则 · 记录快照</h2><span class="chip orange">未保存</span></div><div class="note" style="margin-top:6px">本记录保存时未含规则绑定快照；重开只恢复原盘，不回填当前规则版本。</div></div>`;
  }
  function qimenBindingForDraft(card, draft) {
    const selectedQimen = (draft.selectedMethods || []).filter((k) => /QIMEN/i.test(k) && draft.charts?.[k]);
    const key = selectedQimen.includes('PACK_QIMEN') ? 'PACK_QIMEN' : (selectedQimen[0] || 'PACK_QIMEN');
    const chart = draft.charts?.[key] || null;
    const src = sourceCardFor(draft, key, card);
    return { key, chart, sourceCard: src, binding: chart ? qimenBindingFor(src, chart, key, null, draft) : null };
  }
  function qimenNotesHTML(card, draft) {
    const notes = draft.qimenNotes || {};
    const cands = Array.isArray(notes.candidates) ? notes.candidates : [];
    const { key: ruleKey, binding } = qimenBindingForDraft(card, draft);
    const chartKey = draft.charts?.[ruleKey] ? ruleKey : 'PACK_QIMEN';
    const chartPalaces = draft.charts?.[chartKey]?.palaces || [];
    const palaces = [...new Set(chartPalaces.map((p) => Number(p.palace)))].sort((a, b) => a - b);
    const bound = binding?.status === 'BOUND';
    const ruleNote = !binding
      ? '尚无奇门盘面；规则输出要等盘面生成后才能判断是否适用。'
      : bound
        ? '题包已提供结构性规则输出（六儀擊刑 / 三奇入墓 / 門迫 / 五不遇時 / 九星·八門伏吟反吟），已按盘面输入与本案绑定；主备口径并列保留，不合成单一结论。'
        : binding.status === 'NOT_APPLICABLE'
          ? `${binding.message}${binding.detail ? ` / ${binding.detail}` : ''}；不套用历史案例或本机重算。`
          : binding.status === 'MISSING_INPUT'
            ? `${binding.message} ${binding.detail || ''} 应用不推断、不替代。`
            : `当前盘面（${methodDef(ruleKey)?.name || ruleKey}）结构性规则未应用：${binding.message} 不套用其他盘或历史案例的断法。`;
    return `<details class="card audit qimen-notes"><summary>奇门细注 · 用神 / 依据 / 应期 / 规则输出</summary><div class="body">
      ${binding ? ruleOutputsHTML(binding, card) : ''}<div class="card">
      <div class="spread"><h2>奇门依据与应期</h2><span class="chip">不自动吉凶</span></div>
      <div class="small muted" style="margin-top:4px">${esc(ruleNote)}</div>
      <label class="f">用神候选</label>
      <div class="row">${cands.length ? cands.map((g) => `<button class="chip blue" data-ui-click="bankAction('qimenCandidateRemove','${g}')">${esc(PALACE_NAMES[g] || g)} ×</button>`).join('') : '<span class="small muted">尚未记录；可点九宫宫位后“记作候选用神”。</span>'}</div>
      ${cands.length ? `<div class="small" style="margin-top:4px">${cands.map((g) => { const p = chartPalaces.find((x) => Number(x.palace) === Number(g)); return p ? `${esc(PALACE_NAMES[g] || g)}：${esc(p.god || '—')} · ${esc(p.star || '—')} · ${esc(p.gate || '—')} · 天盘 ${esc(normalizeCell(p.heavenStem) || '—')} · 地盘 ${esc(normalizeCell(p.earthStem) || '—')} · 暗 ${esc(normalizeCell(p.hiddenStem) || '—')}` : ''; }).join('<br>')}</div>` : ''}
      <div class="row" style="margin-top:6px">
        <select id="qimen-cand-add" style="flex:1">${palaces.map((g) => `<option value="${g}">${esc(PALACE_NAMES[g] || g)}</option>`).join('')}</select>
        <button class="act ghost" data-ui-click="bankAction('qimenCandidateAdd')">加入候选</button>
      </div>
      <label class="f">取用符号</label>
      <input type="text" id="qimen-symbol" aria-label="取用符号" data-ui-input="bankInput('qimen','symbol',this.value)" data-ui-blur="bankInput('qimen','symbol',this.value)" value="${esc(notes.symbol || '')}" placeholder="例：值符 / 值使 / 日干 / 时干 / 某门某星某神">
      <label class="f">代表谁 / 什么</label>
      <textarea id="qimen-represents" aria-label="代表谁或什么" data-ui-input="bankInput('qimen','represents',this.value)" data-ui-blur="bankInput('qimen','represents',this.value)" placeholder="例：值符代表债主；时干代表本期到账；生门代表本金。">${esc(notes.represents || '')}</textarea>
      <label class="f">支持条件</label>
      <textarea id="qimen-support" aria-label="支持条件" data-ui-input="bankInput('qimen','support',this.value)" data-ui-blur="bankInput('qimen','support',this.value)" placeholder="例：值符/值使落宫、用神得生、门宫相生……">${esc(notes.support || '')}</textarea>
      <label class="f">相悖条件</label>
      <textarea id="qimen-contradict" aria-label="相悖条件" data-ui-input="bankInput('qimen','contradict',this.value)" data-ui-blur="bankInput('qimen','contradict',this.value)" placeholder="例：门迫、击刑、空亡、用神受克……">${esc(notes.contradict || '')}</textarea>
      <label class="f">应期窗口</label>
      <input type="text" id="qimen-timing" aria-label="应期窗口" data-ui-input="bankInput('qimen','timing',this.value)" data-ui-blur="bankInput('qimen','timing',this.value)" value="${esc(notes.timing || '')}" placeholder="例：2025-07 内 / 下一旬 / 具体日期区间">
      <button class="act ghost" data-ui-click="bankAction('saveQimenNotes')">保存依据与应期</button>
    </div></div></details>`;
  }
  function step3HTML(card, draft) {
    if (cardInputMissing(card)) return missingInputHTML(card, draft);
    const methods = (draft.selectedMethods || []).filter((k) => draft.charts[k]);
    const batch = draft.caseBatchId ? caseBatchById(draft.caseBatchId) : null;
    if (!methods.length) {
      return `<div class="card"><h2>没有可判断的盘面</h2><div class="desc">回上一步选择方法。</div>
      <button class="act ghost" data-ui-click="bankAction('step','2')">回上一步</button>
      ${batch ? '' : '<button class="act warn" data-ui-click="bankAction(\'submitMissing\')">记缺资料（NEEDS_INPUT）</button>'}</div>`;
    }
    const single = methods.length === 1;
    const pair=validFusionComparison(card,draft);
    const mainPending=pair&&!pair.first;
    const activeKey = mainPending ? pair.key : methods.includes(ui.judgeMethod) ? ui.judgeMethod : methods[0];
    const judgeCards = methods.map((key) => {
      const def = methodDef(key);
      const chart = draft.charts[key];
      const src = sourceCardFor(draft, key, card);
      const siblingNote = src.cardId !== card.cardId ? `<div class="small">同题来源：${esc(methodEngineLabel(src.method || def?.school))}（${esc(targetName(src.targetType))}）</div>` : '';
      const saved = (draft.methodJudgments || []).find((x) => x.methodKey === key);
      const value = draft.methodDraft?.[key] || saved?.judgment || '';
      const basis = draft.temp?.basis?.[key] ?? saved?.basis ?? '';
      let controls = '';
      if (src.mode === 'BINARY') {
        controls = `<div class="seg">
          ${['YES', 'NO', 'UNDECIDED', 'ABSTAIN'].map((v) => `<button class="${value === v ? (v === 'YES' ? 'on-yes' : v === 'NO' ? 'on-no' : v === 'ABSTAIN' ? 'on-abstain' : 'on') : ''}" data-ui-click="bankAction('methodValue','${key}|${v}')">${valueLabel(v, src)}</button>`).join('')}
        </div>`;
      } else if (src.mode === 'RULE_APPLICATION') {
        const opts = methodValueOptions(src);
        controls = `<select id="method-value-${key}" data-ui-change="bankAction('methodValue','${key}|'+this.value)">
          <option value="">请选择诊断</option>
          ${opts.map((o) => `<option value="${esc(o)}" ${value === o ? 'selected' : ''}>${esc(valueLabel(o, src))}</option>`).join('')}
        </select>`;
      } else {
        controls = `<div class="small muted">辨析题只记录你的判断文本，不计对错。</div>`;
      }
      return `<div class="card">
        <div class="spread"><h2>${esc(def?.school || key)}独断</h2>${saved ? '<span class="chip green">已保存</span>' : '<span class="chip orange">待保存</span>'}</div>
        <div class="small muted" style="margin-top:4px">${esc(sourceLabel(def))}</div>
        ${/QIMEN/i.test(key) ? `<details class="audit"><summary>规则依据</summary><div class="body">${esc(ruleStatusLabel(draft.qimenRuleBindings?.[key]?.status || 'NO_CHART'))}${draft.qimenRuleBindings?.[key] && draft.qimenRuleBindings[key].status !== 'BOUND' ? ` · ${esc(draft.qimenRuleBindings[key].message || draft.qimenRuleBindings[key].detail || '')}` : ''}</div></details>` : ''}
        <div class="method-split">
          <div class="method-chart">${chartHTML(chart, { refKey: `draft|${card.cardId}|${key}`, layer: draft.ziweiLayer, candidates: draft.qimenNotes?.candidates, hideDecadalPalace: card.targetType === 'ZIWEI_DECADAL_PALACE' })}</div>
          <div class="method-judge">
            ${siblingNote}
            ${methodPickerHTML(S().chartPresets,draft.methodSources?.[key]||saved?.methodSource,{id:'bank-method-source-'+key,action:"bankAction('methodSource','"+key+"|'+this.value)",esc})}
            <label class="f">本法判断</label>
            ${controls}
            ${chartNotesHTML(draft,key)}
            <label class="f">${src.mode === 'ANALYSIS' ? '主断语（判断、窗口与条件）' : '一句依据'}</label>
            <textarea id="basis-${key}" aria-label="${src.mode === 'ANALYSIS' ? '主断语' : '本法依据'}" data-ui-input="bankInput('basis','${key}',this.value)" data-ui-blur="bankInput('basis','${key}',this.value)" placeholder="${esc(src.mode === 'ANALYSIS' ? '只写一次：你的主判断、拟介入窗口与要核实的条件。' : methodBasisPlaceholder(key))}">${esc(basis)}</textarea>
            <details class="audit"><summary>应期 / 保留条件（可选）</summary><div class="body">
              <label class="f">应期</label>
              <input type="text" id="timing-${key}" value="${esc(draft.temp?.timing?.[key] ?? saved?.timing ?? '')}" data-ui-input="bankInput('timing','${key}',this.value)" data-ui-blur="bankInput('timing','${key}',this.value)" placeholder="例：本月内 / 2026 年秋 / 不设期限">
              <label class="f">保留条件</label>
              <input type="text" id="conditions-${key}" value="${esc(draft.temp?.conditions?.[key] ?? saved?.conditions ?? '')}" data-ui-input="bankInput('conditions','${key}',this.value)" data-ui-blur="bankInput('conditions','${key}',this.value)" placeholder="例：以本金到账为准；不并入违约金">
            </div></details>
            ${single ? '' : `<button class="act ghost" data-ui-click="bankAction('saveMethod','${key}')">保存本法判断</button>`}
            ${saved?.savedAtUtc ? `<div class="small muted" style="margin-top:4px">保存于 ${esc(fmtWhen(saved.savedAtUtc))}</div>` : ''}
          </div>
        </div>
        ${chart.hash ? `<details class="audit"><summary>技术详情</summary><div class="body">盘面哈希 ${esc(shortHash(chart.hash))}</div></details>` : ''}
      </div>`;
    });
    const savedCount = methods.filter((k) => (draft.methodJudgments || []).some((x) => x.methodKey === k)).length;
    const savedJudgments = new Map((draft.methodJudgments || []).map((x) => [x.methodKey, x]));
    const concreteValues = methods.map((k) => savedJudgments.get(k)?.judgment).filter((v) => v && v !== 'UNDECIDED' && v !== 'ABSTAIN');
    const agreement = savedCount === 0 ? '未填' : savedCount < methods.length ? '待保存' : new Set(concreteValues).size > 1 ? '有分歧' : concreteValues.length ? '相合' : '未定';
    const methodTabs = single ? '' : `<div class="card"><div class="spread"><h2>各法独断</h2><span class="chip">${savedCount}/${methods.length} 已保存</span></div>
      <div class="row bank-tabs" style="margin-top:6px">${methods.map((key) => {
        const def = methodDef(key);
        const saved = savedJudgments.get(key);
        const viewed = (draft.fusionViewedMethods || []).includes(key);
        return `<button class="chip ${key === activeKey ? 'on' : ''}" aria-pressed="${key === activeKey}" ${mainPending && key!==pair.key?'disabled':''} data-ui-click="bankAction('judgeMethod','${key}')" style="min-height:44px">${esc(def?.school || key)}${saved ? ' ✓' : ''}${viewed && key !== activeKey ? ' · 已看' : ''}</button>`;
      }).join('')}</div>
      <div class="small muted" style="margin-top:4px">${mainPending?'先保存 '+esc(pair.school)+' 原断。':pair?'主法 '+esc(pair.school)+' 的第一断已留存；各法写完后再对照。':'先分别保存各法判断。'}</div></div>`;
    const fixed=pair?.key || methods[0];
    const alternatives=methods.filter(key=>key!==fixed);
    const comparison=draft.compareView || {};
    const other=alternatives.includes(comparison.other)?comparison.other:alternatives[0];
    const compareBoard=key=>`<section class="comparison-chart ${key===fixed?'comparison-primary':'comparison-secondary'}"><h3>${esc(methodDef(key)?.school||key)} · ${key===fixed?'主盘':'参盘'}</h3>
      ${chartHTML(draft.charts[key],{refKey:`draft|${card.cardId}|${key}`,layer:draft.ziweiLayer,hideDecadalPalace:sourceCardFor(draft,key,card).targetType==='ZIWEI_DECADAL_PALACE'})}</section>`;
    const comparisonHTML = single || savedCount<methods.length ? '' : `<div class="card">
      <div class="spread"><h2>各法对照</h2><span class="chip ${agreement === '相合' ? 'green' : agreement === '有分歧' ? 'orange' : 'teal'}">${esc(agreement)}</span></div>
      <details class="audit dual-chart" data-dual-chart ${comparison.open?'open':''} data-ui-toggle="bankAction('compareOpen',this.open)">
        <summary>对照原盘</summary>
        <div class="body">
          ${alternatives.length>1?`<label class="f" for="comparison-method">参盘</label><select id="comparison-method" data-ui-change="bankAction('compareWith',this.value)">${alternatives.map(key=>`<option value="${esc(key)}" ${key===other?'selected':''}>${esc(methodDef(key)?.school||key)}</option>`).join('')}</select>`:''}
          <div class="seg comparison-tabs"><button type="button" aria-pressed="${!comparison.secondary}" data-ui-click="bankAction('compareSide',false)">主盘</button><button type="button" aria-pressed="${!!comparison.secondary}" data-ui-click="bankAction('compareSide',true)">参盘</button></div>
          <div class="comparison-layout ${comparison.secondary?'show-secondary':''}">${compareBoard(fixed)}${compareBoard(other)}</div>
        </div>
      </details>
      <table class="wx-table"><thead><tr><th>方法</th><th>判断</th><th>依据</th><th>应期</th><th>保留条件</th></tr></thead><tbody>
      ${methods.map((key) => {
        const def = methodDef(key);
        const src = sourceCardFor(draft, key, card);
        const saved = savedJudgments.get(key);
        const value = saved?.judgment || '';
        const basis = String(saved?.basis || '').replace(/\s+/g, ' ').trim();
        const timing = (key === activeKey ? draft.qimenNotes?.timing : '') || saved?.timing || '—';
        return `<tr><td>${esc(def?.school || key)}</td><td>${esc(value ? valueLabel(value, src) : '未保存')}</td><td>${esc(basis.length > 80 ? `${basis.slice(0, 80)}…` : basis || '—')}</td><td>${esc(timing)}</td><td>${esc(saved?.conditions || '—')}</td></tr>`;
      }).join('')}
      </tbody></table>
      <div class="small muted" style="margin-top:4px">标出相合与分歧只做提示；不自动多数投票，也不替你改断。</div></div>`;
    const dockAction = batch ? (single ? `saveBatchCard','${methods[0]}` : 'saveBatchCard') : (single ? `submitSingle','${methods[0]}` : 'submit');
    const dockLabel = batch ? '保存本题判断' : (single ? '封存判断并揭晓' : '保存合参并揭晓');
    const finalValue = draft.synthesisDraft || draft.synthesis?.value || '';
    let finalControls = '';
    if (card.mode === 'BINARY') {
      finalControls = `<div class="seg">
        ${['YES', 'NO', 'UNDECIDED', 'ABSTAIN'].map((v) => `<button class="${finalValue === v ? (v === 'YES' ? 'on-yes' : v === 'NO' ? 'on-no' : 'on-abstain') : ''}" data-ui-click="bankAction('finalValue','${v}')">${valueLabel(v, card)}</button>`).join('')}
      </div>`;
    } else if (card.mode === 'RULE_APPLICATION') {
      finalControls = `<select id="final-value" data-ui-change="bankAction('finalValue',this.value)">
        <option value="">请选择合参结论</option>
        ${methodValueOptions(card).map((o) => `<option value="${esc(o)}" ${finalValue === o ? 'selected' : ''}>${esc(valueLabel(o, card))}</option>`).join('')}
      </select>`;
    } else {
      finalControls = `<div class="small muted">辨析题提交后只显示参考推演，不计对错。</div>`;
    }
    return `${visibleBriefHTML(card, draft)}
    ${ctx.chartPresetLink()}
    ${methodTabs}
    ${judgeCards[Math.max(0, methods.indexOf(activeKey))] || ''}
    ${comparisonHTML}
    ${draft.priorSynthesis?'<details class="card audit"><summary>上一次合参取舍</summary><div class="body"><p class="small">'+
      esc(valueLabel(draft.priorSynthesis.value,card))+' · '+esc(draft.priorSynthesis.rationale||'')+'</p></div></details>':''}
    ${isQimenCard(card) ? qimenNotesHTML(card, draft) : ''}
    ${single ? `<div class="card">
      <div class="spread"><h2>⑦ 封存判断</h2><span class="chip teal">单法</span></div>
      <div class="small muted" style="margin-top:4px">单法练习只保留一次结论与依据；结论即本次判断，不展开多法取舍。${draft.attemptType === 'REVIEW' ? '同一事件 / 目标 / 期限已有首答，本次记作复盘。' : ''}</div>
      ${batch ? '<div class="note">整案封存：本题只保存，不在这里揭晓；回本案把其余选题也保存后，再一次性封存并统一揭晓。</div>' : ''}
      ${judgmentNoteHTML(card)}
      ${draft.knownCase ? '<div class="note">已标记已知此案；本次按研习/复盘记录，不进入首次独立成绩。</div>' : ''}
      <details class="audit"><summary>补充说明（可选）</summary><div class="body">
        <textarea id="bank-tradeoff" aria-label="取舍理由" data-ui-input="bankInput('tradeoff','',this.value)" data-ui-blur="bankInput('tradeoff','',this.value)" placeholder="可留空；如需说明采用这一法的原因，可写在这里。">${esc(draft.temp?.tradeoff ?? draft.synthesis?.rationale ?? '')}</textarea>
      </div></details>
      <button class="act primary inline-submit" data-ui-click="bankAction('${batch ? `saveBatchCard','${methods[0]}` : `submitSingle','${methods[0]}`}')">${batch ? '保存本题判断' : '封存判断并揭晓'}</button>
      <div class="small muted" style="margin-top:4px">${batch ? '保存后回本案；全部选题保存后一次封存。' : '提交后本题结局才展示；已看答案后的新增方法或改断会标为复盘。'}</div>
    </div>` : savedCount<methods.length ? '' : `<div class="card">
      <div class="spread"><h2>⑦ 合参与取舍</h2><span class="chip ${savedCount === methods.length ? 'green' : 'orange'}">${savedCount}/${methods.length} 法已保存</span></div>
      <div class="small muted" style="margin-top:4px">先分别保存单法判断，再写合参结论。各法分歧时，取舍理由必填。</div>
      ${judgmentNoteHTML(card)}
      ${draft.knownCase ? '<div class="note">已标记已知此案；本次按研习/复盘记录，不进入首次独立成绩。</div>' : ''}
      <label class="f">合参结论</label>
      ${finalControls}
      <label class="f">取舍理由</label>
      <div class="practice-reason-row">${Object.entries(FUSION_REASONS).map(([key,label])=>`<button type="button" class="chip ${draft.fusionReason===key?'on':''}" aria-pressed="${draft.fusionReason===key}" data-ui-click="bankAction('fusionReason','${key}')">${esc(label)}</button>`).join('')}</div>
      <details class="audit" ${draft.temp?.difference||draft.temp?.newEvidence?'open':''}><summary>补记新增依据与分歧</summary><div class="body">
        <label class="f" for="fusion-difference">分歧所在</label><select id="fusion-difference" data-ui-change="bankInput('difference','',this.value)">
          <option value="">可不选</option>${Object.entries(FUSION_DIFFERENCES).map(([key,label])=>`<option value="${key}" ${draft.temp?.difference===key?'selected':''}>${esc(label)}</option>`).join('')}
        </select><label class="f" for="fusion-new-evidence">新增依据</label><textarea id="fusion-new-evidence" maxlength="1200" data-ui-input="bankInput('newEvidence','',this.value)" placeholder="另一法带来了哪条新依据？">${esc(draft.temp?.newEvidence||'')}</textarea>
      </div></details>
      <textarea id="bank-tradeoff" aria-label="取舍理由" data-ui-input="bankInput('tradeoff','',this.value)" data-ui-blur="bankInput('tradeoff','',this.value)" placeholder="可补一句：哪一条依据改变了判断？">${esc(draft.temp?.tradeoff ?? draft.synthesis?.rationale ?? '')}</textarea>
      <button class="act primary inline-submit" data-ui-click="bankAction('${batch ? 'saveBatchCard' : 'submit'}')">${batch ? '保存本题合参' : '保存合参并揭晓'}</button>
      <div class="small muted" style="margin-top:4px">${batch ? '保存后回本案；全部选题保存后一次封存。' : '提交后本题结局才展示；已看答案后的新增方法或改断会标为复盘。'}</div>
    </div>`}
    <div class="row">
      <button class="act ghost" style="flex:1" data-ui-click="bankAction('step','2')">上一步</button>
      ${batch ? `<button class="act ghost" style="flex:1" data-ui-click="go({name:'casebatch',caseId:'${esc(card.caseId)}'})">回本案</button>` : '<button class="act warn" style="flex:1" data-ui-click="bankAction(&#39;submitMissing&#39;)">记缺资料</button>'}
    </div>
    <div class="bank-submit-dock"><button class="act primary" data-ui-click="bankAction('${!single&&savedCount<methods.length?`saveMethod','${activeKey}`:dockAction}')">${!single&&savedCount<methods.length?'保存本法判断':dockLabel}</button></div>`;
  }

  function buildRecord(card, draft, status, value, score) {
    const caseRow = packCase(card.caseId);
    const selectedMethods = (draft.selectedMethods || []).filter((k) => draft.charts[k]);
    const chartSnapshot = {};
    for (const key of selectedMethods) chartSnapshot[key] = draft.charts[key];
    const ruleBindings = {};
    for (const key of selectedMethods) {
      if (draft.qimenRuleBindings?.[key]) ruleBindings[key] = JSON.parse(JSON.stringify(draft.qimenRuleBindings[key]));
    }
    const firstBinding = Object.values(ruleBindings).find((b) => b.status === 'BOUND') || Object.values(ruleBindings)[0] || null;
    const ruleSnapshot = Object.keys(ruleBindings).length ? { savedAtUtc: nowIso(), rule: ruleBindingMeta(), bindings: ruleBindings, binding: firstBinding } : null;
    const chartIdentities = {};
    for (const key of selectedMethods) {
      const src = sourceCardFor(draft, key, card);
      const ci = src?.chartIdentity || draft.charts[key]?.chartIdentity || null;
      if (ci) chartIdentities[key] = JSON.parse(JSON.stringify(ci));
    }
    const primaryChartIdentity = card.chartIdentity
      ? JSON.parse(JSON.stringify(card.chartIdentity))
      : (chartSnapshot[selectedMethods[0]]?.chartIdentity || null);
    const timeSemantics = card.timeSemantics
      ? JSON.parse(JSON.stringify(card.timeSemantics))
      : (caseRow?.timeSemantics ? JSON.parse(JSON.stringify(caseRow.timeSemantics)) : null);
    const record = {
      recordId: `BR-${String(Number(ensureState().bankSeq) + 1).padStart(4, '0')}`,
      schemaVersion: 'WOX_XiaowoBankRecord_v1',
      kind: 'BANK_PRACTICE',
      pack: { packId: B.pack.packId, version: B.pack.version, revision: B.pack.revision, manifestSha256: B.pack.manifestSha256 },
      caseId: card.caseId, cardId: card.cardId,
      questionKey: questionKey(card),
      eventKey: eventKeyOf(card), judgmentEventKey: card.judgmentEventKey || eventKeyOf(card),
      eventIdentity: card.eventIdentity ? JSON.parse(JSON.stringify(card.eventIdentity)) : null,
      timeSemantics,
      questionIdentity: card.questionIdentity ? JSON.parse(JSON.stringify(card.questionIdentity)) : null,
      caseIdentity: (card.caseIdentity || caseRow?.caseIdentity) ? JSON.parse(JSON.stringify(card.caseIdentity || caseRow.caseIdentity)) : null,
      chartIdentity: primaryChartIdentity,
      chartIdentities: Object.keys(chartIdentities).length ? chartIdentities : null,
      originPackVersion: draft.originPackVersion || draft.packVersion || null,
      chartViewRefresh: draft.chartViewRefresh || null,
      episodeId: card.episodeId, subjectRef: card.subjectRef, eventRef: card.eventRef,
      informationCutoffUtc: card.informationCutoffUtc,
      fixture: !!card.__fixture || isFixturePack(),
      questionSnapshot: {
        originalQuestion: card.originalQuestion, practiceQuestion: card.practiceQuestion,
        knownAtCutoff: card.knownAtCutoff, target: card.target, construction: card.construction,
        evaluableDimensions: card.evaluableDimensions, mode: card.mode, options: card.options || null,
        questionRevision: card.questionRevision, questionType: card.questionType, answerType: card.answerType,
        targetType: card.targetType, originType: card.originType, originLabel: card.originLabel,
        questionProvenance: originOf(card),
        terminalTaxonomy: card.terminalTaxonomy ? JSON.parse(JSON.stringify(card.terminalTaxonomy)) : null,
        caseId: card.caseId, episodeId: card.episodeId, subjectRef: card.subjectRef, eventRef: card.eventRef,
        informationCutoffUtc: card.informationCutoffUtc, cohort: card.cohort,
        domain: caseRow?.domain || card.domain || (String(card.caseId).startsWith('EQ-') ? 'EQUITY' : String(card.caseId).startsWith('PM-') ? 'PREDICTION_MARKET' : String(card.caseId).startsWith('PERSON-') ? 'PERSON' : 'DEBT'),
        judgmentOnly: !!card.judgmentOnly, excludedFromMethodAccuracy: !!card.excludedFromMethodAccuracy,
        scoringEligibility: card.scoringEligibility || null,
        practiceUse: caseRow?.practiceTargetAudit?.disposition || null,
        birthData: caseRow?.birthData ? JSON.parse(JSON.stringify(caseRow.birthData)) : null,
      },
      input: draft.canonicalInput, inputHash: draft.inputHash,
      chartSnapshot,
      methodCards: JSON.parse(JSON.stringify(draft.methodCards || {})),
      methodJudgments: JSON.parse(JSON.stringify(draft.methodJudgments || [])),
      methodSources:structuredClone(draft.methodSources||{}),
      fusionViewedMethods: [...(draft.fusionViewedMethods || [])],
      fusionComparison: draft.synthesis && validFusionComparison(card,draft)?.first ? structuredClone(draft.fusionComparison) : null,
      synthesis: draft.synthesis ? { ...draft.synthesis } : null,
      qimenNotes: JSON.parse(JSON.stringify(draft.qimenNotes || {})),
      jixing: ruleSnapshot,
      ruleRef: firstBinding?.ruleRef || null,
      ruleVersion: firstBinding?.ruleVersion || null,
      profile: firstBinding?.profile || null,
      alternateProfile: firstBinding?.alternateProfile || null,
      inputKey: firstBinding?.inputKey || null,
      inputMatch: firstBinding?.inputMatch ?? null,
      hintUsed: !!draft.hintUsed, hintText: draft.hintText || null,
      attemptType: draft.attemptType, postReveal: draft.attemptType === 'REVIEW', priorRecordIds: draft.priorRecordIds || [], knownCase: !!draft.knownCase,
      answerStatus: status, value: value ?? null,
      submittedAtUtc: nowIso(),
      labelAtReveal: JSON.parse(JSON.stringify(card.label || {})),
      outcomeEvidence: card.outcomeEvidence ? JSON.parse(JSON.stringify(card.outcomeEvidence)) : null,
      referenceAtReveal: card.reference ? JSON.parse(JSON.stringify(card.reference)) : null,
      explanation: card.explanation || null,
      revision: computeRevision(card, caseRow),
      score,
      review: { dueAtUtc: addDaysIso(3), topic: card.targetType, note: '', savedAtUtc: null },
      reviewedAt: null,
    };
    return record;
  }
  function computeRevision(card, caseRow) {
    if (!caseRow) return null;
    if (card.mode === 'RULE_APPLICATION' && card.targetType !== 'rule_diagnosis') return null;
    let legacyLabel = caseRow.legacy?.answer ?? null;
    let revisedLabel = null;
    let revisedReason = null;
    const targetKey = { PRINCIPAL_IN_WINDOW: 'principalInWindow', FULL_CLAIM_IN_WINDOW: 'fullClaimInWindow', EVENTUAL_FULL: 'eventualFull' }[card.targetType];
    if (card.mode === 'BINARY' && targetKey && caseRow.revised?.[targetKey]) {
      revisedLabel = caseRow.revised[targetKey].answer ?? null;
      revisedReason = caseRow.revised[targetKey].reason ?? null;
    } else if (card.mode === 'RULE_APPLICATION') {
      revisedLabel = caseRow.ruleDiagnosis?.answer ?? null;
      revisedReason = caseRow.ruleDiagnosis?.reason ?? null;
    }
    const lr = card.labelRevision || null;
    if (lr) {
      if (lr.oldAnswer !== undefined) legacyLabel = lr.oldAnswer;
      if (lr.newAnswer !== undefined) revisedLabel = lr.newAnswer;
      if (lr.note) revisedReason = lr.note;
    }
    const currentLabel = card.label?.value ?? null;
    const changed = !!(legacyLabel !== null && legacyLabel !== currentLabel);
    return { legacyLabel, revisedLabel, currentLabel, changed, reason: revisedReason, findings: caseRow.findings || [], labelRevisionType: lr?.type || null, labelRevisionNote: lr?.note || null };
  }
  function flattenPerCard(result) {
    const out = [];
    for (const [armId, arm] of Object.entries(result?.byArm || {})) {
      for (const row of arm.perCard || []) out.push({ armId, ...row });
    }
    return out;
  }
  async function scoreBatch(card, answers, reveals, fusionAttempts, sessionId, eventPrimaries = [], pack = B.pack, cardById = pack?.cardById) {
    if (card.mode === 'ANALYSIS') return { engine:'stored-judgment', scoringRevision:pack?.scoringRevision || null, state:'NOT_APPLICABLE', reason:'ANALYSIS_ONLY_NO_BINARY_OUTCOME', excludedFromScoring:true, integrity:{ok:true}, computedAtUtc:nowIso() };
    if (!pack?.scorer) return { engine: 'practice-scorer', state: 'ERROR', error: 'SCORER_NOT_LOADED' };
    const cardMap = new Map();
    for (const a of answers) { const c = cardById.get(a.cardId); if (c) cardMap.set(c.cardId, c); }
    for (const r of (reveals || [])) { const c = cardById.get(r.cardId); if (c) cardMap.set(c.cardId, c); }
    const cards = [...cardMap.values()];
    const cases = [...new Set(cards.map((c) => c.caseId))].map((id) => pack.scoringCaseById.get(id)).filter(Boolean);
    if (!cards.length || !cases.length) return { engine: 'practice-scorer', state: 'ERROR', error: `SCORING_CASE_MISSING:${card?.caseId || '—'}`, computedAtUtc: nowIso() };
    try {
      const result = pack.scorer({
        sessionId, packId: pack.packId, cases, cards, answers,
        reveals: (reveals||[]).map(r=>scoringReveal(r,cardById)),
        ...scoringEventLinks(answers,fusionAttempts||[],eventPrimaries||[],cardById),
        sessionMode: 'SEALED_BATCH',
        seed: 20261108, resamples: 400, includeRawScorecard: false,
      });
      const perCard = flattenPerCard(result);
      const per = perCard.find((x) => x.cardId === card.cardId) || perCard[0] || null;
      let state = per?.state || null;
      let reason = per?.reason || null;
      if (!state) {
        const arm = result.byArm?.[`HUMAN:${answers[0]?.attemptType || 'FIRST'}`] || null;
        if (arm?.correct) state = 'CORRECT';
        else if (arm?.wrong) state = 'WRONG';
        else if (arm?.abstained) state = 'ABSTAINED';
        else if (arm?.missingInput) state = 'MISSING_INPUT';
        else state = 'UNRESOLVED';
      }
      if (card.mode === 'ANALYSIS') { state = 'NOT_APPLICABLE'; reason = 'ANALYSIS_ONLY_NO_BINARY_OUTCOME'; }
      if (!result.integrity?.ok) state = 'ERROR';
      return {
        engine: 'practice-scorer', scoringRevision: pack.scoringRevision || null,
        packVersion: pack.version, packRevision: pack.revision,
        computedAtUtc: nowIso(), sessionStatus: result.status, sessionMode: 'SEALED_BATCH',
        integrity: result.integrity,
        state, predicted: per?.predicted ?? null,
        labelStatus: per?.labelStatus ?? card.label?.status ?? null,
        labelValue: per?.labelValue ?? card.label?.value ?? null,
        reason, effectiveAttemptType: per?.attemptType ?? null,
        postReveal: !!per?.postReveal,
        counts: result.counts || null,
        byArm: result.byArm || {},
        byDimension: result.byDimension || {},
        independence: result.independence || null,
        exposure: result.exposure || [],
        fusion: result.fusion || null,
        perCard,
        answers: JSON.parse(JSON.stringify(answers)),
      };
    } catch (e) {
      return { engine: 'practice-scorer', state: 'ERROR', error: e.message, computedAtUtc: nowIso() };
    }
  }
  async function scoreRecord(card, answer, sessionId) {
    return scoreBatch(card, [answer], [], [], sessionId);
  }

  async function persistDraft(draft) {
    if (!persistOrWarn()) {
      draft.unsaved = true;
      return false;
    }
    return true;
  }
  function bankMethodActual(draft,key){const chart=draft.charts?.[key];return {school:methodDef(key)?.school,method:methodDef(key)?.name||key,source:sourceLabel(methodDef(key)),chartDate:draft.chartDate||draft.ziweiViewDate||'',timeSettings:draft.canonicalInput?.timeSettings,schoolSettings:draft.canonicalInput?.schoolSettings};}
  async function saveMethod(draft, key) {
    const card = packCard(draft.cardId);
    captureInputs(draft);
    let value = draft.methodDraft?.[key] || '';
    const select = document.getElementById(`method-value-${key}`);
    if (select && select.value) value = select.value;
    if (card.mode !== 'ANALYSIS' && !value) { toast('先选本法判断'); return false; }
    if (card.mode === 'ANALYSIS') value = 'ANALYSIS';
    const basis = String(draft.temp?.basis?.[key] || '').trim();
    if (!basis) { toast(card.mode === 'ANALYSIS' ? '写下主断语' : '写一句本法依据'); return false; }
    const def = methodDef(key);
    const chart = draft.charts[key];
    if(!chart?.hash||!draft.selectedMethods.includes(key)){toast('请先核对当前盘面');return false;}
    const pair=validFusionComparison(card,draft);
    if(pair && !pair.first && pair.key!==key) {toast('先保存主法原断');return false;}
    const pairBefore=pair?.first;
    const before=structuredClone(draft);
    if(draft.synthesis)invalidateSynthesis(draft);
    draft.methodJudgments = (draft.methodJudgments || []).filter((x) => x.methodKey !== key);
    draft.methodJudgments.push({
      methodKey: key, methodName: def?.name || key, school: def?.school || '',
      provenance: chart?.provenance || def?.provenance || '',
      chartHash: chart?.hash || null, judgment: value, basis,
      chartNotes: structuredClone(chartNotesFor(draft,key)),
      timing: String(draft.temp?.timing?.[key] || '').trim() || null,
      conditions: String(draft.temp?.conditions?.[key] || '').trim() || null,
      methodSource:draft.methodSources?.[key]?{...structuredClone(draft.methodSources[key]),actual:bankMethodActual(draft,key)}:null,
      savedAtUtc: nowIso(), postReveal: false,
    });
    if(pair && pair.key===key && !pair.first) {
      pair.first={value,basis,atUtc:nowIso(),chartHash:chart.hash,methodSource:structuredClone(draft.methodSources?.[key]||null)};
    }
    draft.methodDraft[key] = value;
    delete draft.temp.basis[key];
    if (draft.temp.timing) delete draft.temp.timing[key];
    if (draft.temp.conditions) delete draft.temp.conditions[key];
    const ok = await persistDraft(draft);
    if(!ok){for(const k of Object.keys(draft))delete draft[k];Object.assign(draft,before,{unsaved:true});}
    if(ok && pair && pair.key===key && !pairBefore) {
      ui.judgeMethod=(draft.selectedMethods||[]).find(k=>k!==key && !draft.methodJudgments.some(m=>m.methodKey===k)) || key;
    }
    toast(ok ? `已保存：${def?.name || key}` : '保存失败：本法判断未写入本机');
    rerender();
    return ok;
  }
  async function submitSingle(draft,key) { return submit(draft,false,key); }
  async function saveSynthesis(draft) {
    const card = packCard(draft.cardId);
    captureInputs(draft);
    let value = draft.synthesisDraft || '';
    if (card.mode !== 'ANALYSIS') {
      const select = document.querySelector('#bank-final');
      if (select && select.value) value = select.value;
    }
    const selected = draft.selectedMethods || [];
    const saved = savedMethodsFor(draft,selected);
    if (selected.length === 1) {
      const sole = saved.find((x) => x.methodKey === selected[0]);
      value = sole?.judgment || '';
    }
    if (card.mode !== 'ANALYSIS' && !value) { toast('先选合参结论'); return false; }
    const reasonKey=Object.hasOwn(FUSION_REASONS,draft.fusionReason)?draft.fusionReason:null;
    const note=String(draft.temp?.tradeoff || '').trim();
    const rationale = note || (reasonKey ? FUSION_REASONS[reasonKey] : '');
    if (!rationale && selected.length > 1) { toast('多法练习请写取舍理由'); return false; }
    if (selected.length && saved.length < selected.length) { toast(`还有 ${selected.length - saved.length} 法未保存判断`); return false; }
    const disagree = new Set(saved.filter((x) => x.judgment !== 'UNDECIDED' && x.judgment !== 'ABSTAIN').map((x) => x.judgment)).size > 1;
    if (disagree && card.mode !== 'ANALYSIS' && !reasonKey && rationale.length < 6) { toast('各法有分歧，请选择或写明取舍理由'); return false; }
    draft.synthesis = {
      value: card.mode === 'ANALYSIS' ? 'ANALYSIS' : value,
      reasonKey, differenceKey:Object.hasOwn(FUSION_DIFFERENCES,draft.temp?.difference)?draft.temp.difference:null,
      newEvidence:String(draft.temp?.newEvidence||'').trim().slice(0,1200), rationale: rationale || (selected.length <= 1 ? '单法练习，未展开多法合参。' : ''),
      analysisText: card.mode === 'ANALYSIS'
        ? String(draft.temp?.analysis || saved.map((x) => x.basis).filter(Boolean).join('；') || rationale).trim()
        : '', savedAtUtc: nowIso(),basisKey:synthesisBasis(draft,selected),
    };
    return await persistDraft(draft);
  }
  function revealsForEvent(eventKey) {
    if (!eventKey) return [];
    return (ensureState().bankReveals || [])
      .filter(r=>(!r.packId||r.packId===B.pack?.packId)&&(!r.packVersion||r.packVersion===B.pack?.version))
      .map(r=>scoringReveal(r,B.pack.cardById))
      .filter(r=>r.eventKey===eventKey)
      .map((r) => ({ eventKey, cardId: r.cardId, revealedAtUtc: r.revealedAtUtc, labelValue: r.labelValue ?? null, origin: r.origin || 'EXPLICIT' }));
  }
  function scoringReveal(reveal, cards) {
    const eventKey=forwardHoldEventKey(cards.get(reveal.cardId));
    return eventKey&&eventKey!==reveal.eventKey ? {...reveal,eventKey} : reveal;
  }
  function scoringEventLinks(answers, fusions, primaries, cards) {
    const fusionKeys=new Map();
    const mapped=fusions.flatMap(f=>{
      const sources=(f.cardIds||[]).map(id=>cards.get(id));
      if(!sources.some(isForwardHold))return [f];
      const keys=sources.map(eventKeyOf);
      if(!keys[0]||keys.some(key=>key!==keys[0]))return [];
      fusionKeys.set(f.fusionId,keys[0]);
      return [{...f,eventKey:keys[0]}];
    });
    const remaining=new Set(mapped.map(f=>f.fusionId));
    return {fusionAttempts:mapped,eventPrimaries:primaries.flatMap(p=>{
      if(p.kind==='FUSION'&&!remaining.has(p.fusionId))return [];
      const a=answers.find(a=>a.answerId===p.answerId);
      const key=p.kind==='FUSION'?fusionKeys.get(p.fusionId):forwardHoldEventKey(cards.get(a?.cardId||p.cardId));
      return [key?{...p,eventKey:key}:p];
    })};
  }
  function conditionFor(selected) {
    const keys = selected || [];
    if (keys.some((k) => /^CURRENT_/.test(k))) return 'CURRENT_CAST';
    if (keys.length) return 'HISTORICAL_CHART';
    return 'UNSPECIFIED';
  }
  function labelSnapshotOfCard(card) {
    const label = card?.label || {};
    return {
      status: label.status || 'UNKNOWN',
      value: label.value ?? null,
      sourceRef: label.sourceRef ?? null,
      adjudicatedAtUtc: label.adjudicatedAtUtc ?? null,
      adjudicator: label.adjudicator ?? null,
    };
  }
  function answerStateFor(value, mode) {
    if (value === 'ABSTAIN' || value === 'UNDECIDED') return { status: 'ABSTAINED', value: null };
    if (mode === 'ANALYSIS') return { status: 'NOT_APPLICABLE', value: null };
    return { status: 'ANSWERED', value };
  }
  function batchAnswersFor(draft, card, missing) {
    const submittedAtUtc = nowIso();
    const selected = (draft.selectedMethods || []).filter((k) => draft.charts[k]);
    const condition = conditionFor(selected);
    if (missing) {
      return [{
        answerId: newId('ANS'), cardId: card.cardId, caseId: card.caseId, method: card.method,
        respondentType: 'HUMAN', attemptType: draft.attemptType === 'REVIEW' ? 'REVIEW' : 'FIRST',
        status: 'NEEDS_INPUT', value: null, submittedAtUtc, sealedAtUtc: submittedAtUtc,
        hintAssisted: !!draft.hintUsed, condition, labelSnapshot: labelSnapshotOfCard(card),
      }];
    }
    const out = [];
    for (const key of selected) {
      const src = sourceCardFor(draft, key, card);
      const saved = (draft.methodJudgments || []).find((x) => x.methodKey === key);
      const raw = saved?.judgment ?? draft.methodDraft?.[key] ?? '';
      const mapped = answerStateFor(raw, src.mode);
      const eventKey = eventKeyOf(src);
      const eventReveals = eventKey ? revealsForEvent(eventKey) : [];
      const crossCardReveal = eventReveals.some((r) => r.cardId !== src.cardId);
      const caseExposed = caseRevealRecords(src).length > 0;
      // 跨卡揭示：按 FIRST 提交，交给评分器判为已揭晓复盘；同卡重答/同案已揭晓：按 REVIEW 提交。
      const suppliedAttempt = draft.knownCase || caseExposed ? 'REVIEW' : (crossCardReveal ? 'FIRST' : (draft.attemptType === 'REVIEW' ? 'REVIEW' : 'FIRST'));
      out.push({
        answerId: newId('ANS'), cardId: src.cardId, caseId: src.caseId, method: methodCodeFor(key, src),
        respondentType: 'HUMAN', attemptType: suppliedAttempt, status: mapped.status, value: mapped.value,
        submittedAtUtc, sealedAtUtc: submittedAtUtc, hintAssisted: !!draft.hintUsed,
        hintUsed: !!draft.hintUsed, condition, labelSnapshot: labelSnapshotOfCard(src),
        target: JSON.parse(JSON.stringify(src.target || {})), deadlineUtc: eventDeadlineOf(src), knownAtCutoff: [...(src.knownAtCutoff || [])],
        cast: {castAtUtc:draft.charts[key]?.input?.instantUtc || null, timezone:draft.charts[key]?.input?.timezone || null, castSource:methodDef(key)?.provenance || key, timeSource:/^CURRENT_/.test(key)?'CURRENT_USER_CAST':'PACK_INPUT', historicalCastAtUtc:/^CURRENT_/.test(key)?null:(draft.charts[key]?.input?.instantUtc || null)},
      });
    }
    return out;
  }
  let sealingOriginal=false;
  const revealingOriginals=new Set();
  const revealFailures=new Map();
  const pendingAnswer=r=>bankRevealState(r)==='PENDING';
  const unavailableResult=r=>['PENDING','INVALID'].includes(bankRevealState(r));
  const answerSource=ctx.answerSource||WORKBUDDY_ANSWER_SOURCE;

  function captureSealedEntry(card,live,{recordId,at,batch=null,missing=false}) {
    const draft=structuredClone(live);
    const selected=draft.selectedMethods||[],saved=savedMethodsFor(draft,selected);
    if(!missing&&(!selected.length||saved.length!==selected.length))throw Error('先保存当前各盘的判断和依据');
    if(!missing&&selected.length>1&&!validSynthesis(draft,selected))throw Error('盘面或各法判断已变，请重新保存合参');
    if(batch&&isTechEquityCard(card)&&selected.length!==1)throw Error('整案练习每题保留一门方法');
    const raw=selected.length===1?saved[0]?.judgment:draft.synthesis?.value;
    if(selected.length<=1&&card.mode!=='ANALYSIS')draft.synthesis=null;
    const status=missing?'NEEDS_INPUT':card.mode==='ANALYSIS'?'NOT_APPLICABLE':raw==='ABSTAIN'||raw==='UNDECIDED'?'ABSTAINED':'ANSWERED';
    const value=status==='ANSWERED'?raw:null;
    if(status==='ANSWERED'&&!value)throw Error('请先保存结论');
    for(const key of selected)ensureQimenRuleBinding(draft,card,key);
    const answers=batchAnswersFor(draft,card,missing).map(a=>({...a,submittedAtUtc:at,sealedAtUtc:at,
      ...(batch?{attemptType:draft.attemptType}:{}),labelSnapshot:null}));
    const eventKey=eventKeyOf(card);
    const reveals=!batch&&eventKey?revealsForEvent(eventKey):[];
    const fusionAttempts=!missing&&selected.length>1&&eventKey&&draft.synthesis?.value?[{
      fusionId:newId('FUSION'),eventKey,respondentType:'HUMAN',methods:selected.map(k=>methodDef(k)?.school||k),
      cardIds:answers.map(a=>a.cardId),value:draft.synthesis.value,
      status:raw==='UNDECIDED'?'UNDECIDED':raw==='ABSTAIN'?'ABSTAINED':'ANSWERED',
      attemptType:draft.attemptType==='REVIEW'?'REVIEW':'FIRST',submittedAtUtc:at,sealedAtUtc:at,
      hintAssisted:!!draft.hintUsed,condition:conditionFor(selected),labelSnapshot:null,
      postReveal:reveals.length>0||!!batch&&draft.attemptType==='REVIEW',
      exposureReason:reveals.length?'SAME_EVENT_OUTCOME_REVEALED':batch&&draft.attemptType==='REVIEW'?'CASE_BATCH_REVIEW':null,
      exposedByCardId:reveals.at(-1)?.cardId??null,exposedAtUtc:reveals.at(-1)?.revealedAtUtc??null,
    }]:[];
    const primary=answers.find(a=>eventKeyOf(packCard(a.cardId))===eventKey);
    const eventPrimaries=eventKey?(fusionAttempts.length?[{eventKey,kind:'FUSION',fusionId:fusionAttempts[0].fusionId}]:
      primary?[{eventKey,kind:'METHOD',answerId:primary.answerId}]:[]):[];
    const record=buildRecord(card,draft,status,value,{state:'PENDING_REVEAL'});
    Object.assign(record,{recordId,submittedAtUtc:at,labelAtReveal:null,outcomeEvidence:null,referenceAtReveal:null,explanation:null,revision:null,
      answerReveal:{state:'PENDING'},
      sealedBatch:{sessionMode:'SEALED_BATCH',...(batch?{batchId:batch.batchId,revealId:batch.caseId+':'+batch.batchId}:{}),
        sealedAtUtc:at,answers,reveals,fusionAttempts,eventPrimaries},
      ...(batch?{caseBatchId:batch.batchId,caseBatchOrder:card.cardId}:{})});
    return record;
  }
  function sealRecords(entries,batch=null,batchFields=null){
    const s=ensureState();
    const result=commitState(s,persistOrWarn,()=>{
      for(const {record,draft,draftSnapshot} of entries){
        if(s.bankDrafts[draft.cardId]!==draft||draft.submittedRecordId||
            JSON.stringify(draft)!==draftSnapshot)throw Error('题目草稿已变化，请回原题核对');
        s.bankSeq=Number(s.bankSeq)+1;
        s.bankRecords.push(record);
        Object.assign(draft,{step:4,recordId:record.recordId,submittedRecordId:record.recordId,
          ...(batch?{batchSealedAtUtc:record.submittedAtUtc}:{})});
      }
      if(batch)Object.assign(batch,batchFields);
    });
    if(!result.ok){activeDraft=null;throw Error(result.error);}
    countUsage('seal_original');
  }
  function packMatchesRecord(pack,r){
    return !!pack&&pack.packId===r.pack?.packId&&pack.version===r.pack?.version&&
      (!r.pack?.revision||r.pack.revision===pack.revision)&&(!r.pack?.manifestSha256||r.pack.manifestSha256===pack.manifestSha256);
  }
  async function revealPending(recordId,{loadPack=false}={}){
    const s=ensureState(),first=recordById(recordId);
    if(!pendingAnswer(first))return;
    const route=ctx.getRoute?.();
    const preferred=route?.name==='casebatchreveal'?caseBatchById(route.batchId):null;
    const link=linkedCaseBatch(first,preferred),group=link?.batch;
    const all=first.caseBatchId?link?.rows:[first];
    if(!all?.includes(first)||all.some(r=>bankRevealState(r)==='INVALID')){
      toast('请先恢复本案的完整原断，再继续揭晓。');return;
    }
    if(first.importedAsDuplicate&&!group)return;
    const rows=all.filter(pendingAnswer);
    const token=group?.batchId||recordId;
    if(revealingOriginals.has(token))return;
    revealingOriginals.add(token);
    revealFailures.delete(token);
    const routeBefore=ctx.getRoute?.();
    try{
      if(loadPack&&!packMatchesRecord(B.pack,first)){
        if(!first.pack?.version)throw Error('找不到原题包');
        choosePack(first.pack.version);
        await init(true);
      }
      const pack=B.pack;
      if(B.status!=='ready'||rows.some(r=>!packMatchesRecord(pack,r)))throw Error('原题包暂不可用，保留原断待揭晓');
      const needed=new Set(rows.filter(r=>r.answerStatus!=='NEEDS_INPUT').flatMap(r=>[r.cardId,...r.sealedBatch.answers.map(a=>a.cardId)]));
      const cardById=new Map(pack.cardById);
      if(answerSource)await Promise.all([...needed].map(async id=>{
        const card=pack.cardById.get(id);if(!card)throw Error('原题不在原题包');
        cardById.set(id,await answerSource(pack.version,structuredClone(card)));
      }));
      const revealedAtUtc=nowIso();
      const prepared=[];
      for(const r of rows){
        const card=cardById.get(r.cardId);if(!card)throw Error('原题不在原题包');
        const missing=r.answerStatus==='NEEDS_INPUT';
        const old=r.sealedBatch;
        const answers=old.answers.map(a=>({...a,labelSnapshot:missing?null:labelSnapshotOfCard(cardById.get(a.cardId))}));
        const fusionAttempts=old.fusionAttempts.map(f=>({...f,labelSnapshot:labelSnapshotOfCard(card)}));
        const score=missing?{engine:'stored-judgment',state:'MISSING_INPUT',computedAtUtc:revealedAtUtc}:
          await scoreBatch(card,answers,old.reveals,fusionAttempts,`BANK:${r.recordId}:${r.submittedAtUtc}`,old.eventPrimaries,pack,cardById);
        if(score.state==='ERROR')throw Error('评分暂不可用，保留原断待揭晓');
        const exposure=(score.exposure||[]).find(x=>x.cardId===r.cardId)||null;
        const effective=score.effectiveAttemptType||answers[0]?.attemptType||r.attemptType;
        const fields={score,sealedBatch:{...old,answers,fusionAttempts},
          labelAtReveal:missing?null:structuredClone(card.label||{}),outcomeEvidence:missing?null:structuredClone(card.outcomeEvidence||null),
          referenceAtReveal:missing?null:structuredClone(card.reference||null),explanation:missing?null:card.explanation||null,
          revision:missing?null:computeRevision(card,packCase(r.caseId)),
          attemptType:effective==='REVIEW'||r.attemptType==='REVIEW'?'REVIEW':'FIRST',
          postReveal:effective==='REVIEW'||r.postReveal||!!exposure?.postReveal,exposure,
          exposureReason:exposure?.reason||null,exposedByCardId:exposure?.exposedByCardId||null};
        fields.answerReveal=await sealBankReveal({...r,...fields},revealedAtUtc);
        prepared.push({r,fields});
      }
      if(B.pack!==pack||ensureState()!==s||rows.some(r=>recordById(r.recordId)!==r||!pendingAnswer(r))||
          (group&&caseBatchById(group.batchId)!==group))throw Error('案卷或题包已切换，请回原断重试');
      const saved=commitState(s,persistOrWarn,()=>{
        const seen=new Set();
        for(const {r,fields} of prepared){
          Object.assign(r,fields);
          if(r.answerStatus==='NEEDS_INPUT')continue;
          for(const a of r.sealedBatch.answers){
            const card=cardById.get(a.cardId),ev=eventKeyOf(card);
            if(!ev||seen.has(ev))continue;
            seen.add(ev);
            s.bankReveals.push({eventKey:ev,cardId:a.cardId,revealedAtUtc,labelValue:card.label?.value??null,
              origin:group?'CASE_BATCH':'EXPLICIT',recordId:r.recordId,packId:pack.packId,packVersion:pack.version});
          }
        }
        if(group)Object.assign(group,{recordIds:all.map(row=>row.recordId),revealAtUtc:revealedAtUtc});
      });
      if(!saved.ok)throw Error(saved.error);
      if(answerSource)for(const id of needed)Object.assign(pack.cardById.get(id),cardById.get(id));
      if(prepared.some(x=>x.r.answerStatus!=='NEEDS_INPUT'))countUsage('reveal_result');
    }catch(error){
      const msg=error?.message==='CLOUD_RATE_LIMITED'?'答案暂时限流，稍后可重试。':
        /^CLOUD_/.test(error?.message||'')?'暂未取回答案，请稍后重试。':error?.message||'揭晓未完成，请重试。';
      revealFailures.set(token,msg);
      if(ctx.getRoute?.()===routeBefore)toast(msg+' 原断已封存。');
    }finally{
      revealingOriginals.delete(token);
      if(ctx.getRoute?.()===routeBefore)rerender();
    }
  }
  function pendingOriginalHTML(record,group=null){
    const link=linkedCaseBatch(record,group),savedGroup=link?.batch;
    const complete=!!link&&!link.rows.some(r=>bankRevealState(r)==='INVALID');
    const token=savedGroup?.batchId||record.recordId,busy=revealingOriginals.has(token);
    return `<section class="card" data-answer-pending><h2>原断已封存 · 待揭晓</h2>
      <p class="desc" role="status">${esc(busy?'正在取回答案。可以离开，稍后从卦例本继续。':revealFailures.get(token)||'原断已保存在本机，可在这里继续揭晓。')}</p>
      ${group?`<p>本案已一次封存 ${group.recordIds.length} 问。</p>`:`<p class="qtext">${esc(record.questionSnapshot?.practiceQuestion||'')}</p><p>你的判断：${esc(answerDisplay(record))}</p>${(record.methodJudgments||[]).filter(m=>!m.postReveal).map(m=>`<p class="small">${esc(m.methodName)} · ${esc(m.basis)}</p>`).join('')}`}
      ${record.importedAsDuplicate?'<p class="small muted">此导入副本保留原断，不另计成绩。</p>':''}
      ${record.caseBatchId&&!complete?'<p class="small muted">请从完整案卷备份恢复本案后再揭晓。</p>':
        savedGroup&&!group?`<button type="button" class="act primary" data-ui-click="go({name:'casebatchreveal',batchId:'${esc(savedGroup.batchId)}'})">查看整案</button>`:
        (!record.importedAsDuplicate||group)?`<button type="button" class="act primary" ${busy?'disabled':''} data-ui-click="bankAction('revealPending','${esc(record.recordId)}')">${busy?'正在揭晓…':'继续揭晓'}</button>`:''}
      <button type="button" class="act ghost" data-ui-click="go({name:'cases'})">回卦例本</button></section>`;
  }
  async function submit(draft,missing,singleKey=null){
    if(sealingOriginal||draft.submittedRecordId)return;
    applyIntroExposure(draft);
    sealingOriginal=true;
    const routeBefore=ctx.getRoute?.();
    let record;
    try{
      const card=packCard(draft.cardId),pack=B.pack,s=ensureState();if(!card)return;
      if(singleKey){
        if(!await saveMethod(draft,singleKey))return;
        draft.synthesisDraft=card.mode==='ANALYSIS'?'ANALYSIS':draft.methodJudgments.find(x=>x.methodKey===singleKey)?.judgment||'';
      }
      if(!missing&&!await saveSynthesis(draft)){rerender();return;}
      const seq=Number(s.bankSeq)||0;
      const draftSnapshot=JSON.stringify(draft);
      record=captureSealedEntry(card,draft,{recordId:'BR-'+String(seq+1).padStart(4,'0'),at:nowIso(),missing});
      Object.assign(record,await sealBankOriginal(record));
      if(B.pack!==pack||ensureState()!==s||Number(s.bankSeq)!==seq)throw Error('题包或案卷已变化，请重试');
      sealRecords([{record,draft,draftSnapshot}]);
    }catch(error){toast('原断未封存：'+error.message);rerender();return;}
    finally{sealingOriginal=false;}
    const revealing=revealPending(record.recordId);
    if(ctx.getRoute?.()===routeBefore){rerender();window.scrollTo(0,0);}
    await revealing;
  }

  async function saveBatchCard(draft, key) {
    const card = packCard(draft?.cardId);
    const batch = caseBatchById(draft?.caseBatchId);
    if (!card || !batch) { toast('本案批次不存在'); return false; }
    if (batch.status === 'SEALED') { toast('本案已封存'); return false; }
    captureInputs(draft);
    const selected = (draft.selectedMethods || []).filter((k) => draft.charts[k]);
    if (!selected.length) { toast('先选一门方法并生成盘面'); return false; }
    if (isTechEquityCard(card) && selected.length !== 1) { toast('整案练习每题选择一门方法'); return false; }
    if (selected.length > 1) {
      const ok = await saveSynthesis(draft);
      if (!ok) return false;
    } else {
      const methodKey = selected.includes(key) ? key : selected[0];
      const ok = await saveMethod(draft, methodKey);
      if (!ok) return false;
      if (card.mode === 'ANALYSIS') {
        const saved = (draft.methodJudgments || []).find((x) => x.methodKey === methodKey);
        draft.synthesis = { value: 'ANALYSIS', rationale: '', analysisText: String(saved?.basis || '').trim(), savedAtUtc: nowIso() };
      }
    }
    draft.caseBatchId = batch.batchId;
    const priorSaved = draft.batchSavedAtUtc || null;
    const priorUpdated = batch.updatedAtUtc;
    draft.batchSavedAtUtc = nowIso();
    batch.updatedAtUtc = nowIso();
    const ok = persistOrWarn();
    if (!ok) { draft.batchSavedAtUtc = priorSaved; batch.updatedAtUtc = priorUpdated; draft.unsaved = true; toast('保存失败：本题未写入本机'); return false; }
    draft.unsaved = false;
    toast('已保存本题；回本案继续');
    go({ name: 'casebatch', caseId: batch.caseId });
    return true;
  }
  async function sealCaseBatchById(batchId) {
    const batch=caseBatchById(batchId),pack=B.pack,s=ensureState();
    if(!batch||batch.status==='SEALED'||sealingOriginal)return;
    const routeBefore=ctx.getRoute?.();
    sealingOriginal=true;
    let entries;
    try{
      const cards=caseBatchCards(batch);
      if(!cards.length)throw Error('没有勾选要断的题');
      const knownCase=hasIntroExposure(s,batch.caseId)||!!batch.knownCase||cards.some(c=>s.bankDrafts[c.cardId]?.knownCase);
      const prior=casePriorRecords(batch.caseId),attemptType=knownCase||batch.attemptType==='REVIEW'||prior.length?'REVIEW':'FIRST';
      const at=nowIso(),seq=Number(s.bankSeq)||0,batchSnapshot=JSON.stringify(batch);
      entries=cards.map((card,i)=>{
        const draft=s.bankDrafts[card.cardId];
        if(!caseBatchSaved(batch,draft))throw Error(`还有未保存的题：${targetName(card.targetType)}`);
        const snapshot={...draft,knownCase,attemptType,postReveal:attemptType==='REVIEW',
          priorRecordIds:attemptType==='REVIEW'?prior.map(r=>r.recordId):[],
          priorEventCards:attemptType==='REVIEW'?[...new Set(prior.map(r=>r.cardId))]:[]};
        return {draft,draftSnapshot:JSON.stringify(draft),record:captureSealedEntry(card,snapshot,{recordId:'BR-'+String(seq+i+1).padStart(4,'0'),at,batch})};
      });
      await Promise.all(entries.map(async e=>Object.assign(e.record,await sealBankOriginal(e.record))));
      if(B.pack!==pack||ensureState()!==s||Number(s.bankSeq)!==seq||caseBatchById(batchId)!==batch||JSON.stringify(batch)!==batchSnapshot)throw Error('题包或案卷已变化，请重试');
      sealRecords(entries,batch,{status:'SEALED',sealedAtUtc:at,recordIds:entries.map(x=>x.record.recordId),
        revealId:batch.caseId+':'+batchId,revealAtUtc:null,attemptType,sealing:false,
        unselectedCardIds:pack.cards.filter(c=>c.caseId===batch.caseId&&!batch.selectedCardIds.includes(c.cardId)).map(c=>c.cardId),
        unselectedDisposition:'NOT_RUN',contract:pack.sealingContract?{schemaVersion:pack.sealingContract.schemaVersion,packVersion:pack.version}:null});
    }catch(error){toast('封存失败：'+error.message);rerender();return;}
    finally{sealingOriginal=false;}
    if(ctx.getRoute?.()===routeBefore)go({name:'casebatchreveal',batchId});
    await revealPending(entries[0].record.recordId);
  }

  function canPractice(card) {
    return !card.__fixture && !card.__optionLabelMismatch && !cardInputMissing(card) &&
      availableMethods(card).length > 0;
  }
  function relatedReviewCard(record, tags) {
    if (B.status !== 'ready' || isFixturePack() || !B.pack || record.pack?.packId !== B.pack.packId || !tags.length) return null;
    const s = ensureState();
    const previous = packCard(record.cardId);
    const question = record.questionSnapshot || {};
    const domain = question.domain || packCase(record.caseId)?.domain || previous?.domain;
    const seenCases = new Set([record.caseId]);
    const seenEvents = new Set();
    const seenRefs = new Set();
    const seenQuestions = new Set();
    const remember = row => {
      const card = packCard(row.cardId);
      seenCases.add(row.caseId || row.questionSnapshot?.caseId || card?.caseId);
      seenEvents.add(practiceEventKey(row) || eventKeyOf(card));
      seenRefs.add(row.eventRef || row.questionSnapshot?.eventRef || card?.eventRef);
      seenQuestions.add(row.questionKey || (card && questionKey(card)));
    };
    for (const row of [...records(), ...s.bankReveals, ...Object.values(s.bankDrafts)]) {
      if (row) remember(row);
    }
    for (const batch of caseBatchList()) {
      if (batch?.packId === B.pack.packId && batch.selectedCardIds?.length) seenCases.add(batch.caseId);
    }
    const preferred = new Set((record.methodJudgments || []).filter(m => !m.postReveal && m.school).map(m => m.school));
    if (!preferred.size && previous) {
      for (const method of availableMethods(previous)) preferred.add(method.school);
    }
    const priorLesson = drillLesson(record.cardId, record.pack?.version);
    let best = null;
    for (const card of B.pack.cards) {
      const eventKey = eventKeyOf(card);
      if (seenCases.has(card.caseId) || (eventKey && seenEvents.has(eventKey)) ||
          (card.eventRef && seenRefs.has(card.eventRef)) || seenQuestions.has(questionKey(card)) || !canPractice(card)) continue;
      if ((packCase(card.caseId)?.domain || card.domain) !== domain ||
          !availableMethods(card).some(m => preferred.has(m.school))) continue;
      const target = String(card.targetType || '');
      const rule = card.mode === 'RULE_APPLICATION';
      const byTag = {
        frame: card.mode === 'ANALYSIS',
        chart: rule,
        use: rule && /ROLE|USE|PALACE|STEM/.test(target),
        strength: rule && /GATE|STRENGTH|STAR|MUTAGEN/.test(target),
        timing: ['TIMING_WINDOW','EVENT_TIMING','INVESTMENT_TIMING'].includes(target),
        fusion: tags.includes('fusion') && card.mode === 'BINARY' && siblingMethodCandidates(card).length > 0,
      };
      const lesson = drillLesson(card.cardId, B.pack.version);
      for (const tag of tags) {
        const taught = lesson?.skills.includes(tag);
        if (!taught && !byTag[tag]) continue;
        const score = (taught ? 6 : 0) +
          (lesson?.skills.includes('wealth') && priorLesson?.skills.includes('wealth') ? 3 : 0) +
          (card.targetType === question.targetType ? 2 : 0) + (card.mode === question.mode ? 1 : 0);
        if (!best || score > best.score) best = {card, tag, score};
      }
    }
    return best;
  }
  function sameCaseReviewCard(record) {
    if (B.status !== 'ready' || record.pack?.packId !== B.pack?.packId) return null;
    const drafts = ensureState().bankDrafts;
    const submitted = new Set(records().map(row => row.cardId));
    const reserved = caseBatchCurrent(record.caseId);
    const pending = new Set(reserved?.status === 'OPEN' ? reserved.selectedCardIds : []);
    return B.pack.cards.find(card => {
      if (card.caseId !== record.caseId || submitted.has(card.cardId) || pending.has(card.cardId) || !canPractice(card)) return false;
      const draft = drafts[card.cardId];
      return !draft || draft.submittedRecordId ||
        (!draft.caseBatchId && draft.packVersion === B.pack.version && draft.packId === B.pack.packId);
    }) || null;
  }
  const noLearningMatch = '当前题包没有未见过的同技能案例。';
  function reviewHTML(record) {
    const due = record.review?.dueAtUtc || addDaysIso(3);
    const tags = distinctReviewTags(record.review?.tags);
    const savedNoMatch = B.status === 'ready' && tags.length && !relatedReviewCard(record, tags);
    const target = record.questionSnapshot?.targetType;
    const label = targetName(target);
    const defaultTopic = label === target || label === '—' ? '' : label;
    const savedTopic = record.review?.topic;
    const topic = savedTopic && savedTopic !== target ? savedTopic : defaultTopic;
    const id = esc(record.recordId);
    return `<div class="card" data-practice-review="${id}">
      <div class="spread"><h2>复盘与下次练习</h2>${reviewCompleted(record)?`<span class="chip green">已复习</span>`:`<span class="chip orange">${isDue(record)?'复习到期':'待复习'}</span>`}</div>
      <label class="f" for="bank-due-${id}">到期复习日</label>
      <input type="date" id="bank-due-${id}" name="practice-review-due" value="${esc(dateInput(due))}">
      <label class="f" for="bank-review-topic-${id}">主题</label>
      <input type="text" id="bank-review-topic-${id}" name="practice-review-topic" value="${esc(topic)}">
      <fieldset class="practice-review-tags"><legend>错因或想再练的步骤</legend>
        ${Object.entries(REVIEW_TAGS).map(([k,v])=>`<label><input type="checkbox" name="practice-review-tag" value="${k}" ${tags.includes(k)?'checked':''}><span>${v}</span></label>`).join('')}
      </fieldset>
      <label class="f" for="bank-review-note-${id}">复盘笔记</label>
      <textarea id="bank-review-note-${id}" name="practice-review-note" data-review-record="${id}" placeholder="哪一步有分歧？你会怎样复查？">${esc(record.review?.note || '')}</textarea>
      <div class="row" style="flex-wrap:wrap">
        <button type="button" class="act primary" data-ui-click="bankAction('saveReviewNext','${id}')">保存并练同技能新案</button>
        <button type="button" class="act ghost" data-ui-click="bankAction('saveReview','${id}')">仅保存复盘</button>
        <button type="button" class="act ghost" data-ui-click="bankAction('markReviewed','${id}')">标记已复习</button>
      </div>
      <div class="small muted" role="status" data-review-feedback>${savedNoMatch ? noLearningMatch : ''}</div>
    </div>`;
  }
  function postRevealHTML(record) {
    return `<details class="card audit">
      <summary>已看答案后：补记一法（标为复盘，不改原评分）</summary>
      <div class="body" style="padding:12px">
        <div class="small muted">新增方法或改断属于复盘，不混入首次独立作答。</div>
        <label class="f">方法</label>
        <select id="post-method">${METHOD_DEFS.map((m) => `<option value="${m.key}">${m.name}</option>`).join('')}</select>
        <label class="f">判断</label>
        <input type="text" id="post-value" placeholder="YES / NO / 选项 / 未定">
        <label class="f">依据</label>
        <textarea id="post-note" placeholder="看完结局后，哪一步改变了你的判断？"></textarea>
        <button class="act ghost" data-ui-click="bankAction('postReveal','${esc(record.recordId)}')">保存复盘补记</button>
      </div>
    </details>`;
  }
  function answerDisplay(record) {
    if (record.answerStatus === 'ABSTAINED') return '弃权';
    if (record.answerStatus === 'NEEDS_INPUT') return '缺资料';
    if (record.answerStatus === 'NOT_APPLICABLE') return isTechRecord(record) ? '择时复盘完成' : '分析完成';
    return valueLabel(record.value, record.questionSnapshot || {});
  }
  function divergenceText(record) {
    if(recordScoringIssue(record))return recordScoringIssue(record)+'。原断及揭晓记录已保留。';
    const score = record.score || {};
    const label = record.labelAtReveal || {};
    const methods = record.methodJudgments || [];
    const reviewAttempt = record.knownCase || record.attemptType === 'REVIEW';
    const originalMethods = methods.filter((m) => !m.postReveal);
    const basisMethods = originalMethods;
    const postCount = methods.length - originalMethods.length;
    const matched = basisMethods.filter((m) => !['ABSTAIN', 'UNDECIDED', 'ANALYSIS'].includes(m.judgment) && label.status === 'RESOLVED' && label.value && m.judgment === label.value);
    const names = matched.map((m) => m.methodName).join('、');
    const postNote = postCount ? ` 另有 ${postCount} 条复盘补记，不计入原判断。` : '';
    const prefix = reviewAttempt ? '本次复盘作答' : '本卡';
    const state = displayVerdictState(record);
    if (state === 'ERROR') return `评分未完成（${score.integrity?.errors?.[0]?.code || score.error || '未知'}）。不显示对错；记录保留，待题包修复后复验。`;
    if (state === 'CORRECT') return `${prefix}与结果一致。${basisMethods.length > 1 ? `${basisMethods.length} 法中 ${matched.length} 法与结局一致。` : ''}${postNote}`;
    if (state === 'WRONG') {
      if (record.questionSnapshot?.mode === 'RULE_APPLICATION') {
        const blockers = record.referenceAtReveal?.blockers || [];
        return `分歧在角色/条款判读：单法与合参选了「${valueLabel(record.value, record.questionSnapshot || {})}」，题库为「${valueLabel(label.value, record.questionSnapshot || {})}」。${blockers.length ? `阻断项：${blockers.join('；')}` : (label.reason || '')}`;
      }
      if (matched.length) return `分歧在合参取舍：${names} 已断对，但最终采纳「${valueLabel(record.value, record.questionSnapshot || {})}」。题库依据：${label.reason || '—'}。${postNote}`;
      const domain = record.questionSnapshot?.domain;
      const check = {
        DEBT: '核对期限内实际到账、本息范围及是否误把判决金额算作回款。',
        PERSON: '核对所问事件、所断年份和采用的运限。',
        EQUITY: '核对标的、观察窗和价格或终局口径。',
        TECH_EQUITY: '核对判断时点、企业终局和实际回款的不同条件。',
        PREDICTION_MARKET: '核对合约结算条款、观察期限和认定来源。',
      }[domain] || '对照原断与结果，复查题意、所取依据及应期。';
      return `${basisMethods.length > 1 ? '各法原断' : '本法原断'}与结果不一致。${label.reason ? '结果依据：'+label.reason+'。' : ''}${check}${postNote}`;
    }
    if (state === 'ABSTAINED') return `本次弃权，保留在已决分母，不记错。弃权理由：${record.synthesis?.rationale || '—'}`;
    if (state === 'MISSING_INPUT') return '本次按缺资料记录，保留在总账本，不进已决准确率。补到输入后可再练一次。';
    if (state === 'NOT_APPLICABLE') return isTechRecord(record)
      ? `择时复盘不计对错。${record.referenceAtReveal?.note || '回看判断日前的公开资料，比较当时的介入判断与后来事实。'}`
      : `辨析题不计对错。参考推演：${record.referenceAtReveal?.answer || '—'} — ${record.referenceAtReveal?.reason || '—'}`;
    if (state === 'UNRESOLVED') return isTechPaymentPending(record)
      ? `本题实际回款待核，不判对错；记录保留在总账本，不进已完成判断的准确率。${label.reason || ''}`
      : `题库未判定这张卡（${label.reason || score.reason || 'LABEL_NOT_RESOLVED'}），不能据此判对错；记录保留在总账本，不进已决准确率。`;
    return '记录已保存。';
  }
  function verdictHTML(record) {
    const state = displayVerdictState(record);
    const q = record.questionSnapshot || {};
    const judgment = !!(q.judgmentOnly || q.targetType === 'PERSON_PUBLIC_EVENT_OCCURRENCE');
    const reading = q.mode === 'RULE_APPLICATION' && !judgment;
    const tech = isTechRecord(record);
    const kind = tech ? '股权投资判断' : judgment ? '事件判断' : reading ? '读盘' : '断事';
    const cls = state === 'CORRECT' ? 'good' : state === 'WRONG' ? 'bad' : state === 'ERROR' ? 'bad' : 'neutral';
    let label = '已记录';
    if (state === 'CORRECT') label = judgment ? '事件判断命中' : reading ? '读盘一致' : '断对了';
    else if (state === 'WRONG') label = judgment ? '事件判断未命中' : reading ? '读盘不一致' : '断错了';
    else if (state === 'ABSTAINED') label = '弃权（保留在分母）';
    else if (state === 'UNRESOLVED') label = isTechPaymentPending(record) ? '回款待核（不判对错）' : '结局未决（不判对错）';
    else if (state === 'NOT_APPLICABLE') label = tech ? '择时复盘（不计对错）' : '辨析题（不计对错）';
    else if (state === 'MISSING_INPUT') label = '缺资料（保留在总账本）';
    else if (state === 'ERROR') label = '评分未完成';
    else if(state==='NEEDS_REVIEW')label='旧记录 · 成绩待核';
    const analysisText = q.mode === 'ANALYSIS' ? (record.synthesis?.analysisText || record.methodJudgments?.[0]?.basis || '—') : null;
    const mineRaw = record.answerStatus === 'ABSTAINED' ? '弃权'
      : record.answerStatus === 'NEEDS_INPUT' ? '缺资料'
      : q.mode === 'ANALYSIS' ? analysisText
      : (record.value != null ? valueLabel(record.value, q) : '—');
    const mine = String(mineRaw).length > 60 ? `${String(mineRaw).slice(0, 60)}…` : mineRaw;
    const packed = record.score?.labelValue != null ? valueLabel(record.score.labelValue, q) : '—';
    const showLabelStatus = !((tech && q.mode === 'ANALYSIS') || isTechPaymentPending(record));
    return `<div class="verdict ${cls}">${esc(label)}</div>
      <div class="small muted">${esc(kind)} · 你的判断 ${esc(String(mine))} · 题包判定 ${esc(String(packed))}${showLabelStatus && record.score?.labelStatus ? ` · 标签：${esc(labelStatusText(record.score.labelStatus))}` : ''}</div>
      ${record.unsaved ? `<div class="verdict bad">保存失败：本条仅在本页内存，刷新会丢失，请立即导出。</div>` : ''}`;
  }
  function savedMethodNotes(record, method) {
    const chart = record.chartSnapshot?.[method.methodKey];
    const notes = Array.isArray(method.chartNotes) ? method.chartNotes : [];
    if (!notes.length) return '';
    return '<ul class="practice-board-notes" aria-label="盘上记注">'+notes.map((note, index) => {
      const label = esc(boardNoteLine(note));
      if (!chart?.hash || chart.hash !== note.chartHash) return '<li>'+label+'</li>';
      const action = 'bankAction("recordChartNote",'+JSON.stringify([record.recordId,method.methodKey,index])+')';
      return '<li><button type="button" class="paper-link" data-record-chart-note data-ui-click="'+esc(action)+'">'+label+' · 看原盘</button></li>';
    }).join('')+'</ul>';
  }
  function savedMethodDetails(record, method) {
    return (method.timing?'<p>应期 · '+esc(method.timing)+'</p>':'')+
      (method.conditions?'<p>保留条件 · '+esc(method.conditions)+'</p>':'')+savedMethodNotes(record,method);
  }
  function locateRecordNote([recordId, methodKey, index]) {
    const record = recordById(recordId);
    const chart = record?.chartSnapshot?.[methodKey];
    const note = record?.methodJudgments?.find(m => m.methodKey === methodKey)?.chartNotes?.[index];
    if (!chart?.hash || chart.hash !== note?.chartHash) return;
    const pane = [...document.querySelectorAll('[data-record-board]')].find(el =>
      el.dataset.recordBoard === methodKey && el.dataset.recordId === recordId);
    if (!pane) return;
    const refKey = 'record|'+recordId+'|'+methodKey;
    pane.closest('details').open = true;
    if (chart.kind === 'western') {
      if (typeof note.position==='string' && note.aspectKey && chartNoteChoices(chart,note.position).length) {
        ui.openRecordBoards=recordId;
        ui.wxPoint=null;
        westernViews.set(refKey,{layer:note.position.startsWith('N:')?'natal':'transit',open:true,selected:note.aspectKey});
      } else ui.wxPoint = {refKey, body:note.position};
    }
    pane.querySelector('.practice-board-content').innerHTML = chartHTML(chart, {
      refKey, layer:note.layer, focusPosition:note.position, candidates:record.qimenNotes?.candidates,
    });
    const marker = pane.querySelector('.zw-picked, .qm-picked, .wx-point-detail, [data-western-selected]') || pane;
    marker.scrollIntoView({block:'center'});
    marker.focus({preventScroll:true});
  }

  function fusionJourneyHTML(record, question, resultValue) {
    const methods=record.methodJudgments||[], fusion=record.synthesis;
    if(methods.length<2 || !fusion)return '';
    const pair=record.fusionComparison;
    const first=pair?.first;
    const other=methods.filter(m=>m.methodKey!==pair?.key);
    const diff=FUSION_DIFFERENCES[fusion.differenceKey];
    return `<details class="card audit practice-fusion-journey"><summary>改断经过</summary><div class="body">
      <ol><li><b>主法第一断</b><p>${first?esc(pair.school+' · '+valueLabel(first.value,question)):'沿用各法保存的原断'}</p>${first?.basis?'<p>'+esc(first.basis)+'</p>':''}</li>
      <li><b>新增依据</b>${fusion.newEvidence?'<p>'+esc(fusion.newEvidence)+'</p>':''}${other.map(m=>'<p>'+esc(m.methodName+' · '+m.basis)+'</p>').join('')}</li>
      <li><b>分歧所在</b><p>${esc(diff||FUSION_REASONS[fusion.reasonKey]||'见各法异同')}</p></li>
      <li><b>合参取舍</b><p>${esc(valueLabel(fusion.value,question))} · ${esc(fusion.rationale||'—')}</p></li>
      <li><b>验案结果</b><p>${esc(resultValue)}</p></li></ol>
      ${record.informationCutoffUtc?'<p class="small muted">资料切点 '+esc(fmtInstant(record.informationCutoffUtc))+'</p>':''}
      </div></details>`;
  }

  function revealBody(record, opts = {}) {
    if(pendingAnswer(record))return pendingOriginalHTML(record);
    if(bankRevealState(record)==='INVALID')return '<section class="card"><h2>揭晓待核</h2><p>本条揭晓资料不完整。请从原设备的备份恢复。</p><button class="act ghost" data-ui-click="go({name:\'cases\'})">回卦例本</button></section>';
    const card = packCard(record.cardId);
    const q = record.questionSnapshot || {};
    const label = record.labelAtReveal || card?.label || {};
    const evidence = record.outcomeEvidence || card?.outcomeEvidence || null;
    const reference = record.referenceAtReveal || card?.reference || null;
    const revision = record.revision || null;
    const methods = record.methodJudgments || [];
    const score = record.score || {};
    const charts = record.chartSnapshot || {};
    const chartKeys = Object.keys(charts);
    const methodLines = methods.length
      ? methods.map((m) => `<div class="small" style="margin-top:4px"><b>${esc(m.methodName)}</b>：${esc(valueLabel(m.judgment, q))}${m.basis ? `<div class="muted">${esc(m.basis)}</div>` : ''}${methods.length===1?savedMethodDetails(record,m):''}</div>`).join('')
      : `<div class="small" style="margin-top:4px">${esc(answerDisplay(record))}</div>`;
    const tech = isTechRecord(record);
    const techAnalysis = tech && q.mode === 'ANALYSIS';
    const ownLines = techAnalysis
      ? `<div class="small" style="margin-top:4px">${esc(record.synthesis?.analysisText || '—')}</div><div class="small muted">${methods.length ? `方法：${methods.map((m) => esc(m.methodName)).join('、')}` : ''}</div>${methods.length===1?savedMethodDetails(record,methods[0]):''}`
      : methodLines;
    const resultValue = tech
      ? (label.status === 'RESOLVED' ? valueLabel(label.value, q) : (techAnalysis ? (evidence?.title || '择时复盘') : '回款待核'))
      : (label.status === 'RESOLVED' ? valueLabel(label.value, q) : (label.status === 'UNKNOWN' ? '题库未判定' : '未决'));
    const resultNote = label.status === 'RESOLVED' ? (label.reason || '') : (label.reason || score.reason || '');
    const compareCard = `<div class="card reveal-compare">
      <div class="reveal-col"><h3>你的判断</h3>${ownLines}${record.synthesis?.rationale ? `<div class="small muted" style="margin-top:4px">取舍：${esc(record.synthesis.rationale)}</div>` : ''}</div>
      <div class="reveal-col"><h3>${techAnalysis ? '后续事实' : '实际结果'}</h3><div class="small" style="margin-top:4px"><b>${esc(resultValue)}</b></div>${resultNote ? `<div class="small muted" style="margin-top:2px">${esc(resultNote)}</div>` : ''}${tech && !techAnalysis && evidence?.title ? `<div class="small" style="margin-top:2px">${esc(evidence.title)}${evidence.date ? ` · ${esc(evidence.date)}` : ''}</div>` : ''}${techAnalysis && evidence?.date ? `<div class="small muted" style="margin-top:2px">${esc(evidence.date)}</div>` : ''}${evidence?.quote ? `<blockquote class="bank-quote">${esc(evidence.quote.slice(0, 160))}${evidence.quote.length > 160 ? '…' : ''}</blockquote>` : ''}</div>
    </div>`;
    const methodTable = methods.length > 1 ? `<div class="card"><div class="spread"><h2>各法异同</h2><span class="chip">${methods.filter((m) => !['ABSTAIN', 'UNDECIDED', 'ANALYSIS'].includes(m.judgment)).length}/${methods.length} 有明确判断</span></div>
      <table class="wx-table"><thead><tr><th>方法</th><th>判断</th><th>依据</th><th>应期</th><th>保留条件</th></tr></thead><tbody>
      ${methods.map((m) => {
        const undecided = ['ABSTAIN', 'UNDECIDED', 'ANALYSIS'].includes(m.judgment);
        const match = undecided ? '未断' : (label.status === 'RESOLVED' && label.value ? (m.judgment === label.value ? '一致' : '不一致') : '不判');
        const basis = String(m.basis || '').replace(/\s+/g, ' ').trim();
        return `<tr><td>${esc(m.methodName)}<div class="small muted">${esc(match)}${m.postReveal ? ' · 复盘补记' : ''}</div></td><td>${esc(valueLabel(m.judgment, q))}</td><td>${esc(basis.length > 60 ? `${basis.slice(0, 60)}…` : basis || '—')}${savedMethodNotes(record,m)}</td><td>${esc(m.timing || '—')}</td><td>${esc(m.conditions || '—')}</td></tr>`;
      }).join('')}
      </tbody></table></div>` : '';
    const chartsDetails = chartKeys.length ? `<details class="audit card" ${ui.openRecordBoards===record.recordId?'open':''}><summary>盘面与资料</summary><div class="body">${chartKeys.map((k) => `<div class="reveal-chart" data-record-board="${esc(k)}" data-record-id="${esc(record.recordId)}"><div class="small muted">${esc(methodDef(k)?.school || '')} · ${esc(sourceShortLabel(methodDef(k)))}</div><div class="practice-board-content">${chartHTML(charts[k], { refKey: `record|${record.recordId}|${k}`, layer: 'natal', candidates: record.qimenNotes?.candidates })}</div></div>`).join('')}</div></details>` : '';
    return `${verdictHTML(record)}
    <div class="card">
      <div class="spread"><h2>${esc(targetName(q.targetType) || record.cardId)}</h2><span class="chip blue">${esc(modeTextFor(q.mode, record))}</span></div>
      <p class="qtext" style="margin-top:6px">${esc(q.practiceQuestion || card?.practiceQuestion || '—')}</p>
      <details class="audit"><summary>技术详情</summary><div class="body">caseId：${esc(record.caseId)}<br>cardId：${esc(record.cardId)}<br>题目修订：${esc(q.questionRevision || '—')}</div></details>
      ${record.fusionComparison?.first ? `<p class="small">主法第一断：${esc(record.fusionComparison.school)} · ${esc(valueLabel(record.fusionComparison.first.value,q))}</p>` : ''}
      <div class="small muted">作答：${esc(answerDisplay(record))} · ${record.attemptType === 'REVIEW' ? '复习' : '首次'}${record.hintUsed ? ' · 提示后' : ''} · ${esc(fmtWhen(record.submittedAtUtc))}</div>
      ${record.attemptType === 'REVIEW' && record.priorRecordIds?.length ? `<div class="note" style="margin-top:6px">${record.knownCase ? '关联记录' : '同题首答'}：${record.priorRecordIds.map((x) => esc(x)).join('、')}。本次为复盘作答，不覆盖首答记录与原评分。</div>` : ''}
      ${record.knownCase ? '<div class="note" style="margin-top:6px">已标记<b>已知此案</b>；本次为研习/复盘，不进入首次独立成绩。</div>' : ''}
      ${record.exposureReason ? `<div class="meta" style="margin-top:4px">曝光原因：${esc(record.exposureReason === 'SAME_EVENT_OUTCOME_REVEALED' ? '同事件已揭晓，本次按复盘计' : '同事件已揭晓')}${record.exposedByCardId ? `（由 ${esc(record.exposedByCardId)} 揭晓）` : ''}</div>` : (record.attemptType === 'REVIEW' && record.postReveal ? `<div class="meta" style="margin-top:4px">曝光原因：同事件已揭晓，本次按复盘计${record.priorRecordIds?.length ? `（由 ${esc(record.priorRecordIds[0])} 揭晓）` : ''}；按 priorRecordIds 补记元数据。</div>` : '')}
    </div>
    ${sourceDetails(q.questionProvenance, true)}
    ${terminalDetails(q.terminalTaxonomy)}
    ${compareCard}
    <section class="card review-next" data-review-next><h2>用这一案复盘</h2>
      <p class="desc">${q.mode==='RULE_APPLICATION'?'回到原盘核对本题所问的宫、星或盘面条件，再记下差异。':'先对照原题的成功条件与期限，再回盘核对你写下的依据。'}</p>
      <div class="row">${chartKeys.length?`<button type="button" class="paper-link" data-ui-click="bankAction('reviewBoard','${esc(record.recordId)}')">回看原盘</button>`:''}<button type="button" class="paper-link" data-ui-click="bankAction('reviewNoteFocus','${esc(record.recordId)}')">写下复盘</button></div>
      ${drillLesson(record.cardId,record.pack?.version)?`<details class="audit"><summary>本题研习</summary><div class="body">${drillLessonHTML(drillLesson(record.cardId,record.pack?.version),esc)}</div></details>`:''}
    </section>
    ${fusionJourneyHTML(record,q,resultValue)}
    ${methodTable}
    <div class="card">
      <div class="spread"><h2>${techAnalysis ? '后续事实与资料' : tech && label.status === 'UNKNOWN' ? '回款核对与资料' : q.mode === 'RULE_APPLICATION' ? '案例结局证据（参考）' : '结局与证据'}</h2><span class="chip ${label.status === 'RESOLVED' ? 'green' : 'purple'}">${esc(techAnalysis ? '择时复盘' : tech && label.status === 'UNKNOWN' ? '回款待核' : labelStatusText(label.status))}</span></div>
      ${label.status === 'RESOLVED' ? `<div class="meta" style="margin-top:6px">${q.mode === 'RULE_APPLICATION' ? '原法读数' : '判定'}：<b>${esc(valueLabel(label.value, q))}</b></div>${label.reason ? `<div class="small" style="margin-top:4px">${esc(label.reason)}</div>` : ''}` : `<div class="meta" style="margin-top:6px">${techAnalysis ? '复盘事项' : tech ? '回款核对' : '题库未判定'}：<b>${esc(techAnalysis ? (reference?.answer || '对照后续事实复查判断') : (label.reason || score.reason || '—'))}</b></div>${techAnalysis && reference?.reason ? `<div class="small" style="margin-top:4px">${esc(reference.reason)}</div>` : ''}${techAnalysis && reference?.note ? `<div class="small muted" style="margin-top:2px">${esc(reference.note)}</div>` : ''}`}
      ${label.sourceRef ? `<div class="small muted" style="margin-top:4px">来源：<a href="${esc(label.sourceRef)}" target="_blank" rel="noreferrer">${esc(sourceLink(label.sourceRef)?.title || '结局资料')}</a></div>` : ''}
      ${label.adjudicatedAtUtc ? `<div class="small muted">裁决：${esc(label.adjudicatedAtUtc)} · ${esc(label.adjudicator || '—')}</div>` : ''}
      ${evidence ? `<hr class="sep"><div class="small"><b>${esc(evidence.title || '结局证据')}</b>${evidence.date ? ` · ${esc(evidence.date)}` : ''}</div>
        ${evidence.quote ? `<blockquote class="bank-quote">${esc(evidence.quote)}</blockquote>` : ''}
        ${evidence.url ? `<div class="small"><a href="${esc(evidence.url)}" target="_blank" rel="noreferrer">${esc(sourceLink(evidence.url)?.title || '原始资料')}</a></div>` : ''}
        ${(evidence.sources || []).filter((u) => u && u !== evidence.url).map((u) => `<div class="small"><a href="${esc(u)}" target="_blank" rel="noreferrer">${esc(sourceLink(u)?.title || '补充资料')}</a></div>`).join('')}
        ${evidence.locator ? `<div class="small muted">位置：${esc(evidence.locator)}</div>` : ''}
        ${(evidence.observedReceiptAmount || evidence.outcomeDateBasis || evidence.amountFixedAtQuestionTime != null) ? `<div class="small muted">${evidence.observedReceiptAmount ? `金额：${esc(evidence.observedReceiptAmount)} · ` : ''}${evidence.outcomeDateBasis ? `日期口径：${esc(evidence.outcomeDateBasis)}` : ''}${evidence.amountFixedAtQuestionTime != null ? `${evidence.observedReceiptAmount || evidence.outcomeDateBasis ? ' · ' : ''}提问时点已固定金额：${evidence.amountFixedAtQuestionTime ? '是' : '否'}` : ''}</div>` : ''}
    </div>` : '<div class="small muted" style="margin-top:6px">题包未附独立结局证据。</div>'}
    ${revision && !tech ? `<div class="card">
      <div class="spread"><h2>修订关系</h2><span class="chip ${!revision.currentLabel ? 'purple' : revision.changed ? 'orange' : 'green'}">${!revision.currentLabel ? '本卡未判定' : revision.changed ? '标签有修订' : '与本卡一致'}</span></div>
      <div class="meta" style="margin-top:6px">旧标签：<b>${esc(revision.legacyLabel || '—')}</b> → 本卡标签：<b>${esc(revision.currentLabel || '未判定')}</b>${revision.revisedLabel && revision.revisedLabel !== revision.currentLabel ? `（修订表：${esc(revision.revisedLabel)}）` : ''}</div>
      ${!revision.currentLabel ? '<div class="small muted" style="margin-top:4px">本卡未决/辨析，旧标签只作历史对照，不判对错。</div>' : ''}
      ${revision.reason ? `<div class="small" style="margin-top:4px">修订依据：${esc(revision.reason)}</div>` : ''}
      ${revision.labelRevisionType ? `<div class="small muted" style="margin-top:2px">修订类型：${esc(revision.labelRevisionType)}</div>` : ''}
      <div class="small muted" style="margin-top:4px">旧记录与旧成绩保留；本卡按题包 ${esc(record.pack?.version || B.pack?.version || '')} 的标签评分，不覆盖历史记录。</div>
      ${revision.findings?.length ? `<details class="audit"><summary>审计发现（${revision.findings.length}）</summary><div class="body">${revision.findings.map((f) => `· ${esc(f)}`).join('<br>')}</div></details>` : ''}
    </div>` : ''}
    ${chartsDetails}
    <div class="card">
      <h2>${tech ? '本题说明' : '分歧解释'}</h2>
      <div class="note" style="margin-top:8px"><b>${tech ? '说明' : '分歧解释'}：</b>${esc(divergenceText(record))}</div>
      <details class="audit"><summary>各法保存明细</summary><div class="body">
      ${methods.length ? methods.map((m) => {
        const undecided = ['ABSTAIN', 'UNDECIDED', 'ANALYSIS'].includes(m.judgment);
        const match = undecided ? '未断' : (label.status === 'RESOLVED' && label.value ? (m.judgment === label.value ? '一致' : '不一致') : '不判');
        return `<div class="method-line"><div class="spread"><b>${esc(m.methodName)}</b><span class="chip ${match === '一致' ? 'green' : match === '不一致' ? 'red' : match === '未断' ? 'orange' : ''}">${match}</span></div><div class="small">判断：${esc(valueLabel(m.judgment, q))}${m.postReveal ? ' · 复盘补记' : record.attemptType === 'REVIEW' ? ' · 复盘作答' : ''}</div><div class="small muted">${esc(m.basis || '—')}</div><div class="small muted">${esc(m.provenance || '')}</div>${methodSourceHTML(m.methodSource||record.methodSources?.[m.methodKey],esc)}${m.chartHash ? `<details class="audit"><summary>技术详情</summary><div class="body">盘面哈希 ${esc(shortHash(m.chartHash))}</div></details>` : ''}</div>`;
      }).join('') : '<div class="desc">没有保存单法判断。</div>'}
      </div></details>
    </div>
    <details class="audit reveal-sources"><summary>来源、规则与技术材料</summary><div class="body">
    ${record.qimenNotes && ((record.qimenNotes.candidates || []).length || record.qimenNotes.support || record.qimenNotes.contradict || record.qimenNotes.timing || record.qimenNotes.symbol || record.qimenNotes.represents) ? `<div class="card"><h2>奇门依据与应期（已保存）</h2>
      <div class="small" style="margin-top:4px">取用符号：${esc(record.qimenNotes.symbol || '未记录')}</div>
      <div class="small" style="margin-top:4px">代表谁 / 什么：${esc(record.qimenNotes.represents || '未记录')}</div>
      <div class="small" style="margin-top:4px">用神候选：${esc((record.qimenNotes.candidates || []).map((g) => PALACE_NAMES[g] || g).join('、') || '未记录')}</div>
      <div class="small" style="margin-top:4px">支持条件：${esc(record.qimenNotes.support || '未记录')}</div>
      <div class="small" style="margin-top:4px">相悖条件：${esc(record.qimenNotes.contradict || '未记录')}</div>
      <div class="small" style="margin-top:4px">应期窗口：${esc(record.qimenNotes.timing || '未记录')}</div>
    </div>` : ''}
    ${ruleOutputsRevealHTML(record, card)}
    <div class="card">
      <h2>参考推演与出处</h2>
      ${reference ? `<div class="small" style="margin-top:6px">类型：${esc(reference.type || '—')}${reference.readingStatus ? ` · 读数状态：${esc(reference.readingStatus)}` : ''}${reference.answer ? ` · 参考：${esc(reference.answer)}` : ''}</div>
        ${reference.note ? `<div class="small muted" style="margin-top:4px">${esc(reference.note)}</div>` : ''}
        ${reference.reason ? `<div class="small" style="margin-top:4px">${esc(reference.reason)}</div>` : ''}
        ${reference.blockers?.length ? `<div class="small muted" style="margin-top:4px">阻断项：${reference.blockers.map(esc).join('；')}</div>` : ''}
        ${reference.clauses?.length ? `<div class="small muted" style="margin-top:4px">条款：${reference.clauses.map((c) => esc(typeof c === 'string' ? c : JSON.stringify(c))).join('；')}</div>` : ''}
        ${reference.source ? `<div class="small muted" style="margin-top:4px">出处：<a href="${esc(reference.source)}" target="_blank" rel="noreferrer">${esc(reference.source)}</a></div>` : ''}` : '<div class="desc">题包未附参考推演。</div>'}
      ${record.explanation ? `<div class="small" style="margin-top:6px">题包解释：${esc(record.explanation)}</div>` : ''}
      <div class="small muted" style="margin-top:6px">规则卡对照 source-bound 引擎读数，不是现实真值；二元题按公开记录裁决。</div>
    </div>
    </div></details>
    ${record.score?.integrity && !record.score.integrity.ok ? `<details class="audit"><summary>评分完整性错误（${record.score.integrity.errors?.length || 0}）</summary><div class="body">${(record.score.integrity.errors || []).map((e) => `· ${esc(e.code)} @ ${esc(e.at || '')}`).join('<br>')}</div></details>` : ''}
    ${reviewHTML(record)}
    ${postRevealHTML(record)}
    <div class="row">
      <button class="act ghost" style="flex:1" data-ui-click="bankAction('again','${esc(record.cardId)}')">再练一次（记作复习）</button>
      <button class="act ghost" style="flex:1" data-ui-click="go({name:'cases'})">回卦例本</button>
    </div>
    ${sameCaseReviewCard(record) ? `<button type="button" class="act ghost" data-ui-click="bankAction('nextCaseReview','${esc(record.recordId)}')">同案下一题（记作复盘）</button>` : '<button type="button" class="act ghost" data-ui-click="go({name:\'bank\'})">回题库选题</button>'}`;
  }
  function renderReveal(record, opts = {}) {
    activeDraft = null;
    const q = record.questionSnapshot || {};
    const sub = `${targetName(q.targetType)} · ${modeTextFor(q.mode, record)}`;
    return topbar(pendingAnswer(record)?'原断待揭晓':'揭晓复盘', ctx.getRoute?.()?.catalogReturnTo || { name: opts.fromFlow ? 'bank' : 'cases' }, '', sub) + `<div class="screen reveal-wide">${isFixtureRecord(record) ? '<div class="banner fixture-banner">功能夹具，不进入正式题库与准确率</div>' : ''}${revealBody(record, opts)}</div>` + tabbar('cases');
  }
  function renderDetail(recordId) {
    activeDraft = null;
    const record = recordById(recordId);
    if (!record) return topbar('题库复盘', { name: 'cases' }) + `<div class="screen"><div class="verdict bad">记录不存在：${esc(recordId)}</div><button class="act primary" data-ui-click="go({name:'cases'})">回卦例本</button></div>` + tabbar('cases');
    const q = record.questionSnapshot || {};
    const sub = `${targetName(q.targetType)} · ${modeTextFor(q.mode, record)}`;
    const batch=unavailableResult(record)?null:linkedCaseBatch(record)?.batch;
    const batchLink=batch?`<button type="button" class="topbar-entry" data-ui-click="go({name:'casebatchreveal',batchId:'${esc(batch.batchId)}'})">查看整案</button>`:'';
    return topbar(pendingAnswer(record)?'原断待揭晓':'题库复盘', { name: 'cases' }, batchLink, sub) + `<div class="screen reveal-wide">${isFixtureRecord(record) ? '<div class="banner fixture-banner">功能夹具，不进入正式题库与准确率</div>' : ''}${revealBody(record, { fromDetail: true })}</div>` + tabbar('cases');
  }

  function renderCaseBatch(caseId) {
    activeDraft = null;
    if (B.status !== 'ready') return renderPicker();
    if (!packCase(caseId)) {
      const previous = Object.values(ensureState().bankCaseBatches || {}).filter(b => b.caseId === caseId).sort((a,b) => Number(b.status !== 'SEALED') - Number(a.status !== 'SEALED') || Date.parse(b.updatedAtUtc || 0) - Date.parse(a.updatedAtUtc || 0))[0];
      return topbar('返回本案', {name:'bank'}) + `<div class="screen"><div class="card"><h2>本案属于其他专题</h2><p>原断与草稿已保留，可切回本案继续。</p>${previous ? `<button class="act primary" data-ui-click="bankAction('resumeCaseBatch','${esc(previous.batchId)}')">回本案继续</button>` : ''}<button class="act ghost" data-ui-click="go({name:'bank'})">重新选案</button></div></div>` + tabbar('cases');
    }
    const batch = ensureCaseBatch(caseId);
    const caseRow = packCase(caseId);
    const disp = displayCase(caseId);
    const caseName = disp?.title || caseRow?.subject?.nameZh || caseRow?.subject?.name || caseRow?.parties?.creditor || caseId;
    const back=ctx.getRoute?.()?.catalogReturnTo || {name:'cases'};
    const cards = B.pack.cards.filter((c) => c.caseId === caseId);
    if (batch.status === 'SEALED') {
      const recs=bankBatchRecords(batch,records());
      if(!recs)return missingBankLinks('整案封存');
      return topbar('整案封存', { name: 'cases' }, '', `${caseName} · 已封存`) + `<div class="screen">
        <div class="card"><div class="spread"><h2>本批已封存</h2><span class="chip green">${recs.length} 问</span></div>
          <div class="small muted" style="margin-top:4px">${batch.attemptType === 'REVIEW' ? '复盘批' : '原断批'} · ${esc(fmtWhen(batch.sealedAtUtc))}。一次封存，统一揭晓；不改写既有记录。</div>
          <div class="row" style="margin-top:8px"><button class="act primary" data-ui-click="go({name:'casebatchreveal',batchId:'${esc(batch.batchId)}'})">查看整案揭晓</button>
          <button class="act ghost" data-ui-click="bankAction('newCaseBatch','${esc(caseId)}')">再封一版（复盘）</button></div>
        </div>
        ${recs.map((r) => `<div class="caseitem bankitem" role="button" tabindex="0" data-kbd-click data-ui-click="bankAction('openRecord','${esc(r.recordId)}')"><div class="t">${esc(r.questionSnapshot?.practiceQuestion || r.cardId)}</div><div class="m row"><span class="chip ${verdictChip(r).cls}">${esc(verdictChip(r).label)}</span><span class="chip">${esc(targetName(r.questionSnapshot?.targetType))}</span><span class="chip">${esc(r.attemptType === 'REVIEW' ? '复盘' : '原断')}</span></div><div class="small muted">${esc(r.recordId)} · ${esc(fmtWhen(r.submittedAtUtc))}</div></div>`).join('')}
      </div>` + tabbar('cases');
    }
    const selected = new Set(batch.selectedCardIds || []);
    const savedCount = cards.filter((c) => caseBatchSaved(batch, ensureState().bankDrafts[c.cardId])).length;
    const canSeal = selected.size > 0 && selected.size === cards.filter((c) => selected.has(c.cardId)).length && cards.filter((c) => selected.has(c.cardId)).every((c) => caseBatchSaved(batch, ensureState().bankDrafts[c.cardId]));
    const rows = cards.map((card) => {
      const draft = ensureState().bankDrafts[card.cardId];
      const saved = caseBatchSaved(batch, draft);
      const active = draft && !draft.submittedRecordId;
      const stateText = saved ? '已保存' : active ? '进行中' : '未保存';
      const chipCls = saved ? 'green' : active ? 'blue' : 'orange';
      return `<div class="card" style="padding:10px;margin-top:8px">
        <div class="spread"><span class="small"><b>${esc(targetName(card.targetType))}</b> · ${esc(modeTextFor(card.mode, card))}</span><span class="chip ${chipCls}">${stateText}</span></div>
        <div class="small muted" style="margin-top:4px">${esc(card.practiceQuestion || card.originalQuestion || card.cardId)}</div>
        <div class="row" style="margin-top:8px">
          <button class="act ghost" style="flex:1;min-height:44px" aria-pressed="${selected.has(card.cardId)}" data-ui-click="bankAction('caseBatchToggle','${esc(batch.batchId)}|${esc(card.cardId)}')">${selected.has(card.cardId) ? '已选本题' : '选本题'}</button>
          <button class="act primary" style="flex:1;min-height:44px" ${selected.has(card.cardId) ? '' : 'disabled'} data-ui-click="bankAction('caseBatchCard','${esc(batch.batchId)}|${esc(card.cardId)}')">${saved ? '继续' : active ? '继续作答' : '作答'}</button>
        </div>
      </div>`;
    }).join('');
    return topbar('整案封存', back, '', `${caseName} · ${batch.attemptType === 'REVIEW' ? '复盘批' : '原断批'}`) + `<div class="screen">
      <div class="card"><div class="spread"><h2>选本案要断的几问</h2><span class="chip blue">${selected.size}/${cards.length} 问</span></div>
        <div class="small muted" style="margin-top:4px">逐个保存本题判断；全部选中的题保存后，只封存一次，再统一揭晓。揭晓前不显示结局，复盘与原断分开记录。</div>
        <div class="small muted" style="margin-top:2px">本批：${batch.attemptType === 'REVIEW' ? '复盘（本案已有原记录）' : '原断（本案尚无原记录）'} · 已保存 ${savedCount} 问。</div>
        <div class="row" style="margin-top:8px">
          <button class="act ghost" style="flex:1" data-ui-click="bankAction('caseBatchSelectAll','${esc(batch.batchId)}|all')">全选</button>
          <button class="act ghost" style="flex:1" data-ui-click="bankAction('caseBatchSelectAll','${esc(batch.batchId)}|none')">清空</button>
        </div>
      </div>
      ${rows}
      <div class="note" style="margin-top:10px">封存后本批生成 ${selected.size} 条记录；原断与复盘分开保存；择时复盘和回款待核分别记录。</div>
      <button class="act primary" style="margin-top:8px" ${canSeal && !batch.sealing ? '' : 'disabled'} data-ui-click="bankAction('sealCaseBatch','${esc(batch.batchId)}')">${batch.sealing ? '封存中…' : `封存本案并揭晓${selected.size ? `（${selected.size} 问）` : ''}`}</button>
      <button class="act ghost" data-ui-click="go({name:'cases'})">回卦例本</button>
    </div>` + tabbar('cases');
  }
  function renderCaseBatchCard(batchId, cardId) {
    const batch = caseBatchById(batchId);
    if (!batch) return topbar('整案封存', { name: 'cases' }) + `<div class="screen"><div class="verdict bad">批次不存在</div><button class="act primary" data-ui-click="go({name:'cases'})">回卦例本</button></div>` + tabbar('cases');
    if (batch.status === 'SEALED') return renderCaseBatchReveal(batchId);
    if (!(batch.selectedCardIds || []).includes(cardId)) return topbar('整案封存', { name: 'casebatch', caseId: batch.caseId }) + `<div class="screen"><div class="verdict bad">本题未勾选</div><button class="act primary" data-ui-click="go({name:'casebatch',caseId:'${esc(batch.caseId)}'})">回本案</button></div>` + tabbar('cases');
    caseBatchDraft(batch, cardId, true);
    return renderFlow(cardId, false, { back: { name: 'casebatch', caseId: batch.caseId }, tab: 'cases' });
  }
  function missingBankLinks(title) {
    activeDraft=null;
    return topbar(title,{name:'cases'})+`<div class="screen"><div class="card"><h2>原断资料未齐</h2><p>可以在卦例本回看已保存的原断，或从完整备份恢复。</p><button class="act primary" data-ui-click="go({name:'cases'})">回卦例本</button></div></div>`+tabbar('cases');
  }
  function renderCaseBatchReveal(batchId) {
    activeDraft = null;
    const batch = caseBatchById(batchId);
    if (!batch) return topbar('整案揭晓', { name: 'cases' }) + `<div class="screen"><div class="verdict bad">批次不存在</div><button class="act primary" data-ui-click="go({name:'cases'})">回卦例本</button></div>` + tabbar('cases');
    const caseRow = packCase(batch.caseId);
    const disp = displayCase(batch.caseId);
    const caseName = disp?.title || caseRow?.subject?.nameZh || caseRow?.subject?.name || caseRow?.parties?.creditor || batch.caseId;
    const recs=bankBatchRecords(batch,records());
    if(!recs||recs.some(r=>bankRevealState(r)==='INVALID'))return missingBankLinks('整案揭晓');
    const pending=recs.find(pendingAnswer);
    if(pending)return topbar('整案待揭晓',{name:'cases'},'',caseName)+`<div class="screen">${pendingOriginalHTML(pending,batch)}</div>`+tabbar('cases');
    const counts = recs.reduce((acc, r) => { const chip = verdictChip(r); acc[chip.label] = (acc[chip.label] || 0) + 1; return acc; }, {});
    const archive=recs.every(row=>row.importedAsDuplicate);
    return topbar('整案揭晓', ctx.getRoute?.()?.catalogReturnTo || {name:'cases'}, '', `${caseName} · ${recs.length} 问`) + `<div class="screen reveal-wide">
      <div class="card"><div class="spread"><h2>${esc(caseName)}</h2><span class="chip ${archive?'':batch.attemptType === 'REVIEW' ? 'purple' : 'green'}">${archive?'导入副本':batch.attemptType === 'REVIEW' ? '复盘批' : '原断批'}</span></div>
        <div class="small muted" style="margin-top:4px">一次封存于 ${esc(fmtWhen(batch.sealedAtUtc))}；以下 ${recs.length} 问统一揭晓。复盘与原断分开记录，不改写既有记录。</div>
        <div class="row" style="margin-top:8px">${Object.entries(counts).map(([k, v]) => `<span class="chip">${esc(k)} ${v}</span>`).join('')}</div>
        <div class="small muted" style="margin-top:4px">择时复盘不计对错；回款待核不并入已核准确率。</div>
      </div>
      ${recs.map((r, i) => `<details class="card" ${i === 0 ? 'open' : ''}><summary><span><b>${esc(targetName(r.questionSnapshot?.targetType))}</b>${r.questionSnapshot?.mode === 'ANALYSIS' ? '' : ` · ${esc(modeTextFor(r.questionSnapshot?.mode, r))}`}</span> <span class="chip ${verdictChip(r).cls}">${esc(verdictChip(r).label)}</span></summary><div class="body">${revealBody(r, { fromDetail: true })}</div></details>`).join('')}
      <div class="row"><button class="act ghost" style="flex:1" data-ui-click="go({name:'cases'})">回卦例本</button><button class="act ghost" style="flex:1" data-ui-click="bankAction('newCaseBatch','${esc(batch.caseId)}')">再封一版（复盘）</button></div>
    </div>` + tabbar('cases');
  }

  function renderCasesSection() {
    const rows = records().slice().sort((a,b) => Date.parse(b.submittedAtUtc || 0) - Date.parse(a.submittedAtUtc || 0));
    const batchTools = B.pack ? (() => {
      const caseIds = [...new Set(B.pack.cards.map(c => c.caseId))];
      return `<details class="card" data-book-idle><summary>整案封存 · 选本案要断的几问</summary><div class="body">
        <p class="small muted">逐题保存判断，完成选题后统一封存揭晓。</p>
        <div class="row" style="flex-wrap:wrap">${caseIds.map(id => {
          const title = displayCase(id)?.title || packCase(id)?.subject?.nameZh || packCase(id)?.parties?.creditor || id;
          return `<button class="chip" data-ui-click="bankAction('caseBatch','${esc(id)}')">${esc(title)} · ${B.pack.cards.filter(c=>c.caseId===id).length} 问</button>`;
        }).join('')}</div>
      </div></details>`;
    })() : '';
    if (!rows.length) return batchTools;
    return batchTools + '<section data-book-group><h2 class="notebook-group-title">题库练习</h2>'+rows.map(r => {
      const chip = verdictChip(r), due = isDue(r);
      const qtext = r.questionSnapshot?.practiceQuestion || packCard(r.cardId)?.practiceQuestion || r.cardId;
      const methods = r.methodJudgments || [];
      const topic = targetName(r.questionSnapshot?.targetType);
      const states = [due && 'due', ['pending','unresolved','payment-pending'].includes(chip.key) ? 'waiting' : 'done',
        displayVerdictState(r) === 'WRONG' && 'wrong', (due || displayVerdictState(r) === 'WRONG' && !r.reviewedAt) && 'review'];
      const attrs = notebookAttrs(esc, {
        text:[qtext, r.cardId, r.caseId, topic, r.review?.note, ...(r.review?.tags || []).map(tag=>REVIEW_TAGS[tag] || tag),
          r.synthesis?.rationale, r.synthesis?.newEvidence, FUSION_DIFFERENCES[r.synthesis?.differenceKey], ...methods.flatMap(m=>[m.basis,m.timing,m.conditions,...(m.chartNotes || []).map(boardNoteLine)])],
        schools:methods.map(m=>m.school || m.methodName), states,
      });
      const action = 'bankAction("openRecord",'+JSON.stringify(r.recordId)+')';
      return `<div class="caseitem bankitem" role="button" tabindex="0" data-kbd-click ${attrs} data-ui-click="${esc(action)}">
        <div class="t">${esc(qtext)}</div>
        <div class="m row"><span class="chip ${chip.cls}">${esc(chip.label)}</span><span class="chip">${esc(modeTextFor(r.questionSnapshot?.mode, r))}</span><span class="chip">${esc(topic)}</span>${r.attemptType==='REVIEW'?'<span class="chip purple">复习</span>':''}${r.hintUsed?'<span class="chip orange">提示后</span>':''}${due?'<span class="chip orange">复习到期</span>':''}${r.reviewedAt?'<span class="chip green">已复习</span>':''}</div>
        <div class="small muted">${esc(fmtWhen(r.submittedAtUtc))}${r.review?.dueAtUtc?' · 下次 '+esc(dateInput(r.review.dueAtUtc)):''}</div>
      </div>`;
    }).join('')+'</section>';
  }

  function snapshotBucket(rows, mode) {
    const list = rows.filter((r) => (r.questionSnapshot?.mode || '') === mode);
    const counts = stateCounts(list);
    const issued = counts.correct + counts.wrong;
    return {
      resolvedN: counts.correct + counts.wrong + counts.abstained + counts.missing,
      issued, correct: counts.correct, wrong: counts.wrong, unscored: counts.abstained + counts.missing,
      coverage: (counts.correct + counts.wrong + counts.abstained + counts.missing) ? issued / (counts.correct + counts.wrong + counts.abstained + counts.missing) : null,
      correctPerResolved: (counts.correct + counts.wrong + counts.abstained + counts.missing) ? counts.correct / (counts.correct + counts.wrong + counts.abstained + counts.missing) : null,
      correctPerIssued: issued ? counts.correct / issued : null,
      abstained: counts.abstained, missingInput: counts.missing, notSupported: 0, notRun: 0, invalid: counts.error,
      unresolvedLabel: counts.unresolved, reasons: {}, raw: null,
    };
  }
  function snapshotBuckets(rows) {
    return { BINARY: snapshotBucket(rows, 'BINARY'), RULE_APPLICATION: snapshotBucket(rows, 'RULE_APPLICATION'), ANALYSIS: snapshotBucket(rows, 'ANALYSIS') };
  }
  function bucketHas(bucket) {
    return !!bucket && ((bucket.resolvedN || 0) > 0 || (bucket.unresolvedLabel || 0) > 0 || (bucket.issued || 0) > 0);
  }
  function evaluationRows() {
    const rows=records().filter(r=>!isFixtureRecord(r) && !r.importedAsDuplicate&&!unavailableResult(r)&&!recordScoringIssue(r));
    const knownBatches=new Set(rows.filter(r=>r.knownCase && r.caseBatchId).map(r=>r.caseBatchId));
    return rows.map(r=>r.knownCase || knownBatches.has(r.caseBatchId) ? {...r,knownCase:true,attemptType:'REVIEW'} : r);
  }
  function recordScoringIssue(r) {
    if(isForwardHold(r)&&!practiceEventKey(r))return '旧题期限资料不足，成绩待核';
    const answers=r.sealedBatch?.answers;
    if(r.questionSnapshot?.mode==='BINARY'&&answers?.length===1&&r.synthesis?.value&&
        r.value!==answers[0].value&&answers[0].status==='ANSWERED')return '旧版原断与封存结论不一致，成绩待核';
    return '';
  }
  function storedScoringCards(cards,rows){
    const labels=new Map();
    for(const row of rows){
      if(row.labelAtReveal)labels.set(row.cardId,row.labelAtReveal);
      for(const a of row.sealedBatch?.answers||[])if(a.labelSnapshot&&!labels.has(a.cardId))labels.set(a.cardId,a.labelSnapshot);
    }
    return cards.map(c=>{
      const label=labels.get(c.cardId);
      return c.label?.status==='RESOLVED'&&c.label.value==null&&label?.status==='RESOLVED'&&label.value!=null?{...c,label:{...c.label,...label}}:c;
    });
  }
  function aggregate() {
    const rows = evaluationRows();
    if (!rows.length) return { empty: true, rows };
    const p = B.pack;
    if (!p?.scorer) {
      return { empty:false, engine:'record-snapshot', rows, first:snapshotBuckets(rows.filter(r=>r.attemptType==='FIRST'&&!r.hintUsed)), hinted:snapshotBuckets(rows.filter(r=>r.hintUsed)), review:snapshotBuckets(rows.filter(r=>r.attemptType==='REVIEW'&&!r.hintUsed)), machine:null };
    }
    const currentRows = rows.filter((r) => !r.pack?.version || r.pack.version === p.version);
    const oldRows = rows.filter((r) => r.pack?.version && r.pack.version !== p.version);
    if (!currentRows.length) {
      const independent = rows.filter((r) => r.attemptType !== 'REVIEW' && !r.hintUsed);
      const hinted = rows.filter((r) => r.hintUsed);
      const review = rows.filter((r) => r.attemptType === 'REVIEW' && !r.hintUsed);
      return {
        empty: false, engine: 'record-snapshot', rows, oldRows, historicalOnly: true,
        first: snapshotBuckets(independent), hinted: snapshotBuckets(hinted), review: snapshotBuckets(review), machine: null,
      };
    }
    const methodRows = currentRows.filter((r) => !isJudgmentCard(p.cardById.get(r.cardId)));
    const judgmentRows = currentRows.filter((r) => isJudgmentCard(p.cardById.get(r.cardId)));
    const historicalStudy = (r) => packCase(r.caseId)?.practiceTargetAudit?.disposition === 'HISTORICAL_STUDY_ONLY';
    const activeJudgmentRows = judgmentRows.filter((r) => !historicalStudy(r));
    const historicalJudgmentRows = judgmentRows.filter((r) => historicalStudy(r));
    const independentRows = methodRows.filter((r) => r.attemptType !== 'REVIEW' && !r.hintUsed);
    const reviewRows = methodRows.filter((r) => r.attemptType === 'REVIEW' && !r.hintUsed);
    const hintedRows = methodRows.filter((r) => r.hintUsed);
    const jIndependentRows = activeJudgmentRows.filter((r) => r.attemptType !== 'REVIEW' && !r.hintUsed);
    const jReviewRows = activeJudgmentRows.filter((r) => r.attemptType === 'REVIEW' && !r.hintUsed);
    const jHintedRows = activeJudgmentRows.filter((r) => r.hintUsed);
    const run = (subset, sessionId, forceFirst = false) => {
      if (!subset.length) return null;
      const cardIds = [...new Set(subset.map((r) => r.cardId))].filter((id) => p.cardById.has(id));
      const cards = storedScoringCards(cardIds.map(id=>p.cardById.get(id)),subset);
      const caseIds = [...new Set(cards.map((c) => c.caseId))];
      const cases = caseIds.map((id) => p.scoringCaseById.get(id)).filter(Boolean);
      const answers = subset.filter((r) => p.cardById.has(r.cardId)).map((r) => ({
        cardId: r.cardId, caseId: r.caseId, respondentType: 'HUMAN',
        attemptType: forceFirst ? 'FIRST' : (r.attemptType === 'REVIEW' ? 'REVIEW' : 'FIRST'),
        status: r.answerStatus || 'ANSWERED', value: r.value ?? null, submittedAtUtc: r.submittedAtUtc,
      }));
      if (!answers.length) return null;
      return p.scorer({ sessionId, packId: p.packId, cases, cards, answers, seed: 20261108, resamples: 2000, includeRawScorecard: false });
    };
    try {
      const first = run(independentRows, 'BANK-SCORE-FIRST');
      const review = run(reviewRows, 'BANK-SCORE-REVIEW');
      const hinted = run(hintedRows, 'BANK-SCORE-HINTED', true);
      const jFirst = run(jIndependentRows, 'BANK-SCORE-JUDGMENT-FIRST');
      const jReview = run(jReviewRows, 'BANK-SCORE-JUDGMENT-REVIEW');
      const jHinted = run(jHintedRows, 'BANK-SCORE-JUDGMENT-HINTED', true);
      return {
        empty: false, engine: 'practice-scorer', result: { first, review, hinted, jFirst, jReview, jHinted }, rows, currentRows, currentMethodRows: methodRows, currentJudgmentRows: activeJudgmentRows, historicalJudgmentRows, oldRows,
        first: first?.byMode['HUMAN:FIRST'] || {},
        review: review?.byMode['HUMAN:REVIEW'] || {},
        hinted: hinted?.byMode['HUMAN:FIRST'] || {},
        judgmentFirst: jFirst?.byMode['HUMAN:FIRST'] || null,
        judgmentReview: jReview?.byMode['HUMAN:REVIEW'] || null,
        judgmentHinted: jHinted?.byMode['HUMAN:FIRST'] || null,
        machine: first?.byArm['MACHINE:FIRST'] || null,
      };
    } catch (e) {
      return { empty: false, engine: 'record-snapshot', error: e.message, rows, first: { BINARY: snapshotBucket(rows, 'BINARY'), RULE_APPLICATION: snapshotBucket(rows, 'RULE_APPLICATION'), ANALYSIS: snapshotBucket(rows, 'ANALYSIS') }, review: {}, hinted: {}, machine: null };
    }
  }
  function mergeMetricBuckets(a, b) {
    if (!a) return b;
    if (!b) return a;
    const sum = (k) => Number(a[k] || 0) + Number(b[k] || 0);
    const resolvedN = sum('resolvedN');
    const issued = sum('issued');
    const correct = sum('correct');
    return {
      resolvedN, issued, correct, wrong: sum('wrong'), unscored: sum('unscored'),
      coverage: resolvedN ? Number((issued / resolvedN).toFixed(6)) : null,
      correctPerResolved: resolvedN ? Number((correct / resolvedN).toFixed(6)) : null,
      correctPerIssued: issued ? Number((correct / issued).toFixed(6)) : null,
      abstained: sum('abstained'), missingInput: sum('missingInput'), notSupported: sum('notSupported'),
      notRun: sum('notRun'), invalid: sum('invalid'), unresolvedLabel: sum('unresolvedLabel'),
      raw: null, reasons: {},
    };
  }
  function mergeEventBuckets(a, b) {
    if (!a) return b;
    if (!b) return a;
    const units = new Map();
    for (const u of [...(a.units || []), ...(b.units || [])]) if (!units.has(u.eventKey)) units.set(u.eventKey, u);
    const list = [...units.values()].sort((x, y) => x.eventKey.localeCompare(y.eventKey));
    const counts = {};
    for (const u of list) counts[u.state] = (counts[u.state] || 0) + 1;
    const n = list.length;
    const correct = counts.CORRECT || 0;
    const wrong = counts.WRONG || 0;
    const issued = correct + wrong;
    const cardIds = new Set();
    for (const u of list) for (const id of (u.cardIds || [])) cardIds.add(id);
    return {
      sampleUnit: 'EVENT', units: list, uniqueEvents: n, cardCount: cardIds.size,
      n, correct, wrong,
      unresolved: counts.UNRESOLVED || 0, missingInput: counts.MISSING_INPUT || 0,
      notRun: counts.NOT_RUN || 0, abstained: counts.ABSTAINED || 0,
      notApplicable: counts.NOT_APPLICABLE || 0, invalid: counts.INVALID || 0,
      unscored: counts.UNSCORED || 0, issued,
      coverage: n ? Number((issued / n).toFixed(6)) : null,
      correctPerResolved: n ? Number((correct / n).toFixed(6)) : null,
      correctPerIssued: issued ? Number((correct / issued).toFixed(6)) : null,
      note: '同一 eventRef + target + deadline 的多法判断只算一个事件单位；单法明细仍保留。',
    };
  }
  function mergeByDimension(results) {
    const out = {};
    for (const r of results) for (const [arm, dim] of Object.entries(r.byDimension || {})) {
      if (!out[arm]) out[arm] = dim;
      else out[arm] = {
        reading: mergeMetricBuckets(out[arm].reading, dim.reading),
        eventJudgment: mergeEventBuckets(out[arm].eventJudgment, dim.eventJudgment),
        hintAssisted: mergeMetricBuckets(out[arm].hintAssisted, dim.hintAssisted),
        firstIndependent: mergeMetricBuckets(out[arm].firstIndependent, dim.firstIndependent),
        review: mergeMetricBuckets(out[arm].review, dim.review),
      };
    }
    return out;
  }
  function mergeByArm(results) {
    const out = {};
    for (const r of results) for (const [arm, sum] of Object.entries(r.byArm || {})) {
      if (!out[arm]) out[arm] = { ...sum, perCard: [...(sum.perCard || [])] };
      else out[arm] = {
        ...out[arm], ...mergeMetricBuckets(out[arm], sum),
        perCard: [...(out[arm].perCard || []), ...(sum.perCard || [])],
      };
    }
    return out;
  }
  function eventAwareSummary() {
    if (!['PRACTICE-SCORER-EVENT-AWARE-2', 'PRACTICE-SCORER-EVENT-AWARE-3', 'PRACTICE-SCORER-EVENT-AWARE-3.1'].includes(B.pack?.scoringRevision)) return null;
    const rows = evaluationRows().filter((r) => r.questionSnapshot?.mode !== 'ANALYSIS' && r.pack?.version === B.pack.version && r.pack?.packId === B.pack.packId && packCard(r.cardId));
    if (!rows.length) return null;
    const answers = [];
    for (const r of rows) {
      if (Array.isArray(r.sealedBatch?.answers) && r.sealedBatch.answers.length) {
        for (const a of r.sealedBatch.answers) {
          if (!packCard(a.cardId)) continue;
          answers.push({
            ...a,
            attemptType: r.knownCase ? 'REVIEW' : a.attemptType,
            submittedAtUtc: a.submittedAtUtc || r.submittedAtUtc,
            sealedAtUtc: a.sealedAtUtc || r.sealedBatch.sealedAtUtc || r.submittedAtUtc,
            hintAssisted: !!(r.hintUsed || a.hintAssisted),
          });
        }
      } else {
        answers.push({
          cardId: r.cardId, caseId: r.caseId, respondentType: 'HUMAN', attemptType: r.knownCase ? 'REVIEW' : r.attemptType,
          status: r.answerStatus || 'ANSWERED', value: r.value ?? null,
          submittedAtUtc: r.submittedAtUtc, sealedAtUtc: r.submittedAtUtc, hintAssisted: !!r.hintUsed,
        });
      }
    }
    const revealMap = new Map();
    for (const original of (ensureState().bankReveals || [])) {
      const r=scoringReveal(original,B.pack.cardById);
      if (r.packId && r.packId !== B.pack.packId) continue;
      if (r.packVersion && r.packVersion !== B.pack.version) continue;
      const k = `${r.eventKey}|${r.cardId}|${r.revealedAtUtc}`;
      if (!revealMap.has(k)) revealMap.set(k, { eventKey: r.eventKey, cardId: r.cardId, revealedAtUtc: r.revealedAtUtc, labelValue: r.labelValue ?? null, origin: r.origin || 'EXPLICIT' });
    }
    for (const r of rows) for (const original of (r.sealedBatch?.reveals || [])) {
      const x=scoringReveal(original,B.pack.cardById);
      const k = `${x.eventKey}|${x.cardId}|${x.revealedAtUtc}`;
      if (!revealMap.has(k)) revealMap.set(k, x);
    }
    const cardMap = new Map();
    for (const a of answers) { const card = packCard(a.cardId); if (card) cardMap.set(card.cardId, card); }
    for (const r of revealMap.values()) { const card = packCard(r.cardId); if (card && card.mode !== 'ANALYSIS') cardMap.set(card.cardId, card); }
    const cards = storedScoringCards([...cardMap.values()],rows);
    const cases = [...new Set(cards.map((c) => c.caseId))].map((id) => B.pack.scoringCaseById.get(id)).filter(Boolean);
    if (!cards.length || !cases.length) return null;
    const fusionAttempts = [];
    const eventPrimaries = [];
    const primarySeen = new Set();
    for (const r of rows) {
      for (const f of (r.sealedBatch?.fusionAttempts || [])) fusionAttempts.push(r.knownCase ? {...f, attemptType:'REVIEW', postReveal:true} : f);
      for (const p of (r.sealedBatch?.eventPrimaries || [])) {
        const key = `${p.eventKey}|${p.kind}|${p.fusionId || p.answerId || p.cardId}`;
        if (primarySeen.has(key)) continue;
        primarySeen.add(key); eventPrimaries.push(p);
      }
    }
    try {
      const input = {
        sessionId: 'BANK-EVENT-AWARE', packId: B.pack.packId, cases, cards,
        reveals: [...revealMap.values()], sessionMode: 'SEALED_BATCH',
        seed: 20261108, resamples: 2000, includeRawScorecard: false,
      };
      const eventLinks=scoringEventLinks(answers,fusionAttempts,eventPrimaries,B.pack.cardById);
      const result = B.pack.scorer({ ...input, answers, ...eventLinks });
      if (['PRACTICE-SCORER-EVENT-AWARE-3', 'PRACTICE-SCORER-EVENT-AWARE-3.1'].includes(B.pack.scoringRevision)) return { result, rows, cards, answers };
      // 冻结评分器按 respondent::cardId 回挂 perCard 元数据，同一卡同时存在 FIRST/REVIEW
      // 时会串臂；这里按臂分别调用（每臂内一卡一答）再合并，题包字节不变。
      const effectiveByKey = new Map();
      for (const x of (result.exposure || [])) effectiveByKey.set(`${x.cardId}|${x.sealedAtUtc}`, x.effectiveAttemptType);
      const byType = new Map();
      for (const a of answers) {
        const key = `${a.cardId}|${a.sealedAtUtc ?? a.submittedAtUtc}`;
        const t = effectiveByKey.get(key) === 'REVIEW' || a.attemptType === 'REVIEW' ? 'REVIEW' : 'FIRST';
        if (!byType.has(t)) byType.set(t, []);
        byType.get(t).push(a);
      }
      const arms = [...byType.entries()].map(([t, list]) => B.pack.scorer({
        ...input, answers: list, fusionAttempts: t === 'FIRST' ? eventLinks.fusionAttempts : [], eventPrimaries:eventLinks.eventPrimaries,
      }));
      const merged = {
        ...result,
        byArm: mergeByArm(arms),
        byDimension: mergeByDimension(arms),
      };
      return { result: merged, rows, cards, answers };
    } catch (e) {
      return { error: e.message, rows };
    }
  }
  function dimLine(label, b) {
    if (!b) return `${label}：暂无`;
    return `${label}：${b.correct} 正确 / ${b.wrong} 错误 / ${b.n} 张（已答 ${b.issued}；缺输入 ${b.missingInput}；未决 ${b.unresolved}；弃权 ${b.abstained}）`;
  }
  function eventAwareCard() {
    const data = eventAwareSummary();
    if (!data) return '';
    if (data.error) return `<div class="card"><div class="spread"><h2>事件单位与分维度</h2><span class="chip red">评分失败</span></div><div class="small">${esc(data.error)}</div></div>`;
    const { result } = data;
    const ind = result.independence || {};
    const dim = result.byDimension || {};
    const first = dim['HUMAN:FIRST'] || null;
    const review = dim['HUMAN:REVIEW'] || null;
    const ej = first?.eventJudgment || {};
    const units = ej.units || [];
    const auditOf = (unit) => {
      for (const id of (unit.cardIds || [])) {
        const card = packCard(id);
        const audit = card ? packCase(card.caseId)?.practiceTargetAudit : null;
        if (audit?.disposition) return audit.disposition;
      }
      return 'UNKNOWN';
    };
    const activeUnits = units.filter((unit) => auditOf(unit) === 'ACTIVE_PRACTICE');
    const historicalUnits = units.filter((unit) => auditOf(unit) === 'HISTORICAL_STUDY_ONLY');
    const exposure = (result.exposure || []).filter((x) => x.postReveal);
    const fusion = result.fusion || {};
    const cardsPerEvent = ind.cardsPerEvent || {};
    const disagreements = Object.values(result.disagreement || {})
      .flatMap((bucket) => (bucket?.events || []).filter((ev) => ev.disagreement));
    return `<div class="card">
      <div class="spread"><h2>事件单位与分维度</h2><span class="chip green">${esc(result.scoringRevision || 'EVENT-AWARE')}</span></div>
      <div class="small muted" style="margin-top:4px">同一 eventRef + target + deadline 的多法判断只算一个事件单位；提示后、复习与合参分别计分。</div>
      <div class="kpi" style="margin-top:8px">
        <div class="box main"><div class="num">${esc(String(ind.uniqueEvents ?? '—'))}</div><div class="lbl">独立事件单位</div></div>
        <div class="box"><div class="num">${esc(String(ind.eventJudgmentCards ?? '—'))}</div><div class="lbl">事件判断卡</div></div>
        <div class="box"><div class="num">${esc(String(Object.keys(cardsPerEvent).length))}</div><div class="lbl">事件键数</div></div>
      </div>
      <div class="small" style="margin-top:8px">事件主判：有主判 ${esc(String(ej.withPrimary ?? '—'))} · 缺主判 ${esc(String(ej.withoutPrimary ?? '—'))} · 多法事件 ${esc(String(ej.multiMethodUnits ?? '—'))} · 法间分歧 ${esc(String(ej.methodDisagreements ?? '—'))}</div>
      ${ej.primarySources ? `<div class="small muted" style="margin-top:2px">主判来源：${Object.entries(ej.primarySources).map(([k, v]) => `${esc(k)} ${esc(String(v))}`).join(' · ')}</div>` : ''}
      ${disagreements.length ? `<div class="small" style="margin-top:4px"><b>法间分歧（仅报告，不参与主判）：</b>${disagreements.map((ev) => `${esc(String(ev.eventKey || '').split('|')[0].replace(/^public-event:/, ''))} · ${(ev.predictions || []).map((p) => `${esc(METHOD_ZH[p.method] || p.method)} ${esc(String(p.value ?? p.prediction ?? '—'))}`).join(' / ')}`).join('；')}</div>` : ''}
      <div class="small muted" style="margin-top:2px">评价页默认只计正式练习 ${activeUnits.length} 个事件；历史研习 ${historicalUnits.length} 个单列；全部 ${units.length} 个。每个事件 ${Object.keys(cardsPerEvent).length ? Math.max(...Object.values(cardsPerEvent)) : 0} 张判断卡。</div>
      ${first ? `<div class="small" style="margin-top:6px"><b>首次独立（HUMAN:FIRST）</b><br>${esc(dimLine('读盘 reading', first.reading))}<br>${esc(dimLine('事件判断 eventJudgment', first.eventJudgment))}<br>${esc(dimLine('提示后 hintAssisted', first.hintAssisted))}<br>${esc(dimLine('首次独立 firstIndependent', first.firstIndependent))}<br>${esc(dimLine('复盘 review', first.review))}</div>` : '<div class="small muted">还没有首次作答。</div>'}
      ${review ? `<div class="small" style="margin-top:6px"><b>复盘（HUMAN:REVIEW）</b><br>${esc(dimLine('读盘 reading', review.reading))}<br>${esc(dimLine('事件判断 eventJudgment', review.eventJudgment))}<br>${esc(dimLine('复盘 review', review.review))}</div>` : ''}
      ${exposure.length ? `<div class="note" style="margin-top:8px"><b>同事件揭晓后的补答：</b>${exposure.map((x) => `${esc(x.cardId)} → ${esc(x.effectiveAttemptType)}（${esc(x.reason)}；由 ${esc(x.exposedByCardId || '—')} 揭晓 ${esc(x.exposedAtUtc || '—')}）`).join('；')}</div>` : ''}
      <div class="small" style="margin-top:8px"><b>合参 fusion</b>：${esc(fusion.status || 'NOT_RUN')} · 次数 ${esc(String(fusion.counts?.n ?? 0))} · 正确 ${esc(String(fusion.counts?.correct ?? 0))} · 错误 ${esc(String(fusion.counts?.wrong ?? 0))} · 弃权 ${esc(String(fusion.counts?.abstained ?? 0))} · 未决 ${esc(String(fusion.counts?.unresolved ?? 0))} · 已发行 ${esc(String(fusion.counts?.issued ?? 0))}${fusion.note ? ` · ${esc(fusion.note)}` : ''}</div>
      <div class="small muted" style="margin-top:4px">${esc(ind.note || '')}</div>
    </div>`;
  }
  function bucketCard(title, bucket, note) {
    if (!bucket) return `<div class="card"><div class="spread"><h2>${esc(title)}</h2><span class="chip">暂无</span></div><div class="desc">${esc(note || '还没有记录。')}</div></div>`;
    const pct = (n, d) => (d ? `${(n / d * 100).toFixed(1)}%` : '—');
    return `<div class="card">
      <div class="spread"><h2>${esc(title)}</h2><span class="chip blue">${esc(note || '')}</span></div>
      <div class="kpi" style="margin-top:8px">
        <div class="box main"><div class="num">${pct(bucket.correct, bucket.resolvedN)}</div><div class="lbl">全分母正确率</div></div>
        <div class="box"><div class="num">${pct(bucket.correct, bucket.issued)}</div><div class="lbl">已答准确率</div></div>
        <div class="box"><div class="num">${pct(bucket.issued, bucket.resolvedN)}</div><div class="lbl">覆盖率</div></div>
      </div>
      <div class="small" style="margin-top:8px">已决 ${bucket.resolvedN} · 正确 ${bucket.correct} · 错误 ${bucket.wrong} · 弃权 ${bucket.abstained} · 缺输入 ${bucket.missingInput} · 未决 ${bucket.unresolvedLabel}</div>
      <div class="small muted">弃权保留分母；未决/辨析不进已决准确率；不生成概率。</div>
    </div>`;
  }
  function domainOfCard(card) {
    const caseRow = B.pack?.caseById?.get(card.caseId);
    if (caseRow?.domain) return caseRow.domain;
    if (card.domain) return card.domain;
    if (String(card.caseId).startsWith('EQ-')) return 'EQUITY';
    if (String(card.caseId).startsWith('PM-')) return 'PREDICTION_MARKET';
    if (String(card.caseId).startsWith('PERSON-')) return 'PERSON';
    return 'DEBT';
  }
  function machineAnswerArm() {
    const p = B.pack;
    if (!p?.scorer) return { status: 'unavailable', reason: 'SCORER_NOT_LOADED' };
    const cards = p.cards.filter((card) => { const v = card.machineAnswer ?? card.reference?.machineAnswer; return v === 'YES' || v === 'NO'; });
    if (!cards.length) return { status: 'empty', reason: 'NO_MACHINE_ANSWER' };
    const cases = [...new Set(cards.map((card) => card.caseId))].map((id) => p.scoringCaseById.get(id)).filter(Boolean);
    const answers = cards.map((card) => ({
      cardId: card.cardId, caseId: card.caseId, respondentType: 'MACHINE', attemptType: 'FIRST',
      status: 'ANSWERED', value: card.machineAnswer ?? card.reference.machineAnswer, submittedAtUtc: '2026-11-08T00:00:00.000Z',
    }));
    try {
      const res = p.scorer({ sessionId: 'BANK-MACHINE-ANSWER', packId: p.packId, cases, cards, answers, seed: 20261108, resamples: 2000, includeRawScorecard: false });
      const arm = res.byArm['MACHINE:FIRST'] || null;
      const byDomain = {};
      for (const card of cards) { const d = domainOfCard(card); byDomain[d] = (byDomain[d] || 0) + 1; }
      const allByDomain = {};
      for (const card of p.cards) { const d = domainOfCard(card); allByDomain[d] = (allByDomain[d] || 0) + 1; }
      const issuedLabels = cards.reduce((acc, card) => { const v = card.label?.value ?? 'UNKNOWN'; acc[v] = (acc[v] || 0) + 1; return acc; }, {});
      return { status: 'ready', cards, res, arm, byDomain, allByDomain, issuedLabels, mismatches: (arm?.perCard || []).filter((x) => x.state !== 'CORRECT') };
    } catch (e) {
      return { status: 'error', reason: e.message, cards };
    }
  }
  function debtRuleMachineArm() {
    const p = B.pack;
    if (!p?.scorer) return { status: 'unavailable', reason: 'SCORER_NOT_LOADED' };
    const cards = p.cards.filter((card) => card.mode === 'RULE_APPLICATION' && card.targetType === 'rule_diagnosis'
      && card.reference?.readingStatus && Array.isArray(card.options) && card.options.includes(card.reference.readingStatus)
      && card.label?.status === 'RESOLVED');
    if (!cards.length) return { status: 'empty', reason: 'NO_DEBT_RULE_READING' };
    const cases = [...new Set(cards.map((card) => card.caseId))].map((id) => p.scoringCaseById.get(id)).filter(Boolean);
    const answers = cards.map((card) => ({
      cardId: card.cardId, caseId: card.caseId, respondentType: 'MACHINE', attemptType: 'FIRST',
      status: 'ANSWERED', value: card.reference.readingStatus, submittedAtUtc: '2026-11-08T00:00:00.000Z',
    }));
    try {
      const res = p.scorer({ sessionId: 'BANK-MACHINE-DEBT-RULE', packId: p.packId, cases, cards, answers, seed: 20261108, resamples: 2000, includeRawScorecard: false });
      const arm = res.byArm['MACHINE:FIRST'] || null;
      return { status: 'ready', cards, res, arm, mismatches: (arm?.perCard || []).filter((x) => x.state !== 'CORRECT') };
    } catch (e) {
      return { status: 'error', reason: e.message, cards };
    }
  }
  function machineReadingArm() {
    const p = B.pack;
    if (!p?.scorer) return { status: 'unavailable', reason: 'SCORER_NOT_LOADED' };
    const cards = p.cards.filter((card) => card.mode === 'RULE_APPLICATION' && (card.machineAnswer ?? card.reference?.machineAnswer) != null);
    if (!cards.length) return { status: 'empty', reason: 'NO_READING_ANSWER' };
    const cases = [...new Set(cards.map((card) => card.caseId))].map((id) => p.scoringCaseById.get(id)).filter(Boolean);
    const answers = cards.map((card) => ({
      cardId: card.cardId, caseId: card.caseId, respondentType: 'MACHINE', attemptType: 'FIRST',
      status: 'ANSWERED', value: card.machineAnswer ?? card.reference.machineAnswer, submittedAtUtc: '2026-11-08T00:00:00.000Z',
    }));
    try {
      const res = p.scorer({ sessionId: 'BANK-MACHINE-READING', packId: p.packId, cases, cards, answers, seed: 20261108, resamples: 2000, includeRawScorecard: false });
      const arm = res.byArm['MACHINE:FIRST'] || null;
      const groups = {};
      const bump = (key) => { groups[key] = groups[key] || { cards: 0, correct: 0, wrong: 0 }; groups[key].cards += 1; };
      for (const card of cards) {
        if (/^QIMEN_/.test(card.targetType)) bump('QIMEN_READING');
        else if (['ZIWEI_OPPOSITE_MAJOR_STARS', 'ZIWEI_WEALTH_MAJOR_STARS', 'ZIWEI_DECADAL_PALACE'].includes(card.targetType)) bump('ZIWEI_NEW_READING');
        else bump(`${card.method || 'OTHER'}_READING`);
      }
      for (const row of arm?.perCard || []) {
        const card = p.cardById.get(row.cardId);
        const key = /^QIMEN_/.test(card?.targetType) ? 'QIMEN_READING' : ['ZIWEI_OPPOSITE_MAJOR_STARS', 'ZIWEI_WEALTH_MAJOR_STARS', 'ZIWEI_DECADAL_PALACE'].includes(card?.targetType) ? 'ZIWEI_NEW_READING' : `${card?.method || 'OTHER'}_READING`;
        if (groups[key]) { if (row.state === 'CORRECT') groups[key].correct += 1; else if (row.state === 'WRONG') groups[key].wrong += 1; }
      }
      return { status: 'ready', cards, res, arm, groups, mismatches: (arm?.perCard || []).filter((x) => x.state !== 'CORRECT') };
    } catch (e) {
      return { status: 'error', reason: e.message, cards };
    }
  }
  function personJudgmentAbstainArm() {
    const p = B.pack;
    if (!p?.scorer) return { status: 'unavailable', reason: 'SCORER_NOT_LOADED' };
    const cards = p.cards.filter((card) => isJudgmentCard(card));
    if (!cards.length) return { status: 'empty', reason: 'NO_JUDGMENT_CARDS' };
    const cases = [...new Set(cards.map((card) => card.caseId))].map((id) => p.scoringCaseById.get(id)).filter(Boolean);
    const answers = cards.map((card) => ({
      cardId: card.cardId, caseId: card.caseId, respondentType: 'MACHINE', attemptType: 'FIRST',
      status: 'ABSTAINED', value: null, submittedAtUtc: '2026-11-08T00:00:00.000Z',
    }));
    try {
      const res = p.scorer({ sessionId: 'BANK-MACHINE-JUDGMENT-ABSTAIN', packId: p.packId, cases, cards, answers, seed: 20261108, resamples: 2000, includeRawScorecard: false });
      const arm = res.byArm['MACHINE:FIRST'] || null;
      return { status: 'ready', cards, res, arm, mismatches: (arm?.perCard || []).filter((x) => x.state !== 'ABSTAINED') };
    } catch (e) {
      return { status: 'error', reason: e.message, cards };
    }
  }
  function machineCard() {
    const a = machineAnswerArm();
    const ra = machineReadingArm();
    const d = debtRuleMachineArm();
    const j = personJudgmentAbstainArm();
    const fmt = (v) => (v == null ? '—' : `${(v * 100).toFixed(1)}%`);
    const person = B.pack?.packId === 'PBL-PRACTICE-PERSON';
    const parts = [];
    if (a.status === 'ready') {
      const arm = a.arm || {};
      const domains = Object.keys(a.allByDomain || {});
      const allYes = Object.keys(a.issuedLabels).length === 1 && a.issuedLabels.YES === a.cards.length;
      parts.push(`<div class="card">
        <div class="spread"><h2>机器对照 · machineAnswer</h2><span class="chip blue">${person ? '读盘卡机器答案' : 'YES/NO 机器答案'}</span></div>
        <div class="small muted" style="margin-top:4px">题包仅在 <code>machineAnswer</code> 非 null 时发行；不是预测模型，不生成概率/投资建议。${person ? ' 判断卡 machineAnswer=null，不入此臂。' : ''}</div>
        <div class="kpi" style="margin-top:8px">
          <div class="box main"><div class="num">${a.cards.length}/${B.pack.cards.length}</div><div class="lbl">发行覆盖</div></div>
          <div class="box"><div class="num">${fmt(arm.correctPerIssued)}</div><div class="lbl">发行内一致率</div></div>
          <div class="box"><div class="num">${arm.wrong || 0}</div><div class="lbl">不一致</div></div>
        </div>
        <div class="small" style="margin-top:8px">${domains.map((d0) => `${esc(d0)} ${a.byDomain[d0] || 0}/${a.allByDomain[d0] || 0}`).join(' · ')}</div>
        <div class="small" style="margin-top:4px">发行卡标签分布：${Object.entries(a.issuedLabels).map(([k, v]) => `${esc(k)} ${v}`).join(' · ')}</div>
        ${allYes ? `<div class="note" style="margin-top:6px;border-color:#f0c48a;color:var(--orange)"><b>覆盖偏差：</b>${a.cards.length} 张发行卡标签全部为 YES；另有 ${B.pack.cards.length - a.cards.length} 张未发行 YES/NO（读盘卡另见读盘臂）。这里的 100% 是单侧发行选择，<b>不能当作准确率</b>。</div>` : ''}
        ${person ? `<div class="note" style="margin-top:6px">人物包：${a.cards.length} 张读盘卡有机器答案；${j.cards.length || 30} 张判断卡 <code>machineAnswer=null</code>，机器臂应弃权，见下一张卡。</div>` : ''}
        ${a.mismatches.length ? `<div class="note" style="margin-top:6px">不一致：${a.mismatches.map((x) => `${esc(x.cardId)}（机器 ${esc(x.predicted || '—')} / 标签 ${esc(x.labelValue || '—')}）`).join('；')}</div>` : ''}
      </div>`);
    }
    if (ra.status === 'ready') {
      const arm = ra.arm || {};
      const groupLine = (key, label) => ra.groups[key] ? `${label} ${ra.groups[key].correct}/${ra.groups[key].cards}` : null;
      const lines = [groupLine('QIMEN_READING', '奇门读盘'), groupLine('ZIWEI_NEW_READING', '紫微新增读盘'), groupLine('BAZI_READING', '八字读盘'), groupLine('ZIWEI_READING', '紫微读盘'), groupLine('WESTERN_READING', '西占读盘')].filter(Boolean);
      parts.push(`<div class="card">
        <div class="spread"><h2>机器读盘 · 规则读数</h2><span class="chip">单列，不混 YES/NO</span></div>
        <div class="small muted" style="margin-top:4px">范围：${ra.cards.length} 张读盘卡；只核对题包盘面读数，不是事件预测。答对 ${arm.correct ?? '—'} / ${ra.cards.length}。</div>
        <div class="small" style="margin-top:6px">${lines.join(' · ')}</div>
        ${ra.mismatches.length ? `<div class="note" style="margin-top:6px">不一致：${ra.mismatches.map((x) => esc(x.cardId)).join('；')}</div>` : ''}
      </div>`);
    }
    if (j.status === 'ready') {
      const arm = j.arm || {};
      parts.push(`<div class="card">
        <div class="spread"><h2>机器对照 · 判断卡（弃权）</h2><span class="chip orange">仅人工判断</span></div>
        <div class="small muted" style="margin-top:4px">范围：${j.cards.length} 张判断卡；题包未提供机器答案，机器臂按“弃权”记录，不提供是/否。</div>
        <div class="small" style="margin-top:6px">弃权 ${arm.abstained ?? '—'}/${j.cards.length} · 覆盖 ${fmt(arm.coverage)} · 不并入方法准确率。</div>
        ${j.mismatches.length ? `<div class="note" style="margin-top:6px">非弃权：${j.mismatches.map((x) => esc(x.cardId)).join('；')}</div>` : ''}
      </div>`);
    }
    if (d.status === 'ready') {
      const arm = d.arm || {};
      parts.push(`<div class="card">
        <div class="spread"><h2>机器对照 · DEBT 规则诊断</h2><span class="chip">引擎读数</span></div>
        <div class="small muted" style="margin-top:4px">范围：DEBT rule_diagnosis ${d.cards.length} 卡；source-bound 引擎读数一致性检查，不是预测模型。</div>
        <div class="small" style="margin-top:6px">已决 ${arm.resolvedN ?? '—'} · 一致 ${arm.correct ?? '—'} · 不一致 ${arm.wrong ?? '—'} · 覆盖 ${fmt(arm.coverage)}</div>
      </div>`);
    }
    if (!parts.length) {
      return `<div class="card"><div class="spread"><h2>机器对照</h2><span class="chip">未运行</span></div><div class="desc">${a.status === 'error' ? `机器臂调用失败：${esc(a.reason)}` : '题包没有可入机器臂的 machineAnswer 或 DEBT 规则读数。'}</div><div class="small muted" style="margin-top:4px">应用不生成机器结论，也不生成概率。</div></div>`;
    }
    return parts.join('');
  }

  function fusionGainHTML() {
    const f=pairedFusionGain(evaluationRows());
    const labels={corrected:'纠正',worsened:'改错',unchangedRight:'都对',unchangedWrong:'都错'};
    const has=f.resolved+f.unresolved>0;
    return '<section class="card" data-fusion-gain><h2>主法与合参</h2>'+
      (!has?'<p class="small muted">先存主法原断，再合参。可比较的首答会记在这里。</p>':
        '<p class="practice-pair-result">纠正 <b>'+f.corrected+'</b> · 改错 <b>'+f.worsened+'</b> · 双方都断 '+f.paired+' 题</p>'+
        '<p class="small muted">已决 '+f.resolved+' 题：主法断出 '+f.primaryIssued+'，未断 '+f.primaryHeld+'；合参断出 '+f.fusionIssued+'，未断 '+f.fusionHeld+'。待验 '+f.unresolved+' 题。</p>'+
        (f.cases.length?'<details class="audit"><summary>查看同题对照</summary><div class="body">'+f.cases.slice(-12).reverse().map(row=>'<button class="paper-link" data-ui-click="bankAction(\'openRecord\',\''+esc(row.recordId)+'\')"><span>'+esc(labels[row.effect]+' · '+row.method+' · '+row.title)+'</span></button>').join('')+'</div></details>':''))+'</section>';
  }
  function learningProgress() {
    const {submitted, reviewed, dueRecords} = practiceLearningSummary(evaluationRows());
    return {submitted, reviewed, due: dueRecords.length};
  }
  function nextSkillPractice(skills) {
    for (const {tag, entries} of skills) {
      const local = entries.filter(row => row.pack?.packId === B.pack?.packId);
      const source = local.find(row => row.score?.state === 'WRONG' && row.attemptType === 'FIRST' && !row.hintUsed) || local[0];
      const next = source && relatedReviewCard(source, [tag]);
      if (next) return next;
    }
    return null;
  }
  function coachingHTML() {
    const summary = practiceLearningSummary(evaluationRows());
    const due = summary.dueRecords[0];
    const next = due ? null : nextSkillPractice(summary.skills);
    const actionLabel = due ? '复习最早到期的一题' : next ? `练${REVIEW_TAGS[next.tag]}的新案` : '去题库选一题';
    const drillAction = esc('go('+JSON.stringify({name:'drills',returnTo:{name:'score'}})+')');
    return `<section class="card" data-practice-coaching>
      <h2>下次练什么</h2>
      <p class="small">已作答 ${summary.submitted} 条 · 已复习 ${summary.reviewed} 条 · 到期 ${summary.dueRecords.length} 条</p>
      ${summary.skills.length ? `<details class="audit"><summary>查看技能复盘记录</summary><div class="body">
        ${summary.skills.map(skill => {
          const latest = skill.entries[0];
          const title = latest.questionSnapshot?.practiceQuestion || latest.questionSnapshot?.originalQuestion || latest.cardId;
          return `<div class="practice-related">
            <p><b>${esc(REVIEW_TAGS[skill.tag])}</b> · 标记 ${skill.entries.length} 条</p>
            <p class="small muted">独立首答 ${skill.first} 条（分歧 ${skill.wrong} 条） · 提示后 ${skill.hinted} 条 · 复盘作答 ${skill.reviewAttempts} 条</p>
            <p class="small muted">已复习 ${skill.reviewed} 条 · 到期 ${skill.due} 条</p>
            <button type="button" class="paper-link" data-ui-click="bankAction('openRecord','${esc(latest.recordId)}')">回看：${esc(title)}</button>
          </div>`;
        }).join('')}
      </div></details>` : '<p class="small muted">在揭晓复盘时勾选想再练的步骤，这里会列出对应记录。</p>'}
      ${due ? `<p class="small muted">${esc(due.questionSnapshot?.practiceQuestion || due.cardId)}</p>` : ''}
      <button type="button" class="act primary" data-ui-click="bankAction('quickStudy')">${esc(actionLabel)}</button>
      <button type="button" class="act ghost" data-ui-click="${drillAction}">看专题研习</button>
    </section>`;
  }
  function renderScoreSection() {
    const agg = aggregate();
    const machine = machineCard();
    const gain=fusionGainHTML();
    if (agg.empty) return `${gain}<div class="card"><div class="spread"><h2>题库练习成绩</h2><span class="chip">0 条</span></div><div class="desc">还没有题库练习记录。先去「今日练习」练一题。</div><button class="act primary" data-ui-click="go({name:'bank'})">去练一题</button></div>${machine}`;
    const rows = agg.rows;
    const techPack = isTechEquityPack();
    const primaryRows = agg.historicalOnly ? rows : (techPack ? (agg.currentJudgmentRows || rows) : (agg.currentMethodRows || agg.currentRows || rows));
    const historicalRows = agg.historicalOnly ? [] : (agg.oldRows || []);
    const firstIndependent = primaryRows.filter((r) => r.attemptType === 'FIRST' && !r.hintUsed);
    const hinted = primaryRows.filter((r) => r.hintUsed);
    const review = primaryRows.filter((r) => r.attemptType === 'REVIEW' && !r.hintUsed);
    const fi = stateCounts(firstIndependent), hi = stateCounts(hinted), ri = stateCounts(review);
    const independentCases = new Set(firstIndependent.map((r) => r.caseId)).size;
    const binaryBucketLabel = techPack ? '股权投资判断（二元）' : '个人断事（二元）';
    const analysisBucketLabel = techPack ? '择时复盘（分析）' : '辨析分析';
    const techTotals = techPack ? {
      resolved: B.pack.cards.filter((c) => c.mode === 'BINARY' && c.label?.status === 'RESOLVED').length,
      pending: B.pack.cards.filter((c) => c.mode === 'BINARY' && c.label?.status === 'UNKNOWN').length,
      review: B.pack.cards.filter((c) => c.mode === 'ANALYSIS').length,
    } : null;
    const histFirst = historicalRows.filter((r) => r.attemptType === 'FIRST' && !r.hintUsed);
    const histHinted = historicalRows.filter((r) => r.hintUsed);
    const histReview = historicalRows.filter((r) => r.attemptType === 'REVIEW' && !r.hintUsed);
    const histCounts = { first: stateCounts(histFirst), hinted: stateCounts(histHinted), review: stateCounts(histReview), cases: new Set(histFirst.map((r) => r.caseId)).size };
    return `${gain}<div class="card">
      <div class="spread"><h2>题库练习成绩</h2><span class="chip green">${esc(agg.engine === 'practice-scorer' ? '时象评分核心' : '记录快照')}</span></div>
      <div class="small muted" style="margin-top:4px">${techPack ? '每题按所选奇门或梅花单法判断；已核判断、回款待核与择时复盘分栏，不合成“通用准确率”。' : '规则练习、个人断事、机器对照分栏；不合成“通用准确率”。同案多法与重复练习不增加独立案例数。'}</div>
      ${techTotals ? `<div class="small" style="margin-top:4px">题包 ${B.pack.cards.length} 问：${techTotals.resolved} 问已核可判 · ${techTotals.pending} 问回款待核 · ${techTotals.review} 问择时复盘。</div>` : ''}
      ${agg.error ? `<div class="small" style="color:var(--red);margin-top:4px">评分核心调用失败：${esc(agg.error)}；以下按记录快照显示。</div>` : ''}
    </div>
    ${agg.oldRows?.length ? `<div class="note">历史版本记录 ${agg.oldRows.length} 条按提交时评分快照保留，不按当前题包重算；原题、盘面、断语和复盘仍在卦例本。</div>` : ''}
    ${agg.historicalOnly ? `<div class="note">当前记录均来自历史题包版本，按提交时快照显示；加载对应题包后可重新对账。</div>` : ''}
    ${isFixturePack() ? '<div class="note">当前加载的是功能夹具：夹具记录不进入正式题库与准确率统计；下方仅显示其他题包的历史快照。</div>' : ''}
    ${(() => { const due = rows.filter(isDue); return due.length ? `<div class="card">
      <div class="spread"><h2>到期复习</h2><span class="chip orange">${due.length} 题</span></div>
      <div class="small muted" style="margin-top:4px">到期记录优先处理；复习作答不覆盖首答与首次独立成绩。</div>
      ${due.slice(0, 8).map((r) => `<div class="caseitem bankitem" role="button" tabindex="0" data-kbd-click data-ui-click="bankAction('openRecord','${esc(r.recordId)}')"><div class="t">${esc(r.questionSnapshot?.practiceQuestion || packCard(r.cardId)?.practiceQuestion || r.cardId)}</div><div class="m row"><span class="chip orange">到期</span><span class="chip">${esc(targetName(r.questionSnapshot?.targetType))}</span></div><div class="small muted" style="margin-top:2px">下次 ${esc(dateInput(r.review?.dueAtUtc))}</div></div>`).join('')}
    </div>` : ''; })()}
    ${bucketHas(agg.first.BINARY) ? bucketCard(binaryBucketLabel, agg.first.BINARY, '首次独立 · 已决二元卡') : ''}
    ${bucketHas(agg.first.RULE_APPLICATION) ? bucketCard('规则练习', agg.first.RULE_APPLICATION, B.pack?.packId === 'PBL-PRACTICE-PERSON' ? '首次独立 · 读盘卡' : '首次独立 · 规则诊断卡') : ''}
    ${bucketHas(agg.first.ANALYSIS) ? bucketCard(analysisBucketLabel, agg.first.ANALYSIS, techPack ? '首次独立 · 择时复盘不计对错' : '首次独立 · 不计对错') : ''}
    ${techPack ? `
      ${bucketHas(agg.judgmentFirst?.BINARY) ? bucketCard('股权投资判断（首次）', agg.judgmentFirst.BINARY, '单独分栏 · 已核二元') : ''}
      ${bucketHas(agg.judgmentFirst?.ANALYSIS) ? bucketCard('择时复盘（首次）', agg.judgmentFirst.ANALYSIS, '不计对错') : ''}
      ${bucketHas(agg.judgmentReview?.BINARY) ? bucketCard('股权投资判断（复盘）', agg.judgmentReview.BINARY, '同案揭晓后作答 · 不覆盖首答') : ''}
      ${bucketHas(agg.judgmentReview?.ANALYSIS) ? bucketCard('择时复盘（复盘）', agg.judgmentReview.ANALYSIS, '不计对错') : ''}
      <div class="note">股权投资题 ${agg.currentJudgmentRows?.length || 0} 条按题分栏：已核判断只判人类判断，不并入方法准确率、效度或概率结论；同案一问揭晓后，其余作答记作复盘。${agg.historicalJudgmentRows?.length ? `另 ${agg.historicalJudgmentRows.length} 条历史研习单列。` : ''}</div>
    ` : agg.judgmentFirst && bucketHas(agg.judgmentFirst.BINARY) ? `<div class="note">人物判断卡 ${agg.currentJudgmentRows?.length || 0} 条单列：只判人类判断，不并入方法准确率、效度或概率结论。${agg.historicalJudgmentRows?.length ? `另 ${agg.historicalJudgmentRows.length} 条历史研习单列，不计入默认评价。` : ''}</div>${bucketCard('人物判断（机器弃权）', agg.judgmentFirst.BINARY, '单独分栏 · 不入方法准确率')}` : ''}
    ${bucketHas(agg.hinted?.BINARY) ? bucketCard(`提示后 · ${binaryBucketLabel}`, agg.hinted.BINARY, '提示后 · 单独跑分') : ''}
    ${bucketHas(agg.hinted?.RULE_APPLICATION) ? bucketCard('提示后 · 规则练习', agg.hinted.RULE_APPLICATION, '提示后 · 单独跑分') : ''}
    ${bucketHas(agg.hinted?.ANALYSIS) ? bucketCard(`提示后 · ${analysisBucketLabel}`, agg.hinted.ANALYSIS, '提示后 · 不计对错') : ''}
    <div class="card">
      <h2>最近记录</h2>
      ${rows.slice().sort((a, b) => Date.parse(b.submittedAtUtc || 0) - Date.parse(a.submittedAtUtc || 0)).slice(0, 8).map((r) => {
        const chip = verdictChip(r);
        return `<div class="caseitem bankitem" role="button" tabindex="0" data-kbd-click data-ui-click="bankAction('openRecord','${esc(r.recordId)}')"><div class="t">${esc(r.questionSnapshot?.practiceQuestion || packCard(r.cardId)?.practiceQuestion || r.cardId)}</div><div class="m row"><span class="chip ${chip.cls}">${esc(chip.label)}</span><span class="chip">${esc(targetName(r.questionSnapshot?.targetType))}</span>${r.attemptType === 'REVIEW' ? '<span class="chip purple">复习</span>' : ''}</div><div class="small muted" style="margin-top:2px">${esc(fmtWhen(r.submittedAtUtc))}</div></div>`;
      }).join('')}
    </div>
    <details class="audit score-tech"><summary>机器对照、分栏与技术统计</summary><div class="body">
      ${eventAwareCard()}
      ${machine}
      ${!bucketHas(agg.first.BINARY) ? bucketCard(binaryBucketLabel, agg.first.BINARY, '暂无非空记录') : ''}
      ${!bucketHas(agg.first.RULE_APPLICATION) ? bucketCard('规则练习', agg.first.RULE_APPLICATION, '暂无非空记录') : ''}
      ${!bucketHas(agg.first.ANALYSIS) ? bucketCard(analysisBucketLabel, agg.first.ANALYSIS, '暂无非空记录') : ''}
      <div class="card">
        <div class="spread"><h2>作答方式分栏</h2><span class="chip">${agg.historicalOnly ? '历史快照' : `当前 ${esc(B.pack?.version || '')}`}</span></div>
        <div class="small" style="margin-top:6px">首次独立作答 ${fi.n} 条：正确 ${fi.correct} · 错误 ${fi.wrong} · 弃权 ${fi.abstained} · 未决 ${fi.unresolved}${fi.missing ? ` · 缺输入 ${fi.missing}` : ''}${fi.analysis ? ` · 辨析 ${fi.analysis}` : ''}${fi.error ? ` · 评分错误 ${fi.error}` : ''}</div>
        <div class="small">提示后作答 ${hi.n} 条：正确 ${hi.correct} · 错误 ${hi.wrong} · 弃权 ${hi.abstained} · 未决 ${hi.unresolved}${hi.missing ? ` · 缺输入 ${hi.missing}` : ''}${hi.analysis ? ` · 辨析 ${hi.analysis}` : ''}${hi.error ? ` · 评分错误 ${hi.error}` : ''}</div>
        <div class="small">复习 ${ri.n} 条：正确 ${ri.correct} · 错误 ${ri.wrong} · 弃权 ${ri.abstained} · 未决 ${ri.unresolved}${ri.missing ? ` · 缺输入 ${ri.missing}` : ''}${ri.analysis ? ` · 辨析 ${ri.analysis}` : ''}${ri.error ? ` · 评分错误 ${ri.error}` : ''}</div>
        ${bucketHas(agg.review?.BINARY) || bucketHas(agg.review?.RULE_APPLICATION) ? `<div class="small muted" style="margin-top:4px">复习 arm 已决：二元 ${agg.review.BINARY?.resolvedN || 0}（正确 ${agg.review.BINARY?.correct || 0} / 错误 ${agg.review.BINARY?.wrong || 0}）；规则 ${agg.review.RULE_APPLICATION?.resolvedN || 0}（正确 ${agg.review.RULE_APPLICATION?.correct || 0} / 错误 ${agg.review.RULE_APPLICATION?.wrong || 0}）。</div>` : ''}
        <div class="small muted" style="margin-top:6px">提示后与复习重叠时归入提示后，不重复计数。当前分栏独立案例 ${independentCases} 个（按 caseId 去重）；总记录 ${rows.length} 条${historicalRows.length ? `（当前方法 ${primaryRows.length} · 判断 ${(agg.currentJudgmentRows || []).length} · 历史 ${historicalRows.length}）` : `（其中${techPack ? '股权投资判断' : '人物判断'} ${(agg.currentJudgmentRows || []).length} 条单列）`}。</div>
        ${historicalRows.length ? `<div class="small muted" style="margin-top:4px">历史版本（按提交快照，不并入当前）：首次独立 ${histCounts.first.n} · 提示后 ${histCounts.hinted.n} · 复习 ${histCounts.review.n} · 独立案例 ${histCounts.cases}。</div>` : ''}
      </div>
      ${agg.oldRows?.length ? `<div class="note">历史版本记录 ${agg.oldRows.length} 条按提交时评分快照保留，不按当前题包重算；原题、盘面、断语和复盘仍在卦例本。</div>` : ''}
      ${agg.historicalOnly ? `<div class="note">当前记录均来自历史题包版本，按提交时快照显示；加载对应题包后可重新对账。</div>` : ''}
    </div></details>`;
  }

  function renderLibrarySection() {
    if (B.status === 'loading') return `<div class="card"><h2>研习题库</h2><div class="desc">正在加载并校验题包…</div></div>`;
    if (B.status === 'error') return `<div class="card"><h2>研习题库</h2><div class="verdict bad">未加载</div><div class="small">${esc(B.error || '')}</div><button class="act primary" data-ui-click="bankAction('reload')">重新校验</button></div>`;
    const p = B.pack;
    const integrity = B.integrity;
    const counts = integrity.actualCounts || p.manifest.counts || {};
    const domainLine = Object.entries(counts.byDomain || {}).map(([d, n]) => `${DOMAIN_ZH[d] || d} ${n} 案/${counts.cardsByDomain?.[d] || 0} 卡`).join(' · ');
    const techLib = isTechEquityPack() ? {
      resolved: p.cards.filter((c) => c.mode === 'BINARY' && c.label?.status === 'RESOLVED').length,
      pending: p.cards.filter((c) => c.mode === 'BINARY' && c.label?.status === 'UNKNOWN').length,
      review: p.cards.filter((c) => c.mode === 'ANALYSIS').length,
    } : null;
    const personLine = counts.byGroup ? `<div class="small muted" style="margin-top:2px">${Object.entries(counts.byGroup).map(([g, n]) => `${GROUP_ZH[g] || g} ${n} 案`).join(' · ')} · 方法 ${Object.entries(counts.cardsByMethod || {}).map(([m, n]) => `${METHOD_ZH[m] || m} ${n}`).join(' / ')} · 读盘 ${counts.cardsByType?.READING || 0} / 判断 ${counts.judgmentCards || 0}</div>` : '';
    const packs = B.availablePacks || [];
    const packSwitch = packs.length > 1 ? `<div class="card">
      <div class="spread"><h2>题库版本</h2><span class="chip">并行只读</span></div>
      <div class="small muted" style="margin-top:4px">此版仅附已核定题卷。已封存的旧版原断仍可回看；续做旧草稿须回到原题包。</div>
      <div class="pack-grid">${packs.map((x) => `<button type="button" class="pack-choice ${x.version === p.version ? 'on' : ''}" aria-pressed="${x.version === p.version}" data-ui-click="bankAction('switchPack','${esc(x.version)}')">${esc(x.label || x.version)}</button>`).join('')}</div>
    </div>` : '';
    return `${fixtureBannerHTML()}<details class="card library-maintenance" id="bank-maintenance"><summary>题库管理</summary><div class="body">${packSwitch}<div class="card">
      <div class="spread"><h2>研习题库</h2><span class="chip green">${esc(p.version)} · 校验通过</span></div>
      <div class="small" style="margin-top:6px">${counts.uniqueCases} 案 · ${counts.cards} 问（二元 ${counts.byMode?.BINARY || 0} / 规则 ${counts.byMode?.RULE_APPLICATION || 0} / ${techLib ? '择时复盘' : '辨析'} ${counts.byMode?.ANALYSIS || 0}）· ${techLib ? `已核 ${techLib.resolved} / 回款待核 ${techLib.pending} / 择时复盘 ${techLib.review}` : `已决 ${counts.labelValues?.RESOLVED || 0} / 未决 ${counts.labelValues?.UNKNOWN || 0}`}</div>
      <div class="small muted" style="margin-top:2px">${domainLine}</div>
      ${personLine}
      <div class="small muted" style="margin-top:4px">修订 ${esc(p.revision)} · manifest ${esc(shortHash(p.manifestSha256))} · 不改题库源文件。</div>
      <div class="small muted">${esc(p.base)}</div>
      ${integrity.countsMismatch ? `<div class="note" style="border-color:#f0c48a;color:var(--orange)">manifest 统计仍写 ${integrity.manifestCounts?.labelValues?.RESOLVED ?? '—'}/${integrity.manifestCounts?.labelValues?.UNKNOWN ?? '—'}；卡片实际 ${counts.labelValues?.RESOLVED ?? '—'}/${counts.labelValues?.UNKNOWN ?? '—'}。应用按卡片实际统计，已回传题库线程。</div>` : ''}
      ${integrity.optionLabelMismatches?.length ? `<div class="note" style="border-color:#f0c48a;color:var(--orange)"><b>题包选项/标签不一致：</b>${integrity.optionLabelMismatches.map((m) => `${esc(m.cardId)}（标签 ${esc(m.labelValue)}；引擎 ${esc(m.referenceReading || '—')}）`).join('；')}。该卡人类无法选到正确标签，暂不可练；已回传题库线程作为下一版候选。</div>` : ''}
      <div class="note">V 卷未进入应用；静态隐藏答案只作自学防偷看，不是严格盲测；EMPIRICAL_VALIDITY=${esc(p.manifest.empiricalValidity || 'NOT_ESTABLISHED')}。</div>
      <details class="audit"><summary>文件校验 ${integrity.okCount}/${integrity.total} · V guard ${integrity.vGuard}</summary><div class="body">${integrity.checks.map((c) => `· ${esc(c.path)} ${c.ok ? 'OK' : 'FAIL'} ${esc(shortHash(c.actual))}`).join('<br>')}</div></details>
      <details class="audit"><summary>应用侧适配说明</summary><div class="body">${integrity.adapter === 'CASE_BINDING_VERIFIED_IN_PACK' ? '题包 cases 已含 episodeId/subjectRef/eventRef/informationCutoffUtc；应用已校验其与 card 一致。' : 'cases 缺绑定字段；应用从同 caseId 的 card 补齐后调用。'}<br>题包声明 spoilerFields：${esc((integrity.spoilerFields || []).join(' / ') || '未声明')}；应用提交前不渲染这些字段。</div></details>
      ${isTechEquityPack() ? '' : `<button class="act ghost" data-ui-click="bankAction('downloadConsumption')">下载当前题包消费报告</button>`}
      <button class="act ghost" data-ui-click="bankAction('reload')">重新校验题包</button>
    </div>
    </div></details>
    <div class="card">
      <h2>我的备份</h2>
      <div class="small muted">保存全部原断、草稿与设置；换设备时可恢复，遇到重复记录会先让你选择。</div>
      <button class="act primary" data-ui-click="exportEncryptedBook()">加密备份</button>
      <button class="act ghost" data-ui-click="exportBook()">导出整本备份</button>
      <p class="small muted">备份包含案情与出生资料。密码备份在本机加密；普通 JSON、案笺和打印件是明文，分享前请检查。</p>
      <label class="f">恢复备份</label>
      <input type="file" accept=".json,application/json" data-ui-change="importBookFile(this)">
    </div>`;
  }

  function homeCard(featuredRows = '', toolRows = '') {
    const featuredGroup = featuredRows
      ? `<div class="home-topic-group" role="group" aria-label="时事与赛事">${featuredRows}</div>` : '';
    const toolGroup = toolRows
      ? `<div class="home-topic-group" role="group" aria-label="自练、记问与共修">${toolRows}</div>` : '';
    const primaryCue = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
    const ready = B.status === 'ready';
    const draft = ready ? latestPracticeDraft(ensureState().bankDrafts,B.pack,B.availablePacks) : null;
    const primaryAction = draft ? `bankAction('resumeHome',${JSON.stringify(draft.cardId)})` : `go({name:'bank'})`;
    let title = '开始练习';
    let subtitle = '把看盘功夫，练在实案上。';
    if (draft) {
      title = '继续练习';
      subtitle = '回到上次未完成的练习。';
    } else if (B.status === 'error') {
      title = '题库未加载';
      subtitle = '查看原因与重试';
    }
    const originals = ready ? B.pack.cards.filter(card => originOf(card).kind==='PROJECT_ORIGINAL') : [];
    return `<section class="original-home original-home-compact"><button type="button" class="home-primary" data-ui-click='${esc(primaryAction)}'><span class="home-primary-text"><b>${title}</b><small>${subtitle}</small></span>${primaryCue}</button>
      <nav class="original-topics" aria-label="练习入口">
        ${featuredGroup}
        <div class="home-topic-group" role="group" aria-label="专题练习">
          <button type="button" data-ui-click="bankAction('openTopic','v3.4.0-open.1')"><span class="home-topic-text"><b>人物事件</b><small>读命盘 · 看运限</small></span><svg class="home-topic-cue" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 3 4 4-4 4"/></svg></button>
          <button type="button" data-ui-click="bankAction('openTopic','v3.3.0-launch.1')"><span class="home-topic-text"><b>科技投资</b><small>一案五问 · 整案验断</small></span><svg class="home-topic-cue" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 3 4 4-4 4"/></svg></button>
          <button type="button" data-ui-click="bankAction('openTopic','v3.4.1-open.1')"><span class="home-topic-text"><b>求财谋事</b><small>债务 · 股票 · 预测市场</small></span><svg class="home-topic-cue" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 3 4 4-4 4"/></svg></button>
        </div>
        ${toolGroup}
      </nav>
      ${ready ? `<div class="small muted original-count">当前专题 ${new Set(originals.map(c=>c.caseId)).size} 案 · ${originals.length} 道原创题</div>` : ''}
    </section>`;
  }

  function exportMeta() {
    return B.pack ? { packId: B.pack.packId, version: B.pack.version, revision: B.pack.revision, manifestSha256: B.pack.manifestSha256 } : null;
  }
  function normalizeImportedRecord(raw) {
    if (!raw || !raw.recordId || !raw.cardId || !raw.caseId) return null;
    return {
      ...raw,
      attemptType: raw.attemptType === 'REVIEW' ? 'REVIEW' : 'FIRST',
      methodJudgments: Array.isArray(raw.methodJudgments) ? raw.methodJudgments : [],
      chartSnapshot: raw.chartSnapshot && typeof raw.chartSnapshot === 'object' ? raw.chartSnapshot : {},
      score: raw.score || null,
      review: raw.review || null,
      reviewedAt: raw.reviewedAt || null,
    };
  }

  function choosePack(version) {
    const s = ensureState();
    s.bankPackChoice = version;
    s.bankPackChoiceEpoch = PACK_CHOICE_EPOCH;
    persist();
  }
  function restoreNavigation(page) {
    const version = page.packVersion;
    if (!version) return;
    const needsLoad = B.status !== 'ready' || B.pack?.version !== version;
    if (needsLoad) {
      resetPicker();
      choosePack(version);
    }
    if (typeof page.pickerQuery === 'string') ui.pickerQuery = page.pickerQuery;
    if (needsLoad) return init(true);
  }
  async function openTopic(version, parent, query = '') {
    if (!version) return;
    resetPicker();
    ensureState().bankDisplayPrefs.pickerOrigin = 'PROJECT_ORIGINAL';
    ui.pickerQuery = query;
    choosePack(version);
    const ready = B.status === 'ready' && B.pack?.version === version;
    if (!ready) B.status = 'loading';
    go({name:'bank',packVersion:version,returnTo:parent,pickerQuery:query});
    const opened=ctx.getRoute?.();
    if (!ready) await init(true);
    return opened;
  }

  // ---------- 动作 ----------
  async function action(name, arg) {
    try {
      ensureState();
      if (activeDraft) captureInputs(activeDraft);
      if (name === 'reload') {
        sharedPackReads.clear();
        verifiedPacks.clear();
        const pending = init(true);
        rerender();
        await pending;
        return;
      }
      if (name === 'switchPack') {
        const s = ensureState();
        if (arg && (s.bankPackChoice !== arg || B.status !== 'ready' || B.pack?.version !== arg)) {
          s.bankPackChoice = arg;
          s.bankPackChoiceEpoch = PACK_CHOICE_EPOCH;
          ui.pickerTab = 'event'; ui.pickerQuery = ''; ui.pickerMethod = ''; ui.pickerMode = ''; ui.pickerStatus = ''; ui.pickerTopic = '';
          ui.expandedCases.clear();
          persist();
          // Leave the old case route before init renders a different pack.
          B.status = 'loading';
          go({name:'bank',packVersion:arg});
          await init(true);
          return;
        }
        go({ name: 'bank' });
        return;
      }
      if (name === 'resumeHome') {
        const d=ensureState().bankDrafts[arg];
        if(!d||d.submittedRecordId){toast('这道练习已结束，请到验案中回看');return;}
        if(B.pack?.version!==d.packVersion||B.pack?.packId!==d.packId)await action('switchPack',d.packVersion);
        if(B.status!=='ready'||B.pack.version!==d.packVersion||B.pack.packId!==d.packId||!packCard(d.cardId)){
          toast('原题暂时未载入，草稿仍保留');return;
        }
        if(d.caseBatchId){await action('resumeCaseBatch',d.caseBatchId);return;}
        go({name:'bankflow',cardId:d.cardId});return;
      }
      if (name === 'recordChartNote' && Array.isArray(arg)) { locateRecordNote(arg); return; }
      if (['compareOpen','compareWith','compareSide'].includes(name)) {
        const draft=activeDraft;
        if (!draft || draft.submittedRecordId) return;
        const patch=name==='compareOpen'?{open:arg===true}:name==='compareWith'?{other:arg}:{secondary:arg===true};
        draft.compareView={...draft.compareView,...patch};
        persistDraftSoon();
        if (name!=='compareOpen') rerender();
        return;
      }
      if (name === 'studyReference') { openStudyReference(arg); return; }
      if (name === 'citeQimen') {
        const choice=document.getElementById('qimen-citation')?.value;
        const draft=activeDraft;
        const selected=ui.qimenCitation;
        const item=choice==null?null:selected?.entries[Number(choice)];
        if (!item || !draft || draft.submittedRecordId || !draft.hintUsed ||
            selected.cardId!==draft.cardId || selected.key!==arg || selected.hash!==draft.charts?.[arg]?.hash) return;
        const value=selected.position+'宫 · '+item.name+' · '+item.source.title+' '+item.source.url;
        const prior=draft.temp?.basis?.[arg] ?? draft.methodJudgments?.find(row=>row.methodKey===arg)?.basis ?? '';
        inputDraft('basis',arg,[prior,'原典引用：'+value].filter(Boolean).join('\n'));
        closeSheet('replace'); rerender(); toast('已记入本法依据');
        return;
      }
      if (name === 'palace') { openPalace(arg); return; }
      if (name === 'ziweiPalace') { openZiweiPalace(arg); return; }
      if (name === 'ziweiLayer') { const d = activeDraft; if (d && ['natal', 'decadal', 'yearly'].includes(arg)) { d.ziweiLayer = arg; ensureState().bankDisplayPrefs.ziweiLayer = arg; persist(); rerender(); } return; }
      if (name === 'ziweiZoom') { const prefs = ensureState().bankDisplayPrefs; prefs.ziweiZoom = !prefs.ziweiZoom; persist(); rerender(); return; }
      if (['wxLayer','wxDate','wxClock','wxOrb','wxFilter','wxSelect','wxOpen'].includes(name) && Array.isArray(arg)) {
        const [ref,value]=arg;
        if (typeof ref!=='string' || !ref) return;
        const old=westernViews.get(ref)||{};
        if (name==='wxOpen') { westernViews.set(ref,{...old,open:value===true}); return; }
        const changed=name==='wxDate'?{date:value,layer:'transit',selected:''}:
          name==='wxClock'?{clock:value,layer:'transit',selected:''}:name==='wxOrb'?{orb:value,selected:''}:
          name==='wxLayer'?{layer:value,selected:''}:name==='wxFilter'?{filter:value,selected:''}:{selected:value};
        westernViews.set(ref,{...old,...changed,open:true});
        if (ref.startsWith('record|')) ui.openRecordBoards=ref.split('|')[1];
        rerender();
        if (name==='wxSelect') document.querySelector('[data-western-selected]')?.scrollIntoView({block:'nearest'});
        return;
      }
      if (name === 'wxNote' && Array.isArray(arg)) {
        const [ref,position]=arg, [scope,id,key]=String(ref).split('|');
        const draft=activeDraft, chart=draft?.charts?.[key];
        if (scope!=='draft' || id!==draft?.cardId || draft.submittedRecordId ||
            !draft.selectedMethods?.includes(key) || chart?.kind!=='western' || !chartNoteChoices(chart,position).length) return;
        captureInputs(draft);
        openSheet(chartNoteControls(ref+'|'+position,chart,position),'相位记注');
        return;
      }
      if (name === 'wxPoint') {
        const raw = String(arg || '');
        const cut = raw.lastIndexOf('|');
        const refKey = raw.slice(0, cut);
        const body = raw.slice(cut + 1);
        if (refKey.startsWith('record|')) ui.openRecordBoards=refKey.split('|')[1];
        ui.wxPoint = (ui.wxPoint && ui.wxPoint.refKey === refKey && ui.wxPoint.body === body) ? null : { refKey, body };
        rerender();
        return;
      }
      if (name === 'skipCard') {
        const d = ensureState().bankDrafts[arg];
        if (d) {
          const hasProgress = Number(d.step) > 1 || d.hintUsed
            || Object.keys(d.charts || {}).length || (d.methodJudgments || []).length
            || Object.values(d.temp?.basis || {}).some((v) => String(v || '').trim())
            || String(d.temp?.tradeoff || '').trim();
          if (!hasProgress) delete ensureState().bankDrafts[arg];
        }
        persist();
        activeDraft = null;
        go({ name: 'bank' });
        toast('已跳过本题，未生成记录');
        return;
      }
      if (name === 'knownCase') {
        const d = ensureState().bankDrafts[arg];
        if (d) {
          captureInputs(d);
          d.knownCase = true;
          d.attemptType = 'REVIEW';
          d.postReveal = true;
          const batch = d.caseBatchId && caseBatchById(d.caseBatchId);
          if (batch && batch.status === 'OPEN') {
            batch.knownCase = true;
            batch.attemptType = 'REVIEW';
          }
          persist();
          toast('已标记已知此案，本次按研习/复盘记录');
          rerender();
        }
        return;
      }
      if (name === 'addChartNote' || name === 'removeChartNote') {
        const d=activeDraft;
        if(!d || d.submittedRecordId)return;
        const bits=String(arg).split('|');
        const adding=name==='addChartNote', key=adding?bits[2]:bits[0];
        const chart=d.charts?.[key];
        if(!chart?.hash || !d.selectedMethods?.includes(key))return;
        const previous=d.chartNotes, saved=d.batchSavedAtUtc;
        let notes=chartNotesFor(d,key);
        if(adding) {
          const [scope,id,,position,role]=bits;
          if(scope!=='draft' || id!==d.cardId || !Object.hasOwn(BOARD_NOTE_ROLES,role))return;
          const option=document.getElementById('bank-note-symbol')?.value;
          const layer=chart.kind==='ziwei' ? d.ziweiLayer || 'natal' : 'natal';
          const selected=option==null?null:chartNoteChoices(chart,position,layer)[Number(option)];
          if(!selected)return;
          const location=chart.kind==='western' ? selected.aspectKey?'西占':planetName(position) :
            ziweiPalaceByBranch(chart,position)?.name || PALACE_NAMES[Number(position)] || position;
          notes=notes.filter(n=>!(n.position===position && n.part===selected.part && n.value===selected.value && n.layer===layer));
          if(notes.length>=24){toast('本法盘注已满，请先移除不需要的条目');return;}
          notes.push({...selected, role, location, position, layer, chartHash:chart.hash});
        }else notes=notes.filter((_,i)=>i!==Number(bits[1]));
        captureInputs(d);
        d.chartNotes={...previous,[key]:notes};d.batchSavedAtUtc=null;
        if(!persistOrWarn()){d.chartNotes=previous;d.batchSavedAtUtc=saved;return;}
        closeSheet('replace');rerender();
        if(adding)toast('已加入本法依据');
        return;
      }
      if (name === 'qimenCandidate') {
        const [scope, id, methodKey, gRaw] = String(arg).split('|');
        const draft = scope === 'draft' ? ensureState().bankDrafts[id] : null;
        const g = Number(gRaw);
        if (draft && Number.isFinite(g)) {
          draft.qimenNotes = draft.qimenNotes || {};
          const list = Array.isArray(draft.qimenNotes.candidates) ? draft.qimenNotes.candidates : [];
          draft.qimenNotes.candidates = list.includes(g) ? list.filter((x) => x !== g) : [...list, g];
          persist();
          toast(draft.qimenNotes.candidates.includes(g) ? '已记作用神候选' : '已移除用神候选');
          closeSheet();
          rerender();
        }
        return;
      }
      if (name === 'qimenCandidateAdd') {
        const d = activeDraft;
        const g = Number(document.getElementById('qimen-cand-add')?.value);
        if (d && Number.isFinite(g)) {
          d.qimenNotes = d.qimenNotes || {};
          const list = Array.isArray(d.qimenNotes.candidates) ? d.qimenNotes.candidates : [];
          if (!list.includes(g)) d.qimenNotes.candidates = [...list, g];
          persist(); rerender();
        }
        return;
      }
      if (name === 'qimenCandidateRemove') {
        const g = Number(arg);
        const d = activeDraft;
        if (d && Number.isFinite(g)) {
          d.qimenNotes = d.qimenNotes || {};
          d.qimenNotes.candidates = (d.qimenNotes.candidates || []).filter((x) => x !== g);
          persist(); rerender();
        }
        return;
      }
      if (name === 'saveQimenNotes') {
        const d = activeDraft;
        if (d) {
          captureInputs(d);
          persist();
          toast('奇门依据与应期已保存');
          rerender();
        }
        return;
      }
      if (name === 'pickerOrigin') { ensureState().bankDisplayPrefs.pickerOrigin = ORIGIN_LABELS[arg] || arg === 'ALL' ? arg : 'PROJECT_ORIGINAL'; persist(); rerender(); return; }
      if (name === 'openLibraryTopic') {
        const version=typeof arg==='string'?arg:arg?.version;
        if (!['v3.4.0-open.1','v3.3.0-launch.1','v3.4.1-open.1'].includes(version)) return;
        await openTopic(version, {name:'library'}, typeof arg?.query==='string'?arg.query:'');
        return;
      }
      if (name === 'openTopic') { await openTopic(arg); return; }
      if (name === 'drill') {
        if (!['v3.3.0-launch.1','v3.4.0-open.1'].includes(arg?.version) || typeof arg?.id!=='string') return;
        const parent={name:'drills',returnTo:ctx.getRoute?.()?.returnTo||{name:'library'}};
        const opened=await openTopic(arg.version,parent);
        if (ctx.getRoute?.()!==opened || B.status!=='ready' || B.pack.version!==arg.version) return;
        const card=packCard(arg.id);
        if (!card || cardInputMissing(card)) { toast('本案资料暂缺'); return; }
        if (!isTechEquityCard(card)) { await action('start',card.cardId); return; }
        const current=caseBatchCurrent(card.caseId);
        if (current?.status==='SEALED' && current.recordIds?.some(id=>recordById(id)?.cardId===card.cardId)) {
          await action('caseBatch',card.caseId); return;
        }
        const batch=current && current.status!=='SEALED' ? current : newCaseBatch(card.caseId,[card.cardId]);
        if (!batch.selectedCardIds.includes(card.cardId)) {
          toast('已有整案草稿，可在本案勾选这道题');
          await action('caseBatch',card.caseId); return;
        }
        await action('caseBatchCard',batch.batchId+'|'+card.cardId);
        return;
      }
      if (name === 'clearPickerFilter') { ui.pickerQuery = ''; ui.pickerMethod = ''; ui.pickerMode = ''; ui.pickerStatus = ''; ui.pickerTopic = ''; ensureState().bankDisplayPrefs.pickerOrigin = 'ALL'; persist(); rerender(); return; }
      if (name === 'pickerTab') { if (['event', 'chart', 'fusion', 'analysis'].includes(arg)) { ui.pickerTab = arg; ui.pickerTabReady = true; ui.pickerTopic=''; ui.pickerMethod=''; ui.pickerMode=''; ensureState().bankDisplayPrefs = { ...(ensureState().bankDisplayPrefs || {}), pickerTab: arg }; persist(); ui.expandedCases.clear(); rerender(); } return; }
      if (name === 'judgeMethod') {
        const d = activeDraft;
        if (d && (d.selectedMethods || []).includes(arg)) {
          const pair=validFusionComparison(packCard(d.cardId),d);
          if(pair && !pair.first && arg!==pair.key)return;
          const first = pair?.key || (d.selectedMethods || [])[0];
          ui.judgeMethod = arg;
          if (arg !== first) d.fusionViewedMethods = [...new Set([...(d.fusionViewedMethods || []), arg])];
          persist();
          rerender();
        }
        return;
      }
      if (name === 'toggleCase') {
        if (ui.expandedCases.has(arg)) ui.expandedCases.delete(arg); else ui.expandedCases.add(arg);
        rerender(); return;
      }
      if (name === 'resumeCaseBatch') {
        const batch = caseBatchById(arg);
        if (!batch) { toast('未找到本案草稿'); go({name:'bank'}); return; }
        if (B.pack?.version !== batch.packVersion) await action('switchPack',batch.packVersion);
        if (B.status === 'ready' && packCase(batch.caseId)) go(batch.status === 'SEALED' ? {name:'casebatchreveal',batchId:batch.batchId} : {name:'casebatch',caseId:batch.caseId});
        return;
      }
      if (name === 'caseBatch') {
        const batch = ensureCaseBatch(arg);
        if (batch.status === 'SEALED') go({ name: 'casebatchreveal', batchId: batch.batchId });
        else go({ name: 'casebatch', caseId: arg });
        return;
      }
      if (name === 'newCaseBatch') {
        const batch = newCaseBatch(arg);
        go({ name: 'casebatch', caseId: arg });
        return;
      }
      if (name === 'caseBatchToggle') {
        const [batchId, cardId] = String(arg).split('|');
        const batch = caseBatchById(batchId);
        if (!batch || batch.status === 'SEALED') return;
        const set = new Set(batch.selectedCardIds || []);
        if (set.has(cardId)) set.delete(cardId); else set.add(cardId);
        batch.selectedCardIds = [...set];
        batch.updatedAtUtc = nowIso();
        persist(); rerender(); return;
      }
      if (name === 'caseBatchSelectAll') {
        const [batchId, mode] = String(arg).split('|');
        const batch = caseBatchById(batchId);
        if (!batch || batch.status === 'SEALED') return;
        const all = B.pack.cards.filter((c) => c.caseId === batch.caseId).map((c) => c.cardId);
        batch.selectedCardIds = mode === 'none' ? [] : all;
        batch.updatedAtUtc = nowIso();
        persist(); rerender(); return;
      }
      if (name === 'caseBatchCard') {
        const [batchId, cardId] = String(arg).split('|');
        const batch = caseBatchById(batchId);
        if (!batch) { toast('本案封存批次不存在'); return; }
        if (batch.status === 'SEALED') { go({ name: 'casebatchreveal', batchId }); return; }
        if (!(batch.selectedCardIds || []).includes(cardId)) { toast('先勾选这道题'); return; }
        caseBatchDraft(batch, cardId, true);
        go({ name: 'casebatchcard', batchId, cardId });
        return;
      }
      if (name === 'saveBatchCard') { await saveBatchCard(activeDraft, arg); return; }
      if(name==='revealPending'){const pending=revealPending(arg,{loadPack:true});rerender();await pending;return;}
      if (name === 'sealCaseBatch') { await sealCaseBatchById(arg); return; }
      if (name === 'pickerTopic') {
        ui.pickerTopic = String(arg || '');
        ui.pickerQuery = '';
        if(ui.pickerMethod&&!pickerModeCards().some(c=>c.targetType===ui.pickerTopic&&c.method===ui.pickerMethod))ui.pickerMethod='';
        rerender(); return;
      }
      if (name === 'pickerQuery') { updatePickerQuery(arg);return; }
      if (name === 'pickerFilter') {
        ui.pickerQuery = document.getElementById('bank-q')?.value || '';
        ctx.rememberPickerQuery(ui.pickerQuery);
        ui.pickerMethod = document.getElementById('bank-method')?.value || '';
        ui.pickerMode = document.getElementById('bank-mode')?.value || '';
        ui.pickerStatus = document.getElementById('bank-status')?.value || '';
        const topicEl = document.getElementById('bank-topic');
        if (topicEl) ui.pickerTopic = topicEl.value || '';
        rerender(); return;
      }
      if (name === 'downloadConsumption') {
        try {
          const v = B.pack?.version;
          const files = { 'v3.1.3': 'PACK-CONSUMPTION-PERSON-v3.1.3.json', 'v3.1.2': 'PACK-CONSUMPTION-PERSON-v3.1.3.json', 'v3.1.1': 'PACK-CONSUMPTION-PERSON-v3.1.1.json', 'v3.1.0': 'PACK-CONSUMPTION-PERSON.json', 'v3.0.2': 'PACK-CONSUMPTION-v3.0.2.json', 'v3.0.1': 'PACK-CONSUMPTION-v3.0.1.json' };
          const file = files[v] || 'PACK-CONSUMPTION.json';
          const raw = await fetchText(`${PACK_ROOT}${file}`);
          ctx.downloadJson(file, JSON.parse(raw));
        } catch (e) { toast('消费报告不可用：' + e.message); }
        return;
      }
      if (name === 'start') {
        const card = packCard(arg);
        if (!card) { toast('这张卡不在当前题包，请先在题库切换题包'); return; }
            if (card.__optionLabelMismatch) {
          openSheet(`<div class="verdict neutral">题包待修</div><div class="small">${esc(card.cardId)}</div><div class="note">该卡的标签不在选项里，人类无法选到正确标签；应用暂不开放计分练习，避免产生无法答对的错题记录。该卡的不一致已回传题库线程作为下一版候选。</div>`, '题包待修');
          return;
        }
        stashSupersededDraft(arg);
        const draft = ensureState().bankDrafts[arg];
        const latest = latestRecord(arg);
        if (draft && !draft.submittedRecordId) {
          if (draft.packVersion !== B.pack.version) {
            // 恢复跨版本草稿时先比较 chartIdentity：core 变新建盘，payload 变仅刷新视图。
            try { await ensureCharts(draft, card); } catch (e) { draft.chartError = e.message; persist(); }
          }
          go({ name: 'bankflow', cardId: arg });
          return;
        }
        if (latest && latest.pack?.packId === (B.pack?.packId || null) && latest.pack?.version === (B.pack?.version || null)) { go({ name: 'bankdetail', recordId: latest.recordId }); return; }
        go({ name: 'bankflow', cardId: arg });
        return;
      }
      if (name==='reviewBoard'||name==='reviewNoteFocus') {
        const selector=name==='reviewBoard'?'[data-record-board]':'[data-review-record]';
        const found=[...document.querySelectorAll(selector)].find(e=>(e.dataset.recordId||e.dataset.reviewRecord)===arg);
        if(found){
          for(let node=found;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
          if(name==='reviewNoteFocus')found.focus({preventScroll:true});
          found.scrollIntoView({block:'center'});
        }
        return;
      }
      if (name === 'openRecord') { go({ name: 'bankdetail', recordId: arg }); return; }
      if (name === 'again') {
        if (!packCard(arg)) { toast('这张卡不在当前题包，请先在题库切换题包'); return; }
        getDraft(arg, true); go({ name: 'bankflow', cardId: arg }); return;
      }
      if (name === 'quickStudy') {
        const {dueRecords, skills} = practiceLearningSummary(evaluationRows());
        if (dueRecords.length) { go({name:'bankdetail', recordId:dueRecords[0].recordId}); return; }
        const next = nextSkillPractice(skills);
        if (next) { await action('start', next.card.cardId); return; }
        go({name:'bank'});
        return;
      }
      if (name === 'nextCaseReview') {
        const record = recordById(arg);
        if (!record || unavailableResult(record)) return;
        const next = sameCaseReviewCard(record);
        if (!next) { toast('本案没有可继续的题'); return; }
        const drafts = ensureState().bankDrafts;
        const existing = drafts[next.cardId];
        const draft = existing && !existing.submittedRecordId ? existing : newDraft(next.cardId, true);
        const prior = uniqueRecords([...casePriorRecords(record.caseId), record]);
        const result = commitState(ensureState(), persistOrWarn, () => {
          drafts[next.cardId] = {...draft, knownCase:true, attemptType:'REVIEW', postReveal:true,
            priorRecordIds: [...new Set([...(draft.priorRecordIds || []), ...prior.map(row => row.recordId)])],
            priorEventCards: [...new Set([...(draft.priorEventCards || []), ...prior.map(row => row.cardId)])]};
        });
        if (result.ok) go({name:'bankflow', cardId:next.cardId});
        return;
      }
      if (name === 'saveReview' || name === 'saveReviewNext') {
        const record = recordById(arg);
        if (!record || unavailableResult(record)) return;
        const panel = [...document.querySelectorAll('[data-practice-review]')].find(node => node.dataset.practiceReview === arg);
        if (!panel) return;
        const read = name => panel.querySelector(`[name="practice-review-${name}"]`)?.value || '';
        const due = read('due');
        const dueAt = new Date(`${due}T10:00:00+08:00`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || !Number.isFinite(dueAt.getTime()) || dueAt.toISOString().slice(0, 10) !== due) {
          toast('请选择有效的到期复习日');
          return;
        }
        const tags = distinctReviewTags([...panel.querySelectorAll('input[name="practice-review-tag"]:checked')].map(el => el.value));
        if (name === 'saveReviewNext' && !tags.length) { toast('请勾选一项想再练的步骤'); return; }
        const prior = record.review;
        const hadReview = Object.hasOwn(record, 'review');
        let ok = false;
        record.review = {...prior, completedAtUtc:prior?.dueAtUtc===dueAt.toISOString()?reviewCompleted(record):null, dueAtUtc:dueAt.toISOString(), topic:read('topic'), note:read('note'), tags, savedAtUtc:nowIso()};
        try { ok = persistOrWarn() === true; }
        finally {
          if (!ok && hadReview) record.review = prior;
          else if (!ok) delete record.review;
        }
        if (!ok) { toast('保存失败：复盘未写入本机'); return; }
        const next = relatedReviewCard(record, tags);
        if (name === 'saveReviewNext' && next) {
          toast(`复盘已存，练${REVIEW_TAGS[next.tag]}`);
          await action('start', next.card.cardId);
          return;
        }
        const message = tags.length && !next ? '复盘已保存。' + noLearningMatch : '复盘与到期日已保存';
        const feedback = panel.querySelector('[data-review-feedback]');
        if (feedback) feedback.textContent = message;
        toast(message);
        return;
      }
      if (name === 'markReviewed') {
        const record = recordById(arg);
        if (!record||unavailableResult(record)||reviewCompleted(record)) return;
        const at=nowIso();
        const result=commitState(ensureState(),persistOrWarn,()=>{
          const prior=record.review||{};
          record.reviewedAt=at;
          record.review={...prior,completedAtUtc:at,history:[...(prior.history||[]),{dueAtUtc:prior.dueAtUtc||null,completedAtUtc:at}]};
        });
        toast(result.ok ? '已标记复习' : result.error);
        rerender();
        return;
      }
      if (name === 'postReveal') {
        const record = recordById(arg);
        if (!record||pendingAnswer(record)) return;
        const methodKey = document.getElementById('post-method')?.value || 'PACK_QIMEN';
        const value = String(document.getElementById('post-value')?.value || '').trim();
        const note = String(document.getElementById('post-note')?.value || '').trim();
        if (!value) { toast('填写判断'); return; }
        if (!note) { toast('写一句复盘依据'); return; }
        const def = methodDef(methodKey);
        record.methodJudgments = record.methodJudgments || [];
        record.methodJudgments.push({
          methodKey, methodName: def?.name || methodKey, school: def?.school || '',
          provenance: 'POST_REVEAL', judgment: value, basis: note, postReveal: true, savedAtUtc: nowIso(),
        });
        record.postRevealAdded = true;
        const ok = persistOrWarn();
        toast(ok ? '已补记（复盘，不改原评分）' : '保存失败：复盘补记未写入本机');
        rerender();
        return;
      }
      const draft = activeDraft;
      if (!draft) { toast('没有进行中的练习'); return; }
      const card = packCard(draft.cardId);
      if (draft.caseBatchId && ['methodValue','finalValue','toggleMethod','toggleSchool','setSource','addSiblingMethod','removeSiblingMethod'].includes(name)) draft.batchSavedAtUtc = null;
      if (name === 'fusionMain' && !draft.fusionEntry && fusionEligibleMethods(card,draft).includes(arg)) {
        draft.fusionPrimaryChoice=arg;persist();rerender();return;
      }
      if (name === 'fusionReason' && Object.hasOwn(FUSION_REASONS,arg)) {
        captureInputs(draft);
        if(draft.fusionReason===arg)delete draft.fusionReason;else draft.fusionReason=arg;
        draft.batchSavedAtUtc=null;
        persist();rerender();return;
      }
      if (name === 'step') {
        const n = Number(arg);
        if(n===3)prepareFusionComparison(card,draft);
        if (n === 2) { try { await ensureCharts(draft, card); } catch (e) { draft.chartError = e.message; } }
        draft.step = n;
        persist();
        rerender();
        window.scrollTo(0, 0);
        const rail = document.querySelector('.bank-steps');
        if (rail) { rail.setAttribute('tabindex', '-1'); rail.focus({ preventScroll: true }); }
        return;
      }
      if (name === 'freeze') { try { await ensureCharts(draft, card); } catch (e) { draft.chartError = e.message; } persist(); rerender(); return; }
      if (name === 'toggleMethod') {
        if (!availableMethods(card).some((m) => m.key === arg)) { toast('该法不可用'); return; }
        invalidateSynthesis(draft);
        if (draft.selectedMethods.includes(arg)) draft.selectedMethods = draft.selectedMethods.filter((k) => k !== arg);
        else draft.selectedMethods.push(arg);
        try { await ensureCharts(draft, card); } catch (e) { draft.chartError = e.message; }
        persist();
        rerender();
        return;
      }
      if (name === 'toggleSchool') {
        const defs = availableMethods(card).filter((d) => d.school === arg);
        if (!defs.length) { toast('该法不可用'); return; }
        invalidateSynthesis(draft);
        const keys = defs.map((d) => d.key);
        const on = keys.some((k) => (draft.selectedMethods || []).includes(k));
        if (on) {
          draft.selectedMethods = (draft.selectedMethods || []).filter((k) => !keys.includes(k));
          for (const k of keys) dropMethodState(draft, k);
        } else {
          const primary = primarySourceOf(defs);
          if (isTechEquityCard(card) && draft.caseBatchId) draft.selectedMethods = [];
          if (primary && !draft.selectedMethods.includes(primary.key)) draft.selectedMethods.push(primary.key);
        }
        try { await ensureCharts(draft, card); } catch (e) { draft.chartError = e.message; }
        persist();
        rerender();
        return;
      }
      if (name === 'setSource') {
        const [school, key] = String(arg).split('|');
        const defs = availableMethods(card).filter((d) => d.school === school);
        if (!defs.some((d) => d.key === key)) { toast('该盘源不可用'); return; }
        if(draft.selectedMethods.includes(key))return;
        invalidateSynthesis(draft);
        const keys = defs.map((d) => d.key);
        draft.selectedMethods = (draft.selectedMethods || []).filter((k) => !keys.includes(k));
        for (const k of keys) if (k !== key) dropMethodState(draft, k);
        if (!draft.selectedMethods.includes(key)) draft.selectedMethods.push(key);
        try { await ensureCharts(draft, card); } catch (e) { draft.chartError = e.message; }
        persist();
        rerender();
        return;
      }
      if (name === 'addSiblingMethod') {
        const [key, siblingCardId] = String(arg).split('|');
        const sibling = packCard(siblingCardId);
        if (!sibling || !key) { toast('同题方法卡不可用'); return; }
        if (!siblingMethodCandidates(card).some((s) => s.methodKey === key && s.card.cardId === siblingCardId)) { toast('该卡不是同题方法'); return; }
        invalidateSynthesis(draft);
        draft.methodCards = draft.methodCards || {};
        draft.methodCards[key] = siblingCardId;
        if (!draft.selectedMethods.includes(key)) draft.selectedMethods.push(key);
        try { await ensureCharts(draft, card); } catch (e) { draft.chartError = e.message; }
        persist();
        rerender();
        return;
      }
      if (name === 'removeSiblingMethod') {
        const key = String(arg);
        if (!draft.methodCards?.[key]) return;
        draft.selectedMethods = (draft.selectedMethods || []).filter((k) => k !== key);
        dropMethodState(draft,key);
        persist();
        rerender();
        return;
      }
      if (name === 'drillGuidance') {
        const lesson=drillLesson(card.cardId,draft.packVersion);
        if (!lesson || draft.submittedRecordId) return;
        captureInputs(draft);
        const old={lessonViewed:draft.lessonViewed,hintUsed:draft.hintUsed};
        Object.assign(draft,{lessonViewed:true,hintUsed:true});
        if (!persistOrWarn()) { Object.assign(draft,old); return; }
        openSheet(drillLessonHTML(lesson,esc)+'<p class="small muted">本次按提示后作答记录。</p>','本题研习');
        return;
      }
      if (name === 'hint') { draft.hintUsed = true; draft.hintText = hintFor(card); persist(); rerender(); return; }
      if (name === 'meihuaDirection') {
        const [scope,cardId,key]=String(arg).split('|');
        const chart=draft.charts?.[key];
        if(scope!=='draft'||cardId!==draft.cardId||chart?.kind!=='meihua'||!chart.hash||draft.submittedRecordId)return;
        const result=commitState(ensureState(),persistOrWarn,()=>{
          draft.hintUsed=true;
          draft.meihuaHints=[...new Set([...(draft.meihuaHints||[]),chart.hash])];
        });
        if(!result.ok)toast(result.error);
        rerender();return;
      }
      if (name === 'methodValue') {
        const [key, value] = String(arg).split('|');
        draft.methodDraft = draft.methodDraft || {};
        draft.methodDraft[key] = value;
        if(draft.synthesis)invalidateSynthesis(draft);
        persist();
        rerender();
        focusAnswer('methodValue', `${key}|${value}`);
        return;
      }
      if (name === 'finalValue') {
        draft.synthesisDraft = arg;
        persist();
        rerender();
        focusAnswer('finalValue', arg);
        return;
      }
      if(name==='methodSource'){
        if(sealingOriginal||draft.submittedRecordId)return;const [key,presetId]=String(arg).split('|');
        if(!draft.selectedMethods.includes(key)||presetId==='__CURRENT')return;
        const preset=S().chartPresets?.find(p=>p.id===presetId);if(presetId&&!preset)return;
        captureInputs(draft);const prior=structuredClone(draft);
        draft.methodSources={...draft.methodSources,[key]:methodSnapshot(preset,bankMethodActual(draft,key))};
        draft.methodJudgments=(draft.methodJudgments||[]).filter(m=>m.methodKey!==key);
        invalidateSynthesis(draft);
        if(!await persistDraft(draft)){for(const k of Object.keys(draft))delete draft[k];Object.assign(draft,prior);toast('来源未能保存');}
        rerender();return;
      }
      if (name === 'saveMethod') { if(!sealingOriginal)await saveMethod(draft, arg); return; }
      if (name === 'submitSingle') { await submitSingle(draft, arg); return; }
      if (name === 'submit') { await submit(draft, false); return; }
      if (name === 'submitMissing') { await submit(draft, true); return; }
      toast('未知操作：' + name);
    } catch (e) {
      console.error('BANK_ACTION_FAILED', name, e);
      toast('操作失败：' + e.message);
    }
  }

  function openStudyReference(arg) {
    const [scope,id,key,position]=String(arg).split('|');
    const draft=scope==='draft'?ensureState().bankDrafts[id]:null;
    const chart=draft?.charts?.[key]||(scope==='record'?recordById(id)?.chartSnapshot?.[key]:null);
    if(!chart){toast('本盘资料尚未保存');return;}
    if(draft){
      captureInputs(draft);
      const prior={hintUsed:draft.hintUsed,referenceUses:draft.referenceUses};
      draft.hintUsed=true;draft.referenceUses=[...(draft.referenceUses||[]),{key,position,atUtc:nowIso(),version:'YUNJI_REFERENCES_1'}];
      if(!persistOrWarn()){Object.assign(draft,prior);return;}
    }
    let html='', citation='';
    if(chart.kind==='ziwei') {
      const index=chart.palaces.findIndex(p=>p.branch===position);
      html=flightHTML(chart,index,target=>`bankAction('studyReference','${scope}|${id}|${key}|${chart.palaces[target].branch}')`);
    }else if(chart.kind==='meihua'){
      try{html=hexReferenceHTML({...chart,ben:hexagramFromBits(chart.ben.bits),bian:hexagramFromBits(chart.bian.bits)});}catch{html='<p>卦象资料不完整。</p>';}
    }else if(chart.kind==='qimen'){
      const raw={tianPan:{},diPan:{},baMen:{},jiuXing:{},xunShou:/[戊己庚辛壬癸]$/.test(chart.xunshou||'')?chart.xunshou.slice(-1):null,siZhu:{day:chart.fourPillars?.[2],time:chart.fourPillars?.[3]}};
      for(const p of chart.palaces||[]){raw.tianPan[p.palace]=p.heavenStem;raw.diPan[p.palace]=p.earthStem;raw.baMen[p.palace]=p.gate;raw.jiuXing[p.palace]=p.star;}
      html=qimenReferenceHTML({raw},Number(position));
      if (draft && !draft.submittedRecordId) {
        try {
          const ref=qimenReferences({raw},Number(position));
          const entries=[...ref.keying.filter(row=>row.canonicalPairBound && !row.uncertainties.length)
            .map(row=>({name:row.inputStems.upper+'加'+row.inputStems.lower+' · '+row.name,source:row.source})),
            ...ref.profiles.flatMap(profile=>profile.rules)];
          ui.qimenCitation={cardId:id,key,position,hash:chart.hash,entries};
          if (entries.length) citation=`<label class="f" for="qimen-citation">引用到本法依据</label>
            <select id="qimen-citation">${entries.map((item,index)=>`<option value="${index}">${esc(item.name+' · '+item.source.title)}</option>`).join('')}</select>
            <button type="button" class="act ghost" data-qimen-cite data-ui-click="bankAction('citeQimen','${esc(key)}')">记入依据</button>`;
        } catch {}
      }
    }
    openSheet(`${draft?'<p class="small muted">已记为提示后练习。</p>':''}${html||'<p>此盘暂未接参考资料。</p>'}
      ${citation}`, '原典与盘面参考');
  }
  function chartNotesFor(draft,key) {
    const hash=draft.charts?.[key]?.hash;
    return hash && Array.isArray(draft.chartNotes?.[key]) ? draft.chartNotes[key].filter(x=>x.chartHash===hash) : [];
  }
  function chartNoteChoices(chart, position, layer = 'natal') {
    if(chart.kind==='western'){
      if (typeof position==='string' && /^(N|T):/.test(position)) {
        const natal=position.startsWith('N:');
        const row=(natal?natalAspects(chart.points):chart.transits||[]).find(item=>aspectKey(item)===position.slice(2));
        if (!row) return [];
        const names={conjunction:'合相',sextile:'六合',square:'刑相',trine:'拱相',opposition:'冲相'};
        const value=[planetName(row.transit),names[row.aspect]||row.aspect,planetName(row.natal),
          Number.isFinite(Number(row.orb))?'容许度 '+Number(row.orb).toFixed(2)+'°':'',row.phase||''].filter(Boolean).join(' · ');
        return [{part:natal?'本命相位':'行运相位',value,aspectKey:aspectKey(row)}];
      }
      const point=(chart.points||[]).find(p=>p.body===position);
      if(!point)return [];
      const name=body=>WESTERN_BODY_CN[body]||body;
      const value=[name(point.body),point.sign,point.degInSign!=null?point.degInSign+'°':'',point.house?'第 '+point.house+' 宫':''].filter(Boolean).join(' ');
      const transits=(chart.transits||[]).filter(a=>a.transit===position||a.natal===position);
      return [{part:'行星',value},...transits.map(a=>({part:'行运相位',
        value:[name(a.transit),a.aspect,name(a.natal),a.orb!=null?'容许度 '+a.orb+'°':''].filter(Boolean).join(' ')}))];
    }
    if(chart.kind==='ziwei' || chart.soulBranch) {
      const p=ziweiPalaceByBranch(chart,position);
      if(!p)return [];
      const mods=(layer==='decadal'?chart.decadal:layer==='yearly'?chart.yearly:null)?.mutagen||[];
      return [{part:'宫位',value:p.name+'（'+p.branch+'）'},...(p.majorStars||[]).map(s=>({part:'主星',value:s})),
        ...mods.flatMap((s,i)=>(p.majorStars||[]).includes(s)?[{part:(layer==='decadal'?'大限':'流年')+'四化',value:s+'化'+ZIWEI_MUT_LETTERS[i]}]:[])];
    }
    const p=(chart.palaces||[]).find(x=>Number(x.palace)===Number(position));
    if(!p)return [];
    return [{part:'宫位',value:PALACE_NAMES[p.palace]}, {part:'八门',value:p.gate}, {part:'九星',value:p.star},
      {part:'天盘干',value:normalizeCell(p.heavenStem)}, {part:'地盘干',value:normalizeCell(p.earthStem)}, {part:'暗干',value:normalizeCell(p.hiddenStem)}
    ].filter(o=>o.value && o.value!=='—');
  }
  function chartNoteControls(ref, chart, position, layer) {
    if(!ref.startsWith('draft|'))return '';
    const choices=chartNoteChoices(chart,position,layer);
    if(!choices.length)return '';
    const saved=choices.map((o,i)=>'<option value="'+i+'">'+esc(o.part+' · '+o.value)+'</option>').join('');
    return '<div class="practice-note-controls"><label class="f" for="bank-note-symbol">盘上记注</label>'+
      '<select id="bank-note-symbol">'+saved+'</select><div class="practice-choice-row">'+
      Object.entries(BOARD_NOTE_ROLES).map(([k,v])=>'<button type="button" class="act ghost" data-board-note-role="'+k+'" data-ui-click="bankAction(\'addChartNote\',\''+esc(ref+'|'+k)+'\')">'+v+'</button>').join('')+'</div></div>';
  }
  function boardNoteLine(n) {
    const name=Object.hasOwn(BOARD_NOTE_ROLES,n.role)?BOARD_NOTE_ROLES[n.role]:'盘注';
    return name+' · '+n.location+(n.part==='宫位'?'':' · '+n.part+' '+n.value);
  }
  function chartNotesHTML(draft,key) {
    const notes=chartNotesFor(draft,key);
    if(!notes.length)return '';
    return '<ul class="practice-board-notes" aria-label="盘上记注">'+notes.map((n,i)=>
      '<li><span>'+esc(boardNoteLine(n))+'</span><button type="button" class="chip" aria-label="移除此条盘注" data-ui-click="bankAction(\'removeChartNote\',\''+esc(key+'|'+i)+'\')">移除</button></li>').join('')+'</ul>';
  }
  function openZiweiPalace(arg) {
    const [scope, id, methodKey, branch] = String(arg).split('|');
    let chart = null;
    if (scope === 'draft') chart = ensureState().bankDrafts[id]?.charts?.[methodKey] || null;
    else if (scope === 'record') chart = recordById(id)?.chartSnapshot?.[methodKey] || null;
    if (!chart) { toast('紫微盘不存在'); return; }
    const p = ziweiPalaceByBranch(chart, branch);
    if (!p) { toast('该宫未列'); return; }
    const card = scope === 'draft' ? packCard(id) : (recordById(id) ? packCard(recordById(id).cardId) : null);
    const hideDec = card?.targetType === 'ZIWEI_DECADAL_PALACE';
    const opp = ziweiPalaceByBranch(chart, ZIWEI_OPPOSITE[branch]);
    const sfDetail = ziweiSanfangDetail(chart, branch);
    const sf = sfDetail.length
      ? sfDetail.map((x) => `${x.name || '—'}(${x.branch || '—'})${(x.majorStars || []).length ? ` · ${x.majorStars.join('、')}` : ' · 空宫'}`)
      : ziweiSanfang(branch).map((b) => { const x = ziweiPalaceByBranch(chart, b); return x ? `${x.name}(${b})` : b; });
    const stars = (p.majorStars || []).map((s) => `${esc(s)}${ziweiMutBadges(s, chart)}`).join('、') || '空宫';
    const layerTags = [branch === chart.soulBranch ? '命宫' : '', branch === chart.bodyBranch ? '身宫' : '', !hideDec && branch === chart.decadal?.natalBranch ? '大限落宫' : ''].filter(Boolean).join(' · ') || '—';
    const hasMinor = (chart.palaces || []).some((x) => Array.isArray(x.minorStars) && x.minorStars.length);
    const hasBrightness = (chart.palaces || []).some((x) => x.brightness != null || x.starBrightness != null || x.majorStarBrightness != null);
    const studyRef = `${scope}|${id}|${methodKey}|${branch}`;
    const draft = scope === 'draft' ? ensureState().bankDrafts[id] : null;
    if (draft && !draft.submittedRecordId) {
      draft.ziweiFocus ??= {};
      const layer=draft.ziweiLayer||'natal';
      const previous=draft.ziweiFocus[methodKey];
      const views=previous?.layer?{[previous.layer]:previous}:previous;
      draft.ziweiFocus[methodKey]={...views,[layer]:{branch,hash:chart.hash,layer}};
      const grid = document.activeElement?.closest('.zw-grid') || document.querySelector('.method-chart .zw-grid') || document.querySelector('.zw-grid');
      const focused = new Set(sfDetail.map(x=>x.branch));
      for (const cell of grid?.querySelectorAll('[data-ziwei-branch]') || []) {
        cell.classList.toggle('zw-picked',cell.dataset.ziweiBranch===branch);
        cell.classList.toggle('zw-sanfang',focused.has(cell.dataset.ziweiBranch));
      }
      const focusText=grid?.querySelector('[data-ziwei-focus]');
      if(focusText)focusText.textContent='三方四正 '+sf.join(' · ');
      persistDraftSoon();
    }
    const missing = [
      !hasMinor ? '杂曜' : '',
      !hasBrightness ? '星曜亮度' : '',
      !Array.isArray(chart.decadal?.ageRange) || !chart.decadal.ageRange.length ? '大限年龄段' : '',
      chart.decadal?.decadalOrder == null ? '大限次序' : '',
      !chart.fiveElementsClass ? '五行局' : '',
    ].filter(Boolean);
    openSheet(`<div class="meta"><b>${esc(p.name)} ${esc(p.stem || '')}${esc(p.branch || '')}</b> ｜ 主星 ${stars} ｜ ${esc(layerTags)}</div>
      <div class="meta">对宫：${opp ? `${esc(opp.name)}(${esc(opp.branch)}) · ${esc((opp.majorStars || []).join('、') || '空宫')}` : '题包未提供'}</div>
      <div class="meta">三方四正：${esc(sf.join(' · '))}</div>
      <div class="meta">五行局：${esc(chart.fiveElementsClass || '题包未提供')} ｜ 大限：${esc(chart.decadal?.decadalLabel || '题包未提供')}</div>
      ${chartNoteControls(studyRef,chart,branch,draft?.ziweiLayer)}
      <div class="meta">四化：${chart.yearly ? `年 ${esc((chart.yearly.mutagen || []).join(' '))}` : '年 题包未提供'}${chart.decadal ? ` ｜ 限 ${esc((chart.decadal.mutagen || []).join(' '))}` : ' ｜ 限 题包未提供'}</div>
      <button class="act ghost" data-ui-click="bankAction('studyReference','${esc(studyRef)}')">${scope==='draft'?'查看宫干飞化（提示）':'查看宫干飞化'}</button>
      ${p.sanfangSizheng ? `<details class="audit"><summary>题包三方四正字段</summary><div class="body">${['target', 'opposite', 'wealth', 'career'].map((k) => p.sanfangSizheng[k] ? `${esc(p.sanfangSizheng[k].name)}(${esc(p.sanfangSizheng[k].branch)}) · ${esc((p.sanfangSizheng[k].majorStars || []).join('、') || '空宫')}` : '').filter(Boolean).join('<br>')}</div></details>` : ''}
      <div class="note" style="margin-top:6px">${missing.length ? `题包未提供：${missing.join('、')}；` : '本宫所需字段已由题包提供；'}应用不自行补算另一套口径。</div>`, '紫微宫位');
  }
  function openPalace(arg) {
    const [scope, id, methodKey, gRaw] = String(arg).split('|');
    const g = Number(gRaw);
    let chart = null;
    let draft = null;
    let record = null;
    if (scope === 'draft') { draft = ensureState().bankDrafts[id] || null; chart = draft?.charts?.[methodKey] || null; }
    else if (scope === 'record') { record = recordById(id); chart = record?.chartSnapshot?.[methodKey] || null; }
    if (!chart) { toast('盘面不存在'); return; }
    const p = (chart.palaces || []).find((x) => Number(x.palace) === g);
    if (!p) { toast('该宫未列'); return; }
    if (draft && !draft.submittedRecordId) {
      draft.qimenFocus={...draft.qimenFocus,[methodKey]:{hash:chart.hash,position:g}};
      const grid=document.activeElement?.closest('.qm-grid');
      for (const cell of grid?.querySelectorAll('[data-qimen-palace]')||[]) {
        cell.classList.toggle('qm-picked',Number(cell.dataset.qimenPalace)===g);
      }
      persistDraftSoon();
    }
    const cand = draft?.qimenNotes?.candidates?.includes(g) || false;
    const card = chart.sourceCardId ? packCard(chart.sourceCardId) : (scope === 'draft' ? packCard(id) : (record ? packCard(record.cardId) : null));
    const binding = qimenBindingFor(card, chart, methodKey, record, draft);
    const ruleNote = binding?.status === 'BOUND'
      ? '结构性规则按题包规则对象（天盘干 + 主口径 / 备口径）渲染；显示的是本盘、本卡的绑定结果。'
      : binding?.status === 'SNAPSHOT_MISSING'
        ? '本记录保存时未含规则绑定快照；只恢复原盘，不回填当前规则版本。'
        : `结构性规则：${binding?.message || binding?.detail || '无法判断规则是否适用'}；本宫不自行推断。`;
    openSheet(`<div class="meta"><b>${esc(PALACE_NAMES[g] || g)}</b> ｜ 八神 ${esc(p.god || '—')} ｜ 九星 ${esc(p.star || '—')} ｜ 八门 ${esc(p.gate || '—')}</div>
      <div class="meta">天盘干：${esc(normalizeCell(p.heavenStem) || '题包未提供')} ｜ 地盘干：${esc(normalizeCell(p.earthStem) || '题包未提供')} ｜ 暗干：${esc(normalizeCell(p.hiddenStem) || '题包未提供')}</div>
      <div class="meta">标记：${esc([p.dayMarker ? `日${p.dayMarker}` : '', p.timeMarker ? `时${p.timeMarker}` : ''].filter(Boolean).join(' ') || '—')}</div>
      ${chartNoteControls(arg,chart,g)}
      ${rulePalaceHTML(binding, g)}
      <button class="act ghost" data-ui-click="bankAction('studyReference','${esc(arg)}')">${scope==='draft'?'查原典（提示）':'查原典'}</button>
      ${draft ? `<button class="act ${cand ? 'primary' : 'ghost'}" data-ui-click="bankAction('qimenCandidate','${scope}|${id}|${methodKey}|${g}')">${cand ? '已记作用神候选' : '记作候选用神'}</button>` : ''}
      <div class="note" style="margin-top:6px">${esc(ruleNote)}</div>
      <div class="small muted" style="margin-top:4px">断法依据、支持/相悖条件与应期窗口在第 3 步记录。</div>`, '宫位详情');
  }
  return {
    init, statusLine, homeCard, coachingHTML, learningProgress,
    renderPicker, renderFlow, renderDetail,
    renderCasesSection, renderCaseBatch, renderCaseBatchCard, renderCaseBatchReveal, renderScoreSection, renderLibrarySection,
    exportMeta, normalizeImportedRecord,
    action, openPalace, inputDraft, flushDraft, restoreNavigation,
    packInfo: () => ({ status: B.status, version: B.pack?.version || null, packId: B.pack?.packId || null, scoringRevision: B.pack?.scoringRevision || null, fixturePack: !!B.pack?.fixturePack }),
    eventAwareResult: () => { const d = eventAwareSummary(); return d && d.result ? d.result : null; },
    get state() { return B; },
  };
}
