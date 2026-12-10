# Pourquoi on écoute de la musique triste quand on est triste : brief des artistes

Même moteur, même style, même voix que l'épisode de référence (dossier voisin `../04-anecdotes-animaux-2/`, terminé : on peut y lire `sc_*.js` pour des exemples de plans et de sprites, et `son_*.md` pour des exemples de notes de son). **Lire d'abord `GUIDE.md` (moteur, conventions, outils, pièges) et `STYLE.md` de CE dossier**, puis ce brief, qui dit ce qui change. La vidéo est verticale (1080 × 1920, 30 i/s), pixel art 270 × 480 agrandi ×4, palette fixe, tout dessiné en JavaScript ; ambiance **nature**, couleurs vives, plans pleins, tout bouge. La timeline de la voix (temps de chaque mot) est dans `build/timeline.js` : **tout se cale sur `wt()` / `wt1()` / `P.<id>`, jamais sur des secondes écrites en dur** (la timeline peut être provisoire au début, puis recalée par la vraie voix : vos plans suivront).

## Qui fait quoi

| Segment | Fichier | Phrases | Préfixe de sprites |
|---|---|---|---|
| `intro` | `sc_intro.js` | i1, i2, i3 | `in_` / `fn_` |
| `paradoxe` | `sc_paradoxe.js` | a1, a2, a3 | `pa_` |
| `enquete` | `sc_enquete.js` | b1, b2 | `en_` |
| `benefices` | `sc_benefices.js` | c1 | `be_` |
| `securite` | `sc_securite.js` | d1, d2 | `se_` |
| `fin` | `sc_fin.js` | fin, fin2 | `in_` / `fn_` |

- **LE PARADOXE** (case 1/4, « 1/4 ABSURDE ») : segment `paradoxe`, fichiers `sc_paradoxe_sprites.js`, `sc_paradoxe.js`, `son_paradoxe.md`.
- **L'ENQUETE** (case 2/4, « 2/4 772 PERSONNES ») : segment `enquete`, fichiers `sc_enquete_sprites.js`, `sc_enquete.js`, `son_enquete.md`.
- **LES BENEFICES** (case 3/4, « 3/4 QUATRE ») : segment `benefices`, fichiers `sc_benefices_sprites.js`, `sc_benefices.js`, `son_benefices.md`.
- **SANS DANGER** (case 4/4, « 4/4 EMPATHIE ») : segment `securite`, fichiers `sc_securite_sprites.js`, `sc_securite.js`, `son_securite.md`.

Le HUD (cases du carnet en haut à gauche) est dans `cadre.js` : `hudTracker(k, fait, p)` et `hudLieu(k, nChars)`, `ICONES[k]` à définir par chaque artiste. Le scientifique (`drawScientist(cx, cy, s, t, { hairStyle: 'curlyFade', … })`, `scientist.js`) garde la coiffure de l'auteur ; l'accroche, la finale et la sortie (`outro.js`) sont faites par le chef de projet.

## Texte exact de la voix (à illustrer, mot pour mot)

- i1 : « Tu viens de passer une journée difficile. »
- i2 : « Et pourtant, tu lances la chanson la plus triste de ta playlist. »
- i3 : « Pourquoi? »
- a1 : « Ça semble absurde. »
- a2 : « Quand on a mal, on devrait chercher de la joie, pas des larmes. »
- a3 : « Mais des chercheurs se sont posé la question, et leurs réponses sont étonnantes. »
- b1 : « Dans une grande enquête auprès de plus de sept cents personnes, plus de la moitié disaient écouter de la musique triste quand elles étaient tristes. »
- b2 : « Et ce que cette musique leur faisait ressentir, ce n'était pas surtout de la tristesse… mais de la nostalgie. »
- c1 : « Quatre bénéfices ressortaient: l'imagination, la régulation des émotions, l'empathie… et le fait qu'une chanson triste n'a aucune conséquence dans la vraie vie. »
- d1 : « Autrement dit, elle te donne le droit de ressentir ce que tu ressens, sans danger. »
- d2 : « Et les personnes les plus empathiques sont justement celles qui apprécient le plus ces morceaux. »
- fin : « Mais attention: si tu la répètes en boucle pour ressasser, elle peut entretenir la tristesse au lieu de l'apaiser. »
- fin2 : « Alors, la prochaine fois… quelle chanson triste t'a déjà sauvé? »

## Faits (à respecter ; ne rien afficher qui contredise la voix)

*(à compléter par le chef de projet avant de lancer les artistes : pour chaque animal, les faits vérifiés, les étiquettes permises, ce que le texte simplifie. Modèle : section « Faits » de `../04-anecdotes-animaux-2/BRIEF-EP2.md` et `faits.md`.)*

## Plans suggérés (découpables autrement ; chaque coupe 0,05 à 0,15 s avant un début de mot)

*(à compléter : pour chaque segment, 6 à 7 plans, un événement visuel par idée de la voix ; modèle : section « Plans suggérés » de `../04-anecdotes-animaux-2/BRIEF-EP2.md`. Chaque anecdote a un « mais comment ? » et une image que personne n'a vue ; un plan de planche du carnet (coupe, schéma) pour le mécanisme ; la case du carnet cochée à la fin de l'anecdote.)*

## Vocabulaire des événements de bruitage

Celui du GUIDE.md §4 (`valide.mjs` connaît la liste : `VOCAB`). Un événement par chose visible, à l'instant exact de l'image. Un type nouveau doit être ajouté à `VOCAB` (valide.mjs) ET sonorisé dans `score.mjs`.

## Livrables et règles (comme dans le GUIDE.md)

Votre fichier de sprites (`sc_<clé>_sprites.js`) : l'animal et ses accessoires, dessinés **d'abord** et vérifiés en image (planche de poses, cycle de mouvement en bande), puis `sc_<clé>.js` avec les plans (`build<Clé>(S)`), puis `son_<clé>.md` (pour CHAQUE plan : ce qu'on voit, l'ambiance continue souhaitée, les événements avec leur instant, l'intention musicale). N'écrivez que vos fichiers (voir GUIDE.md §1) ; les besoins communs vont dans `demandes_<clé>.md`. Contrôles finaux : `node solo.mjs <clé>` ; `node valide.mjs <clé>` sans avertissement ; `PAGE=solo_<clé>.html OUT=build/<clé> node check.mjs 6` : erreurs : 0 ; `PAGE=solo_<clé>.html node bords.mjs` : aucun texte hors cadre ; images regardées (outil Read) au début, au milieu et à la fin de chaque plan et en bande pour les mouvements, **à taille réelle et à 1/4** (`node still.mjs` fait une image pleine définition, recadrable). Le sujet au-dessus de y = 355 (sous-titres à y ≈ 375, rien d'essentiel en bas), ≤ 2 étiquettes à l'écran, chaque plan ≤ 300 ms par image. **Ni commit ni push.** La machine a 4 cœurs partagés entre les agents : `node check.mjs` avec un pas de 8 ou plus, au plus 8 images par passe ; ne pas lancer de longues commandes en avant-plan. Rendre compte en français, précisément (ce qui est fait, ce qui reste imparfait).

**Qualité attendue** (celle des épisodes précédents) : silhouette lisible à la taille d'une vignette de téléphone, animaux dessinés d'après leurs formes réelles, aucune expression accidentelle, rien d'immobile plus de 0,5 s, lumière naturelle cohérente (contre-jour, ombre portée, liseré), coupes franches, jamais un petit sujet qui flotte.
