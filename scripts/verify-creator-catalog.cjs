'use strict';
// Explicit integration gate; not included in ordinary pre-merge test runs.
const assert=require('node:assert/strict');
const {registry:expected}=require('../docs/creator-catalog-expected.json');
const actual=require('../packages/project-engine/module-registry.json');
const missing=Object.keys(expected).filter(k=>!Object.hasOwn(actual,k));
const unexpected=Object.keys(actual).filter(k=>!Object.hasOwn(expected,k));
assert.deepEqual(missing,[],'Missing catalog kinds');
assert.deepEqual(unexpected,[],'Unexpected catalog kinds');
for(const k of Object.keys(expected))assert.deepEqual(actual[k],expected[k],'Changed registry contract for '+k);
console.log('PASS exact 59-kind catalog schema union; native and permanent-ID verification remain separate');
