#!/bin/sh
set -eu
cd -P "$(dirname "$0")/.."
case "$(/usr/bin/uname -m)" in
  arm64) arch=arm64 ;;
  x86_64) arch=x64 ;;
  *) exit 1 ;;
esac
exec "$PWD/MacOS/node-$arch" "$PWD/Resources/host.mjs"
