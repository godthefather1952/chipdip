#!/usr/bin/env bash
# On the ephemeral Linux CI runner only; never install a setuid helper or
# disable AppArmor / Chromium sandboxing globally.
set -euo pipefail
mkdir -p qa-output
exec > >(tee qa-output/preflight.log) 2>&1
cat /etc/os-release
command -v xvfb-run
command -v xauth
node -e "require('electron')" >&2
electron="$(realpath "$(node -p "require('electron')")")"
expected="$(realpath node_modules/electron/dist/electron)"
test "$electron" = "$expected"
test -x "$electron"
[[ "$electron" =~ ^/[A-Za-z0-9_./-]+$ ]]
echo "Electron executable: $electron"
echo "Electron shared library check:"
ldd "$electron" | tee qa-output/electron-libraries.txt
if grep -q 'not found' qa-output/electron-libraries.txt; then
  echo "Required Electron shared libraries are missing"
  exit 1
fi
restriction=/proc/sys/kernel/apparmor_restrict_unprivileged_userns
if [[ -r "$restriction" ]]; then
  echo "AppArmor user namespace restriction: $(cat "$restriction")"
  if [[ "$(cat "$restriction")" = 1 ]]; then
    # Scope the userns exception to exactly the downloaded Electron executable.
    # Chromium retains its namespace sandbox. No wildcard or sysctl change.
    printf 'abi <abi/4.0>,\ninclude <tunables/global>\nprofile chipdip-electron-qa "%s" flags=(unconfined) {\n  userns,\n}\n' "$electron" |
      sudo tee /etc/apparmor.d/chipdip-electron-qa >/dev/null
    sudo apparmor_parser -r /etc/apparmor.d/chipdip-electron-qa
    echo "Scoped QA profile loaded"
    test "$(cat "$restriction")" = 1
  fi
fi
echo "Electron version:"
timeout 15s xvfb-run -a "$electron" --version
