// Objet 3D de la section « Trois formules » de l'accueil : un écran et un téléphone construits en
// géométrie simple (aucun fichier 3D), dont les écrans affichent les vraies captures des démos.
// Au fil du défilement, chaque appareil fait un demi-tour sur lui-même et montre au dos la capture
// de la formule suivante (Standard, puis Premium, puis Diamant).
//
// Navigateur uniquement. Ce module est importé dynamiquement par le script de l'accueil, seulement sur
// bureau (≥ 992 px), avec une souris et sans mouvement réduit, à l'approche de la section ; three est
// lui-même importé dynamiquement ici. Sinon, les captures fixes de la page restent affichées.
//
// Performances : un seul canvas, densité de pixels plafonnée à 1,5, rendu seulement quand l'état
// change (défilement, pointeur, taille), rien hors écran, ressources libérées par detruire().

import type * as TroisTypes from 'three';

export interface Etat3D {
	/** Position de l'écran dans la suite des formules (0 = Standard, 1 = Premium, 2 = Diamant), continue. */
	ecran: number;
	/** Même chose pour le téléphone (légèrement décalé). */
	tel: number;
}

export interface Captures3D {
	/** Capture d'ordinateur 16:10 (URL WebP). */
	ecran: string;
	/** Capture de téléphone 390 × 844 (URL WebP). */
	tel: string;
}

export interface Scene3D {
	/** À appeler quand l'état a changé : demande une image (au plus une par frame). */
	maj(): void;
	detruire(): void;
}

interface Options {
	conteneur: HTMLElement;
	captures: Captures3D[];
	etat: Etat3D;
	/** Appelé si le contexte WebGL est perdu : la page revient aux captures fixes. */
	surPerte?: () => void;
}

// Proportions (unités de la scène).
const ECRAN = { l: 3.2, h: 2.0, bord: 0.09, prof: 0.09, rayon: 0.13, rayonEcran: 0.05 };
const TEL = { l: 0.8, h: 0.8 * (844 / 390), bord: 0.055, prof: 0.085, rayon: 0.15, rayonEcran: 0.11 };
const POSE = {
	ecranY: -0.34, // trois quarts, tourné vers la droite
	telY: 0.4,
	telPos: [1.62, -0.6, 0.55] as const,
	inclinaison: 0.05,
	cible: [0.2, -0.12, 0] as const,
	// Encombrement à faire tenir dans le cadre (largeur, hauteur), marges comprises.
	l: 4.5,
	h: 3.05,
};

export async function creerScene3D({ conteneur, captures, etat, surPerte }: Options): Promise<Scene3D> {
	const THREE = await import('three');
	const n = captures.length;

	const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
	renderer.setClearColor(0x000000, 0);
	const canvas = renderer.domElement;

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

	scene.add(new THREE.AmbientLight(0xffffff, 1.6));
	const lumiere = new THREE.DirectionalLight(0xffffff, 2.6);
	lumiere.position.set(2.5, 3.5, 5);
	scene.add(lumiere);
	const contre = new THREE.DirectionalLight(0xffffff, 1.2);
	contre.position.set(-4, 1, -3);
	scene.add(contre);

	// ---------- Ressources (toutes listées pour être libérées) ----------
	const geometries: TroisTypes.BufferGeometry[] = [];
	const materiaux: TroisTypes.Material[] = [];
	const textures: TroisTypes.Texture[] = [];

	const chargeur = new THREE.TextureLoader();
	const anisotropie = Math.min(4, renderer.capabilities.getMaxAnisotropy());
	const charger = async (url: string) => {
		const t = await chargeur.loadAsync(url);
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = anisotropie;
		textures.push(t);
		return t;
	};
	// Toutes les captures avant le premier rendu : pas d'écran vide pendant le défilement.
	const [texEcrans, texTels] = await Promise.all([
		Promise.all(captures.map((c) => charger(c.ecran))),
		Promise.all(captures.map((c) => charger(c.tel))),
	]);

	const rectArrondi = (l: number, h: number, r: number) => {
		const s = new THREE.Shape();
		const x = -l / 2;
		const y = -h / 2;
		s.moveTo(x + r, y);
		s.lineTo(x + l - r, y);
		s.quadraticCurveTo(x + l, y, x + l, y + r);
		s.lineTo(x + l, y + h - r);
		s.quadraticCurveTo(x + l, y + h, x + l - r, y + h);
		s.lineTo(x + r, y + h);
		s.quadraticCurveTo(x, y + h, x, y + h - r);
		s.lineTo(x, y + r);
		s.quadraticCurveTo(x, y, x + r, y);
		return s;
	};

	/** Coque arrondie (extrusion biseautée), centrée sur l'origine. */
	const coque = (l: number, h: number, prof: number, r: number) => {
		const biseau = Math.min(0.025, prof / 3);
		const g = new THREE.ExtrudeGeometry(rectArrondi(l - 2 * biseau, h - 2 * biseau, Math.max(0.01, r - biseau)), {
			depth: prof - 2 * biseau,
			bevelEnabled: true,
			bevelThickness: biseau,
			bevelSize: biseau,
			bevelSegments: 3,
			curveSegments: 10,
		});
		g.center();
		geometries.push(g);
		return g;
	};

	/** Surface d'écran aux coins arrondis, coordonnées de texture ramenées à 0..1. */
	const dalle = (l: number, h: number, r: number) => {
		const g = new THREE.ShapeGeometry(rectArrondi(l, h, r), 10);
		const pos = g.attributes.position;
		const uv = g.attributes.uv;
		for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + l / 2) / l, (pos.getY(i) + h / 2) / h);
		uv.needsUpdate = true;
		geometries.push(g);
		return g;
	};

	const matCoque = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.42, metalness: 0.15 });
	materiaux.push(matCoque);

	/** Appareil à deux faces : une capture devant, une au dos. */
	const appareil = (dim: typeof ECRAN) => {
		const groupe = new THREE.Group();
		groupe.add(new THREE.Mesh(coque(dim.l + 2 * dim.bord, dim.h + 2 * dim.bord, dim.prof, dim.rayon), matCoque));
		const g = dalle(dim.l, dim.h, dim.rayonEcran);
		const avant = new THREE.MeshBasicMaterial({ toneMapped: false });
		const arriere = new THREE.MeshBasicMaterial({ toneMapped: false });
		materiaux.push(avant, arriere);
		const faceAvant = new THREE.Mesh(g, avant);
		faceAvant.position.z = dim.prof / 2 + 0.002;
		const faceArriere = new THREE.Mesh(g, arriere);
		faceArriere.position.z = -dim.prof / 2 - 0.002;
		faceArriere.rotation.y = Math.PI;
		groupe.add(faceAvant, faceArriere);
		return { groupe, avant, arriere };
	};

	const ecran = appareil(ECRAN);
	const tel = appareil(TEL);
	tel.groupe.position.set(...POSE.telPos);

	// Ombre portée douce sous les appareils (dégradé radial dessiné une fois).
	const ombreCanvas = document.createElement('canvas');
	ombreCanvas.width = ombreCanvas.height = 128;
	const ctx = ombreCanvas.getContext('2d')!;
	const degrade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
	degrade.addColorStop(0, 'rgba(28,25,23,0.32)');
	degrade.addColorStop(1, 'rgba(28,25,23,0)');
	ctx.fillStyle = degrade;
	ctx.fillRect(0, 0, 128, 128);
	const texOmbre = new THREE.CanvasTexture(ombreCanvas);
	textures.push(texOmbre);
	const matOmbre = new THREE.MeshBasicMaterial({ map: texOmbre, transparent: true, depthWrite: false });
	materiaux.push(matOmbre);
	const gOmbre = new THREE.PlaneGeometry(1, 1);
	geometries.push(gOmbre);
	const ombre = new THREE.Mesh(gOmbre, matOmbre);
	ombre.rotation.x = -Math.PI / 2;
	ombre.position.set(0.15, -1.42, 0.2);

	const monde = new THREE.Group();
	monde.add(ecran.groupe, tel.groupe, ombre);
	scene.add(monde);

	// ---------- Cadrage ----------
	const cible = new THREE.Vector3(...POSE.cible);
	const cadrer = () => {
		const l = conteneur.clientWidth || 1;
		const h = conteneur.clientHeight || 1;
		renderer.setSize(l, h, false);
		camera.aspect = l / h;
		const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
		const distance = Math.max(POSE.h / (2 * t), POSE.l / (2 * t * camera.aspect));
		camera.position.set(cible.x, cible.y + 0.25, distance);
		camera.lookAt(cible);
		camera.updateProjectionMatrix();
	};

	// ---------- État -> scène ----------
	const borne = (i: number) => Math.max(0, Math.min(n - 1, i));
	/** Face avant : formule paire la plus proche ; dos : formule impaire en cours (0 | 1, puis 2 | 1...). */
	const faces = (v: number) => ({ avant: borne(2 * Math.round(v / 2)), arriere: borne(2 * Math.floor(v / 2) + 1) });

	let px = 0;
	let py = 0;
	let tx = 0;
	let ty = 0;
	const appliquer = () => {
		const e = faces(etat.ecran);
		ecran.avant.map = texEcrans[e.avant];
		ecran.arriere.map = texEcrans[e.arriere];
		const t = faces(etat.tel);
		tel.avant.map = texTels[t.avant];
		tel.arriere.map = texTels[t.arriere];
		// Changer de texture ne demande pas de recompiler le matériau (needsUpdate inutile : map toujours présente).
		const angle = POSE.ecranY + etat.ecran * Math.PI;
		ecran.groupe.rotation.set(POSE.inclinaison, angle, 0);
		// Le téléphone bascule aussi un peu vers l'avant pendant son demi-tour.
		const demi = Math.sin((etat.tel % 1) * Math.PI);
		tel.groupe.rotation.set(POSE.inclinaison + 0.12 * demi, POSE.telY + etat.tel * Math.PI, -0.04 * demi);
		tel.groupe.position.y = POSE.telPos[1] + 0.12 * demi;
		// L'ombre s'affine quand l'écran est vu par la tranche.
		ombre.scale.set(3.4 * (0.45 + 0.55 * Math.abs(Math.cos(angle))), 0.9, 1);
		monde.rotation.set(py * 0.06, px * 0.12, 0);
	};

	// ---------- Rendu à la demande ----------
	let visible = true;
	let frame = 0;
	const rendre = () => {
		frame = 0;
		if (!visible) return;
		// Le pointeur est lissé : quelques images de plus tant que l'inclinaison n'a pas rattrapé la souris.
		px += (tx - px) * 0.18;
		py += (ty - py) * 0.18;
		appliquer();
		renderer.render(scene, camera);
		if (Math.abs(tx - px) > 0.002 || Math.abs(ty - py) > 0.002) frame = requestAnimationFrame(rendre);
	};
	const maj = () => {
		if (!frame && visible) frame = requestAnimationFrame(rendre);
	};

	const surPointeur = (e: PointerEvent) => {
		const r = conteneur.getBoundingClientRect();
		tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
		ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
		maj();
	};
	const surSortie = () => {
		tx = 0;
		ty = 0;
		maj();
	};
	conteneur.addEventListener('pointermove', surPointeur, { passive: true });
	conteneur.addEventListener('pointerleave', surSortie);

	const redim = new ResizeObserver(() => {
		cadrer();
		maj();
	});
	redim.observe(conteneur);
	const vue = new IntersectionObserver((entrees) => {
		visible = entrees.some((e) => e.isIntersecting);
		if (visible) maj();
	});
	vue.observe(conteneur);

	const perte = (e: Event) => {
		e.preventDefault();
		surPerte?.();
	};
	canvas.addEventListener('webglcontextlost', perte);

	conteneur.append(canvas);
	cadrer();
	appliquer();
	renderer.render(scene, camera);

	return {
		maj,
		detruire() {
			if (frame) cancelAnimationFrame(frame);
			redim.disconnect();
			vue.disconnect();
			conteneur.removeEventListener('pointermove', surPointeur);
			conteneur.removeEventListener('pointerleave', surSortie);
			canvas.removeEventListener('webglcontextlost', perte);
			geometries.forEach((g) => g.dispose());
			materiaux.forEach((m) => m.dispose());
			textures.forEach((t) => t.dispose());
			renderer.dispose();
			canvas.remove();
		},
	};
}
