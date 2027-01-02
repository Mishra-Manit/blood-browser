#!/bin/sh
# Run once in the Linux image build, after installing fonts, as the eventual browser user.
set -eu
browser=${1:-blood-browser}
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
# On a cold snapshot the initial font scan can outlast the default 30-second page budget.
"$browser" screenshot --timeout-ms 120000 --html '<p>Local font check</p>' -o "$dir/check.png"
index=${XDG_CACHE_HOME:-"$HOME/.cache"}/blood-browser/fonts.idx
test -s "$dir/check.png" && test -s "$index" || {
  echo "Font preparation failed. Check the installed fonts and permissions on $index" >&2
  exit 1
}
printf 'Prepared %s\n' "$index"
