#!/usr/bin/env bash
# Renders every photograph the landing page uses, in Cycles. Frames already on disk are skipped, so the
# script can be stopped and run again. The two camera moves are rendered ends first, then ever finer, and
# a first coarse pass of each comes before the fine pass of either: what is on disk at any moment is a
# usable, coarser version of the whole page.
#
#   scripts/studio/render-all.sh <assets-dir> <art-dir> <render-dir>
set -euo pipefail
ASSETS=$1
ART=$2
OUT=$3
PY=${PY:-python3}
here=$(dirname "$0")
shot() { "$PY" "$here/desk.py" --assets "$ASSETS" --art "$ART" --out "$OUT" "$@" 2>&1 | grep -E "rendered|Error|Traceback|Exception|line [0-9]+" || true; }

shot --shot hero --frames 0:47:48 --count 13
for still in lamp dice cards book clock mug archive tangents level morning; do shot --shot "$still" --frames still; done
shot --shot hero-tall --frames 0:23:24 --count 13
shot --shot hero --frames 0:47:48
shot --shot hero-tall --frames 0:23:24
