#!/usr/bin/env bash
# Lands (or records the outcome of) one evidence factory run on main.
#
# Runs in the `land` job of .github/workflows/evidence-build.yml: a fresh
# machine and a fresh checkout of main, holding the push token. It executes
# no repository code and never touches the work job's checkout. Its inputs
# are data handed over by the other jobs:
#   $FACTORY_WORK/result.json     what the work job did (item, base, report)
#   $FACTORY_WORK/patch.diff      the work job's changes against base
#   $FACTORY_VERIFY/verdict.json  the no-secrets verify job's independent re-check
#   $FACTORY_VERIFY/scores.json   profit ranking from the base commit, computed
#                                 by the verify job before any patched code ran
# A built/partial outcome lands only if the verdict passed, the patch hash
# matches what was verified, base is an ancestor of main, the patch applies
# at base, `land-check` re-confirms scope from git data, and the patch holds
# no credential. Everything else records a failure.
#
# Required env: ITEM, RUN_URL, EB (command for the judge copied from this
# job's checkout), FACTORY_WORK, FACTORY_VERIFY, GITHUB_TOKEN, GITHUB_REPOSITORY,
# GITHUB_WORKSPACE. Optional: SCAN_A, SCAN_O (secret values to refuse),
# EVIDENCE_BUILD_REMOTE (tests point this at a local bare repository).
set -euo pipefail

: "${ITEM:?}" "${RUN_URL:?}" "${EB:?}" "${FACTORY_WORK:?}" "${FACTORY_VERIFY:?}" "${GITHUB_TOKEN:?}" "${GITHUB_REPOSITORY:?}" "${GITHUB_WORKSPACE:?}"

cd "$GITHUB_WORKSPACE"
git config core.hooksPath /dev/null
git config user.name "MailMyPDF evidence builder"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
remote="${EVIDENCE_BUILD_REMOTE:-https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}.git}"

result="$FACTORY_WORK/result.json"
patch="$FACTORY_WORK/patch.diff"
verdict="$FACTORY_VERIFY/verdict.json"
scores="$FACTORY_VERIFY/scores.json"

json() { node -e 'const v = process.argv[2].split(".").reduce((o, k) => (o == null ? o : o[k]), require(process.argv[1])); process.stdout.write(v == null ? "" : String(v))' "$1" "$2"; }

[[ -f "$result" ]] || { echo "::error::No result from the work job."; exit 1; }
[[ "$(json "$result" id)" == "$ITEM" ]] || { echo "::error::The result is for a different item."; exit 1; }
base=$(json "$result" base)
kind=$(json "$result" kind)
claimed=$(json "$result" outcome)
reason=""

if [[ "$claimed" == "built" || "$claimed" == "partial" ]]; then
  if [[ -f "$verdict" ]]; then
    OUTCOME=$(json "$verdict" outcome)
    [[ "$(json "$verdict" ok)" == "true" ]] || { OUTCOME="failed"; reason="Independent verification failed: $(json "$verdict" reason)"; }
  else
    OUTCOME="failed"
    reason="Independent verification did not produce a verdict."
  fi
elif [[ "$claimed" == "rejected" && "$kind" == "research" ]]; then
  OUTCOME="rejected"
else
  OUTCOME="failed"
fi

git fetch -q "$remote" main
if [[ "$OUTCOME" == "built" || "$OUTCOME" == "partial" ]]; then
  if ! [[ "$base" =~ ^[0-9a-f]{40}$ ]] || ! git merge-base --is-ancestor "$base" FETCH_HEAD; then
    OUTCOME="failed"; reason="The run's base commit is not part of main."
  fi
fi
if [[ "$OUTCOME" == "built" || "$OUTCOME" == "partial" ]] && grep -Eq '^(new file mode|new mode|index [0-9a-f]+\.\.[0-9a-f]+) (120000|160000)' "$patch"; then
  OUTCOME="failed"; reason="The patch adds a symbolic link or submodule; nothing landed."
fi
if [[ "$OUTCOME" == "built" || "$OUTCOME" == "partial" ]]; then
  for secret in "${SCAN_A:-}" "${SCAN_O:-}"; do
    if [[ -n "$secret" ]] && grep -qF -- "$secret" "$patch"; then
      echo "::error::The patch contains a credential. Nothing was landed."
      OUTCOME="failed"; reason="A credential appeared in the agent's changes; nothing landed. Rotate the key."
    fi
  done
fi

work_commit=""
if [[ "$OUTCOME" == "built" || "$OUTCOME" == "partial" ]]; then
  git checkout -q --detach "$base"
  if ! git apply --index --whitespace=nowarn "$patch"; then
    OUTCOME="failed"; reason="The verified patch did not apply in the landing job."
    git reset -q --hard
  elif ! check=$($EB land-check "$ITEM" --result "$result" --verdict "$verdict" --patch "$patch"); then
    OUTCOME="failed"; reason=$(printf '%s' "$check" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(JSON.parse(s).reason??"land-check failed")}catch{process.stdout.write("land-check failed")}})')
    git reset -q --hard
  else
    case "$kind" in
      research) subject="docs(evidence): research ${ITEM} evidence file" ;;
      refresh) subject="docs(evidence): re-verify ${ITEM}" ;;
      discover) subject="docs(discovery): add workflow opportunity candidates" ;;
      *) subject="feat(factory): build ${ITEM} from its evidence file (${OUTCOME})" ;;
    esac
    summary=$(node -e '
      const r = require(process.argv[1]); const v = require(process.argv[2]);
      const lines = [];
      if (r.report?.summary) lines.push(String(r.report.summary).slice(0, 2000));
      if (r.report?.remaining?.length) lines.push("", "Remaining:", ...r.report.remaining.slice(0, 20).map((x) => "- " + String(x).slice(0, 300)));
      if (r.report?.followUps?.length) lines.push("", "Needs a human:", ...r.report.followUps.slice(0, 20).map((x) => "- " + String(x).slice(0, 300)));
      if (v.review) lines.push("", "Independent review: " + v.review.verdict + (v.review.checkedFacts?.length ? " (" + v.review.checkedFacts.length + " facts checked against sources)" : ""));
      lines.push("", "Verified independently: " + (v.gateSummary ?? []).map((g) => g.id + (g.ok ? " ok" : " FAIL")).join(", "));
      console.log(lines.join("\n"));
    ' "$result" "$verdict")
    git commit -q -F - <<EOF
${subject}

${summary}

Evidence factory run: ${RUN_URL}
EOF
    work_commit=$(git rev-parse HEAD)
  fi
fi

if [[ "$OUTCOME" == "failed" && -z "$reason" ]]; then
  if [[ -f "$verdict" ]]; then reason=$(json "$verdict" reason); fi
  if [[ -z "$reason" ]]; then reason=$(json "$result" reason); fi
fi

pushed=""
landed_sha=""
for attempt in 1 2 3; do
  git fetch -q "$remote" main
  if [[ -n "$work_commit" ]]; then
    if ! git rebase -q FETCH_HEAD; then
      git rebase --abort || true
      mkdir -p .evidence-build
      git format-patch -1 "$work_commit" --stdout > .evidence-build/conflicted.patch
      git checkout -q --detach FETCH_HEAD
      work_commit=""
      OUTCOME="failed"; reason="The change conflicted with newer commits on main; the patch is in the run artifacts."
    fi
  else
    git checkout -q --detach FETCH_HEAD
  fi

  record_args=(--outcome "$OUTCOME" --result "$result" --run-url "$RUN_URL")
  landed_sha=""
  if [[ -n "$work_commit" ]]; then
    landed_sha=$(git rev-parse HEAD)
    record_args+=(--commit "$landed_sha")
  fi
  if [[ -n "$reason" ]]; then record_args+=(--reason "$reason"); fi
  if [[ -f "$scores" ]]; then record_args+=(--scores "$scores"); fi
  if [[ -f "$verdict" ]]; then record_args+=(--verdict "$verdict"); fi
  $EB import > /dev/null
  $EB record "$ITEM" "${record_args[@]}"

  git add build-specs/evidence-files/build-queue.json
  queue_commit=""
  if ! git diff --cached --quiet; then
    git commit -q -m "chore(factory): record ${kind} ${OUTCOME} for ${ITEM}" -m "Run: ${RUN_URL}"
    queue_commit="yes"
  fi

  if git push -q "$remote" HEAD:main; then
    pushed="yes"
    break
  fi
  echo "Push rejected (attempt ${attempt}); main moved. Retrying on the new tip."
  if [[ -n "$queue_commit" ]]; then git reset -q --hard HEAD~1; fi
done

if [[ -z "$pushed" ]]; then
  echo "::error::Could not push to main after 3 attempts."
  exit 1
fi

echo "landed_outcome=${OUTCOME}" >> "${GITHUB_OUTPUT:-/dev/null}"
if [[ -n "$landed_sha" ]]; then echo "landed_commit=${landed_sha}" >> "${GITHUB_OUTPUT:-/dev/null}"; fi
echo "Recorded ${kind} ${OUTCOME} for ${ITEM}${reason:+ — $reason}."
