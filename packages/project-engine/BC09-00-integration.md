# BC09-00 consolidated acceptance candidate

Parents (exact checkpoints):
- CI cleanup: b32a9c547b0754fcccc18022aba348689c46cf1e
- V2 scratch: 5c29c77d2df0e40cae057b2e195786715ae63da5
- Standalone golden: cd06408eb08382bba7d1ab56dbf9b86d1c349bbf
- CLAP correction: 8cae007dfda375b18936e337af0085852085c9ca

VST3 836b5bd and AUv2 a657ce2 are ancestors of V2 scratch. Merge preserves shared scope checks, pinned actionlint, standalone golden + state steps, native evidence, VST3 and AUv2 golden jobs, and the isolated CLAP oracle. No production code changes made in this merge. All branches retained. No acceptance claimed until full matrix is green on the exact commit, all required jobs run, and CI cleanup first advances develop. Known pending scratch acceptance and limitations in BC09-native.md remain open.
