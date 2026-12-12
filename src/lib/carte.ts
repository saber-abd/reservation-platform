/**
 * Cartes de localisation Leaflet + OpenStreetMap (gratuit, sans clé API), logique commune aux
 * composants `<Démo>Map.astro`. Chaque démo garde son conteneur (classes, cadre) et passe ici
 * les couleurs de son marqueur.
 *
 * Le conteneur porte la classe `leaflet-mount` et les attributs `data-lat`, `data-lng`,
 * `data-label`, `data-zoom`. Leaflet (~150 Ko) n'est téléchargé que lorsque la carte approche
 * de l'écran.
 */
export interface CouleursMarqueur {
	/** Couleur du contour du marqueur. */
	color: string;
	/** Couleur de remplissage du marqueur. */
	fillColor: string;
}

async function initMap(el: HTMLElement, couleurs: CouleursMarqueur) {
	if (el.dataset.leafletReady === 'true') return;
	el.dataset.leafletReady = 'true';

	const [{ default: L }] = await Promise.all([
		import('leaflet'),
		import('leaflet/dist/leaflet.css'),
	]);

	const lat = parseFloat(el.dataset.lat ?? '0');
	const lng = parseFloat(el.dataset.lng ?? '0');
	const zoom = parseInt(el.dataset.zoom ?? '15', 10);

	const map = L.map(el).setView([lat, lng], zoom);

	L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
		attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
		maxZoom: 19,
	}).addTo(map);

	const marker = L.circleMarker([lat, lng], {
		radius: 10,
		color: couleurs.color,
		weight: 3,
		fillColor: couleurs.fillColor,
		fillOpacity: 1,
	}).addTo(map);

	if (el.dataset.label) marker.bindPopup(el.dataset.label);
}

function observeMaps(couleurs: CouleursMarqueur) {
	const mounts = document.querySelectorAll<HTMLElement>('.leaflet-mount');
	if (!('IntersectionObserver' in window)) {
		mounts.forEach((el) => initMap(el, couleurs));
		return;
	}
	const observer = new IntersectionObserver(
		(entries) => {
			entries.forEach((entry) => {
				if (!entry.isIntersecting) return;
				observer.unobserve(entry.target);
				initMap(entry.target as HTMLElement, couleurs);
			});
		},
		{ rootMargin: '200px' },
	);
	mounts.forEach((el) => observer.observe(el));
}

/** Monte les cartes `.leaflet-mount` de la page, avec un marqueur aux couleurs données. */
export function initCartes(couleurs: CouleursMarqueur) {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', () => observeMaps(couleurs));
	} else {
		observeMaps(couleurs);
	}
}
