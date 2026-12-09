"""Minutage mot à mot des enregistrements de voix (faster-whisper, local, hors ligne une fois le modèle téléchargé).
Usage : <python avec faster-whisper> tools/align_voice.py [fichiers...]   (défaut : tous les assets/voice/NN*.*)
Écrit assets/voice/align/<nom>.json : {"words": [[mot, début, fin], ...]} dans le temps du fichier d'origine.
Le montage (build.py) s'en sert pour couper proprement les silences et caler les sous-titres sur la vraie voix."""
import sys, os, glob, json, subprocess, numpy as np
from faster_whisper import WhisperModel
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V=os.path.join(ROOT,"assets","voice"); OUT=os.path.join(V,"align")
os.makedirs(OUT,exist_ok=True)
files=sys.argv[1:] or sorted(f for f in glob.glob(os.path.join(V,"[0-9]*.*")))
m=WhisperModel("small.en",device="cpu",compute_type="int8")
for f in files:
    raw=subprocess.run(["ffmpeg","-v","error","-i",f,"-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout
    segs,_=m.transcribe(np.frombuffer(raw,np.float32).copy(),language="en",word_timestamps=True)
    words=[[w.word.strip(),round(w.start,3),round(w.end,3)] for s in segs for w in s.words]
    json.dump({"words":words},open(os.path.join(OUT,os.path.basename(f)+".json"),"w"),ensure_ascii=False)
    print(os.path.basename(f),":"," ".join(w for w,_,_ in words))
