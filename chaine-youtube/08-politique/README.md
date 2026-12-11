# Vidéo 8 — « À qui ressemblent les candidats ? » (épisode 1 : Le Pen, Lisnard, Mélenchon)

Une seule vidéo, ≈ 51,7 s, 1080×1920, 30 i/s (`politique.mp4`, non suivi par git : se refait avec `rendu.sh`). Situation **au 11 décembre 2026** : tout est daté, la vidéo vieillit vite.

## Idée et parti pris
- Idée de l'auteur : « à quel homme ou femme politique du monde ressemblent les candidats français, en se basant sur les programmes ». Choix validés : Le Pen ↔ **Meloni**, Lisnard ↔ **Milei**, Mélenchon ↔ **Sanders** (« faut un peu qu'on soit dans la provoc »).
- La provocation est **dans le ton et l'accroche** (« Cette vidéo va énerver tout le monde », « Sans te fâcher »), jamais dans les faits : on compare des **propositions**, pas des personnes.
- Équité entre les trois : même structure (carte du candidat avec 3 propositions → « sosie » → « MAIS » avec une différence), même durée (≈ 13 s), même couleur (bleu glace pour les candidats, ambre pour les sosies étrangers), même ligne de source en bas, **ordre alphabétique** (Le Pen, Lisnard, Mélenchon). Pas d'étiquettes politiques à l'écran (« archi conservatrice », « le libéral » ont été écartées).
- Pas de visage ni de voix imitée : bonhomme filaire, drapeaux, pictogrammes. Mention finale : « Comparaison de propositions, pas un conseil de vote ». Voix B (CML-TTS 1770, Kyutai TTS) : étiquette « contenu généré par IA ».
- **Pas d'appel à s'abonner**. La dernière image (« TOI ? » + bulle de commentaire) reboucle sur l'accroche. Rythme : un battement léger (92 bpm) sous la voix jusqu'à la question finale.
- Style : filaire néon comme les vidéos 6 et 7 (`neon.js`, `man.js`), `scenes.js` neuf (drapeaux, tronçonneuse, débroussailleuse, étoile OTAN, pastilles de propositions).

## Script (≈ 133 mots)
Cette vidéo va énerver tout le monde. Trois candidats à la présidentielle : voici leur sosie dans le monde. On a lu leurs propositions.
**Le Pen** — Marine Le Pen : immigration plus stricte, priorité nationale, une Europe des nations. Son sosie : Giorgia Meloni, la Première ministre italienne. Mais sur l'Ukraine, Meloni soutient Kiev. Marine Le Pen veut arrêter l'aide financière.
**Lisnard** — David Lisnard : 200 milliards d'euros d'économies, moins d'impôts, moins d'État. Son sosie : Javier Milei, le président argentin à la tronçonneuse. Mais Lisnard préfère la débroussailleuse. Et il reste dans l'Union européenne.
**Mélenchon** — Jean-Luc Mélenchon : Smic à 1 700 euros net, retraite à 60 ans, impôt sur la fortune. Son sosie : Bernie Sanders, le sénateur américain. Mais Mélenchon, lui, veut quitter le commandement de l'OTAN.
Et toi, tu es plutôt Meloni, Milei ou Sanders ? Dis-le en commentaire. Sans te fâcher.

## Faits, sources et réserves (secondaires, lues le 11/12/2026 ; à confirmer sur les textes officiels)
- **Le Pen** : candidate, mais l'inéligibilité est en cassation (décision attendue avant avril 2027) : si elle est déclarée inéligible, la vidéo est périmée. Programme RN **non finalisé** (contre-budget du 6/10/2026 ; liste de mesures rapportée par un agrégateur). Arrêt de l'aide financière à l'Ukraine : propos rapportés par Toute l'Europe (7/12/2026), citant *Les Échos* ; Meloni soutient Kiev. Alliance Le Pen–Meloni affichée (Atreju, 6/12/2026).
- **Lisnard** : programme Nouvelle Énergie, 200 Md€/an d'économies en fin de quinquennat (80 Md€ la 1re année), « moins d'impôts » (flat tax à 25 %), reste dans l'UE ; liste détaillée des économies **non publiée** à cette date. Il préfère « la débroussailleuse » à la tronçonneuse (Sud Radio). Milei a repartagé un article de Politico sur lui ; LCP le range parmi les « émules de Milei » : la ressemblance est celle de la **ligne économique** (baisse de l'État), pas des méthodes.
- **Mélenchon** : « L'Avenir en commun » 2027 publié le 6/11/2026 (Smic à 1 700 € net, retraite à 60 ans à 40 annuités, ISF rétabli, sortie du commandement intégré de l'OTAN puis de l'organisation par étapes). Financement chiffré annoncé pour début 2027.
- **Sanders** : rencontre avec Mélenchon à New York (avril 2025, source unique : *The Spectator*). Le « mais » final laisse entendre que Sanders ne veut pas quitter l'OTAN : **non confirmé par une déclaration directe** (seul indice : le vote 95–1 du Sénat américain sur l'adhésion de la Finlande et de la Suède, 3/8/2022, où il a très probablement voté oui ; à vérifier dans le registre du vote).
- Tous les sosies sont des **ressemblances de propositions** ; aucun jugement de valeur n'est porté sur les candidats ni sur les dirigeants étrangers.

## Fabrication
`voix.py` (script + pauses, `PAUSE_K = 0.62`) → `voix-ia/` (synthèse Kyutai, 6 prises par paragraphe, choix par score) → `build/timeline.js` → `scenes.js`/`neon.js`/`man.js` (dessin) → `score.mjs` (musique, battement, vent, bruitages) → `rendu.sh` (rendu 4 processus, mixage, −14 LUFS, x264) → `production/verif_final.py`.

Prononciation : `PRONONCE` écrit les noms à la française (« Milé », « Djordja », « Sandeurs », « Beurni », « Kiève ») ; contrôle par phonèmes (wav2vec2 espeak) des paragraphes avec noms et chiffres. Paragraphe g7 : la prise choisie par le score (t0) commençait par un « é » parasite de 140 ms ; remplacée à la main par t4 (voir `build/ext/cml1770/prises_rapport.md`).

## Crédits à indiquer
Voix synthétique (Kyutai TTS, voix de référence CML-TTS, CC-BY 4.0) : activer l'étiquette « contenu généré par IA » de TikTok.
