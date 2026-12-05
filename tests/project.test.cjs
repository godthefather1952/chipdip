const {test}=require('node:test');const assert=require('node:assert/strict');const {validate,fresh}=require('../packages/project-engine/project.cjs');
test('default project round trips',()=>assert.deepEqual(validate(JSON.parse(JSON.stringify(fresh()))),fresh()));
test('invalid numbers and unsupported modules rejected',()=>{for(const patch of [{toneHz:Infinity},{inputDb:0},{modules:[{id:'x',kind:'constructor',value:0}]},{modules:[{id:'x',kind:'gain',value:50}]}])assert.throws(()=>validate({...fresh(),...patch}));});
test('duplicate ids rejected',()=>assert.throws(()=>validate({...fresh(),modules:[...fresh().modules,...fresh().modules]})));
test('unknown fields stripped',()=>assert.equal(validate({...fresh(),secret:'x'}).secret,undefined));
