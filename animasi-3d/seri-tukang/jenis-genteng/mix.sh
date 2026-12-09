#!/bin/bash
# Gabungkan video_raw.mp4 + narasi (mulai 0,5 dtk), tanpa musik. Subtitle sudah ada di animasi.
cd "$(dirname "$0")"
ffmpeg -y -i video_raw.mp4 -i audio/narasi.mp3 \
  -af "adelay=500:all=1,apad=whole_dur=53.5,loudnorm=I=-14:TP=-1.5:LRA=11" \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 44100 -movflags +faststart -shortest \
  4_jenis_genteng_9x16.mp4
