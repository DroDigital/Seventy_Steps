#!/bin/bash
# The branch's source files, tests and tools that differ from the commit the test copy stands on, laid into it (not the models, not the pictures). Files gone since are taken out of it.
cd /home/user/Seventy_Steps
base=$(git -C /home/user/test_copy rev-parse HEAD)
{ git diff --name-only "$base"; git ls-files --others --exclude-standard; } | sort -u | grep -v "^public/creatures/\|^\.handover/\|^src/data/hurt/shapes/" | while read -r f; do
  if [ -e "$f" ]; then cmp -s "$f" "/home/user/test_copy/$f" && continue; mkdir -p "/home/user/test_copy/$(dirname "$f")"; cp --remove-destination "$f" "/home/user/test_copy/$f"; echo "$f"; else rm -f "/home/user/test_copy/$f"; fi
done
