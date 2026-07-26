#!/usr/bin/env bash
# Generates male + female Korean pronunciation audio via local espeak-ng —
# see CLAUDE.md "Audio Pronunciation" for the full rationale (no license-free
# pre-recorded source exists for this; espeak-ng is offline, no API key,
# matches this project's self-hosted-everything approach; it sounds
# synthetic/robotic, not natural, and that's a known, accepted tradeoff).
#
# Usage: ./scripts/generate_audio.sh <output-subfolder> <roman1>:<hangul1> [<roman2>:<hangul2> ...]
# Example (the 10 basic vowels, already run to produce audio/vowels/):
#   ./scripts/generate_audio.sh vowels a:아 ya:야 eo:어 yeo:여 o:오 yo:요 u:우 yu:유 eu:으 i:이
#
# Voice params: male = `-v ko`, female = `-v ko+f3` (a built-in female-formant
# variant). Both use `-s 130` (slower than espeak's ~175wpm default, for
# learner clarity) and slightly separated pitch (`-p 45` / `-p 55`) to make
# the two voices easier to tell apart. Output is mono 64kbps mp3 — plenty for
# speech, keeps each file a few KB.

set -euo pipefail

if [ $# -lt 2 ]; then
  echo "Usage: $0 <output-subfolder> <roman>:<hangul> [<roman>:<hangul> ...]" >&2
  exit 1
fi

SUBFOLDER="$1"; shift
OUTDIR="$(dirname "$0")/../audio/$SUBFOLDER"
mkdir -p "$OUTDIR"

for pair in "$@"; do
  roman="${pair%%:*}"
  hangul="${pair##*:}"
  tmp_male=$(mktemp --suffix=.wav)
  tmp_female=$(mktemp --suffix=.wav)

  espeak-ng -v ko    -s 130 -p 45 -w "$tmp_male"   "$hangul"
  espeak-ng -v ko+f3 -s 130 -p 55 -w "$tmp_female" "$hangul"

  ffmpeg -y -loglevel error -i "$tmp_male"   -ac 1 -b:a 64k "$OUTDIR/${roman}-male.mp3"
  ffmpeg -y -loglevel error -i "$tmp_female" -ac 1 -b:a 64k "$OUTDIR/${roman}-female.mp3"

  rm -f "$tmp_male" "$tmp_female"
  echo "Generated $OUTDIR/${roman}-male.mp3 and ${roman}-female.mp3 (from $hangul)"
done
