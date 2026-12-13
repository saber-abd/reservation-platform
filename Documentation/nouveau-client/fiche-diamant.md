# Fiche client : formule Diamant

À remplir pendant le rendez-vous, dans l'ordre. Puis donner la fiche à Claude avec `Documentation/nouveau-client/CLAUDE.md`. Exemple de niveau de détail (formule Premium) : `fiche-exemple-premium.md`.

Formule Diamant : site éditorial animé, réservation en base, espace client, tableau de bord avec équipe, rôles, messagerie et modération. La colonne « Où ça va » renvoie au code de la démo Diamant (salon de coiffure) ; après l'aplatissement du site client, `src/pages/demo-diamant/…` devient `src/pages/…`. « En base » = table Supabase du projet du client ; quand la base répond, ses valeurs passent avant celles de `src/config/site.ts`.

Laisser vide ce que le client n'a pas : la section correspondante sera retirée, jamais inventée.

## 1. Le commerce

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Nom commercial | | `siteConfig.business.name` (`src/config/site.ts`), `professionals.business_name` en base, cookie `diamant_business_name` posé quand le professionnel modifie son profil : en-tête, pied de page (nom en très grand), titres, mentions légales |
| Métier en quelques mots (« salon de coiffure ») | | `siteConfig.business.activity` et `professionals.activity` : phrase du héros (`DiamantHero.astro`, « <métier> à <ville>. ») ; `title` de `src/pages/demo-diamant/index.astro` |
| Présentation courte (2 ou 3 phrases) | | `siteConfig.business.description` et `professionals.description` : chapeau de la page « Le salon » (`src/pages/demo-diamant/a-propos.astro`) |
| Adresse complète (« numéro rue, code postal Ville » : la ville est lue après la dernière virgule) | | `siteConfig.business.address` et `professionals.address` : héros, accès (`DiamantAcces.astro`), contact, pied de page |
| Coordonnées GPS (Claude les calcule si vide) | | `siteConfig.business.lat` et `business.lng` : carte et lien d'itinéraire de `DiamantAcces.astro`, carte de `contact.astro` |
| Accès (métro, parking, étage, accessibilité) | | texte de `DiamantAcces.astro` et de `contact.astro` |

## 2. Contact et réseaux

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Téléphone affiché | | `siteConfig.business.phone` et `professionals.phone` : héros, pied de page, contact |
| Email affiché | | `siteConfig.business.email` et `professionals.email` : pied de page, contact |
| Email qui reçoit les réservations et les messages | | `professionals.email` (lu par `src/pages/api/send-email.ts`) |
| Email qui reçoit le formulaire de contact | | destinataire du modèle EmailJS « contact » (propriétaire) ; identifiants `serviceID`, `templateID`, `publicKey` dans `src/pages/demo-diamant/contact.astro` |
| Instagram, Facebook, TikTok, Google Business (adresses complètes) | | aucun emplacement dans la démo : liens à ajouter dans `DiamantFooter.astro` |

## 3. Horaires

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Horaires d'ouverture affichés, par plage de jours | | `siteConfig.business.openingHours` (`{ day, hours }`) : pied de page, accès, contact |
| Créneaux réservables (jours, heures, pause) et durée d'un créneau | | table `availability_rules` via `supabase/seed/client.sql` (`days_of_week` 0 = dimanche, `slot_duration_minutes`), puis page Planning du tableau de bord |
| Fermetures annuelles connues | | exceptions de `availability_rules`, saisies par le professionnel |

## 4. Textes

Rien d'inventé ; sans réponse, la section est retirée et les numéros « 01 » à « 05 » sont recalés.

### 4.1 Titre du héros (trois lignes très courtes, la dernière en italique)

Réponse :

Où ça va : `h1` de `src/components/diamant/DiamantHero.astro` (« Coupe, couleur, coiffage. Sans attente. ») et la phrase `dia-lead` qui suit.

### 4.2 Section « peinture » de l'accueil (titre, trois courtes étapes) : la garder ?

Réponse :

Où ça va : constante `etapes` et titre de `src/components/diamant/DiamantPeinture.astro` (photo de coloration dévoilée au pinceau : propre à la coiffure, à retirer ou réécrire pour un autre métier).

### 4.3 Le rendez-vous étape par étape (quatre étapes : titre, durée, deux phrases, une photo)

Réponse :

Où ça va : constante `etapes` (`titre`, `duree`, `texte`, `image`) et titre de `src/components/diamant/DiamantEtapes.astro`.

### 4.4 Histoire (un paragraphe, lu en grand)

Réponse :

Où ça va : `siteConfig.about.story` (page `a-propos.astro`).

### 4.5 Engagements (trois : titre et une phrase)

Réponse :

Où ça va : `siteConfig.about.objectives` (`title`, `description`), section « Ce qu'on s'impose ».

### 4.6 Diplômes et formations (intitulé, organisme, année)

Réponse :

Où ça va : `siteConfig.about.diplomas` (`title`, `institution`, `year`).

### 4.7 Informations pratiques avant de réserver

Réponse :

Où ça va : constante `pratique` de `src/pages/demo-diamant/services.astro` ; constante `ensuite` (« Et ensuite ? ») de `src/pages/demo-diamant/reservation.astro`.

### 4.8 Avis clients réels (prénom et initiale, note, texte ; avec accord)

Réponse :

Où ça va : `siteConfig.testimonials` (`name`, `rating`, `comment`), affichés en diagonale par `DiamantTemoignages.astro`. Sans avis réels, la section est retirée de `index.astro`.

### 4.9 Phrase d'appel final

Réponse :

Où ça va : titre de `src/components/diamant/DiamantCta.astro` (pages « Le salon » et Prestations).

## 5. Prestations

| Nom | Description (une phrase) | Durée (min) | Prix TTC (0 = sur devis) | Catégorie |
| --- | --- | --- | --- | --- |
| | | | | |

Où ça va :

- En base : table `services` via `supabase/seed/client.sql` ; lue par l'accueil (`DiamantPrestations.astro`, huit premières ; leurs noms font aussi le bandeau `DiamantBandeau.astro`), la page `services.astro` et la réservation.
- Liste de secours : `siteConfig.services` (`name`, `description`, `durationMinutes`, `price`).
- Catégories : `CATEGORIES` et `CATEGORIE_PAR_DEFAUT` de `src/components/diamant/dashboard/categories.ts`.
- Photo d'après le nom : `cleImagePourPrestation()` de `src/components/diamant/prestations.ts` ; images de repli du tableau de bord dans `src/lib/serviceImages.ts` (`public/images/prestations/`).

## 6. Équipe et comptes

| Nom et prénom | Email de connexion | Rôle (administrateur ou employé) | Spécialité (affichée à l'équipe) |
| --- | --- | --- | --- |
| | | | |

Où ça va : le propriétaire du compte est la ligne `professionals` (`user_id`, `supabase/seed/client.sql`) ; les collaborateurs se créent depuis la page « Gestion des droits » du tableau de bord (`src/pages/api/team.ts`, table `team_members`, champs `name`, `email`, `role`, `specialty`), avec un mot de passe provisoire d'au moins 8 caractères. L'employé n'accède pas à la vue d'ensemble, aux prestations, aux statistiques ni aux droits (`src/components/diamant/dashboard/kit/pagesPro.ts`).

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Email de connexion du propriétaire | | compte Supabase Auth créé par le propriétaire du site |
| Garder la connexion Google pour les clients ? | | fournisseur Google de Supabase ; boutons de `DiamantLoginForm.tsx` et `DiamantSignupForm.tsx` |
| Modération : règles de bannissement souhaitées (retards, absences) | | page Clients du tableau de bord, rien à coder |

## 7. Photos

Originaux en JPG ou PNG, au moins 2400 px de large pour le héros et la galerie, envoyés par lien. Le client confirme qu'il a les droits.

| Emplacement | Photo fournie | Où ça va |
| --- | --- | --- |
| Héros de l'accueil | | `images.hero` (`src/components/diamant/images.ts`) |
| Le lieu (en-tête « Le salon ») | | `images.salon` |
| Quatre étapes du rendez-vous | | `images.diagnostic`, `bac`, `coupe`, `finition` |
| Photos par famille de prestations | | `images.chignon`, `boucles`, `brushing`, `ciseaux`, `peignes`, `outils` |
| Photo de la section « peinture » (portrait 2:3) | | `images.peinture` |
| Galerie (dix photos avec légende) | | clés `galerie…` de `images.ts` et constante `photos` (`cle`, `legende`) de `src/components/diamant/DiamantGalerie.astro` |
| Crédits | | `public/images/diamant/SOURCES.md` |

## 8. Couleurs, ambiance, logo

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Couleur d'accent (terre cuite dans la démo) | | `--dia-terre`, `--dia-terre-fonce`, `--dia-terre-clair` (`.site-diamant`) et `--dx-terre…` (`.dashboard-diamant`) de `src/styles/diamant.css` ; marqueur de `DiamantMap.astro` ; `<meta name="theme-color">` des layouts |
| Fond et texte (ivoire et brun-noir dans la démo), section sombre | | `--dia-ivoire`, `--dia-papier`, `--dia-encre`, `--dia-nuit` et équivalents `--dx-*` |
| Ambiance, sites qu'il aime | | choix de Claude dans le style de la démo, validé par captures |
| Logo (SVG) | | `Diamant3DLogo.tsx` (ciseaux et couronne en CSS, posé sur la photo du héros) : redessiné pour le client (option `logo-anime`) ou remplacé par `public/images/diamant/logo.svg` ; nom en texte dans `DiamantHeader.astro` et `DiamantFooter.astro` |
| Icône d'onglet | | à ajouter dans `DiamantLayout.astro` et `DiamantDashboardLayout.astro` |
| Polices imposées | | Fontsource libre ; `--font-heading` (Fraunces) et `--font-sans` (Hanken Grotesk) de `src/styles/diamant.css`, imports des layouts |

## 9. Fidélité

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Avantages par palier (Cristal, Argent, Or, Diamant) et seuils de points | | `LOYALTY_BADGES` (`title`, `description`, `requiredPoints`, `requiredVisits`) et `paliers` de `src/components/diamant/client/DiamantClientFidelite.tsx` |
| Carte de passage (une case par visite, cartes de 10) : la garder ? | | constante `TAMPONS` du même fichier |

## 10. Domaine et mise en ligne

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Domaine souhaité (déjà acheté ? chez qui ? à quel nom ?) | | `site` de `astro.config.mjs`, `siteConfig.url` (adresse canonique et `og:url` de `DiamantLayout.astro`), `public/robots.txt`, Supabase, Cloudflare |
| Nom court du projet (`<slug>`) | | `name` de `wrangler.jsonc` et de `package.json` |
| Date de mise en ligne visée | | |

## 11. Options du devis retenues

| Option | Retenue (oui / non) | Remarque |
| --- | --- | --- |
| `logo-anime` (inclus) | | à concevoir pour le client |
| `sync-agenda` (inclus au devis) | | **non développée** : à prévoir avant la livraison |
| `pages-sup` (lesquelles ?) | | |
| `redaction` | | |
| `multilingue` | | non développée |
| `rappel-email`, `rappel-sms` | | non développés |
| `avis-google` | | non développée |
| `acompte` | | non développé |
| `integration-sur-mesure` (quoi ?) | | à chiffrer |
| `email-pro` | | action du propriétaire |
| `maintenance` | | contrat |

## 12. Mentions légales

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Raison sociale, forme juridique, capital | | `src/pages/demo-diamant/mentions-legales.astro` (la démo n'affiche que nom, adresse, téléphone, email : à compléter) |
| Adresse du siège | | idem |
| RCS ou répertoire des métiers et numéro | | idem |
| SIRET | | idem |
| TVA intracommunautaire, ou franchise (art. 293 B du CGI) | | idem |
| Directeur de la publication | | idem |
| Hébergeur | Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, États-Unis | idem (la démo écrit « un prestataire professionnel ») |
| Données demandées aux clients (préférences, téléphone…) et durée de conservation | | `src/pages/demo-diamant/politique-de-confidentialite.astro` ; champs de `src/components/diamant/auth/DiamantCompleteProfileForm.tsx` |
| Conditions : annulation, retard, absence, acompte | | `src/pages/demo-diamant/conditions-utilisation.astro` |
| Médiateur de la consommation | | conditions d'utilisation |

## 13. Emails et services

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Adresse d'expédition des emails | | service EmailJS (propriétaire), `EMAILJS_SERVICE_ID` |
| Compte Google du salon (pour la synchronisation d'agenda à développer) | | rien aujourd'hui |

## 14. Remarques libres

Réponse :
