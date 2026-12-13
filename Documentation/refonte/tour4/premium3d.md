# Agent « 3D Premium » : une voiture fluide à la place de la roue

Commits : `feat(tour4-premium3d): …`. Lire aussi `src/components/premium/CLAUDE.md` et `Documentation/refonte/brief-tour2.md` (règles de la 3D).

## Périmètre

`src/components/premium/AutoAtelier.astro`, `atelier3d.ts`, `atelier-voiture.ts` (anciens `AutoFrein.astro` et `frein3d.ts`, supprimés), tout nouveau fichier de `src/components/premium/` pour ce moment fort, `src/pages/demo-premium/index.astro` (section concernée), `src/styles/premium.css` (règles de cette section seulement ; le curseur Premium appartient à l'agent curseurs), `public/images/premium/` (images de repli), `src/components/premium/CLAUDE.md`.

## Demande du propriétaire

La section 3D « Une roue avant, pièce par pièce » de l'accueil Premium (garage) **saccadait sur son PC** : il veut que ce soit fluide sur n'importe quel appareil, même sans bonne carte graphique. Et une roue n'est pas cohérente : « à la limite une voiture ». Attendu :
1. Mesures « avant » (triangles, matériaux, environnement, ombres, taille du canvas, rendus par défilement, travail par événement de défilement), en CPU ralenti ×4 via CDP.
2. Une **voiture** low-poly soignée construite dans le code (direction « fiche technique » : carbone, blanc cassé, un seul rouge), qui tourne sur un pont ; des repères montrent 3 ou 4 points d'intervention (pneus et freins, vidange et moteur, diagnostic électronique, carrosserie ou climatisation), la liste à gauche suit l'étape ; contenus et prix repris de la config.
3. **Performance** : quelques milliers de triangles au plus, géométries partagées, pas de `RoomEnvironment` ni carte d'environnement, éclairage simple, pas d'ombres temps réel (ombre de contact en texture), `antialias` seulement à densité 1, densité de pixels ≤ 1,25, un rendu par image au plus (requestAnimationFrame qui regroupe les défilements), rien de lourd dans les gestionnaires de défilement, arrêt hors écran, `powerPreference: 'low-power'`. **Garde** : si la médiane des 20 premières images dépasse 24 ms, ou si `hardwareConcurrency <= 4` ou `deviceMemory <= 4`, bascule sans à-coup sur le repli.
4. Repli (mobile, mouvement réduit, pas de WebGL, appareil lent) : dessin SVG de la même voiture avec repères numérotés et liste complète, sans grand vide.
5. Mesures « après » dans les mêmes conditions ; viser moins de 16 ms par image.

## État au 13/12/2026

Fait (`ce0a81b`, marqué wip) : berline low-poly sur pont (`AutoAtelier.astro`, `atelier3d.ts`, `atelier-voiture.ts`), dessin SVG de repli, garde de performance ; `frein3d.ts` et `AutoFrein.astro` supprimés.

À finir :
- mesures avant/après écrites dans le rapport (les chiffres « avant » ont été pris dans le dossier de travail de l'agent : les reprendre sur `git show ce0a81b^` si perdus) ;
- captures de la section à 5 positions de défilement (bureau), repli mobile, mouvement réduit ; aucune erreur console ; pas de débordement horizontal ;
- `BASE_URL=http://localhost:4322 npx playwright test -g "[Pp]remium" --trace off --output <dossier>` ;
- `src/components/premium/CLAUDE.md` à jour (le coordinateur remplace `premium/frein3d.ts` dans le CLAUDE.md racine) ;
- commit final sans « wip ».

## Reprise (pause du 13/12/2026)

Commité : `ce0a81b` (voiture, repli SVG, garde) et `762e887` (wip : réglages d'`AutoAtelier.astro` faits après les mesures). Mesures « après » terminées au moment de l'arrêt ; dernier résultat connu : en CPU ralenti, la garde voit une médiane de 33 ms et 50 ms et bascule bien sur le repli. Les chiffres détaillés sont restés dans le dossier de travail temporaire de l'agent (perdu) : si besoin, remesurer rapidement (CDP `Emulation.setCPUThrottlingRate` ×4 et ×1, médiane des temps d'image) avant/après via `git stash`-free : comparer `ce0a81b^` et `HEAD` dans deux checkouts n'est pas nécessaire, mesurer seulement l'état actuel et noter les chiffres « avant » de la roue si disponibles, sinon l'indiquer.

Reste à faire :
1. Relire `git show 762e887` et finir ce réglage.
2. Mesurer l'état actuel sans ralentissement (objectif moins de 16 ms par image) et avec ×4 (la garde doit basculer sans à-coup).
3. Captures (bureau à 5 positions de défilement, mobile, mouvement réduit), aucune erreur console, pas de débordement.
4. `BASE_URL=http://localhost:4322 npx playwright test -g "[Pp]remium" --trace off --output <dossier>`.
5. `src/components/premium/CLAUDE.md` à jour (AutoAtelier, atelier3d.ts, atelier-voiture.ts, garde, repli). Commit final `feat(tour4-premium3d): …` sans « wip ». Rapport avec les chiffres.
