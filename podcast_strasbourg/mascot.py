"""Mascotte : un petit hérisson animé (dessin vectoriel Pillow, supersampling, contour autocollant)."""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageFont
SPINE=(122,82,48); SPINE_D=(74,47,26); SPINE_L=(201,154,107); SKIN=(247,208,168); SKIN_D=(226,170,126); INK=(20,24,22); BLUSH=(255,120,130)
def ease(t): t=max(0,min(1,t)); return 1-(1-t)**3

def hedgehog(S,t,mood="idle",gesture="none",walk=0.0,flip=False,ss=2,sticker=True):
    """Retourne une image RGBA SxS. mood: idle|happy|surprised|sad|sleepy|think. gesture: none|wave|point|cheer."""
    N=S*ss; im=Image.new('RGBA',(N,N),(0,0,0,0)); d=ImageDraw.Draw(im)
    P=lambda x,y:(x*N,y*N); R=lambda r:r*N
    bob=math.sin(t*3.2)*.010; jump=0
    if mood=="happy" or gesture=="cheer": jump=abs(math.sin(t*5.5))*.07
    if mood=="sad": bob=0.02+math.sin(t*1.6)*.004
    if mood=="surprised": bob=-.025*math.exp(-((t*2)%3.14)*2)
    oy=bob-jump; wb=math.sin(walk*2*math.pi)*.012 if walk else 0
    cx,cy=.44,.60+oy
    # pattes
    for k,fx in enumerate((.36,.58)):
        ph=math.sin(walk*2*math.pi+k*math.pi)*.03 if walk else 0
        d.ellipse((*P(fx-.06+ph,.84+jump*0-.0+ (0 if not jump else 0)),*P(fx+.06+ph,.92)),fill=SKIN_D)
    # piques derrière (cercle de triangles)
    droop=.25 if mood=="sad" else 0
    for i in range(34):
        a=math.radians(165+i*(210/33)+droop*40*(1 if i>17 else -1)*0)   # arc supérieur+arrière
        wob=math.sin(t*4+i*1.3)*.008
        ex,ey=cx+math.cos(a)*.30,cy+math.sin(a)*.25
        L=.115+.02*math.sin(i*2.1)+wob; 
        a1,a2=a-.12,a+.12; tip=(cx+math.cos(a)*(.30+L),cy+math.sin(a)*(.25+L)+droop*.05)
        b1=(cx+math.cos(a1)*.28,cy+math.sin(a1)*.23); b2=(cx+math.cos(a2)*.28,cy+math.sin(a2)*.23)
        d.polygon([P(*b1),P(*tip),P(*b2)],fill=SPINE_D if i%2 else SPINE)
    # corps
    d.ellipse((*P(cx-.30,cy-.25),*P(cx+.30,cy+.25)),fill=SPINE)
    d.ellipse((*P(cx-.14,cy+.00),*P(cx+.34,cy+.26)),fill=SKIN)          # ventre
    # tête
    hx,hy=.70,.64+oy
    d.ellipse((*P(hx-.17,hy-.14),*P(hx+.17,hy+.14)),fill=SKIN)
    d.ellipse((*P(hx+.07,hy-.03),*P(hx+.25,hy+.10)),fill=SKIN)          # museau
    d.ellipse((*P(hx+.215,hy-.01),*P(hx+.27,hy+.04)),fill=INK)           # nez
    d.ellipse((*P(hx-.10,hy-.20),*P(hx-.01,hy-.08)),fill=SKIN_D)        # oreille
    # joue
    d.ellipse((*P(hx-.01,hy+.03),*P(hx+.08,hy+.09)),fill=BLUSH+(170,))
    # oeil
    ex,ey=hx+.08,hy-.06
    blink=(t%3.6)<.13
    if mood=="sleepy" or blink or mood=="happy" and False:
        d.arc((*P(ex-.035,ey-.02),*P(ex+.035,ey+.03)),200,340,fill=INK,width=int(R(.012)))
    elif mood=="happy":
        d.arc((*P(ex-.04,ey-.01),*P(ex+.04,ey+.06)),195,345,fill=INK,width=int(R(.014)))
    else:
        r=.034 if mood!="surprised" else .048
        d.ellipse((*P(ex-r,ey-r),*P(ex+r,ey+r)),fill=INK); d.ellipse((*P(ex-r*.1,ey-r*.65),*P(ex+r*.55,ey-r*.0)),fill=(255,255,255))
        if mood=="sad": d.line((P(ex-.05,ey-.075),P(ex+.04,ey-.055)),fill=INK,width=int(R(.012)))
        if mood=="think": d.line((P(ex-.04,ey-.07),P(ex+.05,ey-.09)),fill=INK,width=int(R(.012)))
    # bouche
    mx,my=hx+.13,hy+.065
    if mood=="happy": d.arc((*P(mx-.045,my-.04),*P(mx+.03,my+.035)),20,160,fill=INK,width=int(R(.011)))
    elif mood=="surprised": d.ellipse((*P(mx-.015,my-.005),*P(mx+.018,my+.04)),fill=INK)
    elif mood=="sad": d.arc((*P(mx-.04,my),*P(mx+.03,my+.05)),200,340,fill=INK,width=int(R(.011)))
    else: d.arc((*P(mx-.035,my-.03),*P(mx+.025,my+.025)),30,150,fill=INK,width=int(R(.009)))
    # bras
    sx,sy=hx-.06,hy+.13
    if gesture=="wave": ang=-60+math.sin(t*9)*28
    elif gesture=="point": ang=-15+math.sin(t*4)*4
    elif gesture=="cheer": ang=-80+math.sin(t*10)*15
    else: ang=70+math.sin(t*3)*4
    LL=.10 if gesture=='none' else .22
    ax=sx+math.cos(math.radians(ang))*LL; ay=sy+math.sin(math.radians(ang))*LL
    d.line((P(sx,sy),P(ax,ay)),fill=SKIN,width=int(R(.05))); d.ellipse((*P(ax-.035,ay-.035),*P(ax+.035,ay+.035)),fill=SKIN)
    if mood=="sleepy":
        f=ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf",int(R(.1)))
        for k in range(3):
            q=(t*.5+k*.33)%1; d.text(P(hx+.1+q*.1,hy-.25-q*.2),"z",font=f,fill=(255,255,255,int(255*(1-q))))
    if mood=="think":
        for k,r in enumerate((.012,.02,.03)): d.ellipse((*P(hx+.12+k*.05,hy-.28-k*.05),*P(hx+.12+k*.05+r*2,hy-.28-k*.05+r*2)),fill=(255,255,255,235))
    if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    if sticker:
        m=im.getchannel('A').filter(ImageFilter.MaxFilter(2*ss*5+1)).filter(ImageFilter.GaussianBlur(ss*.6))
        out=Image.new('RGBA',im.size,(255,255,255,0)); out.paste((255,255,255,255),mask=m); sh=Image.new('RGBA',im.size,(0,0,0,0)); 
        out.alpha_composite(im); im=out
    return im.resize((S,S),Image.LANCZOS)
if __name__=="__main__":
    sheet=Image.new('RGBA',(5*300,300),(40,90,70,255))
    for i,(m,g) in enumerate([("idle","none"),("happy","cheer"),("surprised","none"),("sad","none"),("think","point")]):
        sheet.alpha_composite(hedgehog(300,.4+i*.1,m,g),(i*300,0))
    sheet.save("/tmp/claude-0/s/984350263150/scratchpad/mascot.png")
