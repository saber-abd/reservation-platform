# Grille tarifaire (décembre 2026)

Document interne. Les montants du site viennent tous de `src/data/devis.json` : changer un prix là-bas met à jour l'accueil, les pages galerie et le simulateur. Ce fichier explique la grille ; en cas d'écart, c'est `devis.json` qui fait foi. Étude de marché : `etude_de_marche.md`.

Tous les prix sont HT, TVA non applicable (art. 293 B du CGI), paiement unique sauf mention « / mois ».

## Changement de modèle

Avant : chaque prestation était chiffrée en jours, multipliés par un taux journalier de 300 €. Résultat : Standard 2 775 €, Premium 8 475 €, Diamant 16 200 €, au niveau d'une agence.

Maintenant : **un prix fixe par formule et un prix fixe par option**. Le site n'affiche plus de jours de travail ni de taux journalier, mais un délai de mise en ligne. Dans `devis.json`, `formules[].prix` et `formules[].delai` portent le forfait ; les options ont un champ `prix` ; les services inclus n'ont plus de montant propre.

## Les trois formules

| Formule | Prix | Délai indicatif | Frais de fonctionnement | Maintenance (option) |
|---|---|---|---|---|
| **Standard** | **350 €** | 1 semaine | 1 à 32 € / mois | 25 € / mois (1 h de modifications) |
| **Premium** | **650 €** | 2 semaines | 31 à 64 € / mois | 45 € / mois (2 h, suivi de la base) |
| **Diamant** | **dès 1 100 €** | 3 à 4 semaines | 36 à 73 € / mois | 75 € / mois (3 h, base et comptes de l'équipe) |

Le délai court à partir du moment où le client a fourni ses textes et ses photos.

## Options

| Option | Standard | Premium | Diamant |
|---|---|---|---|
| Deux pages supplémentaires | 60 € | 60 € | 60 € |
| Rédaction des textes | 60 € | 80 € | 100 € |
| Version anglaise | 90 € | 150 € | 200 € |
| Rappel e-mail la veille | 60 € | 40 € | 40 € |
| Rappel par SMS | – | 60 € (+ SMS à l'usage) | 60 € (+ SMS à l'usage) |
| Demande d'avis Google | – | 40 € | 40 € |
| Acompte en ligne (Stripe) | – | 150 € | 150 € |
| Synchronisation Google Agenda | – | 90 € | incluse |
| Adresse e-mail professionnelle | 15 € | 15 € | 15 € |
| Intégration sur mesure (ERP, CRM…) | – | – | dès 300 €, puis sur devis |

Exemples : Premium avec acompte et rappels SMS = 860 € ; Diamant avec version anglaise et acompte = 1 450 €.

## Positionnement

- **Standard à 350 €** : au prix d'un site vitrine de place de marché (250 à 740 €), avec la réservation dans Google Agenda en plus. Cible : l'indépendant seul qui veut être trouvé et réservé.
- **Premium à 650 €** : sans équivalent chez les freelances à ce prix (une plateforme avec comptes clients démarre plutôt à 1 000 €). Face à Planity ou Booksy (59 à 100 € par mois), le client possède son site et ne paie que les frais techniques réels.
- **Diamant dès 1 100 €** : pour les équipes. « Dès » parce que les intégrations sur mesure s'ajoutent sur devis.

Ce qui nous distingue, à dire dans cet ordre :
1. Prix fixes et affichés, simulateur public : le client sait ce qu'il paie avant d'appeler.
2. Démos complètes à tester (site, espace client, tableau de bord).
3. Le client est propriétaire : son domaine, ses comptes, sans commission ni abonnement chez nous.
4. Délai court : une à quatre semaines.
5. Frais de fonctionnement détaillés ligne par ligne et refacturés sans marge.

Pourquoi ces prix tiennent, si un client ou un partenaire pose la question : les trois formules partent de bases déjà construites et testées (les démos), adaptées à chaque métier ; la pile technique n'a pas de licence à payer. Ton sobre, comme sur le site : pas de superlatifs.

## Règles proposées pour rester rentable sans abuser (à valider)

- Ne pas descendre sous ces prix : ils sont déjà au bas du marché. Pour un client hésitant, proposer la formule du dessous plutôt qu'une remise.
- Tout ce qui sort de la formule passe par une option ou par un devis écrit avant de commencer.
- Deux séries de corrections sur la maquette sont comprises ; au-delà, modifications facturées comme des pages supplémentaires ou au titre de la maintenance.
- Acompte conseillé à la commande : 30 % (Standard) à 50 % (Premium, Diamant), solde à la mise en ligne.
- Revoir la grille après les cinq premiers clients : si tous signent sans discuter, monter de 10 à 15 % ; si le premier appel bloque sur le prix, regarder plutôt ce qui manque dans la présentation.

## Où les prix apparaissent

- Accueil (`src/pages/index.astro`) : « dès » de chaque formule, délais dans la méthode et la FAQ, maintenance « dès 25 € par mois ».
- Pages galerie (`src/pages/galerie/*.astro`) : prix, délai, frais de fonctionnement.
- Simulateur (`src/components/commercial/DevisSimulateur.tsx`) : forfait + options cochées, délai, coût la première année.
- Calcul : `src/lib/devis.ts`, contenus des paliers : `src/components/commercial/offre.ts`.
