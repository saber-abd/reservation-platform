# CLAUDE.md

Plateforme vitrine + réservation pour indépendants (coiffeur, garage…), vendue en trois formules : **Standard**, **Premium**, **Diamant**. Chaque formule a sa démo complète (site public, espace client, dashboard pro) et une page commerciale les présente. Le propriétaire communique en français : code commenté, commits et textes en français.

## Refonte graphique (tours 1 à 4 terminés le 13/12/2026)

Branche `refonte-graphique` ; ce qui est fini et vérifié a été fusionné dans `main`. État, reste à faire et historique : **`Documentation/refonte/REPRISE.md`**, à lire avant de reprendre le chantier ; règles données aux agents : `brief-commun.md`, `brief-tour2.md`, `brief-tour3.md` (même dossier). Chaque démo a son `CLAUDE.md` (`src/components/<standard|premium|diamant|commercial>/CLAUDE.md`) : le lire avant d'y toucher. Fusion dans `main` avec l'accord du propriétaire.

## Nouveau client

Nouveau client : voir `Documentation/nouveau-client/` (fiche à remplir par formule, exemple rempli, et `CLAUDE.md` : mode d'emploi pour produire le site du client dans un dépôt séparé, sans toucher à ce dépôt de démonstration).

## Stack

Astro 7 (`output: 'server'`) + îlots React 19, Tailwind 4 (`@tailwindcss/vite`), composants shadcn/base-ui, Supabase (Auth + Postgres), déploiement Cloudflare Workers (`@astrojs/cloudflare`, `wrangler.jsonc`). Animation : CSS, `motion` 14, `gsap` 3.15 (ScrollTrigger, SplitText), `lenis`, `three` 0.187 (import dynamique). Polices libres Fontsource (`@fontsource-variable/*`), importées dans les layouts.

## Commandes

```bash
npm ci                 # installer
npm run dev            # serveur local (astro dev)
npm run build          # build de production : à faire passer avant chaque push
npm run preview        # servir le build
npm run generate-types # wrangler types
npm test               # Playwright (voir « Tests et captures »)
```

Copier `.env.example` en `.env` pour le dev local.

- Astro 7 lance `astro dev` en tâche de fond hors terminal interactif : `npx astro dev --port 4322`, puis `npx astro dev status`, `logs`, `stop`. Le premier démarrage peut dépasser son délai de 30 s : relancer. Toutes les pages en 500 « fetch failed » : le processus `workerd` est mort, `stop` puis relancer.
- `npm run build` (comme une installation de paquets) casse le serveur de dev en cours : le relancer ensuite.

## Tests et captures

- Playwright (`playwright.config.ts`, `tests/`) : projets `bureau` (1440×900, tous les tests) et `mobile` (Pixel 7, `pages.spec.ts` seulement), un essai de plus en cas d'échec. Sans `BASE_URL`, `npm test` démarre `astro dev` sur le port 4321 si rien n'y répond ; avec `BASE_URL`, il vise ce serveur sans rien démarrer : `BASE_URL=http://localhost:4322 npx playwright test tests/dashboards.spec.ts -g "diamant" --output <dossier>` (`-g` insensible à la casse).
  - `tests/pages.spec.ts` : toutes les pages publiques (statut 200, titre, aucune erreur JS, pas de débordement horizontal, aucun élément resté invisible, images, mouvement réduit, plus d'AOS ni de polices sous licence).
  - `tests/dashboards.spec.ts` : espaces pro et client avec session simulée, renvoi à la connexion sans session, aperçus, réservation, compte démo en lecture seule.
  - `tests/support/supabase-mock.ts` : faux backend Supabase intercepté dans le navigateur (données fictives par démo, rôles `pro` / `client` / `anonyme`) ; `tests/support/routes.ts` : liste des routes testées, à tenir à jour.
- Capture d'une page : `node scripts/capture.mjs demo-diamant/ <sortie.png> [--full] [--mobile] [--scroll=1800] [--reduced]` (chemin sans barre initiale sous Git Bash, `home` pour la racine, `BASE_URL` sinon port 4321) ; affiche statut, hauteur, débordement, erreurs console. Regarder l'image ensuite.
- Espaces connectés : `CAPTURE_OUT=<dossier> CAPTURE_DEMO=diamant CAPTURE_ROLE=pro CAPTURE_PATHS="dashboard/,dashboard/clients" npx playwright test tests/capture-espaces.spec.ts --project=bureau` (inactif sans `CAPTURE_OUT`).
- Captures de la page commerciale : `scripts/captures/` (`captures.mjs` puis `encoder.mjs`, voir `src/components/commercial/CLAUDE.md`). Photo distante en AVIF + WebP : `node scripts/optimize-image.mjs "<url>" public/images/<démo> <nom> [largeurs]`.

## Structure

- `src/pages/` : page commerciale (`index.astro`, `devis`, `contact`, `notre-histoire`, `galerie/<démo>`, pages légales, routage de l'authentification), démos dans `demo-standard/`, `demo-premium/`, `demo-diamant/` (site + `dashboard/` + `espace-client/`, `apercu/` pour Premium et Standard), routes serveur dans `api/` (`send-email.ts`, `calendar.ts`, `team.ts`).
- `src/components/<commercial|standard|premium|diamant>/` : chaque démo a **ses propres copies** (préfixe `Standard…`, `Premium…`, `Diamant…`) de l'en-tête, `auth/`, `dashboard/`, `client/`, `ui/`. Seul `shared/` est commun (`CookieBanner`, `SmoothScroll`, `AccountPrivacyActions`). Modifier une démo ne doit pas toucher les autres.
- `src/layouts/<démo>/` (layout public + layout des espaces connectés) et `src/styles/<démo>.css`, tous basés sur `base.css` (qui importe `motion.css` : `data-reveal`, `.marquee`). Chaque CSS déclare ses `@source` : une classe Tailwind n'existe que si elle apparaît dans les dossiers de sa démo.
- `src/lib/` : logique métier commune (requêtes Supabase `queries.ts`, créneaux `slots.ts`, fidélité `loyalty.ts`, rôles `permissions.ts`, bannissement `ban.ts`, `auth.ts`, aperçu `preview.ts`, montants `money.ts`, `limits.ts`, devis `devis.ts`, utilitaires factorisés), `src/lib/motion/` (`reveal.ts`, `gsap.ts`), `src/lib/server/` (serveur uniquement).
- `src/config/site.ts` : contenus de repli des vitrines. `src/data/devis.json` : source unique des prix.
- `supabase/schema.sql` (schéma initial), `supabase/migrations/` (à appliquer à la main dans le SQL Editor Supabase, pas de CLI Supabase configurée), `supabase/seed/`.
- `public/images/<démo>/` : images locales en AVIF + WebP, sources dans `SOURCES.md`.
- `Documentation/` : `architecture_par_demo.md` (organisation par démo, à lire avant un gros changement), `guide_pas_a_pas.md` (actions du propriétaire), `commercial/` (grille tarifaire, fiche prospects, étude de marché ; prix fixes par formule et par option), `refonte/`. `Documentation/old/` est obsolète.

## Règles établies

- **Emails : EmailJS, jamais Resend.** Formulaires de contact côté navigateur ; `/api/send-email` appelle l'API REST EmailJS avec `EMAILJS_TEMPLATE_ID` / `EMAILJS_PRIVATE_KEY`.
- **Secrets serveur : `getServerEnv('NOM')`** (`src/lib/server/env.ts`). Sur Cloudflare, les secrets ne sont pas dans `import.meta.env` ; seules les variables `PUBLIC_*` s'y lisent.
- **Prix : uniquement dans `src/data/devis.json`**, jamais en dur dans un composant.
- **Ton sobre** : aucune mention « IA », pas de superlatifs ni de vocabulaire creux ; aucun témoignage, logo ou chiffre inventé sur la page commerciale.
- **Pas de pastilles, badges, étiquettes colorées, surtitres en capitales espacées, points médians (`·`) ni puces (`•`) décoratives**, y compris comme séparateurs de bandeau défilant. Un statut de dashboard reste en texte coloré ou avec un filet.
- **Images** : en local, Unsplash ou Pexels en licence libre, servies en `<picture>` AVIF + WebP ; la source de chaque image est notée dans le `SOURCES.md` de son dossier.
- **Profils d'équipe** (`components/commercial/equipe.ts`) : aucune mention de statut étudiant.
- Pousser directement sur `main` après un `npm run build` réussi, sauf demande contraire (pendant la refonte : voir plus haut).
- **Agents en parallèle** : l'index git est partagé. Commiter avec `git commit -m "…" -- <chemins>` (jamais `git add -A`, `git add .` ni `git commit -a`), Playwright avec `--output <dossier>`.

## Animations : pile retenue

- Standard : CSS seul + socle `data-reveal` (pas de Lenis). Premium : Motion vanilla (`animate`, `scroll`, `inView`) + Lenis. Diamant et page commerciale : GSAP + ScrollTrigger + SplitText + Lenis. Espaces connectés : `motion/react`. AOS et framer-motion sont retirés : ne pas les réintroduire, ni Lottie, Rive ou `<ClientRouter />`.
- Animations de défilement dans des `<script>` de fichiers `.astro` sans attribut, pas dans les îlots. Rien qui touche `window` / `document` dans un frontmatter ni au rendu d'un composant React. États de départ en CSS sous `html.js`. Animer `transform` et `opacity`.
- Mouvement réduit complet (GSAP : tout dans `gsap.matchMedia()` avec `MQ` de `src/lib/motion/gsap.ts`). Épinglage seulement au-dessus de 992 px, six à dix ScrollTrigger par page au plus, `overflow-x: clip` (jamais `hidden`). Deux ou trois moments forts par page.
- `three` : uniquement en import dynamique à l'approche de la section, si `(pointer: fine)`, largeur ≥ 992 px et mouvement autorisé ; géométrie construite dans le code, un seul canvas, densité de pixels ≤ 1,5, rendu seulement quand l'état change, arrêt hors écran, ressources libérées, image fixe sinon. Aujourd'hui : `commercial/formules3d.ts` et `premium/atelier3d.ts` (voiture de `atelier-voiture.ts`, environ 2 800 triangles, densité ≤ 1,25, garde qui bascule sur le dessin SVG si les images dépassent 24 ms ou sur un appareil modeste ; détails dans `src/components/premium/CLAUDE.md`).
- Curseurs personnalisés : souris seulement, sans mouvement réduit ; le curseur natif n'est masqué que par une classe posée par le script au premier mouvement de souris (jamais de flèche native en double) et revient sur les champs, la carte et les dialogues. Aucun texte dans un curseur ; sur un élément cliquable, il grossit en disque transparent (environ 20 %) de la couleur du site.
- Préférer `client:visible` ou `client:idle` à `client:load` pour un îlot invisible au chargement ; charger à part les grosses bibliothèques (recharts, three).

## Pièges connus

- **Multi-démo dans une seule base** : les tables portent une colonne `tag_bd` (`standard` / `premium` / `diamant`). `getDemoTag()` la déduit de l'URL `/demo-<x>` et retombe sur `'diamant'` par défaut : toute nouvelle requête doit filtrer sur `tag_bd`.
- **Rôles Admin / Employé / Démo** : uniquement dans Diamant, stockés en base (table `team_members`, migration 0013). Le rôle réel vient de la fonction SQL `my_pro_context()` ; `localStorage` ne sert qu'à l'affichage (aperçu d'un rôle inférieur). Les droits sont appliqués par la RLS. Les comptes collaborateurs se créent via `/api/team` (clé `SUPABASE_SERVICE_ROLE_KEY`, serveur uniquement).
- Les dashboards renvoient vers la connexion côté navigateur seulement : la protection des données repose sur la RLS.
- Clés `localStorage` et événements `window` préfixés par la démo (`standard_…`, `premium_…`, `diamant_…`) : garder ce préfixe (liste dans chaque `CLAUDE.md` de démo).
- **Diamant, échelle `deep-teal` inversée** dans `diamant.css` (100 = foncé, 900 = clair, pas de 50) : dans le dashboard, préférer les jetons sémantiques (`bg-secondary`, `text-primary`, `border-border`).
- Les migrations `0010` à `0014` doivent être appliquées sur Supabase. `0012` (sécurité : RLS, fonctions admin) et `0013` (équipe) sont indispensables : sans elles, la connexion pro et la gestion des droits ne fonctionnent pas. `0014` rend aux visiteurs la lecture des prestations : sans elle, une requête anonyme sur `services` ou `appointments` échoue (« permission denied for function my_writable_pro_ids ») et les vitrines affichent leur liste de secours. `0015_audit_securite.sql` (tour 4) ferme la création libre de ligne `professionals` (lecture des fiches clients d'une démo par n'importe quel compte) et ajoute `busy_slots` : à appliquer aussi.
- `SmoothScroll.astro` (Lenis, `anchors: true`) intercepte tout lien `#…` des pages qui l'utilisent (Premium, Diamant, commerciale).
- `components.json` pointe vers `src/styles/base.css`, mais ses alias `ui` (`@/components/ui`) et `hooks` (`@/hooks`) désignent des dossiers inexistants : un `npx shadcn add` crée `src/components/ui/` ; déplacer le composant dans le `ui/` de la démo (avec son préfixe) et corriger les imports.
- Les `CLAUDE.md` de `src/components/<démo>/` sont dans les `@source` de Tailwind : une classe citée dedans est générée.
- Ne jamais commiter `.env`, `.dev.vars` ni de fichier d'identifiants (OAuth Google, compte de service).
