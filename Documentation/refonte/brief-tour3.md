# Brief du tour 3 (12 décembre 2026) : restes, captures, tri, documentation

À lire après `CLAUDE.md`, `Documentation/refonte/brief-commun.md` et `Documentation/refonte/brief-tour2.md` (règles toujours valables : pas de pastilles, de points médians ni de puces ; pas de mention « IA » ; prix uniquement dans `src/data/devis.json`). Tout en français : textes, commentaires, commits.

Le propriétaire a demandé de terminer tout ce qui s'était arrêté en cours de route (restes listés dans `REPRISE.md`, étapes 4 à 6), puis de tout mettre en ligne.

## Organisation entre agents

- Plusieurs agents travaillent en même temps, chacun dans son périmètre (indiqué dans ton message). Ne modifie aucun fichier hors de ton périmètre ; si tu en as besoin, note-le dans ton rapport.
- Serveur de dev déjà lancé : **http://localhost:4322**. Ne l'arrête pas, ne lance pas `npm run build`, n'installe ni ne désinstalle aucun paquet. Si toutes les pages renvoient 500, dis-le dans ton rapport sans relancer le serveur.
- Captures : `scripts/capture.mjs` (passe le port 4322) ; captures avec session simulée : `tests/capture-espaces.spec.ts` (actif quand `CAPTURE_OUT` est défini). Regarde tes captures avec l'outil de lecture d'images.
- Tests : `BASE_URL=http://localhost:4322 npx playwright test <fichier> -g "<motif>" --trace off --output <ton dossier de travail>` (le dossier `test-results` est partagé : toujours `--output`).
- **Git : l'index est partagé.** Commite uniquement avec `git commit -m "..." -- <chemins explicites>` (jamais `git add -A`, `git add .` ni `git commit -a`). Messages `wip(tour3-<chantier>): …` par étape, puis `feat(tour3-<chantier>): …` ou `fix(…)`, terminés par la ligne `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Pas de push, pas de changement de branche, pas de stash. Si git répond `index.lock`, réessaie quelques secondes plus tard.
- Ne change ni les données, ni les requêtes Supabase, ni les clés `localStorage`, ni les événements `window`, ni les règles d'accès, sauf si ta tâche le demande explicitement.
- Commite au moins chaque grosse étape : le propriétaire peut couper la session à tout moment.

## Rapport final

Court : fichiers touchés, ce qui a été fait, commits, vérifications (tests, captures regardées) et leur résultat, ce qui reste ou ce qui sort de ton périmètre.
