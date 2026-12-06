// Historique des rendez-vous (espace client Diamant, tour 2) : chiffres sur une ligne à filets,
// puis une liste à filets par année (date en colonne, prix aligné à droite, statut en texte).
// Plus de frise à points, de pastille « Effectué », d'étoiles ni de point médian.
// Mêmes données, même requête, mêmes filtres et même reçu que l'ancienne version
// (dashboard/DiamantClientHistory).
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Search, Download } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Chiffre, EASE, EnChargement, EtatVide, Fenetre, Segments, Squelette } from '@/components/diamant/dashboard/kit/primitives';
import { confirmer } from '@/components/diamant/dashboard/kit/notifier';
import { Statut } from './statut';

interface PastAppointment {
	id: string;
	serviceName: string;
	stylistName: string;
	date: string;
	time: string;
	rawDate: string;
	duration: string;
	price: number;
	status: 'completed' | 'cancelled';
	rating?: number;
	notes?: string;
	pointsEarned: number;
	receiptNumber: string;
}

const DEMO_PAST_APPOINTMENTS: PastAppointment[] = [
	{
		id: 'past-1',
		serviceName: 'Balayage Signature & Gloss Diamant',
		stylistName: 'Sarah Delorme',
		date: 'Vendredi 16 Janvier 2026',
		time: '14:30',
		rawDate: '2026-01-16T14:30:00Z',
		duration: '2h 30min',
		price: 185,
		status: 'completed',
		rating: 5,
		notes: 'Éclaircissement naturel fondu avec soin thermo-protecteur à la kératine pure.',
		pointsEarned: 185,
		receiptNumber: 'REC-2026-0042'
	},
	{
		id: 'past-2',
		serviceName: 'Coupe Couture & Brushing Haute Coiffure',
		stylistName: 'Thomas Mercier',
		date: 'Samedi 29 Novembre 2025',
		time: '11:00',
		rawDate: '2025-11-29T11:00:00Z',
		duration: '1h 15min',
		price: 95,
		status: 'completed',
		rating: 5,
		notes: 'Coupe dégradée texturisée et brushing souple wavy longue durée.',
		pointsEarned: 95,
		receiptNumber: 'REC-2025-0891'
	},
	{
		id: 'past-3',
		serviceName: 'Rituel Tokio Inkarami & Massage Crânien',
		stylistName: 'Julie Bertrand',
		date: 'Mardi 14 Octobre 2025',
		time: '16:00',
		rawDate: '2025-10-14T16:00:00Z',
		duration: '1h 45min',
		price: 140,
		status: 'completed',
		rating: 5,
		notes: 'Traitement multi-étapes régénérant les liaisons cellulaires du cheveu.',
		pointsEarned: 140,
		receiptNumber: 'REC-2025-0724'
	},
	{
		id: 'past-4',
		serviceName: 'Soin Renaissance Cheveux d\'Exception',
		stylistName: 'Sarah Delorme',
		date: 'Vendredi 22 Août 2025',
		time: '10:30',
		rawDate: '2025-08-22T10:30:00Z',
		duration: '1h 30min',
		price: 120,
		status: 'completed',
		rating: 5,
		notes: 'Bain aux extraits de camélia précieux et nutrition intense des pointes.',
		pointsEarned: 120,
		receiptNumber: 'REC-2025-0553'
	}
];

export default function DiamantClientHistory({ salon = 'Le salon' }: { salon?: string }) {
	const [appointments, setAppointments] = useState<PastAppointment[]>([]);
	const [loading, setLoading] = useState(true);
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedPeriod, setSelectedPeriod] = useState<'all' | '3months' | '2025'>('all');
	const [selectedReceipt, setSelectedReceipt] = useState<PastAppointment | null>(null);
	const [toast, setToast] = useState<string | null>(null);

	// Notification : sonner (îlot DiamantToaster du layout)
	function showToast(msg: string) {
		confirmer(msg);
	}
	const reduit = useReducedMotion();

	useEffect(() => {
		async function fetchClientPastAppointments() {
			try {
				const { data: { session } } = await supabase.auth.getSession();
				if (!session?.user) {
					setLoading(false);
					return;
				}

				const { data, error } = await supabase
					.from('appointments')
					.select('*, services(name, duration_minutes, price), professionals(business_name)')
					.eq('client_id', session.user.id)
					.lt('start_time', new Date().toISOString())
					.order('start_time', { ascending: false });

				if (error) {
					console.warn('Could not load appointments from Supabase:', error);
					setAppointments([]);
				} else if (data && data.length > 0) {
					const mapped: PastAppointment[] = data.map((appt: any, idx: number) => {
						const dateObj = new Date(appt.start_time);
						const dateStr = dateObj.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
						const timeStr = dateObj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

						return {
							id: appt.id || `db-${idx}`,
							serviceName: appt.services?.name || 'Prestation Personnalisée',
							stylistName: appt.professionals?.business_name || 'Diamant Prestige',
							date: dateStr.charAt(0).toUpperCase() + dateStr.slice(1),
							time: timeStr,
							rawDate: appt.start_time,
							duration: appt.services?.duration_minutes ? `${appt.services.duration_minutes} min` : '45 min',
							price: appt.services?.price || 0,
							status: (appt.status === 'cancelled' ? 'cancelled' : 'completed') as any,
							rating: 5,
							pointsEarned: Math.floor(appt.services?.price || 50),
							receiptNumber: `REC-${dateObj.getFullYear()}-${String(idx + 1).padStart(4, '0')}`
						};
					});

					// Uniquement les vraies données de la base de données
					setAppointments(mapped);
				} else {
					setAppointments([]);
				}
			} catch (e) {
				console.error(e);
				setAppointments([]);
			} finally {
				setLoading(false);
			}
		}

		fetchClientPastAppointments();
	}, []);

	// Filtrage
	const filtered = useMemo(() => {
		return appointments.filter(appt => {
			// Filtre période
			if (selectedPeriod === '3months') {
				const threeMonthsAgo = new Date();
				threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
				if (new Date(appt.rawDate) < threeMonthsAgo) return false;
			} else if (selectedPeriod === '2025') {
				if (!appt.rawDate.startsWith('2025')) return false;
			}

			// Filtre recherche
			if (searchQuery.trim()) {
				const q = searchQuery.toLowerCase().trim();
				return (
					appt.serviceName.toLowerCase().includes(q) ||
					appt.stylistName.toLowerCase().includes(q) ||
					appt.date.toLowerCase().includes(q) ||
					appt.receiptNumber.toLowerCase().includes(q)
				);
			}

			return true;
		});
	}, [appointments, selectedPeriod, searchQuery]);

	// Statistiques cumulées réelles
	const totalPrestations = appointments.filter(a => a.status === 'completed').length;
	const totalPointsEarned = appointments.reduce((acc, a) => acc + (a.status === 'completed' ? a.pointsEarned : 0), 0);
	const favoriteStylist = useMemo(() => {
		if (appointments.length === 0) return 'Diamant Prestige';
		const counts: Record<string, number> = {};
		for (const a of appointments) {
			counts[a.stylistName] = (counts[a.stylistName] || 0) + 1;
		}
		return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] || 'Diamant Prestige';
	}, [appointments]);

	// Les chiffres roulent jusqu'à leur valeur une fois l'historique chargé.
	const [vus, setVus] = useState({ prestations: 0, points: 0 });
	useEffect(() => {
		if (loading) return;
		const id = window.requestAnimationFrame(() => setVus({ prestations: totalPrestations, points: totalPointsEarned }));
		return () => window.cancelAnimationFrame(id);
	}, [loading, totalPrestations, totalPointsEarned]);

	// Frise : regroupement par année (vue calculée sur les rendez-vous chargés)
	const parAnnee = useMemo(() => {
		const groupes: { annee: string; liste: PastAppointment[] }[] = [];
		for (const a of filtered) {
			const annee = String(new Date(a.rawDate).getFullYear());
			const g = groupes.find((x) => x.annee === annee);
			if (g) g.liste.push(a);
			else groupes.push({ annee, liste: [a] });
		}
		return groupes;
	}, [filtered]);

	return (
		<div className="space-y-8">
			{/* Chiffres du client : trois colonnes séparées par des filets */}
			<div className="dx-carte grid grid-cols-1 divide-y divide-dx-filet sm:grid-cols-3 sm:divide-x sm:divide-y-0">
				<div className="flex items-baseline justify-between gap-4 px-5 py-3.5 sm:block sm:px-6 sm:py-5">
					<p className="text-sm text-dx-gris">Prestations effectuées</p>
					<p className="flex items-baseline gap-2 sm:mt-2">
						<Chiffre valeur={vus.prestations} className="text-3xl text-dx-encre sm:text-4xl" />
						<span className="text-sm text-dx-gris">visite{totalPrestations > 1 ? 's' : ''}</span>
					</p>
				</div>
				<div className="flex items-baseline justify-between gap-4 px-5 py-3.5 sm:block sm:px-6 sm:py-5">
					<p className="text-sm text-dx-gris">Points de fidélité cumulés</p>
					<p className="flex items-baseline gap-2 sm:mt-2">
						<Chiffre valeur={vus.points} className="text-3xl text-dx-encre sm:text-4xl" />
						<span className="text-sm text-dx-gris">points</span>
					</p>
				</div>
				<div className="flex items-baseline justify-between gap-4 px-5 py-3.5 sm:block sm:px-6 sm:py-5">
					<p className="text-sm text-dx-gris">Votre salon</p>
					<p className="truncate font-heading text-[1.25rem] sm:mt-2 sm:text-[1.5rem] font-normal leading-tight tracking-[-0.02em] text-dx-encre">{favoriteStylist}</p>
				</div>
			</div>

			{/* Barre d'outils : recherche et période */}
			<div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
				<div className="dx-recherche w-full max-w-md">
					<Search size={16} />
					<input
						type="search"
						value={searchQuery}
						onChange={e => setSearchQuery(e.target.value)}
						placeholder="Prestation, coiffeur, date"
						aria-label="Rechercher dans l'historique"
						className="dx-champ"
					/>
				</div>
				<Segments<'all' | '3months' | '2025'>
					label="Période"
					value={selectedPeriod}
					onChange={setSelectedPeriod}
					taille="sm"
					options={[
						{ value: 'all', label: `Toutes (${appointments.length})` },
						{ value: '3months', label: '3 derniers mois' },
						{ value: '2025', label: 'Année 2025' },
					]}
				/>
			</div>

			{/* Rendez-vous passés, par année */}
			{loading ? (
				<EnChargement label="Chargement de votre historique de prestations..." className="space-y-3">
					<Squelette className="h-8 w-24" />
					<Squelette className="h-64 w-full" />
				</EnChargement>
			) : filtered.length === 0 ? (
				<div className="dx-carte">
					<EtatVide
						dessin="agenda"
						titre="Aucun rendez-vous trouvé"
						texte="Aucune prestation ne correspond à votre recherche."
						action={searchQuery ? (
							<button type="button" onClick={() => { setSearchQuery(''); setSelectedPeriod('all'); }} className="dx-btn dx-btn--sm dx-btn--ligne">
								Réinitialiser les filtres
							</button>
						) : undefined}
					/>
				</div>
			) : (
				<div className="space-y-8">
					{parAnnee.map((groupe) => (
						<section key={groupe.annee} aria-label={`Année ${groupe.annee}`}>
							<p className="mb-3 flex items-baseline justify-between gap-3">
								<span className="dx-c-annee">{groupe.annee}</span>
								<span className="dx-tabulaire text-sm text-dx-gris">{groupe.liste.length} prestation{groupe.liste.length > 1 ? 's' : ''}</span>
							</p>
							<ol className="dx-carte dx-c-liste overflow-hidden">
								{groupe.liste.map((appt, i) => {
									const d = new Date(appt.rawDate);
									const annule = appt.status === 'cancelled';
									return (
										<motion.li
											key={appt.id}
											className="grid grid-cols-[3.25rem_1fr] gap-x-4 gap-y-3 px-4 py-5 sm:grid-cols-[3.75rem_1fr_auto] sm:gap-x-6 sm:px-6"
											initial={reduit ? false : { opacity: 0 }}
											animate={{ opacity: 1 }}
											transition={{ duration: 0.4, ease: EASE, delay: Math.min(i * 0.05, 0.3) }}
										>
											<p className="pt-0.5 text-center leading-none">
												<span className="dx-c-jour">{d.getDate()}</span>
												<span className="mt-1 block text-xs text-dx-gris">{d.toLocaleDateString('fr-FR', { month: 'short' })}</span>
												<span className="dx-tabulaire mt-0.5 block text-xs text-dx-gris">{appt.time}</span>
											</p>

											<div className="min-w-0">
												<div className="flex items-baseline justify-between gap-3">
													<h3 className={`font-semibold text-dx-encre ${annule ? 'line-through decoration-dx-sable' : ''}`}>{appt.serviceName}</h3>
													{/* Prix : à droite du titre sur téléphone, dans sa colonne au-delà */}
													<span className="dx-tabulaire shrink-0 text-sm font-semibold text-dx-encre sm:hidden">{appt.price} €</span>
												</div>
												<p className="mt-0.5 text-sm text-dx-gris">
													{appt.date}, avec {appt.stylistName}
												</p>
												<p className="mt-0.5 text-sm text-dx-gris">
													Durée {appt.duration}
													{!annule && <>, note {appt.rating || 5} sur 5</>}
												</p>
												{annule && <Statut ton="neutre" className="mt-2">Annulé</Statut>}

												{appt.notes && (
													<p className="mt-3 border-l-2 border-dx-filet-fort pl-3 text-sm italic leading-relaxed text-dx-encre-2">
														{appt.notes}
													</p>
												)}

												<div className="mt-4 flex flex-wrap items-center gap-2">
													<button
														type="button"
														onClick={() => setSelectedReceipt(appt)}
														className="dx-btn dx-btn--sm dx-btn--ligne"
														title="Voir le reçu de la prestation"
													>
														Reçu
													</button>
													<a href={`/demo-diamant/reservation?service=${encodeURIComponent(appt.serviceName)}`} className="dx-btn dx-btn--sm dx-btn--fantome">
														Reprendre ce rendez-vous
													</a>
												</div>
											</div>

											<p className="dx-tabulaire hidden text-right font-semibold text-dx-encre sm:block">
												{appt.price} €
											</p>
										</motion.li>
									);
								})}
							</ol>
						</section>
					))}
				</div>
			)}

			{/* Reçu de prestation */}
			<Fenetre
				ouvert={!!selectedReceipt}
				onClose={() => setSelectedReceipt(null)}
				largeur={440}
				titre="Reçu de prestation"
				sousTitre={selectedReceipt?.receiptNumber}
				pied={
					<>
						<button type="button" onClick={() => setSelectedReceipt(null)} className="dx-btn dx-btn--sm dx-btn--ligne">
							Fermer
						</button>
						<button
							type="button"
							onClick={() => {
								showToast("Téléchargement du reçu PDF démarré.");
								setSelectedReceipt(null);
							}}
							className="dx-btn dx-btn--sm"
						>
							<Download size={14} />
							<span>Télécharger le PDF</span>
						</button>
					</>
				}
			>
				{selectedReceipt && (
					<div>
						<dl className="divide-y divide-dx-filet border-y border-dx-filet text-sm">
							{[
								['Établissement', salon],
								['Date et heure', `${selectedReceipt.date} à ${selectedReceipt.time}`],
								['Prestation', selectedReceipt.serviceName],
								['Coiffeur', selectedReceipt.stylistName],
								['Points de fidélité gagnés', `+${selectedReceipt.pointsEarned} points`],
							].map(([k, v]) => (
								<div key={k} className="flex items-baseline justify-between gap-4 py-2.5">
									<dt className="text-dx-gris">{k}</dt>
									<dd className="text-right font-medium text-dx-encre">{v}</dd>
								</div>
							))}
						</dl>
						<div className="mt-3 flex items-baseline justify-between">
							<span className="font-semibold text-dx-encre">Total réglé (TTC)</span>
							<span className="dx-tabulaire text-2xl font-semibold tracking-[-0.02em] text-dx-encre">{selectedReceipt.price} €</span>
						</div>
					</div>
				)}
			</Fenetre>
		</div>
	);
}
