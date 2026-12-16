#!/bin/sh
set -eu
test_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
output=$(mktemp)
trap 'rm -f "$output"' EXIT
google-chrome --headless --no-sandbox --disable-gpu --dump-dom "file://$test_dir/test.html" >"$output"
cat "$output"
grep -q '<title>PASS</title>' "$output"
