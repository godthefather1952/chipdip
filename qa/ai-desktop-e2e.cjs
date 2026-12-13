'use strict';
// AI-to-desktop end-to-end test: prompt → draft (direct Ollama) → review → apply →
// manual edit of bound control → native render with measured change → save → reopen.
// Uses direct Ollama in CI (no OpenCode server). Runs real Electron under xvfb (Linux) and native Windows.

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { _electron: electron } = require('playwright');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'qa-output');

const results = [];
let app, page, work, phase = 'startup';
const pageErrors = [];

async function check(name, fn) {
  phase = name;
  const t = Date.now();
  try {
    await fn();
    results.push({ name, status: 'passed', ms: Date.now() - t });
    console.log('PASS ' + name);
  } catch (e) {
    results.push({ name, status: 'failed', ms: Date.now() - t, error: String(e.message).slice(0, 1500) });
    throw e;
  }
}

function el(id) { return page.locator('#' + id); }

let generatedModuleId;
const control = () => page.locator('#layout-canvas g[data-module]');

async function position() {
  const v = await control().getAttribute('transform');
  const m = /^translate\((\d+) (\d+)\)$/.exec(v);
  assert.ok(m, 'Unexpected transform: ' + v);
  return [Number(m[1]), Number(m[2])];
}

async function waitText(id, text) {
  await page.waitForFunction(({ id, text }) => document.getElementById(id)?.textContent.includes(text), { id, text }, { timeout: 15000 });
}

// Real Ollama has a bounded 240 s transport request, and the desktop allows one schema repair.
async function waitDraft() {
  await page.waitForFunction(() => {
    const s=document.getElementById('ai-status')?.textContent||'';
    return s.startsWith('Validated draft ready')||s.startsWith('Generation failed.');
  },null,{timeout:500000});
  const status=await el('ai-status').innerText();
  assert.match(status,/^Validated draft ready\./,status);
}
async function measureGain(expected) {
  await el('render').click();
  await waitText('status','Native render and measurement complete.');
  const text=await el('metrics').innerText();
  const m=/Input RMS (-?[\d.]+) dBFS \| Output RMS (-?[\d.]+) dBFS/.exec(text);
  assert(m,text);const measured=Number(m[2])-Number(m[1]);
  assert(Math.abs(measured-expected)<.5,'Expected '+expected+' dB, measured '+measured);
  assert.match(text,/Preview-clipped frames 0/);
  assert.match(await el('audio').getAttribute('src'),/^blob:/);
  return measured;
}
async function snap(name) {
  await page.screenshot({ path: path.join(out, name + '.png'), animations: 'disabled' });
}

async function launch(appRoot = root) {
  app = await electron.launch({
    executablePath: require('electron'),
    args: ['--user-data-dir=' + path.join(work, 'config'), path.join(appRoot, 'apps', 'desktop', 'main.cjs')],
    cwd: appRoot,
    chromiumSandbox: true,
    timeout: 30000,
    env: { ...process.env, XDG_CONFIG_HOME: path.join(work, 'config') }
  });
  page = await app.firstWindow({ timeout: 30000 });
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => pageErrors.push(String(e.message).slice(0, 500)));
  await page.waitForLoadState('domcontentloaded');
  await el('layout-new').waitFor({ state: 'visible' });
  assert.equal(await page.title(), 'CHIPDIP');
  const prefs = await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0];
    const p = w.webContents.getLastWebPreferences();
    return { sandbox: p.sandbox, contextIsolation: p.contextIsolation, nodeIntegration: p.nodeIntegration };
  });
  assert.deepEqual(prefs, { sandbox: true, contextIsolation: true, nodeIntegration: false });
  assert.equal(await page.evaluate(() => typeof window.require), 'undefined');
  const dataPath = await app.evaluate(({ app }) => app.getPath('userData'));
  await fs.mkdir(dataPath, { recursive: true });
  const actualProfile = await fs.realpath(dataPath);
  const actualWork = await fs.realpath(work);
  assert.ok(actualProfile.startsWith(actualWork + path.sep), 'QA profile must be isolated: ' + actualProfile + ' vs ' + actualWork);
  await app.evaluate(({ dialog }, { file, directory }) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: file });
    dialog.showOpenDialog = async (_window, options) => ({ canceled: false, filePaths: [options?.properties?.includes('openDirectory') ? directory : file] });
  }, { file: path.join(work, 'layout.chipdip'), directory: work });
}

async function close() {
  if (app) { await app.close(); app = null; page = null; }
}

async function run() {
  await fs.mkdir(out, { recursive: true });
  work = await fs.mkdtemp(path.join(os.tmpdir(), 'chipdip-ai-desktop-qa-'));
  try {
    await check('Launch real Electron application with isolated profile', launch);

    await check('Create canvas', async () => {
      await el('layout-new').click();
      await el('layout-width').fill('720');
      await el('layout-height').fill('400');
      await el('layout-resize').click();
      assert.equal(await el('layout-canvas').getAttribute('viewBox'), '0 0 720 400');
    });

    await check('AI cancellation leaves prior proposal untouched and unlocks controls',async()=>{
      const previous=await el('proposal-json').inputValue();
      await el('ai-prompt').fill('Create a complex vocal processor with several stages and controls.');
      await el('ai-generate-v2').click();await el('ai-cancel').click();
      await waitText('ai-status','Generation cancelled');
      assert.equal(await el('proposal-json').inputValue(),previous);
      assert.equal(await el('ai-generate').isEnabled(),true);
      assert.equal(await el('ai-progress').isHidden(),true);
    });

    await check('AI generate: single gain stage -6 dB at 1000 Hz', async () => {
      // Trigger AI generation via the desktop IPC
      await el('ai-prompt').fill('Create a project named AI Gain Test. Use a 1000 Hz tone at -18 dBFS peak and exactly one gain module with value -6 dB. No other modules.');
      await el('ai-generate').click();
      await waitDraft();
      // The AI draft should appear in the proposal JSON
      const proposalJson = await el('proposal-json').inputValue();
      assert.match(proposalJson, /"name"\s*:\s*"AI Gain Test"/);
      assert.match(proposalJson, /"toneHz"\s*:\s*1000/);
      assert.match(proposalJson, /"inputDb"\s*:\s*-18/);
      assert.match(proposalJson, /"kind"\s*:\s*"gain"/);
      assert.match(proposalJson, /"value"\s*:\s*-6/);
      const draft=JSON.parse(proposalJson).project;
      assert.equal(draft.modules.length,1);
      assert.equal(draft.modules[0].kind,'gain');
      assert.equal(draft.modules[0].value,-6);
      assert.equal(draft.toneHz,1000);assert.equal(draft.inputDb,-18);
      generatedModuleId=draft.modules[0].id;assert.equal(typeof generatedModuleId,'string');
    });

    await check('Apply AI draft (Validate and apply)', async () => {
      await el('proposal-apply').click();
      await waitText('proposal-status', 'Validated project applied');
      // Verify the project was loaded
      assert.equal(await el('name').inputValue(), 'AI Gain Test');
      assert.equal(Number(await el('hz').inputValue()), 1000);
      assert.equal(Number(await el('db').inputValue()), -18);
      assert.equal(await page.locator('#chain input').first().inputValue(), '-6');
    });

    await check('Measure initial AI-generated native audio',async()=>{await measureGain(-6);});
    await check('Add bound slider for the gain module', async () => {
      // Applying a new project intentionally replaces its layout. Design the actual generated module.
      await el('layout-new').click();
      await el('layout-width').fill('720');
      await el('layout-height').fill('400');
      await el('layout-resize').click();
      assert.equal(await el('layout-canvas').getAttribute('viewBox'),'0 0 720 400');
      await el('layout-module').selectOption({ label: 'Gain (dB)' });
      await el('layout-add').click();
      assert.equal(await control().count(), 1);
      assert.equal(await control().getAttribute('data-module'),generatedModuleId);
      await el('layout-label').fill('AI Output Gain');
      await el('layout-type').selectOption('slider');
      await el('layout-apply').click();
      assert.equal(await control().getAttribute('aria-label'), 'AI Output Gain control, select to edit');
      assert.equal(await el('layout-type').inputValue(), 'slider');
    });

    await check('Edit bound slider value via keyboard to -12 dB', async () => {
      await control().click();
      const slider = el('layout-value');
      await slider.focus();
      // Use a real bound-control keyboard interaction, then exact numeric reverse binding.
      await slider.press('Home');
      assert.equal(Number(await slider.inputValue()),-36);
      assert.equal(Number(await page.locator('#chain input').first().inputValue()),-36);
      await page.locator('#chain input').first().fill('-12');
      assert.equal(Number(await slider.inputValue()),-12);
      assert.equal(Number(await page.locator('#chain input').first().inputValue()),-12);
    });

    await check('Render native audio and verify measured gain change', async () => {
      await el('render').click();
      await waitText('status', 'Native render and measurement complete.');
      const text = await el('metrics').innerText();
      const match = /Input RMS (-?[\d.]+) dBFS \| Output RMS (-?[\d.]+) dBFS/.exec(text);
      assert.ok(match, 'Could not parse metrics: ' + text.slice(0, 200));
      const inputRms = Number(match[1]);
      const outputRms = Number(match[2]);
      const measuredGain = outputRms - inputRms;
      // Expected: input -18 dBFS + (-12 dB gain) = -30 dBFS output RMS (approximately)
      // The gain module applies -12 dB, so output should be ~12 dB lower than input
      assert.ok(Math.abs(measuredGain - (-12)) < 0.5, 'Measured gain ' + measuredGain + ' dB does not match expected -12 dB');
      assert.match(text, /Preview-clipped frames 0/);
      assert.match(await el('audio').getAttribute('src'), /^blob:/);
    });

    await check('Save project through real IPC and filesystem', async () => {
      await el('name').fill('AI Gain Test Saved');
      await el('save').click();
      await waitText('status', 'Project saved.');
      const saved = JSON.parse(await fs.readFile(path.join(work, 'layout.chipdip'), 'utf8'));
      assert.equal(saved.name, 'AI Gain Test Saved');
      assert.equal(saved.modules[0].value, -12); // The edited value should persist
      assert.deepEqual(saved.layout, {
        version: 1,
        width: 720,
        height: 400,
        background: '#202024',
        accent: '#dcef48',
        controls: [{ moduleId: generatedModuleId, type: 'slider', label: 'AI Output Gain', x: 0, y: 0 }]
      });
      await el('layout-canvas').scrollIntoViewIfNeeded();
      await snap('01-ai-designer-saved');
    });

    await check('Close and relaunch then reopen persisted layout', async () => {
      await close();
      await launch();
      await el('open').click();
      await waitText('status', 'Project opened.');
      assert.equal(await el('name').inputValue(), 'AI Gain Test Saved');
      assert.equal(await el('layout-canvas').getAttribute('viewBox'), '0 0 720 400');
      assert.deepEqual(await position(), [0, 0]);
      await control().click();
      assert.equal(await el('layout-type').inputValue(), 'slider');
      assert.equal(await el('layout-label').inputValue(), 'AI Output Gain');
      const val = Number(await el('layout-value').inputValue());
      assert.ok(Math.abs(val - (-12)) < 0.5, 'Reopened value mismatch: ' + val);
      const chainVal = Number(await page.locator('#chain input').first().inputValue());
      assert.ok(Math.abs(chainVal - (-12)) < 0.5, 'Reopened chain value mismatch: ' + chainVal);
      await el('layout-canvas').scrollIntoViewIfNeeded();
      await snap('02-ai-designer-reopened');
      assert.equal(await control().getAttribute('data-module'),generatedModuleId);
      await measureGain(-12);
    });

    await check('Second AI generation: two-stage gain chain', async () => {
      await el('ai-prompt').fill('Create a project named Two Stage Gain. Use a 1000 Hz tone at -18 dBFS peak and exactly two gain modules with distinct IDs. First gain value +3 dB, second gain value -9 dB, in that order. Do not combine the modules or add any others.');
      await el('ai-generate').click();
      await waitDraft();
      const proposalJson = await el('proposal-json').inputValue();
      assert.match(proposalJson, /"name"\s*:\s*"Two Stage Gain"/);
      assert.match(proposalJson, /"kind"\s*:\s*"gain"/);
      // Verify two modules with correct values
      const firstValueMatch = proposalJson.match(/"value"\s*:\s*3/);
      const secondValueMatch = proposalJson.match(/"value"\s*:\s*-9/);
      assert.ok(firstValueMatch, 'First gain +3 dB not found');
      assert.ok(secondValueMatch, 'Second gain -9 dB not found');
      const draft=JSON.parse(proposalJson).project;
      assert.equal(draft.toneHz,1000);assert.equal(draft.inputDb,-18);
      assert.deepEqual(draft.modules.map(m=>[m.kind,m.value]),[['gain',3],['gain',-9]]);
      assert.equal(new Set(draft.modules.map(m=>m.id)).size,2);
    });

    await check('Apply second AI draft and verify chain', async () => {
      await el('proposal-apply').click();
      await waitText('proposal-status', 'Validated project applied');
      assert.equal(await el('name').inputValue(), 'Two Stage Gain');
      const inputs = page.locator('#chain input');
      assert.equal(await inputs.count(), 2);
      assert.equal(await inputs.first().inputValue(), '3');
      assert.equal(await inputs.nth(1).inputValue(), '-9');
    });

    await check('Render second project and verify net -6 dB gain', async () => {
      await el('render').click();
      await waitText('status', 'Native render and measurement complete.');
      const text = await el('metrics').innerText();
      const match = /Input RMS (-?[\d.]+) dBFS \| Output RMS (-?[\d.]+) dBFS/.exec(text);
      assert.ok(match, 'Could not parse metrics: ' + text.slice(0, 200));
      const inputRms = Number(match[1]);
      const outputRms = Number(match[2]);
      const measuredGain = outputRms - inputRms;
      // Net gain: +3 + (-9) = -6 dB
      assert.ok(Math.abs(measuredGain - (-6)) < 0.5, 'Measured gain ' + measuredGain + ' dB does not match expected -6 dB');
      assert.match(text, /Preview-clipped frames 0/);
    });

    await check('Live v2 local AI generates bound layout, preview, apply, native render and undo',async()=>{
      const prior=await el('name').inputValue();
      await el('ai-prompt').fill('Create a new project named Advanced Gain. Use a 1000 Hz tone at -18 dBFS. Exactly one gain stage, ID gain1, value -6 and mix 1. Panel 320 by 240, background #202024, accent #dcef48. Exactly one knob called Gain bound to gain1 value at x=40 y=40. No other modules or controls.');
      await el('ai-generate-v2').click();await waitDraft();
      const raw=JSON.parse(await el('proposal-json').inputValue());
      assert.equal(raw.schema,'chipdip.project-proposal.v2');assert.equal(raw.project.name,'Advanced Gain');
      assert.equal(raw.project.stages.length,1);assert.equal(raw.project.stages[0].module,'gain');assert.equal(raw.project.stages[0].parameters.value,-6);
      assert.equal(raw.project.controls.length,1);assert.equal(raw.project.controls[0].parameter,'value');
      await el('proposal-apply').click();await waitText('proposal-status','Full project replacement');assert.equal(await el('name').inputValue(),prior);
      await el('proposal-apply').click();await waitText('proposal-status','Validated project applied');assert.equal(await el('name').inputValue(),'Advanced Gain');
      assert.equal(await control().count(),1);assert.equal(await control().getAttribute('data-module'),raw.project.stages[0].id);
      await measureGain(-6);await el('save').click();await waitText('status','Project saved.');
      const saved=JSON.parse(await fs.readFile(path.join(work,'layout.chipdip'),'utf8'));assert.equal(saved.version,2);assert.equal(saved.modules[0].parameters.value,-6);
      assert.equal(saved.layout.controls[0].moduleId,saved.modules[0].id);
      await el('proposal-undo').click();await waitText('proposal-status','Previous project restored.');assert.equal(await el('name').inputValue(),prior);await measureGain(-6);
      await close();await launch();await el('open').click();await waitText('status','Project opened.');assert.equal(await el('name').inputValue(),'Advanced Gain');await measureGain(-6);
    });
    await check('No uncaught renderer errors', async () => assert.deepEqual(pageErrors, []));

  } catch (e) {
    console.error('AI Desktop QA failure at ' + phase + ': ' + String(e.message).slice(0, 1500));
    if (page) try { console.error('Terminal QA snapshot:', await page.evaluate(() => Object.fromEntries(['ai-status','proposal-status','status','build-status'].map(id => [id, document.getElementById(id)?.textContent])))); } catch {}
    if (page) try { await snap('failure'); } catch {}
    process.exitCode = 1;
  } finally {
    try { await close(); } catch (e) { process.exitCode = 1; console.error('Electron close failed: ' + e.message); }
    await fs.writeFile(path.join(out, 'report-ai-desktop.json'), JSON.stringify({
      commit: process.env.GITHUB_SHA || null,
      platform: process.platform,
      aiProvider: 'ollama (direct)',
      dialogSelection: 'stubbed in test driver only',
      results,
      pageErrors,
      passed: !process.exitCode
    }, null, 2));
    await fs.rm(work, { recursive: true, force: true });
  }
}

run().catch(e => { console.error(e); process.exitCode = 1; });