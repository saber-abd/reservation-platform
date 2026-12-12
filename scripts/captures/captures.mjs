// Tour 3 : captures des démos pour la page commerciale (public/images/galerie et public/images/commercial).
// Écrit des PNG bruts (bureau 1440×900 ×1,5 = 2160×1350, mobile 390×844 ×2 = 780×1688) dans <sortie>/,
// à vérifier à l'œil avant l'encodage (encoder.mjs).
//   MSYS_NO_PATHCONV=1 node scripts/captures/captures.mjs <sortie> [nom1,nom2...]
// Espaces connectés : faux backend des tests (tests/support/supabase-mock.ts), enrichi ici pour Diamant
// (une année de rendez-vous, équipe, messages, un client banni) afin d'avoir des écrans réalistes.
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const REPO = fileURLToPath(new URL('../..', import.meta.url)).replace(/[\\/]$/, '');
const BASE = process.env.BASE_URL ?? 'http://localhost:4322';
const { chromium } = createRequire(REPO + '/package.json')('@playwright/test');
const { mockSupabase } = await import(pathToFileURL(REPO + '/tests/support/supabase-mock.ts').href);
const { DEMO_DIAMANT_CLIENTS } = await import(pathToFileURL(REPO + '/src/lib/diamantDemoData.ts').href);

const [out, filtre] = process.argv.slice(2);
const voulus = filtre ? new Set(filtre.split(',')) : null;

// Masques : barre d'outils de dev Astro, curseurs personnalisés des démos.
const CSS_MASQUES = 'astro-dev-toolbar{display:none!important}.dia-curseur,.pa-curseur,.st-cursor{display:none!important}';

/* ───────────── Données Diamant enrichies ───────────── */
function rng(seed) {
	return () => {
		seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function enrichirDiamant(db) {
	const pro = db.professionals[0];
	// La carte du salon telle qu'affichée sur le site public.
	const carte = [
		['Coupe femme', 'Coupe', 45, 45, 'Coupe personnalisée, shampoing et brushing inclus.'],
		['Coupe homme', 'Coupe', 30, 30, 'Coupe précise aux ciseaux et à la tondeuse, finition soignée.'],
		['Coloration', 'Couleur', 90, 75, 'Couleur choisie avec vous selon votre carnation, après un diagnostic de la base.'],
		['Balayage', 'Couleur', 120, 95, 'Technique de mèches pour un effet naturel et lumineux.'],
		['Soin capillaire', 'Soin', 30, 35, 'Soin profond réparateur pour cheveux abîmés ou secs.'],
		['Chignon événementiel', 'Coiffage', 60, 65, 'Chignon ou attache pour un mariage ou une soirée.'],
	];
	db.services = carte.map(([name, category, duration_minutes, price, description], i) => ({
		id: `service-000${i + 1}`, professional_id: pro.id, name, category, description, duration_minutes, price,
		is_active: true, is_deleted: false, image_url: null, created_at: '2026-01-05T09:00:00.000Z', tag_bd: 'diamant',
	}));

	// Un client banni, pour l'onglet de modération.
	const banni = db.clients.find((c) => c.id === 'client-0004');
	Object.assign(banni, { is_banned: true, ban: 'oui', ban_reason: 'Trois rendez-vous manqués sans prévenir', banned_at: new Date(Date.now() - 9 * 86400000).toISOString() });

	const pool = [
		...db.clients.filter((c) => !c.is_banned && c.id !== 'user-client-0001').map((c) => ({ id: c.id, full_name: c.full_name, email: c.email, phone: c.phone, avatar_url: null })),
		...DEMO_DIAMANT_CLIENTS.map((c) => ({ id: c.id, full_name: c.full_name, email: c.email, phone: c.phone, avatar_url: c.avatar_url })),
	];
	const rand = rng(20261212);
	const poids = [5, 4, 2, 1, 2, 1]; // Coupes plus fréquentes que les chignons
	const tirerService = () => {
		let r = rand() * poids.reduce((a, b) => a + b, 0);
		for (let i = 0; i < poids.length; i++) { r -= poids[i]; if (r < 0) return db.services[i]; }
		return db.services[0];
	};
	const rdvs = [];
	const maintenant = Date.now();
	for (let jour = -365; jour <= 12; jour++) {
		const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + jour);
		const js = d.getDay();
		if (js === 0 || js === 1) continue; // salon fermé dimanche et lundi
		const futur = jour > 0;
		const n = futur ? Math.floor(rand() * 4) : 2 + Math.floor(rand() * 4) + (js === 6 ? 1 : 0);
		let minutes = 9 * 60 + 30;
		for (let k = 0; k < n; k++) {
			const s = tirerService();
			minutes += [0, 15, 30, 45][Math.floor(rand() * 4)];
			if (minutes + s.duration_minutes > 19 * 60) break;
			const debut = new Date(d); debut.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
			const fin = new Date(debut.getTime() + s.duration_minutes * 60000);
			minutes += s.duration_minutes;
			const c = pool[Math.floor(rand() * pool.length)];
			let status;
			if (debut.getTime() < maintenant) status = rand() < 0.06 ? 'cancelled' : 'completed';
			else status = rand() < 0.3 ? 'pending' : 'confirmed';
			rdvs.push({
				id: `rdv-${String(rdvs.length + 1).padStart(4, '0')}`, professional_id: pro.id, service_id: s.id, availability_id: null,
				client_id: c.id, client_name: c.full_name, client_email: c.email, client_phone: c.phone,
				start_time: debut.toISOString(), end_time: fin.toISOString(), status,
				created_at: new Date(debut.getTime() - (2 + Math.floor(rand() * 10)) * 86400000).toISOString(), tag_bd: 'diamant',
				services: { name: s.name, duration_minutes: s.duration_minutes, price: s.price },
				clients: { id: c.id, full_name: c.full_name, phone: c.phone, avatar_url: c.avatar_url, created_at: '2026-01-10T09:00:00.000Z', tag_bd: 'diamant' },
			});
		}
	}
	// Camille Durand (compte client du faux backend) : une visite toutes les cinq semaines environ, comme une vraie cliente.
	const camille = db.clients.find((c) => c.id === 'user-client-0001');
	let derniere = -Infinity;
	for (const r of rdvs) {
		const t = new Date(r.start_time).getTime();
		if (t - derniere < 35 * 86400000 && t < maintenant) continue;
		if (t > maintenant && derniere > maintenant) continue;
		derniere = t;
		Object.assign(r, { client_id: camille.id, client_name: camille.full_name, client_email: camille.email, client_phone: camille.phone,
			clients: { ...r.clients, id: camille.id, full_name: camille.full_name, phone: camille.phone, avatar_url: null } });
	}
	db.appointments = rdvs;

	// Messagerie : quelques fils en plus, dont un non lu.
	const il = (jours, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() - jours); d.setHours(h, m, 0, 0); return d.toISOString(); };
	const msg = (id, client_id, sender, body, created_at, lu = true) => ({ id, professional_id: pro.id, client_id, sender, body, created_at, read_at: lu ? created_at : null, tag_bd: 'diamant' });
	db.messages = [
		msg('msg-0001', 'user-client-0001', 'client', 'Bonjour, est-il possible de décaler mon rendez-vous de mardi ?', il(1, 9, 12)),
		msg('msg-0002', 'user-client-0001', 'professional', 'Bonjour Camille, oui bien sûr. Mercredi à 14 h 30, cela vous convient ?', il(1, 9, 40)),
		msg('msg-0003', 'user-client-0001', 'client', 'Parfait, merci beaucoup !', il(1, 10, 5)),
		msg('msg-0004', 'demo-client-101', 'client', 'Bonjour, pour le balayage, faut-il venir avec les cheveux lavés ?', il(0, 8, 47), false),
		msg('msg-0005', 'demo-client-105', 'client', 'Merci pour la coupe de samedi, j’adore le résultat.', il(3, 18, 20)),
		msg('msg-0006', 'demo-client-105', 'professional', 'Merci Jade, à bientôt au salon !', il(3, 18, 55)),
	];

	// Équipe du salon.
	db.team_members = [
		{ id: 'membre-0001', name: 'Hélène Marchand', email: 'gerante@exemple.fr', role: 'admin', specialty: 'Gérante', status: 'active', created_at: '2026-01-05T09:00:00.000Z' },
		{ id: 'membre-0002', name: 'Thomas Leroy', email: 'thomas.leroy@exemple.fr', role: 'employee', specialty: 'Coloriste', status: 'active', created_at: '2026-02-01T09:00:00.000Z' },
		{ id: 'membre-0003', name: 'Inès Garnier', email: 'ines.garnier@exemple.fr', role: 'employee', specialty: 'Coiffeuse visagiste', status: 'active', created_at: '2026-04-14T09:00:00.000Z' },
		{ id: 'membre-0004', name: 'Compte démo', email: 'demo@exemple.fr', role: 'demo', specialty: 'Présentation', status: 'active', created_at: '2026-06-02T09:00:00.000Z' },
	];
}

/* ───────────── Plan des captures ───────────── */
// nom : nom de fichier final (sans taille) ; cible : 'galerie/<démo>' ou 'commercial'.
const pause = (ms) => (page) => page.waitForTimeout(ms);
const premierMoisPrecedent = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return d; };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const PLAN = [
	// Diamant, espace pro (faux backend, administratrice)
	{ nom: 'tableau-de-bord', cible: 'galerie/diamant', url: '/demo-diamant/dashboard/', demo: 'diamant', role: 'pro' },
	{ nom: 'plage-personnalisee', cible: 'galerie/diamant', url: '/demo-diamant/dashboard/statistiques', demo: 'diamant', role: 'pro',
		action: async (page) => {
			await page.getByRole('radio', { name: 'Personnalisé' }).or(page.getByRole('button', { name: 'Personnalisé' })).or(page.getByRole('tab', { name: 'Personnalisé' })).first().click();
			const fin = premierMoisPrecedent(0); fin.setDate(0); // dernier jour du mois précédent
			await page.getByLabel('Début de la période').fill(iso(premierMoisPrecedent(3)));
			await page.getByLabel('Fin de la période').fill(iso(fin));
			await page.evaluate(() => document.activeElement?.blur());
		} },
	{ nom: 'gestion-equipe', cible: 'galerie/diamant', url: '/demo-diamant/dashboard/droits', demo: 'diamant', role: 'pro' },
	{ nom: 'permissions', cible: 'galerie/diamant', url: '/demo-diamant/dashboard/droits', demo: 'diamant', role: 'pro',
		action: (page) => page.getByRole('tab', { name: /Permissions/ }).click() },
	{ nom: 'moderation-clients', cible: 'galerie/diamant', url: '/demo-diamant/dashboard/droits', demo: 'diamant', role: 'pro',
		action: (page) => page.getByRole('tab', { name: /Clients et modération/ }).click() },
	{ nom: 'messagerie', cible: 'galerie/diamant', url: '/demo-diamant/dashboard/messages', demo: 'diamant', role: 'pro',
		action: (page) => page.getByRole('button', { name: /Camille Durand/ }).first().click() },
	{ nom: 'recherche', cible: 'galerie/diamant', url: '/demo-diamant/dashboard/recherche', demo: 'diamant', role: 'pro',
		action: async (page) => {
			await page.getByPlaceholder(/Nom du client/).fill('Coupe');
			await page.getByRole('button', { name: 'Chercher' }).click();
		} },
	// Diamant, espace client
	{ nom: 'fidelite-client', cible: 'galerie/diamant', url: '/demo-diamant/espace-client/fidelite', demo: 'diamant', role: 'client' },
	// Diamant, site public
	{ nom: 'diamant-accueil', cible: 'commercial', aussi: ['galerie/diamant/site-vitrine'], url: '/demo-diamant/', attente: 4500 },
	{ nom: 'diamant-mobile', cible: 'commercial', url: '/demo-diamant/', mobile: true, attente: 4500 },

	// Premium : aperçu du tableau de bord (données fictives de src/lib/preview.ts, sans compte)
	{ nom: 'premium-tableau', cible: 'commercial', aussi: ['galerie/premium/rendez-vous'], url: '/demo-premium/apercu/dashboard/' },
	{ nom: 'premium-stats', cible: 'commercial', aussi: ['galerie/premium/statistiques'], url: '/demo-premium/apercu/dashboard/statistiques' },
	{ nom: 'clientele', cible: 'galerie/premium', url: '/demo-premium/apercu/dashboard/clients',
		action: (page) => page.locator('tbody tr').first().click() },
	// Premium, espace client (faux backend)
	{ nom: 'espace-client', cible: 'galerie/premium', url: '/demo-premium/espace-client/', demo: 'premium', role: 'client' },
	{ nom: 'fidelite', cible: 'galerie/premium', url: '/demo-premium/espace-client/fidelite', demo: 'premium', role: 'client' },
	// Premium, site public
	{ nom: 'premium-accueil', cible: 'commercial', aussi: ['galerie/premium/site-vitrine'], url: '/demo-premium/', attente: 4000 },
	{ nom: 'premium-mobile', cible: 'commercial', url: '/demo-premium/', mobile: true, attente: 4000 },

	// Standard, site public
	{ nom: 'standard-accueil', cible: 'commercial', aussi: ['galerie/standard/site-vitrine'], url: '/demo-standard/', attente: 4000 },
	{ nom: 'standard-services', cible: 'commercial', aussi: ['galerie/standard/services'], url: '/demo-standard/services' },
	{ nom: 'standard-reservation', cible: 'commercial', aussi: ['galerie/standard/reservation'], url: '/demo-standard/reservation' },
	{ nom: 'standard-apropos', cible: 'commercial', aussi: ['galerie/standard/a-propos'], url: '/demo-standard/a-propos' },
	{ nom: 'standard-contact', cible: 'commercial', aussi: ['galerie/standard/contact'], url: '/demo-standard/contact', attente: 4000 },
	{ nom: 'standard-mobile', cible: 'commercial', url: '/demo-standard/', mobile: true, attente: 4000 },
];

/* ───────────── Prise de vue ───────────── */
const browser = await chromium.launch({ args: ['--lang=fr-FR'] });
const contextes = {};
const contexte = async (mobile) => {
	if (contextes[mobile]) return contextes[mobile];
	const ctx = await browser.newContext({
		viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
		deviceScaleFactor: mobile ? 2 : 1.5, isMobile: mobile, hasTouch: mobile,
		locale: 'fr-FR', timezoneId: 'Europe/Paris',
	});
	// Bandeau cookies déjà répondu (refus de la mesure d'audience).
	await ctx.addInitScript(() => {
		try { localStorage.setItem('cookie_consent', JSON.stringify({ audience: false, date: new Date().toISOString() })); } catch {}
	});
	return (contextes[mobile] = ctx);
};

const plan = PLAN.filter((s) => !voulus || voulus.has(s.nom));
const manifeste = [];
for (const s of plan) {
	const page = await (await contexte(Boolean(s.mobile))).newPage();
	const erreurs = [];
	page.on('pageerror', (e) => erreurs.push(e.message));
	if (s.role) {
		const { db } = await mockSupabase(page, { demo: s.demo, role: s.role });
		if (s.demo === 'diamant') enrichirDiamant(db);
	}
	await page.goto(BASE + s.url, { waitUntil: 'load', timeout: 120000 });
	await page.addStyleTag({ content: CSS_MASQUES });
	await page.getByText(/chargement/i).first().waitFor({ state: 'hidden', timeout: 20000 }).catch(() => {});
	await page.waitForTimeout(s.attente ?? 2500);
	if (s.action) {
		await s.action(page);
		await page.getByText(/chargement/i).first().waitFor({ state: 'hidden', timeout: 20000 }).catch(() => {});
		await page.waitForTimeout(2500);
	}
	// Souris hors de la page : aucun survol parasite.
	await page.mouse.move(0, 0).catch(() => {});
	const fichier = `${out}/${s.nom}.png`;
	await page.screenshot({ path: fichier });
	const deb = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
	console.log(`${s.nom} ← ${s.url}${deb > 0 ? ` | débordement ${deb}px` : ''}${erreurs.length ? ` | erreurs : ${erreurs.join(' / ').slice(0, 300)}` : ''}`);
	manifeste.push({ nom: s.nom, cible: s.cible, aussi: s.aussi ?? [], mobile: Boolean(s.mobile) });
	await page.close();
}
await browser.close();
const { writeFileSync } = await import('node:fs');
writeFileSync(`${out}/manifeste.json`, JSON.stringify(manifeste, null, 1));
