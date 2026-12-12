// Encode les PNG bruts de captures.mjs en AVIF + WebP aux tailles attendues par les pages :
//   bureau (2160×1350) → -2160, -1600, -960 (+ -thumb 320×200 dans galerie/) ;
//   mobile (780×1688) → -780, -390.
// Mêmes réglages que scripts/optimize-image.mjs (AVIF q55, WebP q74).
//   node scripts/captures/encoder.mjs <dossier-png> [nom1,nom2...]
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const REPO = fileURLToPath(new URL('../..', import.meta.url)).replace(/[\\/]$/, '');
const sharp = createRequire(REPO + '/package.json')('sharp');
const IMAGES = REPO + '/public/images';

// nom du PNG → destinations (chemin sans taille, relatif à public/images).
const DEST = {
	'tableau-de-bord': ['galerie/diamant/tableau-de-bord'],
	'plage-personnalisee': ['galerie/diamant/plage-personnalisee'],
	'gestion-equipe': ['galerie/diamant/gestion-equipe'],
	'permissions': ['galerie/diamant/permissions'],
	'moderation-clients': ['galerie/diamant/moderation-clients'],
	'messagerie': ['galerie/diamant/messagerie'],
	'recherche': ['galerie/diamant/recherche'],
	'fidelite-client': ['galerie/diamant/fidelite-client'],
	'diamant-accueil': ['commercial/diamant-accueil', 'galerie/diamant/site-vitrine'],
	'diamant-mobile': ['commercial/diamant-mobile'],
	'premium-tableau': ['commercial/premium-tableau', 'galerie/premium/rendez-vous'],
	'premium-stats': ['commercial/premium-stats', 'galerie/premium/statistiques'],
	'clientele': ['galerie/premium/clientele'],
	'espace-client': ['galerie/premium/espace-client'],
	'fidelite': ['galerie/premium/fidelite'],
	'premium-accueil': ['commercial/premium-accueil', 'galerie/premium/site-vitrine'],
	'premium-mobile': ['commercial/premium-mobile'],
	'standard-accueil': ['commercial/standard-accueil', 'galerie/standard/site-vitrine'],
	'standard-services': ['commercial/standard-services', 'galerie/standard/services'],
	'standard-reservation': ['commercial/standard-reservation', 'galerie/standard/reservation'],
	'standard-apropos': ['commercial/standard-apropos', 'galerie/standard/a-propos'],
	'standard-contact': ['commercial/standard-contact', 'galerie/standard/contact'],
	'standard-mobile': ['commercial/standard-mobile'],
};

const [dir, filtre] = process.argv.slice(2);
const noms = filtre ? filtre.split(',') : Object.keys(DEST);

const ecrire = async (src, base, suffixe, resize) => {
	const img = sharp(src).resize(resize);
	const a = await img.clone().avif({ quality: 55 }).toFile(`${base}-${suffixe}.avif`);
	const w = await img.clone().webp({ quality: 74 }).toFile(`${base}-${suffixe}.webp`);
	return `${suffixe} ${a.width}×${a.height} (${Math.round(a.size / 1024)}/${Math.round(w.size / 1024)} Ko)`;
};

for (const nom of noms) {
	const src = join(dir, `${nom}.png`);
	const meta = await sharp(src).metadata();
	const mobile = meta.height > meta.width;
	const attendu = mobile ? [780, 1688] : [2160, 1350];
	if (meta.width !== attendu[0] || meta.height !== attendu[1]) throw new Error(`${nom} : ${meta.width}×${meta.height}, attendu ${attendu.join('×')}`);
	for (const dest of DEST[nom]) {
		const base = join(IMAGES, dest);
		const lignes = [];
		if (mobile) {
			for (const w of [780, 390]) lignes.push(await ecrire(src, base, w, { width: w }));
		} else {
			for (const w of [2160, 1600, 960]) lignes.push(await ecrire(src, base, w, { width: w }));
			if (dest.startsWith('galerie/')) lignes.push(await ecrire(src, base, 'thumb', { width: 320, height: 200, fit: 'cover', position: 'top' }));
		}
		console.log(`${dest} : ${lignes.join(', ')}`);
	}
}
