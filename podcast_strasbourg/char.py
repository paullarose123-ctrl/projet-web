"""Personnage marionnette en carton découpé : chaque pièce (jambes, bras, torse, tête, cheveux…) est une découpe
indépendante avec sa tranche kraft, son grain et son ombre portée. Formes anguleuses, visage minimal."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
CW,CH=760,1000
SKIN=(240,198,166); SKIN_D=(214,166,134); HAIR=(120,80,56); HAIR_D=(86,56,40)
HOOD=(62,62,72); HOOD_D=(44,44,54); HOOD_L=(88,88,100); PANTS=(74,82,108); SHOE=(246,242,232); SOLE=(206,198,182)
INK=(44,40,46); BINO=(150,162,174); STRAP=(236,230,214); MOUTH=(140,60,70); KRAFT=(204,164,118); KRAFT_D=(160,120,82)
POSES={
 "hold":  dict(L=(100,92),  R=(48,-62)),
 "point": dict(L=(100,92),  R=(-6,-6)),
 "wave":  dict(L=(100,92),  R=(-42,-106)),
 "cheer": dict(L=(-140,-100),R=(-40,-80)),
 "binoc": dict(L=(-75,-130),R=(-105,-50), binoc=True),
}
def lerp(a,b,k): return a+(b-a)*k
def pose_params(pf,pt,k):
    a,b=POSES[pf],POSES[pt]
    return {s:(lerp(a[s][0],b[s][0],k),lerp(a[s][1],b[s][1],k)) for s in ("L","R")}, (b if k>.5 else a)
_g=np.random.RandomState(7); _G=np.kron(_g.normal(0,1,(CH//3+1,CW//3+1)),np.ones((3,3)))[:CH,:CW]
class Stack:
    """Empile des pièces découpées : chacune reçoit ombre + tranche kraft + grain."""
    def __init__(s): s.out=Image.new('RGBA',(CW,CH),(0,0,0,0))
    def part(s,fn,edge=True):
        im=Image.new('RGBA',(CW,CH),(0,0,0,0)); fn(ImageDraw.Draw(im,'RGBA'))
        a=im.getchannel('A'); m=a.filter(ImageFilter.MaxFilter(15)) if edge else a
        sh=m.filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(v*.45)); shadow=Image.new('RGBA',(CW,CH),(0,0,0,0)); shadow.paste((24,18,30,255),mask=sh)
        s.out.alpha_composite(shadow,(5,7))
        if edge:
            kr=np.clip(np.array(KRAFT,np.float32)[None,None,:]*(1+.05*_G)[...,None],0,255); kr=np.broadcast_to(kr,(CH,CW,3))
            e=Image.fromarray(np.dstack([kr,np.full((CH,CW),255)]).astype(np.uint8),'RGBA'); s.out.paste(e,mask=m)
            rim=ImageChops.subtract(m,a.filter(ImageFilter.MaxFilter(7))); s.out.paste(Image.new('RGBA',(CW,CH),(*KRAFT_D,255)),mask=rim.point(lambda v:int(v*.55)))
        arr=np.asarray(im).astype(np.float32); arr[...,:3]=np.clip(arr[...,:3]*(1+.035*_G)[...,None],0,255)
        s.out.alpha_composite(Image.fromarray(arr.astype(np.uint8),'RGBA'))
def seg(d,p,ang,l,w,col):
    a=math.radians(ang); q=(p[0]+l*math.cos(a),p[1]+l*math.sin(a)); nx,ny=-math.sin(a)*w/2,math.cos(a)*w/2
    d.polygon([(p[0]+nx,p[1]+ny),(q[0]+nx,q[1]+ny),(q[0]-nx,q[1]-ny),(p[0]-nx,p[1]-ny)],fill=col); return q
def scientist(Hout,t,mouth=0.0,pose="hold",pose_from=None,pk=1.0,walk=0.0,flip=False,ss=1,sticker=True):
    pf=pose_from or pose; arms,pp=pose_params(pf,pose,pk); st=Stack()
    moving=walk>0; bob=(abs(math.sin(walk*2*math.pi))*-8) if moving else math.sin(t*2.0)*1.5
    cx=300; mo=max(0,min(1,mouth)); sy=400+bob; hy=215+bob-mo*2
    # jambes (rectangles) + chaussures (trapèzes)
    for k,sx in enumerate((-44,44)):
        ph=math.sin(walk*2*math.pi+k*math.pi)*(26 if moving else 0); x0=cx+sx+ph*.5
        st.part(lambda d,x0=x0:(d.rectangle((x0-33,690+bob,x0+33,905),fill=PANTS)))
        st.part(lambda d,x0=x0:(d.polygon([(x0-38,892),(x0+38,892),(x0+66,950),(x0-52,950)],fill=SHOE),d.rectangle((x0-52,942,x0+66,962),fill=SOLE)))
    # bras arrière (écran gauche): manche haut + manche bas + main, pièces séparées articulées
    def arm(shx,A,front):
        a1,a2=A; p=(shx,sy+22)
        q=[None]
        st.part(lambda d:q.__setitem__(0,seg(d,p,a1,100,64,HOOD)))
        r=[None]; st.part(lambda d:r.__setitem__(0,seg(d,q[0],a2,92,58,HOOD)))
        a=math.radians(a2); hx,hy2=r[0][0]+math.cos(a)*22,r[0][1]+math.sin(a)*22
        st.part(lambda d:(d.rectangle((r[0][0]-30*math.cos(a)-0,r[0][1]-30*math.sin(a)-0,r[0][0]+0,r[0][1]+0),fill=HOOD_D) if False else None, d.ellipse((hx-30,hy2-30,hx+30,hy2+30),fill=SKIN)))
        return hx,hy2
    arm(188,arms["L"],False)
    # capuche + torse (trapèze) + bas côtelé + poche
    def torso(d):
        d.polygon([(cx-84,sy-40),(cx+84,sy-40),(cx+112,sy+8),(cx-112,sy+8)],fill=HOOD_D)
        d.polygon([(cx-124,sy-8),(cx+124,sy-8),(cx+142,720+bob),(cx-142,720+bob)],fill=HOOD)
        d.rectangle((cx-142,694+bob,cx+142,738+bob),fill=HOOD_D)
        d.polygon([(cx-92,610+bob),(cx+92,610+bob),(cx+116,692+bob),(cx-116,692+bob)],fill=HOOD_L)
        d.line((cx-96,616+bob,cx-70,692+bob),fill=HOOD_D,width=4); d.line((cx+96,616+bob,cx+70,692+bob),fill=HOOD_D,width=4)
        for ex in (-24,24): d.rectangle((cx+ex-3,sy+6,cx+ex+3,sy+120),fill=STRAP); d.rectangle((cx+ex-7,sy+118,cx+ex+7,sy+140),fill=STRAP)
    st.part(torso)
    if not pp.get("binoc"):
        st.part(lambda d:(d.line((cx-58,sy-6,cx-34,sy+140),fill=STRAP,width=6),d.line((cx+58,sy-6,cx+34,sy+140),fill=STRAP,width=6),
                          d.polygon([(cx-52,sy+132),(cx-10,sy+132),(cx-14,sy+196),(cx-48,sy+196)],fill=BINO),d.polygon([(cx+10,sy+132),(cx+52,sy+132),(cx+48,sy+196),(cx+14,sy+196)],fill=BINO),
                          d.rectangle((cx-12,sy+150,cx+12,sy+172),fill=BINO)))
    # cou + tête carrée arrondie
    st.part(lambda d:(d.rectangle((cx-34,hy+88,cx+34,hy+150),fill=SKIN_D),d.polygon([(cx-104,hy+104),(cx+104,hy+104),(cx+84,hy+140),(cx-84,hy+140)],fill=HOOD)))
    def head(d):
        d.rounded_rectangle((cx-112,hy-120,cx+112,hy+112),70,fill=SKIN)
        d.polygon([(cx-112,hy-14),(cx-134,hy+6),(cx-134,hy+44),(cx-110,hy+40)],fill=SKIN); d.polygon([(cx+112,hy-14),(cx+134,hy+6),(cx+134,hy+44),(cx+110,hy+40)],fill=SKIN)
        d.ellipse((cx-129,hy+30,cx-117,hy+42),fill=(250,250,250))
    st.part(head)
    # cheveux : fade + boucles comme découpes en zigzag
    def hair(d):
        d.polygon([(cx-114,hy-8),(cx-104,hy-84),(cx-70,hy-118),(cx+70,hy-118),(cx+104,hy-84),(cx+114,hy-8),(cx+96,hy-40),(cx+60,hy-64),(cx-60,hy-64),(cx-96,hy-40)],fill=HAIR_D)
        for (x,y,r) in [(-86,-70,36),(-48,-104,40),(6,-118,42),(60,-104,40),(92,-68,34),(-20,-86,36),(40,-84,34),(-70,-40,26),(80,-36,24)]: d.ellipse((cx+x-r,hy+y-r,cx+x+r,hy+y+r),fill=HAIR)
        d.polygon([(cx-84,hy-40),(cx-40,hy-58),(cx+40,hy-58),(cx+84,hy-40),(cx+60,hy-62),(cx-60,hy-62)],fill=HAIR)
        for (x,y,r) in [(-56,-100,10),(8,-120,11),(66,-96,10),(-30,-76,8),(36,-74,8)]: d.ellipse((cx+x-r,hy+y-r,cx+x+r,hy+y+r),fill=HAIR_D)
    st.part(hair,edge=True)
    # visage (pièces papier collées, sans cartoon): petits yeux, sourcils, nez, barbiche, bouche
    ey=hy+8; blink=(t%4.2)<.12
    def face(d):
        if pp.get("binoc"):
            for ex in (-46,46): d.ellipse((cx+ex-44,ey-44,cx+ex+44,ey+44),fill=BINO); d.ellipse((cx+ex-26,ey-26,cx+ex+26,ey+26),fill=(150,205,235))
            d.rectangle((cx-16,ey-14,cx+16,ey+12),fill=BINO)
        else:
            for ex in (-42,42):
                if blink: d.line((cx+ex-13,ey+4,cx+ex+13,ey+4),fill=INK,width=5)
                else: d.ellipse((cx+ex-9,ey-10,cx+ex+9,ey+14),fill=INK)
            d.line((cx-62,ey-30,cx-24,ey-36),fill=HAIR_D,width=10); d.line((cx+24,ey-36,cx+62,ey-30),fill=HAIR_D,width=10)
        d.polygon([(cx-8,ey+22),(cx+10,ey+22),(cx+2,ey+42)],fill=SKIN_D)
        my=hy+76
        d.polygon([(cx-28,my+20),(cx+28,my+20),(cx+18,my+50),(cx,my+58),(cx-18,my+50)],fill=HAIR_D)
        if mo<.08: d.line((cx-26,my,cx+26,my),fill=INK,width=6)
        else: d.rectangle((cx-28,my-6,cx+28,my-6+10+mo*34),fill=MOUTH); d.rectangle((cx-28,my-6,cx+28,my+4),fill=(250,250,250))
    st.part(face,edge=False)
    arm(412,arms["R"],True)
    im=st.out
    if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    return im.resize((int(Hout*CW/CH),int(Hout)),Image.LANCZOS)
if __name__=="__main__":
    S="/tmp/claude-0/s/984350263150/scratchpad/"
    sh=Image.new('RGBA',(6*300,520),(214,198,245,255))
    for i,(p,m,wk) in enumerate([("hold",0.0,0),("point",.8,0),("wave",.4,0),("cheer",.9,0),("binoc",0.2,0),("hold",.6,.3)]):
        c=scientist(500,.7+i*.2,m,p,walk=wk,flip=(i==5)); sh.alpha_composite(c,(i*300+10,10))
    sh.save(S+"char.png")
