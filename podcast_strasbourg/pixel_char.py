"""Scientifique en pixel art (grille 40x64) : cheveux bouclés châtain clair, lunettes rondes, blouse blanche, jumelles, carnet."""
from PIL import Image, ImageDraw, ImageFilter
GW,GH=40,64
C=dict(hair=(214,170,112),hair_d=(178,134,84),skin=(250,214,184),skin_d=(226,180,150),coat=(250,250,252),coat_s=(206,212,226),shirt=(150,190,224),
       pants=(96,112,150),shoe=(110,78,60),bino=(86,94,108),bino_l=(140,150,166),glass=(190,226,250),frame=(52,56,70),book=(172,112,72),book_d=(130,82,52),page=(250,240,214),
       mouth=(150,60,70),teeth=(255,255,255),outline=(46,40,56),blush=(244,170,160))
def sprite(mouth=0,pose="hold",blink=False,step=0):
    im=Image.new("RGBA",(GW,GH),(0,0,0,0)); d=ImageDraw.Draw(im)
    R=lambda x0,y0,x1,y1,c:d.rectangle((x0,y0,x1,y1),fill=C[c]+(255,))
    P=lambda x,y,c:d.point((x,y),fill=C[c]+(255,))
    # jambes (step: décalage de marche)
    R(14,48,18,58,"pants"); R(22,48,26,58,"pants")
    if step: R(14,48,18,56,"pants"); R(22,48,26,59,"pants")
    R(13,58,19,61,"shoe"); R(21,58,27,61,"shoe")
    # blouse
    R(11,25,29,50,"coat"); R(11,25,14,50,"coat_s"); R(26,44,29,50,"coat_s")
    R(18,25,22,40,"shirt"); P(17,25,"shirt"); P(22,25,"shirt")
    for y in range(25,31): P(18+(y-25)//2,y,"coat"); P(21-(y-25)//2,y,"coat")
    R(24,38,27,41,"coat_s")                                        # poche
    # jumelles autour du cou
    if pose!="binoc":
        for y in range(26,33): P(16,y,"bino"); P(24,y,"bino")
        R(14,33,19,38,"bino"); R(21,33,26,38,"bino"); R(19,35,21,36,"bino"); R(15,34,16,35,"bino_l"); R(22,34,23,35,"bino_l")
    # cou + tête
    R(18,22,22,25,"skin_d"); R(12,7,28,22,"skin"); R(11,12,11,18,"skin"); R(29,12,29,18,"skin")
    # cheveux bouclés (bosses)
    R(11,5,29,10,"hair")
    for x in (12,15,18,21,24,27): R(x,3,x+2,6,"hair")
    for x in (11,14,17,20,23,26,29): P(x,2 if x%2 else 4,"hair")
    R(10,8,12,16,"hair"); R(28,8,30,16,"hair"); R(13,9,27,10,"hair"); P(15,11,"hair"); P(26,11,"hair"); P(20,11,"hair")
    for (x,y) in ((13,5),(19,4),(25,5),(16,8),(23,8)): P(x,y,"hair_d")
    # lunettes rondes
    if pose=="binoc":
        R(13,12,19,18,"bino"); R(21,12,27,18,"bino"); R(19,14,21,15,"bino"); R(14,13,18,17,"glass"); R(22,13,26,17,"glass")
    else:
        for x0 in (14,22):
            R(x0,12,x0+4,16,"frame"); R(x0+1,13,x0+3,15,"glass"); P(x0,12,"skin"); P(x0+4,12,"skin"); P(x0,16,"skin"); P(x0+4,16,"skin")
            if blink: R(x0+1,14,x0+3,14,"frame")
            else: P(x0+2,14,"frame")
        R(19,14,21,14,"frame")
    P(20,18,"skin_d"); P(14,18,"blush"); P(26,18,"blush")
    if mouth<.25: R(18,20,22,20,"mouth")
    else: R(18,19,22,21,"mouth"); R(18,19,22,19,"teeth")
    # bras
    if pose=="wave":
        R(8,24,11,36,"coat"); R(8,36,10,38,"skin")                         # bras gauche pendant
        R(29,12,32,28,"coat"); R(29,8,32,12,"skin")                         # bras droit levé
    elif pose=="binoc":
        R(9,16,12,26,"coat"); R(28,16,31,26,"coat"); R(11,13,13,16,"skin"); R(27,13,29,16,"skin")
    else:
        R(8,25,11,42,"coat"); R(8,42,11,44,"skin")
        R(29,27,32,36,"coat"); R(24,34,34,36,"coat")
        R(22,32,34,45,"book_d"); R(23,33,33,44,"book"); R(24,34,32,43,"page")
        for y in (36,39,42): R(25,y,31,y,"coat_s")
        R(30,36,33,38,"skin")
    # contour 1 px
    a=im.getchannel("A"); m=a.filter(ImageFilter.MaxFilter(3)); out=Image.new("RGBA",(GW,GH),(0,0,0,0)); out.paste(C["outline"]+(255,),mask=m); out.alpha_composite(im)
    return out
def pixel_scientist(Hout,mouth=0,pose="hold",blink=False,step=0,flip=False):
    s=sprite(mouth,pose,blink,step)
    if flip: s=s.transpose(Image.FLIP_LEFT_RIGHT)
    k=max(1,round(Hout/GH)); return s.resize((GW*k,GH*k),Image.NEAREST)
if __name__=="__main__":
    S="/tmp/claude-0/s/984350263150/scratchpad/"; k=8
    sh=Image.new("RGBA",(GW*k*6,GH*k+20),(214,198,245,255))
    for i,a in enumerate([dict(),dict(mouth=1),dict(pose="wave",mouth=1),dict(pose="binoc"),dict(blink=True,step=1),dict(mouth=1,flip=True)]):
        sh.alpha_composite(pixel_scientist(GH*k,**a),(i*GW*k,10))
    sh.save(S+"pixel.png")
