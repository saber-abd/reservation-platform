# Agent « nouveau client » : générer un site client depuis une démo

Commits : `docs(tour4-client): …`. Lire aussi `Documentation/architecture_par_demo.md`, les `CLAUDE.md` de `src/components/{standard,premium,diamant}/`, `Documentation/guide_pas_a_pas.md`.

## Périmètre

`Documentation/nouveau-client/` et, dans le CLAUDE.md racine, une seule ligne qui y renvoie. Aucun fichier de code : si le code rend une étape difficile, le décrire dans le rapport (proposition), sans le changer.

## Demande du propriétaire

« Lorsque j'ai un client, juste lancer le CLAUDE.md avec les spécifications du client, les textes qu'il souhaite, etc., et que ça me génère directement le site. » Le kit :
1. **Une fiche client à remplir par formule** (`fiche-standard.md`, `fiche-premium.md`, `fiche-diamant.md`), dans l'ordre d'un rendez-vous : nom commercial, métier, adresse, horaires, téléphone, email, réseaux, textes (accroche, présentation, histoire, valeurs), prestations (nom, description, durée, prix, catégorie), photos, couleurs et ambiance, logo, domaine, options du devis, mentions légales (raison sociale, SIRET, hébergeur…), comptes (email du pro, équipe Diamant), Google Agenda. Pour chaque champ : où il atterrit dans le code (fichier et clé exacte, vérifiés par grep).
2. **Le mode d'emploi pour Claude** (`Documentation/nouveau-client/CLAUDE.md`) : étapes précises pour produire le site du client à partir de la démo de sa formule (méthode pour un site indépendant de la démonstration : dépôt séparé, données Supabase séparées ou `tag_bd`, variables d'environnement, Cloudflare, domaine), remplacement des contenus, couleurs (jetons CSS), images (`SOURCES.md`, `scripts/optimize-image.mjs`), retrait de ce qui est propre à la démonstration (bandeaux « démo », comptes de démo, aperçus fictifs, liens vers la page commerciale), mentions légales, vérifications (build, tests à adapter, captures), mise en ligne, actions manuelles du propriétaire (Supabase, Google, EmailJS, domaine). Rappeler : pas de pastilles ni points médians, pas de mention d'IA, ton sobre, mouvement réduit et mobile.
3. **Une fiche exemple remplie** (`fiche-exemple-premium.md`, un garage fictif).
4. Une ligne dans le CLAUDE.md racine : « Nouveau client : voir `Documentation/nouveau-client/` ».

## État au 13/12/2026

Fait : `e557a0d` (mode d'emploi `CLAUDE.md`), `3f8a56e` (trois fiches).

À finir : `fiche-exemple-premium.md` ; la ligne du CLAUDE.md racine ; revérifier par grep chaque chemin et clé cités (le nom de l'entreprise est maintenant AG2I et les prix 700 / 1 100 € HT / Diamant sur devis : ne pas citer d'anciens prix ; la 3D Premium est désormais `AutoAtelier.astro` / `atelier3d.ts`) ; rapport avec la liste des points du code qui gêneraient la génération d'un site client (contenus en dur, liens vers la démo, etc.).
