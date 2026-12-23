#!/bin/sh
cd "$(dirname "$0")" || exit 1
[ -x umgebung/bin/python ] || python3 -m venv umgebung || { echo "Bitte python3 und python3-venv installieren."; exit 1; }
exec umgebung/bin/python cantoro.py "$@"
