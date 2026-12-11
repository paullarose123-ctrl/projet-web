# Vidéo 7 — « Tu n'es pas fainéant, tu es en hiver »

Une seule vidéo, 39,3 s, 1080×1920, 30 i/s (`hiver.mp4`, non suivi par git : se refait avec `rendu.sh`).

## Parti pris (d'après les deux vidéos de référence qui ont marché)
- Le texte parle du spectateur (« tu »), accroche en 1 s, une idée, une chute qui boucle sur le titre.
- Style filaire néon : bonhomme de lignes, bleu glace + ambre sur fond noir, **un mot géant par phrase**, sous-titres en haut (karaoké), rien en bas (zone TikTok).
- Provocation légère (« tu te trompes de coupable »), aucune insulte, **pas d'appel à s'abonner**, pas d'outro : la dernière image est « HIVER » et la vidéo reboucle.
- Voix : la même que la vidéo 6 (voix B, CML-TTS 1770, Kyutai TTS 1.6B, voix synthétique).

## Script (114 mots)
Chaque matin d'hiver, tu te traites de fainéant ? Tu te trompes de coupable.
Tu te lèves : il fait nuit. Tu rentres : il fait nuit. À Paris, en décembre, il y a à peine huit heures de jour.
Moins de lumière le matin, et ta mélatonine, l'hormone du sommeil, traîne : c'est l'explication la plus répandue.
Et regarde : des peuples sans électricité dorment environ une heure de plus en hiver. Ton corps suit les saisons. C'est ton agenda qui les ignore.
Alors demain, sors dehors dès le matin. Même sous les nuages.
Et si ça devient lourd, chaque année, va en parler à un médecin : ça s'appelle la dépression saisonnière.
Tu n'es pas fainéant. Tu es en hiver.

## Faits et réserves
- Paris, solstice : ≈ 8 h 18 de jour (tables d'éphémérides).
- Mélatonine et lumière du matin : explication la plus répandue, **non démontrée** (d'où « la plus répandue »).
- Yetish et al., 2015, *Current Biology* : San, Tsimane (et Hadza, plus limité) dorment environ une heure de plus l'hiver ; petits échantillons, la température est suspectée.
- Dépression saisonnière : 1 à 10 % selon la latitude ; la luminothérapie du matin est le traitement de première intention, mais elle se discute avec un médecin (maladies des yeux, médicaments). Vitamine D : preuves non concluantes, non citée.

## Fabrication
`voix.py` (script + pauses, `PAUSE_K = 0.62`) → `voix-ia/` (synthèse Kyutai, prises, choix) → `build/timeline.js` → `scenes.js`/`neon.js`/`man.js` (dessin) → `score.mjs` (musique, vent, bruitages) → `rendu.sh` (rendu 4 processus, mixage, −14 LUFS, x264) → `production/verif_final.py`.

Contrôle final : −13,8 LUFS, crête vraie −2,3 dBFS, 114/116 mots relus par Whisper à leur place (les 2 écarts sont « À »→« A » et « huit »→« 8 »). Le son n'a pas été écouté par un humain ici : mesures seulement.

## Crédits à indiquer
Voix synthétique (Kyutai TTS, voix de référence CML-TTS, CC-BY 4.0) : activer l'étiquette « contenu généré par IA » de TikTok.
