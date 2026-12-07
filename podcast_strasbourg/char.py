"""Personnage cartoon (naturaliste en sweat noir). Formes rondes, contour encre + autocollant blanc, supersampling."""
import math
from PIL import Image, ImageDraw, ImageFilter
CW,CH=760,1000
SKIN=(247,208,178); SKIN_D=(226,176,144); HAIR=(124,82,56); HAIR_D=(90,58,40)
HOOD=(58,58,68); HOOD_D=(40,40,50); HOOD_L=(84,84,96); PANTS=(70,78,104); SHOE=(255,250,240); SOLE=(214,206,190)
INK=(40,40,48); BINO=(160,172,184); STRAP=(238,232,218); BLUSH=(255,160,160); MOUTH=(150,60,76)
POSES={ # (haut, avant-bras) en degrés, 0=droite, 90=bas ; L=bras côté écran gauche
 "hold":  dict(L=(100,95),  R=(40,-70)),
 "point": dict(L=(100,95),  R=(-6,-6)),
 "wave":  dict(L=(100,95),  R=(-40,-105)),
 "cheer": dict(L=(-140,-100),R=(-40,-80)),
 "binoc": dict(L=(-75,-130),R=(-105,-50), binoc=True),
}
from PIL import ImageChops
def ImageChops_sub(x,y): return ImageChops.subtract(x,y)
KRAFT=(206,166,120)
def lerp(a,b,k): return a+(b-a)*k
def pose_params(pf,pt,k):
    a,b=POSES[pf],POSES[pt]
    return {s:(lerp(a[s][0],b[s][0],k),lerp(a[s][1],b[s][1],k)) for s in ("L","R")}, (b if k>.5 else a)
def limb(d,p0,a1,l1,a2,l2,w,col,cuff):
    x1=p0[0]+l1*math.cos(math.radians(a1)); y1=p0[1]+l1*math.sin(math.radians(a1))
    x2=x1+l2*math.cos(math.radians(a2)); y2=y1+l2*math.sin(math.radians(a2))
    d.line((p0,(x1,y1)),fill=col,width=int(w)); d.line(((x1,y1),(x2,y2)),fill=col,width=int(w))
    for (x,y) in (p0,(x1,y1),(x2,y2)): d.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=col)
    ux,uy=(x2-x1)/l2,(y2-y1)/l2; cx_,cy_=x2-ux*w*.1,y2-uy*w*.1      # poignet côtelé + main
    d.ellipse((cx_-w*.5,cy_-w*.5,cx_+w*.5,cy_+w*.5),fill=cuff)
    hx,hy=x2+ux*w*.55,y2+uy*w*.55; d.ellipse((hx-w*.56,hy-w*.56,hx+w*.56,hy+w*.56),fill=SKIN)
    return (hx,hy)
def scientist(Hout,t,mouth=0.0,pose="hold",pose_from=None,pk=1.0,walk=0.0,flip=False,ss=2,sticker=True):
    """RGBA de hauteur Hout. mouth 0..1, walk 0..1 (0=immobile). Mouvements volontairement discrets."""
    pf=pose_from or pose; arms,pp=pose_params(pf,pose,pk)
    N=ss; im=Image.new('RGBA',(CW*N,CH*N),(0,0,0,0)); d=ImageDraw.Draw(im,'RGBA')
    S=lambda v:v*N; P=lambda x,y:(x*N,y*N)
    moving=walk>0; bob=(abs(math.sin(walk*2*math.pi))*-8) if moving else math.sin(t*2.0)*1.5
    cx=300; mo=max(0,min(1,mouth))
    # jambes + baskets
    for k,sx in enumerate((-46,46)):
        ph=math.sin(walk*2*math.pi+k*math.pi)*(30 if moving else 0); x0=cx+sx+ph*.5
        d.rounded_rectangle((S(x0-34),S(700+bob),S(x0+34),S(905)),S(30),fill=PANTS)
        d.rounded_rectangle((S(x0-56),S(880),S(x0+58),S(960)),S(36),fill=SHOE); d.rounded_rectangle((S(x0-56),S(938),S(x0+58),S(962)),S(12),fill=SOLE)
    sy=470+bob
    # bras arrière
    L=limb(d,P(176,sy+10),arms["L"][0],96,arms["L"][1],86,S(70),HOOD,HOOD_D)
    # capuche derrière
    d.ellipse((S(cx-120),S(sy-60),S(cx+120),S(sy+60)),fill=HOOD_D)
    # sweat (large, arrondi) + bas côtelé
    d.rounded_rectangle((S(cx-150),S(sy-30),S(cx+150),S(740+bob)),S(70),fill=HOOD)
    d.rounded_rectangle((S(cx-146),S(706+bob),S(cx+146),S(748+bob)),S(22),fill=HOOD_D)
    d.polygon([P(cx-96,610+bob),P(cx+96,610+bob),P(cx+120,704+bob),P(cx-120,704+bob)],fill=HOOD_L)         # poche kangourou
    d.line((P(cx-100,616+bob),P(cx-72,704+bob)),fill=HOOD_D,width=S(5)); d.line((P(cx+100,616+bob),P(cx+72,704+bob)),fill=HOOD_D,width=S(5))
    for ex in (-26,26): d.line((P(cx+ex,sy+14),P(cx+ex*1.1,sy+130)),fill=STRAP,width=S(7)); d.ellipse((S(cx+ex*1.1-8),S(sy+126),S(cx+ex*1.1+8),S(sy+146)),fill=STRAP)  # cordons
    # jumelles autour du cou
    if not pp.get("binoc"):
        d.line((P(cx-62,sy-10),P(cx-34,sy+150)),fill=STRAP,width=S(6)); d.line((P(cx+62,sy-10),P(cx+34,sy+150)),fill=STRAP,width=S(6))
        for bx in (-46,10): d.rounded_rectangle((S(cx+bx),S(sy+140),S(cx+bx+36),S(sy+206)),S(14),fill=BINO)
        d.rectangle((S(cx-14),S(sy+158),S(cx+14),S(sy+180)),fill=BINO)
    # tête (grosse, cartoon)
    hy=300+bob-mo*3
    d.ellipse((S(cx-128),S(hy+94),S(cx+128),S(hy+170)),fill=HOOD)              # col / capuche autour du cou
    d.ellipse((S(cx-156),S(hy-132),S(cx+156),S(hy+128)),fill=SKIN)
    d.ellipse((S(cx-172),S(hy-10),S(cx-140),S(hy+54)),fill=SKIN); d.ellipse((S(cx+140),S(hy-10),S(cx+172),S(hy+54)),fill=SKIN)   # oreilles
    d.ellipse((S(cx-166),S(hy+30),S(cx-148),S(hy+48)),fill=(255,255,255))                                              # boucle d'oreille
    # cheveux : côtés dégradés + grosses boucles
    d.pieslice((S(cx-152),S(hy-134),S(cx+152),S(hy+40)),180,360,fill=HAIR_D)
    for (hx,hyy,r) in [(-96,-92,52),(-44,-132,58),(14,-142,62),(76,-118,56),(116,-70,44),(-124,-60,38),(0,-100,50),(60,-90,42),(-60,-96,42)]:
        d.ellipse((S(cx+hx-r),S(hy+hyy-r),S(cx+hx+r),S(hy+hyy+r)),fill=HAIR)
    for (hx,hyy,r) in [(-60,-132,16),(20,-148,18),(86,-112,15),(-104,-88,14),(30,-100,13)]: d.ellipse((S(cx+hx-r),S(hy+hyy-r),S(cx+hx+r),S(hy+hyy+r)),fill=HAIR_D)
    ey=hy+10; blink=(t%4.2)<.12
    if pp.get("binoc"):
        for ex in (-52,52): d.ellipse((S(cx+ex-52),S(ey-52),S(cx+ex+52),S(ey+52)),fill=BINO); d.ellipse((S(cx+ex-32),S(ey-32),S(cx+ex+32),S(ey+32)),fill=(150,205,235))
        d.rectangle((S(cx-18),S(ey-16),S(cx+18),S(ey+14)),fill=BINO)
    else:
        for ex in (-52,52):
            if blink: d.line((P(cx+ex-18,ey+6),P(cx+ex+18,ey+6)),fill=INK,width=S(7))
            else:
                d.ellipse((S(cx+ex-22),S(ey-30),S(cx+ex+22),S(ey+32)),fill=INK); d.ellipse((S(cx+ex-4),S(ey-20),S(cx+ex+12),S(ey-4)),fill=(255,255,255))
        d.arc((S(cx-84),S(ey-74),S(cx-22),S(ey-40)),200,335,fill=HAIR_D,width=S(12)); d.arc((S(cx+22),S(ey-74),S(cx+84),S(ey-40)),200,335,fill=HAIR_D,width=S(12))
    d.ellipse((S(cx-9),S(ey+30),S(cx+13),S(ey+52)),fill=SKIN_D)
    d.ellipse((S(cx-104),S(ey+46),S(cx-62),S(ey+72)),fill=BLUSH+(130,)); d.ellipse((S(cx+62),S(ey+46),S(cx+104),S(ey+72)),fill=BLUSH+(130,))
    my=hy+82
    d.polygon([P(cx-34,my+22),P(cx+34,my+22),P(cx+22,my+54),P(cx,my+64),P(cx-22,my+54)],fill=HAIR_D)   # barbiche
    if mo<.08: d.arc((S(cx-38),S(my-22),S(cx+38),S(my+14)),15,165,fill=INK,width=S(7))
    else:
        d.ellipse((S(cx-36),S(my-8),S(cx+36),S(my-8+12+mo*38)),fill=MOUTH); d.chord((S(cx-36),S(my-8),S(cx+36),S(my+18)),180,360,fill=(255,255,255))
    # bras avant
    R=limb(d,P(424,sy+10),arms["R"][0],96,arms["R"][1],86,S(70),HOOD,HOOD_D)
    if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    import numpy as np
    a=im.getchannel('A'); sz=im.size
    # grain carton sur les aplats
    rng=np.random.RandomState(7); g=rng.normal(0,1,(sz[1]//4+1,sz[0]//4+1)); g=np.kron(g,np.ones((4,4)))[:sz[1],:sz[0]]
    arr=np.asarray(im).astype(np.float32); arr[...,:3]*=(1+0.035*g)[...,None]; arr[...,:3]=np.clip(arr[...,:3],0,255)
    body=Image.fromarray(arr.astype(np.uint8),'RGBA')
    # tranche de carton kraft autour de la découpe + bord plus sombre
    m1=a.filter(ImageFilter.MaxFilter(2*N*9+1)); m2=a.filter(ImageFilter.MaxFilter(2*N*11+1))
    kr=np.array(KRAFT,np.float32)[None,None,:]*(1+0.05*g)[...,None]
    edge=Image.fromarray(np.dstack([np.clip(kr,0,255).repeat(1,0)[:sz[1],:sz[0]] if False else np.clip(np.broadcast_to(kr,(sz[1],sz[0],3)),0,255),np.full((sz[1],sz[0]),255)]).astype(np.uint8),'RGBA')
    out=Image.new('RGBA',sz,(0,0,0,0))
    sh=m2.filter(ImageFilter.GaussianBlur(N*6)).point(lambda v:int(v*.38)); shadow=Image.new('RGBA',sz,(0,0,0,0)); shadow.paste((20,16,30,255),mask=sh)
    out.alpha_composite(shadow,(int(N*8),int(N*12)))
    out.paste(edge,mask=m2); dark=Image.new('RGBA',sz,(150,110,74,255)); out.paste(dark,mask=m2.point(lambda v:v) if False else ImageChops_sub(m2,m1))
    out.alpha_composite(body)
    # fine ligne de pliure claire sur le bord de la découpe
    hi=ImageChops_sub(a.filter(ImageFilter.MaxFilter(2*N*1+1)),a.filter(ImageFilter.MinFilter(2*N*1+1)))
    light=Image.new('RGBA',sz,(255,255,255,70)); out.paste(light,mask=hi)
    return out.resize((int(Hout*CW/CH),int(Hout)),Image.LANCZOS)
if __name__=="__main__":
    S="/tmp/claude-0/s/984350263150/scratchpad/"
    sh=Image.new('RGBA',(6*300,520),(214,198,245,255))
    for i,(p,m,wk) in enumerate([("hold",0.0,0),("point",.8,0),("wave",.4,0),("cheer",.9,0),("binoc",0.2,0),("hold",.6,.3)]):
        c=scientist(500,.7+i*.2,m,p,walk=wk,flip=(i==5)); sh.alpha_composite(c,(i*300+10,10))
    sh.save(S+"char.png")
