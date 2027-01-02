set -u; cd /tmp/db-2700-a
rel(){ [ -s src/$2 ] || curl -sSfL --retry 3 -o src/$2 https://github.com/rudedude181811818/races/releases/download/reels/$1.mp4 || echo FAIL $2; }
br(){ [ -s src/$2 ] || curl -sSfL --retry 3 -o src/$2 https://raw.githubusercontent.com/rudedude181811818/races/$1/$2 || { gh api -H 'Accept: application/vnd.github.raw' "repos/rudedude181811818/races/contents/$2?ref=$1" > src/$2 || echo FAIL $2; }; }
export -f rel br
{
while read i n; do echo "rel $i $n.mp4"; done <<X
3 2027-01-06-leadville-100-3d1
9 2026-12-25-bighorn-100-3d1
10 2026-12-26-massanutten-100-3d1
15 2026-12-26-massanutten-100-b-3d1
27 2027-02-04-hardrock-mile-92-cutoff-s1
31 2027-01-31-pikes-smokers-1956-s2
34 2027-02-05-badwater-everyone-finished-s3
35 2027-02-01-badwater-23-then-6-s4
37 2027-02-03-wasatch-smoke-142-out-s3
41 2027-01-05-pikes-sent-back-s2
44 2027-02-02-leadville-mile-64-cutoff-s1
45 2027-01-10-leadville-five-out-then-won-s3
46 2027-01-14-pikes-first-woman-1959-s3
47 2027-01-17-hardrock-6-hours-to-aid-s1
X
for n in 2027-01-02-wasatch-100-3d1; do echo "br reel-files $n.mp4"; done
for n in 2027-01-11-wasatch-top-3d2 2027-01-15-leadville-buckles-3d2; do echo "br reel-in $n.mp4"; done
for n in 2027-01-21-quad-rock-halfway 2027-01-22-worlds-end-16-finishers 2027-01-23-bull-run-no-mountains 2027-01-24-silverheels-55-started 2027-01-25-arrowhead-67-on-foot couldyou-grindstone-all-night couldyou-hardrock-handies-at-night couldyou-run-rabbit-run-last-21 couldyou-speedgoat-95-minutes couldyou-wasatch-last-150-minutes; do echo "br reel-in-db0400c $n.mp4"; done
for n in 2026-12-24-badwater-on-skis-3d2 2027-01-01-badwater-back-at-80-3d2 2027-01-04-hardrock-28-minutes-3d2 2027-01-05-wasatch-nobody-finished-3d2 2027-01-12-hardrock-one-second-3d2; do echo "br reel-in-db2000b $n.mp4"; done
for n in 2026-12-28-leadville-way-home-3d2-endc 2026-12-31-hardrock-low-point-3d2-enda; do echo "br reel-in-db2040a $n.mp4"; done
for n in 2027-01-09-hardrock-5-percent-3d2 2027-01-13-wasatch-first-five-3d2 2027-01-15-hardrock-average-40-hours-3d2 2027-01-19-badwater-below-sea-level-3d2; do echo "br reel-in-db2130b $n.mp4"; done
} | xargs -P 6 -I{} bash -c '{}'
