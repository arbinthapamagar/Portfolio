#!/usr/bin/env bash
# real.sh <key> <query-string>  → public/projects/<key>.jpg from real screenshots in shots/
here="$(cd "$(dirname "$0")" && pwd)"; out="$here/../../public/projects"
google-chrome --headless=new --disable-gpu --hide-scrollbars --window-size=1600,1000 --virtual-time-budget=4000 \
  --allow-file-access-from-files --screenshot="/tmp/cover-$1.png" "file://$here/real.html?$2" >/dev/null 2>&1
magick "/tmp/cover-$1.png" -quality 86 "$out/$1.jpg" && rm "/tmp/cover-$1.png" && echo "made $1.jpg"
