// Fidélité du client (espace client Diamant, tour 2) : niveau, carte de passage à cases et solde
// de points dans un bloc blanc à filets ; privilèges en liste numérotée, état en texte coloré
// (plus d'icône dans un rond, de pastille « Disponible », de légende à pictogrammes ni de point
// médian). Même requête et même calcul des points que l'ancienne version
// (dashboard/DiamantClientFidelite).
import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { motion, useReducedMotion } from 'motion/react';
import { Chiffre, EASE, EnChargement, Squelette } from '@/components/diamant/dashboard/kit/primitives';
import { Statut } from './statut';

interface LoyaltyBadge {
	id: string;
	title: string;
	description: string;
	requiredPoints: number;
	requiredVisits?: number;
	tier: 'cristal' | 'argent' | 'or' | 'diamant';
}

const LOYALTY_BADGES: LoyaltyBadge[] = [
	{
		id: 'welcome',
		title: 'Réservation en ligne prioritaire',
		description: 'Les créneaux en ligne vous sont ouverts en priorité. Les rappels automatiques arrivent bientôt.',
		requiredPoints: 0,
		requiredVisits: 0,
		tier: 'cristal'
	},
	{
		id: 'first_visit',
		title: 'Diagnostic du cuir chevelu offert',
		description: 'Bilan du cuir chevelu et conseils offerts lors de votre venue.',
		requiredPoints: 50,
		requiredVisits: 1,
		tier: 'cristal'
	},
	{
		id: 'care_gift',
		title: 'Un soin profond offert',
		description: 'Un soin thermo-protecteur à la kératine offert avec votre prochaine prestation.',
		requiredPoints: 150,
		requiredVisits: 2,
		tier: 'argent'
	},
	{
		id: 'vip_discount',
		title: '−20 % sur les produits du salon',
		description: 'Remise permanente sur les shampoings, masques et sérums vendus au salon.',
		requiredPoints: 350,
		requiredVisits: 4,
		tier: 'or'
	},
	{
		id: 'birthday',
		title: 'Le mois de votre anniversaire',
		description: 'Un brushing ou un soin éclat offert pendant tout le mois de votre anniversaire.',
		requiredPoints: 500,
		requiredVisits: 5,
		tier: 'or'
	},
	{
		id: 'ambassador',
		title: 'Ventes privées et créneaux réservés',
		description: 'Les ventes privées en avant-première, des créneaux gardés pour vous et les invitations aux soirées du salon.',
		requiredPoints: 700,
		requiredVisits: 7,
		tier: 'diamant'
	}
];

export default function DiamantClientFidelite() {
	const [points, setPoints] = useState<number>(0);
	const [visitsCount, setVisitsCount] = useState<number>(0);
	const [memberSince, setMemberSince] = useState<string>('');
	const [loading, setLoading] = useState(true);
	const reduit = useReducedMotion();

	useEffect(() => {
		async function fetchLoyaltyData() {
			try {
				const { data: { session } } = await supabase.auth.getSession();
				if (!session?.user) {
					setLoading(false);
					return;
				}

				const user = session.user;

				// Date d'inscription
				const createdAt = user.created_at;
				if (createdAt) {
					const d = new Date(createdAt);
					setMemberSince(d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));
				}

				// Vrais rendez-vous dans la base de données
				const { data: apts, error } = await supabase
					.from('appointments')
					.select('id, start_time, status, services(name, price)')
					.eq('client_id', user.id);

				if (!error && apts) {
					const now = new Date();
					const pastApts = apts.filter((a: any) => a.status === 'completed' || new Date(a.start_time) < now);
					setVisitsCount(pastApts.length);

					// Calcul réel des points : 1€ = 1 pt (avec un forfait minimum de 50 pts par rdv passé)
					let earned = 0;
					for (const a of pastApts) {
						const price = a.services?.price;
						earned += typeof price === 'number' && price > 0 ? Math.floor(price) : 50;
					}
					setPoints(earned);
				}
			} catch (e) {
				console.error('Erreur chargement fidélité:', e);
			} finally {
				setLoading(false);
			}
		}

		fetchLoyaltyData();
	}, []);

	// Détermination du palier courant
	let currentTier = 'Cristal';
	let nextTier = 'Argent';
	let nextTierPoints = 150;

	if (points >= 700) {
		currentTier = 'Diamant';
		nextTier = 'Ambassadeur';
		nextTierPoints = 1000;
	} else if (points >= 350) {
		currentTier = 'Or';
		nextTier = 'Diamant';
		nextTierPoints = 700;
	} else if (points >= 150) {
		currentTier = 'Argent';
		nextTier = 'Or';
		nextTierPoints = 350;
	}

	const progressPercent = Math.min(100, Math.round((points / nextTierPoints) * 100));

	// Le solde roule jusqu'à sa valeur une fois les données chargées (NumberFlow).
	const [vus, setVus] = useState(0);
	useEffect(() => {
		if (loading) return;
		const id = window.requestAnimationFrame(() => setVus(points));
		return () => window.cancelAnimationFrame(id);
	}, [loading, points]);

	if (loading) {
		return (
			<EnChargement label="Chargement de vos privilèges..." className="space-y-6">
				<Squelette className="h-[280px] w-full" />
				<Squelette className="h-64 w-full" />
			</EnChargement>
		);
	}

	// Carte de passage : une case par visite, par carte de 10
	const TAMPONS = 10;
	const tamponsPleins = visitsCount === 0 ? 0 : ((visitsCount - 1) % TAMPONS) + 1;
	const paliers = [
		{ nom: 'Cristal', seuil: 0 },
		{ nom: 'Argent', seuil: 150 },
		{ nom: 'Or', seuil: 350 },
		{ nom: 'Diamant', seuil: 700 },
	];
	const debloques = LOYALTY_BADGES.filter(
		(b) => points >= b.requiredPoints || (b.requiredVisits !== undefined && visitsCount >= b.requiredVisits)
	).length;

	return (
		<div className="space-y-10">
			{/* Niveau, carte de passage et solde */}
			<motion.section
				initial={reduit ? false : { opacity: 0, y: 10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, ease: EASE }}
				className="dx-carte grid overflow-hidden lg:grid-cols-2"
				aria-label="Carte de fidélité"
			>
				<div className="p-5 sm:p-7">
					<p className="text-sm text-dx-gris">Votre niveau</p>
					<p className="mt-1 font-heading text-[clamp(2.25rem,4vw,3rem)] font-normal leading-none tracking-[-0.03em] text-dx-encre">
						{currentTier}
					</p>
					<p className="mt-3 text-sm text-dx-encre-2">
						{memberSince ? <>Membre depuis {memberSince}<br /></> : null}
						{visitsCount} prestation{visitsCount > 1 ? 's' : ''} réalisée{visitsCount > 1 ? 's' : ''}
					</p>

					{/* Carte de passage : dix cases, une par visite */}
					<div className="mt-7">
						<p className="mb-2.5 flex items-baseline justify-between text-sm">
							<span className="font-semibold text-dx-encre">Carte de passage</span>
							<span className="dx-tabulaire text-dx-gris">{tamponsPleins} sur {TAMPONS}</span>
						</p>
						<ol className="dx-c-tampons" aria-label={`${tamponsPleins} visites sur ${TAMPONS}`}>
							{Array.from({ length: TAMPONS }, (_, i) => {
								const plein = i < tamponsPleins;
								return (
									<motion.li
										key={i}
										data-plein={plein || undefined}
										initial={reduit || !plein ? false : { opacity: 0 }}
										animate={{ opacity: 1 }}
										transition={{ duration: 0.35, ease: EASE, delay: 0.25 + i * 0.07 }}
									>
										<span className="dx-tabulaire">{i + 1}</span>
									</motion.li>
								);
							})}
						</ol>
					</div>
				</div>

				{/* Solde et jauge vers le palier suivant */}
				<div className="flex flex-col border-t border-dx-filet bg-dx-papier p-5 sm:p-7 lg:border-l lg:border-t-0">
					<p className="text-sm text-dx-gris">Solde</p>
					<p className="mt-1 flex items-baseline gap-2">
						<Chiffre valeur={vus} className="text-[clamp(3rem,6vw,4.25rem)] text-dx-encre" />
						<span className="text-sm text-dx-gris">points</span>
					</p>

					<div className="mt-7">
						<div className="dx-c-jauge" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent} aria-label="Progression vers le palier suivant">
							<motion.div
								initial={reduit ? false : { width: 0 }}
								animate={{ width: `${progressPercent}%` }}
								transition={{ duration: 1, ease: EASE, delay: 0.2 }}
								style={reduit ? { width: `${progressPercent}%` } : undefined}
							/>
						</div>
						<ol className="mt-3 grid grid-cols-4 text-xs text-dx-gris">
							{paliers.map((p) => (
								<li key={p.nom} className={points >= p.seuil ? 'font-semibold text-dx-encre' : ''}>
									{p.nom}
									<span className="dx-tabulaire block font-normal text-dx-gris">{p.seuil}</span>
								</li>
							))}
						</ol>
					</div>

					<p className="mt-auto pt-7 text-sm text-dx-encre-2">
						{points >= nextTierPoints ? 'Palier atteint.' : (
							<>Encore <b className="dx-tabulaire font-semibold text-dx-encre">{nextTierPoints - points} points</b> pour le niveau {nextTier}.</>
						)}
					</p>
				</div>
			</motion.section>

			{/* Privilèges */}
			<section aria-labelledby="dx-privileges">
				<div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
					<h2 id="dx-privileges" className="dx-c-intitule">Privilèges</h2>
					<p className="dx-tabulaire text-sm text-dx-gris">{debloques} sur {LOYALTY_BADGES.length} débloqués</p>
				</div>

				<ol className="dx-carte dx-c-liste overflow-hidden">
					{LOYALTY_BADGES.map((badge, i) => {
						const isUnlocked = points >= badge.requiredPoints || (badge.requiredVisits !== undefined && visitsCount >= badge.requiredVisits);
						const remainingPoints = Math.max(0, badge.requiredPoints - points);

						return (
							<motion.li
								key={badge.id}
								initial={reduit ? false : { opacity: 0 }}
								animate={{ opacity: 1 }}
								transition={{ duration: 0.4, ease: EASE, delay: Math.min(i * 0.05, 0.3) }}
								className="grid grid-cols-[2rem_1fr] items-baseline gap-x-3 gap-y-2 px-4 py-4 sm:grid-cols-[2.5rem_1fr_10rem] sm:gap-x-5 sm:px-6"
							>
								<span className={`dx-tabulaire text-sm ${isUnlocked ? 'text-dx-encre' : 'text-dx-sable'}`}>{String(i + 1).padStart(2, '0')}</span>
								<div className="min-w-0">
									<h3 className={`font-semibold ${isUnlocked ? 'text-dx-encre' : 'text-dx-encre-2'}`}>{badge.title}</h3>
									<p className={`mt-0.5 text-sm leading-relaxed ${isUnlocked ? 'text-dx-encre-2' : 'text-dx-gris'}`}>{badge.description}</p>
								</div>
								<div className="col-start-2 sm:col-start-auto sm:text-right">
									{isUnlocked ? (
										<Statut ton="ok">Disponible</Statut>
									) : (
										<Statut ton="neutre">
											Dès {badge.requiredPoints} points, encore {remainingPoints}
										</Statut>
									)}
								</div>
							</motion.li>
						);
					})}
				</ol>
			</section>
		</div>
	);
}
