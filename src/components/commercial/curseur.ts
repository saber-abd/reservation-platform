// Curseur personnalisé de la page commerciale (navigateur uniquement, importé par le <script> du layout).
//
// Règles :
//  - actif seulement avec une souris (pointer: fine, hover: hover) et sans préférence de mouvement réduit ;
//  - le curseur natif n'est masqué que lorsque la classe html.curseur-actif est posée, donc après que
//    ce script a tourné : sans JS ou en cas d'erreur, le curseur normal reste ;
//  - le curseur natif reste sur le texte (titres, paragraphes) et les champs de formulaire : le rond
//    s'efface alors pour laisser la barre de saisie ;
//  - sur un lien ou un bouton, le rond grandit ; sur un élément portant data-curseur="Mot", il affiche
//    ce mot (captures cliquables : « Voir »).
//  - aucune boucle permanente : l'animation ne tourne que tant que le rond n'a pas rattrapé la souris.

const INTERACTIF =
	'a[href], button:not(:disabled), summary, label, select, [role="button"], input[type="checkbox"], input[type="radio"], input[type="submit"], [data-curseur]';
const TEXTE = 'p, h1, h2, h3, h4, h5, h6, dd, dt, blockquote, figcaption, td, th, input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]), textarea, [contenteditable]';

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
	const mot = document.createElement('span');
	mot.className = 'curseur-mot';
	rond.append(mot);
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
		const interactif = cible?.closest(INTERACTIF) ?? null;
		const motCible = interactif?.closest<HTMLElement>('[data-curseur]')?.dataset.curseur ?? '';
		const texte = !interactif && !!cible?.closest(TEXTE);
		const dialogue = !!cible?.closest('dialog[open]');
		rond.classList.toggle('est-lien', !!interactif && !motCible);
		rond.classList.toggle('est-mot', !!motCible);
		rond.classList.toggle('est-cache', texte || dialogue);
		if (motCible) mot.textContent = motCible;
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
	racine.classList.add('curseur-actif');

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
