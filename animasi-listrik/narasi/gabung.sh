#!/usr/bin/env bash
# Menggabungkan narasi s0..s7.mp3 ke video animasi pada detik mulai tiap adegan.
# Pemakaian: narasi/gabung.sh [video-masuk] [video-keluar]
VIN=${1:-animasi-instalasi-listrik.mp4}; VOUT=${2:-animasi-instalasi-listrik-narasi.mp4}
set -e
cd "$(dirname "$0")/.."
START=(0.8 14.8 56.3 77.8 111.3 126.8 143.3 159.2)   # detik mulai tiap klip
IN=(); F=""; MIX=""
for i in "${!START[@]}"; do
  IN+=(-i "narasi/s$i.mp3"); ms=$(python3 -c "print(int(${START[$i]}*1000))")
  F+="[$((i+1)):a]adelay=${ms}|${ms},aresample=44100[a$i];"; MIX+="[a$i]"
done
ffmpeg -y -loglevel error -i "$VIN" "${IN[@]}" \
  -filter_complex "${F}${MIX}amix=inputs=${#START[@]}:normalize=0,loudnorm=I=-16:TP=-1.5,apad[aout]" \
  -map 0:v -map "[aout]" -c:v copy -c:a aac -b:a 160k -shortest "$VOUT"
echo "selesai: $VOUT"
