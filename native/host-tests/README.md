# Trusted CLAP integration tests

The CLAP headers are obtained from https://github.com/free-audio/clap at commit `195b42a004144fab0b3cf95e9c067187d15365b7` (1.2.10, MIT). These tests are not packaged or exposed to users. No arbitrary plugin path is accepted. The reference gain implements a genuine CLAP entry, audio ports, parameter extension, lifecycle and processing. The supervisor validates measured output independently of the fixture. This is not a VST3 or AU implementation or a security sandbox. Production compatibility and host security require separate acceptance tests.

Profile mode: worker 48000 256 -6 profile. It runs the shared coherent probe protocol through actual CLAP output, with reset between probes. Verify known gain, phase, THD, level response and repeatability via CTest. Only the repository fixture is loadable; profiles are not persisted or exposed in the desktop app.

Alpha 4: successful fixture requests use the shared supervisor and strict measurement validator; `node --test tests/worker-supervisor.test.cjs` checks typed failure paths and recovery with controlled child processes. The supervisor is synchronous and test-only, not a sandbox. Do not expose its executable argument to users.
