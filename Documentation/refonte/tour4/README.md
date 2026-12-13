# Tour 4 : fiches des agents

Une fiche par chantier. Pour reprendre dans une nouvelle session, lancer un agent par fiche avec ce message :

> Lis `CLAUDE.md`, `Documentation/refonte/brief-tour3.md` (règles d'organisation entre agents), puis `Documentation/refonte/tour4/<fiche>.md`. Reprends le chantier là où il en est (regarde `git log` et `git status` pour tes fichiers), termine-le, vérifie, commite avec `git commit -m "…" -- <chemins>`, puis fais ton rapport final.

| Fiche | Chantier | État au 13/12/2026 |
|---|---|---|
| `commercial.md` | Page commerciale : nom AG2I, prix, TVA, devis, légende des captures | **TERMINÉ** (`56eacaa`, `f1c5f97`) ; restes au propriétaire : voir `commercial.md` |
| `curseurs.md` | Curseurs des quatre sites | **TERMINÉ** (`eff88fb`, `3913dc3`, `7613137`) |
| `premium3d.md` | 3D de l'accueil Premium : voiture au lieu de la roue, performance | **TERMINÉ** (`ce0a81b`, `762e887`, `ff4cd78`) ; chiffres dans `REPRISE.md`, section Tour 4 |
| `nouveau-client.md` | Kit « nouveau client » | **TERMINÉ** (`e557a0d`, `3f8a56e`, `e46308d`) ; points du code à traiter : voir `nouveau-client.md` |

Règles communes (rappel) : serveur de dev partagé `npx astro dev --port 4322` ; Playwright avec `--output <dossier perso>` ; jamais `git add -A` ni `git commit -a` ; ne pas lancer `npm run build` (le coordinateur le fait à la fin, il casse le serveur de dev) ; aucune mention d'IA ; pas de pastilles, badges, points médians ni puces décoratives ; prix uniquement dans `src/data/devis.json` ; ne jamais lire ni commiter `.env`, `.dev.vars`.

Après les quatre chantiers, le coordinateur : relit les diffs, `npm run build`, relance le serveur, `BASE_URL=http://localhost:4322 npx playwright test --trace off --output <dossier>`, met à jour `REPRISE.md` (section Tour 4) et le CLAUDE.md racine, pousse `refonte-graphique` puis avance `main`.

## État au moment de la pause (13/12/2026, fin de session)

Agents arrêtés à la demande du propriétaire, tout est commité (rien en cours dans l'arbre). Dans la nouvelle session, ne relancer que deux agents : **curseurs** et **premium3d** (fiches ci-dessus, sections « Reprise »). Commercial et nouveau client sont terminés. Ensuite, le coordinateur fait l'étape finale (build, suite complète, docs racine, push).

## Fin du tour 4 (13/12/2026, session suivante)

Curseurs et 3D Premium terminés par les agents relancés ; build réussi, suite complète 159/159. Bilan et restes : `Documentation/refonte/REPRISE.md`, section Tour 4.
