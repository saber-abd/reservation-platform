# Fiche client : formule Standard

À remplir pendant le rendez-vous, dans l'ordre. Puis donner la fiche à Claude avec `Documentation/nouveau-client/CLAUDE.md`. Exemple de niveau de détail (formule Premium) : `fiche-exemple-premium.md`.

Formule Standard : site vitrine, réservation envoyée dans l'agenda Google du professionnel, pas de comptes clients, pas de base de données par défaut. La colonne « Où ça va » renvoie au code de la démo Standard (TechDom) ; après l'aplatissement du site client, `src/pages/demo-standard/…` devient `src/pages/…`.

Laisser vide ce que le client n'a pas : la section correspondante sera retirée, jamais inventée.

## 1. Le commerce

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Nom commercial | | `itRepairConfig.business.name` (`src/config/site.ts`) : en-tête (`StandardHeader.astro`), pied de page (`StandardFooter.astro`), mentions légales, titres |
| Métier en quelques mots (« dépannage informatique ») | | `itRepairConfig.business.activity` : titre d'onglet (`pageTitle` de `StandardLayout.astro`), ligne au-dessus du titre de l'accueil, pied de page (« … à domicile et en atelier ») |
| Présentation courte (2 ou 3 phrases) | | `itRepairConfig.business.description` : meta description par défaut (`StandardLayout.astro`) |
| Adresse complète | | `itRepairConfig.business.address` : accueil (héros, « À domicile, ou déposé à l'atelier »), contact, pied de page, mentions légales |
| Coordonnées GPS (Claude les calcule si vide) | | `itRepairConfig.business.lat` et `business.lng` : cartes de `src/pages/demo-standard/index.astro` et `contact.astro` (`StandardMap.astro`) |
| Quartier ou ville à afficher (« Paris 11e ») | | écrit dans `src/pages/demo-standard/index.astro` (ligne au-dessus du `h1`) et `title` de l'en-tête de `a-propos.astro` |
| Déplacement à domicile ? Zone et conditions (« 20 km, déplacement offert ») | | « Zone d'intervention » et compteur `data-count="20"` de `index.astro`, section « À domicile, ou déposé à l'atelier » |

## 2. Contact et réseaux

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Téléphone affiché | | `itRepairConfig.business.phone` : pied de page, contact, menu mobile |
| Email affiché | | `itRepairConfig.business.email` : pied de page, contact |
| Email qui reçoit le formulaire de contact | | destinataire du modèle EmailJS « contact » (propriétaire) ; identifiants `serviceID`, `templateID`, `publicKey` dans `src/pages/demo-standard/contact.astro` |
| Délai de réponse annoncé | | `lead` de `src/pages/demo-standard/contact.astro` |
| Instagram, LinkedIn, Facebook, Google Business (adresses complètes) | | liens « Instagram » et « LinkedIn » de `StandardFooter.astro` (pointent aujourd'hui vers `/`) : remplacés ou retirés |

## 3. Horaires

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Horaires d'ouverture affichés, par plage de jours | | `itRepairConfig.business.openingHours` (`{ day, hours }`) : héros de l'accueil, pied de page, contact |
| Créneaux réservables (jours, première et dernière heure) | | `generateSlots()` de `src/components/standard/StandardReservationForm.tsx` (aujourd'hui lundi à vendredi 9 h à 19 h, samedi 10 h à 18 h, dimanche fermé) |
| Durée d'un créneau | | même fonction (aujourd'hui une heure) |

## 4. Textes

Sans réponse, la section est retirée. Rien d'inventé.

### 4.1 Titre de l'accueil (une phrase, la fin ressort en couleur)

Réponse :

Où ça va : `h1` de `src/pages/demo-standard/index.astro` (« Ordinateur ou téléphone en panne ? On vient le réparer chez vous. ») et le paragraphe `st-lead` qui suit.

### 4.2 Ce qu'il prend en charge (trois familles : titre et pannes ou demandes courantes)

Réponse :

Où ça va : constante `domaines` de `index.astro` et titre « Ce qu'on répare, et ce qui casse le plus souvent ».

### 4.3 Mots pour le bandeau défilant (une dizaine d'objets ou de services)

Réponse :

Où ça va : constante `appareils` de `index.astro`.

### 4.4 Chiffres réels (délai d'intervention, zone, garantie)

Réponse :

Où ça va : compteurs `data-count` (48 h, 20 km, 12 mois) de `index.astro` ; le prix du diagnostic y est lu dans les prestations.

### 4.5 Comment ça se passe (trois étapes : titre et une phrase)

Réponse :

Où ça va : constante `etapes` de `index.astro`.

### 4.6 Histoire (un paragraphe) et phrase mise en avant

Réponse :

Où ça va : `itRepairConfig.about.story` (page `a-propos.astro`) ; citation `blockquote` écrite dans `a-propos.astro`.

### 4.7 Engagements (trois : titre et une phrase)

Réponse :

Où ça va : `itRepairConfig.about.objectives` (`title`, `description`).

### 4.8 Formations et certifications (intitulé, organisme, année)

Réponse :

Où ça va : `itRepairConfig.about.diplomas` (`title`, `institution`, `year`).

### 4.9 Questions fréquentes avant de réserver (quatre questions et réponses)

Réponse :

Où ça va : constante `questions` (`q`, …) de `src/pages/demo-standard/services.astro`, avec le bloc « Une panne qui n'est pas dans la grille ».

### 4.10 Avis clients réels (prénom et initiale, note, texte ; avec accord)

Réponse :

Où ça va : `itRepairConfig.testimonials` (`name`, `rating`, `comment`) : section avis de `index.astro` (le premier est mis en avant). Sans avis réels, la section est retirée.

### 4.11 Phrases d'appel final

Réponse :

Où ça va : prop `title` de `<StandardCta>` dans `index.astro` et `a-propos.astro`.

## 5. Prestations

| Nom | Description (une phrase) | Durée (min) | Prix TTC (0 = sur devis) | Catégorie |
| --- | --- | --- | --- | --- |
| | | | | |

Où ça va : `itRepairConfig.services` (`name`, `description`, `durationMinutes`, `price`) : carte des prix de l'accueil, page `services.astro`, formulaire de réservation. Une prestation dont le nom contient « diagnostic » alimente la phrase du héros et un compteur. Catégories (si espace pro gardé) : `CATEGORIES` de `src/components/standard/dashboard/categories.ts`.

## 6. Photos

Originaux en JPG ou PNG, au moins 1600 px de large, envoyés par lien. Le client confirme qu'il a les droits.

| Emplacement | Photo fournie | Où ça va |
| --- | --- | --- |
| Héros de l'accueil (geste de travail) | | `atelier-carte-mere` (700/1100/1600) dans la `<picture>` de `index.astro`, légende « Fig. 1 » |
| Section « ce qu'on répare » | | `reparation-smartphone` (480/800/1280), `index.astro`, « Fig. 2 » |
| Page Tarifs | | `disque-dur` (480/800/1280), `services.astro` |
| Page À propos | | `depannage-tour-pc` (480/800/1280), `a-propos.astro` |
| Crédits | | `public/images/standard/SOURCES.md` |

## 7. Couleurs, ambiance, logo

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Couleur principale | | `--color-brand`, `--color-brand-dark`, `--color-brand-tint` du bloc `@theme` de `src/styles/standard.css` ; marqueur de `StandardMap.astro` ; `<meta name="theme-color">` de `StandardLayout.astro` |
| Fond et texte (clair par défaut) | | `--color-paper`, `--color-surface`, `--color-ink`, `--color-ink-soft`, `--color-ink-mute`, `--color-rule` |
| Ambiance souhaitée | | choix de Claude dans le style de la démo, validé par captures |
| Logo (SVG) | | aucun emplacement (nom en texte) : `public/images/standard/logo.svg`, `<img>` dans `StandardHeader.astro` et `StandardFooter.astro` |
| Icône d'onglet | | à ajouter dans `StandardLayout.astro` (et `StandardDashboardLayout.astro` si l'espace pro reste) |
| Police imposée | | Fontsource libre ; `--font-sans` de `src/styles/standard.css`, import dans les layouts (aujourd'hui Instrument Sans) |

## 8. Domaine et mise en ligne

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Domaine souhaité (déjà acheté ? chez qui ? à quel nom ?) | | `site` de `astro.config.mjs`, `itRepairConfig.url`, `public/robots.txt`, domaine personnalisé Cloudflare |
| Nom court du projet (`<slug>`) | | `name` de `wrangler.jsonc` et de `package.json` |
| Date de mise en ligne visée | | |

## 9. Options du devis retenues

| Option | Retenue (oui / non) | Remarque |
| --- | --- | --- |
| Espace pro pour modifier soi-même ses prestations | | demande un projet Supabase (mode d'emploi, § 3) ; sinon les prestations sont modifiées sur demande |
| `pages-sup` (lesquelles ?) | | |
| `redaction` | | |
| `multilingue` | | non développée |
| `rappel-email` | | non développé |
| `email-pro` | | action du propriétaire |
| `maintenance` | | contrat |

## 10. Mentions légales

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Raison sociale, forme juridique, capital | | `src/pages/demo-standard/mentions-legales.astro` (aujourd'hui « SASU au capital de 10 000 € » fictive) |
| Adresse du siège | | idem |
| RCS ou répertoire des métiers et numéro | | idem |
| SIRET | | idem |
| TVA intracommunautaire, ou franchise (art. 293 B du CGI) | | idem |
| Directeur de la publication | | idem (aujourd'hui « Jean Dupont ») |
| Hébergeur | Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, États-Unis | idem |
| Données demandées à la réservation et durée de conservation | | `src/pages/demo-standard/politique-de-confidentialite.astro` |
| Conditions : annulation, déplacement, paiement, garantie | | `src/pages/demo-standard/conditions-utilisation.astro` |
| Médiateur de la consommation | | conditions d'utilisation |

## 11. Google Agenda et emails

| Champ | Réponse | Où ça va |
| --- | --- | --- |
| Compte Google du client et agenda qui reçoit les rendez-vous | | le client partage cet agenda avec le compte de service du propriétaire ; ID dans `GOOGLE_CALENDAR_ID` (variable d'environnement, `src/pages/api/calendar.ts`) |
| Texte souhaité dans l'événement | | `title` et `description` envoyés à `/api/calendar` dans `StandardReservationForm.tsx` (aujourd'hui « Intervention: … » et « Via TechDom (Démo Standard) ») |
| Adresse d'expédition de l'email de confirmation | | service EmailJS (propriétaire), `EMAILJS_SERVICE_ID` ; modèle « demande d'intervention » dans `src/pages/api/send-email.ts` |
| Email de connexion du professionnel (si espace pro) | | compte Supabase Auth, `professionals.user_id` |

## 12. Remarques libres

Réponse :
