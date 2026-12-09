#!/bin/bash
# Gabungkan video render + narasi (mulai 0,6 detik) + musik latar -> MP4 final
set -e
cd "$(dirname "$0")"
ffmpeg -y -loglevel error -i video_raw.mp4 -i ../audio/narasi_A.mp3 -i music.wav -filter_complex \
 "[1:a]adelay=600|600,apad=whole_dur=142.5,asplit=2[n][n2];[2:a]volume=0.32[m];[m][n]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=400[md];\
[md][n2]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 44100 -movflags +faststart -shortest \
 ../footplat_cakar_ayam_70x70_9x16.mp4
echo done
