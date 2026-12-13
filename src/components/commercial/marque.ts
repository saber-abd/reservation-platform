// Nom de l'entreprise, repris partout sur la page commerciale (en-tête, pied de page, titres,
// balises meta, pages légales). Changer ici suffit.

export const marque = {
	/** Nom commercial, affiché aussi comme logo provisoire (mot seul, sans pictogramme). */
	nom: 'AG2I',
	/** Développement du sigle, donné une fois là où c'est utile (pied de page, « Notre histoire »). */
	developpe: 'Accompagnement, Gestion, Informatique et Infrastructure',
	/** Domaine affiché dans les barres d'adresse dessinées autour des captures des démos.
	 *  Vide tant que le domaine définitif n'est pas choisi : seul le chemin s'affiche. */
	domaine: '',
};

/** Titre d'onglet : « Contact | AG2I ». */
export const titrePage = (titre: string) => `${titre} | ${marque.nom}`;

/** Texte de la barre d'adresse d'une capture : « demo-premium/dashboard » (précédé du domaine s'il existe). */
export const adresseDemo = (chemin: string) => (marque.domaine ? `${marque.domaine}/${chemin}` : chemin);
