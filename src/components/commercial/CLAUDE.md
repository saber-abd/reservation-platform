# Page commerciale : AG2I

À lire avec le `CLAUDE.md` racine. Site d'AG2I (Accompagnement, Gestion, Informatique et Infrastructure, anciennement SaberWeb.dev, renommé le 13/12/2026) qui vend les trois formules : accueil qui se déroule au défilement, pages de détail par formule, simulateur de devis, contact.

## Métier et direction artistique

- Studio web à taille humaine. Fond blanc et pierre (`#fafaf9`, `#f5f5f4`), encre `#1c1917`, section sombre `#0c0a09`, accent rose `#e11d48`, une couleur par formule : Standard `#0284c7`, Premium `#e11d48`, Diamant `#7c3aed`. Ces tons sont un choix du propriétaire (retour du 16/11 : revenir aux couleurs d'avant la refonte) ; ne pas les « corriger » d'après la consigne « ni violet ni rose » de `brief-commun.md`.
- Polices : Bricolage Grotesque Variable (titres) et Geist Variable (texte, avec l'italique).
- Aucun témoignage, logo de client ni chiffre inventé ; aucune mention « IA » ; ton sobre.

## Pages (`src/pages/`, racine)

- `index` (accueil), `galerie/standard`, `galerie/premium`, `galerie/diamant` (détail d'une formule, ancres conservées), `devis` (`DevisSimulateur`, accepte `?formule=` et `?options=`), `contact` (formulaire EmailJS côté navigateur, prérempli depuis le devis, piège à robots), `notre-histoire` (`equipe.ts`), `mentions-legales`, `cgu`, `confidentialite`, `cookies`.
- Routage de l'authentification des démos : `connexion` (`CommercialOAuthCallback`, retour de Google OAuth), `inscription`, `mot-de-passe-oublie`, `reinitialiser-mot-de-passe` (redirections en ligne vers la démo mémorisée dans `oauth_demo_redirect` ou `preferred_demo`, sinon Premium).
- Accueil, dans l'ordre : héros (vraies captures dans `CadreNavigateur` et `CadreTelephone`), bandeau défilant, trois formules (section épinglée, crans 1 / 2 / 3, objet 3D), fonctionnalités en colonne collante (sans légende sous la capture, retirée le 13/12), méthode en trois étapes (trait qui se dessine), qui sommes-nous sur fond sombre, FAQ en deux volets, appel final.

## Composants (`src/components/commercial/`)

- `marque.ts` : nom (`marque.nom`), sigle développé (`marque.developpe`, donné une fois dans le pied de page, « Notre histoire » et les mentions légales), `titrePage()` pour les `<title>`, `adresseDemo()` pour les barres d'adresse des captures (chemin seul tant que `marque.domaine` est vide). Aucun nom écrit à la main ailleurs. `Logo.astro` : logo provisoire, le mot seul en Bricolage Grotesque, le chiffre en couleur d'accent, sans pictogramme (un vrai logo est à venir).
- `offre.ts` : paliers, prix (`prixAffiche()` : « dès 700 € » ou « Sur devis »), frais, `MENTION_TVA`, `MENTION_PAIEMENT` (paiement en ligne Stripe possible plus tard), tous calculés depuis `src/data/devis.json` par `src/lib/devis.ts`. Aucun prix écrit à la main ailleurs.
- Prix (`devis.json`) : Standard 700 €, Premium 1 100 €, Diamant sans `prix` = sur devis (`noteSurDevis`, options affichées comme indicatives). Maintenance dans la catégorie `maintenance`, à part des frais de fonctionnement. TVA : `meta.tva` (`applicable: false` = franchise en base, mention de l'art. 293 B ; `true` = HT, TVA et TTC sur notre prestation et la maintenance). Grille expliquée dans `Documentation/commercial/grille_tarifaire.md`.
- Récapitulatif du simulateur, dans cet ordre : notre prestation (forfait + options, ligne par ligne, total HT, même prix que l'accueil sans option), TVA, puis à part frais de fonctionnement (par mois, 12 mois, détail) et maintenance, enfin coût total de la première année (`calculerDevis` : `prestation`, `fraisAnnuels`, `maintenanceAnnuelle`, `premiereAnnee`, null si sur devis).
- `FormulaGallery.astro` (galerie de captures et visionneuse plein écran, flèches, Début, Fin, Échap, Web Animations API), `Capture.astro`, `CadreNavigateur.astro`, `CadreTelephone.astro`, `Avatar.astro`, `BrandIcon.astro`, `LegalPage.astro`, `DevisSimulateur.tsx`.
- `equipe.ts` (profils, sans établissement, employeur ni statut étudiant), `contact.ts` (téléphone, WhatsApp, identifiants publics EmailJS ; e-mail vide = bouton masqué), `curseur.ts`, `formules3d.ts`, `auth/`.

## Layout et CSS

- `src/layouts/commercial/CommercialLayout.astro` : balises Open Graph (nom de `marque.ts`), pilule de navigation qui se compacte au défilement, menu « Formules » (survol et focus en CSS, clic et Échap en script), `SmoothScroll`, bandeau cookies. Script commun : `initReveal()`, `pauseOffscreen()`, `initCurseur()`, et GSAP importé dynamiquement seulement si la page a des titres `[data-split]`.
- `src/styles/commercial.css` : `@source` sur `components/commercial`, `layouts/commercial`, `pages/galerie` et `pages/*.astro` (fichiers de la racine seulement). Jetons `--color-papier`, `sable`, `carte`, `encre`, `nuit`, `gris`, `filet`, `accent…`, `f-<formule>` (`-fonce`, `-pale`, `-fond`). Les pages galerie gardent leurs teintes propres (échelles en tête du fichier).

## Animations

- Accueil : GSAP + ScrollTrigger + SplitText dans le `<script>` de `index.astro`, tout dans `gsap.matchMedia()` : `MQ.motion` (général), `MQ.motion` + souris (effets au pointeur), `MQ.desktop` (épinglage des formules, colonne collante). Sous 992 px ou en mouvement réduit : sections empilées.
- Crans des formules : `stopPropagation()` puis `lenis.scrollTo(…, { force: true })`, car Lenis (`anchors: true`) intercepte les liens `#…`. Trait de la méthode : masque `clip-path` piloté par la variable `--p` (GSAP arrondissait `strokeDashoffset`).
- `formules3d.ts` : écran et téléphone en géométrie construite dans le code, écrans texturés avec les captures. `three` importé dynamiquement à l'approche de la section, seulement au-dessus de 992 px, avec une souris, sans mouvement réduit ; un seul canvas, densité de pixels plafonnée à 1,5, rendu seulement quand l'état change, `detruire()` libère tout. Sinon les captures fixes restent.
- `curseur.ts` : souris seulement, sans mouvement réduit ; curseur natif masqué uniquement par la classe `html.curseur-actif`, posée par le script au premier mouvement de souris ; il revient (et le rond s'efface) sur le texte courant, les champs, les listes, les zones éditables, les iframes et les fenêtres de dialogue. Aucun texte dans le curseur : sur un lien ou un bouton, disque rose à 18 % cerclé d'un filet ; sur un élément `data-curseur` (captures, vue 3D), même disque plus grand, la valeur de l'attribut est ignorée. Listes `NATIF`, `INTERACTIF`, `TEXTE` du script accordées avec les règles du curseur de `commercial.css` (hors couche, après le bloc « CURSEUR PERSONNALISÉ »).

## Captures des démos

- `public/images/commercial/` (accueil) et `public/images/galerie/<démo>/` (pages galerie). Méthode et correspondance : `public/images/galerie/SOURCES.md`.
- Les refaire avec le faux backend des tests, mêmes noms et tailles : `MSYS_NO_PATHCONV=1 node scripts/captures/captures.mjs <dossier> [noms]` (serveur `BASE_URL`, par défaut le port 4322), regarder les PNG, puis `node scripts/captures/encoder.mjs <dossier> [noms]` (AVIF + WebP).

## Stockage et événements

- `localStorage` `preferred_demo` et `sessionStorage` `oauth_demo_redirect` (écrits par `src/lib/auth.ts`) décident de la démo de destination.
- `CommercialOAuthCallback` et `CommercialCompleteProfileForm` écrivent les clés de la démo d'origine (`prefixeDemo()` : `<démo>_client_email`, `<démo>_client_emails`, `<démo>_client_avatar`, `<démo>_pref_<id>`, `diamant` par défaut), comme la connexion de cette démo. Avant le 13/12/2026 elles étaient toujours en `diamant_…` (reste de l'authentification commune). `enrollClientInDemo` (`src/lib/queries.ts`) écrit en plus `diamant_client_emails` pour toutes les démos. Aucun événement `window` propre.

## Tests

`BASE_URL=http://localhost:4322 npx playwright test -g "page commerciale" --output <dossier>` (26 tests : les 13 pages, bureau et mobile). `tests/pages.spec.ts` vérifie aussi `/` en mouvement réduit et sans AOS ni polices sous licence.

## Pièges

- Une page dans un nouveau sous-dossier de `src/pages/` (hors `galerie/`) n'a pas de `@source` : ses classes Tailwind ne seront pas générées.
- Les pages galerie ont gardé leur structure d'avant la refonte (choix du propriétaire) ; certains commentaires HTML (« Glassmorphism ») sont des restes.
- L'écran « Finaliser votre compte » n'a été vu qu'avec le faux backend (session client simulée sur `/connexion`, `oauth_demo_redirect` posé, fiche client renvoyée sans téléphone) : jamais avec un vrai retour Google.
