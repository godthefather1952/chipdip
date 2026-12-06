#!/usr/bin/env bash
# CI only: Ollama model acquisition and bridge disconnection happen before this script.
set -euo pipefail
test "$(docker network inspect chipdip-ai-local --format '{{.Internal}}')" = true
test "$(docker inspect chipdip-ollama --format '{{len .NetworkSettings.Networks}}')" = 1
test "$(docker inspect chipdip-ollama --format '{{.State.Running}}')" = true
pid=$(docker inspect chipdip-ollama --format '{{.State.Pid}}')
test "$pid" -gt 1
node_path=$(command -v node)
curl_path=$(command -v curl)
password=$(openssl rand -hex 24)
echo "::add-mask::$password"
echo "::add-mask::$(printf 'opencode:%s' "$password" | base64 -w0)"
client_home=$(mktemp -d)
# The runner enters ONLY the network namespace. File access stays on the runner,
# with the original unprivileged uid/gid and an empty environment.
inside() {
  sudo nsenter --target "$pid" --net --setgid "$(id -g)" --setuid "$(id -u)" -- \
    /usr/bin/env -i PATH="$PATH" HOME="$client_home" CHIPDIP_OPENCODE_PASSWORD="$password" "$@"
}
cleanup() {
  rc=$?
  trap - EXIT
  if [ "$rc" -ne 0 ]; then
    echo "::group::OpenCode startup diagnostics (synthetic test only)"
    docker inspect chipdip-opencode --format 'running={{.State.Running}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}}' 2>/dev/null || true
    docker logs --tail 40 chipdip-opencode 2>&1 || true
    echo "::endgroup::"
  fi
  rm -rf "$client_home"
  exit "$rc"
}
trap cleanup EXIT
echo "Verifying Ollama through shared loopback..."
inside "$curl_path" --fail --silent --show-error --max-time 10 http://127.0.0.1:11434/api/tags |
  "$node_path" -e 'let s="";process.stdin.on("data",x=>s+=x);process.stdin.on("end",()=>{const r=JSON.parse(s);if(!r.models.some(m=>m.name==="qwen2.5-coder:3b"))process.exit(1);console.log("Expected local model present");})'
# No published ports: both services share the same isolated namespace.
# Mount only trusted read-only configuration at the documented system config path.
docker run -d --name chipdip-opencode --network container:chipdip-ollama --cpus 1 --memory 4g \
  --cap-drop ALL --security-opt no-new-privileges \
  -e OPENCODE_PASSWORD="$password" \
  -v "$PWD/config/opencode-local.json:/etc/opencode/opencode.json:ro" \
  -w /tmp ghcr.io/anomalyco/opencode:2.4.5 serve --hostname 127.0.0.1 --port 4096
mode=$(docker inspect chipdip-opencode --format '{{.HostConfig.NetworkMode}}')
case "$mode" in container:*) ;; *) echo "OpenCode is not in shared network namespace"; exit 1;; esac
test "$(docker inspect chipdip-ollama --format '{{len .NetworkSettings.Networks}}')" = 1
echo "Checking OpenCode readiness on isolated loopback..."
ready=0
for i in $(seq 1 60); do
  if [ "$(docker inspect chipdip-opencode --format '{{.State.Running}}')" != true ]; then
    echo "OpenCode exited before readiness"; exit 1
  fi
  if inside "$curl_path" --fail --silent --max-time 3 -u "opencode:$password" http://127.0.0.1:4096/api/info >/dev/null; then
    ready=1; break
  fi
  sleep 2
done
test "$ready" = 1 || { echo "OpenCode readiness timeout inside its own namespace"; exit 1; }
echo "OpenCode server ready; running real model and native DSP smoke..."
inside "$node_path" scripts/ai-smoke.cjs opencode
