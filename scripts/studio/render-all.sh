#!/usr/bin/env bash
# Renders every studio sequence and still the landing page uses, in Cycles.
# Frames already on disk are skipped, so the script can be stopped and run again.
#
#   PY=<python with bpy> scripts/studio/render-all.sh <assets-dir> <render-dir>
set -euo pipefail
PY=${PY:-python3}
ASSETS=$1
OUT=$2
here=$(dirname "$0")
"$PY" "$here/hero.py"    --assets "$ASSETS" --out "$OUT/hero"    --frames 0:47:48 --width 1600 --height 1000 --samples 40
"$PY" "$here/stairs.py"  --assets "$ASSETS" --out "$OUT/stairs"  --frames still   --width 1600 --height 1100 --samples 64
"$PY" "$here/topics.py"  --assets "$ASSETS" --out "$OUT/topics"  --width 1100 --height 1100 --samples 48
"$PY" "$here/solids.py"  --assets "$ASSETS" --out "$OUT/solids"  --frames 0:19:20 --width 640 --height 640 --samples 36
"$PY" "$here/final.py"   --assets "$ASSETS" --out "$OUT/final"   --frames 0:29:30 --width 880 --height 1100 --samples 36
"$PY" "$here/archive.py" --assets "$ASSETS" --out "$OUT/archive" --frames 0:35:36 --width 1440 --height 900 --samples 32
