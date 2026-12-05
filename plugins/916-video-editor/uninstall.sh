#!/bin/bash
# Removes what setup.sh installed on a Mac (Python parts and models). The Windows version is uninstall.ps1.
# Remove the plugin itself with /plugin uninstall. The brand stays unless --remove-brand is used. Video projects always stay.
set -eu
remove_brand=0
home_dir="$HOME"
while [ $# -gt 0 ]; do
  case "$1" in
    --remove-brand) remove_brand=1 ;;
    --home) shift; home_dir="$1" ;;
  esac
  shift
done
base="$home_dir/.916-video"
for name in venv models ready.txt; do rm -rf "${base:?}/$name"; done
if [ $remove_brand -eq 1 ]; then rm -rf "${base:?}/profile"; fi
echo 'Removed.'
