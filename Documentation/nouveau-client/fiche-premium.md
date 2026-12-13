# Fiche client : formule Premium

À remplir pendant le rendez-vous, dans l'ordre. Puis donner la fiche à Claude avec `Documentation/nouveau-client/CLAUDE.md`. Exemple rempli : `fiche-exemple-premium.md`.

La colonne « Où ça va » renvoie au code de la démo Premium (dépôt de démonstration). Après l'aplatissement du site client (§ 4 du mode d'emploi), `src/pages/demo-premium/…` devient `src/pages/…`. « En base » = table Supabase du projet du client, remplie par `supabase/seed/client.sql` puis modifiable par le professionnel dans son tableau de bord. Quand la base répond, ses valeurs passent avant celles de `src/config/site.ts`.

Laisser vide ce que le client n'a pas : la section correspondante sera retirée, jamais inventée.

## 1. Le commerce

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Nom commercial (tel qu'affiché) | | `premiumAutoConfig.business.name` (`src/config/site.ts`) et `professionals.business_name` en base : logo texte de `PremiumHeader.astro` et `PremiumFooter.astro`, titres d'onglet (`PremiumLayout.astro`), nom en filigrane du pied de page |
| Métier en quelques mots (« garage automobile ») | | `premiumAutoConfig.business.activity` et `professionals.activity` : titre d'onglet (`pageTitle` de `PremiumLayout.astro`), fiche du tableau de bord |
| Présentation courte (2 ou 3 phrases) | | `premiumAutoConfig.business.description` et `professionals.description` : meta description par défaut (`PremiumLayout.astro`), chapeau de la page À propos (`src/pages/demo-premium/a-propos.astro`) |
| Adresse complète | | `premiumAutoConfig.business.address` et `professionals.address` : héros (`AutoHero.astro`), appel final (`PremiumCta.astro`), pied de page, contact, menu mobile |
| Coordonnées GPS (Claude les calcule si vide) | | `premiumAutoConfig.business.lat` et `business.lng` : carte de `src/pages/demo-premium/contact.astro` (`PremiumMap.astro`) |
| Zone servie ou précision d'accès (parking, dépôt des clés…) | | texte de `PremiumCta.astro` (« Dépôt du véhicule ») et de la page contact |
| Année d'ouverture, taille de l'équipe, surface, spécialité (repères chiffrés réels) | | `reperes` de `PremiumPageHead` dans `src/pages/demo-premium/a-propos.astro` (Ouverture, Équipe, Surface, Véhicules) |

## 2. Contact et réseaux

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Téléphone affiché | | `premiumAutoConfig.business.phone` et `professionals.phone` : héros, appel final, pied de page, contact, menu mobile |
| Email affiché au public | | `premiumAutoConfig.business.email` et `professionals.email` : pied de page, contact (`data-business-email` du formulaire) |
| Email qui reçoit les réservations et les messages | | `professionals.email` en base (lu par `src/pages/api/send-email.ts`) |
| Email qui reçoit le formulaire de contact | | destinataire du modèle EmailJS « contact » (réglé dans EmailJS par le propriétaire) ; identifiants `serviceID`, `templateID`, `publicKey` dans `src/pages/demo-premium/contact.astro` |
| Délai de réponse annoncé (« sous 24 h ouvrées ») | | `legende` de `PremiumPageHead` et message de succès dans `src/pages/demo-premium/contact.astro` |
| Instagram, Facebook, Google Business, autres (adresses complètes) | | aucun emplacement dans la démo Premium : liens à ajouter dans la colonne « Informations » de `PremiumFooter.astro` |

## 3. Horaires

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Horaires d'ouverture affichés, par plage de jours (« Lundi - Vendredi : 8h00 - 19h00 ») | | `premiumAutoConfig.business.openingHours` (`{ day, hours }`) : `PremiumCta.astro`, `PremiumFooter.astro`, contact ; la première ligne seule dans le héros (`AutoHero.astro`) |
| Créneaux réservables en ligne (jours, heures, pause midi) | | table `availability_rules` (`days_of_week` 0 = dimanche, `start_time`, `end_time`) via `supabase/seed/client.sql`, puis page Disponibilités du tableau de bord |
| Durée d'un créneau (15, 30, 60 min) | | `availability_rules.slot_duration_minutes` |
| Fermetures annuelles connues | | exceptions de `availability_rules` (`is_exception`, `exception_date`), saisies par le professionnel |

## 4. Textes

Écrire les textes tels que le client les dit ; Claude les met en forme sans rien ajouter. Sans réponse, la section est retirée.

### 4.1 Accroche du héros (trois lignes courtes, la dernière ressort en couleur)

Réponse :

Où ça va : constante `lignes` de `src/components/premium/AutoHero.astro` (aujourd'hui « Le prix annoncé / avant de lever / la voiture. »).

### 4.2 Phrase sous l'accroche (ce que fait le commerce, en une ou deux phrases)

Réponse :

Où ça va : paragraphe `pa-lead` de `AutoHero.astro` ; mention « Rendez-vous : En ligne, confirmé par e-mail » du même fichier.

### 4.3 Le commerce en chiffres (quatre chiffres réels avec une phrase chacun : postes de travail, délai moyen, garantie, taux de rendu à l'heure…)

Réponse :

Où ça va : constante `jauges` (`valeur`, `max`, `unite`, `titre`, `texte`) de `src/components/premium/AutoStats.astro`, avec le titre « Quatre ponts, cinq techniciens. » et le paragraphe de surface du même fichier. Moins de quatre chiffres réels : la section est réduite ou retirée de `src/pages/demo-premium/index.astro`.

### 4.3 bis Points d'intervention de la section 3D (garage seulement : quatre zones, titre, deux phrases, deux repères chiffrés chacune)

Réponse :

Où ça va : constante `interventions` (`titre`, `texte`, `fiche`, mots-clés de `trouver()` qui relient chaque zone à une prestation) et titre « Votre voiture au pont, point par point. » de `src/components/premium/AutoAtelier.astro` (voiture en 3D : `atelier3d.ts`, dessin de repli : `atelier-voiture.ts`). Autre métier qu'un garage : la section est retirée de `index.astro`.

### 4.4 Mots du métier pour le bandeau défilant (huit mots)

Réponse :

Où ça va : `ligne1` et `ligne2` de `src/components/premium/AutoMots.astro`, plus la phrase `sr-only` du même fichier (accueil et À propos).

### 4.5 Déroulé d'un rendez-vous (quatre étapes : titre, une ou deux phrases, durée)

Réponse :

Où ça va : constante `etapes` (`titre`, `texte`, `meta`) et titre « Rien ne se fait sans votre accord. » de `src/components/premium/AutoEtapes.astro`.

### 4.6 Histoire (deux paragraphes : origine, équipe aujourd'hui)

Réponse :

Où ça va : section « Histoire » de `src/pages/demo-premium/a-propos.astro` (titre en deux lignes et deux paragraphes écrits dans la page).

### 4.7 Engagements ou valeurs (trois : titre et une phrase)

Réponse :

Où ça va : constante `engagements` de `src/pages/demo-premium/a-propos.astro`.

### 4.8 Formations, diplômes, agréments (intitulé, organisme, année)

Réponse :

Où ça va : constante `habilitations` de `src/pages/demo-premium/a-propos.astro`.

### 4.9 Ce qui est compris dans chaque prestation (quatre garanties concrètes)

Réponse :

Où ça va : constante `compris` et `reperes` (Devis, Garantie, Paiement) de `src/pages/demo-premium/services.astro`, avec le chapeau de la page.

### 4.10 Moyens de paiement acceptés

Réponse :

Où ça va : repère « Paiement » de `src/pages/demo-premium/services.astro`.

### 4.11 À apporter ou à prévoir le jour du rendez-vous (trois éléments)

Réponse :

Où ça va : constante `aPrevoir` de `src/pages/demo-premium/reservation.astro`.

### 4.12 Phrase d'appel final (deux ou trois lignes courtes)

Réponse :

Où ça va : prop `lignes` de `<PremiumCta>` dans `src/pages/demo-premium/index.astro` ; valeur par défaut `['Un créneau', 'cette semaine ?']` dans `PremiumCta.astro` (autres pages).

### 4.13 Avis clients réels (prénom et initiale, texte, note ; avec l'accord du client)

Réponse :

Où ça va : la démo Premium n'affiche pas d'avis sur son site. Si le client en veut, section à ajouter (Claude reprend le style des autres sections) ; sinon rien.

## 5. Prestations

Une ligne par prestation, dans l'ordre d'affichage.

| Nom | Description (une phrase) | Durée (min) | Prix TTC (0 = sur devis) | Catégorie | Prix affiché si différent (« À partir de 49 € ») |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

Où ça va :

- En base : table `services` (`name`, `description`, `duration_minutes`, `price`, `category`) via `supabase/seed/client.sql` ; c'est ce que lisent l'accueil (`AutoServicesGrid.astro`), la page `services.astro` et la réservation (`PremiumReservationForm.tsx`).
- Liste de secours : `REPLI` (`nom`, `description`, `duree`, `prix` en texte) dans `src/components/premium/prestations.ts`.
- Catégories : `CATEGORIES` et `CATEGORIE_PAR_DEFAUT` de `src/components/premium/dashboard/categories.ts`.
- Photo de chaque prestation : choisie d'après le nom par `imagePourPrestation()` dans `src/components/premium/prestations.ts`.

## 6. Photos

Originaux en JPG ou PNG, au moins 2400 px de large pour le héros et 1600 px pour les autres, envoyés par lien (pas par messagerie, qui compresse). Le client confirme qu'il a les droits. Sans photo du client, Claude propose des photos Unsplash ou Pexels.

| Emplacement | Photo fournie (nom du fichier) | Où ça va |
| --- | --- | --- |
| Héros de l'accueil, histoire (À propos) : un geste de travail | | `IMAGES.cle` (fichier `atelier-moteur`, 800/1400/2000, 4:3) dans `src/components/premium/prestations.ts` |
| Le lieu de travail (étapes de l'accueil, en-tête À propos, pages de compte) | | `IMAGES.atelier` (`atelier`, 3:2) ; `PremiumAuthShell.astro` |
| Une photo par famille de prestations | | `IMAGES.moteur`, `diagnostic`, `chassis`, `pneus`, `lavage`, `detailing`, `outils` du même fichier |
| Légende et crédit de chaque photo | | `figcaption` de `AutoEtapes.astro` et `a-propos.astro` ; `public/images/premium/SOURCES.md` |

Conversion par Claude : `node scripts/optimize-image.mjs <fichier> public/images/premium <nom> <largeurs>`.

## 7. Couleurs, ambiance, logo

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Garder le site sombre de la démo, ou un site clair | | jetons `.site-premium` de `src/styles/premium.css` (`--pa-carbone`, `--pa-graphite`, `--pa-blanc`…) |
| Couleur principale (code ou exemple : enseigne, logo) | | `--pa-rouge`, `--pa-rouge-fonce` (site), `--primary`, `--ring` de `.theme-premium`, `--pe-rouge` de `.dashboard-premium`, couleur du marqueur dans `PremiumMap.astro`, `PremiumStatsCharts.tsx`, `<meta name="theme-color">` des deux layouts |
| Ambiance souhaitée, sites qu'il aime | | choix de Claude dans le style de la démo, à valider par captures |
| Logo (SVG de préférence, sinon PNG fond transparent) | | aucun emplacement dans la démo (logo en texte) : `public/images/premium/logo.svg` et `<img>` dans `PremiumHeader.astro` et `PremiumFooter.astro` |
| Icône d'onglet | | à ajouter : `public/favicon.svg` et `<link rel="icon">` dans `PremiumLayout.astro` et `PremiumDashboardLayout.astro` |
| Police imposée (charte) | | Fontsource libre uniquement : import dans les deux layouts, `--font-sans` et `--font-heading` de `src/styles/premium.css` (aujourd'hui Archivo) |

## 8. Fidélité

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Avantage offert tous les 3 passages (grade Argent) | | `LOYALTY_REWARDS.everyThird` (`perk`, `ready`, `next`) de `src/components/premium/client/PremiumLoyaltyClientPanel.tsx` |
| Avantage offert tous les 2 passages (grade Or) | | `LOYALTY_REWARDS.everySecond` du même fichier |
| Barème (100 points par passage, Argent 300, Or 600) : le garder ? | | `getLoyaltyData()` de `src/lib/loyalty.ts` et texte `sub` du panneau |

## 9. Domaine et mise en ligne

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Domaine souhaité (et s'il est déjà acheté, chez qui, à quel nom) | | `site` de `astro.config.mjs`, `url` de `premiumAutoConfig` (`src/config/site.ts`), `public/robots.txt`, Supabase (URL Configuration), domaine personnalisé Cloudflare |
| Nom court du projet (`<slug>`) | | `name` de `wrangler.jsonc` et de `package.json`, dossier `clients/<slug>`, dépôt GitHub |
| Date de mise en ligne visée | | |

## 10. Options du devis retenues

Cocher ce qui figure au devis signé (identifiants de `src/data/devis.json`). Le tableau du § 13 du mode d'emploi dit ce qui existe déjà dans le code.

| Option | Retenue (oui / non) | Remarque |
| --- | --- | --- |
| `pages-sup` (deux pages supplémentaires : lesquelles ?) | | |
| `redaction` (rédaction des textes) | | |
| `multilingue` (version anglaise) | | non développée |
| `sync-agenda` (synchronisation Google Agenda) | | non développée en Premium |
| `rappel-email` (rappel la veille) | | non développé |
| `rappel-sms` | | non développé |
| `avis-google` (demande d'avis) | | non développée |
| `acompte` (acompte en ligne) | | non développé |
| `email-pro` (adresse au domaine du client) | | action du propriétaire |
| `maintenance` | | contrat |

## 11. Mentions légales

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Raison sociale | | `src/pages/demo-premium/mentions-legales.astro` (éditeur, propriété intellectuelle), `description` des trois pages légales |
| Forme juridique (EI, EURL, SARL, SAS…) et capital | | idem |
| Adresse du siège (si différente) | | idem |
| RCS ou répertoire des métiers, ville et numéro | | idem |
| SIRET | | idem |
| TVA intracommunautaire, ou franchise (art. 293 B du CGI) | | idem |
| Directeur de la publication (nom, prénom) | | idem |
| Hébergeur | Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, États-Unis | idem (rubrique Hébergement) |
| Données réellement demandées aux clients (véhicule ? autre ?) | | `src/pages/demo-premium/politique-de-confidentialite.astro`, champ « Votre véhicule » de `src/components/premium/auth/PremiumCompleteProfileForm.tsx` |
| Durée de conservation des données clients | | politique de confidentialité |
| Conditions réelles : acompte, annulation, retard, assurance pendant la prestation | | `src/pages/demo-premium/conditions-utilisation.astro` (la démo parle d'un acompte de 30 % et de l'immobilisation du véhicule) |
| Médiateur de la consommation (nom, site) | | conditions d'utilisation |

## 12. Comptes

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Email de connexion du professionnel | | compte Supabase Auth créé par le propriétaire ; `professionals.user_id` dans `supabase/seed/client.sql` |
| Garder la connexion avec Google pour les clients ? | | fournisseur Google de Supabase (propriétaire) ; bouton Google de `PremiumLoginForm.tsx` et `PremiumSignupForm.tsx` |
| Qui a accès au tableau de bord (Premium : un seul compte professionnel) | | si plusieurs personnes : formule Diamant |

## 13. Emails et services

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Adresse d'expédition des emails (celle du client ou celle du propriétaire) | | service EmailJS (propriétaire), `EMAILJS_SERVICE_ID` |
| Le client a-t-il un compte Google (pour une future synchronisation d'agenda) ? | | rien aujourd'hui en Premium |

## 14. Remarques libres

Réponse :
