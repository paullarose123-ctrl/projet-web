"""Animations RGBA rendues en séquences PNG (30 fps) avec Pillow."""
import math, os, random, shutil
from PIL import Image, ImageDraw, ImageFont
FPS=30
CREAM=(244,239,227); GREEN=(31,61,43); LEAF=(124,181,24); AMBER=(242,165,65); TEAL=(64,145,140); DARK=(14,28,20); RED=(214,90,70)
def font(sz,w="Bold"): return ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf",int(sz))
def ease(t): t=max(0,min(1,t)); return 1-(1-t)**3
def back(t): t=max(0,min(1,t)); c=1.70158; return 1+(c+1)*(t-1)**3+c*(t-1)**2
def io(t,tin,tout,d):  # alpha in/out
    return min(ease(t/tin),ease((d-t)/tout))
def tw(d,txt,f): b=d.textbbox((0,0),txt,font=f); return b[2]-b[0],b[3]-b[1]
def rr(d,box,r,fill): d.rounded_rectangle(box,r,fill=fill)
def comp(layer,alpha): 
    if alpha>=.999: return layer
    a=layer.getchannel('A').point(lambda v:int(v*alpha)); layer.putalpha(a); return layer

def frames(kind,p,dur,W,H,out):
    shutil.rmtree(out,ignore_errors=True); os.makedirs(out)
    n=int(dur*FPS)
    for i in range(n):
        t=i/FPS; im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
        globals()['_'+kind](im,d,t,dur,W,H,p)
        im.save(f"{out}/f_{i:04d}.png")
    return n

def _word(im,d,t,dur,W,H,p):
    a=io(t,.4,.4,dur); s=.85+.15*back(t/.6); f=font(H*.085*s,"ExtraBold" if False else "Bold")
    w,h=tw(d,p['text'],f); x=(W-w)/2; y=H*.42-h/2+(1-ease(t/.5))*30
    L=Image.new('RGBA',(W,H),(0,0,0,0)); dl=ImageDraw.Draw(L)
    pad=H*.035; rr(dl,(x-pad*1.6,y-pad*.9,x+w+pad*1.6,y+h+pad*1.5),H*.03,GREEN+(215,))
    dl.rectangle((x-pad*1.6,y+h+pad*1.5-6,x-pad*1.6+(w+pad*3.2)*ease(t/.9),y+h+pad*1.5),fill=AMBER+(255,))
    dl.text((x,y-h*.2),p['text'],font=f,fill=CREAM+(255,))
    im.alpha_composite(comp(L,a))

def _lower(im,d,t,dur,W,H,p):
    L=Image.new('RGBA',(W,H),(0,0,0,0)); dl=ImageDraw.Draw(L)
    f1=font(H*.045); f2=font(H*.028,"Regular"); w1,_=tw(dl,p['title'],f1); w2,_=tw(dl,p['sub'],f2)
    bw=max(w1,w2)+H*.09; x0=H*.06; y0=H*.76; bh=H*.13
    off=(1-ease(t/.55))*(bw+x0) + (1-ease((dur-t)/.45))*(bw+x0)
    x=x0-off
    rr(dl,(x,y0,x+bw,y0+bh),H*.018,GREEN+(235,)); dl.rectangle((x,y0+H*.012,x+H*.008,y0+bh-H*.012),fill=AMBER+(255,))
    dl.text((x+H*.035,y0+H*.018),p['title'],font=f1,fill=CREAM+(255,)); dl.text((x+H*.035,y0+H*.078),p['sub'],font=f2,fill=(210,220,200,255))
    im.alpha_composite(L)

def _list(im,d,t,dur,W,H,p,check):
    items=p['items']; step=min(1.6,(dur-2.5)/max(1,len(items))); L=Image.new('RGBA',(W,H),(0,0,0,0)); dl=ImageDraw.Draw(L)
    f=font(H*.04); rh=H*.082; x0=W*.06; y0=H*.14
    for k,it in enumerate(items):
        tk=t-.4-k*step
        if tk<0: continue
        e=back(tk/.45); a=ease(tk/.3)
        w,_=tw(dl,it,f); bw=w+H*.14
        x=x0+(1-ease(tk/.45))*-120; y=y0+k*rh*1.2
        lay=Image.new('RGBA',(W,H),(0,0,0,0)); dd=ImageDraw.Draw(lay)
        rr(dd,(x,y,x+bw,y+rh),rh/2,GREEN+(225,))
        cx,cy=x+rh/2,y+rh/2; r=rh*.3*e
        dd.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(LEAF if check else AMBER)+(255,))
        if check and tk>.2:
            q=ease((tk-.2)/.25); pts=[(cx-r*.5,cy),(cx-r*.1,cy+r*.45),(cx+r*.55,cy-r*.4)]
            seg=pts[:2] if q<.5 else pts; dd.line(seg,fill=DARK+(255,),width=int(H*.006))
        dd.text((x+rh*.95,y+rh*.5-H*.027),it,font=f,fill=CREAM+(255,))
        L.alpha_composite(comp(lay,a))
    im.alpha_composite(comp(L,io(t,.01,.5,dur)))

def _checklist(im,d,t,dur,W,H,p): _list(im,d,t,dur,W,H,p,True)
def _chips(im,d,t,dur,W,H,p): _list(im,d,t,dur,W,H,p,False)

def _network(im,d,t,dur,W,H,p):
    """Îles de nature isolées -> corridors écologiques qui les relient, avec des animaux qui circulent."""
    ph=p['phase']; L=Image.new('RGBA',(W,H),(0,0,0,0)); dl=ImageDraw.Draw(L)
    cw,ch=W*.40,H*.62; cx0,cy0=W*.56,H*.17
    rr(dl,(cx0,cy0,cx0+cw,cy0+ch),H*.03,(14,28,20,205))
    nodes=[(.2,.25),(.75,.2),(.5,.5),(.18,.75),(.8,.72)]; P=[(cx0+cw*a,cy0+ch*b) for a,b in nodes]
    roads=[(0,1),(1,4),(4,3),(3,0),(2,0),(2,1),(2,3),(2,4)]
    for a,b in roads: dl.line((P[a],P[b]),fill=(95,95,95,255),width=int(H*.016))
    for a,b in roads: dl.line((P[a],P[b]),fill=(200,200,120,160),width=int(H*.002))
    frac=ease((t-1.0)/3.0) if ph=="corridors" else 0
    if ph=="corridors":
        for k,(a,b) in enumerate(roads):
            q=ease((t-1.0-k*.35)/1.2)
            if q>0:
                x=P[a][0]+(P[b][0]-P[a][0])*q; y=P[a][1]+(P[b][1]-P[a][1])*q
                dl.line((P[a],(x,y)),fill=LEAF+(255,),width=int(H*.012))
    for k,(x,y) in enumerate(P):
        r=H*.055; pulse=1+.04*math.sin(t*3+k)
        dl.ellipse((x-r*pulse,y-r*pulse,x+r*pulse,y+r*pulse),fill=(60,130,50,255),outline=LEAF+(255,),width=int(H*.005))
        dl.ellipse((x-r*.35,y-r*.35,x+r*.35,y+r*.35),fill=(150,210,70,255))
    if ph=="fragmentation":
        for a,b in roads:
            mx,my=(P[a][0]+P[b][0])/2,(P[a][1]+P[b][1])/2; s=H*.016*ease((t-1.5)/.5)
            dl.line((mx-s,my-s,mx+s,my+s),fill=RED+(255,),width=int(H*.007)); dl.line((mx-s,my+s,mx+s,my-s),fill=RED+(255,),width=int(H*.007))
        lab="Habitat fragmentation"; col=RED
    else:
        random.seed(3)
        for k,(a,b) in enumerate(roads):
            if t>1.5+k*.35:
                u=((t*.35+k*.37)%1.0); x=P[a][0]+(P[b][0]-P[a][0])*u; y=P[a][1]+(P[b][1]-P[a][1])*u; r=H*.011
                dl.ellipse((x-r,y-r,x+r,y+r),fill=AMBER+(255,))
        lab="Ecological corridors"; col=LEAF
    f=font(H*.032); w,_=tw(dl,lab,f); dl.text((cx0+(cw-w)/2,cy0+ch-H*.06),lab,font=f,fill=col+(255,))
    off=(1-ease(t/.6))*60
    L=L.transform(L.size,Image.AFFINE,(1,0,-off,0,1,0))
    im.alpha_composite(comp(L,io(t,.5,.5,dur)))

# ---------- cartes plein écran ----------
def title_card(W,H,t,dur,title,sub,author):
    im=Image.new('RGBA',(W,H),GREEN+(255,)); d=ImageDraw.Draw(im)
    random.seed(5)
    for k in range(40):   # lucioles
        bx,by=random.random()*W,random.random()*H; ph=random.random()*6
        x=bx+math.sin(t*.7+ph)*40; y=by+math.cos(t*.5+ph)*30-t*8%H*0; r=3+random.random()*4; a=int(120+100*math.sin(t*2+ph))
        d.ellipse((x-r,y-r,x+r,y+r),fill=(AMBER[0],AMBER[1],AMBER[2],max(30,a)))
    a=ease(t/1.0)*min(1,(dur-t)/.6)
    L=Image.new('RGBA',(W,H),(0,0,0,0)); dl=ImageDraw.Draw(L)
    f1=font(H*.09); w,h=tw(dl,title,f1)
    # retour à la ligne auto
    words=title.split(); lines=[];cur=""
    for wd in words:
        if tw(dl,cur+" "+wd,f1)[0]>W*.8 and cur: lines.append(cur);cur=wd
        else: cur=(cur+" "+wd).strip()
    lines.append(cur); y=H*.36-len(lines)*H*.05
    for ln in lines:
        w,_=tw(dl,ln,f1); dl.text(((W-w)/2,y+(1-ease(t/1.2))*30),ln,font=f1,fill=CREAM+(255,)); y+=H*.105
    bar=ease((t-.6)/1.0); dl.rectangle((W/2-W*.12*bar,y+H*.02,W/2+W*.12*bar,y+H*.028),fill=AMBER+(255,))
    f2=font(H*.04,"Medium"); w,_=tw(dl,sub,f2); dl.text(((W-w)/2,y+H*.06),sub,font=f2,fill=(210,225,200,255))
    f3=font(H*.03,"Regular"); s="by "+author; w,_=tw(dl,s,f3); dl.text(((W-w)/2,y+H*.13),s,font=f3,fill=(170,190,165,255))
    im.alpha_composite(comp(L,a)); return im.convert('RGB')

def outro_card(W,H,t,dur,sources,author):
    im=Image.new('RGBA',(W,H),GREEN+(255,)); d=ImageDraw.Draw(im)
    a=ease(t/.8)*min(1,(dur-t)/.8); L=Image.new('RGBA',(W,H),(0,0,0,0)); dl=ImageDraw.Draw(L)
    f1=font(H*.065); s="Thanks for listening"; w,_=tw(dl,s,f1); dl.text(((W-w)/2,H*.12),s,font=f1,fill=CREAM+(255,))
    f2=font(H*.034,"SemiBold"); dl.text((W*.08,H*.34),"Sources",font=f2,fill=AMBER+(255,))
    f3=font(H*.027,"Regular"); y=H*.41
    for src in sources:
        words=src.split();cur="";
        for wd in words:
            if tw(dl,cur+" "+wd,f3)[0]>W*.84 and cur: dl.text((W*.08,y),cur,font=f3,fill=CREAM+(255,));y+=H*.042;cur=wd
            else: cur=(cur+" "+wd).strip()
        dl.text((W*.08,y),cur,font=f3,fill=CREAM+(255,)); y+=H*.065
    f4=font(H*.03,"Regular"); s=f"Written, narrated and edited by {author}. Music: original lo-fi loop. Footage: see credits."
    dl.text((W*.08,H*.9),s,font=f4,fill=(170,190,165,255))
    im.alpha_composite(comp(L,a)); return im.convert('RGB')
