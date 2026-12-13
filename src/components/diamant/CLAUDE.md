# Démo Diamant : salon de coiffure

À lire avec le `CLAUDE.md` racine. Formule haute : site éditorial animé au défilement (dans l'esprit de wisprflow.ai), espace client façon application, tableau de bord avec équipe, rôles, messagerie et modération.

## Métier et direction artistique

- Salon de coiffure : `siteConfig` de `src/config/site.ts` (prestations et avis de repli). Nom du salon, dans l'ordre : cookie `diamant_business_name` (posé par le profil pro), `professionals.business_name` en base, puis la config ; toujours par `getSiteConfig(Astro.url.pathname, Astro.cookies)`, jamais en dur.
- Éditorial : ivoire `#f5efe6`, papier `#fbf8f3`, encre brun-noir `#1f1813`, accent terre cuite `#a84b25`, section sombre `#1a1411`. Grands titres serif calés à gauche, numérotation « 01 » à « 05 », filets.
- Polices : Fraunces Variable (titres ; `opsz.css` et `opsz-italic.css`) et Hanken Grotesk Variable (texte, et tout le tableau de bord).

## Pages (`src/pages/demo-diamant/`)

- Public : `index`, `services`, `reservation` (`?service=<id>` présélectionne), `a-propos` (« Le salon », galerie), `contact` (carte Leaflet), pages légales, `404`.
- Authentification (`DiamantAuthShell.astro`) : `connexion` (bouton « Accéder à la démo (lecture seule) » qui connecte `demo@example.com`), `inscription`, `mot-de-passe-oublie`, `reinitialiser-mot-de-passe`.
- Espace pro `dashboard/` : `index` (vue d'ensemble), `disponibilites` (planning), `clients`, `messages`, `recherche`, `services`, `statistiques`, `droits` (équipe et droits), `profil`. Liste unique dans `dashboard/kit/pagesPro.ts` (libellé, rôles, groupe, raccourci). `index`, `services`, `statistiques`, `droits` sont enveloppées dans `DiamantAdminOnlyGuard` (l'employé en est écarté).
- Espace client `espace-client/` : `index`, `historique`, `fidelite`, `messages`, `profil`.
- Accueil, dans l'ordre : `DiamantHero`, `DiamantBandeau`, `DiamantPrestations` (8 lignes, 01), `DiamantPeinture` (02), `DiamantEtapes` (03), `DiamantTemoignages` (04), `DiamantAcces` (05), puis le pied de page au nom du salon en très grand. Prestations : `chargerPrestations()` (`prestations.ts`), Supabase côté serveur, repli sur la config ; photos dans `images.ts`.

## Layouts et CSS

- `DiamantLayout.astro` : `<html class="theme-diamant site-diamant">`, classe `js`, filet de secours `dia-secours` après 3,5 s (tout s'affiche si les animations n'ont pas démarré), `SmoothScroll` (Lenis), `DiamantCurseur`, script commun (`data-reveal`, titres `data-split`, photos `data-masque`, `wireScroll()`).
- `DiamantDashboardLayout.astro` sert aux deux espaces ; la classe `dx-pro` sur `<html>` donne à l'espace pro son habillage blanc à filets, l'espace client garde l'ivoire. Contient `DiamantClientBanGuard`, `DiamantToaster`, la palette de commandes, la synchronisation du nom du salon.
- `src/styles/diamant.css` : jetons du site `--dia-*`, des espaces `dx-*`, échelles `deep-teal` et `jasmine` inversées (100 = foncé) à ne pas modifier.

## Animations

- GSAP + ScrollTrigger + SplitText par `src/lib/motion/gsap.ts`, dans les `<script>` des composants `.astro`, toujours dans `gsap.matchMedia()` avec `MQ`. Épinglages seulement sur `MQ.desktop` (≥ 992 px, mouvement autorisé) : `DiamantEtapes` (fond qui passe au sombre, carte portrait, aimantation), `DiamantPeinture` (canvas 2D, la photo se peint au pinceau ; sur mobile sans épinglage ; mouvement réduit : photo directe), `DiamantGalerie` (bande horizontale, visionneuse `<dialog>` au clavier et au doigt). Sans épinglage : colonne collante des prestations, avis en diagonale (bande à faire défiler sous 992 px), parallaxe du héros, nom du pied de page lettre par lettre.
- Curseur (`DiamantCurseur.astro`) : `(hover: hover) and (pointer: fine)` sans mouvement réduit ; aucun texte dans le curseur : sur un lien ou un bouton, disque terre cuite à 18 % cerclé d'un filet ; sur un élément `data-curseur` ou un lien vers la réservation, même disque plus grand (la valeur de `data-curseur` est ignorée). Natif sur les champs, listes, `.dia-panneau`, la carte, les fenêtres de dialogue et `[data-curseur-natif]` (liste `ZONES_NATIVES` accordée avec `diamant.css`). Le curseur natif n'est masqué que par `html.dia-curseur-actif`, posée par le script au premier mouvement de souris.
- `Diamant3DLogo.tsx` n'a rien de 3D : ciseaux et couronne en CSS, rendu serveur sans hydratation. Pas de three dans cette démo.
- Espaces : `motion/react`, palette `cmdk`, sonner, recharts chargé à part (`DiamantRevenueChart`, `lazy`).

## Tableau de bord et espace client

- Raccourcis : `Ctrl+K` (palette : pages et clients indexés), `G` puis une lettre en moins d'une seconde (A, P, C, M, R, S, T, D, F : voir `pagesPro.ts`), `[` replie la barre latérale.
- Logique commune avec Premium dans `src/lib/` (voir `Documentation/architecture_par_demo.md`) : `useHeaderUser.ts` (`DiamantHeaderAuthButton`), `useReservation.ts` (`DiamantReservationForm`), `useConnexion.ts` (`DiamantLoginForm`, qui ajoute le bouton du compte de démonstration) ; les composants Diamant n'en gardent que le rendu. Un changement de logique dans ces fichiers touche aussi Premium.
- Kit `dashboard/kit/` : `primitives.tsx`, `DiamantPageHead.astro`, `notifier.ts` (toasts), `lectureSeule.ts`, `periode.ts` (7 jours, 30 jours, 12 mois, plage libre), `indexClients.ts`.
- Rôles admin / employé / démo depuis `my_pro_context()` (`src/lib/permissions.ts`). Démo : tout visible, rien de modifiable (RLS + `isRoleReadOnly()`), messagerie bloquée. Sans session, `DiamantDashboardNav` renvoie vers la connexion (côté navigateur).
- Données de démonstration (`src/lib/diamantDemoData.ts`) : les clients fictifs `DEMO_DIAMANT_CLIENTS` sont toujours ajoutés à la clientèle ; des rendez-vous générés remplacent la base quand elle n'en a aucun (`periode.ts`, vue d'ensemble).

## Stockage et événements

- `localStorage` : `diamant_client_email`, `diamant_client_emails`, `diamant_client_avatar`, `diamant_pref_<id>`, `diamant_pro_profile`, `diamant_dash_replie`, `diamant_conversations_meta`, `diamant_messages_<pro>_<client>`, `diamant_guest_client_id`, `diamant_banned_clients` (doublé d'un cookie), `diamant_client_overrides`, `pro_active_role`. `sessionStorage` : `pro_server_role`, `diamant_pro_user`, `diamant_palette_clients`, `ban_notice`.
- Événements `window` : `diamant:new-message`, `diamant:messages-read`, `diamant:avatar-changed`, `diamant:profile-updated`, `diamant:client-banned`, `diamant:client-unbanned`, `diamant:client-deleted`, `diamant:client-updated`, `diamant:team-updated`, `pro:role-changed`, et `storage`.
- Images : `public/images/diamant/` (sources dans `SOURCES.md`), `avatars/` en SVG.

## Tests

`BASE_URL=http://localhost:4322 npx playwright test -g diamant --output <dossier>` (49 tests) : pages publiques bureau et mobile, mouvement réduit, toutes les pages des deux espaces avec session simulée, renvoi à la connexion, réservation, bouton du compte de démonstration, lecture seule du rôle démo.

## Pièges

- Six à dix ScrollTrigger par page au plus ; ne jamais animer l'élément épinglé, seulement ses enfants ; garder `overflow-x: clip` (un `hidden` casse l'épinglage).
- `DiamantMessenger` est en `client:only="react"`.
- `DiamantHeaderAuthButton` a deux instances : la prop `dansMenu` (menu mobile) ouvre le menu du compte dans le flux, sinon il flotterait sur « Retour au portfolio » et serait coupé par le menu (`overflow: hidden`).
- Catégories : les anciennes valeurs « Hommes » / « Enfants » restent affichées et marquées (`dashboard/categories.ts`).
- Deux fiches clients en base ont encore une adresse Dicebear dans `avatar_url`, filtrée par `DiamantAvatarPicker.tsx`. Les photos importées sont stockées en data URL dans `avatar_url`.
