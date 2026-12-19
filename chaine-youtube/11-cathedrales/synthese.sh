#!/usr/bin/env bash
# Synthèse de la voix B (Kyutai TTS, voix de référence CML-TTS 1770) : 6 prises par paragraphe, puis choix par choisir_prises.py.
cd "$(dirname "$0")"
export FW_ROOT=${FW_ROOT:-/tmp/claude-0/s/011864196313/scratchpad/models/fw} HF_HOME=/root/.cache/huggingface TORCH_THREADS=4
PY=${PY:-/tmp/claude-0/s/011864196313/scratchpad/vc/bin/python}
V=cml-tts/fr/1770_1028_000036-0002_enhanced.wav
$PY voix-ia/preparer.py build/groupes.json --base -1.2 2>&1 | tail -16
echo "== synthèse"; $PY voix-ia/synth_kyutai.py --groups build/groupes.json --outdir build/ext/cml1770 --takes 6 --seed 1 --voice $V --device cpu 2>&1 | grep -v -i "warn\|WeightNorm" | tail -6
echo FIN_SYNTH
