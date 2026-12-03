#!/bin/bash
# The GPU part: Llama 3.1 8B answers the 48 questions in all 7 languages, 16 at a time,
# three rounds in a different order each time. GPU energy comes from energy.py (Bench Log #5).
# Takes about 1 hour 45 minutes on an NVIDIA T4. Run it inside tmux so it survives a closed terminal.
set -e
cd "$(dirname "$0")/../gpu-energy"
export NUM_PREDICT=2048   # long enough that answers finish in every language (at 1024, 2 of 3 Sinhala and Tamil answers were cut off)
export NUM_CTX=4096       # room for the question plus a 2048-token answer
python3 energy.py idle 300
for order in "en si ta hi es zh ar" "ar zh es hi ta si en" "hi es zh ar en si ta"; do
  for l in $order; do
    QUESTIONS=../lang-tokens/questions/$l.txt LABEL=$l python3 energy.py run 16
  done
done
python3 energy.py idle 300
python3 ../lang-tokens/gpu_summary.py
