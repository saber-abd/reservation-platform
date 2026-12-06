# Brief du tour 2 (6 décembre 2026) : sans badges, nouvelles interactions, tableau de bord Diamant

À lire après `brief-commun.md` (même dossier), dont toutes les règles restent valables sauf celles modifiées ici. Lis aussi `CLAUDE.md` à la racine.

## La demande du propriétaire (ses mots, résumés)

1. « Tous les tags bleus, rouges, etc. qu'il y a partout dans les petits bandeaux qui bougent, dans la page de garde… enlève-les, ça fait trop IA. Remplace-les par autre chose. Je ne veux plus les petits points, les points médians. Les petits badges, ça fait trop IA. »
2. « Amuse-toi » : nouvelles galeries, nouvelles technologies dans les sites. Changer le curseur de la souris, tester de nouveaux visuels, de nouvelles techniques de défilement, par exemple **la peinture** (un visuel qui se peint au défilement) ou **un objet en 3D qui tourne ou bouge selon le défilement**, sur l'accueil commercial ou dans les démos. Il veut pouvoir les tester. Chaque effet doit rester adapté au type de démo.
3. Tableau de bord Diamant : meilleure structure, plus sobre, plus simple à utiliser, plus moderne (technologie et codes actuels des sites de designers).

## 1. Ce qu'il faut retirer, partout dans ton périmètre

- **Pastilles, badges, étiquettes, puces colorées** : `rounded-full` + petit `px-*` + fond coloré autour d'un mot, « chips » décoratives, petites étiquettes en capitales espacées au-dessus des titres (surtitres / « eyebrows »), points colorés devant un mot, point qui pulse.
- **Points médians `·`** et puces `•` utilisés comme séparateurs (dans les textes, les bandeaux défilants, les méta-informations, les pieds de page, les légendes). Cherche aussi `&middot;`, `·`, `•`, `&bull;`, et les petits ronds dessinés en CSS (`w-1.5 h-1.5 rounded-full`, `::before` en rond).
- Bandeaux défilants : plus de séparateurs en point ni en pastille.

Par quoi les remplacer (à choisir selon le contexte, sans réintroduire un autre gadget répété partout) :
- Une virgule, une barre oblique fine ou un vrai retour à la ligne ; deux informations sur deux lignes ou dans deux colonnes avec un filet.
- Hiérarchie par la typographie : graisse, taille, italique, chiffres en exposant, numérotation éditoriale (« 01 », « 02 ») déjà présente dans certaines démos.
- Bandeaux défilants : espacement généreux, alternance romain / italique ou plein / contour, ou changement de taille entre les mots. Pas de pictogramme répété.
- Un statut fonctionnel (statut d'un rendez-vous dans un tableau de bord) peut rester, mais en texte coloré ou avec un filet à gauche, pas en pilule à point.

Le contrôle final : `grep -rn "·\|•\|&middot;\|&bull;" <tes fichiers>` ne doit plus rien renvoyer d'affiché à l'écran (les commentaires de code ne comptent pas), et aucune pilule décorative ne doit rester visible dans tes captures.

## 2. Nouvelles interactions (règles modifiées pour ce tour)

Les règles « pas de WebGL » et « pas de Three.js » de `brief-commun.md` sont levées **pour la page commerciale, Premium et Diamant**, dans ces limites :

- `three` (0.187) est installé. Import **dynamique** seulement (`const THREE = await import('three')`), déclenché quand la section approche de l'écran (IntersectionObserver), **jamais au chargement de la page**, uniquement si `(pointer: fine)` et largeur ≥ 992 px et pas de mouvement réduit. Sinon : une image ou un dessin SVG fixe à la place. Géométrie construite dans le code (pas de fichier 3D à télécharger), un seul canvas par page, `renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))`, rendu seulement quand la rotation change (pas de boucle permanente), arrêt hors écran, libération des ressources.
- **Effet peinture** : canvas 2D (pas besoin de WebGL) qui dévoile une photo par coups de pinceau, piloté par le défilement (ScrollTrigger ou `scroll()` de Motion) ou par le pointeur. Repli : la photo directement visible.
- **Curseur personnalisé** : seulement si `(pointer: fine)` et pas de mouvement réduit ; le curseur natif reste pour les champs de formulaire et le texte ; il réagit aux liens et boutons (changement de taille ou de forme, éventuellement un mot court comme « Voir » sur les images cliquables). Jamais de `cursor: none` sur toute la page sans repli : si le script ne tourne pas, le curseur normal doit rester.
- Galeries : tu peux proposer une galerie de photos d'un nouveau genre (défilement horizontal piloté par le défilement vertical, grille qui se recompose, visionneuse plein écran au clic avec navigation clavier).
- Au plus deux ou trois « moments forts » par page. Le reste sobre.
- Tout le reste de `brief-commun.md` tient : `<script>` Astro pour les animations, rien qui touche `window` au rendu serveur, mouvement réduit complet, mobile propre, pas de débordement horizontal.

## 3. Organisation entre agents

Plusieurs agents travaillent en même temps, chacun dans son périmètre (indiqué dans ton message). Ne modifie aucun fichier hors de ton périmètre. Si tu as besoin d'autre chose, note-le dans ton rapport.

- Serveur de dev déjà lancé : **http://localhost:4322** (ne l'arrête pas, ne lance pas `npm run build`, n'installe aucun paquet). Si une page renvoie 500 « fetch failed » partout, dis-le dans ton rapport sans relancer le serveur toi-même.
- `scripts/capture.mjs` vise le port 4321 par défaut : regarde le script et passe le bon port (variable ou option) ; s'il n'y en a pas, utilise une copie du script dans ton dossier de travail avec le port 4322.
- **Commits** : tu peux commiter ton travail par étapes (`git add` uniquement de tes fichiers, jamais `git add -A` ni `.`), message `wip(tour2-<chantier>): …` puis un commit final `feat(tour2-<chantier>): …`, terminés par la ligne `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Si git répond `index.lock`, réessaie quelques secondes plus tard. Pas de push, pas de changement de branche, pas de stash.
- Le propriétaire peut arrêter la session à tout moment : commite au moins toutes les grosses étapes.
- Tests : `npx playwright test` (configuration dans `playwright.config.ts`, vérifie le port qu'elle utilise). Les tests de ton périmètre doivent passer à la fin.

## 4. Rapport final

Court, pour le coordinateur : fichiers touchés, ce qui a été retiré et par quoi c'est remplacé, les nouvelles interactions (où, comment les tester), les commits, les vérifications faites et leur résultat, ce qui reste.
