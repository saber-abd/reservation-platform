# Grille tarifaire AG2I (13 décembre 2026)

Document interne. Les montants du site viennent tous de `src/data/devis.json` : changer un prix là-bas met à jour l'accueil, les pages galerie et le simulateur. Ce fichier explique la grille ; en cas d'écart, c'est `devis.json` qui fait foi. Étude de marché : `etude_de_marche.md`.

Tous les prix sont HT, paiement unique sauf mention « / mois ».

## TVA

Réglage `meta.tva` de `devis.json` : `{ "applicable": false, "taux": 20, "mention": "TVA non applicable, art. 293 B du CGI" }`.

- **Aujourd'hui (`applicable: false`)** : micro-entreprise en franchise en base de TVA (seuil 2026 : 37 500 € de chiffre d'affaires en prestations de services). Le site affiche les prix HT avec la mention « TVA non applicable, art. 293 B du CGI ».
- **Si l'entreprise devient assujettie** : passer `applicable` à `true` (et vérifier `taux`). Le simulateur affiche alors pour notre prestation le total HT, la TVA et le total TTC ; la maintenance passe en TTC sur 12 mois ; l'accueil et les pages galerie indiquent « Prix hors taxes, TVA à 20 % en sus ». Les frais de fonctionnement ne changent pas : ils sont payés aux fournisseurs, à leur prix réel.

## Le modèle

**Un prix fixe par formule et un prix fixe par option**, plus des frais de fonctionnement payés à leur prix réel. Le site n'affiche ni jours de travail ni taux journalier, mais un délai de mise en ligne. Dans `devis.json`, `formules[].prix` et `formules[].delai` portent le forfait ; les options ont un champ `prix` ; les services inclus n'ont pas de montant propre. Une formule **sans `prix`** est sur devis (Diamant) : `noteSurDevis` explique pourquoi, et les prix de ses options deviennent indicatifs.

La maintenance a sa propre catégorie (`maintenance`) : c'est un montant mensuel pour notre suivi, présenté à part des frais de fonctionnement (services tiers) et de notre prestation de réalisation.

## Les trois formules

| Formule | Prix | Délai indicatif | Frais de fonctionnement | Maintenance (option) |
|---|---|---|---|---|
| **Standard** | **700 €** | 1 semaine | 1 à 32 € / mois | 25 € / mois (1 h de modifications) |
| **Premium** | **1 100 €** | 2 semaines | 31 à 64 € / mois | 45 € / mois (2 h, suivi de la base) |
| **Diamant** | **sur devis** | 3 à 4 semaines | 36 à 73 € / mois | 75 € / mois (3 h, base et comptes de l'équipe) |

Le délai court à partir du moment où le client a fourni ses textes et ses photos.

Diamant n'a plus de prix affiché : le prix est établi avec le client selon les options retenues, après un premier échange. Le simulateur garde les prix des options Diamant comme estimation indicative (« environ … », « indicatif ») et affiche « Sur devis » pour la formule, pour notre prestation et pour le coût de la première année. Aucun plancher n'est affiché ; si le propriétaire veut un repère interne, il paraît logique qu'un devis Diamant parte au-dessus de Premium (1 100 €), la gestion d'équipe et le design sur mesure demandant plus de travail. À décider par le propriétaire.

## Options

| Option | Standard | Premium | Diamant (indicatif) | Avant |
|---|---|---|---|---|
| Deux pages supplémentaires | 90 € | 90 € | 90 € | 60 € |
| Rédaction des textes | 90 € | 120 € | 150 € | 60 / 80 / 100 € |
| Version anglaise | 140 € | 220 € | 300 € | 90 / 150 / 200 € |
| Rappel e-mail la veille | 90 € | 60 € | 60 € | 60 / 40 / 40 € |
| Rappel par SMS | – | 90 € (+ SMS à l'usage) | 90 € (+ SMS à l'usage) | 60 € |
| Demande d'avis Google | – | 60 € | 60 € | 40 € |
| Acompte en ligne (Stripe) | – | 220 € | 220 € | 150 € |
| Synchronisation Google Agenda | – | 140 € | incluse | 90 € |
| Adresse e-mail professionnelle | 20 € | 20 € | 20 € | 15 € |
| Intégration sur mesure (ERP, CRM…) | – | – | environ 450 €, chiffrage après étude | 300 € |

Pourquoi ces montants : les forfaits ont presque doublé (Standard × 2, Premium × 1,7) ; les options ont été relevées d'environ 50 %, arrondies, pour rester cohérentes avec les forfaits sans peser plus que la formule elle-même. Les plus grosses (acompte Stripe, version anglaise d'une plateforme, intégration) correspondent à une à deux journées de travail ; les petites (pages, avis Google, rappels) à une demi-journée ou moins. Le rappel e-mail reste plus cher en Standard : sans base de données, il faut lire l'agenda Google.

Exemples : Premium avec acompte et rappels SMS = 1 410 € ; Standard avec rédaction et deux pages en plus = 880 €.

## Maintenance

Inchangée : 25, 45 et 75 € par mois. Elle est déjà cohérente avec le travail qu'elle couvre (une à trois heures de modifications par mois, plus mises à jour, sauvegardes vérifiées et surveillance) et reste sous le bas du marché (50 à 150 € par mois en agence). La relever ne se justifiait pas par le seul changement des forfaits.

## Ce que voit le client dans le simulateur

1. **Notre prestation**, en gras : le forfait de la formule et chaque option cochée, ligne par ligne, total HT. Sans option, c'est le même montant que sur l'accueil.
2. La ligne de TVA selon le réglage (aujourd'hui : la mention de franchise).
3. À part : **frais de fonctionnement** (par mois, sur 12 mois, détail par service), puis la **maintenance facultative** (par mois et sur 12 mois si elle est cochée).
4. Seulement ensuite : **coût total la première année** = notre prestation + 12 mois de frais de fonctionnement (+ 12 mois de maintenance si cochée).

## Positionnement

- **Standard à 700 €** : dans le haut des offres « site d'artisan » des places de marché (390 à 740 €), avec la réservation dans Google Agenda en plus, et bien en dessous d'un freelance établi (médiane autour de 3 500 €). Cible : l'indépendant seul qui veut être trouvé et réservé.
- **Premium à 1 100 €** : au niveau où commencent les plateformes avec comptes clients chez les freelances (1 000 € environ). Face à Planity ou Booksy (59 à 100 € par mois), le client possède son site et ne paie que les frais techniques réels.
- **Diamant sur devis** : pour les équipes ; le périmètre (nombre de collaborateurs, intégrations, design) varie trop d'un client à l'autre pour un prix unique.

Ce qui nous distingue, à dire dans cet ordre :
1. Prix fixes et affichés pour Standard et Premium, simulateur public : le client sait ce qu'il paie avant d'appeler.
2. Démos complètes à tester (site, espace client, tableau de bord).
3. Le client est propriétaire : son domaine, ses comptes, sans commission ni abonnement chez nous.
4. Délai court : une à quatre semaines.
5. Frais de fonctionnement détaillés ligne par ligne et refacturés sans marge, présentés à part de notre prix.

Pourquoi ces prix tiennent, si un client ou un partenaire pose la question : les trois formules partent de bases déjà construites et testées (les démos), adaptées à chaque métier ; la pile technique n'a pas de licence à payer. Ton sobre, comme sur le site : pas de superlatifs.

## Règles proposées pour rester rentable sans abuser (à valider)

- Pour un client hésitant, proposer la formule du dessous plutôt qu'une remise.
- Tout ce qui sort de la formule passe par une option ou par un devis écrit avant de commencer.
- Deux séries de corrections sur la maquette sont comprises ; au-delà, modifications facturées comme des pages supplémentaires ou au titre de la maintenance.
- Acompte conseillé à la commande : 30 % (Standard) à 50 % (Premium, Diamant), solde à la mise en ligne.
- Surveiller le chiffre d'affaires annuel par rapport au seuil de franchise de TVA (37 500 € en 2026) : au-delà, passer `meta.tva.applicable` à `true`.
- Revoir la grille après les cinq premiers clients : si tous signent sans discuter, monter de 10 à 15 % ; si le premier appel bloque sur le prix, regarder plutôt ce qui manque dans la présentation.

## Où les prix apparaissent

- Accueil (`src/pages/index.astro`) : « dès » de Standard et Premium, « Sur devis » pour Diamant, mention de TVA dans l'introduction des formules, délais dans la méthode et la FAQ, maintenance « dès 25 € par mois ».
- Pages galerie (`src/pages/galerie/*.astro`) : prix ou « Sur devis », mention de TVA, délai, frais de fonctionnement.
- Simulateur (`src/components/commercial/DevisSimulateur.tsx`, page `src/pages/devis.astro`) : voir plus haut.
- Calcul : `src/lib/devis.ts` (`calculerDevis`, `avecTva`, `mentionTva`) ; contenus des paliers : `src/components/commercial/offre.ts` (`prixAffiche`, `MENTION_TVA`).
