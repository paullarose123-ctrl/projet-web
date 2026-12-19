"""Timeline PROVISOIRE (temps estimés d'après la longueur des mots) pour dessiner les plans avant que la voix soit prête.

    python provisoire.py [build]

Écrit build/timeline.json et build/timeline.js au même format que voix.py (mêmes phrases, mêmes mots affichés) : les plans qui
s'appuient sur wt(id, mot) fonctionnent déjà ; quand la vraie voix est faite, voix.py réécrit ces deux fichiers et tout se recale.
Attention : ne jamais lancer ce script après la vraie voix (il écraserait la vraie timeline).
"""
import json
import os
import sys

import voix

sortie = sys.argv[1] if len(sys.argv) > 1 else "build"
os.makedirs(sortie, exist_ok=True)
if os.path.exists(f"{sortie}/voix.wav"):
    sys.exit("build/voix.wav existe : la vraie voix est déjà là, on ne la remplace pas par une estimation")
t = voix.START
phrases = []
for pid, pause, line in voix.SCRIPT:
    words = []
    t0 = t
    for show, say in voix.parse(line):
        n = sum(c.isalpha() for c in say)
        d = 0.07 + 0.046 * n
        words.append({"w": show, "t0": round(t, 3), "t1": round(t + d, 3)})
        t += d + (0.16 if show.endswith((",", ":")) else 0.02)
    t1 = words[-1]["t1"]
    phrases.append({"id": pid, "t0": words[0]["t0"], "t1": t1, "words": words, "text": line})
    t = t1 + pause * voix.PAUSE_K + voix.ENTRE
if voix.BOUCLE:                                    # même découpe que voix.py : la queue de l'accroche ouvre, la tête ferme
    bpid, nh = voix.BOUCLE
    ph = next(p for p in phrases if p["id"] == bpid)
    head, tail = ph["words"][:nh], ph["words"][nh:]
    ts = (head[-1]["t1"] + tail[0]["t0"]) / 2
    h0 = max(0.0, head[0]["t0"] - 0.05)
    LEAD = 0.02
    tail_len = t - ts
    f_tail = lambda x: round(LEAD + x - ts, 3)
    f_head = lambda x: round(LEAD + tail_len + x - h0, 3)
    neuf = []
    for p in phrases:
        if p is ph:
            tw = [{**w, "t0": f_tail(w["t0"]), "t1": f_tail(w["t1"])} for w in tail]
            hw = [{**w, "t0": f_head(w["t0"]), "t1": f_head(w["t1"])} for w in head]
            neuf.append({**p, "t0": tw[0]["t0"], "t1": tw[-1]["t1"], "words": tw})
            neuf.append({"id": bpid + "h", "t0": hw[0]["t0"], "t1": hw[-1]["t1"], "words": hw, "text": ""})
        else:
            neuf.append({**p, "t0": f_tail(p["t0"]), "t1": f_tail(p["t1"]), "words": [{**w, "t0": f_tail(w["t0"]), "t1": f_tail(w["t1"])} for w in p["words"]]})
    phrases = sorted(neuf, key=lambda p: p["t0"])
    t = phrases[-1]["t1"]
tl = {"duration": round(t, 3), "voix": "provisoire", "phrases": phrases}
json.dump(tl, open(f"{sortie}/timeline.json", "w"), ensure_ascii=False, indent=1)
open(f"{sortie}/timeline.js", "w").write("window.TL = " + json.dumps(tl, ensure_ascii=False) + ";\n")
print("durée estimée :", tl["duration"], "s")
for p in phrases:
    print(f"  {p['id']:6s} {p['t0']:6.2f} → {p['t1']:6.2f}  {p['text'][:70]}")
