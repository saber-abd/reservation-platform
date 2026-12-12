# Refonte graphique : état et reprise

Fichier de passation écrit le 15/11/2026, au moment où le chantier a été mis en pause (limite d'usage). Il suffit à reprendre le travail sans l'historique de la conversation. À lire avec `brief-commun.md` (même dossier), qui contient les règles communes données aux agents.

## La demande du propriétaire

1. Refondre l'aspect graphique de tout le site, en crescendo :
   - **Standard** : reste simple, mais plus qualitatif.
   - **Premium** : meilleures animations, meilleur rendu, aucun signe distinctif d'IA.
   - **Diamant** : très avancé, animations pilotées par le défilement, dans l'esprit de wisprflow.ai.
   - **Page commerciale** : page qui se déroule avec le scroll, façon wisprflow.ai. Images à générer, à demander au propriétaire, ou à chercher sur Internet.
   - « Le but, ce n'est pas de mettre des mots-clés qui rendent le truc cher, c'est de mettre des fonctionnalités et des animations qui en mettent plein la vue. »
2. Vérifier que les tests et les dashboards fonctionnent toujours.
3. Trier les documents, factoriser ce qui est factorisable, réorganiser l'arborescence pour qu'elle soit plus simple à reprendre.
4. Écrire un `CLAUDE.md` par démonstration permettant de refaire exactement le même site : éléments principaux, textes à modifier, éléments présents, fonctionnalités, tests à passer.
5. Compte rendu final. Carte blanche, agents en parallèle encouragés, proposer des skills ou agents utiles.

## Où on en est

Branche locale **`refonte-graphique`** (créée depuis `main` à jour avec `origin/main`, commit `0a4c503`). Rien n'a été poussé. `main` est intact.

| Étape | État |
|---|---|
| Analyse de l'existant et de la documentation | fait |
| Recherche des outils d'animation et étude de wisprflow.ai | fait (résumé plus bas) |
| Socle d'animation commun, polices libres, outils de capture | fait, commité (`5210612`) |
| Suite de tests Playwright + faux backend Supabase | fait (`npm test`). Dashboards : tout passe (16/11). Échecs triés : 4 venaient des tests (corrigés), 3 défauts Diamant antérieurs corrigés (graphique au rendu serveur, hydratation de `DiamantClientNav`). Diamant sans session affichait le dashboard au lieu de renvoyer à la connexion : corrigé dans `DiamantDashboardNav.tsx` (règle confirmée par le propriétaire, voir « Accès visiteur » plus bas) |
| Refonte Standard | **fait** (16/11) : toutes les pages publiques, dashboard et espace client rhabillés ; tests pages bureau 14/14, mobile 14/14, dashboards 16/16. Reste : URL source des 4 photos de `public/images/standard/` inconnues (à retrouver ou remplacer avant mise en ligne) ; `StandardTestimonialsCarousel.tsx` n'est plus utilisé (à supprimer au tri) |
| Refonte Premium | **fait** (16/11), commité (`dfeb1cd`). Vérifié par un agent : tests pages bureau 14/14, mobile 14/14, dashboards Premium 22/22 ; captures bureau, mobile, mouvement réduit, aperçu du dashboard ; lien d'aperçu présent sur la connexion. Corrections : bande vide sous les photos en parallaxe, carte « sur devis » seule sur sa rangée, fin de la bande horizontale, libellés de la navigation du dashboard (« Rendez-vous / Prestations / Clients / Profil », icône clé). Restes : description générique et nom affiché (« Auto Répaa' », venu de la base Supabase) incohérent avec les mentions légales (« Premium Auto ») ; catégorie « Femmes » par défaut dans « Ajouter une prestation » (logique de `ServicesPanel`, à revoir à la factorisation) ; import `Scissors` inutile et ancien habillage dans `PremiumCompleteProfileForm.tsx` |
| Refonte Diamant | **fait** (16/11) : commits `c0dc223` (accueil : GSAP, section épinglée « étape par étape », colonne collante des prestations, avis en diagonale, nom géant en pied de page) et `b6f162f` (pages intérieures, pages légales, formulaires, dashboard et espace client rhabillés). Vérifié : toutes les routes en 200, `npx playwright test -g diamant` 49/49 (bureau + mobile, dashboards compris), captures bureau / mobile / mouvement réduit / connexion sans débordement ni erreur, bouton « Accéder à la démo (lecture seule) » présent, 5 ScrollTrigger sur l'accueil, `SOURCES.md` des images présent, plus aucune trace d'AOS, framer-motion ni polices sous licence |
| Refonte page commerciale | **fait** (16/11) : commits `fe70e83`, `17aefdc`, `9a1d5f5`. Accueil : héros avec vraies captures dans des cadres navigateur/téléphone, bandeau, trois formules épinglées (capture, prix, liste qui s'allonge, indicateur à trois crans), fonctionnalités en colonne collante, méthode avec trait qui se dessine, équipe sur fond sombre, FAQ en deux volets. Pages galerie sur un gabarit commun `FormuleDetail.astro` ; prix calculés depuis `devis.json` par `components/commercial/offre.ts` ; captures des démos refaites dans `public/images/commercial/`. Vérifié : `tests/pages.spec.ts` 108/108, captures. `devis.json` : outils « AOS / Framer Motion » remplacés par « CSS / Motion / GSAP ». Titres des valeurs de `equipe.ts` réécrits. Reste : 4 captures de dashboard de `public/images/galerie/` (avant refonte) encore utilisées par l'accueil et les galeries Premium / Diamant, à refaire à l'étape 4 |
| Build de vérification après refonte | à faire |
| Désinstallation de `aos`, `@types/aos`, `framer-motion`, suppression des polices de `public/fonts/` | à faire (après la refonte) |
| Nouvelles captures de `public/images/galerie/` | à faire (après la refonte des démos) |
| Tri, factorisation, réorganisation | à faire |
| `CLAUDE.md` par démo | à faire |
| Compte rendu | à faire |

**Attention : le dernier commit de la branche est un état intermédiaire.** Des fichiers à moitié migrés cohabitent avec des pages encore dans l'ancien style (par exemple la page commerciale : nouveau layout, ancien `index.astro`). Au moment de la pause, toutes les pages renvoyaient une erreur 500 « fetch failed » sur le serveur de dev : ce n'était pas le code, mais le processus `workerd` du serveur de dev mort après des heures de fonctionnement. Remède : `npx astro dev stop` puis `npx astro dev --port 4321`. Ne pas fusionner dans `main` avant la fin de la refonte et un `npm run build` réussi.

## Accès visiteur à l'espace pro (règle du propriétaire, 16/11/2026)

- Sans session, le tableau de bord de chaque démo renvoie vers la page de connexion de la démo.
- **Premium** : la page de connexion propose un lien vers l'aperçu à données fictives (`/demo-premium/apercu/dashboard`).
- **Diamant** : la page de connexion propose un bouton qui connecte au compte de démonstration en lecture seule (`demo@example.com`, rôle `demo` en base, `DiamantLoginForm.tsx`).
- **Standard** : aucun accès visiteur, la formule n'intègre pas ce type de fonctionnalité d'espace pro.
- Couvert par `tests/dashboards.spec.ts`. À préserver pendant la refonte des pages de connexion et à reporter dans les `CLAUDE.md` par démo.

## Constats faits pendant l'analyse

- **Supabase est injoignable** : l'hôte du projet configuré dans `.env` n'existe plus côté DNS (projet en pause ou supprimé). Les pages publiques retombent sur `src/config/site.ts`. Les dashboards connectés ne peuvent pas être testés avec la vraie base : d'où le faux backend des tests. **Action du propriétaire :** réactiver le projet dans le tableau de bord Supabase, ou en recréer un (`Documentation/restauration_bdd_complete.md`).
- **Build de référence** (`npm run build`) : réussi avant toute modification.
- **`astro dev` tourne en tâche de fond** dans Astro 7 quand il n'est pas lancé dans un terminal interactif : `npx astro dev --port 4321`, puis `npx astro dev logs`, `status`, `stop`. Le premier démarrage peut dépasser son délai de 30 s ; relancer.
- **Polices sous licence non commerciale** encore déployées (`public/fonts/` : Monimer Serif « personal use only », Cocogoose « trial », Coolvetica, Type Machine). La refonte les remplace par des polices libres Fontsource.
- **`CLAUDE.md` demande d'éviter les animations lourdes** : la demande du propriétaire va en sens inverse pour Diamant et la page commerciale. Règle à réécrire à la fin (pile retenue, règles de performance ci-dessous).
- **`src/pages/index.astro`** ligne 184 : attribut `class` cassé sur le `<h1>` ; le CSS de l'éventail référence un `.fan-inner` absent du HTML.
- **Duplication mesurée** (diff après neutralisation du préfixe Standard/Premium/Diamant), utile pour l'étape de factorisation :
  - identiques dans les trois démos : `HeaderAuthButton`, `Map`, `auth/ForgotPasswordForm`, `auth/ResetPasswordForm`, `auth/SignupForm`, `ui/AvatarPicker`, `ui/ImageCropper`, `ui/MessageThread` ;
  - identiques entre Standard et Premium : `client/AppointmentsClientPanel`, `client/ClientProfilePanel`, `dashboard/AppointmentsPanel`, `dashboard/AvailabilitiesPanel`, `dashboard/ServicesPanel`, `ui/TimePicker` ; `TestimonialsCarousel` identique entre Standard et Diamant ;
  - quasi identiques (2 à 30 lignes d'écart) : `auth/OAuthCallback`, `auth/LoginForm`, `auth/CompleteProfileForm`, `client/LoyaltyClientPanel`, `client/MessagesClientPanel`, `dashboard/ProfilePanel`, et `dashboard/AppointmentsPanel` / `ServicesPanel` côté Diamant ;
  - réellement différents : en-têtes, pieds de page, navigations, `ReservationForm`, `ClientsPanel` (environ 80 lignes d'écart), `StatsPanel`, `BanNotice`.
  - Les copies ne diffèrent souvent que par le préfixe des clés `localStorage` et des événements `window` (`standard_…`, `premium_…`) : un composant commun devra recevoir la démo en paramètre et garder ces préfixes.

## Pile retenue (issue de la recherche)

wisprflow.ai est fait avec Webflow et GSAP 3.15 (ScrollTrigger, SplitText), défilement natif, et seulement six ScrollTrigger sur toute la page : l'effet vient de deux ou trois sections fortes (une section épinglée avec aimantation d'environ sept hauteurs d'écran, une colonne collante, des témoignages en diagonale), pas d'animations partout. L'épinglage n'existe que sur bureau (≥ 992 px).

| Chantier | Outils |
|---|---|
| Standard | CSS seul + socle `data-reveal`, pas de Lenis |
| Premium | Motion vanilla (`animate`, `scroll`, `inView`) dans des `<script>` `.astro`, `position: sticky`, Lenis |
| Diamant | GSAP + ScrollTrigger + SplitText + Lenis, tout dans `gsap.matchMedia()` |
| Page commerciale | comme Diamant |

GSAP et tous ses plugins sont gratuits en usage commercial depuis avril 2025 (licence standard, non open source). À ne pas ajouter : `<ClientRouter />`, Three.js, Lottie, Rive.

Polices (Fontsource, auto-hébergées) : Standard `Instrument Sans Variable` ; Premium `Archivo Variable` (axe de largeur) ; Diamant `Fraunces Variable` + `Hanken Grotesk Variable` (y compris dashboard) ; page commerciale `Bricolage Grotesque Variable` + `Geist Variable`.

## Ce qui est en place

- `src/styles/motion.css` (importé par `base.css`) : `data-reveal`, `data-reveal-group`, `.marquee`. Actif seulement si `<html>` porte la classe `js`.
- `src/lib/motion/reveal.ts` : `initReveal()`, `initCounters()`, `pauseOffscreen()`, `prefersReducedMotion()`.
- `src/lib/motion/gsap.ts` : `gsap`, `ScrollTrigger`, `SplitText`, `MQ`, `splitLines()`, `wireScroll()`.
- `src/styles/base.css` : `overflow-x: clip` à la place de `hidden` (le `hidden` casse `position: sticky` et l'épinglage) ; police par défaut système.
- `src/components/shared/SmoothScroll.astro` : émet `lenis:ready` pour le raccord avec ScrollTrigger.
- `scripts/capture.mjs` : capture d'écran d'une page du serveur local (`node scripts/capture.mjs demo-diamant/ sortie.png --full`, options `--mobile`, `--scroll=N`, `--reduced`). Passer le chemin sans barre initiale sous Git Bash.
- `scripts/optimize-image.mjs` : télécharge une image et l'écrit en AVIF + WebP à plusieurs largeurs.
- `playwright.config.ts`, `tests/` :
  - `tests/support/supabase-mock.ts` : faux backend Supabase (intercepte REST, Auth, RPC dans le navigateur, données fictives par démo, rôles `pro` / `client` / `anonyme`) ;
  - `tests/pages.spec.ts` : toutes les pages publiques (statut 200, titre, aucune erreur JS, pas de débordement horizontal, aucun élément d'animation resté invisible, aucune image cassée, mouvement réduit, plus d'AOS ni de polices sous licence) ;
  - `tests/dashboards.spec.ts` : toutes les pages de dashboard et d'espace client des trois démos avec session simulée, redirection sans session, aperçu Premium, réservation, lecture seule du compte « démo » ;
  - lancer avec `npx playwright test` (ajouter un script `"test": "playwright test"` dans `package.json`).
  - Les 14 échecs relevés sur `dashboards.spec.ts` n'ont pas été triés. Au moins deux viennent des tests eux-mêmes : la réservation Premium/Diamant affiche les prestations dans un `<select>` (texte d'`<option>` jugé non visible), et les pages Diamant remontent un avertissement React d'hydratation (différence de `className` sur une icône entre serveur et client, défaut préexistant à corriger ou à filtrer). Les autres sont à examiner : `npx playwright test tests/dashboards.spec.ts --project=bureau --retries=0`.

## Reprendre

**Retour du propriétaire (16/11) :** il aime beaucoup les trois démos. La page commerciale ressemble trop à Diamant :
- **Couleurs** : revenir aux tons d'avant la refonte (`main`, commit `0a4c503` : fond blanc / pierre, encre `stone-900`, section sombre `stone-950`, couleurs de formule sky / rose / violet), sur toutes les pages commerciales.
- **Accueil** : garder la structure actuelle (il la préfère), mais avec ces couleurs et une présentation un peu différente, pour qu'elle ne rappelle plus Diamant.
- **Autres pages** (galeries, devis, contact, notre-histoire, légales, authentification) : revenir à leur structure d'avant (celle de `0a4c503`), en remplaçant seulement AOS / framer-motion par les nouveaux outils (CSS, `data-reveal`, Motion, GSAP) et les polices sous licence par Bricolage Grotesque / Geist.
- **À garder** : la nouvelle barre de menu en pilule et les animations.
- **Bugs à corriger** : le trait de la méthode (« Comment se passe un projet ») s'affiche d'un coup sans animation ; un clic sur les crans 1 / 2 / 3 des formules avance un peu le défilement puis revient brusquement en arrière, sans changer l'affichage. Revérifier les autres défauts au défilement.
- **Ensuite (nouveau chantier demandé)** : refonte des espaces professionnels (dashboards) et des espaces clients des démos avec les nouveaux outils. Attendre la fin des corrections commerciales.

**Corrections faites (16/11)** : commits `3cd581e` et `e70dd0f`. Palette pierre + rose, une couleur par formule (Standard `#0284c7`, Premium `#e11d48`, Diamant `#7c3aed`) ; accueil représenté (cartes blanches sur fond pierre, éventail des captures repris de l'ancien accueil) ; autres pages revenues à leur structure de `0a4c503` avec `data-reveal` et les polices libres ; prix des galeries depuis `devis.json` ; `FormuleDetail.astro` supprimé. Bugs : trait de la méthode (GSAP arrondissait `strokeDashoffset` avec `pathLength=1` → masque `clip-path` piloté par `--p`) ; crans des formules (Lenis `anchors: true` interceptait les liens `#` → `stopPropagation`, `lenis.scrollTo(force)`, aimantation suspendue). Socle : `motion.css` ne laisse plus de `clip-path` sur les éléments révélés hors variante `clip` (rognait ombres et débordements). Attention : `SmoothScroll.astro` (`anchors: true`) intercepte tout lien `#…` de la page. Tests pages 108/108.

**Mis en ligne le 16/11** : à la demande du propriétaire, `refonte-graphique` a été fusionnée en avance rapide dans `main` et poussée (`19463b8`, build de production réussi avant) ; Cloudflare redéploie depuis `main`. La branche `refonte-graphique` est aussi poussée. Continuer à travailler sur `refonte-graphique` puis refusionner.

**Corrections des espaces faites et mises en ligne (17/11)** : Standard / Premium `b33f436`, Diamant `0dc6112` (périodes 7 j / 30 j / 12 mois via `kit/periode.ts`, agenda calé sur `duration_minutes`, prestations en panneau, avatars au style de chaque démo dans `public/images/<démo>/avatars/`, annulation client Diamant, messagerie démo en lecture seule). Standard : dashboard réduit à Prestations + Profil, aperçu `/demo-standard/apercu/dashboard/`, plus d'espace client ni d'inscription (redirections). Build OK, `npx playwright test` 158 + 1 instable (messages client Premium, passe au 2e essai). `main` avancé jusqu'à cet état. Attention : ne jamais lancer `npm run build` pendant que le serveur de dev tourne sans le redémarrer ensuite (500 partout). **Reste noté par les agents** : avatars Standard encore « visages dessinés » ; formulaire des prestations Standard sous la liste (même schéma que celui que le propriétaire a refusé pour Diamant : à passer en panneau si souhaité) ; catégories Diamant encore Femmes / Hommes / Enfants dans le formulaire (une prestation « Coupe » s'ouvre avec une catégorie vide) ; en-tête public Diamant : passer `nom` à `AvatarDisplay` ; `DiamantCompleteProfileForm` crée encore un avatar Dicebear ; photos importées stockées en data URL dans `avatar_url` (un compartiment Supabase serait plus propre) ; règles CSS `.sa-tabbar` / `.sa-privacy` inutiles dans `standard.css` ; `architecture_par_demo.md` à mettre à jour. Puis les étapes 3 à 6.

**Retours du propriétaire (17/11) sur les espaces** : Diamant (périodes 7 j / 30 j / 1 an incohérentes ; blocs de l'agenda trop longs ; prestations : formulaire en panneau latéral au lieu du bloc fixe ; changement de photo de profil avec avatars au style du site ; « Annuler le RDV » client à faire fonctionner ; messagerie interdite au compte démo) — un agent. Premium (catégories de garage au lieu de Femmes / Hommes / Enfants ; avatars au style Premium) et Standard (décision du propriétaire : dashboard réduit à Prestations + Profil, autres pages redirigées ; aperçu à données fictives depuis la connexion comme Premium ; espace client et inscription client retirés ; catégories informatiques ; tests adaptés) — un agent. Mention Stripe (paiement en ligne possible plus tard sur demande : acompte ou paiement complet) ajoutée sur les résumés et fiches des formules : `5f0c6d7`.

**Fait le 17/11 : espaces pro (dashboards) et espaces clients** des trois démos (go du propriétaire le 16/11). Brief : `Documentation/refonte/brief-espaces.md` ; notes : `espaces-pro-client.md`. Outils ajoutés (`a9cad69`) : `@number-flow/react`, `sonner`, `cmdk` ; `tests/capture-espaces.spec.ts` (captures avec session simulée, inactif sans `CAPTURE_OUT`). Commits : Standard `73e55b4` ; Premium `3ecf17a` + `9277755` ; Diamant `c4aeb5f` + `29a55bf`. Standard : coque à barre latérale, kit `ui/StandardKit.tsx`, semaine type en grille, prochain RDV en grand, jauge + tampons. Premium : coque carbone repliable (`premium_dash_sidebar`), kit `dashboard/kit/`, bento, agenda semaine, panneaux latéraux, jauge à aiguille (fidélité sur l'échelle 0-600). Diamant : coque ivoire repliable (`diamant_dash_replie`), kit `dashboard/kit/`, palette Ctrl+K, bento, planning semaine/jour, clientèle + panneau, droits réhabillés, espace client façon application. Mêmes pages, mêmes données ; `alert()` remplacés par sonner. Build OK, `npx playwright test` 167/167 (après redémarrage du serveur de dev : l'installation de paquets périme le cache Vite et casse Leaflet en dev). Points relevés par les agents, hors périmètre : `lib/serviceImages.ts` renvoie une photo de salon de coiffure par défaut (contourné à l'affichage Standard / Premium) ; `lib/loyalty.ts` met des emoji dans badges et bonus (retirés à l'affichage) ; catégories de prestations Femmes / Hommes / Enfants pour Standard et Premium ; Diamant « Annuler le RDV » côté client sans action (déjà le cas avant) ; messagerie Diamant non bloquée en mode démo (déjà le cas) ; `AvatarDisplay` garde des `stone-*` (utilisé par l'en-tête public). Captures de `public/images/galerie/` toujours anciennes. Pas encore fusionné dans `main` : attendre l'accord du propriétaire. Ensuite, les étapes 3 à 6 de la liste ci-dessous (dont la désinstallation d'`aos`, `@types/aos`, `framer-motion` et la suppression de `public/fonts/`, pas encore faites).

Procédé : relancer un agent avec `brief-commun.md`, la direction du chantier, les leçons ci-dessous et l'autorisation de commiter en `wip(<chantier>)` à chaque étape (ça a permis de reprendre Diamant sans rien perdre). Leçons à transmettre : classes maison dans `@layer components` ; pas d'enfant qui déborde dans un `data-reveal="clip"` ; un `SOURCES.md` des images par démo ; ne pas lire `window`/`localStorage` au rendu d'un composant React.


1. `git checkout refonte-graphique`, `npm ci`, `npx astro dev --port 4321`.
2. Relancer un agent par chantier (ou travailler en direct), chacun avec `Documentation/refonte/brief-commun.md` et sa direction ci-dessous. Lui dire de commencer par `git status` et `git diff` sur ses fichiers : du travail existe déjà. Les captures de l'état d'origine n'ont pas été conservées (dossier temporaire) ; `git stash` ou `git worktree` sur `main` permet de les refaire si besoin.
3. Quand les quatre chantiers sont finis : `grep` de contrôle (`data-aos`, `aos/dist`, `framer-motion`, `Coolvetica`, `Cocogoose`, `Monimer`, `Type Machine`), `npm uninstall aos @types/aos framer-motion`, suppression de `public/fonts/`, `npm run build`, `npx playwright test`.
4. Refaire les captures de `public/images/galerie/<démo>/` (mêmes noms, 1440×900 ×1,5, tailles 960 / 1600 / 2160 + vignette) avec le faux backend des tests.
5. Factorisation et réorganisation (voir « Duplication mesurée »), puis documentation : un `CLAUDE.md` par démo, mise à jour du `CLAUDE.md` racine et de `Documentation/architecture_par_demo.md`, déplacement des documents obsolètes.
6. Compte rendu au propriétaire, puis fusion dans `main` avec son accord.

## Tour 2 (6 décembre 2026) : sans badges, nouvelles interactions, tableau de bord Diamant

Demande et règles : `brief-tour2.md`. Prix refaits juste avant (`d85fa6e`, `Documentation/commercial/`). `three` ajouté (`829a66b`).
Cinq agents lancés en parallèle (commits `wip(tour2-<chantier>)` / `feat(tour2-<chantier>)`) : page commerciale, Standard, Premium, Diamant site public, Diamant tableau de bord. Serveur de dev sur le port 4322 (`BASE_URL=http://localhost:4322` pour `scripts/capture.mjs` et Playwright).
Framer : projet « Small Areas » (`XmqGVjdpSF8xEgh3oJ46`), page d'accueil transformée en laboratoire non publié (curseur personnalisé en composant, bandeau défilant sans points, photo avec shader « ripple », disque de frein qui tourne au défilement). Le shader « paint » n'est pas disponible dans l'offre Framer du propriétaire. Bureau seulement (pas de point de rupture mobile).
**État (6 décembre, fin du tour)** : les six chantiers sont terminés et commités (page commerciale, Standard, Premium, Diamant site public, Diamant tableau de bord, Diamant espace client). `npm run build` passe ; `npx playwright test` : 159/159. Aucun point médian ni puce dans `src/`. `three` (740 Ko) n'est chargé qu'à la demande par `formules3d.ts` (accueil) et `frein3d.ts` (Premium).
Moments forts ajoutés : accueil (écran et téléphone 3D dans « Trois formules », curseur, visionneuse de galerie), Standard (portable en vue éclatée au défilement, CSS seul ; curseur vis), Premium (roue et frein 3D « pièce par pièce » ; curseur réticule), Diamant (photo peinte au pinceau, curseur « Réserver / Voir », galerie horizontale de dix photos dans « Le salon »). Tableau de bord Diamant : coque blanche à filets, navigation en deux groupes, raccourcis `Ctrl+K`, `G` + lettre, `[`.
**Restes** : refaire les captures `public/images/galerie/` et `public/images/commercial/` (elles montrent encore les anciennes pastilles) ; vérifier l'espace client Diamant en mouvement réduit . Tour 2 fusionné dans `main` et mis en ligne le 12/12/2026.

## Tour 3 (12 décembre 2026) : restes, captures, tri (EN PAUSE)

Demande du propriétaire : finir tout ce qui s'était arrêté, puis tout mettre en ligne. Brief des agents : `brief-tour3.md`. Mis en pause à sa demande le 12/12 ; ce qui est fini et vérifié est sur `main` (build OK, `npx playwright test` 157 + 2 instables qui passent au 2e essai).

**Fait (sur `main`)**
- Étape 3 : `aos`, `@types/aos`, `framer-motion` désinstallés, `public/fonts/` supprimé (`d6b86c0`).
- Code commun : repli d'image de prestation selon la démo (`serviceImages.ts`), fidélité sans emoji (`loyalty.ts`), `components.json` → `base.css`, scripts racine `seed_loyalty.js` / `update_images.js` supprimés, fonctions mortes de `queries.ts` / `permissions.ts` retirées.
- Diamant : catégories de salon (`dashboard/categories.ts` ; anciennes valeurs « Hommes » / « Enfants » gardées et marquées), initiale dans l'en-tête, avatars locaux (plus de Dicebear), espace client vérifié en mouvement réduit, nom et adresse du salon au lieu de valeurs inventées.
- Standard : 12 avatars au style TechDom (`public/images/standard/avatars/`), formulaire des prestations en panneau latéral, 4 photos remplacées par des photos Unsplash sourcées (`public/images/standard/SOURCES.md`), règles `.sa-tabbar` / `.sa-privacy` retirées. Premium et page commerciale : plus de Dicebear.
- Étape 4 : toutes les captures de `public/images/galerie/` et `public/images/commercial/` refaites ; méthode et correspondance dans `public/images/galerie/SOURCES.md` ; scripts conservés dans `scripts/captures/` (`captures.mjs`, `encoder.mjs`).
- Étape 5 commencée : 4 lots de factorisation commités et testés (`13e99c5` retours OAuth morts supprimés, `5312cba` `src/lib/basePath.ts`, `075a6d7` `src/lib/recadrage.ts`, `29c5f6c` `src/lib/carte.ts`).

**En pause**
- Branche `pause-factorisation` (poussée) : un 5e lot non vérifié (`src/lib/useHeaderUser.ts`, en-têtes Premium et Diamant). À tester (suite complète + capture des en-têtes connectés) avant de le fusionner, ou à abandonner.
- Suite de l'étape 5 : remesurer la duplication (méthode dans le message de l'agent : diff des fichiers homologues après neutralisation du préfixe), ne factoriser que l'identique, garder clés `localStorage` / événements et DOM identiques, vérifier les `@source` des CSS si un composant passe dans `shared/`. Relancer un agent avec `brief-tour3.md` et la consigne du chantier « factorisation ».

**Reste à faire**
1. Fin de l'étape 5 (ci-dessus), puis mise à jour de `Documentation/architecture_par_demo.md`.
2. Étape 5, documentation : un `CLAUDE.md` par démo ; dans le `CLAUDE.md` racine, retirer les pièges devenus faux (`components.json` → `global.css`, scripts racine `seed_loyalty.js` / `update_images.js`), mettre à jour la section « Chantier en cours » et la règle sur les animations lourdes (three autorisé en import dynamique) ; déplacer les documents obsolètes.
3. Petits points relevés : alias `@/components/ui` et `@/hooks` de `components.json` inexistants (à ajuster avant un `npx shadcn add`) ; montants « 2 € » en dur dans `src/lib/loyalty.ts` ; 2 fiches clients Diamant en base avec une adresse Dicebear dans `avatar_url` (filtrées à l'affichage ; les vider permettrait de retirer le dernier filtre `dicebear` de `DiamantAvatarPicker.tsx`) ; écran « Finaliser votre compte » (Premium, commercial) non vu en vrai (retour Google nécessaire) ; captures inutilisées `galerie/standard/*` et une partie de `galerie/premium` (doublons de `commercial/`, supprimables).
4. Étape 6 : compte rendu au propriétaire.

**Reprendre** : `git checkout refonte-graphique && git pull`, `npm ci`, `npx astro dev --port 4322` (tâche de fond dans Astro 7), lire `brief-tour3.md`, relancer un agent par point. Agents en parallèle : toujours `git commit -- <chemins>` (index partagé) et Playwright avec `--output <dossier>`. Ne jamais lancer `npm run build` sans relancer ensuite le serveur de dev.

## Direction artistique par chantier

Règles communes, liste de ce qui « fait IA » et consignes de vérification : `brief-commun.md`.

### Standard — « TechDom », dépannage informatique

Périmètre : `src/pages/demo-standard/**`, `src/layouts/standard/**`, `src/components/standard/**`, `src/styles/standard.css`, `public/images/standard/**`.

Clair, net, « atelier bien rangé » : fond papier, encre bleu nuit, un seul accent bleu franc, rouge en signal. Plus de halos, de dégradés, de photo sombre plein écran, de pastille à point qui pulse. Héros en deux colonnes (titre à gauche, vraie photo cadrée à droite), grille tarifaire traitée comme une carte de prix (filets, prix alignés à droite, durées), étapes numérotées avec trait de progression (`animation-timeline: view()` sous `@supports`), bandeau défilant des appareils réparés, en-tête qui se compacte, menu mobile animé accessible. Retirer `SmoothScroll` du layout. Toutes les pages publiques dans le même langage ; le dashboard hérite seulement de la police et de la palette.

### Premium — « Premium Auto », garage

Périmètre : `src/pages/demo-premium/**`, `src/layouts/premium/**`, `src/components/premium/**`, `src/styles/premium.css`, `public/images/premium/**`.

Atelier mécanique soigné : carbone / graphite, blanc cassé, un rouge unique en signal. Retirer lueurs rouges, dégradés radiaux, effet « shine », slogans (« Performances sans limite »). Mise en page de fiche technique : filets, sections numérotées, photos cadrées serré. Animations Motion vanilla : héros avec parallaxe et zoom liés au défilement, titre ligne par ligne ; chiffres en jauges SVG ; prestations en bande horizontale qui défile pendant la descente (`position: sticky` + `scroll()`), liste simple sous 992 px ; un bandeau de grands mots en contour ; barre de progression de lecture ; boutons « magnétiques » au pointeur fin. Réécrire `AutoHero`, `AutoStats`, `AutoServicesGrid` sans `framer-motion` en gardant le chargement des prestations et son repli. Le dashboard, l'aperçu et l'espace client restent clairs et lisibles : séparer les jetons du site public si celui-ci devient sombre (garder la règle des champs de formulaire blancs).

### Diamant — salon de coiffure haut de gamme

Périmètre : `src/pages/demo-diamant/**`, `src/layouts/diamant/**`, `src/components/diamant/**`, `src/styles/diamant.css`, `public/images/diamant/**`.

Éditorial : ivoire chaud, encre brun-noir, accent terre cuite, une section sombre au milieu. Retirer ronds décoratifs, pastille, étiquettes en capitales, cartes à icône, vocabulaire creux. Ne pas modifier les échelles inversées `deep-teal` / `jasmine` (utilisées par le dashboard) : ajouter des jetons propres au site public. Accueil, dans l'esprit de Wispr Flow : navigation flottante en pilule ; héros à très grand titre serif révélé ligne par ligne et photo dévoilée par masque ; bandeau défilant en serif italique ; **section épinglée « le rendez-vous, étape par étape »** (fond qui bascule au sombre, image réduite en carte portrait à coins animés, trois ou quatre étapes avec aimantation) ; **prestations en colonne collante** (image collante à gauche, liste à droite, ligne active mise en avant, lien de réservation avec service présélectionné) ; **témoignages en diagonale** sur fond sombre ; accès avec la carte Leaflet ; pied de page avec le nom du salon en très grand. Garder le logo animé `Diamant3DLogo` quelque part (promis dans l'offre). Six à dix ScrollTrigger au plus, variantes empilées sous 992 px, mouvement réduit complet. Le nom du commerce vient de `getSiteConfig()` (cookie et base), ne pas le coder en dur.

### Page commerciale — SaberWeb.dev

Périmètre : `src/pages/*.astro` (racine), `src/pages/galerie/**`, `src/layouts/commercial/**`, `src/components/commercial/**`, `src/styles/commercial.css`, `public/images/commercial/**`.

Studio web à taille humaine : fond papier, encre presque noire, un accent unique (ni violet ni rose), une section sombre. Retirer halos « aurora », grille estompée, texte en dégradé, bordure en dégradé, trois couleurs vives de formule. Structure de l'accueil : navigation en pilule ; héros à très grand titre et visuel construit avec les vraies captures des démos dans des cadres dessinés en CSS, les deux associés visibles ; bandeau défilant en texte ; **section épinglée « trois formules »** (on passe de Standard à Premium puis Diamant : la capture change, la liste de ce que la formule ajoute s'allonge, nom / prix / accroche changent, indicateur à trois crans, chaque palier garde ses trois actions : démo, détail, devis) ; **fonctionnalités en colonne collante** ; méthode en trois étapes avec trait qui se dessine ; qui sommes-nous sur fond sombre ; FAQ en deux volets ; appel final. **Aucun témoignage, logo de client ni chiffre de satisfaction inventé.** Prix uniquement depuis `src/data/devis.json`. Garder les ancres des pages galerie et la galerie de captures fonctionnelle. Corriger les deux défauts de `index.astro` cités plus haut.

## Skills et agents utiles déjà installés

- `/code-review` et `/simplify` après la factorisation ; `/security-review` avant fusion.
- `humanizer:humanizer` pour relire les textes des pages (signes d'écriture automatique).
- Agents `voltagent-dev-exp:refactoring-specialist` (factorisation), `voltagent-dev-exp:documentation-engineer` ou `technical-writer` (les `CLAUDE.md` par démo), `voltagent-biz:landing-page-copywriter` (textes de la page commerciale), `voltagent-biz:ux-researcher` (regard critique sur les parcours).
- MCP `supabase` : pour réactiver ou inspecter le projet de base de données une fois rétabli. MCP `context7` : documentation à jour d'Astro, GSAP, Motion.
