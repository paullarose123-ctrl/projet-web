# Vidéo 10 — 536 : « la pire année de l'histoire ? »

Une seule vidéo, ≈ 44 s, 1080×1920, 30 i/s (`an536.mp4`, non suivi par git : se refait avec `rendu.sh`). Explicatif court sur l'année 536, sous Justinien : le soleil voilé, le volcan, le froid, la faim, puis la peste. Le titre « la pire année » est présenté comme **l'avis d'un historien**, pas comme un fait établi.

## Parti pris
- **Un seul fil** : une année, une cause, des conséquences, une réserve. Accroche dès la première seconde (le soleil est encore éclatant, puis il s'éteint sur le mot « éclat »). Pas d'appel à s'abonner.
- **Design** : même illustration à plat et mêmes mots géants Anton que la vidéo 9. Le **ciel est le fil rouge** : doré et bleu à la première seconde, puis gris et voilé pour tout le reste de la vidéo. Le scribe (laurier, manteau pourpre) incarne Procope, puis Cassiodore (manteau bleu).
- **Musique** : synthétisée ici. Un accord de ré majeur clair s'éteint sur « éclat » ; ensuite ré mineur lent (Ré m – Si b – Sol m – La), piano grave, vent de cendres, pouls grave quand arrive la peste, accord final sur « commentaire ». Bruitages : grondement (volcan), craquement de glace, vent, chute du thermomètre, tampon.
- Voix : la même que les vidéos 6 à 9 (voix B, CML-TTS 1770, Kyutai TTS 1.6B). Étiquette « contenu généré par IA ».

## Script (≈ 100 mots)
En 536, le soleil perd son éclat. Pendant un an. Un historien appelle ça : la pire année de l'histoire.
L'historien de l'empereur Justinien note que le soleil brille comme dans une éclipse. En Italie, Cassiodore écrit qu'à midi, les corps ne font plus d'ombre.
La cause : un volcan. Les glaces du Groenland gardent une couche de soufre datée de 536. Lequel ? On l'ignore encore.
Les cendres voilent le ciel, et les étés perdent jusqu'à 2,5 °C. En Irlande, le pain manque. En Chine, il neige en août.
Puis une deuxième éruption, vers 540. Et en 541, la peste frappe l'empire de Justinien.
Pire année de l'histoire ? Cela se discute. Et toi, tu en vois une pire ? Dis-le en commentaire.

## Faits, sources et réserves (recherche du 15/12/2026)
- **Le soleil voilé** : l'historien de Justinien, Procope, écrit que le soleil donnait sa lumière « sans éclat », comme dans une éclipse (passage de son récit de la guerre contre les Vandales, cité par Wikipédia EN ; je n'ai pas lu le texte d'origine). La vidéo écrit « l'historien de l'empereur Justinien » et nomme Procope à l'écran.
- **Cassiodore** : une lettre des *Variae* décrit des rayons faibles, pas d'ombre à midi, un hiver sans tempêtes, un printemps sans douceur, un été sans chaleur. **Réserve** : la lettre est datée de 538 par Wikipédia (EN) et elle décrit la période, pas un jour précis ; la vidéo dit seulement « écrit qu'à midi, les corps ne font plus d'ombre ».
- **Le volcan** : des couches de soufre dans les carottes de glace du Groenland ont été re-datées de 536 (Sigl et al., 2015 ; des datations plus anciennes donnaient ≈ 534 ± 2). Il y a aussi des éruptions vers 539-540 et 547. **Le volcan n'est pas identifié** : l'Islande a été proposée (Science, 2018), mais c'est discuté ; Ilopango, Rabaul et Krakatoa sont écartés ; d'autres hypothèses existent (autre région, impact). La vidéo dit « On l'ignore encore » ; l'icône du volcan est donc générique.
- **−2,5 °C** : étés jusqu'à 2,5 °C plus froids que la normale en Europe en 536 (Harper 2017, reprise par Wikipédia) ; −2,7 °C en 539-540. Le chiffre vient de reconstitutions par les cernes d'arbres (Europe), pas d'une mesure directe, et il vaut pour l'Europe, pas pour le monde.
- **Irlande et Chine** : les annales irlandaises mentionnent une « défaillance du pain » en 536 (Ulster ; 536-539 dans Inisfallen). Pour la Chine, des sources parlent d'un grand froid et d'une famine à l'automne 536 (*Bei Shi*), de neige en août retardant les récoltes (via Ochoa, 2005) et de cendres jaunes en hiver (*Nan Shi*). **Réserve** : sources secondaires, je n'ai pas lu les textes d'origine.
- **« La pire année »** : l'historien Michael McCormick (article de *Science*, 15 nov. 2018) parle du début « d'une des pires périodes pour être en vie, voire de la pire année ». C'est son jugement ; la vidéo dit « Un historien appelle ça… » puis « Cela se discute ».
- **Peste de Justinien** : signalée par Procope à Péluse en 541, au plus fort à Constantinople en 542. La mortalité est très débattue (le chiffre de 10 000 morts par jour de Procope est contesté ; Mordechai et Eisenberg, 2019, avancent des chiffres bien plus bas). **Le lien avec le refroidissement est une hypothèse, pas un fait** : la vidéo écrit seulement « Puis… et en 541, la peste frappe l'empire de Justinien » (une succession, pas une cause).
- **Justinien Ier** : règne de 527 à 565.
- La vidéo ne chiffre ni les morts, ni la baisse de population, ni la durée du refroidissement (la littérature parle d'un « petit âge glaciaire de l'Antiquité tardive », vers 536-660, hypothèse de Büntgen et al. 2016, non reprise dans la vidéo).

## Fabrication
`voix.py` (script, pauses, `PAUSE_K = 0.62`) → `voix-ia/` (Kyutai, 6 prises par paragraphe, choix par score) → `build/timeline.js` → `ere.js` (ciel, Constantinople, campagne, volcan, carotte de glace, thermomètre, pain, calendrier, rat, scribe) + `flat.js` + `scenes.js` (8 scènes) + `vec.js` → `score.mjs` → `rendu.sh` (4 parties en parallèle, −14 LUFS) → `production/verif_final.py`.

Notes de voix : « cinq cent trente-six », « cinq cent quarante », « cinq cent quarante et un » et « deux degrés et demi » vérifiés par phonèmes (wav2vec2 espeak) ; « Justinien », « Cassiodore », « Groenland », « éclipse » et « Irlande » relus par Whisper sans erreur (les chiffres sont transcrits en chiffres, d'où de faux « écarts » dans `choisir_prises.py`). Je ne peux pas écouter le son : mesures seulement.

## Crédits à indiquer
Voix synthétique (Kyutai TTS, voix de référence CML-TTS, CC-BY 4.0) : activer l'étiquette « contenu généré par IA » de TikTok.
