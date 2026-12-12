// Catégories des prestations du salon de coiffure (démo Diamant).
// La colonne `category` est un texte libre en base : une ancienne valeur absente de cette liste
// (« Hommes », « Enfants », reprises de l'ancien formulaire) reste affichée telle quelle et reste
// sélectionnable quand on modifie la prestation ; elle n'est jamais effacée sans action de l'utilisateur.
// Une prestation sans catégorie enregistrée reçoit une catégorie déduite de son nom (affichage et
// valeur proposée dans le formulaire), enregistrée seulement si l'on valide la modification.

export const CATEGORIES = ['Coupe', 'Couleur', 'Soin', 'Coiffage', 'Lissage et permanente', 'Barbe', 'Autre'] as const;

export const CATEGORIE_PAR_DEFAUT = 'Coupe';

/** Catégorie la plus probable d'après le nom de la prestation (même logique que le choix des photos du site). */
export function categorieDepuisNom(nom: string | null | undefined): string {
	const n = (nom || '').toLowerCase();
	if (/balayage|mèche|meche|coloration|couleur|ombré|ombre|patine|gloss|décoloration|decoloration/.test(n)) return 'Couleur';
	if (/coupe|dégradé|degrade|mullet|frange|tondeuse/.test(n)) return 'Coupe';
	if (/soin|masque|kératine|keratine|shampoing/.test(n)) return 'Soin';
	if (/lissage|permanente|frisage|ondulation|défrisage|defrisage/.test(n)) return 'Lissage et permanente';
	if (/chignon|brushing|mise en plis|attache|coiffage|cérémonie|ceremonie|mariage|tresse/.test(n)) return 'Coiffage';
	if (/barbe|rasage/.test(n)) return 'Barbe';
	return 'Autre';
}

/** Catégorie à afficher ou à proposer : la valeur enregistrée, sinon celle déduite du nom. */
export function libelleCategorie(categorie: string | null | undefined, nom?: string | null): string {
	return categorie?.trim() || categorieDepuisNom(nom);
}

/** La valeur fait-elle partie de la liste du salon ? */
export function estCategorieConnue(categorie: string): boolean {
	return (CATEGORIES as readonly string[]).includes(categorie);
}

/** Options du menu : la liste du salon, plus les valeurs données si elles n'en font pas partie (en tête). */
export function optionsCategorie(...valeurs: (string | null | undefined)[]): string[] {
	const liste: string[] = [...CATEGORIES];
	const anciennes: string[] = [];
	for (const v of valeurs) {
		const valeur = v?.trim();
		if (valeur && !liste.includes(valeur) && !anciennes.includes(valeur)) anciennes.push(valeur);
	}
	return [...anciennes, ...liste];
}
