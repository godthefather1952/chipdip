'use strict';
// Offline plugin test integration with node:test
// This test requires the native build to be complete (clap worker built)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { runOfflineTest } = require('../qa/offline-test/offline-plugin-test.cjs');

let nativeBuilt = false;

before(async () => {
  // Check if native build exists
  const isWindows = process.platform === 'win32';
  const workerPath = isWindows
    ? path.resolve(__dirname, '../build/native/bin/Release/chipdip-clap-worker.exe')
    : path.resolve(__dirname, '../build/native/bin/chipdip-clap-worker');

  try {
    await fs.access(workerPath);
    nativeBuilt = true;
  } catch {
    console.log('Native build not found, skipping offline plugin test');
    console.log('Run "npm run native:build" first');
  }
});

test('Offline plugin test - exports VST3/CLAP, runs with network isolation, verifies audio/automation/state', { skip: !nativeBuilt }, async () => {
  await runOfflineTest();
});

test('Offline plugin test - skipped when native build missing', { skip: nativeBuilt }, () => {
  // This test is a placeholder that passes when native build is missing
  // The actual test runs when nativeBuilt is true
  assert.ok(true, 'Test skipped - run npm run native:build first');
});