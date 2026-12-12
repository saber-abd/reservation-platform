import { getDemoTag } from './queries';

/**
 * Repli neutre : carré uni, sans photo ni requête réseau.
 * C'est une URL `data:` (et non un chemin `/…`) : les appelants qui
 * n'acceptent que des images locales peuvent l'écarter.
 */
export const NEUTRAL_SERVICE_IMAGE =
	'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 40 40%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%23e7e5e4%22/%3E%3C/svg%3E';

/** Photos de prestations de coiffure : uniquement pour la démo Diamant (salon de coiffure). */
function coiffureImage(name: string): string | null {
	if (name.includes('femme')) return '/images/prestations/coupe_femme.jpg';
	if (name.includes('homme')) return '/images/prestations/coupe_homme.jpg';
	if (name.includes('enfant')) return '/images/prestations/coupe_enfant.jpg';
	if (name.includes('coloration')) return '/images/prestations/coloration_complete.jpg';
	if (name.includes('balayage') || name.includes('mèche') || name.includes('meche')) return '/images/prestations/balayage_meches.jpg';
	if (name.includes('brushing')) return '/images/prestations/brushing.jpg';
	if (name.includes('lissage')) return '/images/prestations/lissage_bresilien.jpg';
	if (name.includes('permanente')) return '/images/prestations/permanente.jpg';
	if (name.includes('soin')) return '/images/prestations/soin_capillaire.jpg';
	if (name.includes('chignon')) return '/images/prestations/chignon_coiffe.jpg';
	return null;
}

/**
 * Image de repli d'une prestation sans photo.
 * Diamant : photo de coiffure correspondant au nom quand il y en a une.
 * Sinon (autres démos, ou nom sans correspondance) : carré neutre.
 * La démo est déduite de l'URL quand elle n'est pas fournie.
 */
export function getServiceImageFallback(serviceName: string, demo: string = getDemoTag()): string {
	if (demo === 'diamant') {
		const image = coiffureImage(serviceName.toLowerCase());
		if (image) return image;
	}
	return NEUTRAL_SERVICE_IMAGE;
}
