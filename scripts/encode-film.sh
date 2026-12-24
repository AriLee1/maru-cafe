#!/usr/bin/env bash
# Compress the raw Higgsfield entrance film for scroll-scrubbed playback.
#
#   film-src/entrance-raw.mp4  (not committed)
#     → public/assets/film/entrance.mp4               desktop, source size (capped at 1080p), ≤ 25 MB (CLAUDE.md)
#     → public/assets/film/entrance-mobile.mp4        720p,                                    ≤ 16 MB
#     → public/assets/film/entrance-poster.jpg        first frame of each
#     → public/assets/film/entrance-mobile-poster.jpg
#
# Every frame is a keyframe (-g 1), so a seek decodes exactly one frame in either
# direction: scrubbing backwards costs the same as forwards. +faststart puts the
# index up front. If a file is over budget, its CRF goes up by 1 and it is encoded again.
#
# Usage: bash scripts/encode-film.sh
#   FFMPEG=/path/to/ffmpeg         use a specific ffmpeg binary (default: ffmpeg on PATH)
#   CRF_DESKTOP=18 CRF_MOBILE=22   starting quality
set -euo pipefail
cd "$(dirname "$0")/.."

FFMPEG="${FFMPEG:-ffmpeg}"
SRC=film-src/entrance-raw.mp4
OUT=public/assets/film
MB=$((1024 * 1024))

[ -f "$SRC" ] || { echo "missing $SRC" >&2; exit 1; }
mkdir -p "$OUT"

size_of() { wc -c < "$1" | tr -d ' '; }

# encode <name> <start crf> <max MB> <scale filter>
encode() {
  local name=$1 crf=$2 max=$3 scale=$4
  local file="$OUT/$name.mp4"
  while :; do
    echo "→ $name (crf $crf)"
    "$FFMPEG" -hide_banner -loglevel error -y -i "$SRC" -an -vf "$scale" \
      -c:v libx264 -pix_fmt yuv420p -crf "$crf" -preset slow \
      -g 1 -keyint_min 1 -sc_threshold 0 -movflags +faststart "$file"
    local bytes
    bytes=$(size_of "$file")
    if [ "$bytes" -le $((max * MB)) ]; then break; fi
    echo "  $((bytes / MB)) MB > $max MB, retrying"
    crf=$((crf + 1))
  done
  "$FFMPEG" -hide_banner -loglevel error -y -i "$file" -frames:v 1 -q:v 3 "$OUT/$name-poster.jpg"
}

# desktop: keep the source size; only shrink if it is taller than 1080p
encode entrance "${CRF_DESKTOP:-18}" 25 "scale=-2:'min(ih,1080)'"
encode entrance-mobile "${CRF_MOBILE:-22}" 16 "scale=-2:720"

echo
for f in "$OUT"/entrance*; do
  printf '%-45s %6.1f MB\n' "$f" "$(awk "BEGIN{print $(size_of "$f")/$MB}")"
done
