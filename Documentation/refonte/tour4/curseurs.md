# Agent « curseurs »

Commits : `fix(tour4-curseurs): …`. Lire aussi les `CLAUDE.md` de `src/components/{commercial,standard,premium,diamant}/`.

## Périmètre

Uniquement les curseurs personnalisés : `src/components/commercial/curseur.ts`, `src/components/standard/StandardCursor.astro`, `src/components/diamant/DiamantCurseur.astro`, le script du curseur réticule de Premium (`src/layouts/premium/PremiumLayout.astro` ou fichier dédié), et dans `commercial.css`, `standard.css`, `premium.css`, `diamant.css` **seulement les règles du curseur**. Ne pas modifier les pages : si des attributs `data-curseur="Voir"` existent dans le HTML, ignorer leur texte dans le script.

Attention : `src/styles/commercial.css` et `src/styles/premium.css` ont aussi été modifiés par les agents commercial et Premium (déjà commités). Avant de commiter un CSS, vérifier avec `git diff <fichier>` qu'il ne contient que tes règles de curseur.

## Demandes du propriétaire

1. **Standard** : avec la souris, la flèche normale reste visible par-dessus la croix (tête de vis). Il veut **la flèche invisible et seulement le curseur spécial**. Le curseur natif n'est masqué (`cursor: none`) que quand le script a posé sa classe sur `<html>` (pointeur fin, mouvement autorisé) ; il revient dans les champs, zones éditables, `select`, la carte Leaflet, les dialogues, et quand la souris quitte la fenêtre. Même règle sur les autres sites si la flèche y reste visible en double.
2. **Partout** (commercial, Diamant, Premium, Standard) : **plus aucun texte dans le curseur** (« Voir », « Réserver », « Démo »…). Sur un élément cliquable, le curseur grossit comme aujourd'hui mais devient **un peu transparent** (disque de la couleur du site à 15-25 % d'opacité ou anneau fin) pour que le contenu reste lisible dessous. Hors éléments cliquables, apparence actuelle.
3. Garder le reste : pas de curseur sans pointeur fin ou en mouvement réduit, aucun masquage sans script.

## État au 13/12/2026

Modifications en cours, non commitées : `curseur.ts`, `DiamantCurseur.astro`, `StandardCursor.astro`, `PremiumLayout.astro`, et les quatre CSS. Relire `git diff` de ces fichiers, finir, puis :
- vérifier avec Playwright (souris sur une zone vide, un lien, un bouton, une image cliquable, un champ) sur `/`, `/demo-standard/`, `/demo-premium/`, `/demo-diamant/` : la capture ne dessine pas le curseur natif, donc vérifier `getComputedStyle(el).cursor` sur les éléments survolés ; plus de texte ; opacité réduite au survol ;
- `BASE_URL=http://localhost:4322 npx playwright test --trace off --output <dossier>` (suite complète ; signaler sans y toucher un échec dû à un autre chantier) ;
- mettre à jour la section « Animations » ou « Pièges » des `CLAUDE.md` de démo concernés (comportement du curseur) ; le coordinateur met à jour la ligne « Curseurs personnalisés » du CLAUDE.md racine.
