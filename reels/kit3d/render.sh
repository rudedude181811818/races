#!/bin/bash
# run inside a race folder: bash ../kit3d/render.sh out.mp4   (about 6 min on 4 cores)
set -e
K=$(dirname "$(realpath "$0")"); N=$(python3 -c "import json;t=json.load(open('build/t.json'));print(int(max(v[1] for v in t.values())*30))"); S=$((N/3+1)); pids=()
part() { NUMBA_NUM_THREADS=${2:-2} python3 "$K/film.py" seg build/p$1.mp4 $(($1*S)) $(($1*S+S)); }
for i in 0 1 2; do part $i & pids[i]=$!; done
# a part that was stopped halfway (out of memory) would leave a hole in the film: note it, and make it again alone
again=(); for i in 0 1 2; do wait ${pids[i]} || again+=($i); done
for i in "${again[@]}"; do echo "part $i stopped early, once more" >&2; part $i 4 || { echo "part $i of the film stopped twice" >&2; exit 1; }; done
printf "file p0.mp4\nfile p1.mp4\nfile p2.mp4\n" > build/l.txt
ffmpeg -y -v error -f concat -i build/l.txt -i build/a.m4a -c:v libx264 -preset medium -crf 23 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -c:a copy -shortest -movflags +faststart "$1"; ls -la "$1"
