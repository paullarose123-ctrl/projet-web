# Vidéo 11 — Les cathédrales de France (v2)

Une seule vidéo, ≈ 67 s, 1080×1920, 30 i/s (`cathedrales.mp4`, non suivi par git : se refait avec `rendu.sh`). Même formule que la vidéo de référence sur les stades (maquettes 3D en vue plongeante, titre doré, légendes mot à mot, cartouche du lieu, cartes, jauges, question finale, **lecture en boucle**), appliquée à neuf cathédrales : Beauvais, Amiens, Laon, Strasbourg, Chartres, Bordeaux, Albi, Toulouse, Paris. Les villes sont différentes de la référence (c'était demandé), le contenu est original : aucun élément de l'interface TikTok ni de la chaîne d'origine n'est reproduit.

## Version 2 (retour de l'auteur sur la v1 : « début incompréhensible, voix saccadée, accroche mauvaise, musique nulle »)
- **Accroche claire et complète dès la première seconde** : « À Beauvais, on a construit une tour de 153 mètres, la plus haute de son temps. Six ans plus tard, elle s'est effondrée. » La tour monte pendant la phrase (jauge « TOUR 153 M »), puis s'effondre sur « effondrée ». Plus de phrase coupée en deux, **plus de boucle** : la vidéo se termine sur la question et la carte.
- **Voix plus fluide** : script réécrit en phrases plus longues et liées (« : », « , », moins de fragments), débit de base ralenti (−0,5 au lieu de −1,2), et la vitesse de chaque paragraphe est ramenée vers la médiane (±7 % au plus, `tempi()` et `etire()` dans `voix.py`) pour éviter les changements de rythme d'un paragraphe à l'autre. Les mots ont été revérifiés par transcription ; je n'ai pas pu écouter le résultat.
- **Aucune musique de fond.** Il ne reste que les bruitages (whoosh à chaque changement de plan, effondrements, flammes, cloches de Bordeaux, compteurs) à ≈ −13 dBFS de crête, sous la voix.

## Version 3 (retour : « Tu peux pas mettre la même voix que la vidéo que je t'ai envoyé »)
- **La voix exacte de la référence n'est pas reproduite** : c'est la voix d'une autre personne (ou d'un autre outil), on ne copie pas une voix prise dans la vidéo de quelqu'un d'autre. On a donc mesuré cette voix (hauteur médiane 105 Hz, étendue 13 demi-tons, 3,4 mots/s, 0,18 s entre phrases) et cherché, parmi les voix de référence libres de droits de `kyutai/tts-voices` (CC0, CC-BY), celle dont le timbre s'en rapproche le plus (`voix-ia/voix_proche.py`, empreinte ECAPA). Quatre voix ont été relues par Kyutai sur deux paragraphes : Maisako et CML-TTS 4193 sont plus graves mais monotones (étendue 3 à 7 demi-tons), `dwp` et `zerocool` lisent mal le français (mots déformés). **La voix B reste la plus proche** (similarité 0,37 sur le paragraphe d'accroche contre 0,34 au mieux pour les autres).
- **Ce qui est changé en v3** : la voix B est abaissée et un peu élargie par `voix-ia/grave.py` (Praat « Change gender » : médiane 122 → 108 Hz, formants ×0,95, variations de hauteur ×1,3 ; durée inchangée). Mesure sur l'accroche : médiane 107 Hz, étendue 9,4 demi-tons, similarité 0,385 ; les mots restent correctement transcrits. Débit inchangé (≈ 2,7 mots/s) : la référence parle plus vite (3,4), mais la v1 à ce débit avait été jugée saccadée.
- Pour refaire : `voix-ia/grave.py build/ext/cml1770 build/ext/cml1770d`, puis `voix.py build --moteur true --etiquette cml1770d`, `node render.mjs piece.html --events`, `node score.mjs build/score.wav`, `rendu.sh`.
- Limite : audio mesuré, pas écouté. Pour la voix exacte d'une personne, il faut un enregistrement réel (voix de l'auteur ou d'un comédien qui a donné son accord) : le montage sait ensuite caler la vidéo dessus.

## Ce qui est repris de la référence
- **Maquettes 3D « jouet »** (three.js r149, dans `vendor/`, licence MIT) : ciel bleu, pelouse, maisons à toit rouge, arbres à facettes, passants colorés, ombres douces, caméra à 45° qui tourne lentement. Les neuf cathédrales sont fabriquées par `city.js` (nef, bas-côtés, arcs-boutants, transept, abside, rosace, tours) puis ajustées une à une dans `scenes2.js`.
- **Titre doré penché** en haut (Montserrat 900, dégradé, contour sombre), qui change à chaque idée (« 1284 », « 153 M », « 1573 »…).
- **Légendes mot à mot** : mots déjà dits en blanc, mot en cours dans une boîte dorée, mots à venir estompés.
- **Cartouche du lieu** (nom officiel du monument) avec une pastille par cathédrale (neuf points, le point doré = le lieu courant) ; **sous-titre** discret en bas à gauche.
- **Widgets** : cartes sombres à jauges (tour 153 M, flèche 142 M, volume Amiens/Notre-Dame, 1647 → 1874, 2019 → 2024), pastilles dorées (« 1284 : EFFONDRÉE », « 1836 : INCENDIE », « AU CALME ✓ », « LA PLUS GRANDE EN BRIQUE »), compteurs qui montent.
- **Carte de France 3D** (île extrudée, montagnes, arbres, mini-cathédrales, pastilles numérotées 1 à 9 qui apparaissent au mot « autres »), **plan bleu** (contour, cases cochées pour la moitié nord, « ? » pour le reste, ligne jaune nord/sud, flèche rouge vers le sud) et **carte finale** « LA PLUS BELLE ? / POUR TOI, C'EST LAQUELLE ? ».
- La **boucle sans couture** de la référence (phrase coupée entre la fin et le début) a été **abandonnée** en v2 : elle rendait le début incompréhensible à la première lecture.

## Script (v2)
À Beauvais, on a construit une tour de 153 mètres, la plus haute de son temps. Six ans plus tard, elle s'est effondrée.
Et en France, il y en a huit autres, toutes aussi folles.
À Amiens, la cathédrale est la plus vaste de France : presque deux Notre-Dame de Paris y tiendraient.
À Laon, des bœufs de pierre sont perchés sur les tours, en hommage à ceux qui tiraient les pierres.
Mais ça, c'était la moitié nord. Plus tu descends, plus ça devient étrange.
À Strasbourg, la flèche de 142 mètres a été le plus haut bâtiment du monde pendant 227 ans.
À Chartres, la charpente en bois a brûlé en 1836 : elle a été refaite en fer, et couverte de cuivre.
À Bordeaux, le clocher est posé à côté de la cathédrale, pour que ses cloches ne la menacent pas.
À Albi, la cathédrale est une forteresse en brique, la plus grande cathédrale de brique du monde.
À Toulouse, la nef et le chœur ne sont pas alignés : deux chantiers, deux axes, une seule cathédrale.
Et à Paris, Notre-Dame : plus de mille chênes, et cinq ans de chantier.
Alors, pour toi, c'est laquelle la plus belle ?

« 8 autres » : la vidéo en montre neuf au total (pas « les neuf plus folles de France »). Pas d'appel à s'abonner ; la question finale appelle les commentaires.

## Faits, sources et réserves (recherches des 18-19/12/2026, sources secondaires)
- **Beauvais** : la tour de croisée (153 m, achevée en 1567, inventaire régional des Hauts-de-France) s'effondre le jour de l'Ascension, 30 avril 1573, sans victime ; elle était alors la plus haute église de la chrétienté, plus haute que Saint-Pierre de Rome. « La plus haute de son temps » reprend cette formule (les sources parlent d'église ou de flèche, pas d'« édifice du monde » : la vidéo ne dit pas « du monde »). Le ministère de la Culture parle de « plus de 150 mètres » et Hérodote de « environ 150 m » : 153 m est le chiffre de l'inventaire régional. « Six ans plus tard » = 1567 → 1573. La voûte du chœur (48,5 m, effondrée en 1284) n'est plus dans la vidéo. La tour de la maquette est schématique.
- **Amiens** : plus grande cathédrale de France par le volume intérieur (≈ 200 000 m³, nef de 42,3 m). « Presque deux Notre-Dame de Paris » : une seule source l'écrit presque ainsi ; la barre « ≈ ½ » pour Notre-Dame est illustrative, pas une mesure.
- **Laon** : bœufs de pierre au sommet des tours, en hommage aux bœufs qui hissaient les pierres (Universalis, Routard). Le nombre exact de bœufs varie selon les sources (8 ou 16) : la vidéo n'en donne pas, la maquette en met quatre. Prononciation : « Laon » se dit « lan » (un transcripteur automatique écrit « l'an »).
- **Strasbourg** : flèche de 142 m, plus haut bâtiment du monde de 1647 à 1874 (227 ans), dépassée ensuite par Saint-Nicolas de Hambourg (Wikipédia).
- **Chartres** : l'incendie de 1836 détruit la charpente en bois et la toiture en plomb ; remplacées par une charpente en fer recouverte de cuivre. La patine verte du cuivre est montrée en accéléré. La durée de construction du XIIIᵉ siècle n'est pas annoncée (non confirmée).
- **Bordeaux** : la tour Pey-Berland (XVᵉ siècle) est séparée de la cathédrale Saint-André pour que les vibrations des grosses cloches ne la fragilisent pas (sources patrimoniales). Hauteurs de la tour : 50 ou 66 m selon les sources, donc aucun chiffre dans la vidéo. Le dôme vert « AU CALME ✓ » est une métaphore visuelle.
- **Albi** : Sainte-Cécile, 1282-1480, brique, tour de 78 m, UNESCO 2010. « La plus grande cathédrale de brique du monde » : formule courante (Wikipédia, office de tourisme), **contestée par un blog** (Saragosse revendique aussi) ; à nuancer en commentaire.
- **Toulouse** : Saint-Étienne, nef (vers 1240) et chœur (commencé en 1272, deux fois plus large) « distincts et désaxés » (ministère de la Culture). Les axes dessinés sont schématiques (l'angle de la maquette n'est pas mesuré).
- **Paris** : incendie du 15 avril 2019, réouverture les 7-8 décembre 2024 (cinq ans). Nombre de chênes : 1 000, 1 200 ou 1 300 selon les sources, donc « plus de mille ». La maquette montre une charpente et des chênes stylisés.
- **Les maquettes ne sont pas à l'échelle** et simplifient beaucoup (une seule tour à Strasbourg avec sa flèche, deux tours à Albi réduites à une, bâtiments voisins génériques). Les cartes sont schématiques.
- **Non entendu** : l'audio n'a pas pu être écouté ici, seulement mesuré (niveau, crêtes, durées) ; les mots ont été vérifiés par transcription automatique (voir ci-dessous).

## Fabrication
`voix.py` (script, pauses, `PAUSE_K = 0.62`, `tempi()` / `etire()` pour lisser le débit) → `voix-ia/` (Kyutai, 6 prises par paragraphe, choix par score ; `synthese.sh`) → `build/timeline.js` → `core.js` (temps, rendu three.js puis habillage 2D, légendes, cartouche) + `city.js` (briques 3D) + `scenes.js` / `scenes2.js` (carte, Beauvais, plan, 9 sites, fin et boucle) → `score.mjs` (bruitages seulement : effondrements, flammes, cloches, compteurs ; **pas de musique**) → `rendu.sh` (4 parties en parallèle, −14 LUFS ; `VOIX=ia VMAX=3700 X264="aq-mode=2" ./rendu.sh cathedrales.mp4`) → `production/verif_final.py`. Rendu 3D logiciel (SwiftShader, `render.mjs` ajoute `--use-angle=swiftshader`) : ≈ 0,5 s par image.

Notes de voix : les 12 paragraphes vérifiés par transcription (Whisper) ; « 153 », « 142 », « 227 », « 1836 » lus comme des nombres, « chœur » prononcé « cœur », « Laon » « lan », « bœufs » « beuf ».

## Crédits à indiquer
Voix synthétique (Kyutai TTS, voix de référence CML-TTS, CC-BY 4.0) : activer l'étiquette « contenu généré par IA » de TikTok. Police Montserrat (SIL OFL), three.js (MIT) : licences dans `fonts/` et `vendor/`.
