'use strict';
const assert=require('assert');
const {test}=require('node:test');
const {extractMonthKey,getAvailableMonths,computeReport}=require('../coffee-monthly-report.js');

const sampleCups=[
 {
  date:'2026-12-02T08:00:00.000Z',
  rating:4,
  taste:'花香、柑橘、茶感',
  recipe:{name:'V60 晨間',bean:'衣索比亞 古吉',roaster:'Kurasu',dripper:'HARIO V60 02',dose:15,steps:[{type:'悶蒸注水',sec:30,water:45},{type:'注水',sec:60,water:180}]}
 },
 {
  date:'2026-12-10T09:00:00.000Z',
  rating:5,
  taste:'水蜜桃、花香、乾淨',
  recipe:{name:'Switch 高甜',bean:'衣索比亞 古吉',roaster:'Kurasu',dripper:'HARIO Switch 02',dose:16,steps:[{type:'注水',sec:40,water:120},{type:'注水',sec:40,water:120}]}
 },
 {
  date:'2026-11-28T07:00:00.000Z',
  rating:3,
  taste:'可可、核果',
  recipe:{name:'愛樂壓日常',bean:'哥倫比亞',roaster:'Stopover',dripper:'AeroPress',dose:18,steps:[{type:'注水',sec:30,water:200}]}
 }
];

test('extractMonthKey parses ISO dates into YYYY-MM',()=>{
 assert.strictEqual(extractMonthKey('2026-12-02T08:00:00.000Z'),'2026-12');
 assert.strictEqual(extractMonthKey('invalid'),'');
});

test('getAvailableMonths sorts newest first',()=>{
 assert.deepStrictEqual(getAvailableMonths(sampleCups),['2026-12','2026-11']);
});

test('computeReport aggregates single month accurately',()=>{
 const r=computeReport(sampleCups,'2026-12');
 assert.strictEqual(r.count,2);
 assert.strictEqual(r.totalDose,31);
 assert.strictEqual(r.totalWater,465);
 assert.strictEqual(r.avgRating,4.5);
 assert.strictEqual(r.topBean.name,'衣索比亞 古吉');
 assert.strictEqual(r.topBean.count,2);
 assert.strictEqual(r.topRoaster.name,'Kurasu');
 assert.strictEqual(r.bestCup.rating,5);
 assert.strictEqual(r.flavors[0].name,'花香');
 assert.strictEqual(r.flavors[0].count,2);
});

test('computeReport handles empty month',()=>{
 const r=computeReport(sampleCups,'2025-01');
 assert.strictEqual(r.count,0);
 assert.strictEqual(r.topBean,null);
 assert.deepStrictEqual(r.flavors,[]);
});
