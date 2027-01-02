#!/bin/bash
# The working tree's changed and new source files, tests and tools laid into the copy the tests run in (not the models, not the pictures).
cd /home/user/Seventy_Steps
{ git diff --name-only HEAD; git ls-files --others --exclude-standard; } | grep -v "^public/creatures/" | grep -v "^src/data/hurt/shapes/" | while read -r f; do
  mkdir -p "/home/user/test_copy/$(dirname "$f")"
  [ -e "$f" ] && cp --remove-destination "$f" "/home/user/test_copy/$f"
done
