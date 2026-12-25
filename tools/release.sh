#!/usr/bin/env bash
set -eu
[[ "$1" =~ ^v[0-9]+$ && ! -e "builds/$1" ]]
npm run build
mkdir -p builds
mv dist "builds/$1"
ln -sfn "$1" builds/latest
