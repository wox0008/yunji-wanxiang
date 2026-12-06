import {readMethodSnapshot,exposureOf,publicExplanation} from './method-provenance.mjs';
import { workbookSpec, PASS, validWorkbook } from './reference-workbooks.mjs?v=R10.5.7';
import { calendarDate } from './chart-date.mjs';

const DAY = 86400000;
const WEEK = 7 * DAY;
const START = Date.parse('2026-11-09T00:00:00Z');
const ROTATION = ['HK23-2','ZY-STOCK-A','HK23-1','HK23-4','ZY-STOCK-B','HK23-3',
  'HK23-5','ZY-STOCK-C','HK23-7','HK23-6','HK23-8'];
export const STUDY_CARD_KIND = 'YUNJI_WEEKLY_CARD_V2';

export function currentStudyWeek(now = Date.now()) {
  const local = new Date(Number(now) + 8 * 60 * 60 * 1000);
  const midnight = Date.parse(local.toISOString().slice(0,10)+'T00:00:00Z');
  const day = (local.getUTCDay()+6)%7;
  return new Date(midnight-day*DAY).toISOString().slice(0,10);
}

export function studyEdition(week = currentStudyWeek(), now = Date.now()) {
  if (calendarDate(week)!==week || week>currentStudyWeek(now)) return null;
  const index=(Date.parse(week+'T00:00:00Z')-START)/WEEK;
  if (!Number.isInteger(index) || index<0) return null;
  const spec=workbookSpec(ROTATION[index%ROTATION.length]);
  return {week,scope:spec.scope,version:spec.version,case:spec.cases[0]};
}

export function readStudyCard(raw, edition) {
  if (!raw || !edition || ![STUDY_CARD_KIND,'YUNJI_WEEKLY_CARD_V1'].includes(raw.kind) || raw.week!==edition.week ||
      raw.scope!==edition.scope || raw.version!==edition.version ||
      typeof raw.id!=='string' || !/^WB-[0-9a-f-]{36}$/.test(raw.id) ||
      typeof raw.author!=='string' || !raw.author.trim() || raw.author.length>32 ||
      typeof raw.reflection!=='string' || raw.reflection.length>1200 ||
      !['FIRST','REVIEW'].includes(raw.attemptType) || !Number.isFinite(Date.parse(raw.sealedAtUtc))) return null;
  const c=edition.case;
  if (c.kind==='contest' && (calendarDate(raw.chartDate)!==raw.chartDate || (c.birth && raw.chartDate<c.birth.date) || raw.chartDate>'2023-08-08')) return null;
  if (!raw.responses || Object.keys(raw.responses).length!==c.questions.length) return null;
  const responses={};
  for (const q of c.questions) {
    const row=raw.responses[q.id];
    if (!row || ![...q.choices,PASS].includes(row.choice) || typeof row.basis!=='string' || row.basis.length>1500) return null;
    if ((row.boardNote!=null && (typeof row.boardNote!=='string' || row.boardNote.length>240)) ||
        (row.timing!=null && (typeof row.timing!=='string' || row.timing.length>160))) return null;
    responses[q.id]={choice:row.choice,basis:row.basis,
      ...(row.boardNote?{boardNote:row.boardNote}:{}),...(row.timing?{timing:row.timing}:{})};
  }
  const legacy=raw.kind==='YUNJI_WEEKLY_CARD_V1';
  const exposure=legacy||raw.exposure?.status==='UNRECORDED'?{status:'UNRECORDED'}:
    raw.exposure?.status==='RECORDED'?{status:'RECORDED',hintUsed:raw.exposure.hintUsed===true,outcomeKnown:raw.exposure.outcomeKnown===true,repeated:raw.exposure.repeated===true}:null;
  if(!exposure || raw.attemptType==='FIRST'&&(exposure.hintUsed||exposure.outcomeKnown||exposure.repeated))return null;
  const disclosure=raw.disclosure&&typeof raw.disclosure==='object'?Object.fromEntries(['author','reflection','basis','boardNotes','timing','method','lineage','credit','explanation'].map(k=>[k,raw.disclosure[k]===true])):null;
  const explanation=publicExplanation(raw.publicExplanation);
  if(raw.publicExplanation&&(!explanation||Date.parse(explanation.atUtc)<Date.parse(raw.sealedAtUtc)))return null;
  return {kind:STUDY_CARD_KIND,week:edition.week,scope:edition.scope,version:edition.version,
    id:raw.id,author:raw.author.trim(),reflection:raw.reflection,attemptType:raw.attemptType,
    exposure,disclosure,methodSource:readMethodSnapshot(raw.methodSource),publicExplanation:explanation,
    sealedAtUtc:raw.sealedAtUtc,chartDate:c.kind==='contest'?raw.chartDate:null,responses};
}

export function makeStudyCard(batch, edition, note={}) {
  if (!edition || !validWorkbook(batch) || batch.status!=='SEALED' ||
      batch.scope!==edition.scope || batch.studyWeek!==edition.week) return null;
  const noteData=note && typeof note==='object' && !Array.isArray(note) ? note : {};
  return readStudyCard({
    kind:STUDY_CARD_KIND,week:edition.week,scope:edition.scope,version:edition.version,id:batch.batchId,
    author:String(noteData.author||'').trim()||'未署名',reflection:String(noteData.reflection||'').trim(),
    attemptType:batch.attemptType,sealedAtUtc:batch.sealedAtUtc,
    exposure:exposureOf(batch),methodSource:batch.methodSources?.[edition.scope],
    publicExplanation:publicExplanation({text:noteData.publicExplanation,atUtc:noteData.publicExplanationAtUtc}),
    chartDate:batch.chartDates?.[edition.scope]||'2023-06-21',responses:batch.responses,
  },edition);
}
