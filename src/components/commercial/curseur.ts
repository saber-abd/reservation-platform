// Curseur personnalisé de la page commerciale (navigateur uniquement, importé par le <script> du layout).
//
// Règles :
//  - actif seulement avec une souris (pointer: fine, hover: hover) et sans préférence de mouvement réduit ;
//  - le curseur natif n'est masqué que lorsque la classe html.curseur-actif est posée, au premier mouvement
//    de souris : sans JS, en cas d'erreur ou au doigt, le curseur normal reste ;
//  - le curseur natif revient dans les champs, les listes déroulantes, les zones éditables, les iframes et
//    les boîtes de dialogue (NATIF), ainsi que sur le texte courant (TEXTE) : le rond s'efface alors ;
//  - sur un lien ou un bouton, le rond grandit et devient un disque rose transparent cerclé d'un filet ;
//    sur un élément portant data-curseur (captures cliquables, vue 3D), il grandit davantage, toujours
//    transparent. Aucun texte dans le curseur : la valeur de data-curseur est ignorée.
//  - aucune boucle permanente : l'animation ne tourne que tant que le rond n'a pas rattrapé la souris.
// Les listes ci-dessous doivent rester accordées avec les règles du curseur de commercial.css.

const NATIF =
	'input:not([type="checkbox"], [type="radio"], [type="submit"], [type="button"], [type="reset"], [type="image"], [type="range"], [type="color"], [type="file"]), textarea, select, [contenteditable=""], [contenteditable="true"], iframe, dialog[open], [role="dialog"], [role="alertdialog"], .leaflet-container';
const INTERACTIF =
	'a[href], button:not(:disabled), summary, label, [role="button"], input, [data-curseur]';
const TEXTE = 'p, h1, h2, h3, h4, h5, h6, dd, dt, blockquote, figcaption, td, th';

export function initCurseur() {
	const mq = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
	let arret: (() => void) | null = null;
	const appliquer = () => {
		arret?.();
		arret = mq.matches ? demarrer() : null;
	};
	mq.addEventListener('change', appliquer);
	appliquer();
}

function demarrer(): () => void {
	const racine = document.documentElement;
	const rond = document.createElement('div');
	rond.className = 'curseur';
	rond.setAttribute('aria-hidden', 'true');
	document.body.append(rond);

	let x = -100;
	let y = -100;
	let cx = -100;
	let cy = -100;
	let frame = 0;
	let vu = false;

	const tick = () => {
		// Le rond rattrape la souris en quelques images, puis l'animation s'arrête.
		cx += (x - cx) * 0.32;
		cy += (y - cy) * 0.32;
		if (Math.abs(x - cx) < 0.15 && Math.abs(y - cy) < 0.15) {
			cx = x;
			cy = y;
			frame = 0;
		} else {
			frame = requestAnimationFrame(tick);
		}
		rond.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
	};

	let cibleCourante: Element | null = null;
	const etat = (cible: Element | null) => {
		if (cible === cibleCourante) return;
		cibleCourante = cible;
		const natif = !cible || !!cible.closest(NATIF);
		const interactif = natif ? null : (cible?.closest(INTERACTIF) ?? null);
		const grand = !!interactif?.closest('[data-curseur]');
		const texte = !natif && !interactif && !!cible?.closest(TEXTE);
		rond.classList.toggle('est-lien', !!interactif && !grand);
		rond.classList.toggle('est-grand', grand);
		rond.classList.toggle('est-cache', natif || texte);
	};

	const bouge = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse') return;
		x = e.clientX;
		y = e.clientY;
		if (!vu) {
			// Première position connue : on place le rond directement, sans glissement depuis le coin.
			vu = true;
			cx = x;
			cy = y;
			rond.classList.add('est-visible');
			racine.classList.add('curseur-actif');
		}
		etat(e.target as Element);
		if (!frame) frame = requestAnimationFrame(tick);
	};
	const sort = (e: PointerEvent) => {
		if (!e.relatedTarget) {
			rond.classList.remove('est-visible');
			vu = false;
		}
	};
	const appuie = () => rond.classList.add('est-appuye');
	const relache = () => rond.classList.remove('est-appuye');
	// Après un défilement, l'élément sous la souris a changé sans qu'elle bouge.
	let frameDefile = 0;
	const defile = () => {
		if (!vu || frameDefile) return;
		frameDefile = requestAnimationFrame(() => {
			frameDefile = 0;
			etat(document.elementFromPoint(x, y));
		});
	};

	window.addEventListener('pointermove', bouge, { passive: true });
	document.addEventListener('pointerout', sort);
	window.addEventListener('pointerdown', appuie);
	window.addEventListener('pointerup', relache);
	window.addEventListener('scroll', defile, { passive: true });

	return () => {
		window.removeEventListener('pointermove', bouge);
		document.removeEventListener('pointerout', sort);
		window.removeEventListener('pointerdown', appuie);
		window.removeEventListener('pointerup', relache);
		window.removeEventListener('scroll', defile);
		if (frame) cancelAnimationFrame(frame);
		if (frameDefile) cancelAnimationFrame(frameDefile);
		racine.classList.remove('curseur-actif');
		rond.remove();
	};
}
