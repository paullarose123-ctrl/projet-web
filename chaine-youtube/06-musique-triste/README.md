# Vidéo 6 : « Pourquoi on écoute de la musique triste quand on est triste »

Vidéo verticale (1080 × 1920, 30 i/s, ≈ 62 s) de la chaîne Raisins, dans un **nouveau style vectoriel sombre** (inspiré, pour le look seulement, d'une vidéo de référence : fond presque noir, mannequin crème sans visage, un accent violet, texte en haut avec mots à venir en gris, barre de progression en bas). Voix : CML-TTS 1770 (« voix B »), voix de synthèse.

Fichier livré : `musique-triste.mp4` (non versionné : `*.mp4` est ignoré ; se refait avec `VOIX=ia PY=<python> ./rendu.sh musique-triste.mp4`).

| | |
|---|---|
| `script.md`, `../_idees/06-musique-triste.md` | le script (texte exact), les faits vérifiés et les réserves, l'analyse du style de référence |
| `voix.py`, `voix-ia/`, `build/ext/cml1770/`, `build/timeline.*` | texte, synthèse Kyutai, prises retenues, timeline réelle ; `build/voix_musique.sh` refait la voix |
| `vec.js` | moteur vectoriel : toile 1080 × 1920 dessinée en unités 540 × 960, légendes (mots dits en blanc, à venir en gris, mots clés en violet), barre de progression, fondus entre scènes |
| `man.js` | le mannequin (profil, squelette à deux os, marche sans glissement, assis, casque et fil violet) et quelques accessoires |
| `scenes.js` | les onze scènes calées sur la voix (wt) et la sortie « RAISINS » vectorielle, les événements de bruitage |
| `score.mjs` | musique (la chanson triste : la mineur – fa – do – sol, 72 bpm), ambiances (rue, pluie), bruitages synthétisés ; `rendu.sh` mixe, −14 LUFS |
| `multi.mjs`, `still.mjs` | planche d'images à des instants donnés ; une image pleine définition |

Mentions : voix de synthèse (étiquette « contenu généré par IA ») ; voix de référence CML-TTS (CC-BY 4.0 : mentionner « CML-TTS ») ; musique et bruitages synthétisés par code.
Faits : enquête de Taruffi et Koelsch (2014, 772 personnes) ; voir `../_idees/06-musique-triste.md` pour les réserves.
