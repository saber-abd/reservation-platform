# Agent « commercial » : AG2I, prix, TVA, devis

Commits : `feat(tour4-commercial): …`. Lire aussi `src/components/commercial/CLAUDE.md` et `Documentation/commercial/*.md`.

## Périmètre

Page commerciale : `src/pages/index.astro`, `devis.astro`, `contact.astro`, `notre-histoire.astro`, `galerie/*.astro`, pages légales et d'authentification commerciales, `src/components/commercial/**` **sauf `curseur.ts`**, `src/layouts/commercial/**`, `src/styles/commercial.css` **hors règles du curseur**, `src/data/devis.json`, `src/lib/devis.ts`, `Documentation/commercial/**`, `src/components/commercial/CLAUDE.md`, `public/` (favicon, images de marque commerciales). Ne pas toucher au CLAUDE.md racine (le coordinateur le fait).

## Demandes du propriétaire

1. **Nouveau nom** : l'entreprise ne s'appelle plus SaberWeb (SaberWeb.dev) mais **AG2I**, « Accompagnement, Gestion, Informatique et Infrastructure ». Le remplacer partout sur la page commerciale (en-tête, pied de page, titres, meta, Open Graph, JSON-LD, pages légales, textes) et dans `Documentation/commercial/`. Logo provisoire : le mot « AG2I » en typographie soignée (composant `Logo.astro`, constantes dans `marque.ts`), sans pictogramme générique ; le vrai logo sera choisi à part (pistes dans le projet Framer « AG2I · pistes de logo »). Développer le sigle une fois là où c'est utile (pied de page, « Notre histoire »). Ne pas changer le domaine technique ni les URL ; garder les adresses email ou domaines « saberweb » qui servent de coordonnées et les lister dans le rapport. Pages légales : ne fabriquer aucune donnée (SIRET, adresse…), lister ce qui manque.
2. **Prix** (dans `devis.json` uniquement) : Standard **700 € HT**, Premium **1 100 € HT**, Diamant **sur devis** (selon les options, à discuter avec le client) : « Sur devis » partout pour Diamant (accueil, galerie Diamant, simulateur ; estimation indicative des options possible si elle est clairement non engageante, sinon appel à nous contacter). Options et maintenance cohérentes avec ces forfaits, montants justes, choix notés dans le rapport.
3. **TVA** : réglage `meta.tva` dans `devis.json` (`{ "applicable": false, "taux": 20, "mention": "TVA non applicable, art. 293 B du CGI" }`) lu par le simulateur et les pages : si applicable, HT + TVA + TTC ; sinon HT + mention. Laisser `applicable: false` (micro-entreprise en franchise ; seuil 2026 : 37 500 € de chiffre d'affaires en prestations de services).
4. **Page devis** : le total mélangeait notre prix et 12 mois de frais, d'où un prix gonflé qui ne correspond pas à l'accueil. Récapitulatif attendu : (a) en **gras**, « Notre prestation » : forfait + options cochées, HT, ligne par ligne ; (b) ligne TVA selon le réglage ; (c) à part, « Frais de fonctionnement » (hébergement, domaine, base, emails…, payés à leur prix réel, par mois et sur 12 mois) et la maintenance facultative ; (d) ensuite seulement, « Coût total la première année » présenté comme notre prestation + frais. « Notre prestation » sans option = le prix affiché sur l'accueil.
5. **Accueil** : dans la section où défilent les captures d'écran des démos, retirer le petit texte de légende sous les photos.
6. Mettre à jour `Documentation/commercial/` (grille tarifaire, fiche tarifs client, étude de marché : nouveaux prix, nouveau nom, coût sur trois ans recalculé) et `src/components/commercial/CLAUDE.md` (titre « Page commerciale : AG2I », prix, TVA, devis). Jamais de mention d'IA.

## État au 13/12/2026

Fait (`56eacaa`) : nom AG2I, `Logo.astro`, `marque.ts`, prix, Diamant sur devis, `meta.tva`, récapitulatif du devis, pages légales, galeries, accueil.

À vérifier ou finir :
- grep `SaberWeb|saberweb` dans `src/` et `Documentation/commercial/` : lister ce qui reste et pourquoi ;
- légende sous les captures défilantes de l'accueil bien retirée ;
- `Documentation/commercial/*.md` et `src/components/commercial/CLAUDE.md` à jour ;
- captures bureau et mobile : accueil (en-tête, formules, captures), `/devis` (Standard, Premium, Diamant, avec et sans options), `/galerie/diamant`, une page légale ;
- `BASE_URL=http://localhost:4322 npx playwright test tests/pages.spec.ts --trace off --output <dossier>` (adapter les tests qui vérifient l'ancien nom ou les anciens prix sans affaiblir ce qu'ils vérifient).

Rapport final : ce qui a changé, choix de prix des options et de la maintenance, ce qui reste « saberweb » et pourquoi, données légales manquantes.

## Terminé le 13/12/2026 (`56eacaa`, `f1c5f97`)

Tests `pages.spec.ts` : 103 réussis, 3 instables au premier essai (première compilation). Options relevées d'environ 50 % (détail dans `Documentation/commercial/grille_tarifaire.md`), maintenance inchangée (25 / 45 / 75 € par mois). Légende de la colonne collante des fonctionnalités retirée (celle de l'éventail du héros gardée). Open Graph et JSON-LD `Organization` ajoutés.

Restes pour le propriétaire : `saberweb.dev/devis` et `saberweb.dev/contact` dans `fiche_tarifs_client.md` (coordonnées à décider) ; domaine définitif dans `marque.domaine` ; favicon avec le vrai logo ; données légales manquantes (éditeur, statut, SIRET, adresse, e-mail, directeur de la publication, région Supabase ; CGV) ; repère interne de prix pour Diamant. Le bloc curseur de `commercial.css` appartient à l'agent curseurs (non commité par cet agent).
