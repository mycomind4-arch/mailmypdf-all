#!/usr/bin/env bash
# Lands (or records the failure of) one evidence build on main.
#
# Called by .github/workflows/evidence-build.yml from a copy outside the
# checkout, after scripts/evidence-build.mjs `run` has written
# .evidence-build/result.json. The builder agent never has push credentials;
# only this step does, and it pushes only:
#   - the agent's work, when the run's scope and gate checks passed and the
#     diff contains no credential, plus
#   - the queue status update in build-specs/evidence-files/build-queue.json.
#
# Required env: ITEM, OUTCOME (built|partial|failed|rejected), RUN_URL, EB (command
# that runs the trusted evidence-build.mjs copy), GITHUB_TOKEN,
# GITHUB_REPOSITORY, GITHUB_WORKSPACE. Optional: SCAN_A, SCAN_O (secret
# values to refuse in the diff).
set -euo pipefail

: "${ITEM:?}" "${OUTCOME:?}" "${RUN_URL:?}" "${EB:?}" "${GITHUB_TOKEN:?}" "${GITHUB_REPOSITORY:?}" "${GITHUB_WORKSPACE:?}"

cd "$GITHUB_WORKSPACE"
work_dir=".evidence-build"
result="$GITHUB_WORKSPACE/$work_dir/result.json"
# EVIDENCE_BUILD_REMOTE lets the test suite point this at a local bare repository.
remote="${EVIDENCE_BUILD_REMOTE:-https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}.git}"
reason=""

git config user.name "MailMyPDF evidence builder"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

discard_work() {
  git reset -q --hard HEAD
  git clean -fdq -e "$work_dir"
}

kind=$(node -p "require('$result').kind ?? 'build'" 2>/dev/null || echo build)

if [[ "$OUTCOME" == "built" || "$OUTCOME" == "partial" ]]; then
  git add -A
  git rm -r -q --cached --ignore-unmatch -- "$work_dir" > /dev/null
  for secret in "${SCAN_A:-}" "${SCAN_O:-}"; do
    if [[ -n "$secret" ]] && git diff --cached | grep -qF -- "$secret"; then
      echo "::error::The builder's changes contain a credential. Nothing was landed."
      git diff --cached --name-only > "$work_dir/credential-leak-files.txt"
      git reset -q
      discard_work
      OUTCOME="failed"
      reason="A credential appeared in the builder's changes; nothing landed. Rotate the key."
      break
    fi
  done
fi

work_commit=""
if [[ "$OUTCOME" == "built" || "$OUTCOME" == "partial" ]]; then
  summary=$(node -e '
    const r = require(process.argv[1]);
    const lines = [];
    if (r.report?.summary) lines.push(r.report.summary);
    if (r.report?.remaining?.length) lines.push("", "Remaining:", ...r.report.remaining.map((x) => "- " + x));
    if (r.report?.followUps?.length) lines.push("", "Needs a human:", ...r.report.followUps.map((x) => "- " + x));
    if (r.review) lines.push("", "Independent review: " + r.review.verdict + (r.review.checkedFacts?.length ? " (" + r.review.checkedFacts.length + " facts checked against sources)" : ""));
    lines.push("", "Gates: " + (r.gateSummary ?? []).map((g) => g.id + (g.ok ? " ok" : " FAIL")).join(", "));
    console.log(lines.join("\n"));
  ' "$result")
  case "$kind" in
    research) subject="docs(evidence): research ${ITEM} evidence file" ;;
    refresh) subject="docs(evidence): re-verify ${ITEM}" ;;
    discover) subject="docs(discovery): add workflow opportunity candidates" ;;
    *) subject="feat(factory): build ${ITEM} from its evidence file (${OUTCOME})" ;;
  esac
  git commit -q -F - <<EOF
${subject}

${summary}

Evidence build run: ${RUN_URL}
EOF
  work_commit=$(git rev-parse HEAD)
else
  discard_work
fi

pushed=""
for attempt in 1 2 3; do
  git fetch -q "$remote" main
  if [[ -n "$work_commit" ]]; then
    if ! git rebase -q FETCH_HEAD; then
      git rebase --abort || true
      git format-patch -1 "$work_commit" --stdout > "$work_dir/patch.diff"
      git reset -q --hard FETCH_HEAD
      work_commit=""
      OUTCOME="failed"
      reason="The build conflicted with newer commits on main; the patch is in the run artifacts."
    fi
  else
    git reset -q --hard FETCH_HEAD
  fi

  record_args=(--outcome "$OUTCOME" --result "$result" --run-url "$RUN_URL")
  landed_sha=""
  if [[ -n "$work_commit" ]]; then
    landed_sha=$(git rev-parse HEAD)
    record_args+=(--commit "$landed_sha")
  fi
  if [[ -n "$reason" ]]; then record_args+=(--reason "$reason"); fi
  $EB import > /dev/null
  $EB record "$ITEM" "${record_args[@]}" --rank

  git add build-specs/evidence-files/build-queue.json
  queue_commit=""
  if ! git diff --cached --quiet; then
    git commit -q -m "chore(factory): record evidence build ${OUTCOME} for ${ITEM}" -m "Run: ${RUN_URL}"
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
echo "Recorded ${OUTCOME} for ${ITEM}."
