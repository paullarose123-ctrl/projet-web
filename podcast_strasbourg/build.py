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
TRIM="silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse"
def voice_for(seg,i):
    """Voix d'un paragraphe. Deux façons d'enregistrer :
       - un fichier par paragraphe : assets/voice/04.m4a
       - un fichier par phrase    : assets/voice/04_1.m4a, 04_2.m4a, ... (phrases dans l'ordre du texte)
         les phrases manquantes sont remplacées par un silence de durée estimée (aperçu partiel possible).
    Retourne (wav, durée, voix_réelle, [(début,fin) de chaque phrase] ou None)."""
    n=seg["id"].split("_")[0]; out=f"{B}/voice_{n}.wav"
    whole=[f for f in glob.glob(f"assets/voice/{n}.*")]
    sents=sentences(seg["text"]); parts=[sorted(glob.glob(f"assets/voice/{n}_{k}.*")) for k in range(1,len(sents)+1)]
    if any(parts) and not whole:
        seq=[]; times=[]; t=pad; real=0
        for k,(sx,fs) in enumerate(zip(sents,parts)):
            p=f"{B}/voice_{n}_{k+1}.wav"
            if fs: run(["ffmpeg","-y","-loglevel","error","-i",fs[0],"-ar","44100","-ac","1","-af",TRIM,"-c:a","pcm_s16le",p]); real+=1
            else: silence(len(sx.split())/cfg["wpm"]*60,p); missing_v.append(f"{n}_{k+1}")
            dk=dur(p); times.append((t,t+dk)); seq.append(p); t+=dk+(GAP if k<len(sents)-1 else 0)
        ins=[];[ins.extend(["-i",p]) for p in seq]
        fl="".join(f"[{k}:a]apad=pad_dur={GAP if k<len(seq)-1 else 0}[s{k}];" for k in range(len(seq)))+"".join(f"[s{k}]" for k in range(len(seq)))+f"concat=n={len(seq)}:v=0:a=1,{VFX}[a]"
        run(["ffmpeg","-y","-loglevel","error",*ins,"-filter_complex",fl,"-map","[a]","-ac","1","-c:a","pcm_s16le",out+".fx.wav"])
        loudnorm2(out+".fx.wav",out+".ln.wav")
        run(["ffmpeg","-y","-loglevel","error","-i",out+".ln.wav","-af",f"adelay={int(pad*1000)}:all=1,apad=pad_dur={pad}","-c:a","pcm_s16le",out])
        return out,dur(out),real>0,times
    if whole:
        run(["ffmpeg","-y","-loglevel","error","-i",whole[0],"-ar","44100","-ac","1","-af",TRIM+","+VFX,"-c:a","pcm_s16le",out+".fx.wav"]); loudnorm2(out+".fx.wav",out+".raw.wav")
        d=dur(out+".raw.wav")
        run(["ffmpeg","-y","-loglevel","error","-i",out+".raw.wav","-af",f"adelay={int(pad*1000)}:all=1,apad=pad_dur={pad}","-c:a","pcm_s16le",out]); return out,d+2*pad,True,None
    missing_v.append(n); d=len(seg["text"].split())/cfg["wpm"]*60; silence(d+2*pad,out); return out,d+2*pad,False,None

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
def segment_video(seg,i,d,voice_d,off=0.0,cuts=(),env=None):
    out=f"{B}/seg_{seg['id']}.mp4"; vd=d-2*pad
    ckey=hashlib.md5(json.dumps([seg,round(d,3),W,H,A.MASCOT,list(cuts),"v4-dyn"],default=str).encode()).hexdigest()
    if os.path.exists(out) and os.path.exists(out+".key") and open(out+".key").read()==ckey: print("  (déjà rendu)"); return out
    clips=seg["clips"]; bounds=[0.0]+list(cuts)+[d]; shots=[(bounds[k],bounds[k+1]) for k in range(len(bounds)-1)]
    inputs=[];filt=[];labels=[]
    for k,(t0,t1) in enumerate(shots):
        c=clips[k%len(clips)]; L=t1-t0; p=f"assets/clips/{c}"
        if os.path.exists(p):
            cd=dur(p); start=((k//len(clips))*L*1.37+k*0.9)%max(cd-L-0.2,0.01) if cd>L+0.3 else 0.0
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
        o=dict(o); o["start"]=o["f"]*vd; o["dur"]=o["fd"]*vd; ovs.append((o["start"]+pad,o))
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
    w,d,ok,st=voice_for(seg,i); print(f" {seg['id']}  {d:.1f}s {('voix OK (par phrase)' if st else 'voix OK') if ok else '(voix manquante: durée estimée)'}"); voices.append((w,d,ok,st)); stimes[seg['id']]=st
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
    cuts=plan_cuts(offs[i],d,bgrid,per) if bgrid is not None else []
    env=envelope(seg,w,d,ok)
    v=segment_video(seg,i,d,d-2*pad+pad,offs[i],cuts,env); items.append((seg,v,w,d))
    sfx_events.append((offs[i]+0.05,"whoosh",.9))
    for c in cuts: sfx_events+=[(offs[i]+c,"whoosh",.55),(offs[i]+c,"tick",.8)]
    for o in seg.get("overlays",[]):
        st=offs[i]+pad+o["f"]*(d-2*pad); sfx_events.append((st,"pop",.9 if o["type"] in("word","lower") else .6))
        if o["type"] in("chips","checklist"): 
            n_=len(o.get("items",[])); step=min(1.7,(o["fd"]*(d-2*pad)-2.5)/max(1,n_))
            for k in range(1,n_): sfx_events.append((st+.3+k*step,"pop",.5))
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
        st=stimes.get(seg["id"]); groups=[(sx,a+off,b+off) for sx,(a,b) in zip(sentences(seg["text"]),st)] if st else [(seg["text"],off+pad,off+d-pad)]
        for gtext,g0,g1 in groups:
            words=gtext.split(); chunks=[];cur=[]
            for wd in words:
                cur.append(wd)
                if len(cur)>=4 or re.search(r"[.?!]$",wd) or (len(cur)>=3 and re.search(r"[,:;]$",wd)): chunks.append(cur);cur=[]
            if cur: chunks.append(cur)
            span=g1-g0; tot=sum(len(" ".join(c)) for c in chunks); t=g0
            for c in chunks:
                l=span*len(" ".join(c))/tot; cl=sum(len(x)+1 for x in c)
                txt="".join(f"{{\\kf{max(1,int(l*100*(len(x)+1)/cl))}}}{x} " for x in c).strip()
                ass+=f"Dialogue: 0,{ts(t)},{ts(t+l)},Default,,0,0,0,,{{\\fad(80,40)}}{txt}\n"; t+=l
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
