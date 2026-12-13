# Nouveau client : produire son site à partir de la démo de sa formule

Mode d'emploi pour Claude. Le propriétaire te donne une fiche remplie (`fiche-standard.md`, `fiche-premium.md` ou `fiche-diamant.md` de ce dossier ; exemple de niveau de détail : `fiche-exemple-premium.md`) et te demande de produire le site du client. Lis d'abord le `CLAUDE.md` racine et le `CLAUDE.md` de la démo de la formule (`src/components/<standard|premium|diamant>/CLAUDE.md`). Chaque champ de la fiche indique où il atterrit dans le code de la démo.

Dans ce document, `<f>` désigne la formule (`standard`, `premium` ou `diamant`), `<F>` son préfixe de composant (`Standard`, `Premium`, `Diamant`) et `<slug>` le nom court du client (minuscules et tirets, par exemple `garage-martin`).

## 0. Méthode retenue

**Un site client = un dépôt Git séparé**, copié depuis la branche `main` du dépôt de démonstration, réduit à la démo de sa formule et **aplati à la racine** (`/`, `/services`, `/dashboard/`, sans le préfixe `/demo-<f>`). Il a son propre projet Supabase (Premium et Diamant ; Standard n'a pas de base par défaut), son propre Worker Cloudflare, ses variables d'environnement et son domaine. Le dépôt de démonstration n'est jamais modifié pour un client.

Pourquoi pas les autres solutions :

- **Une branche du dépôt de démo** : historique, secrets et déploiements mêlés ; une fusion par erreur dans `main` remplacerait la démo en ligne.
- **Un `tag_bd` de plus dans la base des démos** : les vrais clients du commerce partageraient l'authentification, les sauvegardes et la RLS avec les comptes de démonstration ; une erreur de règle d'accès exposerait leurs données ; l'export et la suppression des données (RGPD) et la fin de contrat deviennent compliqués. De plus `tag_bd` est déduit de l'URL `/demo-<x>`, qui disparaît sur le site du client.
- **Garder les adresses `/demo-<f>/…` et rediriger `/`** : l'adresse du client contiendrait « demo ». Une réécriture d'URL ne suffit pas : le code lit aussi `window.location.pathname` côté navigateur.

Ce qu'on garde : dans la base du client, `tag_bd` vaut toujours le nom de la formule (`'premium'`…). Les requêtes de `src/lib/queries.ts` restent telles quelles ; seule la façon de trouver le tag change (une constante au lieu de l'URL). On garde aussi l'historique Git de la démo (remote `demo`) pour pouvoir reprendre plus tard une correction de `src/lib/` avec `git cherry-pick`.

## 1. Avant d'écrire du code

1. Relis la fiche. Champs bloquants : formule, nom commercial, métier, adresse, téléphone, email, prestations, raison sociale et SIRET. S'il en manque un, demande-le au propriétaire et arrête-toi là.
2. Un champ non bloquant vide ne s'invente pas : soit la section correspondante est retirée du site, soit tu écris `[À COMPLÉTER : <quoi>]` à sa place et tu le listes dans ton rapport. Avant la mise en ligne, `grep -rn "À COMPLÉTER" src public` ne doit plus rien renvoyer.
3. Options du devis cochées dans la fiche : vérifie dans le tableau du § 13 lesquelles existent déjà dans le code. Une option non développée (rappels, SMS, acompte, version anglaise, synchronisation Google Agenda pour Premium et Diamant…) est un développement à part : préviens le propriétaire avant de commencer, ne la bricole pas en silence.
4. Si le métier du client n'est pas celui de la démo (un coiffeur en Premium, un garage en Diamant), repère dès maintenant les sections propres au métier de la démo (§ 5.4) et propose au propriétaire de les retirer ou de les remplacer.

## 2. Créer le dépôt du client

Sous Git Bash, hors du dépôt de démonstration :

```bash
mkdir -p /c/Users/cash31/Desktop/clients
git clone --branch main /c/Users/cash31/Desktop/reservation-platform/reservation-platform /c/Users/cash31/Desktop/clients/<slug>
cd /c/Users/cash31/Desktop/clients/<slug>
git remote rename origin demo
npm ci
cp .env.example .env
```

- Si la refonte graphique n'est pas encore fusionnée dans `main` au moment du clonage, demande au propriétaire quelle branche partir.
- Ne recopie jamais le `.env` du dépôt de démo : les valeurs du client viennent du propriétaire (§ 12).
- Copie la fiche remplie dans `Documentation/fiche-client.md` du nouveau dépôt.
- Le dépôt GitHub privé du client (`origin`) est créé par le propriétaire (§ 12 A) ; tu ne pousses rien sans son accord.
- Travaille par étapes et commite après chacune (`git commit -m "…" -- <chemins>`).

## 3. Retirer ce qui n'appartient pas à la formule

Dans le dépôt du client, supprime :

- **Page commerciale** (elle occupe les adresses racine) : `src/pages/index.astro`, `devis.astro`, `contact.astro`, `notre-histoire.astro`, `cgu.astro`, `confidentialite.astro`, `cookies.astro`, `mentions-legales.astro`, les pages de routage `connexion.astro`, `inscription.astro`, `mot-de-passe-oublie.astro`, `reinitialiser-mot-de-passe.astro` (toutes dans `src/pages/`), le dossier `src/pages/galerie/`, puis `src/components/commercial/`, `src/layouts/commercial/`, `src/styles/commercial.css`, `src/lib/devis.ts`, `src/data/devis.json` (prix de l'offre, pas ceux du client), `scripts/captures/`.
- **Les deux autres démos** : `src/pages/demo-<autre>/`, `src/components/<autre>/`, `src/layouts/<autre>/`, `src/styles/<autre>.css`, `public/images/<autre>/`.
- **Images de la page commerciale** : `public/images/commercial/`, `public/images/galerie/`, `public/images/equipe/`. `public/images/prestations/` ne sert qu'à Diamant (`src/lib/serviceImages.ts`). Les images à la racine de `public/images/` : vérifie par grep qu'elles ne servent plus, puis supprime-les.
- **Aperçu à données fictives** (Premium, Standard) : `src/pages/demo-<f>/apercu/`. Garde `src/lib/preview.ts` : il est importé par `queries.ts`, `permissions.ts` et `useAuthedProfessional.ts`, et reste inactif hors des adresses `/demo-<x>/apercu`.
- **Données de démonstration Diamant** : `src/lib/diamantDemoData.ts`, après avoir retiré ses usages (§ 6).
- **Documentation du dépôt de démo** : `Documentation/commercial/`, `Documentation/refonte/`, `Documentation/old/`, `Documentation/nouveau-client/`, `Documentation/architecture_par_demo.md`, `Documentation/guide_pas_a_pas.md`. Garde `Documentation/restauration_bdd_complete.md` et `supabase/`.
- Garde `src/components/shared/` (bandeau cookies, Lenis, export des données) et `src/lib/` en entier.

Contrôle : `grep -rn "components/commercial\|layouts/commercial\|lib/devis\|components/<autre>" src` ne renvoie rien.

**Standard sans base de données** (cas par défaut, conforme au devis) : supprime aussi `src/pages/demo-standard/dashboard/`, `espace-client/`, `connexion.astro`, `inscription.astro`, `mot-de-passe-oublie.astro`, `reinitialiser-mot-de-passe.astro`, le lien « Espace professionnel » de `StandardFooter.astro`, et fais renvoyer directement `itRepairConfig.services` par `chargerPrestations()` (`src/components/standard/prestations.ts`) et `itRepairConfig` par `getSiteConfig()`, sans appel Supabase. Si le client a pris l'espace pro (il modifie lui-même ses prestations), garde ces pages et crée un projet Supabase comme pour Premium.

## 4. Aplatir les adresses (`/demo-<f>/…` devient `/…`)

1. Déplace les pages : `git mv src/pages/demo-<f>/* src/pages/` puis supprime le dossier vide. `404.astro` devient la vraie page 404.
2. CSS : dans `src/styles/<f>.css`, `@source "../pages/demo-<f>";` devient `@source "../pages";`.
3. Logique commune qui lit l'URL (`src/lib/`) :
   - `src/lib/queries.ts`, `getDemoTag()` : remplace le corps par `return '<f>';`. C'est ce qui garde le bon `tag_bd` partout.
   - `src/config/site.ts`, `getSiteConfig()` : le tag y est recalculé par une expression régulière qui retombe sur `'diamant'` ; remplace-le par la constante (voir § 5.1).
   - `src/lib/basePath.ts`, `resolveBasePath()` : renvoie `''`.
   - `src/lib/auth.ts`, `getEffectiveDemoBasePath()` : renvoie `''` (les adresses de retour deviennent `/connexion` et `/reinitialiser-mot-de-passe`).
   - `src/lib/useAuthedClient.ts` et `src/lib/useAuthedProfessional.ts` : le chemin de base retombe sur `'/demo-premium'` ; remplace par `''`.
   - `src/lib/useHeaderUser.ts` : retombe déjà sur `''`, rien à changer, mais vérifie.
   - `src/lib/permissions.ts`, `getActiveProRole()` : le test `!window.location.pathname.startsWith('/demo-diamant')` désactive les rôles hors de `/demo-diamant`. **Diamant : supprime ce bloc**, sinon un employé verrait l'interface d'un administrateur (la RLS refuse quand même les écritures, mais l'interface est fausse). Premium et Standard : laisse-le.
   - `src/lib/preview.ts` : laisse.
4. Composants et pages : traite chaque occurrence de `/demo-<f>` à la main (pas de `sed` aveugle), relis la ligne après coup :
   - `const basePath = '/demo-<f>'` ou `const base = '/demo-<f>'` : `''`.
   - `'/demo-<f>/xxx'` (dans `href`, `window.location.href`, gabarits) : `'/xxx'`.
   - `'/demo-<f>'` seul utilisé comme destination (`|| '/demo-premium'`, `href="/demo-<f>"`) : `'/'` (une chaîne vide recharge la page).
   - prop `basePath="/demo-<f>"` : `basePath=""`.
   - Standard calcule souvent le chemin de base par expression régulière (`StandardFooter.astro`) : il retombe sur `''`, rien à faire.
5. Vérification : `grep -rn "demo-" src tests astro.config.mjs public/robots.txt` ne renvoie plus que des identifiants internes sans rapport avec les adresses (après le § 6, plus rien pour Premium et Standard).
6. `npm run build`, puis `npx astro dev --port 4321` et ouvre `/`, `/services`, `/reservation`, `/connexion`, `/dashboard/`.

## 5. Contenus

### 5.1 Configuration (`src/config/site.ts`)

- L'objet de la formule : Standard `itRepairConfig`, Premium `premiumAutoConfig`, Diamant `siteConfig`. Garde-le seul et supprime les deux autres.
- Attention : `premiumAutoConfig` commence par `...siteConfig` ; il hérite donc de `url`, `nav`, `about`, `services` et `testimonials` du salon de coiffure. Avant de supprimer `siteConfig`, écris explicitement dans `premiumAutoConfig` au moins `url` et `nav` (les seules clés héritées que Premium lit).
- `getSiteConfig()` : tag constant, objet de la formule comme base ; garde la fusion avec la ligne `professionals` (nom, activité, description, téléphone, email, adresse lus en base prennent le pas sur la config) et, pour Diamant, le cookie `diamant_business_name`.
- `business.openingHours` sert à l'affichage seulement. Pour Premium et Diamant, les créneaux réservables viennent de la table `availability_rules` (page Disponibilités du tableau de bord, et le SQL du § 7). Les deux doivent dire la même chose.
- `business.lat` et `business.lng` (carte) ne viennent que de la config : calcule-les depuis l'adresse (par exemple sur openstreetmap.org, clic droit, « Afficher l'adresse ») et vérifie le marqueur sur la page contact.

### 5.2 Textes

- Chaque champ de la fiche donne son fichier et sa constante. Beaucoup de textes sont écrits dans les composants (héros, chiffres, étapes, engagements, formations, questions fréquentes) : remplace-les là où la fiche l'indique.
- **Rien d'inventé** : chiffres (jauges, repères, compteurs), avis, formations, années d'ouverture, garanties ne viennent que de la fiche. Sans donnée réelle, retire la section ou le repère et renumérote les sections (`numero="02"`…).
- Avis : seulement ceux que le client fournit (avis Google qu'il a reçus, avec prénom et initiale), avec son accord. Sinon la section disparaît.
- Ton : celui du client, sobre et concret ; pas de superlatifs ni de vocabulaire creux, aucune mention d'IA. Pas de pastilles, badges, étiquettes colorées, surtitres en capitales espacées, points médians (`·`) ni puces (`•`) décoratives, y compris dans les bandeaux défilants.
- Les meta descriptions sont écrites dans chaque page (`description=` des layouts) : réécris-les avec le métier et la ville du client.

### 5.3 Prestations

- Premium et Diamant : la vitrine lit les prestations en base (`chargerPrestations()` de `src/components/<f>/prestations.ts`) et retombe sur une liste écrite dans le code si la base ne répond pas. Mets les prestations du client aux deux endroits : le SQL du § 7 et la liste de repli (Premium : `REPLI` dans `src/components/premium/prestations.ts`, prix en texte libre ; Diamant : `siteConfig.services` dans `src/config/site.ts`).
- Standard : `itRepairConfig.services` (prix numérique, `0` = « Sur devis »).
- Catégories du tableau de bord : `CATEGORIES` et `CATEGORIE_PAR_DEFAUT` dans `src/components/<f>/dashboard/categories.ts`.
- Photo associée à une prestation d'après son nom : `imagePourPrestation()` (Premium, `src/components/premium/prestations.ts`) et `cleImagePourPrestation()` (Diamant, `src/components/diamant/prestations.ts`). Adapte les mots-clés au métier et aux nouvelles photos.
- Standard : les créneaux sont fixes dans `generateSlots()` de `src/components/standard/StandardReservationForm.tsx` (lundi au vendredi 9 h à 19 h, samedi 10 h à 18 h, créneaux d'une heure, dimanche fermé) : aligne-les sur les horaires du client.

### 5.4 Métier différent de celui de la démo

Sections propres au métier de la démo, à retirer ou réécrire :

- Standard : `StandardEclate.astro` (vue éclatée d'un portable), bandeau `appareils` et `domaines` de l'accueil.
- Premium : `AutoAtelier.astro` avec `atelier3d.ts` et `atelier-voiture.ts` (berline sur pont en 3D et son dessin de repli, avec la constante `interventions` ; section qui remplace au tour 4 l'ancienne roue `AutoFrein.astro`). Pour un garage, réécris `interventions` ; pour un autre métier, la 3D n'est pas transposable sans nouveau travail : retire `<AutoAtelier>` de `index.astro`. Aussi : `AutoMots.astro` (mots de mécanique), « Ce qu'il faut apporter » de la page réservation (carte grise, carnet), champ « Votre véhicule » de `PremiumCompleteProfileForm.tsx`.
- Diamant : `DiamantPeinture.astro` (photo de coloration peinte au pinceau), `Diamant3DLogo.tsx` (ciseaux et couronne), `DiamantEtapes.astro` (étapes d'un rendez-vous au salon).
- Vocabulaire des espaces connectés (« atelier », « garage », « véhicule », « salon », « coiffeuse ») : `grep -rn -i "atelier\|garage\|véhicule\|voiture\|salon\|coiff\|cheveu\|dépann" src` et réécris au besoin.

### 5.5 Fidélité (Premium, Diamant)

- Premium : `LOYALTY_REWARDS` dans `src/components/premium/client/PremiumLoyaltyClientPanel.tsx` (avantage tous les 3 passages au grade Argent, tous les 2 au grade Or). Barème commun dans `src/lib/loyalty.ts` : 100 points par passage terminé, Argent à 300, Or à 600 (le texte `sub` du panneau le répète).
- Diamant : `LOYALTY_BADGES` et `paliers` dans `src/components/diamant/client/DiamantClientFidelite.tsx`.
- Les avantages doivent être ceux que le client accepte d'offrir.

## 6. Identité visuelle et images

### 6.1 Couleurs

Jetons à modifier (la fiche donne les couleurs du client) :

- Standard, `src/styles/standard.css` : bloc `@theme` (`--color-paper`, `surface`, `ink`, `ink-soft`, `ink-mute`, `rule`, `brand`, `brand-dark`, `brand-tint`, `signal`) et jetons `--sa-*` de l'espace pro. Attention : ce fichier recale aussi les échelles Tailwind `blue`, `rose`, `slate`, `stone` sur la palette.
- Premium, `src/styles/premium.css` : `.site-premium` (`--pa-carbone`, `--pa-graphite`, `--pa-graphite-2`, `--pa-filet`, `--pa-acier`, `--pa-blanc`, `--pa-rouge`, `--pa-rouge-fonce`, `--pa-papier`, `--pa-encre`), `.theme-premium` (jetons clairs : `--primary`, `--ring`…), `.dashboard-premium` (`--pe-*`).
- Diamant, `src/styles/diamant.css` : `.site-diamant` (`--dia-ivoire`, `--dia-papier`, `--dia-encre`, `--dia-terre`, `--dia-terre-fonce`, `--dia-terre-clair`, `--dia-nuit`…), `.dashboard-diamant` (`--dx-*`). Ne touche pas l'ordre inversé des échelles `deep-teal` et `jasmine`.

Couleurs écrites en dur hors des jetons, à reprendre aussi : `grep -rn "#[0-9a-fA-F]\{6\}\|0x[0-9a-fA-F]\{6\}" src/components/<f> src/layouts/<f> src/pages` (exemples Premium : `initCartes({ color: '#dc2b20', … })` dans `PremiumMap.astro`, `PremiumStatsCharts.tsx`, matériaux de `atelier3d.ts`, classes `border-[#33373c]` de `services.astro`, `<meta name="theme-color">` des layouts). Contraste du texte : au moins 4,5:1.

### 6.2 Polices

Polices libres Fontsource uniquement (licence OFL). Nouvelle police : `npm i @fontsource-variable/<police>`, import dans les deux layouts de la formule, puis `--font-sans` et `--font-heading` dans `src/styles/<f>.css`.

### 6.3 Logo et icône d'onglet

- Aucune démo n'a d'emplacement pour un logo image : le nom est écrit en texte (`pa-logo` dans `PremiumHeader.astro` et `PremiumFooter.astro`, nom dans `StandardHeader.astro` et `StandardFooter.astro`, `DiamantHeader.astro` et `DiamantFooter.astro`). Avec un logo du client : `public/images/<f>/logo.svg`, `<img>` dans l'en-tête et le pied de page, `alt` = nom commercial.
- Aucun layout ne déclare d'icône d'onglet : ajoute `public/favicon.svg` (ou `.ico`) et `<link rel="icon">` dans les deux layouts.

### 6.4 Photos

- Photos du client (originaux en JPG ou PNG, pas des captures de messagerie compressées) ou, à défaut, Unsplash ou Pexels en licence libre.
- Conversion : `node scripts/optimize-image.mjs "<url-ou-fichier>" public/images/<f> <nom> <largeurs>`. Reprendre le nom et les largeurs du fichier remplacé évite de toucher au code (exemple Premium : `atelier-moteur` en `800,1400,2000`). Les largeurs ne doivent pas dépasser celle de l'original (le script n'agrandit pas : le fichier `-2000` serait plus petit que son nom). Le recadrage doit garder le `ratio` déclaré.
- Nouveaux noms : mets à jour `IMAGES` (`src/components/premium/prestations.ts`), `images` (`src/components/diamant/images.ts`) ou les balises `<picture>` écrites dans les pages Standard ; réécris chaque `alt`.
- Légendes et crédits écrits dans les pages (« Photo : Kato Blackmore » dans `AutoEtapes.astro` et `a-propos.astro`, légendes « Fig. 1 » de Standard) : à mettre à jour.
- `public/images/<f>/SOURCES.md` : réécris-le, une ligne par fichier (usage, provenance : « photo fournie par le client, droits accordés pour le site » ou URL, auteur et licence Unsplash ou Pexels).
- Supprime les photos de la démo qui ne servent plus (grep du nom de fichier). Les avatars (`public/images/<f>/avatars/`) sont neutres : garde-les.

## 7. Retirer ce qui est propre à la démonstration

Toutes formules :

- Liens vers la page commerciale : « ← Portfolio » et « ← Retour au portfolio » (`StandardHeader.astro`), « Portfolio » (`src/components/standard/ui/StandardSpaceNav.tsx`), « ← Toutes les démos » (`PremiumHeader.astro`, deux fois), « ← Retour aux démos » (`PremiumFooter.astro`), « Retour au portfolio » (`DiamantHeader.astro`, `DiamantFooter.astro`).
- « démonstration d'un commerce fictif » dans `PremiumFooter.astro`.
- Bandeau cookies : `<CookieBanner policyHref="/cookies" />` dans `src/layouts/<f>/<F>Layout.astro` pointe vers la page cookies commerciale (supprimée) : mets `/politique-de-confidentialite` et ajoute-y une rubrique cookies.
- Liens « Instagram » et « LinkedIn » de `StandardFooter.astro` (pointent vers `/`) : vrais comptes du client ou suppression.
- Aperçu : lien « Visiter l'espace professionnel » de `connexion.astro` (Premium, Standard) et lien vers `/demo-premium/apercu/dashboard` dans `src/components/premium/auth/PremiumLoginForm.tsx`.
- `LECTURE_SEULE` dans `src/components/premium/ui/PremiumToaster.tsx` (« cette démonstration est en lecture seule ») : « Action désactivée : ce compte est en lecture seule. »
- Standard : description de l'événement Google Agenda dans `StandardReservationForm.tsx` (« Via TechDom (Démo Standard) ») : « Réservé sur <domaine du client> ».
- Pages légales de la démo (sociétés et numéros fictifs) : entièrement réécrites au § 8.

Diamant en plus :

- Bouton « Accéder à la démo (lecture seule) » et constantes `DEMO_EMAIL`, `DEMO_PASSWORD` de `src/components/diamant/auth/DiamantLoginForm.tsx` ; paragraphe qui l'annonce dans `connexion.astro`.
- Clients fictifs `DEMO_DIAMANT_CLIENTS` ajoutés à la vraie clientèle : `DiamantClientsPanel.tsx` (`tag === 'diamant' ? DEMO_DIAMANT_CLIENTS : []`), `DiamantMessenger.tsx` et `DiamantRightsPanel.tsx` (troisième argument de `getAllClients`), `DiamantDashboardOverview.tsx`, `DiamantPerformancePanel.tsx` (tous dans `src/components/diamant/dashboard/`) : passe une liste vide ou retire la recherche.
- Rendez-vous générés quand la base n'en a aucun : `generateDiamantDemoAppointments()` dans `src/components/diamant/dashboard/kit/periode.ts` et `DiamantDashboardOverview.tsx` : une liste vide à la place (un salon qui démarre doit voir un tableau de bord vide).
- Fiche de secours « Haute Coiffure & Soins Précieux » de `DiamantProProfile.tsx` (`id: 'demo-pro-diamant'`).
- Rôle « Compte démo » proposé à la création d'un collaborateur dans `DiamantRightsPanel.tsx` (`key: 'demo'`) et messages « Mode démo » : retire l'option, sauf demande du propriétaire.
- Puis supprime `src/lib/diamantDemoData.ts`.

Contrôle final : `grep -rn -i "démo\|demo\|fictif\|fictive\|portfolio\|TechDom\|Premium Auto\|Salon Coiffure\|example\.com\|exemple\.fr" src public`. Restent seulement les noms internes (classes `theme-premium`, clés `premium_…`, composants `Premium…`, rôle `'demo'` de `src/lib/permissions.ts`) et les commentaires. Clés `localStorage` et événements `window` : garde leur préfixe, ils ne se voient pas.

## 8. Pages légales

Fichiers (après aplatissement) : `src/pages/mentions-legales.astro`, `politique-de-confidentialite.astro`, `conditions-utilisation.astro`. Tout vient de la fiche, rien ne s'invente (SIRET, capital, assurance, acompte).

- Mentions légales : raison sociale, forme juridique, capital (société), adresse du siège, RCS ou répertoire des métiers et numéro, SIRET, TVA intracommunautaire (ou « TVA non applicable, art. 293 B du CGI »), directeur de la publication, téléphone, email ; hébergeur : Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, États-Unis. La page Diamant de la démo n'a ni SIRET ni hébergeur nommé : ajoute-les.
- Politique de confidentialité : données collectées, finalités, durées de conservation, sous-traitants réellement utilisés (Cloudflare pour l'hébergement ; Supabase pour la base et les comptes, Premium et Diamant ; EmailJS pour les emails ; Google si Google Agenda ou la connexion Google sont utilisés ; tuiles OpenStreetMap pour la carte, `src/lib/carte.ts`), cookies (le bandeau y renvoie), droits et réclamation à la CNIL. La liste de la démo Premium parle de véhicule : adapte au métier.
- Conditions d'utilisation : la version Premium parle d'un acompte de 30 % et de l'assurance pendant l'immobilisation du véhicule ; ne garde que ce que le client pratique réellement.
- Date `updated` : jour de la mise en ligne. Signale au propriétaire que les textes doivent être relus par le client (et un juriste si besoin).

## 9. Base de données (Premium, Diamant, Standard avec espace pro)

Ce que tu prépares : `supabase/seed/client.sql`, que le propriétaire exécutera après avoir créé le compte du professionnel (§ 12 B). Depuis la migration `0015`, un compte ne peut plus créer lui-même sa ligne `professionals` : elle se crée par ce SQL. Contenu :

```sql
-- Remplacer <UID_PRO> par l'UID du compte créé dans Authentication > Users.
DO $$
DECLARE
  pro_id uuid;
BEGIN
  INSERT INTO public.professionals (user_id, business_name, activity, description, phone, email, address, tag_bd)
  VALUES ('<UID_PRO>', '<nom>', '<métier>', '<présentation>', '<téléphone>', '<email>', '<adresse>', '<f>')
  RETURNING id INTO pro_id;

  INSERT INTO public.services (professional_id, name, category, description, duration_minutes, price, tag_bd) VALUES
    (pro_id, '<prestation>', '<catégorie>', '<description>', <durée en minutes>, <prix, 0 = sur devis>, '<f>');

  -- Créneaux réservables : 0 = dimanche … 6 = samedi.
  INSERT INTO public.availability_rules (professional_id, days_of_week, start_time, end_time, slot_duration_minutes, tag_bd) VALUES
    (pro_id, '{2,3,4,5}', '09:00', '12:00', 30, '<f>');
END $$;
```

- Les colonnes `tag_bd` ont `'diamant'` pour valeur par défaut en base : écris toujours le tag explicitement.
- Pas de clients ni de rendez-vous fictifs dans la base d'un client.
- Diamant : les collaborateurs ne s'insèrent pas en SQL ; ils se créent depuis la page « Gestion des droits » du tableau de bord (route `/api/team`, clé `SUPABASE_SERVICE_ROLE_KEY`). Prépare la liste de l'équipe de la fiche pour le propriétaire.

## 10. Configuration et déploiement

- `wrangler.jsonc` : `"name": "<slug>"`. `package.json` : `"name": "<slug>"`.
- `astro.config.mjs` : `site: 'https://<domaine>'` (le filtre du sitemap reste valable).
- `src/config/site.ts` : clé `url` de l'objet de la formule = `https://<domaine>` (adresse canonique des pages).
- `public/robots.txt` : réécris-le sans préfixe (`Disallow: /dashboard`, `/espace-client`, `/connexion`, `/inscription`, `/mot-de-passe-oublie`, `/reinitialiser-mot-de-passe`, `/api/`) et `Sitemap: https://<domaine>/sitemap-index.xml`.
- Formulaire de contact : identifiants EmailJS écrits dans `src/pages/contact.astro` (`serviceID`, `templateID`, `publicKey`) ; le destinataire est réglé dans le modèle EmailJS, pas dans le code. Mets ceux que le propriétaire a créés pour ce client.
- Emails de réservation (`src/pages/api/send-email.ts`) : renseigne `EMAILJS_SERVICE_ID` et `EMAILJS_PUBLIC_KEY` dans l'environnement plutôt que de modifier `DEFAULT_EMAILJS_SERVICE_ID` et `DEFAULT_EMAILJS_PUBLIC_KEY`. L'email du professionnel est lu dans `professionals.email`.
- `.env` local : valeurs du client fournies par le propriétaire (liste dans `.env.example`). Ne le commite jamais.
- `CLAUDE.md` racine du dépôt client : réécris-le court (le commerce, la formule, les commandes, la méthode « une seule démo aplatie, `getDemoTag()` constant », les règles de ton et d'animation, ce qui reste à faire).

## 11. Vérifications avant de rendre la main

1. `npm run build` passe.
2. `npx astro dev --port 4321`, puis captures et lecture de chaque image : `node scripts/capture.mjs home <dossier>/accueil.png --full`, la même avec `--mobile` et avec `--reduced`, puis `services`, `reservation`, `a-propos`, `contact`, `mentions-legales`, `connexion`, une adresse inexistante (404). Le script signale débordement horizontal et erreurs console.
3. Tests Playwright à adapter :
   - `tests/support/routes.ts` : `DEMOS = ['<f>']`, retirer `COMMERCIAL_PAGES` et `PREVIEW_PAGES` ; Standard : `STANDARD_REDIRECTS` sans préfixe (ou retiré si le dashboard est supprimé).
   - `tests/pages.spec.ts` et `tests/dashboards.spec.ts` : `` `/demo-${demo}` `` devient `''`, retirer les tests de la page commerciale, de l'aperçu et du compte de démonstration.
   - `tests/support/supabase-mock.ts` : les données fictives des tests peuvent rester (elles ne sont jamais servies au public) ; le tag ne change pas.
   - `npx playwright test --output <dossier>` : tout doit passer.
4. Les contrôles par grep des § 4, 7 et 1 (`À COMPLÉTER`) ne renvoient rien d'anormal.
5. Mobile (390 px) : menu, réservation de bout en bout, pas de débordement ; mouvement réduit : rien ne reste invisible ; animations seulement sur `transform` et `opacity`, épinglages au-dessus de 992 px seulement.
6. Rapport au propriétaire : ce qui a été fait, captures regardées, champs manquants, options non développées, et la liste exacte de ses actions du § 12.

## 12. Ce que le propriétaire fait à la main

A. **GitHub** : créer un dépôt privé `<slug>`, puis `git remote add origin <url>` et `git push -u origin main` (ou le laisser faire à Claude après accord).

B. **Supabase** (Premium, Diamant, Standard avec espace pro) :
1. Nouveau projet, région Europe (Paris si proposée), au nom du propriétaire ou du client selon le contrat.
2. SQL Editor : exécuter la section 2 de `Documentation/restauration_bdd_complete.md`, puis dans l'ordre `0010` à `0015` de `supabase/migrations/`.
3. Authentication, Users, Add user : email du professionnel, mot de passe provisoire, Auto Confirm ; copier l'UID ; l'écrire dans `supabase/seed/client.sql` et l'exécuter.
4. Authentication, URL Configuration : Site URL `https://<domaine>`, Redirect URLs `https://<domaine>/**` (et `http://localhost:4321/**` pour les essais).
5. Connexion Google (si gardée) : Authentication, Providers, Google, avec un client OAuth Google dont l'URL de redirection autorisée est celle que Supabase affiche.
6. Les emails de confirmation d'inscription partent par l'envoi intégré de Supabase, très limité : configurer un SMTP (Authentication, SMTP Settings) avant l'ouverture au public.
7. Project Settings, API : URL et clé `anon` (pour `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`) ; Diamant : clé secrète pour `SUPABASE_SERVICE_ROLE_KEY`.

C. **EmailJS** : un service d'envoi (adresse du client ou du propriétaire), un modèle « contact » dont le destinataire est l'email du client, un modèle transactionnel (`{{to_email}}`, `{{subject}}`, `{{{html}}}`, voir `.env.example`), et l'option « Allow EmailJS API for non-browser applications ». Donner les identifiants à Claude.

D. **Google Agenda** (Standard) : le client partage son agenda avec l'adresse du compte de service (droit « Apporter des modifications aux événements ») ; l'ID de l'agenda (Paramètres de l'agenda, Intégrer l'agenda) va dans `GOOGLE_CALENDAR_ID`. Le compte de service du propriétaire peut servir à plusieurs clients.

E. **Cloudflare** : Workers & Pages, créer une application depuis le dépôt GitHub `<slug>` ; variables de build `PUBLIC_SUPABASE_URL` et `PUBLIC_SUPABASE_ANON_KEY` ; secrets d'exécution (Settings, Variables and Secrets) : les mêmes `PUBLIC_*`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PRIVATE_KEY`, `EMAILJS_SERVICE_ID`, `EMAILJS_PUBLIC_KEY`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_CALENDAR_ID` (Standard), `SUPABASE_SERVICE_ROLE_KEY` (Diamant). Règle de limitation des envois (`Documentation/guide_pas_a_pas.md` du dépôt de démo, étape C1) une fois le domaine branché.

F. **Domaine** : acheté au nom du client de préférence, serveurs de noms chez Cloudflare, puis Settings, Domains & Routes, Custom domain (`<domaine>` et `www.<domaine>`). Enregistrements SPF et DMARC si les emails partent du domaine du client.

G. **Recette** avec le client : une vraie réservation de bout en bout (email reçu par le client et par le professionnel, rendez-vous visible au tableau de bord ou dans l'agenda), relecture des textes et des pages légales, remise des accès (compte professionnel, changement du mot de passe provisoire).

## 13. Options du devis et état du code

Identifiants de `src/data/devis.json` (dépôt de démo). À la date de rédaction :

| Option | Dans le code de la démo ? |
| --- | --- |
| `pages-vitrine`, `pages-legales`, `contact`, `carte`, `mobile-animations`, `seo`, `emails` | oui, toutes formules |
| `resa-agenda` (Standard) | oui : `/api/calendar`, créneaux fixes, sans lecture des occupations de l'agenda |
| `resa-base`, `bdd`, `comptes`, `espace-client`, `dashboard`, `fiches-clients`, `statistiques`, `messagerie`, `fidelite` | oui (Premium, Diamant) |
| `equipe-droits`, `moderation`, `recherche` | oui (Diamant) |
| `logo-anime` (Diamant) | à redessiner pour le client (`Diamant3DLogo.tsx` montre des ciseaux et une couronne) |
| `pages-sup` | à créer dans le style de la démo (layout et classes de la formule) |
| `redaction` | rédaction des textes à partir de l'entretien : à faire valider par le client |
| `sync-agenda` (option Premium, inclus Diamant) | **non** : `/api/calendar` n'est appelé que par Standard |
| `rappel-email`, `rappel-sms`, `avis-google`, `acompte`, `multilingue`, `integration-sur-mesure` | **non** : développement à part |
| `hebergement`, `domaine`, `email-pro`, `recette`, `maintenance` | actions et contrat, pas de code |
