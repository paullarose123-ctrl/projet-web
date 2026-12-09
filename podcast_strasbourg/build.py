#!/usr/bin/env python3
"""Usage: python3 build.py [--preview] [--out final.mp4]
Assemble: cold open -> générique -> segments -> outro, voix off + lofi (ducking) + animations + sous-titres."""
import json, glob, os, subprocess, sys, hashlib, re, wave
import animations as A
import numpy as np, beats as BT, sfx as SFX
PREVIEW="--preview" in sys.argv
OUT=sys.argv[sys.argv.index("--out")+1] if "--out" in sys.argv else ("preview.mp4" if PREVIEW else "final.mp4")
W,H=(1280,720) if PREVIEW else (1920,1080)
cfg=json.load(open("project.json")); A.MASCOT=bool(cfg.get("mascot",True)); FPS=30; B="build"; os.makedirs(B,exist_ok=True)
FONT="/usr/share/fonts/opentype/inter/Inter-Bold.otf"
def run(cmd): 
    r=subprocess.run(cmd,capture_output=True,text=True)
    if r.returncode: print(" ".join(map(str,cmd))[:400]); print(r.stderr[-1500:]); sys.exit(1)
def dur(f): return float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f],capture_output=True,text=True).stdout)
enc=["-c:v","libx264","-preset","ultrafast" if PREVIEW else "medium","-crf","28" if PREVIEW else "18","-pix_fmt","yuv420p","-r",str(FPS)]
pad=cfg["pad"]; timeline=[]  # (kind, dur, file_video, wav)
missing_v=[];missing_c=[]

def silence(d,out): run(["ffmpeg","-y","-loglevel","error","-f","lavfi","-i","anullsrc=r=44100:cl=mono","-t",f"{d:.3f}","-c:a","pcm_s16le",out])
def sentences(text): return re.split(r"(?<=[.?!])\s+",text.strip())
GAP=0.45   # silence entre deux phrases enregistrées séparément
VFX="highpass=f=80,afftdn=nf=-40,deesser=i=0.4,acompressor=threshold=-21dB:ratio=3:attack=5:release=60:makeup=2"
def loudnorm2(inp,out,I=-16):
    """Normalisation EBU R128 en 2 passes (précise même sur un fichier court)."""
    r=subprocess.run(["ffmpeg","-hide_banner","-i",inp,"-af",f"loudnorm=I={I}:TP=-1.5:LRA=11:print_format=json","-f","null","-"],capture_output=True,text=True).stderr
    m=json.loads(r[r.rindex("{"):r.rindex("}")+1])
    run(["ffmpeg","-y","-loglevel","error","-i",inp,"-af",f"loudnorm=I={I}:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=44100","-ac","1","-c:a","pcm_s16le",out])
def _norm(w): return re.sub(r"[^a-z0-9']","",w.lower().replace("’","'"))
def _pcm(f,sr=16000):
    raw=subprocess.run(["ffmpeg","-v","error","-i",f,"-ac","1","-ar",str(sr),"-f","f32le","-"],capture_output=True).stdout
    return np.frombuffer(raw,np.float32)
def speech_bounds(f):
    """Début/fin de la parole (énergie), pour couper les silences de début et de fin."""
    x=_pcm(f); fr=320; n=len(x)//fr
    if n<2: return 0.0,len(x)/16000
    e=20*np.log10(np.sqrt((x[:n*fr].reshape(n,fr)**2).mean(1))+1e-9); thr=max(np.percentile(e,10)+15,e.max()-45)
    act=np.convolve((e>thr).astype(float),np.ones(8),"same")>=5   # parole soutenue (>=100 ms sur 160 ms), ignore clics et souffles
    on=np.where(act)[0]
    if not len(on): on=np.where(e>thr)[0]
    return max(0,on[0]*fr/16000-0.22), min(len(x)/16000,(on[-1]+1)*fr/16000+0.25)
def word_times(script_words,f,t0,t1):
    """Temps (début,fin) de chaque mot du script dans le morceau [t0,t1] du fichier, d'après assets/voice/align/<fichier>.json.
    Sans alignement : répartition proportionnelle au nombre de lettres."""
    span=t1-t0; aj=f"assets/voice/align/{os.path.basename(f)}.json"
    lens=[len(w)+1 for w in script_words]; cum=np.concatenate([[0],np.cumsum(lens)])/sum(lens)
    prop=[(cum[k]*span,cum[k+1]*span) for k in range(len(script_words))]
    if not os.path.exists(aj): return prop
    aw=[(w,max(0,s_-t0),max(0,e_-t0)) for w,s_,e_ in json.load(open(aj))["words"]]
    if not aw: return prop
    import difflib
    sm=difflib.SequenceMatcher(None,[_norm(w) for w in script_words],[_norm(w) for w,_,_ in aw],autojunk=False)
    T=[None]*len(script_words)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size): T[blk.a+k]=(aw[blk.b+k][1],aw[blk.b+k][2])
    if T[0] is None: T[0]=(min(aw[0][1],span),min(aw[0][2],span))
    if T[-1] is None: T[-1]=(max(T[0][0],aw[-1][1]),min(span,aw[-1][2]))
    k=0
    while k<len(T):   # mots non reconnus : interpolation entre les voisins reconnus
        if T[k] is None:
            j=k
            while T[j] is None: j+=1
            a0=T[k-1][1]; a1=max(a0,T[j][0]); tot=sum(lens[k:j]); c=a0
            for q in range(k,j): d_=(a1-a0)*lens[q]/tot; T[q]=(c,c+d_); c+=d_
            k=j
        k+=1
    return [(max(0,min(a_,span)),max(0,min(b_,span))) for a_,b_ in T]
def voice_files(n,ns):
    """Fichiers de voix d'un paragraphe -> [(fichier, première phrase, dernière phrase)] (1-indexé).
    04.m4a = tout le paragraphe ; 04_3.m4a = phrase 3 ; 04_5-8.m4a = phrases 5 à 8."""
    out=[]
    for f in glob.glob(f"assets/voice/{n}.*")+glob.glob(f"assets/voice/{n}_*.*"):
        m=re.match(rf"{n}(?:_(\d+)(?:-(\d+))?)?\.\w+$",os.path.basename(f))
        if not m: continue
        a_=int(m.group(1)) if m.group(1) else 1; b_=int(m.group(2)) if m.group(2) else (a_ if m.group(1) else ns)
        out.append((f,a_,min(b_,ns)))
    return sorted(out,key=lambda x:(x[1],-os.path.getmtime(x[0])))
def voice_for(seg,i):
    """Voix d'un paragraphe, à partir d'un fichier entier, de morceaux (plusieurs phrases) ou de phrases seules.
    Les phrases sans enregistrement deviennent un silence de durée estimée (aperçu partiel possible).
    Retourne (wav, durée, voix_réelle, temps de chaque mot du texte [(début,fin)] dans le segment)."""
    n=seg["id"].split("_")[0]; out=f"{B}/voice_{n}.wav"; sents=sentences(seg["text"]); ns=len(sents)
    sw=[x.split() for x in sents]; files=voice_files(n,ns)
    plan=[]; k=1
    while k<=ns:   # morceaux dans l'ordre ; trous -> silence
        f=next((x for x in files if x[1]==k),None)
        if f: plan.append(f); k=f[2]+1
        else: plan.append((None,k,k)); k+=1
    seq=[]; wt=[]; t=pad; real=0
    for j,(f,a_,b_) in enumerate(plan):
        words=[w for q in range(a_-1,b_) for w in sw[q]]; p=f"{B}/voice_{n}_{j}.wav"
        if f:
            t0,t1=speech_bounds(f); real+=1
            run(["ffmpeg","-y","-loglevel","error","-i",f,"-af",f"atrim={t0:.3f}:{t1:.3f},asetpts=PTS-STARTPTS","-ar","44100","-ac","1","-c:a","pcm_s16le",p])
            loc=word_times(words,f,t0,t1)
        else:
            silence(len(words)/cfg["wpm"]*60,p); missing_v.append(f"{n} phrase {a_}"); loc=word_times(words,"",0,dur(p))
        dk=dur(p); wt+=[(t+x,t+y) for x,y in loc]; seq.append(p); t+=dk+(GAP if j<len(plan)-1 else 0)
    ins=[];[ins.extend(["-i",p]) for p in seq]
    fl="".join(f"[{k}:a]apad=pad_dur={GAP if k<len(seq)-1 else 0}[s{k}];" for k in range(len(seq)))+"".join(f"[s{k}]" for k in range(len(seq)))+f"concat=n={len(seq)}:v=0:a=1,{VFX}[a]"
    run(["ffmpeg","-y","-loglevel","error",*ins,"-filter_complex",fl,"-map","[a]","-ac","1","-c:a","pcm_s16le",out+".fx.wav"])
    if real: loudnorm2(out+".fx.wav",out+".ln.wav")
    else: run(["ffmpeg","-y","-loglevel","error","-i",out+".fx.wav","-c","copy",out+".ln.wav"])
    run(["ffmpeg","-y","-loglevel","error","-i",out+".ln.wav","-af",f"adelay={int(pad*1000)}:all=1,apad=pad_dur={pad}","-c:a","pcm_s16le",out])
    return out,dur(out),real>0,wt

def find_phrase(words,phrase,start=0):
    """Index du premier mot de 'phrase' dans le texte (comparaison sans ponctuation ni majuscules)."""
    ws=[_norm(w) for w in words]; ps=[_norm(w) for w in phrase.split()]
    for k in range(start,len(ws)-len(ps)+1):
        if ws[k:k+len(ps)]==ps: return k
    raise ValueError(f"ancre introuvable: {phrase!r}")
def ov_timing(o,seg,d,wt):
    """(début dans le segment, durée, [instants des éléments de liste]) d'une animation.
    Avec 'at'/'until' (mots du texte), l'animation suit la voix ; sinon fractions f/fd du segment."""
    vd=d-2*pad; words=seg["text"].split()
    if "at" in o and wt:
        a_=find_phrase(words,o["at"]); u_=find_phrase(words,o["until"],a_) if "until" in o else a_
        u_+=len(o["until"].split())-1 if "until" in o else 0
        st=max(0.0,wt[a_][0]-0.15); en=min(d-0.05,wt[u_][1]+o.get("hold",0.6))
        times=[max(0.0,wt[find_phrase(words,x,a_)][0]-0.1-st) for x in o["item_at"]] if "item_at" in o else None
        return st,en-st,times
    return pad+o["f"]*vd,o["fd"]*vd,None
def plan_cuts(off,d,grid_t,per,target_beats=6):
    """Instants de coupe LOCAUX (0<t<d) calés sur les battements de la musique."""
    lo,hi=0.9,d-1.6; cuts=[]; last=0.0; tgt=target_beats*per
    cand=[t-off for t in grid_t if lo<=t-off<=hi]
    while True:
        want=last+tgt; c=[x for x in cand if x>last+tgt*.6]
        if not c: break
        x=min(c,key=lambda v:abs(v-want))
        if x>hi or d-x<1.6: break
        cuts.append(round(float(x),3)); last=x
    return cuts
def plan_shots(seg,d,off,grid_t,per,wt):
    """Plans du segment -> [(début, fin, clip)].
    Avec seg["shots"] = [[clip, "mot du texte"], ...] : chaque clip démarre quand la voix dit ce mot
    (calé sur le battement le plus proche à ±0,3 s) ; un plan trop long est recoupé sur le rythme (même clip, autre moment).
    Sans "shots" : coupes régulières sur le rythme, clips en rotation."""
    if not seg.get("shots") or not wt:
        cuts=plan_cuts(off,d,grid_t,per) if grid_t is not None else []
        b=[0.0]+cuts+[d]; return [(b[k],b[k+1],seg["clips"][k%len(seg["clips"])]) for k in range(len(b)-1)]
    words=seg["text"].split(); beats=[t-off for t in grid_t] if grid_t is not None else []
    marks=[]
    for j,(clip,ph) in enumerate(seg["shots"]):
        t=0.0 if j==0 else wt[find_phrase(words,ph)][0]-0.12
        near=[b for b in beats if abs(b-t)<=0.3]
        if near and j: t=min(near,key=lambda b:abs(b-t))
        if j==0 or (t-marks[-1][0]>=1.2 and d-t>=1.2): marks.append((t,clip))
    shots=[]
    for j,(t0,clip) in enumerate(marks):
        t1=marks[j+1][0] if j+1<len(marks) else d
        cuts=[t0]
        while t1-cuts[-1]>6.5:   # plan trop long : coupe sur le battement vers ~4 s
            want=cuts[-1]+6*per; cand=[b for b in beats if cuts[-1]+2.5<b<t1-2.0]
            x=min(cand,key=lambda b:abs(b-want)) if cand else (cuts[-1]+t1)/2
            if x-cuts[-1]<2.0: break
            cuts.append(x)
        cuts.append(t1)
        shots+=[(cuts[k],cuts[k+1],clip) for k in range(len(cuts)-1)]
    return [(round(a,3),round(b,3),c) for a,b,c in shots]
def segment_video(seg,i,d,voice_d,off=0.0,shots=(),env=None,wt=None):
    out=f"{B}/seg_{seg['id']}.mp4"; vd=d-2*pad
    ckey=hashlib.md5(json.dumps([seg,round(d,3),W,H,A.MASCOT,list(shots),wt,"v5-shots"],default=str).encode()).hexdigest()
    if os.path.exists(out) and os.path.exists(out+".key") and open(out+".key").read()==ckey: print("  (déjà rendu)"); return out
    cuts=[a for a,_,_ in shots[1:]]; used={}
    inputs=[];filt=[];labels=[]
    for k,(t0,t1,c) in enumerate(shots):
        L=t1-t0; p=f"assets/clips/{c}"
        if os.path.exists(p):   # chaque réutilisation d'un clip montre un autre moment du clip
            cd=dur(p); u=used.get(c,0.0); start=(u+0.3)%max(cd-L-0.2,0.01) if cd>L+0.3 else 0.0; used[c]=u+L+0.5
            inputs+=["-stream_loop","-1","-ss",f"{start:.2f}","-t",f"{L+0.05:.3f}","-i",p]
        else:
            missing_c.append(c); cols=[("0x2e7d5b","0x1b3d4f"),("0x7a3b8f","0x1b4f6b"),("0xc2602d","0x7a2c4f"),("0x2a6f97","0x2e9e7a")][k%4]
            inputs+=["-f","lavfi","-t",f"{L+0.05:.3f}","-i",f"gradients=s={W}x{H}:r={FPS}:c0={cols[0]}:c1={cols[1]}:speed=0.03:type=linear"]
        xe=f"(iw-{W})*t/{L:.2f}" if k%2==0 else f"(iw-{W})*(1-t/{L:.2f})"
        lab=f"[{k}:v]scale={int(W*1.12)}:{int(H*1.12)}:force_original_aspect_ratio=increase,crop={W}:{H}:x='{xe}':y='(ih-{H})*{0.3 if k%2 else 0.7}',fps={FPS},setsar=1"
        if not os.path.exists(p): lab+=f",drawtext=fontfile={FONT}:text='PLACEHOLDER  {c}':fontcolor=white@0.35:fontsize={H//20}:x=(w-tw)/2:y=h*0.45"
        else: lab+=",eq=saturation=1.15:contrast=1.06:brightness=-0.02"
        lab+=f",trim=duration={L:.3f},setpts=PTS-STARTPTS[v{k}]"; filt.append(lab); labels.append(f"[v{k}]")
    flash="".join(f",drawbox=x=0:y=0:w=iw:h=ih:color=white@0.38:t=fill:enable='between(t,{c:.3f},{c+0.07:.3f})'" for c in cuts)
    filt.append("".join(labels)+f"concat=n={len(shots)}:v=1:a=0,vignette=PI/6{flash},format=yuv420p[base]")
    clips=shots
    cur="[base]"; n=len(shots); ovs=[]
    for o in seg.get("overlays",[]):
        o=dict(o); st,o["dur"],tms=ov_timing(o,seg,d,wt); o["start"]=st
        if tms is not None: o["times"]=[round(x,3) for x in tms]
        ovs.append((st,o))
    if A.MASCOT: ovs.append((0.0,dict(type="mascot",dur=d,moods=[(m[0]*vd,m[1],m[2]) for m in seg["moods"]],pad=pad)))
    if env is not None: ovs.append((0.0,dict(type="wave",dur=d,env=[round(float(v),2) for v in env])))
    if i>0 or True: ovs.append((0.0,dict(type="wipe",dur=0.75)))
    for j,(st,o) in enumerate(ovs):
        o["dur"]=min(o["dur"],d-st-0.05)
        if o["dur"]<=0.8 and o["type"]!="wipe": continue
        key=hashlib.md5(json.dumps([o,W,H,"v3-pastel",A.MASCOT],default=str).encode()).hexdigest()[:10]; d_=f"anim/{key}"
        if not os.path.exists(d_+"/.ok"):
            print("  anim",o["type"],o.get("text") or o.get("title") or o.get("phase") or ""); A.frames(o["type"],o,o["dur"],W,H,d_); open(d_+"/.ok","w").close()
        m=json.load(open(d_+"/meta.json"))
        inputs+=["-framerate",str(FPS),"-i",f"{d_}/f_%04d.png"]
        filt.append(f"[{n+j}:v]format=rgba,setpts=PTS-STARTPTS+{st:.3f}/TB[o{j}]")
        filt.append(f"{cur}[o{j}]overlay={m['x']}:{m['y']}:eof_action=pass:format=auto[m{j}]"); cur=f"[m{j}]"
    filt.append(f"{cur}null[out]")
    run(["ffmpeg","-y","-loglevel","error",*inputs,"-filter_complex",";".join(filt),"-map","[out]","-t",f"{d:.3f}","-an",*enc,out]); open(out+".key","w").write(ckey); return out

def card_video(name,fn,d):
    out=f"{B}/{name}.mp4"; ck=hashlib.md5(json.dumps([name,d,W,H,cfg["title"],cfg["subtitle"],cfg["author"],cfg["sources"],cfg.get("credits",""),A.MASCOT,"v3"]).encode()).hexdigest()
    if os.path.exists(out) and os.path.exists(out+".key") and open(out+".key").read()==ck: return out
    p=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-t",f"{d}",*enc,out],stdin=subprocess.PIPE)
    for i in range(int(d*FPS)): p.stdin.write(fn(i/FPS).tobytes())
    p.stdin.close(); p.wait(); open(out+".key","w").write(ck); return out

# ---------- timeline ----------
segs=cfg["segments"]; items=[]
tl=cfg["title_len"]; ol=cfg["outro_len"]
def envelope(seg,wav_path,d,real):
    """Enveloppe d'amplitude à 30 fps (voix réelle, sinon synthétique cadencée sur les mots)."""
    n=int(d*FPS)
    if real:
        raw=subprocess.run(["ffmpeg","-v","error","-i",wav_path,"-ac","1","-ar","8000","-f","f32le","-"],capture_output=True).stdout
        x=np.abs(np.frombuffer(raw,np.float32)); k=8000//FPS; m=len(x)//k; e=x[:m*k].reshape(m,k).mean(1)
        e=e/(np.percentile(e,95)+1e-6); e=np.clip(e,0,1); e=np.pad(e,(0,max(0,n-len(e))))[:n]
    else:
        words=seg["text"].split(); span=d-2*pad; tot=sum(len(w)+1 for w in words); t=pad; e=np.zeros(n)
        for w in words:
            l=span*(len(w)+1)/tot
            for f in range(int(t*FPS),min(n,int((t+l*.82)*FPS))): e[f]=.35+.65*abs(np.sin((f/FPS-t)/(l*.82)*np.pi*(1+len(w)//4)))
            t+=l
    return np.convolve(e,[.25,.5,.25],"same")
print("1/5 voix")
voices=[]; stimes={}
for i,seg in enumerate(segs):
    w,d,ok,st=voice_for(seg,i); print(f" {seg['id']}  {d:.1f}s {'voix OK' if ok else '(voix manquante: durée estimée)'}"); voices.append((w,d,ok,st)); stimes[seg['id']]=st
offs=[sum(v[1] for v in voices[:i])+(tl if i>=1 else 0) for i in range(len(segs))]
total_est=sum(v[1] for v in voices)+tl+ol
mf=[f for f in glob.glob("assets/music.*")]; bgrid=None; per=0.68
if mf:
    bj=f"{B}/beats.json"
    if os.path.exists(bj) and json.load(open(bj)).get("f")==mf[0]+str(os.path.getsize(mf[0])): bpm,ph=json.load(open(bj))["v"]
    else: bpm,ph=BT.analyse(mf[0]); json.dump(dict(f=mf[0]+str(os.path.getsize(mf[0])),v=[float(bpm),float(ph)]),open(bj,"w"))
    md_=dur(mf[0]); per=60/bpm; bgrid=BT.grid(bpm,ph,total_est+5,md_-4); print(f" tempo détecté: {bpm:.1f} BPM, {len(bgrid)} battements")
sfx_events=[]
print("2/5 segments")
for i,seg in enumerate(segs):
    w,d,ok,_=voices[i]; print(f" {seg['id']}")
    shots=plan_shots(seg,d,offs[i],bgrid,per,stimes[seg["id"]]); cuts=[a for a,_,_ in shots[1:]]
    env=envelope(seg,w,d,ok)
    v=segment_video(seg,i,d,d-2*pad+pad,offs[i],shots,env,stimes[seg['id']]); items.append((seg,v,w,d))
    sfx_events.append((offs[i]+0.05,"whoosh",.9))
    for c in cuts: sfx_events+=[(offs[i]+c,"whoosh",.55),(offs[i]+c,"tick",.8)]
    for o in seg.get("overlays",[]):
        st_,du_,tms=ov_timing(o,seg,d,stimes[seg["id"]]); st=offs[i]+st_; sfx_events.append((st,"pop",.9 if o["type"] in("word","lower") else .6))
        if o["type"] in("chips","checklist"):
            n_=len(o.get("items",[])); step=min(1.7,(du_-2.5)/max(1,n_))
            for k in range(1,n_): sfx_events.append((st+(tms[k] if tms else .3+k*step),"pop",.5))
sfx_events+=[(offs[1]-tl+0.0,"chime",1.0) if len(segs)>1 else (0,"chime",1)]
print("3/5 générique + outro")
tv=card_video("title",lambda t:A.title_card(W,H,t,tl,cfg["title"],cfg["subtitle"],cfg["author"]),tl)
ov=card_video("outro",lambda t:A.outro_card(W,H,t,ol,cfg["sources"],cfg["author"],cfg.get("credits","")),ol)
tw_=f"{B}/sil_title.wav"; ow_=f"{B}/sil_outro.wav"; silence(tl,tw_); silence(ol,ow_)
order=[("seg",items[0])]+[("title",(None,tv,tw_,tl))]+[("seg",x) for x in items[1:]]+[("outro",(None,ov,ow_,ol))]
# concat vidéo + voix
open(f"{B}/v.txt","w").write("".join(f"file '{os.path.abspath(x[1][1])}'\n" for x in order))
open(f"{B}/a.txt","w").write("".join(f"file '{os.path.abspath(x[1][2])}'\n" for x in order))
run(["ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i",f"{B}/v.txt","-c","copy",f"{B}/video.mp4"])
run(["ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i",f"{B}/a.txt","-c:a","pcm_s16le",f"{B}/voice_full.wav"])
total=dur(f"{B}/voice_full.wav")

# ---------- sous-titres ASS karaoké (mot par mot, timing proportionnel au texte) ----------
def ts(t): h=int(t//3600);m=int(t%3600//60);s=t%60; return f"{h}:{m:02d}:{s:05.2f}"
ass=f"""[Script Info]\nScriptType: v4.00+\nPlayResX: {W}\nPlayResY: {H}\nWrapStyle: 0\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV\nStyle: Default,Inter Display,{int(H*.056)},&H00A3E4FF,&H00FFFFFF,&H00322C2B,&H80000000,1,1,{max(3,int(H*.008))},{int(H*.004)},2,{int(W*.2)},{int(W*.2)},{int(H*.06)}\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n"""
off=0.0
for kind,(seg,v,w,d) in order:
    if seg:
        wt=stimes[seg["id"]]; words=seg["text"].split(); chunks=[];cur=[]
        for k,wd in enumerate(words):
            cur.append(k)
            if len(cur)>=4 or re.search(r"[.?!]$",wd) or (len(cur)>=3 and re.search(r"[,:;]$",wd)): chunks.append(cur);cur=[]
        if cur: chunks.append(cur)
        for ci,c in enumerate(chunks):
            t0=wt[c[0]][0]; nxt=wt[chunks[ci+1][0]][0] if ci+1<len(chunks) else None
            t1=nxt if (nxt is not None and nxt-wt[c[-1]][1]<0.7) else wt[c[-1]][1]+0.25
            starts=[wt[k][0] for k in c]+[t1]
            txt="".join(f"{{\\kf{max(1,int(round((starts[q+1]-starts[q])*100)))}}}{words[k]} " for q,k in enumerate(c)).strip()
            ass+=f"Dialogue: 0,{ts(off+t0)},{ts(off+t1)},Default,,0,0,0,,{{\\fad(60,40)}}{txt}\n"
    off+=d
open(f"{B}/subs.ass","w").write(ass)

# ---------- musique (ton fichier: assets/music.mp3|wav|m4a) + ducking ----------
print("4/5 mixage audio + sound design")
bs=next((offs[i]+pad for i,sg in enumerate(segs) if sg["id"].startswith("03")),None)
sx=SFX.render(sfx_events+[(total-ol+0.1,"chime",.8)],total,(bs,bs+voices[2][1]-2*pad,1.0) if bs is not None and len(voices)>2 else None); SFX.write(f"{B}/sfx.wav",sx)
if mf:
    fadeout=total-3; ta=offs[1]-tl if len(offs)>1 else 0; tb=ta+tl; oa=total-ol   # générique/outro : musique +4 dB (pas de voix)
    md=dur(mf[0]); n=int(total/(md-4))+2; ins=[];[ins.extend(["-i",mf[0]]) for _ in range(n)]
    chain="".join(f"[{k}:a]" for k in range(1)) ; f="[0:a][1:a]acrossfade=d=4:c1=tri:c2=tri[x1];"+"".join(f"[x{k}][{k+1}:a]acrossfade=d=4:c1=tri:c2=tri[x{k+1}];" for k in range(1,n-1)) if n>1 else ""
    run(["ffmpeg","-y","-loglevel","error",*ins,"-filter_complex",f.rstrip(";").replace(f"[x{n-1}]","[ml]") if n>1 else "anull","-map","[ml]" if n>1 else "0:a","-c:a","pcm_s16le",f"{B}/music_long.wav"])
    run(["ffmpeg","-y","-loglevel","error","-i",f"{B}/voice_full.wav","-i",f"{B}/music_long.wav","-i",f"{B}/sfx.wav","-t",f"{total:.2f}","-filter_complex",
     f"[0:a]asplit=2[vo][sc];[1:a]aformat=channel_layouts=stereo,loudnorm=I=-28:TP=-3,volume='1+0.6*(clip((t-{ta:.2f})/0.8,0,1)*clip(({tb:.2f}-t)/0.8,0,1)+clip((t-{oa:.2f})/0.8,0,1))':eval=frame,afade=t=in:d=2,afade=t=out:st={fadeout:.2f}:d=3[m];"
     f"[2:a]aformat=channel_layouts=stereo,volume=-9dB[fx];[m][fx]amix=inputs=2:normalize=0[bed];"
     f"[bed][sc]sidechaincompress=threshold=0.08:ratio=2:attack=15:release=900:knee=4[duck];[vo]aformat=channel_layouts=stereo[vs];[vs][duck]amix=inputs=2:normalize=0,alimiter=limit=0.89:level=false[a]",
     "-map","[a]","-c:a","pcm_s16le",f"{B}/mix.wav"])
else:
    print(" (pas de assets/music.* -> voix seule)")
    run(["ffmpeg","-y","-loglevel","error","-i",f"{B}/voice_full.wav","-i",f"{B}/sfx.wav","-filter_complex","[0:a]aformat=channel_layouts=stereo[a0];[1:a]aformat=channel_layouts=stereo,volume=-6dB[a1];[a0][a1]amix=inputs=2:normalize=0[a]","-map","[a]","-c:a","pcm_s16le",f"{B}/mix.wav"])
print("5/5 export final")
run(["ffmpeg","-y","-loglevel","error","-i",f"{B}/video.mp4","-i",f"{B}/mix.wav","-vf",f"ass={B}/subs.ass:fontsdir=/usr/share/fonts/opentype/inter","-map","0:v","-map","1:a",*enc,"-c:a","aac","-b:a","192k","-shortest",OUT])
print(f"\n=> {OUT}  durée {total/60:.2f} min")
if missing_v: print("Voix manquantes:",", ".join(missing_v))
if missing_c: print("Clips manquants (placeholders):",len(set(missing_c)))
