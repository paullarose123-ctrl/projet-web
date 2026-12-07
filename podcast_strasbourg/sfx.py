"""Sound design synthétique (numpy) : pop, tick, whoosh, chime + chants d'oiseaux d'ambiance."""
import numpy as np, wave
SR=44100
def _env(n,a=.005,r=.1):
    t=np.arange(n)/SR; return np.minimum(t/a,1)*np.exp(-t/r)
def pop(g=1):
    n=int(.16*SR); t=np.arange(n)/SR; f=520*np.exp(-t*22)+180; ph=2*np.pi*np.cumsum(f)/SR
    return g*.55*np.sin(ph)*_env(n,.002,.045)
def tick(g=1):
    n=int(.06*SR); t=np.arange(n)/SR; r=np.random.RandomState(1).normal(0,1,n)
    return g*.25*(np.sin(2*np.pi*1800*t)*.6+r*.2)*_env(n,.001,.012)
def whoosh(g=1,d=.55):
    n=int(d*SR); t=np.arange(n)/SR; r=np.random.RandomState(2).normal(0,1,n)
    # bruit filtré passe-bande balayé (moyenne glissante variable) + enveloppe en cloche
    c=np.cumsum(r); out=np.zeros(n); w=np.linspace(260,30,n).astype(int)
    for i in range(0,n,64): s=max(0,i-w[i]); out[i:i+64]=(c[i:i+64]-c[s])/max(w[i],1)
    out=r*.5-out*3.0; env=np.sin(np.pi*np.clip(t/d,0,1))**2
    return g*.22*out/np.abs(out).max()*env
def chime(g=1):
    n=int(.9*SR); t=np.arange(n)/SR; x=sum(np.sin(2*np.pi*f*t)*a for f,a in ((880,1),(1320,.5),(1760,.25)))
    return g*.18*x*_env(n,.004,.28)
def birds(dur,g=1,seed=3):
    rs=np.random.RandomState(seed); n=int(dur*SR); out=np.zeros(n); t=.4
    while t<dur-.5:
        base=rs.choice([2600,3100,3600,4200]); ph=0
        for k in range(rs.randint(2,6)):
            m=int(.09*SR); tt=np.arange(m)/SR; f=base*(1+.25*np.sin(2*np.pi*(14+rs.rand()*8)*tt))+rs.randint(-300,300)
            s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.hanning(m)*.5; i=int((t+k*.12)*SR)
            if i+m<n: out[i:i+m]+=s
        t+=rs.uniform(1.4,3.6)
    return g*.12*out
def render(events,total,birds_span=None):
    out=np.zeros(int(total*SR)+SR)
    for t,kind,g in events:
        s={"pop":pop,"tick":tick,"whoosh":whoosh,"chime":chime}[kind](g)
        if kind=="whoosh": t=max(0,t-.3)   # le whoosh monte vers la coupe
        i=int(t*SR); out[i:i+len(s)]+=s[:len(out)-i]
    if birds_span:
        a,b,g=birds_span; s=birds(b-a,g); i=int(a*SR); fade=np.minimum(np.minimum(np.arange(len(s))/SR/1.5,(len(s)-np.arange(len(s)))/SR/1.5),1); out[i:i+len(s)]+=s*fade
    out=np.clip(out[:int(total*SR)],-1,1); return out
def write(path,x):
    pcm=(np.stack([x,x],1)*32767).astype("<i2")
    with wave.open(path,"wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
