/**
 * Chemin de base de la démo courante (« /demo-standard », « /demo-premium », « /demo-diamant »),
 * pour construire les liens et les adresses de retour des formulaires d'authentification.
 *
 * Ordre : chemin passé en prop, sinon préfixe de l'URL, sinon démo mémorisée au départ d'un
 * parcours OAuth ou d'une inscription (`oauth_demo_redirect`, `preferred_demo`), sinon Premium.
 * Commun aux formulaires de connexion, d'inscription et de mot de passe des trois démos.
 */
export function resolveBasePath(propBasePath?: string): string {
	if (propBasePath) return propBasePath;
	if (typeof window !== 'undefined') {
		const match = window.location.pathname.match(/^\/(demo-[^/]+)/);
		if (match) return `/${match[1]}`;
		const stored = sessionStorage.getItem('oauth_demo_redirect') || localStorage.getItem('preferred_demo');
		if (stored) return stored;
	}
	return '/demo-premium';
}
