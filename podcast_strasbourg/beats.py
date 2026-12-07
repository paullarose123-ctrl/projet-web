"""Détection du tempo + grille de temps d'une piste (numpy seul). beats(music) -> (bpm, first_beat, period_loop)"""
import subprocess, numpy as np
def load(path,sr=11025):
    raw=subprocess.run(["ffmpeg","-v","error","-i",path,"-ac","1","-ar",str(sr),"-f","f32le","-"],capture_output=True).stdout
    return np.frombuffer(raw,np.float32),sr
def analyse(path,lo=60,hi=120):
    x,sr=load(path); hop=256; win=1024
    n=(len(x)-win)//hop; fr=np.stack([x[i*hop:i*hop+win]*np.hanning(win) for i in range(n)])
    sp=np.abs(np.fft.rfft(fr,axis=1)); flux=np.maximum(0,np.diff(np.log1p(sp*30),axis=0)).sum(1); flux-=flux.mean(); flux=np.maximum(flux,0)
    fps=sr/hop; best=(0,None)
    for bpm in np.arange(lo,hi,0.25):
        per=fps*60/bpm; idx=np.arange(0,len(flux)-1,per).astype(int)
        for ph in range(int(per)):
            ii=idx[idx+ph<len(flux)]+ph; sc=flux[ii].mean() if len(ii) else 0
            if sc>best[0]: best=(sc,(bpm,ph/fps))
    bpm,ph=best[1]; return bpm,ph
def grid(bpm,ph,total,loop_period=None):
    """Temps de battements dans [0,total]; si loop_period (durée md-4 de la boucle), la grille repart à chaque boucle."""
    per=60/bpm; out=[]
    if loop_period:
        k=0
        while k*loop_period<total:
            t=ph
            while t<loop_period-1e-6: 
                if k*loop_period+t<=total: out.append(k*loop_period+t)
                t+=per
            k+=1
    else:
        t=ph
        while t<=total: out.append(t); t+=per
    return np.array(out)
if __name__=="__main__":
    import sys; print(analyse(sys.argv[1]))
