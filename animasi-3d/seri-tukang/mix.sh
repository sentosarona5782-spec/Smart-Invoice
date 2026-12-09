#!/bin/bash
# usage: ./mix.sh <folder> <nama_output.mp4>   -> gabung video_raw.mp4 + efek suara sintetis
set -e
cd "$(dirname "$0")/$1"
python3 sfx.py
ffmpeg -y -loglevel error -i video_raw.mp4 -i sfx.wav -filter_complex "[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 44100 -movflags +faststart -shortest "$2"
echo "done $2"
