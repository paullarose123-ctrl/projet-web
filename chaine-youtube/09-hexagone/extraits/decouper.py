#!/usr/bin/env python
"""Découpe les extraits de la chanson utilisés dans la vidéo.

    python extraits/decouper.py CHANSON.mp3 TRANSCRIPTION.json

CHANSON.mp3 : l'enregistrement fourni par l'auteur de la chaîne ; TRANSCRIPTION.json : sortie de faster-whisper (segments avec mots horodatés), qui sert
seulement à placer les coupes entre deux mots et à écrire, pour chaque extrait, le moment où chante la voix (animation de la bouche du personnage).
Écrit extraits/e1.flac, e2.flac, e3.flac (48 kHz stéréo, fondu d'entrée de 25 ms, fondu de sortie de 0,45 s, niveau intégré ramené à −18,5 LUFS) et
extraits/extraits.json (début et fin de la source, durée, intervalles des mots chantés relatifs au début de l'extrait : aucune parole n'est écrite).
L'enregistrement appartient à ses ayants droit : seuls ces courts extraits sont conservés dans le dépôt, pas la chanson.
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf, pyloudnorm as pyln

# (identifiant, premier mot, dernier mot) : repères dans la transcription (secondes dans la chanson de 5 min 29 s)
EXTRAITS = [("e1", 40.58, 44.26), ("e2", 67.38, 73.32), ("e3", 139.84, 145.48)]
AVANT, APRES, FIN_FONDU, CIBLE = 0.12, 0.55, 0.45, -18.5
src, trans = sys.argv[1], sys.argv[2]
raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", src, "-ar", "48000", "-ac", "2", "-f", "f32le", "-"], capture_output=True, check=True).stdout
song = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2)
T = json.load(open(trans))
mots = [(w[1], w[2]) for s in T for w in s["words"]]
out = {}
for eid, a, b in EXTRAITS:
    s0, s1 = a - AVANT, b + APRES
    clip = song[int(s0 * 48000):int(s1 * 48000)].copy()
    fi, fo = int(0.025 * 48000), int(FIN_FONDU * 48000)
    clip[:fi] *= np.linspace(0, 1, fi)[:, None]
    clip[-fo:] *= (np.cos(np.linspace(0, np.pi / 2, fo)) ** 2)[:, None]
    lufs = pyln.Meter(48000).integrated_loudness(clip.astype(np.float64))
    clip = clip * 10 ** ((CIBLE - lufs) / 20)
    pk = float(np.abs(clip).max())
    if pk > 0.89:
        clip *= 0.89 / pk
    sf.write(f"{os.path.dirname(os.path.abspath(__file__))}/{eid}.flac", clip, 48000, subtype="PCM_16")
    out[eid] = {"src": [round(s0, 2), round(s1, 2)], "dur": round(len(clip) / 48000, 3), "mots": [[round(max(0.0, x0 - s0), 2), round(x1 - s0, 2)] for x0, x1 in mots if a - 0.3 <= x0 <= b]}
    print(eid, out[eid]["src"], out[eid]["dur"], "s ; mots chantés :", len(out[eid]["mots"]), "; crête", round(float(np.abs(clip).max()), 2))
json.dump(out, open(f"{os.path.dirname(os.path.abspath(__file__))}/extraits.json", "w"), indent=1)
