import test from 'node:test';
import assert from 'node:assert/strict';
import {createWeeklyStudy} from '../weekly-study.mjs';
import {studyEdition} from '../core/weekly-study.mjs';
import {createWorkbooks} from '../workbooks.mjs';

test('从首页进入共修时返回首页，原题库入口仍返回题库',()=>{
 let parent;const ctx={getState:()=>({}),save:()=>true,books:{list:()=>[]},go:()=>{},rerender:()=>{},
  topbar:(t,p)=>{parent=p;return '';},tabbar:()=>'',esc:s=>String(s??''),toast:()=>{},downloadJson:()=>{},getRoute:()=>({}),openSheet:()=>{}};
 const weekly=createWeeklyStudy(ctx),week=studyEdition().week;
 weekly.render({name:'weekly',week,returnTo:{name:'home'}});assert.equal(parent.name,'home');
 weekly.render({name:'weekly',week});assert.equal(parent.name,'library');
});

test('共修到答卷保留原入口，跨期回看也不丢首页来源',async()=>{
 const e=studyEdition();let destination,origin={name:'weekly',week:e.week,returnTo:{name:'home'}};
 const state={bankCaseBatches:{}};
 const books=createWorkbooks({getState:()=>state,save:()=>true,go:r=>{destination=r;},esc:s=>String(s??'')});
 const weekly=createWeeklyStudy({getState:()=>state,save:()=>true,books,go:r=>{destination=r;},getRoute:()=>origin});
 await weekly.action('start',e.week);
 assert.equal(destination.name,'workbook');assert.equal(destination.returnTo.name,'weekly');assert.equal(destination.returnTo.returnTo.name,'home');
 origin=destination;await weekly.action('open',e.week);assert.equal(destination.returnTo.name,'home');
});
