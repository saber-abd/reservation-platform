// Données de la voiture du moment « atelier » de l'accueil Premium, partagées par le dessin SVG de repli
// (AutoAtelier.astro, rendu serveur) et la scène three.js (atelier3d.ts) : c'est la même silhouette.
// Aucune dépendance (pas de three ici) : ce fichier est importé dans un frontmatter.
// Unités : mètres. x vers l'avant de la voiture, y vers le haut (0 = sol sous les roues), z vers le côté gauche.

export type Point2 = [number, number];

/** Roues : rayon du pneu, abscisse des essieux, voie (centre de la bande de roulement). */
export const ROUES = { rayon: 0.34, largeur: 0.24, avant: 1.35, arriere: -1.32, voie: 0.74 } as const;

/** Rayon des passages de roue, débord compris (le biseau de la caisse le réduit de 0,05). */
const PASSAGE = 0.45;
/** Bas de caisse (garde au sol). */
const BAS = 0.2;

/** Arc de passage de roue, parcouru d'arrière en avant par le haut. */
function passage(cx: number, n = 9): Point2[] {
	const cy = ROUES.rayon;
	const a = Math.asin((cy - BAS) / PASSAGE);
	const pts: Point2[] = [];
	for (let i = 0; i <= n; i++) {
		const t = Math.PI + a - ((Math.PI + 2 * a) * i) / n;
		pts.push([cx + PASSAGE * Math.cos(t), cy + PASSAGE * Math.sin(t)]);
	}
	return pts;
}

/** Profil latéral de la caisse (sens trigonométrique), passages de roue compris. */
export function profilCaisse(): Point2[] {
	return [
		[-2.1, 0.25],
		...passage(ROUES.arriere),
		...passage(ROUES.avant),
		[2.1, 0.23],
		[2.2, 0.33],
		[2.23, 0.5],
		[2.19, 0.64],
		[1.95, 0.73],
		[1.4, 0.82],
		[1.0, 0.87],
		[-1.4, 0.93],
		[-1.8, 0.95],
		[-2.13, 0.9],
		[-2.22, 0.72],
		[-2.22, 0.4],
	];
}

/** Profil du vitrage (pare-brise, toit, lunette) ; le bas est noyé dans la caisse. */
export function profilVitrage(): Point2[] {
	return [
		[1.02, 0.84],
		[0.62, 1.17],
		[0.28, 1.36],
		[-0.62, 1.4],
		[-1.05, 1.27],
		[-1.45, 0.92],
		[-1.45, 0.84],
	];
}

/** Pavillon (toit couleur caisse posé sur le vitrage, au-dessus de son biseau). */
export function profilPavillon(): Point2[] {
	return [
		[0.36, 1.4],
		[0.26, 1.45],
		[-0.62, 1.485],
		[-0.84, 1.44],
		[-0.62, 1.445],
		[0.26, 1.415],
	];
}

/** Demi-largeurs : caisse (biseau compris), vitrage. */
export const LARGEUR = { caisse: 0.88, vitrage: 0.66 } as const;

/** Cotes affichées sur le dessin (millimètres, cohérentes avec la géométrie). */
export const COTES = { longueur: 4450, empattement: Math.round((ROUES.avant - ROUES.arriere) * 1000) } as const;

/**
 * Points d'intervention, dans l'ordre des étapes : position sur la voiture (3D), normale extérieure
 * (sert à masquer un repère quand sa face est tournée vers l'arrière) et position sur la vue de côté.
 */
export const POINTS: { pos: [number, number, number]; normale: [number, number, number] }[] = [
	{ pos: [ROUES.avant, ROUES.rayon, LARGEUR.caisse - 0.01], normale: [0, 0, 1] }, // roue avant gauche
	{ pos: [1.62, 0.79, 0], normale: [0.25, 1, 0] }, // capot, compartiment moteur
	{ pos: [0.8, 0.93, 0.32], normale: [0.6, 0.8, 0.1] }, // planche de bord, prise de diagnostic
	{ pos: [-1.62, 0.66, -LARGEUR.caisse], normale: [0, 0, -1] }, // aile arrière droite
];
