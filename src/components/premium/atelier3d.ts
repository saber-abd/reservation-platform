// Scène three.js du moment « atelier » de l'accueil Premium : une berline stylisée, low-poly, posée sur
// un pont ciseaux au centre d'un plateau tournant. Géométrie construite dans le code (profil partagé avec
// le dessin SVG de repli : atelier-voiture.ts), aucun fichier 3D téléchargé.
//
// Budget de performance (voir src/components/premium/CLAUDE.md) :
// - 2 830 triangles et 11 appels de dessin par image : la voiture est fusionnée par matière, le pont est un
//   seul InstancedMesh ;
// - matériaux Lambert sans carte d'environnement, une lumière hémisphérique et une directionnelle, pas de
//   tone mapping ni d'ombre temps réel (ombre de contact en texture) ;
// - densité de pixels ≤ 1,25, antialiasing seulement à 1, surface de dessin plafonnée ;
// - shaders compilés en asynchrone (compileAsync) : pas de tâche longue à l'apparition ;
// - aucune boucle : poser() rend une image, AutoAtelier.astro l'appelle au plus une fois par image.
import * as THREE from 'three';
import { LARGEUR, POINTS, ROUES, profilCaisse, profilPavillon, profilVitrage, type Point2 } from './atelier-voiture';

export interface PointEcran {
	x: number;
	y: number;
	/** Faux si le point sort du cadre. */
	visible: boolean;
	/** Vrai si la face qui porte le point est tournée vers la caméra. */
	face: boolean;
}

export interface SceneAtelier {
	/** Pose la scène pour une progression de 0 à 1, rend une image, renvoie les repères projetés. */
	poser(p: number): PointEcran[];
	redimensionner(): void;
	detruire(): void;
}

// ---------- Positions clés du défilement ----------
// t : progression ; ry : rotation du plateau (radians) ; h : hauteur du pont (m) ;
// el : élévation de la caméra (radians) ; z : facteur de distance.
// Les étapes occupent chacune un quart du défilement ; leur pose est au milieu du quart.
type Pose = { t: number; ry: number; h: number; el: number; z: number };
const POSES: Pose[] = [
	{ t: 0, ry: 0.06, h: 0, el: 0.2, z: 1 },
	{ t: 0.125, ry: -0.42, h: 0, el: 0.22, z: 0.94 }, // 01 pneus et freins : roue avant gauche
	{ t: 0.375, ry: -1.0, h: 0.72, el: 0.3, z: 0.98 }, // 02 vidange : voiture levée, capot vers nous
	{ t: 0.625, ry: -1.5, h: 0.4, el: 0.36, z: 0.96 }, // 03 diagnostic : face avant, pare-brise
	{ t: 0.875, ry: -2.55, h: 0.06, el: 0.26, z: 0.96 }, // 04 carrosserie : flanc droit, aile arrière
	{ t: 1, ry: -3.0, h: 0, el: 0.22, z: 1 },
];
const lisse = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function poseA(p: number): Pose {
	const q = Math.min(Math.max(p, 0), 1);
	let i = 0;
	while (i < POSES.length - 2 && q > POSES[i + 1].t) i++;
	const a = POSES[i];
	const b = POSES[i + 1];
	const t = lisse((q - a.t) / (b.t - a.t));
	return { t: q, ry: lerp(a.ry, b.ry, t), h: lerp(a.h, b.h, t), el: lerp(a.el, b.el, t), z: lerp(a.z, b.z, t) };
}

// ---------- Outils de géométrie ----------
function forme(points: Point2[]): THREE.Shape {
	return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
}

/** Profil latéral extrudé dans la largeur, centré sur z = 0, arêtes biseautées. */
function extrusion(points: Point2[], demiLargeur: number, biseau: number): THREE.BufferGeometry {
	const geo = new THREE.ExtrudeGeometry(forme(points), {
		depth: 2 * (demiLargeur - biseau),
		bevelEnabled: true,
		bevelThickness: biseau,
		bevelSize: biseau * 0.7,
		bevelSegments: 2,
		curveSegments: 1,
	});
	geo.translate(0, 0, -(demiLargeur - biseau));
	return geo;
}

/** Fusionne des géométries (positions et normales seulement) en une seule : un appel de dessin. */
function fusion(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
	const parties = geos.map((g) => {
		const n = g.index ? g.toNonIndexed() : g;
		if (!n.getAttribute('normal')) n.computeVertexNormals();
		return n;
	});
	let total = 0;
	for (const g of parties) total += g.getAttribute('position').count;
	const pos = new Float32Array(total * 3);
	const nor = new Float32Array(total * 3);
	let k = 0;
	for (const g of parties) {
		pos.set(g.getAttribute('position').array as Float32Array, k * 3);
		nor.set(g.getAttribute('normal').array as Float32Array, k * 3);
		k += g.getAttribute('position').count;
	}
	const out = new THREE.BufferGeometry();
	out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
	new Set([...geos, ...parties]).forEach((g) => g.dispose());
	return out;
}

const boite = (l: number, h: number, p: number, x: number, y: number, z: number) =>
	new THREE.BoxGeometry(l, h, p).translate(x, y, z);

/** Roue complète (pneu, voile sombre, cinq branches, étrier), face extérieure vers +z, centrée à l'origine. */
function roue(): { gomme: THREE.BufferGeometry[]; voile: THREE.BufferGeometry[]; jante: THREE.BufferGeometry[]; rouge: THREE.BufferGeometry[] } {
	const r = ROUES.rayon;
	const l = ROUES.largeur / 2;
	// Pneu : profil tourné ouvert au centre (flanc, bande de roulement, flanc), 18 segments.
	const pneu = new THREE.LatheGeometry(
		[
			[0.235, -l + 0.01], [r - 0.03, -l], [r, -l + 0.04], [r, l - 0.04], [r - 0.03, l], [0.235, l - 0.01],
		].map(([a, b]) => new THREE.Vector2(a, b)),
		18,
	).rotateX(Math.PI / 2);
	const voile = new THREE.CircleGeometry(0.24, 18).translate(0, 0, l - 0.06);
	const branches: THREE.BufferGeometry[] = [];
	for (let k = 0; k < 5; k++) {
		const a = (k / 5) * Math.PI * 2;
		branches.push(boite(0.045, 0.2, 0.03, 0, 0.125, l - 0.02).rotateZ(a));
	}
	branches.push(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10).rotateX(Math.PI / 2).translate(0, 0, l - 0.015));
	const levre = new THREE.TorusGeometry(0.232, 0.012, 3, 18).translate(0, 0, l - 0.01);
	branches.push(levre);
	const etrier = boite(0.07, 0.16, 0.05, 0, 0, l - 0.045).translate(0, 0.16, 0).rotateZ(-0.7);
	return { gomme: [pneu], voile: [voile], jante: branches, rouge: [etrier] };
}

/** Texture d'ombre de contact : dégradé radial, aucune ombre temps réel. */
function textureOmbre(): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	const d = g.createRadialGradient(64, 64, 4, 64, 64, 64);
	d.addColorStop(0, 'rgba(0,0,0,0.85)');
	d.addColorStop(0.55, 'rgba(0,0,0,0.45)');
	d.addColorStop(1, 'rgba(0,0,0,0)');
	g.fillStyle = d;
	g.fillRect(0, 0, 128, 128);
	return new THREE.CanvasTexture(c);
}

export async function creerSceneAtelier(canvas: HTMLCanvasElement): Promise<SceneAtelier> {
	const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
	const renderer = new THREE.WebGLRenderer({
		canvas,
		antialias: dpr === 1,
		alpha: true,
		stencil: false,
		powerPreference: 'low-power',
	});
	renderer.setClearColor(0x000000, 0);
	renderer.outputColorSpace = THREE.SRGBColorSpace;

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(24, 1, 1, 60);
	const ciel = new THREE.HemisphereLight(0xf2f1ec, 0x26292d, 1.7);
	const cle = new THREE.DirectionalLight(0xffffff, 1.9);
	cle.position.set(-4, 7, 5);
	scene.add(ciel, cle);

	// ---------- Matières (Lambert, sans carte d'environnement) ----------
	const m = {
		caisse: new THREE.MeshLambertMaterial({ color: 0xe4e2db }),
		vitrage: new THREE.MeshLambertMaterial({ color: 0x23272c }),
		sombre: new THREE.MeshLambertMaterial({ color: 0x2c2f34 }),
		gomme: new THREE.MeshLambertMaterial({ color: 0x18191b, side: THREE.DoubleSide }),
		jante: new THREE.MeshLambertMaterial({ color: 0xb9bdc2 }),
		rouge: new THREE.MeshLambertMaterial({ color: 0xdc2b20 }),
		feu: new THREE.MeshBasicMaterial({ color: 0xf4f3ee }),
		pont: new THREE.MeshLambertMaterial({ color: 0x45494f }),
		sol: new THREE.MeshLambertMaterial({ color: 0x1d1f22 }),
		filet: new THREE.MeshBasicMaterial({ color: 0x4c5056 }),
		ombre: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false }),
	};
	const ombreTex = textureOmbre();
	m.ombre.alphaMap = ombreTex;

	// ---------- Voiture : une géométrie par matière ----------
	const pieces: Record<'caisse' | 'vitrage' | 'sombre' | 'gomme' | 'jante' | 'rouge' | 'feu', THREE.BufferGeometry[]> = {
		caisse: [extrusion(profilCaisse(), LARGEUR.caisse, 0.08), extrusion(profilPavillon(), LARGEUR.vitrage + 0.04, 0.035)],
		vitrage: [extrusion(profilVitrage(), LARGEUR.vitrage, 0.1)],
		sombre: [],
		gomme: [],
		jante: [],
		rouge: [],
		feu: [],
	};
	const zFlanc = LARGEUR.caisse;
	for (const cote of [1, -1]) {
		// Montant central couleur caisse, rétroviseur, bas de caisse et poignées sombres.
		pieces.caisse.push(boite(0.1, 0.5, 0.03, -0.18, 1.12, cote * (LARGEUR.vitrage + 0.005)));
		pieces.caisse.push(boite(0.16, 0.08, 0.16, 0.85, 0.93, cote * (zFlanc + 0.03)));
		pieces.sombre.push(boite(2.2, 0.07, 0.03, -0.02, 0.2, cote * (zFlanc + 0.005)));
		pieces.sombre.push(boite(0.12, 0.025, 0.02, 0.18, 0.76, cote * (zFlanc - 0.005)));
		pieces.sombre.push(boite(0.12, 0.025, 0.02, -0.72, 0.78, cote * (zFlanc - 0.005)));
		// Optiques : phares blanc cassé à l'avant, feux rouges à l'arrière.
		pieces.feu.push(boite(0.05, 0.08, 0.36, 2.26, 0.62, cote * 0.55));
		pieces.rouge.push(boite(0.05, 0.08, 0.34, -2.28, 0.78, cote * 0.6));
		// Roues : la même géométrie, retournée côté droit.
		for (const x of [ROUES.avant, ROUES.arriere]) {
			const w = roue();
			for (const [k, liste] of Object.entries(w) as [keyof typeof w, THREE.BufferGeometry[]][]) {
				for (const g of liste) {
					if (cote < 0) g.rotateY(Math.PI);
					g.translate(x, ROUES.rayon, cote * ROUES.voie);
					pieces[k === 'voile' ? 'sombre' : k].push(g);
				}
			}
		}
	}
	// Calandre et diffuseur.
	pieces.sombre.push(boite(0.05, 0.13, 0.9, 2.285, 0.42, 0));
	pieces.sombre.push(boite(0.05, 0.1, 1.3, -2.28, 0.3, 0));

	const voiture = new THREE.Group();
	for (const [k, geos] of Object.entries(pieces) as [keyof typeof pieces, THREE.BufferGeometry[]][]) {
		voiture.add(new THREE.Mesh(fusion(geos), m[k]));
	}

	// ---------- Pont ciseaux : un seul InstancedMesh de boîtes ----------
	// 0-1 : longerons sous les roues ; 2-5 : bras des ciseaux ; 6-7 : semelles au sol.
	const pont = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m.pont, 8);
	const aide = new THREE.Object3D();
	const SOL = 0.04;
	const LONGERON = 0.08;
	const BRAS = 2.3;
	const poserPont = (h: number) => {
		const haut = SOL + 0.06 + h; // dessus des longerons = dessous des roues
		let i = 0;
		const instance = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rz = 0) => {
			aide.position.set(x, y, z);
			aide.rotation.set(0, 0, rz);
			aide.scale.set(sx, sy, sz);
			aide.updateMatrix();
			pont.setMatrixAt(i++, aide.matrix);
		};
		const ecart = Math.max(0.001, haut - LONGERON - SOL - 0.03);
		const angle = Math.asin(Math.min(0.95, ecart / BRAS));
		const ymil = SOL + 0.015 + ecart / 2;
		for (const z of [ROUES.voie, -ROUES.voie]) {
			instance(0, haut - LONGERON / 2, z, 3.5, LONGERON, 0.32);
			instance(0, ymil, z + 0.06, BRAS, 0.05, 0.04, angle);
			instance(0, ymil, z - 0.06, BRAS, 0.05, 0.04, -angle);
		}
		for (const z of [ROUES.voie, -ROUES.voie]) instance(0, SOL + 0.015, z, 2.5, 0.03, 0.36);
		pont.instanceMatrix.needsUpdate = true;
	};

	// ---------- Plateau tournant, filets de repère, ombre de contact ----------
	// Rayon juste supérieur à la demi-diagonale de la voiture (2,40 m) : le cadrage reste serré.
	const RAYON = 2.6;
	const plateau = new THREE.Group();
	const sol = new THREE.Mesh(new THREE.CylinderGeometry(RAYON, RAYON, SOL, 40), m.sol);
	sol.position.y = SOL / 2;
	const graduations: THREE.BufferGeometry[] = [new THREE.RingGeometry(RAYON - 0.18, RAYON - 0.15, 48).rotateX(-Math.PI / 2)];
	for (let k = 0; k < 36; k++) {
		const long = k % 9 === 0 ? 0.22 : 0.1;
		graduations.push(new THREE.PlaneGeometry(0.025, long).rotateX(-Math.PI / 2).translate(0, 0, RAYON - 0.18 - long / 2).rotateY((k / 36) * Math.PI * 2));
	}
	const filets = new THREE.Mesh(fusion(graduations), m.filet);
	filets.position.y = SOL + 0.002;
	const ombre = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.6).rotateX(-Math.PI / 2), m.ombre);
	ombre.position.y = SOL + 0.004;
	plateau.add(sol, filets, ombre, pont, voiture);
	scene.add(plateau);

	// ---------- Repères ----------
	const ancres = POINTS.map((pt) => ({
		pos: new THREE.Vector3(...pt.pos),
		normale: new THREE.Vector3(...pt.normale).normalize(),
	}));
	const v = new THREE.Vector3();
	const n = new THREE.Vector3();
	const vers = new THREE.Vector3();

	let largeur = 1;
	let hauteur = 1;
	const redimensionner = () => {
		const r = canvas.getBoundingClientRect();
		largeur = Math.max(1, Math.round(r.width));
		hauteur = Math.max(1, Math.round(r.height));
		// Surface de dessin plafonnée à environ 1 Mpx, quelle que soit la taille de l'écran.
		const ratio = Math.min(dpr, Math.sqrt(1_000_000 / (largeur * hauteur)));
		renderer.setPixelRatio(ratio);
		renderer.setSize(largeur, hauteur, false);
		camera.aspect = largeur / hauteur;
		camera.updateProjectionMatrix();
	};

	const poser = (p: number): PointEcran[] => {
		const pose = poseA(p);
		plateau.rotation.y = pose.ry;
		voiture.position.y = SOL + 0.06 + pose.h;
		poserPont(pose.h);
		m.ombre.opacity = 0.8 * (1 - Math.min(1, pose.h / 0.9) * 0.55);

		// Cadrage : le plateau entier dans les 60 % gauches du canvas, quelle que soit sa forme (la légende
		// occupe toujours le tiers droit) ; sur un canvas haut, c'est la largeur qui fixe la distance.
		const demiH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
		const dist = Math.max(3.9 / demiH / 2, (2 * RAYON) / 0.6 / (2 * demiH * camera.aspect)) * pose.z;
		const decalage = dist * demiH * camera.aspect * 0.37;
		const viseY = 0.95;
		camera.position.set(decalage, viseY + dist * Math.sin(pose.el), dist * Math.cos(pose.el));
		camera.lookAt(decalage, viseY, 0);
		camera.updateMatrixWorld();
		plateau.updateMatrixWorld();
		renderer.render(scene, camera);

		return ancres.map((a) => {
			v.copy(a.pos).applyMatrix4(voiture.matrixWorld);
			n.copy(a.normale).transformDirection(voiture.matrixWorld);
			vers.copy(camera.position).sub(v);
			const face = n.dot(vers) > 0;
			v.project(camera);
			const x = ((v.x + 1) / 2) * largeur;
			const y = ((1 - v.y) / 2) * hauteur;
			return { x, y, face, visible: v.z < 1 && x > 0 && x < largeur && y > 0 && y < hauteur };
		});
	};

	redimensionner();
	poserPont(0);
	// Compilation des shaders hors du fil principal quand le navigateur le permet.
	await renderer.compileAsync(scene, camera);

	return {
		poser,
		redimensionner,
		detruire() {
			scene.traverse((o) => {
				const mesh = o as THREE.Mesh;
				if (mesh.geometry) mesh.geometry.dispose();
			});
			Object.values(m).forEach((mat) => mat.dispose());
			ombreTex.dispose();
			pont.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		},
	};
}
