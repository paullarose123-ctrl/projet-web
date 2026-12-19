"""Rend la voix choisie plus grave et un peu plus expressive, pour se rapprocher de la hauteur et de l'intonation d'une narration donnée en exemple.

    python grave.py ENTREE_DIR SORTIE_DIR [--mediane 108] [--formants 0.95] [--etendue 1.3]

Lit ENTREE_DIR/g<n>.wav (+ g<n>.json, recopié tel quel : la durée ne change pas), écrit SORTIE_DIR/g<n>.wav avec « Change gender » de Praat (parselmouth) :
hauteur médiane ramenée à --mediane (Hz), formants multipliés par --formants (< 1 : conduit vocal plus long, timbre plus grave), variations de hauteur
multipliées par --etendue (1 : inchangées). La voix de la vidéo donnée en exemple : hauteur médiane 105 Hz, étendue (p10 à p90) 13 demi-tons ; la voix B brute :
122 Hz, 8 demi-tons. La voix donnée n'est pas copiée : on déplace seulement la hauteur et l'étendue de la voix B.
"""
import argparse, glob, os, shutil
import numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call

ap = argparse.ArgumentParser()
ap.add_argument("entree")
ap.add_argument("sortie")
ap.add_argument("--mediane", type=float, default=108)
ap.add_argument("--formants", type=float, default=0.95)
ap.add_argument("--etendue", type=float, default=1.3)
a = ap.parse_args()
os.makedirs(a.sortie, exist_ok=True)
for f in sorted(glob.glob(f"{a.entree}/g*.wav")):
    x, sr = sf.read(f, dtype="float32")
    x = x.mean(1) if x.ndim > 1 else x
    y = call(parselmouth.Sound(x, sr), "Change gender", 75, 400, a.formants, a.mediane, a.etendue, 1.0).values[0].astype(np.float32)
    n = min(len(x), len(y))
    y = y[:n] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))
    sf.write(f"{a.sortie}/{os.path.basename(f)}", y, sr)
    j = f[:-4] + ".json"
    if os.path.exists(j):
        shutil.copy(j, f"{a.sortie}/{os.path.basename(j)}")
    print(os.path.basename(f), len(x) / sr, len(y) / sr)
