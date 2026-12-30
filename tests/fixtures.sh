#!/bin/bash
set -euo pipefail
# Pass two reference photos and the clip as input paths. The fourth argument is an empty scratch directory.
dir="${4:?include an empty scratch directory}"
mkdir -p "$dir"
ffmpeg -loglevel error -n -i "$1" -f rawvideo -pix_fmt rgba "$dir/IMG_A.rgba"
ffmpeg -loglevel error -n -i "$2" -f rawvideo -pix_fmt rgba "$dir/IMG_B.rgba"
ffmpeg -loglevel error -n -i "$3" -vf "fps=2" -pix_fmt rgba -f rawvideo "$dir/aqua.rgba"
