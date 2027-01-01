#!/bin/bash
# guard.sh [minutes]: waits for the usage limit to fall (its words in any agent's record newer than this start), then saves: commits what lies uncommitted in every hand's working copy
# (text and code only, nothing over 3 MB), puts each of their branches into a bundle, docs/rebuild/wip/<name>.bundle, and pushes those to the job's branch, so that nothing is lost with the machine.
# guard.sh now: saves at once.
S=$S
R=/home/user/Seventy_Steps
B=claude/busy-ritchie-urt4uf
T='Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01U2DbPiifAwPNomZvgKZg69'
D=/root/.claude/projects/-home-user-Seventy-Steps/5b15dc53-1b92-520d-99e8-3aaddad726a3/subagents/workflows
save() {
  for w in "$S"/wt/*/; do
    n=$(basename "$w"); [ "$n" = save ] && continue
    cd "$w" || continue
    git ls-files -m -o --exclude-standard -- src tests tools docs public | while read -r f; do [ -f "$f" ] && [ "$(stat -c %s "$f")" -lt 3000000 ] && git add -- "$f"; done
    git diff --cached --quiet || git commit -q -m "Saved as it stood when the limit fell

$T"
  done
  cd "$R" || exit 1
  [ -d "$S/wt/save" ] || git worktree add -q --detach "$S/wt/save" "$B"
  cd "$S/wt/save" && git checkout -q --detach "$B" && mkdir -p docs/rebuild
  git rm -q --ignore-unmatch docs/rebuild/wip.bundle; mkdir -p docs/rebuild/wip; rm -f docs/rebuild/wip/*.bundle
  for b in $(git for-each-ref --format='%(refname:short)' refs/heads/wip); do # (one to a branch: GitHub takes no file over 100 MB)
    f=docs/rebuild/wip/${b#wip/}.bundle
    git bundle create -q "$f" "$b" "^$B" "^origin/main" 2>/dev/null || { rm -f "$f"; continue; }
    [ "$(stat -c %s "$f")" -lt 95000000 ] || { echo "$f is too great: not saved"; rm -f "$f"; }
  done
  git add -A docs/rebuild && git commit -q -m "Save the work under way of every hand (for each: git fetch docs/rebuild/wip/<name>.bundle wip/<name>:wip/<name>) [skip ci]

$T"
  for t in 1 2 3 4; do timeout 100 git push -q origin "HEAD:$B" && { echo "pushed $(git log --oneline -1) $(du -sh docs/rebuild/wip | cut -f1)"; return 0; }; sleep $((t * 4)); done
  echo "push failed"
}
if [ "$1" = now ]; then save; exit; fi
end=$(( $(date +%s) + ${1:-110} * 60 ))
touch "$S/work/guard.since"
while [ "$(date +%s)" -lt $end ]; do
  hit=$(find "$D" -name 'agent-*.jsonl' -newer "$S/work/guard.since" -print0 | xargs -0 -r -n 20 sh -c 'for f; do tail -c 6000 "$f" | grep -l -E "You.ve hit your [0-9a-z -]*limit" >/dev/null 2>&1 && echo "$f"; done' _ | head -3)
  # the words must be the agent's last ones, not an old line of its record
  for f in $hit; do
    if tail -n 3 "$f" | grep -q -E "You.ve hit your [0-9a-z -]*limit"; then echo "limit seen in $(basename "$f")"; save; exit 0; fi
  done
  sleep 30
done
echo "guard: its time is over, no limit seen"
