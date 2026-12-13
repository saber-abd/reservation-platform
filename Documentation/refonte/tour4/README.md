# Tour 4 : fiches des agents

Une fiche par chantier. Pour reprendre dans une nouvelle session, lancer un agent par fiche avec ce message :

> Lis `CLAUDE.md`, `Documentation/refonte/brief-tour3.md` (règles d'organisation entre agents), puis `Documentation/refonte/tour4/<fiche>.md`. Reprends le chantier là où il en est (regarde `git log` et `git status` pour tes fichiers), termine-le, vérifie, commite avec `git commit -m "…" -- <chemins>`, puis fais ton rapport final.

| Fiche | Chantier | État au 13/12/2026 |
|---|---|---|
| `commercial.md` | Page commerciale : nom AG2I, prix, TVA, devis, légende des captures | **TERMINÉ** (`56eacaa`, `f1c5f97`) ; restes au propriétaire : voir `commercial.md` |
| `curseurs.md` | Curseurs des quatre sites | modifications non commitées dans l'arbre |
| `premium3d.md` | 3D de l'accueil Premium : voiture au lieu de la roue, performance | commit `ce0a81b` (wip) ; mesures, vérifications et docs à finir |
| `nouveau-client.md` | Kit « nouveau client » | `e557a0d` (procédure) et `3f8a56e` (fiches) ; fiche exemple et ligne du CLAUDE.md racine à finir |

Règles communes (rappel) : serveur de dev partagé `npx astro dev --port 4322` ; Playwright avec `--output <dossier perso>` ; jamais `git add -A` ni `git commit -a` ; ne pas lancer `npm run build` (le coordinateur le fait à la fin, il casse le serveur de dev) ; aucune mention d'IA ; pas de pastilles, badges, points médians ni puces décoratives ; prix uniquement dans `src/data/devis.json` ; ne jamais lire ni commiter `.env`, `.dev.vars`.

Après les quatre chantiers, le coordinateur : relit les diffs, `npm run build`, relance le serveur, `BASE_URL=http://localhost:4322 npx playwright test --trace off --output <dossier>`, met à jour `REPRISE.md` (section Tour 4) et le CLAUDE.md racine, pousse `refonte-graphique` puis avance `main`.
