#!/bin/sh
cd "$(dirname "$0")"
python3 gen-recipes.py --only sauerbraten,dakgalbi > retry.out 2>&1
python3 build-data.py > REPORT.txt
python3 tr-recipes.py --batch 3 > tr.out 2>&1
python3 ../tr/merge-pl.py > merge.out 2>&1
{ echo "EN: $(ls recipes | grep -vc rejected) recipes; still failing: $(ls recipes | grep rejected | tr '\n' ' ')"
  echo "PL: $(ls pl | grep -vc rejected) translated; failing: $(ls pl | grep rejected | tr '\n' ' ')"
  head -1 merge.out; echo "merge problems: $(($(wc -l < merge.out) - 1))"; } >> REPORT.txt
cat REPORT.txt
