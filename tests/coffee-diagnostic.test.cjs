'use strict';
const assert=require('assert');
const {test}=require('node:test');
const {SYMPTOMS,diagnose}=require('../coffee-diagnostic.js');

test('empty symptoms returns null',()=>{
 assert.strictEqual(diagnose([]),null);
});

test('has 8 plain-language symptom definitions',()=>{
 assert.strictEqual(SYMPTOMS.length,8);
});

test('sour with low temp prioritizes raising temp',()=>{
 const res=diagnose(['sour'],{temp:88,ratio:16,method:'手沖'});
 assert.ok(res&&res.primary);
 assert.strictEqual(res.primary.key,'temp-up');
 assert.strictEqual(res.primary.action.kind,'temp');
 assert.strictEqual(res.primary.action.target,90);
});

test('slow + bitter prioritizes grinding coarser',()=>{
 const res=diagnose(['slow','bitter'],{temp:92,ratio:16,method:'手沖'});
 assert.strictEqual(res.primary.key,'coarser');
 assert.ok(res.alternatives.length>=1);
});

test('fast + sour prioritizes grinding finer',()=>{
 const res=diagnose(['fast','sour'],{temp:92,ratio:16,method:'手沖'});
 assert.strictEqual(res.primary.key,'finer');
});

test('fast + astringent detects channeling',()=>{
 const res=diagnose(['fast','astringent'],{temp:92,ratio:16,method:'手沖'});
 assert.strictEqual(res.primary.key,'channeling');
});

test('weak suggests shortening brew ratio',()=>{
 const res=diagnose(['weak'],{temp:92,ratio:17,method:'手沖'});
 assert.strictEqual(res.primary.key,'ratio-shorter');
 assert.strictEqual(res.primary.action.kind,'ratio');
 assert.strictEqual(res.primary.action.target,16);
});

test('heavy suggests lengthening brew ratio',()=>{
 const res=diagnose(['heavy'],{temp:92,ratio:15,method:'手沖'});
 assert.strictEqual(res.primary.key,'ratio-longer');
 assert.strictEqual(res.primary.action.kind,'ratio');
 assert.strictEqual(res.primary.action.target,16);
});

test('diagnose cites actual fast drawdown and aged bean days when provided', () => {
  const res = diagnose(['sour'], { temp: 92, ratio: 15, actualSec: 21, targetSec: 180, roastDays: 60 });
  assert.ok(res && res.primary);
  assert.equal(res.primary.key, 'finer');
  assert.ok(res.primary.title.includes('0:21'));
  assert.ok(res.primary.title.includes('3:00'));
  assert.ok(res.alternatives.some(a => a.key === 'aged-bean' && a.title.includes('60')));
});
