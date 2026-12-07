#!/usr/bin/env python3
"""Usage: python3 build.py [--preview] [--out final.mp4]
Assemble: cold open -> générique -> segments -> outro, voix off + lofi (ducking) + animations + sous-titres."""
import json, glob, os, subprocess, sys, hashlib, re, wave
import animations as A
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
def voice_for(seg,i):
    n=seg["id"].split("_")[0]; fs=[f for f in glob.glob(f"assets/voice/{n}.*")]
    out=f"{B}/voice_{n}.wav"
    if fs:
        run(["ffmpeg","-y","-loglevel","error","-i",fs[0],"-ar","44100","-ac","1","-af","silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-16:TP=-1.5","-c:a","pcm_s16le",out+".raw.wav"])
        d=dur(out+".raw.wav")
        run(["ffmpeg","-y","-loglevel","error","-i",out+".raw.wav","-af",f"adelay={int(pad*1000)}:all=1,apad=pad_dur={pad}","-c:a","pcm_s16le",out]); return out,d+2*pad,True
    missing_v.append(n); d=len(seg["text"].split())/cfg["wpm"]*60; silence(d+2*pad,out); return out,d+2*pad,False

def segment_video(seg,i,d,voice_d):
    out=f"{B}/seg_{seg['id']}.mp4"; vd=d-2*pad
    ckey=hashlib.md5(json.dumps([seg,round(d,3),W,H,A.MASCOT,"v3"],default=str).encode()).hexdigest()
    if os.path.exists(out) and os.path.exists(out+".key") and open(out+".key").read()==ckey: print("  (déjà rendu)"); return out
    clips=seg["clips"]; per=d/len(clips); inputs=[];filt=[];labels=[]
    for k,c in enumerate(clips):
        p=f"assets/clips/{c}"
        if os.path.exists(p): inputs+=["-stream_loop","-1","-t",f"{per:.3f}","-i",p]
        else:
            missing_c.append(c); cols=[("0x2e7d5b","0x1b3d4f"),("0x7a3b8f","0x1b4f6b"),("0xc2602d","0x7a2c4f"),("0x2a6f97","0x2e9e7a")][k%4]
            inputs+=["-f","lavfi","-t",f"{per:.3f}","-i",f"gradients=s={W}x{H}:r={FPS}:c0={cols[0]}:c1={cols[1]}:speed=0.03:type=linear"]
        lab=f"[{k}:v]scale={int(W*1.08)}:{int(H*1.08)}:force_original_aspect_ratio=increase,crop={W}:{H}:x='(iw-{W})*t/{per:.2f}':y='(ih-{H})/2',fps={FPS},setsar=1"
        if not os.path.exists(p):
            lab+=f",drawtext=fontfile={FONT}:text='PLACEHOLDER  {c}':fontcolor=white@0.35:fontsize={H//20}:x=(w-tw)/2:y=h*0.45"
        else: lab+=",eq=saturation=1.15:contrast=1.06:brightness=-0.02"
        lab+=f",trim=duration={per:.3f},setpts=PTS-STARTPTS[v{k}]"; filt.append(lab); labels.append(f"[v{k}]")
    filt.append("".join(labels)+f"concat=n={len(clips)}:v=1:a=0,vignette=PI/6,format=yuv420p[base]")
    cur="[base]"; n=len(clips); ovs=[]
    for o in seg.get("overlays",[]):
        o=dict(o); o["start"]=o["f"]*vd; o["dur"]=o["fd"]*vd; ovs.append((o["start"]+pad,o))
    if A.MASCOT: ovs.append((0.0,dict(type="mascot",dur=d,moods=[(m[0]*vd,m[1],m[2]) for m in seg["moods"]],pad=pad)))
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
print("1/4 segments")
for i,seg in enumerate(segs):
    w,d,ok=voice_for(seg,i); print(f" {seg['id']}  {d:.1f}s {'voix OK' if ok else '(voix manquante: durée estimée)'}")
    v=segment_video(seg,i,d,d-2*pad+pad); items.append((seg,v,w,d))
tl=cfg["title_len"]; ol=cfg["outro_len"]
print("2/4 générique + outro")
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
ass=f"""[Script Info]\nScriptType: v4.00+\nPlayResX: {W}\nPlayResY: {H}\nWrapStyle: 0\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV\nStyle: Default,Inter Display,{int(H*.062)},&H00A3E4FF,&H00FFFFFF,&H00322C2B,&H80000000,1,1,{max(3,int(H*.008))},{int(H*.004)},2,{int(W*.1)},{int(W*.1)},{int(H*.06)}\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n"""
off=0.0
for kind,(seg,v,w,d) in order:
    if seg:
        words=seg["text"].split(); chunks=[];cur=[]
        for wd in words:
            cur.append(wd)
            if len(cur)>=4 or re.search(r"[.?!]$",wd) or (len(cur)>=3 and re.search(r"[,:;]$",wd)): chunks.append(cur);cur=[]
        if cur: chunks.append(cur)
        span=d-2*pad; tot=sum(len(" ".join(c)) for c in chunks); t=off+pad
        for c in chunks:
            l=span*len(" ".join(c))/tot; cl=sum(len(x)+1 for x in c)
            txt="".join(f"{{\\kf{max(1,int(l*100*(len(x)+1)/cl))}}}{x} " for x in c).strip()
            ass+=f"Dialogue: 0,{ts(t)},{ts(t+l)},Default,,0,0,0,,{{\\fad(80,40)}}{txt}\n"; t+=l
    off+=d
open(f"{B}/subs.ass","w").write(ass)

# ---------- musique (ton fichier: assets/music.mp3|wav|m4a) + ducking ----------
print("3/4 mixage audio")
mf=[f for f in glob.glob("assets/music.*")]
if mf:
    fadeout=total-3
    md=dur(mf[0]); n=int(total/(md-4))+2; ins=[];[ins.extend(["-i",mf[0]]) for _ in range(n)]
    chain="".join(f"[{k}:a]" for k in range(1)) ; f="[0:a][1:a]acrossfade=d=4:c1=tri:c2=tri[x1];"+"".join(f"[x{k}][{k+1}:a]acrossfade=d=4:c1=tri:c2=tri[x{k+1}];" for k in range(1,n-1)) if n>1 else ""
    run(["ffmpeg","-y","-loglevel","error",*ins,"-filter_complex",f.rstrip(";").replace(f"[x{n-1}]","[ml]") if n>1 else "anull","-map","[ml]" if n>1 else "0:a","-c:a","pcm_s16le",f"{B}/music_long.wav"])
    run(["ffmpeg","-y","-loglevel","error","-i",f"{B}/voice_full.wav","-i",f"{B}/music_long.wav","-t",f"{total:.2f}","-filter_complex",
     f"[0:a]asplit=2[vo][sc];[1:a]aformat=channel_layouts=stereo,loudnorm=I=-20,volume={cfg['music_db']+20}dB,afade=t=in:d=2,afade=t=out:st={fadeout:.2f}:d=3[m];"
     f"[m][sc]sidechaincompress=threshold=0.015:ratio=10:attack=30:release=600[duck];[vo]aformat=channel_layouts=stereo[vs];[vs][duck]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]",
     "-map","[a]","-c:a","pcm_s16le",f"{B}/mix.wav"])
else:
    print(" (pas de assets/music.* -> voix seule)")
    run(["ffmpeg","-y","-loglevel","error","-i",f"{B}/voice_full.wav","-ac","2","-c:a","pcm_s16le",f"{B}/mix.wav"])
print("4/4 export final")
run(["ffmpeg","-y","-loglevel","error","-i",f"{B}/video.mp4","-i",f"{B}/mix.wav","-vf",f"ass={B}/subs.ass:fontsdir=/usr/share/fonts/opentype/inter","-map","0:v","-map","1:a",*enc,"-c:a","aac","-b:a","192k","-shortest",OUT])
print(f"\n=> {OUT}  durée {total/60:.2f} min")
if missing_v: print("Voix manquantes:",", ".join(missing_v))
if missing_c: print("Clips manquants (placeholders):",len(set(missing_c)))
