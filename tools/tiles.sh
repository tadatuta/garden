#!/usr/bin/env bash
set -eu
# Decode once and build a four-level pyramid.
mkdir -p research public/atlas
if [[ ! -f research/bosch.jpg ]]; then
  curl -fLsS https://upload.wikimedia.org/wikipedia/commons/9/96/The_Garden_of_earthly_delights.jpg -o research/bosch.jpg
fi
node tools/tiles.mjs
