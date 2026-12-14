# Vidéo 9 — « Hexagone » de Renaud : pourquoi cette chanson marque encore

Une seule vidéo, ≈ 46 s, 1080×1920, 30 i/s (`hexagone.mp4`, non suivi par git : se refait avec `rendu.sh`).

## Parti pris
- **Format** : l'explication « pourquoi ça marche » du TikTok de référence (accroche, trois raisons numérotées, chute), sans l'appel à s'abonner (consigne : pas d'abonnement). Dernière image : une question (« quel couplet est encore vrai aujourd'hui ? ») qui reboucle sur le début.
- **Design** : inspiré du deuxième design envoyé (illustration à plat, Paris sous la pluie, réverbères qui cadrent l'image, **mots géants Anton blancs cernés de noir avec le mot clé en rouge, au centre bas**). Fil rouge : un **nid d'abeilles de 12 alvéoles** (un hexagone = « l'Hexagone », un couplet par mois). **Un personnage qui représente Renaud** (buste dessiné en code, caricature stylisée : blouson de cuir, bandana rouge à pois, cigarette, cheveux sombres ; ce n'est pas un portrait ressemblant) apparaît dans quatre scènes : il gratte la guitare sur la pochette (« Renaud, sur son premier album »), chante devant le micro puis se tait quand l'antenne s'éteint (« France Inter refuse »), réécrit le couplet au crayon (« Renaud la réécrit »), hausse les épaules devant les alvéoles (« quel couplet est encore vrai ? »). Le reste est en objets (poste de radio, disque, micro, feuille, képi, marteau, drapeaux). Police Anton (OFL, `fonts/`).
- **Musique** : synthétisée ici (guitare nylon par corde pincée, anches de musette, brosses, pluie, craquements de disque). Aucun extrait de la chanson, aucune parole citée.
- Voix : la même que les vidéos 6 à 8 (voix B, CML-TTS 1770, Kyutai TTS 1.6B). Étiquette « contenu généré par IA ».

## Script (≈ 105 mots)
En 1975, une chanson sur la France est interdite d'antenne. Son titre : Hexagone. Son auteur : Renaud, sur son tout premier album. Pourquoi est-elle restée dans toutes les têtes ? Trois raisons.
Première raison : douze couplets, douze mois, toute une année de France. Février, la police. Mars, la peine de mort. Septembre, le Chili.
Deuxième raison : elle dit ce que la radio n'ose pas dire. Résultat, France Inter refuse de la passer.
Troisième raison : elle ne vieillit pas, parce que Renaud la réécrit. Quand la peine de mort est abolie, le couplet de mars change. En 2007, une nouvelle version cite la Colombie. Des rappeurs ont même repris Renaud, sur un album dont le titre finit par : rien n'a changé.
Et toi, quel couplet est encore vrai aujourd'hui ? Dis-le en commentaire.

## Faits, sources et réserves (lus le 14/12/2026)
- **Sortie** : « Hexagone » figure sur *Amoureux de Paname* (1975, Polydor), premier album de Renaud (Wikipédia FR « Hexagone (chanson) » ; Wikipédia EN pour la date du 3 avril 1975 : une seule fiche).
- **Douze couplets, un par mois** : Wikipédia FR (« douze vignettes » selon l'historien Ivan Jablonka) et, pour la structure seulement, le texte de la chanson (chaque couplet commence par son mois, 4 refrains). Février : Charonne (répression policière) ; mars : la peine de mort (une exécution dans l'Espagne franquiste, la guillotine) ; septembre : l'Amérique latine, le Chili de Pinochet (Wikipédia FR ; le texte nomme Santiago, pas « Chili »).
- **« France Inter refuse de la passer »** : Wikipédia FR (« interdite d'antenne sur France Inter ») et *La Libre* (2002). Un miroir de Wikipédia associe l'interdiction à la visite du pape Paul VI en 1975 : **non retenu**, pas de seconde source ; la date et la durée de l'interdiction ne sont pas précisées.
- **Réécrite** : le couplet de mars change après l'abolition de la peine de mort (loi du 9 octobre 1981, connaissance générale) ; la version live de 2007 (single, album *Tournée Rouge Sang*) cite la Colombie et Álvaro Uribe (Wikipédia FR).
- **Rappeurs** : *Hexagone 2001… rien n'a changé*, album de reprises de Renaud par des rappeurs (Wikipédia FR, **source unique**) : d'où « un album dont le titre finit par : rien n'a changé ».
- Autre source, **contradictoire en apparence** : une page parle de « quatre couplets, un par saison » : en fait quatre refrains, un tous les trois mois ; la structure en 12 couplets est confirmée par le texte.
- Rien n'est dit de l'orientation des Français ou des candidats : la vidéo décrit la chanson, pas un jugement politique. Les titres de chanson et les noms propres sont cités ; aucune parole n'est reproduite.

## Fabrication
`voix.py` (script, pauses, `PAUSE_K = 0.62`) → `voix-ia/` (Kyutai, 6 prises par paragraphe, choix par score) → `build/timeline.js` → `flat.js` (décor et objets à plat) + `scenes.js` (10 scènes) + `vec.js` (moteur, légendes Anton) → `score.mjs` → `rendu.sh` → `production/verif_final.py`.

Notes de voix : « mille neuf cent soixante-quinze » et « deux mille sept » vérifiés par phonèmes (wav2vec2 espeak) ; les 5 « écarts » de `choisir_prises` sur ces deux paragraphes sont dus à Whisper qui écrit « 1975 » / « 2007 » en chiffres, pas à la voix.

## Crédits à indiquer
Voix synthétique (Kyutai TTS, voix de référence CML-TTS, CC-BY 4.0) : activer l'étiquette « contenu généré par IA » de TikTok.
