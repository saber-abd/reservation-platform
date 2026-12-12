# Photos de la démo Standard (TechDom)

Remplacées le 12/12/2026 (les photos précédentes n'avaient pas de source connue). Téléchargées depuis
Unsplash (licence Unsplash, hors Unsplash+ : usage commercial libre, sans attribution obligatoire) et
produites avec `scripts/optimize-image.mjs` (AVIF + WebP aux largeurs indiquées). Le recadrage est
demandé à Unsplash dans l'adresse (`w`, `h`, `fit=crop`) pour garder les proportions des fichiers
précédents, donc les `width` / `height` des pages. Regardées une à une : aucun logo de marque lisible
(le marquage du tournevis de `reparation-smartphone-*` est flou), aucun visage identifiable.

| Fichiers | Largeurs | Source | Auteur | Utilisation |
|---|---|---|---|---|
| `atelier-carte-mere-*` | 700, 1100, 1600 | Unsplash, `photo-1654687790317-e0edff2e8196` — https://unsplash.com/photos/TN0dhAnylPI | Revendo (@revendo) | Accueil, photo d'atelier (Fig. 1) |
| `depannage-tour-pc-*` | 480, 800, 1280 | Unsplash, `photo-1604754742629-3e5728249d73` — https://unsplash.com/photos/sMKUYIasyDM | JESHOOTS.COM (@jeshoots) | Page À propos |
| `disque-dur-*` | 480, 800, 1280 | Unsplash, `photo-1703756291643-df456ffc8079` — https://unsplash.com/photos/NIpQvMn5RTk | William Warby (@wwarby) | Page Services |
| `reparation-smartphone-*` | 480, 800, 1280 | Unsplash, `photo-1746017240064-188b45641552` — https://unsplash.com/photos/HpoYaT9-9aE | Fotografia Lui Vlad (@fotografialuivlad) | Accueil (Fig. 2) |

Commandes utilisées (depuis la racine du projet) :

```bash
node scripts/optimize-image.mjs "https://images.unsplash.com/photo-1654687790317-e0edff2e8196?w=2400&h=1714&fit=crop&q=85&fm=jpg" public/images/standard atelier-carte-mere 1600,1100,700
node scripts/optimize-image.mjs "https://images.unsplash.com/photo-1604754742629-3e5728249d73?w=2400&h=1600&fit=crop&q=85&fm=jpg" public/images/standard depannage-tour-pc 1280,800,480
node scripts/optimize-image.mjs "https://images.unsplash.com/photo-1703756291643-df456ffc8079?w=2400&h=1600&fit=crop&q=85&fm=jpg" public/images/standard disque-dur 1280,800,480
node scripts/optimize-image.mjs "https://images.unsplash.com/photo-1746017240064-188b45641552?w=2400&h=1600&fit=crop&q=85&fm=jpg" public/images/standard reparation-smartphone 1280,800,480
```

Les avatars de `avatars/` sont dessinés pour la démo (SVG, sans source externe).
