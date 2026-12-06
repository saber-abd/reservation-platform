// Scène three.js du moment « freinage » de l'accueil Premium : pneu, jante, disque ventilé et étrier,
// entièrement construits en géométrie (aucun fichier 3D téléchargé).
// Ce module n'est importé que dynamiquement par AutoFrein.astro (bureau, pointeur fin, mouvement
// autorisé, section proche de l'écran). Pas de boucle d'animation : une image est rendue à chaque
// appel de poser(), c'est-à-dire seulement quand la progression du défilement change.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface PointEcran {
	x: number;
	y: number;
	/** Faux si le point est derrière la caméra ou hors du cadre. */
	visible: boolean;
}

export interface SceneFrein {
	/** Place la roue pour une progression de 0 à 1, rend une image et renvoie les ancrages projetés. */
	poser(p: number): void;
	redimensionner(): void;
	detruire(): void;
}

// Positions clés parcourues pendant le défilement (une par pièce, plus l'arrivée).
// ry / rx : rotation de l'ensemble (radians) ; ecart : la roue s'écarte du disque le long de l'essieu ;
// tour : rotation propre de la roue et du disque ; recul : distance de la caméra.
type Pose = { ry: number; rx: number; ecart: number; tour: number; recul: number };
const POSES: Pose[] = [
	{ ry: -0.38, rx: 0.1, ecart: 0, tour: 0, recul: 5.4 },
	{ ry: -0.8, rx: 0.06, ecart: 0.08, tour: 0.9, recul: 5.2 },
	{ ry: -1.36, rx: 0.02, ecart: 0.95, tour: 1.8, recul: 5.6 },
	{ ry: -2.25, rx: 0.14, ecart: 1.05, tour: 2.5, recul: 5.3 },
	{ ry: -2.7, rx: 0.24, ecart: 1.1, tour: 3.0, recul: 4.6 },
];

const lisse = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function poseA(p: number): Pose {
	const f = Math.min(Math.max(p, 0), 1) * (POSES.length - 1);
	const i = Math.min(Math.floor(f), POSES.length - 2);
	const t = lisse(f - i);
	const a = POSES[i];
	const b = POSES[i + 1];
	return {
		ry: lerp(a.ry, b.ry, t),
		rx: lerp(a.rx, b.rx, t),
		ecart: lerp(a.ecart, b.ecart, t),
		tour: lerp(a.tour, b.tour, t),
		recul: lerp(a.recul, b.recul, t),
	};
}

/** Texture de surface tournée (stries concentriques) pour les pistes du disque et le voile usiné. */
function textureTournee(): THREE.CanvasTexture {
	const n = 512;
	const c = document.createElement('canvas');
	c.width = c.height = n;
	const g = c.getContext('2d')!;
	g.fillStyle = '#a9adb2';
	g.fillRect(0, 0, n, n);
	// Pseudo-aléatoire déterministe : même rendu à chaque chargement.
	let graine = 7;
	const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
	for (let r = 2; r < n * 0.72; r += 1.2) {
		const v = 150 + Math.floor(alea() * 70);
		g.strokeStyle = `rgba(${v},${v + 2},${v + 5},${0.25 + alea() * 0.35})`;
		g.lineWidth = 0.6 + alea() * 0.9;
		g.beginPath();
		g.arc(n / 2, n / 2, r, 0, Math.PI * 2);
		g.stroke();
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
	return t;
}

/** Profil tourné (r, z) → géométrie de révolution dont l'axe est z (face de la roue vers la caméra). */
function revolution(profil: [number, number][], segments = 120): THREE.BufferGeometry {
	const geo = new THREE.LatheGeometry(profil.map(([r, z]) => new THREE.Vector2(r, z)), segments);
	geo.rotateX(Math.PI / 2);
	return geo;
}

function profilPneu(): [number, number][] {
	const pts: [number, number][] = [];
	const demi = 0.27;
	// Flanc arrière, du talon vers l'épaule (léger galbe).
	for (let i = 0; i <= 10; i++) {
		const r = 0.655 + (0.285 * i) / 10;
		pts.push([r, -(demi + 0.035 * Math.sin((Math.PI * i) / 10))]);
	}
	// Épaule arrière arrondie.
	for (let i = 1; i <= 6; i++) {
		const a = -Math.PI / 2 + ((Math.PI / 2) * i) / 6;
		pts.push([0.94 + 0.06 * Math.cos(a), -0.21 + 0.06 * Math.sin(a)]);
	}
	// Bande de roulement avec quatre rainures longitudinales.
	const rainures = [-0.13, -0.045, 0.045, 0.13];
	pts.push([1, -0.2]);
	for (const z of rainures) {
		pts.push([1, z - 0.014], [0.972, z - 0.01], [0.972, z + 0.01], [1, z + 0.014]);
	}
	pts.push([1, 0.2]);
	// Épaule et flanc avant (symétriques).
	for (let i = 0; i <= 5; i++) {
		const a = ((Math.PI / 2) * i) / 6;
		pts.push([0.94 + 0.06 * Math.cos(a), 0.21 + 0.06 * Math.sin(a)]);
	}
	for (let i = 0; i <= 10; i++) {
		const r = 0.94 - (0.285 * i) / 10;
		pts.push([r, demi + 0.035 * Math.sin((Math.PI * (10 - i)) / 10)]);
	}
	return pts;
}

/** Couronne percée (piste de friction) : disque plein, alésage central et perçages. */
function formePiste(rExt: number, rInt: number): THREE.Shape {
	const s = new THREE.Shape();
	s.absarc(0, 0, rExt, 0, Math.PI * 2, false);
	const centre = new THREE.Path();
	centre.absarc(0, 0, rInt, 0, Math.PI * 2, true);
	s.holes.push(centre);
	const rangs = [0.355, 0.395, 0.435];
	for (let k = 0; k < 36; k++) {
		const a = (k / 36) * Math.PI * 2;
		const r = rangs[k % 3];
		const trou = new THREE.Path();
		trou.absarc(Math.cos(a) * r, Math.sin(a) * r, 0.0105, 0, Math.PI * 2, true);
		s.holes.push(trou);
	}
	return s;
}

/** Secteur d'anneau (corps de l'étrier). */
function formeSecteur(r1: number, r2: number, a1: number, a2: number): THREE.Shape {
	const s = new THREE.Shape();
	s.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
	s.absarc(0, 0, r2, a1, a2, false);
	s.absarc(0, 0, r1, a2, a1, true);
	return s;
}

/** Branche de jante, dessinée vers le haut (y = rayon) et extrudée vers la caméra. */
function formeBranche(): THREE.Shape {
	const s = new THREE.Shape();
	s.moveTo(-0.036, 0.15);
	s.quadraticCurveTo(-0.03, 0.4, -0.022, 0.63);
	s.lineTo(0.022, 0.63);
	s.quadraticCurveTo(0.03, 0.4, 0.036, 0.15);
	s.closePath();
	return s;
}

export async function creerSceneFrein(
	canvas: HTMLCanvasElement,
	surPoints: (points: PointEcran[]) => void,
): Promise<SceneFrein> {
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
	renderer.setClearColor(0x000000, 0);
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.05;
	renderer.outputColorSpace = THREE.SRGBColorSpace;

	const scene = new THREE.Scene();
	const pmrem = new THREE.PMREMGenerator(renderer);
	const salle = new RoomEnvironment();
	const env = pmrem.fromScene(salle, 0.04).texture;
	scene.environment = env;
	scene.environmentIntensity = 0.8;

	const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

	const cle = new THREE.DirectionalLight(0xffffff, 2.2);
	cle.position.set(-3, 4, 5);
	const contre = new THREE.DirectionalLight(0xdfe6ee, 1.2);
	contre.position.set(4, 1.5, -4);
	scene.add(cle, contre);

	// ---------- Matières ----------
	const strie = textureTournee();
	const m = {
		gomme: new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
		graphite: new THREE.MeshStandardMaterial({ color: 0x4a4e53, roughness: 0.4, metalness: 0.75, side: THREE.DoubleSide }),
		usine: new THREE.MeshStandardMaterial({ color: 0xd2d5d8, roughness: 0.26, metalness: 1, side: THREE.DoubleSide }),
		piste: new THREE.MeshStandardMaterial({ color: 0xffffff, map: strie, roughness: 0.38, metalness: 0.9 }),
		fonte: new THREE.MeshStandardMaterial({ color: 0x55595e, roughness: 0.62, metalness: 0.55, side: THREE.DoubleSide }),
		rouge: new THREE.MeshPhysicalMaterial({ color: 0xdc2b20, roughness: 0.34, metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.18 }),
		ecrou: new THREE.MeshStandardMaterial({ color: 0xd8dbde, roughness: 0.2, metalness: 1 }),
	};
	// La piste extrudée a des UV en coordonnées de forme (-0,5 à 0,5) : on recentre la texture.
	strie.offset.set(0.5, 0.5);

	// ---------- Hiérarchie ----------
	// ensemble (orientation) → glissiere (la roue s'écarte) → roue (tourne) ; tournant (disque, tourne) ;
	// fixe (étrier, essieu). Les ancrages des légendes sont posés sur glissiere et fixe : ils ne tournent pas,
	// le trait de rappel reste court et lisible.
	const ensemble = new THREE.Group();
	const glissiere = new THREE.Group();
	const roue = new THREE.Group();
	const tournant = new THREE.Group();
	const fixe = new THREE.Group();
	glissiere.add(roue);
	ensemble.add(glissiere, tournant, fixe);
	scene.add(ensemble);

	// Pneu
	roue.add(new THREE.Mesh(revolution(profilPneu(), 140), m.gomme));

	// Jante : fût, rebord usiné, voile à cinq doubles branches, moyeu, écrous.
	roue.add(
		new THREE.Mesh(
			revolution([
				[0.655, -0.275], [0.62, -0.255], [0.6, -0.2], [0.565, -0.06], [0.565, 0.12], [0.6, 0.22], [0.63, 0.262],
			]),
			m.graphite,
		),
	);
	roue.add(new THREE.Mesh(revolution([[0.6, 0.262], [0.66, 0.272], [0.672, 0.29], [0.64, 0.298], [0.6, 0.292]]), m.usine));

	const geoBranche = new THREE.ExtrudeGeometry(formeBranche(), {
		depth: 0.05,
		bevelEnabled: true,
		bevelThickness: 0.012,
		bevelSize: 0.01,
		bevelSegments: 2,
		curveSegments: 10,
	});
	for (let k = 0; k < 5; k++) {
		for (const d of [-1, 1]) {
			const pivot = new THREE.Group();
			pivot.rotation.z = (k / 5) * Math.PI * 2 + d * 0.13;
			const b = new THREE.Mesh(geoBranche, [m.usine, m.graphite]);
			b.position.z = 0.09;
			b.rotation.x = 0.22; // voile concave : la branche remonte vers le rebord
			pivot.add(b);
			roue.add(pivot);
		}
	}
	const moyeu = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.175, 0.07, 56).rotateX(Math.PI / 2), m.graphite);
	moyeu.position.z = 0.115;
	const cache = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.066, 0.03, 40).rotateX(Math.PI / 2), m.usine);
	cache.position.z = 0.16;
	roue.add(moyeu, cache);
	const geoEcrou = new THREE.CylinderGeometry(0.021, 0.021, 0.045, 6).rotateX(Math.PI / 2);
	for (let k = 0; k < 5; k++) {
		const a = (k / 5) * Math.PI * 2 + Math.PI / 5;
		const e = new THREE.Mesh(geoEcrou, m.ecrou);
		e.position.set(Math.cos(a) * 0.108, Math.sin(a) * 0.108, 0.16);
		roue.add(e);
	}

	// Disque ventilé : deux pistes percées reliées par des ailettes, bol en fonte, goujons.
	const geoPiste = new THREE.ExtrudeGeometry(formePiste(0.5, 0.3), { depth: 0.022, bevelEnabled: false, curveSegments: 72 });
	const pisteAvant = new THREE.Mesh(geoPiste, [m.piste, m.fonte]);
	pisteAvant.position.z = -0.045;
	const pisteArriere = new THREE.Mesh(geoPiste, [m.piste, m.fonte]);
	pisteArriere.position.z = -0.097;
	tournant.add(pisteAvant, pisteArriere);
	const ailettes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.19, 0.011, 0.03), m.fonte, 40);
	const aide = new THREE.Object3D();
	for (let k = 0; k < 40; k++) {
		const a = (k / 40) * Math.PI * 2;
		aide.position.set(Math.cos(a) * 0.405, Math.sin(a) * 0.405, -0.06);
		aide.rotation.set(0, 0, a + 0.18);
		aide.updateMatrix();
		ailettes.setMatrixAt(k, aide.matrix);
	}
	tournant.add(ailettes);
	tournant.add(new THREE.Mesh(revolution([[0.305, -0.03], [0.285, 0.03], [0.265, 0.062], [0.07, 0.064], [0.07, 0.05]], 96), m.fonte));
	const geoGoujon = new THREE.CylinderGeometry(0.011, 0.011, 0.12, 12).rotateX(Math.PI / 2);
	for (let k = 0; k < 5; k++) {
		const a = (k / 5) * Math.PI * 2 + Math.PI / 5;
		const g = new THREE.Mesh(geoGoujon, m.ecrou);
		g.position.set(Math.cos(a) * 0.108, Math.sin(a) * 0.108, 0.12);
		tournant.add(g);
	}

	// Étrier (fixe) : corps rouge à cheval sur le disque, bossage du piston côté intérieur, vis de fixation.
	const a1 = 0.2;
	const a2 = 1.35;
	const corps = new THREE.Mesh(
		new THREE.ExtrudeGeometry(formeSecteur(0.335, 0.53, a1, a2), {
			depth: 0.17,
			bevelEnabled: true,
			bevelThickness: 0.018,
			bevelSize: 0.014,
			bevelSegments: 3,
			curveSegments: 24,
		}),
		m.rouge,
	);
	corps.position.z = -0.145;
	fixe.add(corps);
	const am = (a1 + a2) / 2;
	const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 40).rotateX(Math.PI / 2), m.rouge);
	piston.position.set(Math.cos(am) * 0.43, Math.sin(am) * 0.43, -0.18);
	fixe.add(piston);
	const geoVis = new THREE.CylinderGeometry(0.018, 0.018, 0.04, 6).rotateX(Math.PI / 2);
	for (const a of [a1 + 0.12, a2 - 0.12]) {
		const v = new THREE.Mesh(geoVis, m.graphite);
		v.position.set(Math.cos(a) * 0.44, Math.sin(a) * 0.44, -0.18);
		fixe.add(v);
	}
	const essieu = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 32).rotateX(Math.PI / 2), m.fonte);
	essieu.position.z = -0.18;
	fixe.add(essieu);

	// Ancrages des légendes (un par pièce, dans l'ordre des étapes).
	const ancrage = (parent: THREE.Object3D, x: number, y: number, z: number) => {
		const o = new THREE.Object3D();
		o.position.set(x, y, z);
		parent.add(o);
		return o;
	};
	const ancrages = [
		ancrage(glissiere, Math.cos(0.42) * 0.995, Math.sin(0.42) * 0.995, 0.12),
		ancrage(glissiere, Math.cos(-0.2) * 0.665, Math.sin(-0.2) * 0.665, 0.29),
		ancrage(fixe, Math.cos(-0.45) * 0.49, Math.sin(-0.45) * 0.49, -0.034),
		ancrage(fixe, Math.cos(am) * 0.44, Math.sin(am) * 0.44, 0.04),
	];

	let largeur = 1;
	let hauteur = 1;
	const v = new THREE.Vector3();
	const axe = new THREE.Vector3();

	const redimensionner = () => {
		const r = canvas.getBoundingClientRect();
		largeur = Math.max(1, Math.round(r.width));
		hauteur = Math.max(1, Math.round(r.height));
		renderer.setSize(largeur, hauteur, false);
		camera.aspect = largeur / hauteur;
		camera.updateProjectionMatrix();
	};

	const poser = (p: number) => {
		const pose = poseA(p);
		ensemble.rotation.set(pose.rx, pose.ry, 0);
		glissiere.position.z = pose.ecart;
		roue.rotation.z = -pose.tour;
		tournant.rotation.z = -pose.tour;
		// Garde le milieu entre la roue et le disque au centre du cadre.
		axe.set(0, 0, pose.ecart / 2).applyEuler(ensemble.rotation);
		ensemble.position.set(-axe.x, -axe.y, -axe.z);
		// Cadre plus large que haut : on recule un peu pour garder la roue entière.
		const marge = camera.aspect < 1.2 ? 1.2 / camera.aspect : 1;
		// Cadre large : la roue est décalée vers la gauche pour laisser la place à la légende.
		const distance = pose.recul * marge;
		const demiLargeur = distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
		const decalage = camera.aspect > 0.9 ? demiLargeur * 0.34 : 0;
		camera.position.set(decalage, 0.05, distance);
		camera.lookAt(decalage, 0, 0);
		renderer.render(scene, camera);

		surPoints(
			ancrages.map((o) => {
				o.getWorldPosition(v);
				v.project(camera);
				const x = ((v.x + 1) / 2) * largeur;
				const y = ((1 - v.y) / 2) * hauteur;
				return { x, y, visible: v.z < 1 && x > 0 && x < largeur && y > 0 && y < hauteur };
			}),
		);
	};

	redimensionner();

	return {
		poser,
		redimensionner,
		detruire() {
			scene.traverse((o) => {
				const mesh = o as THREE.Mesh;
				if (mesh.geometry) mesh.geometry.dispose();
			});
			Object.values(m).forEach((mat) => mat.dispose());
			strie.dispose();
			env.dispose();
			pmrem.dispose();
			salle.traverse((o) => {
				const mesh = o as THREE.Mesh;
				if (mesh.geometry) mesh.geometry.dispose();
				const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
				if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
				else mat?.dispose();
			});
			renderer.dispose();
			renderer.forceContextLoss();
		},
	};
}
