#!/usr/bin/env bash
# Renders one 1600x1000 cover per project into public/projects/<key>.jpg
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$here/../../public/projects"; mkdir -p "$out"
for k in ultron tempu vintuna a11y chatbot shortener laravel shopify video portfolio fundamentals; do
  google-chrome --headless=new --disable-gpu --hide-scrollbars --window-size=1600,1000 \
    --virtual-time-budget=4000 --screenshot="$out/$k.png" "file://$here/cover.html?p=$k" >/dev/null 2>&1
  echo "rendered $k"
done
