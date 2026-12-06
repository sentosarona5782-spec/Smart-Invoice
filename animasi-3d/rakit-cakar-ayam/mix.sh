#!/bin/bash
# Gabungkan video render + efek suara sintetis -> MP4 final
set -e
cd "$(dirname "$0")"
python3 sfx.py
ffmpeg -y -loglevel error -i video_raw.mp4 -i sfx.wav -filter_complex "[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 44100 -movflags +faststart -shortest \
 rakit_cakar_ayam_9x16.mp4
echo done
