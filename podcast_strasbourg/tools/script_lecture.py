"""Génère script_lecture.html : le texte EXACT du script, annoté pour la lecture (pauses, mots appuyés, intonation).
Le texte n'est pas modifié : le script vérifie qu'en retirant les annotations on retrouve mot pour mot project.json."""
import json, re, html, sys, os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg=json.load(open(os.path.join(ROOT,"project.json")))
# ** = mot appuyé, | = petite pause, || = longue pause, ↗ = voix qui monte, ↘ = voix qui descend
A={
"01_hook":("Curieux, complice : comme si tu posais la question à un ami. Lent, avec un petit sourire.",
"Have you **ever** wondered | how many **tiny neighbors** | live on **your** street | without paying **rent**?↗"),
"02_nature_elsewhere":("Posé, un peu amusé par les clichés. Détache bien chaque mot de la liste.",
"Most of us picture nature **somewhere else**.↘ | **Forests**.↘ | **Mountains**.↘ | A nature reserve you visit **once a year**, | maybe.↘ || A city is seen as the **opposite**: | **concrete**,↗ | **traffic**,↗ | buildings built for **people**.↘ || And on the **surface**, | that’s what a city street **looks** like.↘"),
"03_orangerie":("Changement d'ambiance : plus doux, calme, presque émerveillé. Ralentis sur « Birds everywhere ».",
"**Then** you walk into a place like the Parc de l’Orangerie, | right in the **middle** of Strasbourg.↘ | The traffic noise **fades** | almost **immediately**.↘ || **Birds** everywhere.↘ || And this spot that looks, | at **first**, | like a nice place to **sit** | turns out to be something else **entirely**.↘ || It’s a **habitat**.↘ | **Already**, | before we even **start** looking for one.↘"),
"04_one_tree":("Démonstratif. Le rythme accélère un peu dans la liste d'animaux, puis ralentit pour la chute « second city ».",
"Take a **single** tree.↘ | For **us**, | it’s just a tree, | part of the **scenery**.↘ | For an **insect**, | it might be the **only** food source around.↘ | For a **bird**, | it’s **shelter**, | or somewhere to build a **nest**.↘ || Keep looking | and the list gets **longer**:↗ | **bees** and **butterflies** moving from flower to flower,↗ | **bats** out at dusk,↗ | maybe a **hedgehog** | if you’re patient enough to wait around after **dark**.↘ || **Grass**,↗ **water**,↗ even the **narrow gap** between two buildings nobody looks at **twice**, | **any** of it can be **home** to something.↘ || There’s a **second city** | sitting right on top of the one we **know**.↘ | Most of us just **never** notice it.↘"),
"05_island":("Plus sérieux : c'est le problème. Phrases courtes et nettes. Ralentis sur « habitat fragmentation ».",
"Here’s the **problem**, though.↘ || Imagine the park as an **island**.↘ | **Food**,↗ **water**,↗ **shelter**, | all **inside** it.↘ | But animals **can’t** spend their whole lives on **one** island.↘ | They need to **move**, | find **mates**, | find **new** sources of food | when the usual ones **disappear**.↘ || **Around** the park: | **roads**, | **buildings**, | **more** roads.↘ | For a lot of species, | crossing from one green patch to the next is **hard**.↘ | Sometimes | it’s just **not possible**.↘ || There’s a **name** for this, | **habitat fragmentation**, | which really just means | the city keeps **cutting** nature into **pieces** | that no longer **connect** to each other.↘"),
"06_corridors":("Ça repart : positif, c'est la solution. Un peu plus d'énergie. Dis les noms français naturellement, à la française.",
"So how do you **reconnect** them?↗ || **Ecological corridors**.↘ | A line of **street trees**.↘ | A **garden**.↘ | A **river**.↘ | Even a **green roof**, | which sounds **small** | but still **matters**.↘ || Each one works like a **bridge** between habitats.↘ | Strasbourg **already** has something like this mapped out, | it’s called the **Trame verte et bleue**, | a network of **parks**,↗ **street trees**,↗ and **waterways** | like the **Ill** and the **Rhine**, | connected **across** the city.↘ || Once that connection **exists**, | animals can actually **move**,↗ **feed**,↗ **reproduce**, | instead of staying **stuck** | wherever they happened to land.↘"),
"07_not_paradise":("On redescend : lucide, un peu plus grave, mais factuel, pas dramatique.",
"**None** of this makes the city some kind of secret **paradise** for wildlife.↘ || **Roads** still cut through habitats.↘ | Artificial **light** disrupts animals | that need real **darkness** to function.↘ | **Pollution** and **pesticides** do **real** damage, | and some neighborhoods **barely** have a tree in sight.↘ || A city can be a **habitat** | **and** a genuinely **hostile** place, | **both**, | at the **same** time.↘"),
"08_kind_of_green":("Réfléchi, tout en nuance. Une respiration entre chaque élément de la liste. Dis la dernière phrase avec conviction.",
"Which also means | that just adding **more** green | isn’t **quite** the fix people assume it is.↘ || What matters is the **kind** of green:↗ | a **mix** of plants instead of one single species,↗ | spots where animals can actually **feed** and raise their **young**,↗ | habitats **connected** to each other instead of sitting **isolated**,↗ | **fewer** pesticides,↗ | a bit **less** cutting and tidying everything up.↘ || More green space **helps**.↘ | **Connecting** what’s already there | helps **just as much**, | maybe **more**.↘"),
"09_same_spaces":("Plus personnel et intime : c'est ton avis. Ralentis, rapproche-toi un peu du micro.",
"And the part I keep **coming back** to | is this:↗ | we’re using the **exact same** spaces these animals are.↘ || Same **bench**,↗ | same **tree** on the way to work,↗ | same patch of **grass**.↘ || We just don’t **notice** | who **else** is there.↘"),
"10_what_to_do":("Encourageant, concret, souriant. Détache bien les phrases d'action, comme des conseils.",
"So maybe that’s where it **actually** starts, | not some **big plan** to save biodiversity, | just **noticing** it.↘ || **Plant** something **local** on a balcony, | **native** plants attract **far more** insects than ornamental ones do.↘ | **Skip** the pesticides.↘ | Let **one corner** of a garden stay a little **wild** | instead of mowing it flat.↘ | Put up a **nesting box** if you have the space.↘ || **None** of it takes much.↘ | It **still** adds up.↘"),
"11_close":("Conclusion chaleureuse : on ralentit. Marque une vraie pause avant « don't pay rent », dit avec un petit sourire.",
"So next time you’re on your street, | look **again**.↘ || That **street** isn’t **only** a street, | and that **tree** isn’t **only** a tree.↘ | It’s an **ecosystem**, | and we **already** share it, | with a lot of **neighbors** | who, | it turns out, || don’t pay **rent**.↘"),
}
PRON=[("neighbors","NÉ-beurz"),("wondered","OUANN-deurd"),("nature","NÉÏ-tcheur"),("concrete","KONN-kriit"),("surface","SEUR-fiss"),
("entirely","inn-TAÏEUR-li"),("habitat","HA-bi-tat (accent sur HA)"),("scenery","SII-neu-ri"),("hedgehog","HÈDJ-hog"),("butterflies","BEU-teur-flaïz"),
("species","SPII-chiiz"),("fragmentation","frag-mèn-TÉÏ-cheun"),("ecological","ii-ko-LO-dji-keul"),("corridors","KO-ri-dorz"),("reproduce","rii-preu-DIOUSS"),
("Rhine","RAÏN"),("artificial","ar-ti-FI-cheul"),("disrupts","diss-REUPTS"),("pesticides","PÈSS-ti-saïdz"),("genuinely","DJÈ-niou-inn-li"),
("hostile","HOSS-taïl"),("isolated","AÏ-seu-lé-tid"),("biodiversity","baï-o-daï-VEUR-si-ti"),("native","NÉÏ-tiv"),("ornamental","or-neu-MÈNN-teul"),
("ecosystem","II-ko-siss-teum"),("Orangerie, Trame verte et bleue, Ill","en français, naturellement")]
def strip(a): return re.sub(r"\s+"," ",a.replace("**","").replace("↗","").replace("↘","").replace("|"," ")).strip()
bad=[]
for s in cfg["segments"]:
    if strip(A[s["id"]][1])!=re.sub(r"\s+"," ",s["text"]).strip(): bad.append(s["id"])
if bad: print("TEXTE MODIFIÉ par erreur dans :",bad); sys.exit(1)
def fmt(a):
    t=html.escape(a)
    t=re.sub(r"\*\*(.+?)\*\*",r'<b>\1</b>',t)
    t=t.replace(" || ",' <span class="p2">//</span> ').replace("||",'<span class="p2">//</span>').replace(" | ",' <span class="p1">/</span> ')
    return t.replace("↗",'&#8288;<span class="up">↗</span>').replace("↘",'&#8288;<span class="dn">↘</span>')
wpm=140; secs=lambda txt:len(txt.split())/wpm*60
blocks=""
for s in cfg["segments"]:
    n=s["id"].split("_")[0]; note,a=A[s["id"]]
    blocks+=f'<section><div class="h"><span class="n">{n}</span><span class="f">fichier : <code>{n}.m4a</code> · ≈ {secs(s["text"]):.0f} s</span></div><p class="note">{html.escape(note)}</p><p class="t">{fmt(a)}</p></section>\n'
tot=sum(secs(s["text"]) for s in cfg["segments"])
pron="".join(f"<tr><td>{html.escape(w)}</td><td>{html.escape(p)}</td></tr>" for w,p in PRON)
out=f"""<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Texte de lecture : Neighbors Who Don’t Pay Rent</title><style>
body{{font-family:-apple-system,Segoe UI,Inter,Roboto,sans-serif;background:#fffaf0;color:#2c3632;margin:0;padding:20px;max-width:760px;margin:auto;line-height:1.5}}
h1{{font-size:1.5em;margin:.2em 0}} .sub{{color:#6b7570;margin-bottom:1em}}
.legend{{background:#fff;border-radius:14px;padding:12px 16px;box-shadow:0 2px 8px #0001;margin:12px 0 20px}}
.legend span{{display:inline-block;margin:4px 14px 4px 0}}
section{{background:#fff;border-radius:16px;padding:14px 18px 6px;margin:0 0 16px;box-shadow:0 2px 8px #0001;break-inside:avoid}}
.h{{display:flex;justify-content:space-between;align-items:center}} .n{{background:#d6eeaa;border-radius:10px;padding:2px 10px;font-weight:800}}
.f{{color:#6b7570;font-size:.85em}} .note{{color:#7a5c8f;font-style:italic;margin:.5em 0}}
.t{{font-size:1.32em;line-height:1.85;margin:.4em 0 .8em}}
b{{background:#ffe4a3;border-radius:4px;padding:0 3px}}
.p1{{color:#3b82c4;font-weight:800}} .p2{{color:#e0506a;font-weight:900}}
.up{{color:#2e9e7a;font-weight:900}} .dn{{color:#a0522d;font-weight:900}}
table{{border-collapse:collapse;width:100%}} td{{padding:4px 6px;border-bottom:1px solid #eee}} td:first-child{{font-weight:700}}
ul{{padding-left:1.2em}}
</style></head><body>
<h1>Neighbors Who Don’t Pay Rent</h1><div class="sub">Texte de lecture annoté. Ton texte est inchangé, mot pour mot · ≈ {tot/60:.1f} min à {wpm} mots/min</div>
<div class="legend"><b>mot</b> = appuie dessus
<br><span><span class="p1">/</span> petite pause (une respiration)</span><span><span class="p2">//</span> longue pause (~1 s)</span>
<span><span class="up">↗</span> la voix monte (question, suspense, liste qui continue)</span><span><span class="dn">↘</span> la voix descend (fin d'idée, affirmation)</span></div>
{blocks}
<section><div class="h"><span class="n">Prononciation</span></div><table>{pron}</table><p></p></section>
<section><div class="h"><span class="n">Pour l'enregistrement</span></div><ul>
<li>Un fichier par paragraphe, nommé <code>01</code> à <code>11</code> (m4a, mp3 ou wav). Si tu te trompes, refais tout le paragraphe : c'est plus simple que de couper.</li>
<li>Pièce calme et pas trop vide : une chambre avec rideaux et lit vaut mieux qu'une salle de bain. Téléphone à ~20 cm, un peu sur le côté de la bouche.</li>
<li>Une seconde de silence au début. Le montage enlève les silences de début et ajuste coupes, sous-titres et widget à ta voix.</li>
<li>Ne te presse pas : les pauses font le rythme. Si un paragraphe dure plus longtemps que l'estimation, ce n'est pas grave.</li>
<li>Souris sur les passages légers (01, 10, 11) : ça s'entend.</li>
</ul></section>
</body></html>"""
open(os.path.join(ROOT,"script_lecture.html"),"w").write(out); print("ok, texte vérifié identique ; durée estimée %.1f min"%(tot/60))
