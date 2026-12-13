# Démo Premium : Premium Auto, garage

À lire avec le `CLAUDE.md` racine. Formule intermédiaire : site vitrine, réservation en base, espace client (rendez-vous, fidélité, messages) et tableau de bord complet, avec un aperçu à données fictives.

## Métier et direction artistique

- Garage automobile « Premium Auto » : `premiumAutoConfig` dans `src/config/site.ts`. Nom, activité et coordonnées sont remplacés par la ligne `professionals` (`tag_bd = 'premium'`) quand Supabase répond.
- Atelier mécanique soigné, mise en page de fiche technique : filets, sections numérotées (`numero="02"`…), photos cadrées serré. Site public sombre (carbone `#121315`, graphite `#1a1c1f`, blanc cassé `#ecebe6`, un rouge `#dc2b20`) ; tableau de bord, aperçu et espace client clairs (fond `#eceae5`, rouge `#d02a1f`).
- Police : Archivo Variable avec l'axe de largeur (`@fontsource-variable/archivo/wdth.css`), importée dans les deux layouts.

## Pages (`src/pages/demo-premium/`)

- Public : `index`, `services` (aperçu photo qui suit le pointeur au survol d'une ligne), `reservation` (`?service=<id>` présélectionne la prestation), `a-propos`, `contact` (carte Leaflet), pages légales, `404`.
- Authentification (`PremiumAuthShell.astro`) : `connexion` (lien vers l'aperçu), `inscription`, `mot-de-passe-oublie`, `reinitialiser-mot-de-passe`.
- Tableau de bord : `dashboard/` (rendez-vous), `services`, `disponibilites`, `clients`, `statistiques`, `profil`.
- Espace client : `espace-client/` (rendez-vous), `fidelite`, `messages`, `profil` (avec `shared/AccountPrivacyActions`).
- Aperçu sans compte, en lecture seule : `apercu/dashboard/*`, les six mêmes pages, données de `src/lib/preview.ts` (écritures refusées par `assertNotPreview()`) ; `apercu/` redirige.
- Accueil, dans l'ordre : `AutoHero`, `AutoStats`, `AutoAtelier` (02), `AutoMots`, `AutoServicesGrid` (03), `AutoEtapes` (04), `PremiumCta` (05). Les prestations viennent de `chargerPrestations()` (`prestations.ts`) : Supabase côté serveur, repli sur la liste statique ; photo associée par le nom (`imagePourPrestation`).

## Composants (`src/components/premium/`)

- Site : `Auto*.astro` (sections de l'accueil), `atelier3d.ts` et `atelier-voiture.ts` (moment 3D de l'accueil), `prestations.ts`, `PremiumHeader`, `PremiumHeaderAuthButton.tsx`, `PremiumFooter`, `PremiumPageHead`, `PremiumPicture` (AVIF + WebP, `srcset`), `PremiumCta`, `PremiumMap`, `PremiumLegalPage`, `PremiumReservationForm.tsx`.
- `auth/`, `client/` (nav, rendez-vous, fidélité, messages, profil), `dashboard/` (nav, rendez-vous, disponibilités, clients, prestations, statistiques, profil, `categories.ts` : Diagnostic, Entretien, Freinage, Pneus, Carrosserie, Esthétique, Autre).
- Logique commune avec Diamant dans `src/lib/` (voir `Documentation/architecture_par_demo.md`) : `useHeaderUser.ts` (en-tête), `useReservation.ts` (réservation), `useConnexion.ts` (connexion) ; les composants Premium n'en gardent que le rendu. Un changement de logique dans ces fichiers touche aussi Diamant.
- `dashboard/kit/` : `Base.tsx` (en-tête, statut, squelettes, états vides, chiffres `@number-flow/react`), `Interactive.tsx` (jauge, onglets, panneau latéral, menu d'actions), `WeekAgenda.tsx` (agenda de la semaine en grille), `dates.ts`. `ui/` : messagerie, avatars, recadrage, `TimePicker`, `PremiumToaster` (sonner).

## Layouts et CSS

- `PremiumLayout.astro` : `<html class="theme-premium site-premium">`, barre de progression de lecture, curseur réticule, `SmoothScroll` (Lenis), script commun (révélations, titres `data-lines`, rideaux `.pa-clip`, parallaxe des photos, boutons magnétiques).
- `PremiumDashboardLayout.astro` (`theme-premium dashboard-premium`) sert au tableau de bord, à l'aperçu **et** à l'espace client : la navigation arrive par le slot `sidebar`. Barre latérale repliable, tiroir sur mobile, horloge.
- `src/styles/premium.css` : `.theme-premium` = jetons clairs (espaces connectés, fiches `.pa-fiche` posées sur le site sombre) ; `.site-premium` = jetons sombres `--pa-*`. Classes `pa-…` (site) et `pe-…` (espaces). Champs de formulaire toujours blancs.

## Animations

- Motion vanilla (`animate`, `scroll`, `inView`, `stagger` de `motion`) dans les `<script>` des `Auto*.astro` et du layout ; états de départ en CSS sous `.js`, rien d'animé si `prefersReducedMotion()`.
- Héros : zoom d'arrivée, parallaxe, titre ligne par ligne. Chiffres en cadrans SVG. Grands mots en deux lignes opposées. Prestations : bande horizontale collante au-dessus de 992 px sans mouvement réduit, liste simple sinon. Étapes : photo collante et trait rouge piloté par `scroll()`.
- `AutoAtelier` (« Votre voiture au pont, point par point ») : section épinglée (420svh) où une berline low-poly tourne sur un pont ciseaux ; quatre repères (pneus et freins, vidange et moteur, diagnostic électronique, carrosserie) suivent la voiture, la liste à gauche et la légende à droite suivent l'étape, avec le nom et le prix de la prestation la plus proche (trouvée par le nom dans `chargerPrestations()`, rien d'affiché sinon).
  - `atelier-voiture.ts` (sans dépendance, importé dans le frontmatter) : profils de la caisse, du vitrage et du pavillon, roues, cotes, points d'intervention. Le dessin SVG de repli et la scène 3D partagent ces données : modifier la silhouette ici.
  - `atelier3d.ts` : scène three, budget tenu (2 830 triangles et 11 appels de dessin par image, voiture fusionnée par matière, pont en un seul `InstancedMesh`, matériaux Lambert, une lumière hémisphérique et une directionnelle, pas de carte d'environnement ni d'ombre temps réel : ombre de contact en texture). Densité de pixels ≤ 1,25 et surface plafonnée à 1 Mpx, `antialias` seulement à densité 1, `powerPreference: 'low-power'`, shaders compilés par `compileAsync`. Aucune boucle : `poser(p)` rend une image, le script l'appelle au plus une fois par image (`requestAnimationFrame` qui regroupe les défilements, géométrie de la page lue au redimensionnement seulement), et seulement quand la section est visible.
  - Conditions : `three` importé à moins d'un écran de la section, seulement si `(min-width: 992px) and (pointer: fine) and (prefers-reduced-motion: no-preference)` et si l'appareil n'est pas modeste (`hardwareConcurrency <= 4` ou `deviceMemory <= 4` : repli `appareil`).
  - Garde : rodage de 20 images, page au repos, canvas à opacité 0,01 pour qu'il soit composé (médiane > 24 ms, deux essais : repli `rodage`) ; puis les 20 premières images en défilement (médiane > 24 ms) et une fenêtre glissante de 40 images (médiane > 30 ms) : repli `lent`. Le rodage seul ne voit pas un processeur lent (le coût vient du défilement de la page) : c'est la seconde vérification qui bascule en CPU ralenti ×4. La bascule est un fondu (0,8 s) vers le dessin, la scène est libérée ensuite. `data-mode` (`dessin`, `3d`, `repli`), `data-repli`, `data-rodage`, `data-rodage-cpu` et `data-cadence` sur la section servent à vérifier la garde.
  - Repli (mobile, tablette, mouvement réduit, WebGL absent, appareil lent) : dessin technique SVG de la même voiture avec les repères numérotés et les cotes, et liste complète des interventions avec leurs prix ; en mise en page épinglée, le repère actif du dessin passe au rouge. Ressources libérées sur `pagehide`, scène reconstruite sur `pageshow` depuis le cache.
  - Mesure (13/12/2026, 1440×900, Intel Iris Xe) : cadence non bridée, 5 à 6 ms par image en médiane, p95 10 à 12 ms ; à 60 Hz, 16,7 ms sans image perdue. CPU ralenti ×4 : 33 ms en médiane, bascule sur le dessin après une vingtaine d'images.
- Curseur réticule, boutons magnétiques, aperçu photo des services : souris seulement (`(hover: hover) and (pointer: fine)`), sans mouvement réduit. Curseur natif masqué uniquement par `html.pa-curseur-actif`, posée par le script de `PremiumLayout` au premier mouvement de souris ; il revient (réticule effacé) sur le texte courant, les champs, les listes, les formulaires (`.pa-fiche`, `.pa-auth-shell__form`), la carte et les fenêtres de dialogue. Sur ce qui se clique, les traits se resserrent sur un disque rouge à 20 %, sans texte. Listes `ZONES` / `TEXTE` du script accordées avec les règles hors couche de `premium.css`.
- Espaces : `motion/react` (toujours avec `useReducedMotion()`), recharts chargé à part (`PremiumStatsCharts.tsx`, import dynamique).

## Stockage et événements

- `localStorage` : `premium_client_email`, `premium_client_emails`, `premium_client_avatar`, `premium_pref_<id>`, `premium_dash_sidebar` (`replie` / `ouvert`), `premium_conversations_meta`, `premium_messages_<pro>_<client>`.
- Événements `window` : `premium:new-message` (messagerie), `premium:avatar-changed` (`detail: { avatarUrl }`, émis par le profil client et le profil pro après enregistrement de l'avatar, écouté par l'en-tête ; le profil client met aussi à jour `premium_client_avatar`).
- Images : `public/images/premium/` (sources dans `SOURCES.md`), `avatars/` au style de la démo.

## Tests

`BASE_URL=http://localhost:4322 npx playwright test -g premium --output <dossier>` (52 tests) : pages publiques bureau et mobile, mouvement réduit, tableau de bord et espace client avec session simulée, renvoi à la connexion sans session, réservation, six pages d'aperçu, lien d'aperçu sur la connexion. Le test des messages client est parfois instable (passe au second essai).

## Pièges

- Deux jeux de jetons : ne pas passer les espaces connectés en sombre ; un composant partagé entre site et fiche doit vivre sous `.pa-fiche`.
- Le nom affiché vient de la base quand elle répond et peut différer de « Premium Auto » écrit dans les mentions légales.
- `SmoothScroll` (Lenis, `anchors: true`) intercepte tout lien `#…` de la page.
- Écran « Finaliser votre compte » (`PremiumCompleteProfileForm`) jamais vu en vrai : il faut un retour Google OAuth.
