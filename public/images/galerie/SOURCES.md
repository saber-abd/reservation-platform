# Captures des démos (galerie/ et commercial/)

Captures d'écran des démos du site, refaites le 12 décembre 2026 (tour 3 de la refonte) sur le serveur de dev.

## Réglages

- Bureau : fenêtre 1440 × 900, échelle 1,5 (PNG 2160 × 1350), encodé en AVIF (q55) et WebP (q74) à 2160, 1600 et 960 px de large ; vignette 320 × 200 (`-thumb`) pour `galerie/`.
- Mobile (`commercial/*-mobile`) : fenêtre 390 × 844, échelle 2 (780 × 1688), encodé à 780 et 390 px.
- Bandeau cookies déjà répondu (`localStorage.cookie_consent`), barre d'outils de dev Astro et curseurs personnalisés masqués, souris hors de la page, 2,5 à 4,5 s d'attente pour laisser finir les animations.

## Données

- Sites publics : données réelles de la démo.
- Premium, tableau de bord (`premium-tableau`, `premium-stats`, `clientele`) : aperçu sans compte `/demo-premium/apercu/dashboard/` (données fictives de `src/lib/preview.ts`).
- Premium et Diamant, espaces connectés : faux backend des tests (`tests/support/supabase-mock.ts`), enrichi pour Diamant (une année de rendez-vous sur la carte du salon, clients de `src/lib/diamantDemoData.ts`, équipe de quatre comptes, quelques messages, un client banni). Tous les noms sont fictifs.

## Correspondance

| Fichier | Page | Cadrage |
| --- | --- | --- |
| `galerie/diamant/tableau-de-bord` | `/demo-diamant/dashboard/` | Vue d'ensemble |
| `galerie/diamant/plage-personnalisee` | `/demo-diamant/dashboard/statistiques` | Période « Personnalisé », trois mois choisis |
| `galerie/diamant/gestion-equipe` | `/demo-diamant/dashboard/droits` | Onglet Équipe |
| `galerie/diamant/permissions` | `/demo-diamant/dashboard/droits` | Onglet Permissions |
| `galerie/diamant/moderation-clients` | `/demo-diamant/dashboard/droits` | Onglet Clients et modération |
| `galerie/diamant/messagerie` | `/demo-diamant/dashboard/messages` | Fil d'une cliente ouvert |
| `galerie/diamant/recherche` | `/demo-diamant/dashboard/recherche` | Recherche « Coupe » |
| `galerie/diamant/fidelite-client` | `/demo-diamant/espace-client/fidelite` | Espace client |
| `galerie/premium/clientele` | `/demo-premium/apercu/dashboard/clients` | Fiche du premier client ouverte |
| `galerie/premium/espace-client` | `/demo-premium/espace-client/` | Espace client |
| `galerie/premium/fidelite` | `/demo-premium/espace-client/fidelite` | Espace client |
| `commercial/premium-tableau` (et `galerie/premium/rendez-vous`) | `/demo-premium/apercu/dashboard/` | |
| `commercial/premium-stats` (et `galerie/premium/statistiques`) | `/demo-premium/apercu/dashboard/statistiques` | |
| `commercial/<démo>-accueil` (et `galerie/<démo>/site-vitrine`) | `/demo-<démo>/` | Haut de l'accueil |
| `commercial/<démo>-mobile` | `/demo-<démo>/` | Haut de l'accueil, mobile |
| `commercial/standard-services`, `-reservation`, `-apropos`, `-contact` (et `galerie/standard/…`) | pages publiques Standard | Haut de page |

`commercial/galerie-standard-fond-1600` n'est pas une capture (photo de fond de `/galerie/standard`) : non modifiée.
Les fichiers `galerie/standard/*`, `galerie/premium/{site-vitrine,rendez-vous,statistiques}` et `galerie/diamant/site-vitrine` ne sont pas affichés (les pages utilisent la version `commercial/` à la place) ; ils sont tenus identiques à celle-ci.

## Vérification (12/12/2026)

Chaque PNG regardé avant encodage ; toutes les images référencées par `index.astro`, `Capture.astro`, `CadreTelephone.astro` et `FormulaGallery.astro` présentes (AVIF + WebP, toutes tailles) ; `/`, `/galerie/standard`, `/galerie/premium` et `/galerie/diamant` regardées avec les nouvelles images, aucune image en erreur ; `tests/pages.spec.ts -g "commerciale|galerie"` : 26/26.

## Refaire les captures

1. Serveur de dev lancé (`npx astro dev --port 4322`).
2. `MSYS_NO_PATHCONV=1 node scripts/captures/captures.mjs <dossier-png> [nom1,nom2...]` : PNG bruts (bureau 2160×1350, mobile 780×1688), à regarder avant de continuer.
3. `node scripts/captures/encoder.mjs <dossier-png> [nom1,nom2...]` : AVIF + WebP aux tailles attendues dans `public/images/galerie/` et `public/images/commercial/`.
