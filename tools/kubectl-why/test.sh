#!/usr/bin/env bash
# Checks that the 10 broken pods still break the way broken-pods/answers.md says,
# and that kubectl why sends the model the lines that hold the answer.
#
#   ./test.sh          make a kind cluster called why-test, run every check, delete the cluster
#   ./test.sh --keep   the same, but leave the cluster running so you can look around
#
# You need Docker, kind, kubectl and python3. It doesn't call a real model: fake-model.py stands in for one.

set -euo pipefail
cd "$(dirname "$0")"
source versions.env

CLUSTER=why-test
KEEP=no
[[ "${1:-}" == "--keep" ]] && KEEP=yes
K="kubectl --context kind-$CLUSTER"
NS="-n why-demo"
SENT=$(mktemp)
FAKE_PID=""
export PATH="$PWD:$PATH"   # so "kubectl why" finds the plugin in this folder

say()  { printf '\n\033[1m== %s\033[0m\n' "$*"; }
ok()   { printf '   ok: %s\n' "$*"; }
fail() { printf '\n\033[31mFAILED: %s\033[0m\n' "$*"; exit 1; }

# Try a check every 3 seconds until it works, or give up after $1 seconds.
retry() {
  local seconds=$1; shift
  local end=$((SECONDS + seconds))
  until "$@" >/dev/null 2>&1; do
    (( SECONDS >= end )) && return 1
    sleep 3
  done
}

cleanup() {
  [[ -n "$FAKE_PID" ]] && kill "$FAKE_PID" 2>/dev/null || true
  rm -f "$SENT"
  if [[ "$KEEP" == no ]]; then
    kind delete cluster --name "$CLUSTER" >/dev/null 2>&1 || true
  else
    echo; echo "The cluster is still running. Use it with: kubectl --context kind-$CLUSTER ..."
    echo "Delete it with: kind delete cluster --name $CLUSTER"
  fi
}
trap cleanup EXIT

say "Tools"
for t in docker kind kubectl python3; do command -v $t >/dev/null || fail "$t is not installed"; done
ok "docker, kind, kubectl and python3 are there"

say "A new cluster called $CLUSTER"
kind delete cluster --name "$CLUSTER" >/dev/null 2>&1 || true
kind create cluster --name "$CLUSTER" --image "$KIND_NODE_IMAGE" >/dev/null 2>&1 || fail "kind could not make the cluster"
ok "cluster is up"

say "The 10 broken pods"
# Make the namespace first and wait for its "default" service account.
# On a brand-new cluster, pods made too soon fail with: serviceaccount "default" not found.
$K apply -f broken-pods/00-namespace.yaml >/dev/null
retry 60 $K get serviceaccount default $NS || fail "the why-demo namespace has no default service account"
$K apply -f broken-pods/ >/dev/null
ok "applied"

reason()   { $K get pod "$1" $NS -o jsonpath='{.status.containerStatuses[0].state.waiting.reason}'; }
last()     { $K get pod "$1" $NS -o jsonpath='{.status.containerStatuses[0].lastState.terminated.reason}'; }
restarts() { $K get pod "$1" $NS -o jsonpath='{.status.containerStatuses[0].restartCount}'; }
events()   { $K get events $NS --field-selector involvedObject.name="$1" -o jsonpath='{range .items[*]}{.reason} {.message}{"\n"}{end}'; }

is_waiting()    { reason "$1" | grep -Eq "$2"; }
was_oomkilled() { last "$1" | grep -q OOMKilled; }
has_event()     { events "$1" | grep -q "$2"; }
restarted()     { [[ "$(restarts "$1")" -ge 1 ]]; }
ready_never()   { [[ "$($K get pod "$1" $NS -o jsonpath='{.status.containerStatuses[0].ready}')" == false ]] \
                    && [[ "$(restarts "$1")" == 0 ]] && has_event "$1" "Readiness probe failed"; }
pvc_pending()   { [[ "$($K get pvc uploads-data $NS -o jsonpath='{.status.phase}')" == Pending ]] && has_event uploads-data 'fast-ssd'; }
logs_say()      { $K logs "$1" $NS --previous 2>/dev/null | grep -q "$2" || $K logs "$1" $NS 2>/dev/null | grep -q "$2"; }

retry 180 is_waiting shop-frontend 'ErrImagePull|ImagePullBackOff' || fail "shop-frontend: no image pull error"
ok "1 shop-frontend: can't pull nginx:1.277"
retry 180 is_waiting orders-api 'RunContainerError|CrashLoopBackOff' || fail "orders-api: did not fail to start"
retry 60 has_event orders-api 'executable file not found' || fail "orders-api: no 'executable file not found' event"
ok "2 orders-api: python is not in the image"
retry 180 was_oomkilled report-builder || fail "report-builder: was not OOMKilled"
ok "3 report-builder: OOMKilled"
retry 120 has_event video-encoder 'Insufficient cpu' || fail "video-encoder: no 'Insufficient cpu' event"
ok "4 video-encoder: Pending, Insufficient cpu"
retry 120 is_waiting checkout CreateContainerConfigError || fail "checkout: no CreateContainerConfigError"
ok "5 checkout: ConfigMap missing"
retry 120 has_event payments 'payments-db-password' || fail "payments: no event about the missing Secret"
ok "6 payments: Secret missing"
retry 120 ready_never search || fail "search: should run but never be ready"
ok "7 search: running, never ready"
retry 180 restarted inventory || fail "inventory: did not restart"
retry 60 has_event inventory 'Liveness probe failed' || fail "inventory: no 'Liveness probe failed' event"
ok "8 inventory: liveness probe fails, keeps restarting"
retry 120 pvc_pending || fail "uploads: PVC is not Pending with a fast-ssd event"
ok "9 uploads: PVC Pending, no fast-ssd storage class"
retry 120 logs_say users-api 'DATABASE_URL is not set' || fail "users-api: logs don't say DATABASE_URL is not set"
ok "10 users-api: DATABASE_URL is not set"

say "kubectl why, with a pretend model"
python3 fake-model.py "$SENT" 18080 & FAKE_PID=$!
sleep 1
export KUBECTL_WHY_URL=http://127.0.0.1:18080 KUBECTL_WHY_MODEL=qwen3:test
kubectl config use-context "kind-$CLUSTER" >/dev/null

plugins=$(kubectl plugin list 2>&1 || true)   # it exits with 1 when it prints any warning
grep -q kubectl-why <<<"$plugins" || fail "kubectl can't find the plugin"
ok "kubectl finds the plugin"

out=$(kubectl why video-encoder $NS) || fail "kubectl why failed"
grep -q "Problem: pretend answer" <<<"$out" || fail "the answer was not printed"
! grep -q "hmm" <<<"$out" || fail "the <think> part was not taken out"
grep -q "Insufficient cpu" "$SENT" || fail "video-encoder: the events were not sent"
grep -q '/no_think' "$SENT" || fail "/no_think was not added for a qwen3 model"
ok "video-encoder: sent the events, printed the answer"

kubectl why users-api $NS >/dev/null
grep -q "DATABASE_URL is not set" "$SENT" || fail "users-api: the logs from before the restart were not sent"
ok "users-api: sent the logs from before the restart"

kubectl why uploads $NS >/dev/null
grep -q "kubectl describe pvc uploads-data" "$SENT" && grep -q "fast-ssd" "$SENT" || fail "uploads: the PVC was not described"
ok "uploads: sent the PVC too"

kubectl why search $NS --show-input | grep -q "Readiness probe failed" || fail "--show-input did not print the input"
ok "--show-input prints what would be sent"

if KUBECTL_WHY_URL=http://127.0.0.1:1 kubectl why search $NS >/dev/null 2>&1; then fail "it should fail when no model is there"; fi
ok "a clear error when the model server is not there"

say "All checks passed"
