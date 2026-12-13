# Démo Standard : TechDom, dépannage informatique

À lire avec le `CLAUDE.md` racine. Formule d'entrée : site vitrine, réservation envoyée dans Google Agenda, pas de comptes clients, espace pro réduit aux prestations et au profil.

## Métier et direction artistique

- TechDom, dépannage informatique à domicile et en atelier (Paris 11e). Contenus : `itRepairConfig` dans `src/config/site.ts` (nom, adresse, horaires, prestations, avis). Nom et coordonnées sont remplacés par la ligne `professionals` (`tag_bd = 'standard'`) quand Supabase répond ; les prestations, par celles de la table `services` (voir « Données »).
- « Atelier bien rangé » : fond papier `#f5f3ee`, encre bleu nuit `#101b33`, un seul accent bleu `#1f4fd6`, rouge `#e63946` réservé aux signaux. Filets, numérotation, photos légendées (« Fig. 1 »). Pas de halo, de dégradé ni de photo sombre plein écran.
- Une seule police : Instrument Sans Variable (`index.css` + `wght-italic.css`).

## Pages (`src/pages/demo-standard/`)

- Public : `index`, `services` (carte des prix), `reservation`, `a-propos`, `contact` (carte Leaflet), `mentions-legales`, `politique-de-confidentialite`, `conditions-utilisation`, `404`.
- Authentification (`StandardAuthShell.astro`) : `connexion` (lien vers l'aperçu), `mot-de-passe-oublie`, `reinitialiser-mot-de-passe`. `inscription` redirige vers `connexion`.
- Espace pro : `dashboard/services` et `dashboard/profil`. `dashboard/`, `clients`, `disponibilites`, `statistiques` redirigent vers `dashboard/services` ; `espace-client/*` redirige vers l'accueil.
- Aperçu sans compte, données fictives en lecture seule (`src/lib/preview.ts`) : `apercu/dashboard/services` et `profil` ; `apercu/` et `apercu/dashboard/` redirigent.
- Accueil, dans l'ordre : héros en deux colonnes (titre, photo d'atelier), bandeau défilant des appareils, repères chiffrés (compteurs), ce qu'on répare, vue éclatée d'un portable (`StandardEclate`), carte des prix, étapes numérotées avec trait, avis, où et quand (carte), appel final (`StandardCta`).

## Composants (`src/components/standard/`)

- Site : `StandardHeader` (se compacte au défilement, menu mobile avec `aria-expanded`, Échap, `inert`), `StandardFooter`, `StandardPageHeader`, `StandardCta`, `StandardEclate` (SVG isométrique calculé dans le frontmatter), `StandardMap` (montage par `src/lib/carte.ts`), `StandardCursor`, `StandardLegalPage`, `StandardReservationForm.tsx`, `prestations.ts` (`chargerPrestations()`).
- `auth/` : connexion, mot de passe oublié, réinitialisation, avis de bannissement.
- `dashboard/` : `StandardDashboardNav` (deux liens), `StandardServicesPanel` (formulaire en panneau latéral), `StandardProfilePanel`, `categories.ts` (Diagnostic, Dépannage, Réparation, Installation, Données, Autre).
- `ui/` : `StandardKit.tsx` (en-tête de page, panneau, onglets, squelettes, état vide, `Sheet`), `StandardSpaceNav`, `StandardToaster` (sonner), `StandardAvatarPicker` (12 avatars SVG de `public/images/standard/avatars/`), `StandardImageCropper`.

## Layouts et CSS

- `src/layouts/standard/StandardLayout.astro` : `<html class="theme-standard">`, classe `js` posée en ligne, `initReveal()`, `initCounters()`, `pauseOffscreen('.marquee')`, curseur, bandeau cookies. Pas de `SmoothScroll` (Lenis), volontairement.
- `StandardDashboardLayout.astro` : coque d'application (barre latérale sur bureau, barre du haut sur mobile), bandeau « Aperçu » sous `/apercu/`, `StandardToaster`. La navigation arrive par le slot `nav`.
- `src/styles/standard.css` : `@source` sur `components/standard`, `layouts/standard`, `pages/demo-standard`. Jetons `--color-paper`, `surface`, `ink`, `ink-soft`, `ink-mute`, `rule`, `brand`, `brand-dark`, `brand-tint`, `signal`. Classes maison `st-…` (site) et `sa-…` (espace pro, jetons `--sa-*`).

## Animations

- Site public : CSS seul. Socle `data-reveal`, compteurs `data-count`, bandeau `.marquee`. Trait des étapes et vue éclatée en `animation-timeline: view()` sous `@supports` et `prefers-reduced-motion: no-preference` ; la vue éclatée ne se fige (sticky) qu'à partir de 992 px, sinon le dessin est déjà éclaté. Ni GSAP, ni Motion vanilla, ni Lenis, ni three.
- Curseur « tête de vis » (`StandardCursor.astro`) : seulement `(hover: hover) and (pointer: fine)` sans mouvement réduit ; il remplace la flèche : le curseur natif est masqué par la classe `html.st-has-cursor`, posée par le script au premier mouvement de souris (règles hors couche en fin de `standard.css`, pour battre les utilitaires `cursor-*` et le bandeau cookies). Le curseur natif revient et la vis disparaît dans les champs, listes, zones éditables, la carte, les iframes et les fenêtres de dialogue (liste `ZONES_NATIVES` identique dans le script et le CSS). Sur un lien ou un bouton (y compris « Réserver » d'une ligne de prix), la vis grossit, tourne et se remplit d'un bleu à 18 %, sans texte ; sur le reste d'une ligne de prix, elle devient une règle de lecture.
- Espace pro : `motion/react` dans `StandardKit` et `StandardSpaceNav`, soumis à `useReducedMotion()`.

## Données, stockage, événements

- Prestations du site public (accueil, `services`, `reservation`) : `chargerPrestations()` (`prestations.ts`), lues côté serveur dans Supabase (prestations actives du premier `professionals` en `tag_bd = 'standard'`, comme Premium et Diamant), donc celles du tableau de bord ; repli sur `itRepairConfig.services` si la base ne répond pas (2,5 s) ou n'en a aucune (cas des tests et de la base actuelle). Même forme que `itRepairConfig.services` (`name`, `description`, `durationMinutes`, `price`, 0 = « Sur devis »).
- Réservation : la page passe ces prestations à `StandardReservationForm` (prop `services`), qui calcule les créneaux dans le navigateur (lundi à samedi, horaires fixes), puis appelle `POST /api/calendar` (Google Agenda, compte de service) et `/api/send-email`. Aucune écriture Supabase.
- Espace pro : Supabase (`services`, `professionals`) via `useAuthedProfessional`, qui renvoie vers `/demo-standard/connexion` sans session (redirection côté navigateur).
- `localStorage` : `standard_client_email`, `standard_client_emails` (écrits par `StandardLoginForm`). Aucun événement `window` propre à la démo.
- Images : `public/images/standard/` (photos Unsplash en AVIF + WebP, sources dans `SOURCES.md`).

## Tests

`BASE_URL=http://localhost:4322 npx playwright test -g standard --output <dossier>` (42 tests) : pages publiques bureau et mobile, mouvement réduit de l'accueil, prestations et profil avec session simulée, renvoi à la connexion sans session, réservation, aperçu, lien d'aperçu sur la connexion, redirections des pages retirées (`STANDARD_REDIRECTS` dans `tests/support/routes.ts`).

## Pièges

- Les prestations du site public viennent de la base seulement si un `professionals` en `tag_bd = 'standard'` existe et que la table `services` est lisible sans session ; sinon c'est le repli `itRepairConfig` qui s'affiche, sans message.
- `standard.css` recale les échelles Tailwind `blue`, `rose`, `slate` et `stone` sur la palette de la démo (les îlots s'en servent) : ici, `rose-600` est bleu.
- Les pages retirées sont des redirections serveur testées : ne pas les supprimer, ni réintroduire espace client ou inscription sans décision du propriétaire.
- Garder cette démo la plus légère des trois (crescendo voulu) : pas de Lenis, GSAP ni three.
- Catégorie = texte libre en base : une ancienne valeur (« Femmes ») reste affichée et sélectionnable (`categories.ts`).
