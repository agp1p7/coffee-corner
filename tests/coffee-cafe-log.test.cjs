'use strict';
const assert=require('assert');
const {test}=require('node:test');
const {STYLES,validateCafeEntry,summarizeCafeLogs}=require('../coffee-cafe-log.js');

test('has expected café drink styles',()=>{
 assert.ok(STYLES.includes('手沖')&&STYLES.includes('拿鐵'));
});

test('validateCafeEntry enforces shop, drink, price, and rating',()=>{
 assert.strictEqual(validateCafeEntry({shop:'Simple Kaffa',drink:'耶加雪菲',price:220,rating:5}),true);
 assert.strictEqual(validateCafeEntry({shop:'',drink:'耶加雪菲',price:220,rating:5}),false);
 assert.strictEqual(validateCafeEntry({shop:'A',drink:'B',price:-10,rating:4}),false);
 assert.strictEqual(validateCafeEntry({shop:'A',drink:'B',price:null,rating:3}),true);
 assert.strictEqual(validateCafeEntry({shop:'A',drink:'B',price:100,rating:6}),false);
});

test('summarizeCafeLogs computes count, spend, and average rating',()=>{
 const res=summarizeCafeLogs([
  {shop:'A',drink:'手沖',price:180,rating:5},
  {shop:'B',drink:'拿鐵',price:150,rating:4},
  {shop:'C',drink:'美式',price:null,rating:3}
 ]);
 assert.strictEqual(res.count,3);
 assert.strictEqual(res.totalSpend,330);
 assert.strictEqual(res.avgRating,4);
});
