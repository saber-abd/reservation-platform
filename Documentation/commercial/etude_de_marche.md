# Étude de marché : prix des sites vitrines et des outils de réservation

Relevé du 6 décembre 2026, conclusions mises à jour le 13 décembre 2026 (nom AG2I, nouveaux prix : Standard 700 €, Premium 1 100 €, Diamant sur devis). Document interne : il sert à justifier la grille de `grille_tarifaire.md`. Les chiffres viennent de guides de prix et de pages d'éditeurs, souvent écrits par des acteurs qui vendent eux-mêmes ces services : ce sont des ordres de grandeur, pas des statistiques officielles.

## 1. Qui vend quoi à nos clients (coiffeurs, garages, instituts, indépendants)

Un indépendant qui veut un site et des rendez-vous en ligne a quatre options.

| Option | Prix constaté | Ce qu'il obtient | Limites |
|---|---|---|---|
| Constructeur de site (Wix, SiteW, Squarespace, Hostinger) | 4 à 36 € / mois | Site à monter soi-même, réservation dans certaines offres | Du temps à y passer, rendu générique, site loué et non possédé |
| Logiciel de réservation (Planity, Booksy, SimplyBook, Setmore, Calendly) | 0 à 100 € / mois ; Booksy 59 € HT / mois + 10 € par collaborateur ; Planity sur devis (60 à 100 € / mois selon un article ancien) | Agenda, rappels, fiche sur la place de marché | Pas de vrai site à son image, abonnement sans fin, commission possible sur les nouveaux clients (Booksy Boost : 30 % de la première visite) |
| Freelance sur une place de marché (ComeUp, Fiverr, Codeur) | 250 à 2 000 € le site vitrine ; offres « site d'artisan » vers 390 à 740 € | Site vitrine, rarement de réservation | Qualité très variable, domaine souvent non inclus, peu de suivi |
| Freelance établi ou agence | Freelance : 1 500 à 5 000 € (médiane d'un site vitrine autour de 3 500 €) ; agence : 8 000 à 18 000 € HT | Site sur mesure, réservation possible en supplément | Prix hors de portée de la plupart des indépendants |

Maintenance chez les prestataires : 50 à 150 € par mois en agence, 500 à 2 000 € par an chez un freelance WordPress.

Plateforme de réservation sur mesure (espace client, back-office, paiement) : les appels d'offres publiés sur Codeur se situent le plus souvent entre 1 000 et 10 000 €.

Taux journalier d'un développeur web freelance en France en 2026 : 450 à 600 € HT pour un profil confirmé, 300 à 450 € pour un profil junior.

## 2. Ce qu'on en retient

1. **Le bas du marché est à 250-400 € pour un site vitrine seul**, sans réservation ; les offres « site d'artisan » montent à 740 €. Standard à 700 € se place dans ce haut de fourchette, avec la réservation dans Google Agenda en plus, et reste loin du freelance établi (médiane autour de 3 500 €).
2. **Une plateforme avec comptes clients et tableau de bord se vend rarement sous 1 000 €.** Premium à 1 100 € se place à ce niveau d'entrée : l'abonnement à un logiciel de réservation coûte la même somme en 12 à 18 mois et ne donne pas de site.
3. **Le vrai concurrent de Premium et Diamant, c'est l'abonnement Planity / Booksy.** Argument à utiliser : le site appartient au client, sans commission et sans abonnement au prestataire ; seuls restent les frais techniques (30 à 75 € par mois), payés à leur prix réel.
4. **Presque personne n'affiche ses prix.** Agences, freelances établis et Planity répondent « sur devis ». Un prix fixe affiché pour Standard et Premium, un simulateur public et des démos qu'on peut tester sont un moyen simple de se démarquer. Diamant passe sur devis parce que son périmètre (équipe, intégrations, design) varie trop d'un client à l'autre ; le simulateur en garde une estimation indicative des options.
5. **Les coûts cachés inquiètent les clients** (domaine non inclus, maintenance obligatoire, coût sur trois ans deux fois plus élevé que le prix affiché). Nos frais de fonctionnement sont détaillés ligne par ligne et refacturés sans marge : à mettre en avant.

## 3. Coût sur trois ans pour le client

Calcul : prix de réalisation + 36 mois de frais de fonctionnement, sans maintenance ni option. Frais issus de `src/data/devis.json` (36 mois : Standard 28 à 1 141 €, Premium 1 120 à 2 298 €, Diamant 1 281 à 2 619 €).

| Solution | Création | Frais mensuels | Total sur 3 ans |
|---|---|---|---|
| **Standard** | 700 € | 1 à 32 € | **environ 730 à 1 840 €** |
| **Premium** | 1 100 € | 31 à 64 € | **environ 2 220 à 3 400 €** |
| **Diamant** | sur devis | 36 à 73 € | **sur devis + environ 1 280 à 2 620 € de frais** |
| Booksy, 1 personne | 0 € | 59 € HT | environ 2 120 € HT, sans site à soi |
| Booksy, 3 personnes | 0 € | 79 € HT | environ 2 840 € HT, sans site à soi |
| Site freelance médian + maintenance | 3 500 € | 50 à 150 € | environ 5 300 à 8 900 € |

Lecture : Standard coûte moins sur trois ans qu'un site freelance médian seul. Premium revient au prix d'un abonnement Booksy sur trois ans (un peu plus haut dans le haut de la fourchette), avec en plus un site, un espace client et des données qui appartiennent au professionnel. Pour Diamant, comparer le devis établi aux 2 840 € d'un Booksy à trois personnes, frais de fonctionnement compris. Le haut de la fourchette correspond aux offres payantes conseillées des services tiers (base de données avec sauvegardes, quota d'e-mails plus large).

## 4. Risques et points à surveiller

- **Prix trop bas = doute sur la qualité.** Les démos en ligne et le simulateur détaillé doivent porter la confiance : les montrer dès le premier contact.
- **Le périmètre doit rester tenu.** Un prix fixe ne tient que si les demandes hors formule passent par les options ou par un devis à part (intégration sur mesure, pages en plus, rédaction).
- **Délai dépendant du client.** Les délais affichés (1, 2, 3 à 4 semaines) partent du moment où les textes et photos sont fournis : le rappeler dans chaque devis.
- **Évolution des tarifs tiers** (Supabase, EmailJS, Cloudflare) : relevés au 6 octobre 2026, à revérifier tous les six mois dans `devis.json`.

## Sources

- La Fabrique du Net, tarifs des sites vitrines : https://www.lafabriquedunet.fr/creation-site-vitrine/
- La Fabrique du Net, tarifs des agences : https://www.lafabriquedunet.fr/agences/pages/agences-site-internet/tarifs
- La Fabrique du Net, TJM des développeurs freelances en 2026 : https://www.lafabriquedunet.fr/agences/tendances/tarifs-des-developpeurs-freelances-dans-les-grandes-villes-de-france
- Codeur, prix d'un site vitrine : https://www.codeur.com/pages/quel-prix-site-vitrine
- Plateya, budget d'un site vitrine : https://www.plateya.fr/blog/detail/site-vitrine-quel-budget-prevoir-en-2027
- ComeUp, offres de sites d'artisan : https://comeup.com/fr/experts/creation-site-vitrine-freelance
- SK Web, coût d'un site d'artisan en 2026 : https://sk-web.fr/article/cout-creation-site-web-artisan-2026
- Freelance Solution, TJM développeur web : https://www.freelance-solution.fr/tarif-freelance/tjm-developpeur-web/
- Booksy, tarifs : https://biz.booksy.com/fr-fr/tarifs
- Koalendar, tarifs Booksy : https://koalendar.com/fr/blog/tarifs-booksy
- Pabau, prix de Planity Pro : https://pabau.com/fr/blog/planity-pro-prix/
- FrenchWeb, comparatif Planity / Treatwell / Fresha : https://www.frenchweb.fr/planity-treatwell-ou-fresha-quelle-plateforme-choisir-pour-son-salon-de-coiffure-ou-de-soins-esthetiques/463489
- Koalendar, tarifs des logiciels de planification 2026 : https://koalendar.com/fr/blog/rapport-tarifs-logiciels-planification
- Habitat Presto, prix d'un site professionnel : https://www.habitatpresto.com/pro/conseils/visibilite/prix-site-internet
- Codeur, appels d'offres de plateformes de réservation : https://www.codeur.com/projects/490576-recherche-developpeur-pour-creer-une-plate-forme-de-reservation
