"""Moteur d'animations v2 : style moderne/dynamique (stickers, kinetic text, transitions, mascotte)."""
import math, os, random, shutil, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from mascot import hedgehog
FPS=30
MASCOT=True
INK=(44,54,50); LIME=(214,238,170); CORAL=(255,179,186); SUN=(255,228,163); MINT=(184,234,212); CREAM=(255,250,240); SKY=(180,216,255); LILAC=(214,198,245)
PAL=[LIME,SUN,CORAL,MINT,SKY,LILAC]
def font(sz,w="ExtraBold"):
    try: return ImageFont.truetype(f"/usr/share/fonts/opentype/inter/InterDisplay-{w}.otf",int(sz))
    except OSError: return ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf",int(sz))
def ease(t): t=max(0,min(1,t)); return 1-(1-t)**3
def back(t,c=2.2): t=max(0,min(1,t)); return 1+(c+1)*(t-1)**3+c*(t-1)**2
def elastic(t):
    t=max(0,min(1,t)); 
    return 0 if t==0 else 1 if t==1 else 2**(-9*t)*math.sin((t*9-.75)*(2*math.pi)/3)+1
def tw(d,txt,f): b=d.textbbox((0,0),txt,font=f); return b[2]-b[0],b[3]-b[1]
def fade(layer,a):
    if a>=.999: return layer
    layer=layer.copy(); layer.putalpha(layer.getchannel('A').point(lambda v:int(v*a))); return layer
def sticker(text,f,fg,bg,pad,rot=0,shadow=True,r=None):
    d=ImageDraw.Draw(Image.new('RGBA',(10,10))); w,h=tw(d,text,f); asc=f.getmetrics()[0]
    W_,H_=int(w+pad*2),int(f.size*1.0+pad*1.1); L=Image.new('RGBA',(W_+40,H_+40),(0,0,0,0)); dl=ImageDraw.Draw(L)
    rad=r or H_/2.6
    if shadow: dl.rounded_rectangle((26,26,W_+20,H_+20),rad,fill=(0,0,0,90))
    dl.rounded_rectangle((20,20,W_+14,H_+14),rad,fill=bg); dl.text((20+pad,20+(H_-f.size)/2-f.size*.1),text,font=f,fill=fg)
    return L.rotate(rot,expand=True,resample=Image.BICUBIC)
def paste_c(im,s,cx,cy): im.alpha_composite(s,(int(cx-s.width/2),int(cy-s.height/2)))
def scale(s,k): 
    k=max(.01,k); return s.resize((max(1,int(s.width*k)),max(1,int(s.height*k))),Image.LANCZOS)

def canvas(kind,p,W,H):
    if kind=="mascot": s=int(H*.36); return s,s,int(W-s-H*.015),int(H-s-H*.01)
    if kind=="wave": return int(W*.2),int(H*.1),int(W*.77),int(H*.04)
    return W,H,0,0
def frames(kind,p,dur,W,H,out):
    shutil.rmtree(out,ignore_errors=True); os.makedirs(out)
    cw,ch,x,y=canvas(kind,p,W,H); n=int(dur*FPS)
    for i in range(n):
        t=i/FPS; im=Image.new('RGBA',(cw,ch),(0,0,0,0)); d=ImageDraw.Draw(im)
        globals()['_'+kind](im,d,t,dur,cw,ch,p)
        im.save(f"{out}/f_{i:04d}.png")
    json.dump(dict(x=x,y=y),open(out+"/meta.json","w")); return n

# ---------- mascotte (reste toute la séquence, change d'humeur) ----------
def _mascot(im,d,t,dur,W,H,p):
    tt=t-p.get('pad',0); mood,gest="idle","none"
    for ts,m,g in p['moods']:
        if tt>=ts: mood,gest=m,g
    enter=back(t/.6,2.5); leave=ease((dur-t)/.4)
    S=W; h=hedgehog(int(S*.92),t,mood,gest,flip=False)
    k=enter*leave; dy=(1-enter)*S*.5
    h=scale(h,max(.01,k)) if k<.99 else h
    im.alpha_composite(h,(int((W-h.width)/2),int(H-h.height-S*.02+dy)))

# ---------- mot-clé sticker ----------
def _word(im,d,t,dur,W,H,p):
    col=PAL[p.get('c',0)%len(PAL)]; f=font(H*.11); rot=p.get('rot',-3)
    a=min(ease(t/.15),ease((dur-t)/.25))
    k=elastic(t/.7)*(1-.0); k=max(k,0.01)
    s=sticker(p['text'],f,INK,col,H*.045,rot+math.sin(t*2)*.8)
    s=scale(s,k*(1+.02*math.sin(t*3)))
    cx,cy=W*.5,H*.40-(1-ease(t/.4))*40
    # éclats autour
    random.seed(len(p['text']))
    for i in range(10):
        ang=i/10*2*math.pi+.3; r=min(W,H)*(.28+.12*random.random())*ease((t-.05)/.5); rr=H*.011*(1-ease((t-.5)/.6))
        if rr>0.5: x=cx+math.cos(ang)*r*1.3; y=cy+math.sin(ang)*r*.55; d.ellipse((x-rr,y-rr,x+rr,y+rr),fill=PAL[i%6]+(255,))
    im.alpha_composite(fade(Image.new('RGBA',(W,H),(0,0,0,0)),1)) 
    L=Image.new('RGBA',(W,H),(0,0,0,0)); paste_c(L,s,cx,cy); im.alpha_composite(fade(L,a))

# ---------- bandeau lieu ----------
def _lower(im,d,t,dur,W,H,p):
    f1=font(H*.05); f2=font(H*.03,"Medium"); w1,_=tw(d,p['title'],f1); w2,_=tw(d,p['sub'],f2)
    bw=max(w1,w2)+H*.17; bh=H*.15; x0=W*.05; y0=H*.07
    k=ease(t/.5)*ease((dur-t)/.4); x=x0-(1-k)*(bw+x0)
    L=Image.new('RGBA',(W,H),(0,0,0,0)); dl=ImageDraw.Draw(L)
    dl.rounded_rectangle((x+8,y0+8,x+bw+8,y0+bh+8),bh/2.4,fill=(0,0,0,90)); dl.rounded_rectangle((x,y0,x+bw,y0+bh),bh/2.4,fill=CREAM)
    cx,cy=x+bh*.5,y0+bh/2; r=bh*.27*back((t-.3)/.4)
    dl.ellipse((cx-r,cy-r,cx+r,cy+r),fill=CORAL); dl.ellipse((cx-r*.4,cy-r*.4,cx+r*.4,cy+r*.4),fill=INK)
    dl.text((x+bh,y0+bh*.16),p['title'],font=f1,fill=INK); dl.text((x+bh,y0+bh*.62),p['sub'],font=f2,fill=(120,132,126))
    im.alpha_composite(L)

# ---------- listes (pastilles colorées qui rebondissent) ----------
def _list(im,d,t,dur,W,H,p,check):
    items=p['items']; step=min(1.7,(dur-2.5)/max(1,len(items))); f=font(H*.05,"Bold")
    x0=W*.045; y0=H*.12; gap=H*.115
    for k,it in enumerate(items):
        tk=t-(p['times'][k] if p.get('times') else .3+k*step)
        if tk<0: continue
        col=PAL[k%6]; rot=[-2,1.5,-1,2,-1.5][k%5]
        s=sticker(("✓ " if False else "")+it,f,INK,col,H*.04,rot)
        e=elastic(tk/.6); k_=max(e,.01)
        s=scale(s,k_); x=x0+s.width/2-(1-ease(tk/.4))*W*.2; y=y0+k*gap+s.height/2*0
        a=ease(tk/.2)*ease((dur-t)/.5)
        L=Image.new('RGBA',(W,H),(0,0,0,0)); 
        # coche
        r=H*.034*back((tk-.15)/.4)
        L.alpha_composite(s,(int(x-s.width/2+ (H*.02 if False else 0)),int(y)))
        dd=ImageDraw.Draw(L); cx=x-s.width/2+H*.018; cy=y+s.height/2
        im.alpha_composite(fade(L,a))
def _checklist(im,d,t,dur,W,H,p): _list(im,d,t,dur,W,H,p,True)
def _chips(im,d,t,dur,W,H,p): _list(im,d,t,dur,W,H,p,False)

# ---------- schéma réseau avec mini-hérisson ----------
def _network(im,d,t,dur,W,H,p):
    ph=p['phase']; cw,chh=W*.52,H*.66; x0,y0=W*.05,H*.13
    k=ease(t/.5)*ease((dur-t)/.4); 
    L=Image.new('RGBA',(W,H),(0,0,0,0)); dl=ImageDraw.Draw(L)
    dl.rounded_rectangle((x0+10,y0+12,x0+cw+10,y0+chh+12),H*.04,fill=(0,0,0,90))
    dl.rounded_rectangle((x0,y0,x0+cw,y0+chh),H*.04,fill=CREAM)
    for gx in range(1,14):
        for gy in range(1,9): dl.ellipse((x0+cw*gx/14-2,y0+chh*gy/9-2,x0+cw*gx/14+2,y0+chh*gy/9+2),fill=(220,212,190,255))
    nodes=[(.18,.28),(.78,.2),(.5,.52),(.2,.80),(.82,.76)]; P=[(x0+cw*a,y0+chh*b) for a,b in nodes]
    roads=[(0,1),(1,4),(4,3),(3,0),(2,0),(2,1),(2,3),(2,4)]
    for a,b in roads: dl.line((P[a],P[b]),fill=(150,162,172,255),width=int(H*.026))
    for a,b in roads: dl.line((P[a],P[b]),fill=(255,250,225,255),width=int(H*.004))
    if ph=="corridors":
        for i,(a,b) in enumerate(roads):
            q=ease((t-.8-i*.3)/1.0)
            if q>0:
                x=P[a][0]+(P[b][0]-P[a][0])*q; y=P[a][1]+(P[b][1]-P[a][1])*q
                dl.line((P[a],(x,y)),fill=MINT+(255,),width=int(H*.022))
    for i,(x,y) in enumerate(P):
        r=H*.06*(1+.05*math.sin(t*3+i)); col=PAL[[0,1,3,4,5][i]]
        dl.ellipse((x-r,y-r,x+r,y+r),fill=col,outline=INK,width=int(H*.006))
        for j in range(3): dl.ellipse((x-r*.5+j*r*.4-r*.12,y-r*.15-r*.12,x-r*.5+j*r*.4+r*.12,y-r*.15+r*.12),fill=INK) if False else None
        dl.ellipse((x-r*.35,y-r*.35,x+r*.35,y+r*.35),fill=INK)
    if ph=="fragmentation":
        for a,b in roads:
            mx,my=(P[a][0]+P[b][0])/2,(P[a][1]+P[b][1])/2; s=H*.026*elastic((t-1.0)/.6)
            dl.rounded_rectangle((mx-s*1.5,my-s*1.5,mx+s*1.5,my+s*1.5),s*.5,fill=CORAL); dl.line((mx-s*.7,my-s*.7,mx+s*.7,my+s*.7),fill=INK,width=int(H*.01)); dl.line((mx-s*.7,my+s*.7,mx+s*.7,my-s*.7),fill=INK,width=int(H*.01))
        lab,col="Habitat fragmentation",CORAL
    else: lab,col="Ecological corridors",MINT
    # hérisson mini qui circule (bute sur le X en fragmentation, traverse en corridors)
    S=int(H*.19); route=[(0,2),(2,1),(1,4),(4,2)] if True else []
    seg_i=int((t*0.45)%len(route)); u=(t*0.45)%1; a,b=route[seg_i]
    if ph=="fragmentation": u=min(u,.38)+math.sin(t*14)*.01*(u>.37)
    elif t<2.4+0: u=0
    x=P[a][0]+(P[b][0]-P[a][0])*u; y=P[a][1]+(P[b][1]-P[a][1])*u
    mood="surprised" if (ph=="fragmentation" and (t*.45%1)>.37) else "happy" if ph=="corridors" else "idle"
    if MASCOT:
        hh=hedgehog(S,t,mood,"none",walk=t*2,flip=(P[b][0]<P[a][0]),ss=2,sticker=True)
        L.alpha_composite(hh,(int(x-S/2),int(y-S*.8)))
    else:
        r=H*.028; by=y-abs(math.sin(t*6))*H*.012
        dl.ellipse((x-r+3,by-r+5,x+r+3,by+r+5),fill=(0,0,0,50)); dl.ellipse((x-r,by-r,x+r,by+r),fill=SUN,outline=INK,width=int(H*.005))
        dl.ellipse((x-r*.35,by-r*.3,x-r*.05,by),fill=INK); dl.ellipse((x+r*.2,by-r*.3,x+r*.5,by),fill=INK)
    # étiquette
    f=font(H*.045); s=sticker(lab,f,INK,col,H*.035,-2); paste_c(L,scale(s,max(.01,elastic((t-.3)/.6))),x0+cw/2,y0+chh+H*.02)
    L=scale(L,1) ; im.alpha_composite(fade(L,k))

# ---------- transition (volets colorés) ----------
def _wipe(im,d,t,dur,W,H,p):
    cols=[LILAC,CORAL,SUN,MINT]; n=len(cols)
    for i,c in enumerate(cols):
        q=(t-i*.06)/(dur-n*.06); 
        if q<=0: continue
        # entre (0..0.5) puis sort (0.5..1) vers la droite
        if q<.5: x0=-W+ease(q/.5)*W; x1=x0+W
        else: x0=ease((q-.5)/.5)*W; x1=x0+W
        if q>=1: continue
        sk=H*.25; d.polygon([(x0,0),(x1+sk,0),(x1,H),(x0-sk,H)],fill=c+(255,))

# ---------- cartes plein écran ----------
def title_card(W,H,t,dur,title,sub,author):
    TX=W*.36 if MASCOT else W*.5
    im=Image.new('RGBA',(W,H),LIME+(255,)); d=ImageDraw.Draw(im)
    for i,c in enumerate([MINT,SUN,CORAL,SKY]):
        r=H*(.35+.1*i); x=W*(.2+.2*i)+math.sin(t*.6+i)*60; y=H*(.3+.15*(i%2))+math.cos(t*.5+i*2)*50
        d.ellipse((x-r,y-r,x+r,y+r),fill=c+(110,))
    L=Image.new('RGBA',(W,H),(0,0,0,0)); f=font(H*.13)
    words=title.split(); lines=[" ".join(words[:2])," ".join(words[2:4]),words[4] if len(words)>4 else ""]; lines=[l for l in lines if l]
    if len(words)==5: lines=["Neighbors Who" if False else " ".join(words[:2])," ".join(words[2:4]),words[4]]
    for i,ln in enumerate(lines):
        tk=t-.3-i*.28
        if tk<0: continue
        s=sticker(ln,f,INK,CREAM if i!=1 else LILAC,H*.05,[-3,2,-2][i%3])
        s=scale(s,max(.01,elastic(tk/.7))); paste_c(L,s,TX,H*.22+i*H*.2+(1-ease(tk/.5))*30)
    f2=font(H*.05,"Bold"); s2=sticker(sub,f2,INK,SUN,H*.03,-1); 
    tk=t-1.4; 
    if tk>0: paste_c(L,scale(s2,max(.01,elastic(tk/.6))),TX,H*.86)
    f3=font(H*.03,"Medium"); tk=t-1.9
    if tk>0: 
        dd=ImageDraw.Draw(L); txt="by "+author; w,_=tw(dd,txt,f3); dd.text((TX-w/2,H*.93),txt,font=f3,fill=INK+(int(255*ease(tk/.4)),))
    a=min(1,ease(t/.3))*ease((dur-t)/.4); im.alpha_composite(fade(L,a))
    if MASCOT:
        m=hedgehog(int(H*.62),t,"happy" if t>.8 else "idle","wave"); k=back((t-.9)/.6,2.5)
        if k>0: im.alpha_composite(scale(m,k) if k<.99 else m,(int(W*.62),int(H*.32)))
    return im.convert('RGB')

def outro_card(W,H,t,dur,sources,author,credits=''):
    im=Image.new('RGBA',(W,H),(238,243,252,255)); d=ImageDraw.Draw(im)
    for i,c in enumerate([LIME,CORAL,SUN]):
        r=H*.25; x=W*(.8+.04*i)+math.sin(t+i)*30; y=H*(.2+.3*i); d.ellipse((x-r,y-r,x+r,y+r),fill=c+(150,))
    L=Image.new('RGBA',(W,H),(0,0,0,0)); f=font(H*.085)
    s=sticker("Thanks for listening!",f,INK,LIME,H*.04,-2); paste_c(L,scale(s,max(.01,elastic(t/.7))),W*.4,H*.14)
    dd=ImageDraw.Draw(L); dd.rounded_rectangle((W*.035,H*.25,W*.965,H*.965),H*.03,fill=(255,253,247,238))
    f2=font(H*.04,"Bold"); dd.text((W*.06,H*.27),"Sources",font=f2,fill=(120,100,60))
    def wrap(txt,f,width,indent=0):
        lines=[];cur=""
        for wd in txt.split():
            lim=width-(indent if lines else 0)
            if tw(dd,cur+" "+wd,f)[0]>lim and cur: lines.append(cur);cur=wd
            else: cur=(cur+" "+wd).strip()
        return lines+[cur]
    # taille ajustée pour que toutes les références (APA, retrait suspendu) tiennent entre 0.34H et 0.83H
    width=W*.86; sz=H*.03
    while True:
        f3=font(sz,"Medium"); lh=sz*1.32; blocks=[wrap(s,f3,width,sz*1.6) for s in sources]
        need=sum(len(b) for b in blocks)*lh+(len(blocks)-1)*sz*.55
        if need<=H*.49 or sz<H*.017: break
        sz*=.95
    y=H*.34
    for b in blocks:
        for k,line in enumerate(b): dd.text((W*.06+(sz*1.6 if k else 0),y),line,font=f3,fill=INK); y+=lh
        y+=sz*.55
    f4=font(H*.022,"Medium"); y=H*.86
    for line in wrap(f"Written, narrated and edited by {author}. "+credits,f4,W*.88): dd.text((W*.06,y),line,font=f4,fill=(110,122,116)); y+=H*.03
    a=ease(t/.5)*ease((dur-t)/.6); im.alpha_composite(fade(L,a))
    if MASCOT:
        m=hedgehog(int(H*.5),t,"happy","wave"); k=back((t-.5)/.6,2.5)
        if k>0: im.alpha_composite(scale(m,k) if k<.99 else m,(int(W*.68),int(H*.42)))
    return im.convert('RGB')

# ---------- widget "podcast" : barres qui réagissent à la voix ----------
def _wave(im,d,t,dur,W,H,p):
    env=p["env"]; i=min(len(env)-1,int(t*FPS)); k=ease(t/.5)*ease((dur-t)/.5)
    d.rounded_rectangle((0,H*.04,W,H),H*.5,fill=(0,0,0,70)); d.rounded_rectangle((0,0,W,H*.94),H*.47,fill=CREAM)
    r=H*.2; cx,cy=H*.47,H*.47; d.ellipse((cx-r*1.3,cy-r*1.3,cx+r*1.3,cy+r*1.3),fill=CORAL)
    d.rounded_rectangle((cx-r*.35,cy-r*.75,cx+r*.35,cy+r*.1),r*.35,fill=INK); d.arc((cx-r*.7,cy-r*.45,cx+r*.7,cy+r*.55),0,180,fill=INK,width=max(2,int(H*.03))); d.line((cx,cy+r*.55,cx,cy+r*.85),fill=INK,width=max(2,int(H*.03)))
    n=16; x0=H*1.0; bw=(W-x0-H*.3)/n
    for b in range(n):
        v=env[max(0,min(len(env)-1,i-(b%5)))]; wob=.5+.5*math.sin(b*1.7+t*9); h=H*(.1+.62*min(1,v*(.55+.6*wob)))*k+H*.04
        col=[MINT,LIME,SUN,CORAL][b%4]; x=x0+b*bw; box=(round(x+bw*.18),round(H*.47-h/2),round(x+bw*.82),round(H*.47+h/2)); lw=max(1,int(H*.018))
        try: d.rounded_rectangle(box,int(max(0,min(bw*.25,h/2-lw-1))),fill=col+(255,),outline=INK,width=lw) if h>8 else d.rectangle(box,fill=col+(255,))
        except ValueError: d.rectangle(box,fill=col+(255,))
