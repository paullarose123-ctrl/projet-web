# État d'avancement (à mettre à jour à chaque étape ; sert de reprise si la session est coupée par la limite d'usage)

Vidéo : « L'homme qui a vendu la tour Eiffel » (Victor Lustig, Paris 1925), script de l'auteur dans `script.md`, même moteur, même voix (CML-TTS 928) que l'épisode 2.

## Fait
- Squelette généré (`../nouvel-episode.mjs`), `BRIEF.md`, `STYLE.md`, `faits.md` écrits.
- Voix : `build/voix_lustig.sh` (journal `build/voix_log.txt`) : préparation, synthèse 4 prises/paragraphe (≈ 25 à 40 min), choix des prises, alignement ; à la fin `build/timeline.*` est la vraie timeline (vérifier : `grep -c cml928 build/timeline.js`). Si des paragraphes sont mauvais : relancer la synthèse pour ceux-là (`--takes 8 --seed 2`).
- Vague 1 d'artistes (sprites) lancée : `sc_lustig_sprites.js` (`lu_`), `sc_paris_sprites.js` (`pa_`), `sc_hotel_sprites.js` (`ho_`).

## Reste à faire (dans l'ordre)
1. Vague 2 : plans par segment (`sc_idee.js`, `sc_faux.js`, `sc_piege.js`, `sc_honte.js`) écrits par les mêmes artistes (message) quand leurs trois API existent ; accroche `sc_intro.js` et fin `sc_fin.js` par le chef de projet.
2. Son : adapter `score.mjs` (agent), notes `son_<segment>.md`.
3. Assemblage : `node valide.mjs`, `node check.mjs 6`, `node bords.mjs`, `node sheet.mjs`.
4. Rendu : `VOIX=ia PY=<python> ./rendu.sh lustig-tour-eiffel.mp4`, puis `production/verif_final.py`.
5. Livraison (mp4 ≤ 30 Mo), titre et description TikTok, README/CONCEPT.
Voir `PROCEDURE.md` pour les commandes. Économie d'usage : ne pas lancer plus de 3 agents à la fois, committer souvent, ne pas relire les gros fichiers.

## Version voix B (refaite à la demande de l'auteur)
Même film, même script, mêmes pauses : seule la voix change (CML-TTS 1770, celle des vidéos 6 et 7, au lieu de CML-TTS 928). `build/voix_b.sh` refait la voix ; `build/ext/cml1770/` garde les paragraphes retenus ; `build/timeline.*` est maintenant celle de la voix B (voix 57,4 s, film 63,5 s au lieu de 65,5 s). L'ancienne timeline (voix 928) reste dans l'historique git (`build/ext/cml928/`).
Rendu : `lustig-tour-eiffel-voix-b.mp4` (63,5 s, 15,6 Mo, −13,9 LUFS, crête vraie −2,6 dBFS, 179/180 mots relus à leur place ; seul écart : « À » lu « A »). Deux plans durent 0,76 et 0,79 s (limite 0,8 s) : sans conséquence visible.
Voix synthétique : étiquette « contenu généré par IA » ; crédit « Kyutai TTS, voix CML-TTS (CC-BY 4.0) ».
Correction « mille neuf cent vingt-cinq » (retour de l'auteur : la voix B disait « va-sa »). Whisper relit « 1925 » même quand les nasales sont avalées : le contrôle par transcription ne voit pas ce défaut. Mesure ajoutée : transcription en phonèmes (wav2vec2 xlsr-53 espeak, `facebook/wav2vec2-xlsr-53-espeak-cv-ft`) ; attendu « m i l n ə f s ɑ̃ v ɛ̃ s ɛ̃ k ». Sur 28 prises du paragraphe 1, 3 sont correctes (t1, t19, t21) ; retenue : t21. `voix-ia/preparer.py` fait lire « vingt cinq » (sans trait d'union) par le moteur, le sous-titre garde « 1925 ». Dernier rendu : 63,3 s, −13,9 LUFS, 179/180 mots.
