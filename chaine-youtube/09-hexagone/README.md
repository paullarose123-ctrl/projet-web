# Vidéo 9 — « Hexagone » de Renaud : ce que la chanson dénonce

Une seule vidéo, ≈ 63 s, 1080×1920, 30 i/s (`hexagone.mp4`, non suivi par git : se refait avec `rendu.sh`). Deuxième version : trois **extraits de la chanson** (≈ 17 s) et un script centré sur ce que le texte dénonce, sans parler des reprises ni des modifications du texte.

## Parti pris
- **Format** : accroche (1975, interdite d'antenne), l'année passée en revue mois par mois, trois extraits (février, mars, juin) précédés d'une phrase de contexte, puis chute et question. Pas d'appel à s'abonner (consigne).
- **Design** : inspiré du deuxième design envoyé (illustration à plat, Paris sous la pluie, réverbères qui cadrent l'image, **mots géants Anton blancs cernés de noir avec le mot clé en rouge, au centre bas**). Fil rouge : un **nid d'abeilles de 12 alvéoles** (un hexagone = « l'Hexagone », un couplet par mois) ; sous chaque carte de mois, il montre où l'on en est dans l'année. **Un personnage qui représente Renaud** (buste dessiné en code, caricature stylisée : blouson de cuir, bandana rouge à pois, cigarette ; ce n'est pas un portrait ressemblant) : il gratte la guitare sur la pochette, chante pendant les extraits (**la bouche suit les mots chantés**, horodatés par Whisper), chante devant le micro puis se tait quand l'antenne s'éteint, hausse les épaules devant la question finale. Pendant un extrait : pastille « ♪ Renaud · Hexagone · 1975 » en haut et un mot de légende **de nous** (« la police », « la guillotine », « Vichy »), jamais les paroles. Police Anton (OFL, `fonts/`).
- **Musique d'ambiance** : synthétisée ici (guitare nylon par corde pincée, anches de musette, brosses, pluie, craquements de disque), **coupée** pendant les extraits (0,2 s de fondu).
- Voix : la même que les vidéos 6 à 8 (voix B, CML-TTS 1770, Kyutai TTS 1.6B). Étiquette « contenu généré par IA ».

## Script (≈ 100 mots)
En 1975, une chanson sur la France est interdite d'antenne. Son titre : Hexagone. Son auteur : Renaud, sur son tout premier album. Il passe l'année en revue, mois par mois. Et chaque mois, il accuse.
Février : Charonne. En 1962, des manifestants meurent lors d'une charge de police. **[extrait 1]**
Mars : l'Espagne de Franco exécute un anarchiste, et la France s'indigne. Renaud, lui, rappelle un détail. **[extrait 2]** La guillotine ne sera abolie qu'en 1981.
Juin : la France commémore le Débarquement. Renaud lui rappelle Vichy. **[extrait 3]**
Et le reste de l'année, tout y passe : les vacances, la voiture, la télé. Pas étonnant que France Inter n'en ait pas voulu. Et toi, quel couplet est encore vrai aujourd'hui ? Dis-le en commentaire.

## Les trois extraits (`extraits/`, source : le mp3 fourni, 5 min 29 s)
| | passage dans la chanson | durée | ce que le passage dit (paraphrase) |
|---|---|---|---|
| e1 | 0:40,5 → 0:44,8 | 4,4 s | février : les « matraqueurs assermentés » de Charonne |
| e2 | 1:07,3 → 1:13,9 | 6,6 s | mars : la France s'indigne de l'exécution, mais oublie que la guillotine fonctionne encore chez elle |
| e3 | 2:19,7 → 2:26,0 | 6,3 s | juin : les Français qui criaient « Vive Pétain », « pas beaucoup de Jean Moulin » |
`extraits/decouper.py CHANSON.mp3 TRANSCRIPTION.json` refait les trois fichiers `eN.flac` (fondus, niveau −18,5 LUFS) et `extraits.json` (intervalles des mots chantés, sans les paroles). **Seuls ces trois extraits sont dans le dépôt, pas la chanson ni sa transcription.** Les coupes tombent entre deux mots (vérifié en retranscrivant chaque extrait).

**Droits** : l'enregistrement appartient à ses ayants droit (artiste, auteur, producteur). Une vidéo publiée avec un extrait peut être coupée, bloquée ou démonétisée (empreinte audio) ; ce risque est celui de l'éditeur de la chaîne. `EXTRAITS=sans ./rendu.sh` fait une version avec du silence à la place des extraits (et sans musique d'ambiance pendant leur fenêtre).

## Faits, sources et réserves (lus le 14–15/12/2026)
- **Sortie** : « Hexagone » figure sur *Amoureux de Paname* (1975, Polydor), premier album de Renaud (Wikipédia FR ; Wikipédia EN pour la date du 3 avril 1975 : une seule fiche).
- **Douze couplets, un par mois** : Wikipédia FR et le texte de la chanson (chaque couplet commence par son mois) ; transcription Whisper du mp3 fourni : couplets de février à décembre retrouvés, celui de janvier n'a pas été transcrit (jamais cité).
- **Charonne** : 8 février 1962, manifestation contre l'OAS et la guerre d'Algérie réprimée par une charge de police près du métro Charonne ; 8 morts sur place, un neuvième plus tard, plus de 250 blessés (Larousse ; Hérodote ; Wikipédia EN). La vidéo dit « des manifestants meurent lors d'une charge de police ».
- **Mars** : le couplet parle d'une exécution « de l'autre côté des Pyrénées » (« un anarchiste du Pays Basque » dans le texte) ; en mars 1974, l'anarchiste catalan Salvador Puig Antich est exécuté au garrot (Wikipédia EN, executedtoday). La vidéo dit seulement « un anarchiste », sans préciser sa région. **Guillotine abolie par la loi du 9 octobre 1981** (connaissance générale, pas relue ce jour).
- **Juin** : le texte évoque le Débarquement et les Français qui « crient Vive Pétain » ; la vidéo résume par « Renaud lui rappelle Vichy » (c'est le texte qui parle de Pétain, la vidéo n'ajoute pas de fait).
- **« France Inter n'en a pas voulu »** : Wikipédia FR (« interdite d'antenne sur France Inter ») et *La Libre* (2002). Un miroir de Wikipédia associe l'interdiction à la visite du pape Paul VI en 1975 : **non retenu**, pas de seconde source ; la date et la durée de l'interdiction ne sont pas précisées. La vidéo ne dit pas *pourquoi* : « pas étonnant » est une opinion.
- « Et le reste de l'année, tout y passe : les vacances, la voiture, la télé » : d'après le texte (congés payés en août, salon de l'auto en novembre, télé et tiercé en « opium du peuple »).
- Rien n'est dit de l'orientation des Français ou des candidats : la vidéo décrit une chanson et ce qu'elle accuse, elle n'en tire pas de jugement politique. Les accusations (« assassinent impunément », etc.) sont celles de la chanson, citées au style indirect (« Renaud accuse »).

## Fabrication
`voix.py` (script, pauses, `PAUSE_K = 0.62`) → `voix-ia/` (Kyutai, 6 prises par paragraphe, choix par score) → `build/timeline.js` → `flat.js` (décor et objets à plat, personnage) + `scenes.js` (9 scènes) + `vec.js` (moteur, légendes Anton, pastille des extraits) → `score.mjs` → `rendu.sh` (mixage : voix + musique/bruitages baissés pendant les extraits + `build/extraits.wav` écrit par `voix.py`) → `production/verif_final.py`.

Notes de voix : « mille neuf cent soixante-quinze », « soixante-deux » et « quatre-vingt-un » vérifiés par phonèmes (wav2vec2 espeak) et par Whisper (« 1962 », « 1981 ») ; les « écarts » de `choisir_prises` sur les paragraphes avec une date sont dus à Whisper qui écrit les années en chiffres, pas à la voix. Les paragraphes 1, 2 et 10 sont ceux de la version précédente (mêmes prises).

## Crédits à indiquer
Voix synthétique (Kyutai TTS, voix de référence CML-TTS, CC-BY 4.0) : activer l'étiquette « contenu généré par IA » de TikTok.
