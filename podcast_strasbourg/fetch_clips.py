import json,re,subprocess,time,os,urllib.parse
import commons_search as C
orig=C.api
def api(**p):
    for k in range(5):
        try: return orig(**p)
        except Exception: time.sleep(5+k*4)
    return {}
C.api=api
WANT=[ # (fichier cible, requête, préfixe titre, durée max s, début s)
("01_street_city","Strasbourg tranquille","Strasbourg tranquille",25,0),
("02_forest","woodland walks","20 ways to make your woodland",20,0),
("02_concrete_traffic","Traffic on a cobbled street","Traffic on a cobbled street - soundscape",20,0),
("03_orangerie_park","Vege Piknik Mestni park Celje","Vege Piknik",20,5),
("03_birds","Wood thrush alternate robin","Wood thrush in Central Park alternate with robin",20,0),
("04_tree","Squirrels at Point Pleasant Park","Squirrels at Point Pleasant Park",20,0),
("04_bee","Bumblebee on flowers","Bumblebee on flowers",10,0),
("04_butterfly","Nectaring activity Acraea terpsicore","Nectaring activity of Acraea terpsicore",10,0),
("04_bat_dusk","Trinkende Zwergfledermaus","Trinkende Zwergfledermaus",15,0),
("04_hedgehog","Hedgehog in the park","Hedgehog - in the park",15,0),
("05_roads_aerial","European Quarter Brussels aerial","European Quarter - Brussels",20,0),
("05_park_aerial","Jamboree Park Aerial View","Jamboree Park Aerial View",20,0),
("06_street_trees","allée couverte","Video-allee-couverte",20,0),
("06_river_ill","Chicago River time lapse","Chicago River time lapse",15,0),
("07_road_cars_night","City at night","City at night",20,0),
("07_streetlight","Flickering sodium-vapor street light","2025-07-23 22 30 00 Flickering",15,0),
("08_wild_meadow","Flowers 20210715-FPAC-KLS-0002","Flowers (20210715-FPAC-KLS-0002)",15,0),
("08_mixed_plants","Pollinators 20210615","Pollinators (20210615-FPAC-KLS-0001)",20,0),
("10_nesting_box","Feeding great tits birdhouse","Feeding great tits",20,0),
("10_wild_garden","People's Garden Powell School","The People's Garden at Powell School (20120811-DM-LSC-9001)",20,0),
("11_street_trees_sunset","Lake Wilcox Sunset","Lake Wilcox Sunset",20,0),
]
os.makedirs("build/commons",exist_ok=True); os.makedirs("assets/clips",exist_ok=True)
creds=json.load(open("build/commons/credits.json")) if os.path.exists("build/commons/credits.json") else {}
for name,q,pref,dmax,ss in WANT:
    if os.path.exists(f"assets/clips/{name}.mp4"): continue
    r=C.search(q,10); hit=next((x for x in r if x[0][5:].startswith(pref)),None)
    if not hit: print("PAS TROUVÉ",name,q); continue
    t,u,w,h,mb,lic,art=hit; ext=os.path.splitext(u.split("?")[0])[1]; raw=f"build/commons/{name}{ext}"
    if not os.path.exists(raw):
        r_=subprocess.run(["curl","-sL","-m","400","-A","podcast-student-project/1.0 (educational)","-o",raw,"-w","%{http_code}",u.split("?")[0]],capture_output=True,text=True)
        if r_.stdout.strip()!="200" or os.path.getsize(raw)<20000:
            print("STOP: Wikimedia a répondu",r_.stdout.strip(),"(limite de débit) -> j'arrête sans insister"); os.remove(raw); break
    ok=subprocess.run(["ffmpeg","-y","-loglevel","error","-ss",str(ss),"-i",raw,"-t",str(dmax),"-an","-vf","scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30","-c:v","libx264","-preset","veryfast","-crf","22","-pix_fmt","yuv420p",f"assets/clips/{name}.mp4"]).returncode==0
    artist=re.sub(r"<[^>]+>","",art).strip()
    creds[name]=dict(title=t[5:],author=artist,license=lic,url="https://commons.wikimedia.org/wiki/"+urllib.parse.quote(t.replace(" ","_")))
    json.dump(creds,open("build/commons/credits.json","w"),ensure_ascii=False,indent=1)
    print("OK" if ok else "ERREUR",name,t[5:60],lic,flush=True); time.sleep(20)
