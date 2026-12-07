"""Personnage : un naturaliste (blouse blanche, jumelles, carnet). Dessin vectoriel plat, supersampling, contour autocollant."""
import math
from PIL import Image, ImageDraw, ImageFilter
CW,CH=760,1000   # canvas de dessin (unités)
SKIN=(244,206,176); SKIN_D=(222,176,144); HAIR=(122,80,54); HAIR_D=(88,56,38)
COAT=(52,52,60); COAT_S=(36,36,44); SHIRT=(36,36,44); PANTS=(44,46,56); SHOE=(255,250,240)
INK=(52,60,64); GLASS=(205,232,250); BINO=(150,162,172); WOOD=(214,170,120); PAPER=(255,251,238); BLUSH=(255,170,170)
POSES={ # angles (deg, 0=droite, 90=bas) : (haut, avant-bras) pour bras gauche (écran) / droit
 "hold":  dict(L=(105,95),  R=(25,-72),  clip=False),
 "point": dict(L=(110,100), R=(-8,-8),   clip=False),
 "wave":  dict(L=(110,100), R=(-35,-100),clip=False),
 "cheer": dict(L=(-140,-95),R=(-40,-85), clip=False),
 "binoc": dict(L=(-70,-125),R=(-110,-55),clip=False, binoc=True),
}
def lerp(a,b,k): return a+(b-a)*k
def pose_params(pose_from,pose_to,k):
    a,b=POSES[pose_from],POSES[pose_to]
    return {s:(lerp(a[s][0],b[s][0],k),lerp(a[s][1],b[s][1],k)) for s in ("L","R")}, (b if k>.5 else a)
def limb(d,p0,a1,l1,a2,l2,w,col,hand=None):
    x1=p0[0]+l1*math.cos(math.radians(a1)); y1=p0[1]+l1*math.sin(math.radians(a1))
    x2=x1+l2*math.cos(math.radians(a2)); y2=y1+l2*math.sin(math.radians(a2))
    d.line((p0,(x1,y1)),fill=col,width=w); d.line(((x1,y1),(x2,y2)),fill=col,width=w)
    for (x,y) in (p0,(x1,y1)): d.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=col)
    d.ellipse((x2-w*.62,y2-w*.62,x2+w*.62,y2+w*.62),fill=SKIN)   # main
    return (x2,y2)
def scientist(Hout,t,mouth=0.0,pose="hold",pose_from=None,pk=1.0,walk=0.0,flip=False,ss=2,sticker=True):
    """Retourne une image RGBA de hauteur Hout. mouth 0..1 (ouverture), walk 0..1 phase de marche (0=immobile)."""
    pf=pose_from or pose; arms,pp=pose_params(pf,pose,pk)
    N=ss; im=Image.new('RGBA',(CW*N,CH*N),(0,0,0,0)); d=ImageDraw.Draw(im,'RGBA')
    S=lambda v:v*N; P=lambda x,y:(x*N,y*N)
    moving=walk>0
    bob=(abs(math.sin(walk*2*math.pi))*-14) if moving else math.sin(t*3.0)*4
    head_dy=-mouth*5
    cx=300
    # jambes
    for k,sx in enumerate((-34,34)):
        ph=math.sin(walk*2*math.pi+k*math.pi)*(46 if moving else 0)
        x0=cx+sx; y0=650+bob
        d.line((P(x0,y0),P(x0+ph*.5,950)),fill=PANTS,width=S(58))
        d.rounded_rectangle((S(x0+ph*.5-38),S(930),S(x0+ph*.5+50),S(985)),S(24),fill=SHOE)
    # bras arrière (gauche écran)
    sh_y=392+bob
    handL=limb(d,P(212,sh_y),*[arms["L"][0]],*[118],*[arms["L"][1]],*[108],*[S(50)],COAT)
    # manteau
    d.polygon([P(205,sh_y-18),P(395,sh_y-18),P(440,700+bob),P(160,700+bob)],fill=COAT)
    d.polygon([P(205,sh_y-18),P(255,sh_y-18),P(232,700+bob),P(160,700+bob)],fill=COAT_S)
    d.polygon([P(268,sh_y-18),P(332,sh_y-18),P(318,690+bob),P(282,690+bob)],fill=SHIRT)   # chemise
    d.polygon([P(268,sh_y-18),P(300,sh_y+34),P(252,sh_y+6)],fill=COAT); d.polygon([P(332,sh_y-18),P(300,sh_y+34),P(348,sh_y+6)],fill=COAT)  # col
    d.line((P(300,sh_y+34),P(300,700+bob)),fill=COAT_S,width=S(4))
    d.rounded_rectangle((S(372),S(560+bob),S(412),S(606+bob)),S(8),fill=COAT_S)     # poche
    if not pp.get("binoc"):   # jumelles sur la poitrine + lanière
        d.line((P(255,sh_y-10),P(268,sh_y+120)),fill=(236,232,220),width=S(6)); d.line((P(345,sh_y-10),P(332,sh_y+120)),fill=(236,232,220),width=S(6))
        d.rounded_rectangle((S(248),S(sh_y+112),S(292),S(sh_y+172)),S(16),fill=BINO); d.rounded_rectangle((S(308),S(sh_y+112),S(352),S(sh_y+172)),S(16),fill=BINO)
        d.rectangle((S(288),S(sh_y+128),S(312),S(sh_y+150)),fill=BINO)
    # tête
    hy=232+bob+head_dy
    d.ellipse((S(cx-112),S(hy+98),S(cx+112),S(hy+190)),fill=COAT_S)      # capuche
    d.rounded_rectangle((S(272),S(hy+70),S(328),S(hy+135)),S(16),fill=SKIN_D)                     # cou
    d.ellipse((S(cx-92),S(hy-92),S(cx+92),S(hy+96)),fill=SKIN)                                    # visage
    d.ellipse((S(cx-104),S(hy-8),S(cx-80),S(hy+30)),fill=SKIN); d.ellipse((S(cx+80),S(hy-8),S(cx+104),S(hy+30)),fill=SKIN)  # oreilles
    d.pieslice((S(cx-92),S(hy-100),S(cx+92),S(hy+30)),180,360,fill=HAIR_D)      # côtés dégradés
    for (hx,hyy,r) in [(-62,-92,34),(-24,-112,38),(22,-116,40),(62,-98,36),(84,-66,28),(-82,-62,26),(0,-94,34),(40,-80,28),(-44,-76,28)]:   # boucles du dessus
        d.ellipse((S(cx+hx-r),S(hy+hyy-r),S(cx+hx+r),S(hy+hyy+r)),fill=HAIR)
    for (hx,hyy,r) in [(-40,-96,12),(14,-112,13),(58,-84,11),(-70,-66,10)]: d.ellipse((S(cx+hx-r),S(hy+hyy-r),S(cx+hx+r),S(hy+hyy+r)),fill=HAIR_D)
    d.ellipse((S(cx-103),S(hy+6),S(cx-89),S(hy+20)),fill=(255,255,255))      # boucle d'oreille
    ey=hy+8; blink=(t%3.8)<.12
    if pp.get("binoc"):   # jumelles aux yeux
        for ex in (-40,40):
            d.ellipse((S(cx+ex-44),S(ey-44),S(cx+ex+44),S(ey+44)),fill=BINO); d.ellipse((S(cx+ex-26),S(ey-26),S(cx+ex+26),S(ey+26)),fill=(150,200,230))
        d.rectangle((S(cx-14),S(ey-14),S(cx+14),S(ey+12)),fill=BINO)
    else:
        for ex in (-34,34):
            if blink: d.line((P(cx+ex-12,ey+4),P(cx+ex+12,ey+4)),fill=INK,width=S(5))
            else: d.ellipse((S(cx+ex-11+4),S(ey-14),S(cx+ex+11+4),S(ey+16)),fill=INK)
        d.arc((S(cx-58),S(ey-48),S(cx-14),S(ey-26)),200,340,fill=HAIR_D,width=S(9)); d.arc((S(cx+14),S(ey-48),S(cx+58),S(ey-26)),200,340,fill=HAIR_D,width=S(9))
    d.ellipse((S(cx+12),S(ey+22),S(cx+34),S(ey+46)),fill=SKIN_D)                                 # nez
    d.ellipse((S(cx-62),S(ey+38),S(cx-30),S(ey+58)),fill=BLUSH+(120,)); d.ellipse((S(cx+34),S(ey+38),S(cx+66),S(ey+58)),fill=BLUSH+(120,))
    my=hy+68; mo=max(0,min(1,mouth))
    if mo<.08: d.arc((S(cx-28),S(my-18),S(cx+28),S(my+14)),20,160,fill=INK,width=S(6))
    else:
        d.ellipse((S(cx-26),S(my-6),S(cx+26),S(my-6+8+mo*34)),fill=(150,70,80)); d.chord((S(cx-26),S(my-6),S(cx+26),S(my-6+20)),180,360,fill=(255,255,255))
    d.polygon([P(cx-22,my+16),P(cx+22,my+16),P(cx+14,my+30),P(cx,my+36),P(cx-14,my+30)],fill=HAIR_D)   # barbiche
    d.arc((S(cx-26),S(my-20),S(cx+26),S(my+8)),20,160,fill=HAIR_D,width=S(5)) if mo<.08 else None
    # bras avant (droite écran)
    handR=limb(d,P(388,sh_y),*[arms["R"][0]],*[118],*[arms["R"][1]],*[108],*[S(50)],COAT)
    # carnet / planchette
    if pp.get("clip")is True:
        hx,hy2=handR; d.rounded_rectangle((S(hx-12),S(hy2-150),S(hx+130),S(hy2+34)),S(10),fill=WOOD)
        d.rounded_rectangle((S(hx-2),S(hy2-138),S(hx+118),S(hy2+22)),S(6),fill=PAPER)
        for i in range(5): d.line((P(hx+12,hy2-114+i*24),P(hx+104,hy2-114+i*24)),fill=(200,196,180),width=S(4))
        d.ellipse((S(hx-24),S(hy2-16),S(hx+16),S(hy2+24)),fill=SKIN)
    elif pp.get("clip")=="hip":
        hx,hy2=handL; d.rounded_rectangle((S(hx-26),S(hy2-76),S(hx+48),S(hy2+14)),S(8),fill=WOOD); d.rounded_rectangle((S(hx-18),S(hy2-68),S(hx+40),S(hy2+6)),S(5),fill=PAPER)
        d.ellipse((S(hx-16),S(hy2-16),S(hx+16),S(hy2+16)),fill=SKIN)
    if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    if sticker:
        m=im.getchannel('A').filter(ImageFilter.MaxFilter(2*N*7+1)).filter(ImageFilter.GaussianBlur(N*.8))
        out=Image.new('RGBA',im.size,(255,255,255,0)); out.paste((255,255,255,255),mask=m); out.alpha_composite(im); im=out
    h=int(Hout); w=int(Hout*CW/CH)
    return im.resize((w,h),Image.LANCZOS)
if __name__=="__main__":
    S="/tmp/claude-0/s/984350263150/scratchpad/"
    sh=Image.new('RGBA',(6*300,520),(214,198,245,255))
    for i,(p,m,wk) in enumerate([("hold",0.0,0),("point",.8,0),("wave",.4,0),("cheer",.9,0),("binoc",0.2,0),("hold",.6,.3)]):
        c=scientist(500,.7+i*.2,m,p,walk=wk,flip=(i==5)); sh.alpha_composite(c,(i*300+10,10))
    sh.save(S+"char.png")
