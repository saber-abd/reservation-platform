# Architecture par démo

Chaque démo (Standard, Premium, Diamant) et la page commerciale ont leurs propres fichiers de style, layouts et composants. Modifier l'un ne change pas les autres.

## Styles (`src/styles/`)

| Fichier | Utilisé par | Contenu |
| --- | --- | --- |
| `base.css` | importé par les quatre fichiers ci-dessous | Tailwind, jetons shadcn (couleurs sémantiques, rayons), thème clair/sombre, reset, `motion.css` (`data-reveal`, `.marquee`) |
| `commercial.css` | page commerciale + galerie | palette papier / encre / accent, `.commercial-page` |
| `standard.css` | démo Standard | palette TechDom, `.theme-standard`, classes `sa-…` des espaces connectés |
| `premium.css` | démo Premium | palette carbone / rouge, `.theme-premium`, classes `pa-…` (site) et `pe-…` (espaces connectés) |
| `diamant.css` | démo Diamant (site, espace pro, espace client) | palette ivoire / terre cuite, `.theme-diamant`, `.dashboard-diamant`, échelles `deep-teal` / `jasmine` inversées |

Les polices (Fontsource, auto-hébergées) sont importées par les layouts, pas par ces fichiers.

Chaque fichier déclare ses `@source` : Tailwind ne génère que les classes présentes dans les dossiers de la démo (plus `src/components/shared`, `src/lib`, `src/config`). Une classe utilisée dans une démo n'apparaît donc jamais dans le CSS d'une autre.

## Layouts (`src/layouts/<démo>/`)

- `commercial/CommercialLayout.astro`
- `standard/StandardLayout.astro`, `standard/StandardDashboardLayout.astro`
- `premium/PremiumLayout.astro`, `premium/PremiumDashboardLayout.astro`
- `diamant/DiamantLayout.astro`, `diamant/DiamantDashboardLayout.astro`

Chaque layout importe uniquement le CSS de sa démo.

## Composants (`src/components/<démo>/`)

Chaque démo possède ses copies des composants : en-tête/pied de page, formulaires d'authentification (`auth/`), panneaux du dashboard pro (`dashboard/`), espace client (`client/`), formulaire de réservation, carte, sélecteurs (`ui/`). Chaque dossier de démo a son `CLAUDE.md`.

Préfixe de fichier : `Standard…`, `Premium…`, `Diamant…`. `commercial/auth/` contient le retour OAuth de la page `/connexion` (commun aux trois démos) et la fiche « Finaliser votre compte » de ce parcours.

## Ce qui est commun

Règle : on ne met en commun que ce qui était identique d'une démo à l'autre, ou ne différait que par un paramètre simple (préfixe des clés `localStorage` et des événements `window`, nom de la démo, `tag_bd`, chemin de base). Le rendu (balises, classes, textes) reste dans le composant de chaque démo : la logique passe dans `src/lib/`, l'habillage ne bouge pas.

`src/components/shared/` (composants sans habillage propre à une démo) :

| Fichier | Utilisé par |
| --- | --- |
| `CookieBanner.astro` | les quatre layouts publics |
| `SmoothScroll.astro` (Lenis, sans style) | layouts publics commercial, Premium, Diamant |
| `AccountPrivacyActions.tsx` (export et suppression des données) | profil de l'espace client Premium et Diamant |

Logique commune dans `src/lib/` (en plus de la logique métier : `queries.ts`, `slots.ts`, `loyalty.ts`, `permissions.ts`, `ban.ts`, `auth.ts`, `money.ts`, `limits.ts`, `devis.ts`, `preview.ts`, `serviceImages.ts`) :

| Fichier | Contenu | Composants qui l'utilisent |
| --- | --- | --- |
| `basePath.ts` | `resolveBasePath()` : chemin de base de la démo (prop, sinon URL, sinon `/demo-premium`) | formulaires `auth/` des trois démos |
| `recadrage.ts` | recadrage d'une photo (chargement, zone, zoom, export) | `<Démo>ImageCropper` des trois démos |
| `carte.ts` | `initCartes()` : montage des cartes Leaflet, couleurs du marqueur en paramètre | `<Démo>Map.astro` des trois démos |
| `useHeaderUser.ts` | utilisateur affiché dans l'en-tête (session, type de compte, nom, avatar, déconnexion) ; `demo` en paramètre pour `<démo>_client_avatar` et `<démo>:avatar-changed` | `PremiumHeaderAuthButton`, `DiamantHeaderAuthButton` |
| `useReservation.ts` | réservation en ligne (professionnel, prestations, créneaux, préremplissage, contrôle du bannissement, rendez-vous, demande d'email) | `PremiumReservationForm`, `DiamantReservationForm` |
| `useConnexion.ts` | connexion (bannissement local, en base et Supabase Auth, session déjà ouverte, orientation pro ou client, fiche à compléter, renvoi de confirmation) ; `demo` en paramètre pour `<démo>_client_email`, `<démo>_client_emails` et `clearRejectedSession` | `PremiumLoginForm`, `DiamantLoginForm` (Diamant ajoute son bouton de compte de démonstration) |
| `useAuthedClient.ts`, `useAuthedProfessional.ts` | session et fiche du client ou du professionnel connecté | espaces connectés |

Ces fichiers ne contiennent aucune classe Tailwind (`base.css` déclare de toute façon `@source "../lib"`). Un composant visuel déplacé dans `shared/` verrait ses classes générées pour toutes les démos, puisque `base.css` déclare aussi `@source "../components/shared"`.

## Ce qui reste copié par démo, et pourquoi

Mesure du 13/12/2026 : diff des fichiers homologues après neutralisation du préfixe de démo.

| Composant | Démos | Pourquoi la copie reste |
| --- | --- | --- |
| Rendu de `HeaderAuthButton`, `ReservationForm`, `LoginForm` | Premium, Diamant | même logique (dans `src/lib`), habillage différent (classes, titres d'étape, bouton de compte démo pour Diamant) |
| `StandardReservationForm`, `StandardLoginForm` | Standard | comportement propre : créneaux fixes sans base, pas de comptes clients (seul le professionnel se connecte) |
| `auth/SignupForm` | Premium, Diamant | logique identique, rendu différent ; non factorisé car la logique contient un défaut à corriger d'abord (`resendConfirmationEmail` appelé sans être importé : le bouton « renvoyer l'email » affiche une erreur) |
| `auth/ForgotPasswordForm`, `auth/ResetPasswordForm` | trois démos | ne diffèrent que par les classes ; la logique (une dizaine de lignes) appelle déjà `src/lib/auth.ts` et `basePath.ts` |
| `auth/CompleteProfileForm` | Premium, Diamant, commercial | contenus différents (avatar choisi ou initiales, champ « véhicule » ou « préférences capillaires ») |
| `Map.astro`, `ImageCropper.tsx` | trois démos | logique déjà dans `carte.ts` / `recadrage.ts` ; restent le conteneur et la fenêtre de chaque démo |
| `Picture.astro` | Premium, Diamant | 33 lignes, dossier d'images et largeur de repli différents |
| `ui/AvatarPicker`, `ui/MessageThread`, `ui/Toaster`, `dashboard/categories.ts` | selon la démo | avatars, catégories, lecture seule (Diamant) et réglages de notifications propres à chaque démo |
| En-têtes, pieds de page, navigations, `AuthShell`, `Cta`, `LegalPage`, `BanNotice`, panneaux du dashboard et de l'espace client | toutes | réellement différents (structure, textes, droits Diamant) |

Si une démo doit diverger sur un point commun, recopier la logique dans son composant plutôt que d'ajouter une condition sur la démo dans `src/lib`.

## Données et état partagés

La logique métier reste commune (`src/lib`, `src/config`) : requêtes Supabase, créneaux, fidélité, montants (`src/lib/money.ts` : `roundMoney` arrondit les sommes au centime, `formatEuros` les affiche en €). Les clés `localStorage` et événements `window` sont préfixés par leur démo (`standard_…`, `premium_…`, `diamant_…`), y compris quand la logique est commune : le hook reçoit la démo et reconstruit la même clé. Les rôles Admin / Employé / Démo n'existent que dans la démo Diamant.

## Compte banni à la connexion

`src/lib/ban.ts` détecte le refus de Supabase Auth (`user_banned`, en réponse à l'email/mot de passe ou dans l'URL de retour Google), ferme la session locale et récupère motif et dates via la fonction `get_ban_status` (migration `supabase/migrations/0011_ban_status_lookup.sql`, à appliquer sur Supabase ; sans elle, repli sur la table `clients`). Chaque démo affiche le message avec son composant `<Démo>BanNotice` sur sa page de connexion.

## Longueur maximale des noms

`MAX_NAME_LENGTH = 60` (`src/lib/limits.ts`) : `maxLength` sur les champs, validation zod (inscription, réservation), `clampName` dans les requêtes, et migration `supabase/migrations/0010_name_max_length.sql` qui tronque côté base. À appliquer sur Supabase.

## Galerie des formules (`/galerie/<démo>`)

`src/components/commercial/FormulaGallery.astro` affiche les captures d'écran de chaque formule (boutons précédent/suivant, miniatures, flèches du clavier, agrandissement plein écran, balayage tactile). Les couleurs viennent d'une table par démo dans le composant ; le JS est un petit script inline sans dépendance.

Les images sont dans `public/images/galerie/<démo>/` : `<nom>-960|1600|2160.avif|webp` et `<nom>-thumb.avif|webp` (320×200). Elles ont été capturées à 1440×900 (×1,5) avec Playwright, l'application tournant sur un faux backend Supabase rempli de données fictives (noms, e-mails `@exemple.fr`, téléphones `06 00 00 …`). Pour ajouter une capture : déposer les fichiers aux mêmes tailles et ajouter une entrée dans `galleryShots` de la page de la formule.

## Ajouter une démo

1. Créer `src/styles/<démo>.css` (importer `base.css`, déclarer ses `@source`).
2. Créer les layouts et composants dans `src/layouts/<démo>/` et `src/components/<démo>/`.
3. Les pages vont dans `src/pages/demo-<démo>/` et n'importent que ces dossiers.
