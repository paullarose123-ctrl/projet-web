import json
paras=json.load(open('build/paras.json'))
# clips = noms de fichiers à déposer dans assets/clips/ ; voice = assets/voice/NN.(wav|mp3|m4a)
# overlays: start (s, relatif au début de la voix), dur (s)
segs=[
 dict(id="01_hook",clips=["01_street_city.mp4"],overlays=[dict(type="word",text="Tiny neighbors",start=0.8,dur=3.5)]),
 dict(id="02_nature_elsewhere",clips=["02_forest.mp4","02_concrete_traffic.mp4"],overlays=[dict(type="word",text="Nature = somewhere else?",start=1.0,dur=3.5)]),
 dict(id="03_orangerie",clips=["03_orangerie_park.mp4","03_birds.mp4"],overlays=[dict(type="lower",title="Parc de l’Orangerie",sub="Strasbourg, France",start=1.0,dur=5),dict(type="word",text="A habitat",start=15,dur=3)]),
 dict(id="04_one_tree",clips=["04_tree.mp4","04_bees_butterflies.mp4","04_bat_dusk.mp4","04_hedgehog.mp4"],overlays=[dict(type="chips",items=["Insects: food","Birds: shelter & nests","Bees & butterflies","Bats at dusk","Hedgehogs at night"],start=6,dur=28),dict(type="word",text="A second city",start=36,dur=4)]),
 dict(id="05_island",clips=["05_roads_aerial.mp4","05_park_aerial.mp4"],overlays=[dict(type="network",phase="fragmentation",start=4,dur=30),dict(type="lower",title="Habitat fragmentation",sub="Nature cut into pieces that no longer connect",start=22,dur=6)]),
 dict(id="06_corridors",clips=["06_street_trees.mp4","06_river_ill.mp4","06_green_roof.mp4"],overlays=[dict(type="network",phase="corridors",start=1,dur=30),dict(type="lower",title="Trame verte et bleue",sub="Strasbourg’s green & blue network",start=22,dur=6)]),
 dict(id="07_not_paradise",clips=["07_road_cars_night.mp4","07_streetlight.mp4"],overlays=[dict(type="word",text="Habitat AND hostile",start=0.8,dur=3.5)]),
 dict(id="08_kind_of_green",clips=["08_wild_meadow.mp4","08_mixed_plants.mp4"],overlays=[dict(type="checklist",items=["A mix of plants","Food & shelter for young","Connected habitats","Fewer pesticides","Less tidying up"],start=3,dur=24)]),
 dict(id="09_same_spaces",clips=["09_bench_tree.mp4"],overlays=[dict(type="word",text="Same bench. Same tree.",start=2,dur=3.5)]),
 dict(id="10_what_to_do",clips=["10_balcony_plants.mp4","10_nesting_box.mp4","10_wild_garden.mp4"],overlays=[dict(type="checklist",items=["Plant local on a balcony","Skip the pesticides","Leave a corner wild","Put up a nesting box"],start=6,dur=26)]),
 dict(id="11_close",clips=["11_street_trees_sunset.mp4"],overlays=[dict(type="word",text="Neighbors who don’t pay rent",start=14,dur=5)]),
]
for s,p in zip(segs,paras): s["text"]=p
cfg=dict(
 title="Neighbors Who Don’t Pay Rent", subtitle="Biodiversity in Strasbourg", author="Paul",  # <- modifie
 sources=["SOURCE 1 (APA) : à compléter","SOURCE 2 (APA) : à compléter","SOURCE 3 (APA) : à compléter"],
 pad=0.4, title_len=7.0, outro_len=10.0, music_db=-20, wpm=150, segments=segs)
json.dump(cfg,open('project.json','w'),ensure_ascii=False,indent=1)
