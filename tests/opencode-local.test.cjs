'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const config=require('../config/opencode-local.json');
const {MODEL}=require('../packages/ai-engine/opencode.cjs');
const {MODEL:ollamaModel}=require('../packages/ai-engine/ollama.cjs');
test('OpenCode configuration and adapter select exactly the same local model',()=>{
 assert.deepEqual(MODEL,{providerID:'ollama',id:ollamaModel});
 assert.equal(config.model,MODEL.providerID+'/'+MODEL.id);
 assert.deepEqual(Object.keys(config.providers),['ollama']);
 assert.equal(config.providers.ollama.settings.baseURL,'http://chipdip-ollama:11434/v1');
 assert.deepEqual(config.policies.filter(p=>p.action==='provider.use'),[
  {action:'provider.use',resource:'*',effect:'deny'},{action:'provider.use',resource:'ollama',effect:'allow'}]);
 for(const action of ['tool.use','mcp.use','websearch.use'])assert.ok(config.policies.some(p=>p.action===action&&p.resource==='*'&&p.effect==='deny'));
});
