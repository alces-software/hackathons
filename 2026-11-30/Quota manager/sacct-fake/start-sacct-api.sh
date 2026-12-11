#!/bin/bash
# start-sacct-api — run the sacct API with fake accounting data on PATH.
# Serves https://0.0.0.0:5000 (cert/key under api/). Ctrl+C to stop.
export PATH="$HOME/sacct-fake/bin:$PATH"
export SACCT_API_PORT="${SACCT_API_PORT:-5001}"
cd "$HOME/SACCT_API/api"
exec "${PYTHON:-python3}" API.py
