#!/bin/sh
# Runs after gen-recipes.py: build data, translate to Polish, merge, and write a short report (catalog/REPORT.txt).
cd "$(dirname "$0")/.."
while pgrep -f "gen-recipes.py" >/dev/null; do sleep 60; done
python3 catalog/build-data.py > catalog/REPORT.txt
python3 catalog/tr-recipes.py > catalog/tr.out 2>&1
python3 tr/merge-pl.py > catalog/merge.out 2>&1
{
  echo "EN: $(grep -c ' ok ' catalog/gen.log) ok, FAIL: $(grep -c 'FAIL' catalog/gen.log)"; grep 'FAIL' catalog/gen.log | cut -c1-200
  echo "PL: $(grep -c ' ok ' catalog/tr.log) ok, FAIL: $(grep -c 'FAIL' catalog/tr.log)"; grep 'FAIL' catalog/tr.log | cut -c1-200
  head -3 catalog/merge.out; echo "merge problems: $(($(wc -l < catalog/merge.out) - 1))"
} >> catalog/REPORT.txt
cat catalog/REPORT.txt | head -40
