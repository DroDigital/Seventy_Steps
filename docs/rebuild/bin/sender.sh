#!/bin/bash
# sender.sh: brings the work under way off this machine. The keeper (keeper.py) writes every hand's working copy down every few seconds, here, as refs/saves/<name>; this sends what is new of them
# to the job's branch: every 25 minutes, and at once when the usage limit falls. Game files and working papers only; never a record of a conversation.
#   start: setsid nohup bash sender.sh > sender.log 2>&1 &     stop: kill $(cat $S/sender.pid)     once: bash sender.sh now
# Each time one bundle, docs/rebuild/wip/<stamp>.bundle, holds all that was not in the ones before it. All of it back, in a fresh checkout of this branch:
#   for f in docs/rebuild/wip.bundle $(ls docs/rebuild/wip/*.bundle | sort); do git fetch -q "$f" '+refs/*:refs/back/*'; done      (then git checkout -b wip/<name> refs/back/sending/<name>)
S=$S
R=/home/user/Seventy_Steps
B=claude/busy-ritchie-urt4uf
T='Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01U2DbPiifAwPNomZvgKZg69'
D=/root/.claude/projects/-home-user-Seventy-Steps/5b15dc53-1b92-520d-99e8-3aaddad726a3/subagents/workflows
say() { echo "$(date -u +%T) $*"; }
papers() { # the working papers, as text
  cp "$S"/notes/*.md docs/rebuild/guides/; cp "$S"/assets/lists/*.md docs/rebuild/lists/; cp "$S"/assets/needs/*.json docs/rebuild/needs/; cp "$S"/runs/*.js docs/rebuild/runs/
  mkdir -p docs/rebuild/bin/plankit; cp "$S"/bin/*.py "$S"/bin/*.sh docs/rebuild/bin/; cp "$S"/plankit/*.py docs/rebuild/bin/plankit/ 2>/dev/null; cp "$S"/plans/*.json docs/rebuild/plans_json/ 2>/dev/null; cp "$S"/wt/design/docs/places/*.md docs/rebuild/places/ 2>/dev/null
  grep -rl "$S" docs/rebuild --include='*.md' --include='*.json' --include='*.js' --include='*.py' --include='*.sh' 2>/dev/null | xargs -r sed -i "s#$S#\$S#g"
  if grep -rlIi -E 'contact\.dro|icloud\.com|Signature=|Key-Pair-Id=[A-Z0-9]' docs/rebuild --include='*.md' --include='*.json' --include='*.js' --exclude='sender.sh' | grep -q .; then say 'PRIVATE WORD in the papers: papers not sent'; git checkout -q -- docs/rebuild; git clean -fdq docs/rebuild; fi
}
send() {
  cd "$R" || return 1
  git fetch -q origin "$B" || { say 'no fetch'; return 1; }
  [ -d "$S/wt/save" ] || git worktree add -q --detach "$S/wt/save" FETCH_HEAD
  at=$(git rev-parse FETCH_HEAD)
  cd "$S/wt/save" && git checkout -q -f --detach "$at" && git clean -fdq docs/rebuild || return 1
  papers
  mkdir -p docs/rebuild/wip
  new=(); not=()
  while read -r o n; do s=$(git rev-parse -q --verify "refs/sent/$n") || s=; [ "$s" = "$o" ] || new+=("refs/saves/$n"); done < <(git for-each-ref --format='%(objectname) %(refname:lstrip=2)' refs/saves)
  while read -r o; do not+=("^$o"); done < <(git for-each-ref --format='%(objectname)' refs/sent; git bundle list-heads docs/rebuild/wip.bundle 2>/dev/null | cut -d' ' -f1)
  f=docs/rebuild/wip/$(date -u +%m%d-%H%M%S).bundle
  if [ ${#new[@]} -gt 0 ]; then
    declare -A was; for r in "${new[@]}"; do was[$r]=$(git rev-parse "$r"); git update-ref "refs/sending/${r#refs/saves/}" "${was[$r]}"; done
    if git bundle create -q "$f" $(for r in "${new[@]}"; do echo "refs/sending/${r#refs/saves/}"; done) "${not[@]}" ^origin/main "^$at" 2>"$S/work/bundle.err"; then
      [ "$(stat -c %s "$f")" -lt 95000000 ] || { say "$f is $(stat -c %s "$f") bytes, too great for GitHub: NOT SENT"; rm -f "$f"; new=(); }
    else grep -q 'empty bundle' "$S/work/bundle.err" || { say "bundle: $(head -c 300 "$S/work/bundle.err")"; new=(); }; rm -f "$f"; fi
  fi
  git add -A docs/rebuild
  if git diff --cached --quiet; then say 'nothing new to send'; return 0; fi
  git commit -q -m "Work under way, saved off the machine [skip ci]

$T"
  for t in 1 2 3 4; do
    if timeout 200 git push -q origin "HEAD:refs/heads/$B" 2>"$S/work/push.err"; then
      for r in "${new[@]}"; do git update-ref "refs/sent/${r#refs/saves/}" "${was[$r]}"; done
      say "sent $(git log --format=%h -1): ${new[*]#refs/saves/} $(stat -c %s "$f" 2>/dev/null || echo 0) bytes"; return 0
    fi
    sleep $((t * 4))
  done
  say "push failed: $(head -c 200 "$S/work/push.err")"; return 1
}
if [ "$1" = now ]; then send; exit; fi
echo $$ > "$S/sender.pid"; touch "$S/work/guard.since"; next=0
while true; do
  hit=$(find "$D" -name 'agent-*.jsonl' -newer "$S/work/guard.since" -print0 | xargs -0 -r -n 1 sh -c 'tail -n 3 "$1" | grep -q -E "You.ve hit your [0-9a-z -]*limit" && echo "$1"' _ | head -1)
  if [ -n "$hit" ]; then say "the limit fell ($(basename "$hit"))"; sleep 8; send; touch "$S/work/guard.since"; next=$(( $(date +%s) + 1500 )); fi
  if [ "$(date +%s)" -ge $next ]; then send; next=$(( $(date +%s) + 1500 )); fi
  sleep 20
done
