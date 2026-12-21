#!/bin/bash
# run inside a race folder: bash ../kit3d/render.sh out.mp4   (about 6 min on 4 cores)
K=$(dirname "$(realpath "$0")"); N=$(python3 -c "import json;t=json.load(open('build/t.json'));print(int(max(v[1] for v in t.values())*30))"); S=$((N/3+1))
for i in 0 1 2; do NUMBA_NUM_THREADS=2 python3 $K/film.py seg build/p$i.mp4 $((i*S)) $((i*S+S)) & done; wait
printf "file p0.mp4\nfile p1.mp4\nfile p2.mp4\n" > build/l.txt
ffmpeg -y -v error -f concat -i build/l.txt -i build/a.m4a -c:v libx264 -preset medium -crf 23 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -c:a copy -shortest -movflags +faststart "$1"; ls -la "$1"
