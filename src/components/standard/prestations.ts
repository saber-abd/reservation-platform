// Prestations affichées sur la vitrine Standard (accueil, carte des prix, formulaire de réservation).
// Chargées depuis Supabase côté serveur (prestations actives de l'atelier, table services, tag « standard »),
// donc celles créées ou modifiées dans le tableau de bord (page Prestations) ;
// si la base ne répond pas ou n'en contient aucune, repli sur itRepairConfig (src/config/site.ts).
// Même méthode que Premium et Diamant (src/components/<démo>/prestations.ts).
import { getPrimaryProfessional, getServices } from '@/lib/queries';
import { itRepairConfig } from '@/config/site';

/** Même forme que itRepairConfig.services : le rendu des cartes de prix et du formulaire ne change pas. */
export interface PrestationStandard {
	name: string;
	description: string;
	durationMinutes: number;
	/** 0 : « Sur devis ». */
	price: number;
}

function delai<T>(promesse: Promise<T>, ms: number): Promise<T> {
	return Promise.race([
		promesse,
		new Promise<T>((_, rejet) => setTimeout(() => rejet(new Error('délai dépassé')), ms)),
	]);
}

/** Prestations actives de la démo Standard ; repli statique si Supabase ne répond pas ou n'en contient aucune. */
export async function chargerPrestations(): Promise<PrestationStandard[]> {
	try {
		const services = await delai(
			(async () => {
				const pro = await getPrimaryProfessional('standard');
				return pro ? await getServices(pro.id, 'standard') : [];
			})(),
			2500,
		);
		if (services.length > 0) {
			return services.map((s) => ({
				name: s.name,
				description: s.description ?? '',
				durationMinutes: Number(s.duration_minutes) || 0,
				price: Number(s.price) || 0,
			}));
		}
	} catch {
		// Base injoignable : on affiche la liste de repli.
	}
	return itRepairConfig.services.map((s) => ({ ...s }));
}
