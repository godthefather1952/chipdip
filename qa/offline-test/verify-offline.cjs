'use strict';
// Quick verification script for offline plugin test
// This is called from CI to run the full offline test
const { runOfflineTest } = require('./offline-plugin-test.cjs');

runOfflineTest()
  .then(() => {
    console.log('\n✓ Offline plugin test completed successfully');
    process.exit(0);
  })
  .catch(e => {
    console.error('\n✗ Offline plugin test failed:', e.message);
    process.exit(1);
  });