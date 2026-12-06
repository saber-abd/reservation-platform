import React, { lazy, Suspense, useState, useEffect, useMemo, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { supabase } from '@/lib/supabase';
import { getPrimaryProfessional, getDemoTag, type Appointment } from '@/lib/queries';
import { generateDiamantDemoAppointments, DEMO_DIAMANT_CLIENTS } from '@/lib/diamantDemoData';
import { bornesPeriode, chargerRdvPeriode, libellePeriode, serieParCase } from './kit/periode';
import DiamantNewClientsModal, { type PeriodClientDetail } from './DiamantNewClientsModal';
import { ArrowRight, ArrowUpRight, MessageSquare, CalendarClock, Check } from 'lucide-react';
import { roundMoney } from '@/lib/money';
import { Avatar, Chiffre, Courbe, EASE, EnChargement, EtatVide, Pastille, Segments, Squelette, PastilleStatut } from './kit/primitives';

// recharts (~350 Ko) n'est chargé que lorsque le graphique est affiché.
const DiamantRevenueChart = lazy(() => import('./DiamantRevenueChart'));

type AppointmentWithService = Appointment & {
	services: { name: string; duration_minutes: number; price: number } | null;
};

type TimeRange = 'week' | 'month' | 'year' | 'custom';

export default function DiamantDashboardOverview() {
	const [range, setRange] = useState<TimeRange>('month');
	const [customStart, setCustomStart] = useState('');
	const [customEnd, setCustomEnd] = useState('');

	const [loading, setLoading] = useState(true);
	const [pret, setPret] = useState(false);
	const [stats, setStats] = useState({ ca: 0, rdv: 0, newClients: 0, panier: 0 });
	const [vus, setVus] = useState({ ca: 0, rdv: 0, newClients: 0, panier: 0 });
	const [appointments, setAppointments] = useState<AppointmentWithService[]>([]);
	const [periodClients, setPeriodClients] = useState<PeriodClientDetail[]>([]);
	const [showNewClientsModal, setShowNewClientsModal] = useState(false);
	const [nonLus, setNonLus] = useState(0);
	const [aujourdhui, setAujourdhui] = useState('');
	const reduit = useReducedMotion();

	// Pour afficher les RDV "Prochains" ou "Derniers" si aucun prochain
	const [displayAppointments, setDisplayAppointments] = useState<{ type: 'prochains' | 'derniers', list: AppointmentWithService[] }>({ type: 'prochains', list: [] });

	useEffect(() => {
		fetchDashboardData();
	}, [range, customStart, customEnd]);

	// Les chiffres partent de zéro puis roulent jusqu'à leur valeur (NumberFlow).
	useEffect(() => {
		if (!pret) return;
		const id = window.requestAnimationFrame(() => setVus(stats));
		return () => window.cancelAnimationFrame(id);
	}, [stats, pret]);

	// Messages non lus (même source que la navigation : métadonnées locales des conversations).
	useEffect(() => {
		const d = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
		setAujourdhui(d.charAt(0).toUpperCase() + d.slice(1));
		function compter() {
			try {
				let total = 0;
				const saved = localStorage.getItem('diamant_conversations_meta');
				if (saved) {
					const parsed = JSON.parse(saved);
					for (const k in parsed) {
						if (parsed[k]?.unread_by_pro) total += parsed[k].unread_by_pro;
					}
				}
				setNonLus(total);
			} catch (e) {}
		}
		compter();
		window.addEventListener('diamant:new-message', compter);
		window.addEventListener('diamant:messages-read', compter);
		window.addEventListener('storage', compter);
		return () => {
			window.removeEventListener('diamant:new-message', compter);
			window.removeEventListener('diamant:messages-read', compter);
			window.removeEventListener('storage', compter);
		};
	}, []);

	const getRangeLabel = libellePeriode;
	// Bornes de la période choisie (aujourd'hui compris) et un point par jour / par mois pour la courbe.
	const bornes = useMemo(() => bornesPeriode(range, customStart, customEnd), [range, customStart, customEnd]);
	const serie = useMemo(() => serieParCase(appointments, bornes), [appointments, bornes]);

	// Numéro de la dernière requête : une réponse arrivée après un changement de période est ignorée.
	const requete = useRef(0);

	async function fetchDashboardData() {
		const n = ++requete.current;
		try {
			setLoading(true);
			const tag = getDemoTag();
			const now = new Date();

			// 1. Rendez-vous non annulés de la période (base, ou démonstration si la base n'en a aucun)
			const { pro, rdvs: completed, source } = await chargerRdvPeriode(bornes);
			if (n !== requete.current) return;
			const allDemoAppointments = source === 'demo' ? generateDiamantDemoAppointments() : [];

			// Fix : stocker les rendez-vous dans le state pour alimenter DiamantRevenueChart
			setAppointments(completed);

			const totalCa = roundMoney(completed.reduce((sum, r) => sum + (r.services?.price || 0), 0));
			const panierMoyen = completed.length > 0 ? totalCa / completed.length : 0;

			// Détail des nouveaux clients
			const clientsMap = new Map<string, PeriodClientDetail>();
			completed.forEach(app => {
				const key = app.client_email || app.client_name;
				if (!clientsMap.has(key)) {
					const demo = DEMO_DIAMANT_CLIENTS.find(d => d.email === app.client_email || d.full_name === app.client_name);
					clientsMap.set(key, {
						id: app.client_id || demo?.id || `client-${encodeURIComponent(key)}`,
						name: app.client_name,
						email: app.client_email || 'client@demo.fr',
						phone: app.client_phone || demo?.phone,
						date: app.start_time,
						serviceName: app.services?.name || 'Prestation',
						price: app.services?.price || 0
					});
				}
			});
			const uniqueClientsList = Array.from(clientsMap.values());
			setPeriodClients(uniqueClientsList);

			setStats({
				ca: totalCa,
				rdv: completed.length,
				newClients: uniqueClientsList.length,
				panier: Math.round(panierMoyen)
			});

			// 2. Prochains RDV
			let nextAppointments: AppointmentWithService[] = [];
			if (pro) {
				const { data: nextData } = await supabase
					.from('appointments')
					.select('*, services(name, duration_minutes, price)')
					.eq('professional_id', pro.id)
					.eq('tag_bd', tag)
					.gte('start_time', now.toISOString())
					.order('start_time', { ascending: true })
					.limit(3);
				if (nextData && nextData.length > 0) {
					nextAppointments = nextData as AppointmentWithService[];
				}
			}

			if (nextAppointments.length > 0) {
				setDisplayAppointments({ type: 'prochains', list: nextAppointments });
			} else {
				// Fallback : derniers RDV passés
				let pastAppointments: AppointmentWithService[] = [];
				if (pro) {
					const { data: pastData } = await supabase
						.from('appointments')
						.select('*, services(name, duration_minutes, price)')
						.eq('professional_id', pro.id)
						.eq('tag_bd', tag)
						.lt('start_time', now.toISOString())
						.order('start_time', { ascending: false })
						.limit(3);
					if (pastData && pastData.length > 0) {
						pastAppointments = pastData as AppointmentWithService[];
					}
				}

				if (pastAppointments.length === 0) {
					// Prendre les 3 derniers depuis les rendez-vous de démo
					pastAppointments = [...allDemoAppointments].reverse().slice(0, 3);
				}

				setDisplayAppointments({ type: 'derniers', list: pastAppointments });
			}

		} catch (err) {
			console.error(err);
		} finally {
			if (n === requete.current) {
				setLoading(false);
				setPret(true);
			}
		}
	}

	function formatDateShort(iso: string) {
		const d = new Date(iso);
		if (d.toDateString() === new Date().toDateString()) return "Aujourd'hui";
		const tmrw = new Date();
		tmrw.setDate(tmrw.getDate() + 1);
		if (d.toDateString() === tmrw.toDateString()) return "Demain";
		return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
	}

	function formatTime(iso: string) {
		return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
	}

	// Petite courbe : les mêmes points que le graphique (zéros compris).
	const courbe = useMemo(() => serie.map((p) => p.ca), [serie]);

	const aConfirmer = displayAppointments.type === 'prochains' ? displayAppointments.list.filter((a) => a.status === 'pending').length : 0;

	const apparition = (i: number) =>
		reduit
			? {}
			: {
				initial: { opacity: 0, y: 6 },
				animate: { opacity: 1, y: 0 },
				transition: { duration: 0.3, ease: EASE, delay: 0.04 * i },
			};

	const libelle = getRangeLabel(range);

	return (
		<div className="space-y-6">
			{/* La journée et ce qui demande une action, sur une ligne */}
			<div className="flex flex-col gap-2 border-y border-dx-filet py-3 sm:flex-row sm:items-center sm:gap-6" aria-live="polite">
				<p className="text-[0.8125rem] font-semibold text-dx-encre first-letter:uppercase">{aujourdhui || ' '}</p>
				<div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.8125rem]">
					{nonLus > 0 && (
						<a href="/demo-diamant/dashboard/messages" className="group inline-flex items-center gap-1.5 font-medium text-dx-terre">
							<MessageSquare size={14} />
							{nonLus} message{nonLus > 1 ? 's' : ''} non lu{nonLus > 1 ? 's' : ''}
							<ArrowRight size={13} className="transition-transform duration-150 group-hover:translate-x-0.5" />
						</a>
					)}
					{aConfirmer > 0 && (
						<a href="/demo-diamant/dashboard/disponibilites" className="group inline-flex items-center gap-1.5 font-medium text-dx-terre">
							<CalendarClock size={14} />
							{aConfirmer} rendez-vous à confirmer
							<ArrowRight size={13} className="transition-transform duration-150 group-hover:translate-x-0.5" />
						</a>
					)}
					{pret && nonLus === 0 && aConfirmer === 0 && (
						<span className="inline-flex items-center gap-1.5 text-dx-gris">
							<Check size={14} /> Rien n'attend de réponse.
						</span>
					)}
				</div>
			</div>

			{!pret ? (
				<EnChargement label="Chargement des données…" className="space-y-6">
					<div className="grid gap-6 lg:grid-cols-12">
						<Squelette className="h-[300px] lg:col-span-7" />
						<Squelette className="h-[300px] lg:col-span-5" />
					</div>
					<Squelette className="h-[360px]" />
				</EnChargement>
			) : (
				<div className="space-y-6" aria-busy={loading}>
					<div className="grid items-start gap-6 lg:grid-cols-12">
						{/* Prochains rendez-vous (ou derniers, s'il n'y en a aucun à venir) */}
						<motion.section {...apparition(0)} className="dx-carte overflow-hidden lg:col-span-7">
							<div className="dx-section-tete">
								<h2 className="dx-h2">{displayAppointments.type === 'prochains' ? 'Prochains rendez-vous' : 'Derniers rendez-vous'}</h2>
								<a href="/demo-diamant/dashboard/disponibilites" className="dx-lien">
									Planning <ArrowRight size={13} />
								</a>
							</div>
							{displayAppointments.type === 'derniers' && (
								<p className="border-b border-dx-filet px-4 py-2.5 text-[0.8125rem] text-dx-gris">Aucun rendez-vous à venir : voici les derniers passés.</p>
							)}
							{displayAppointments.list.length === 0 ? (
								<EtatVide dessin="agenda" titre="Aucun rendez-vous" texte="Les réservations du site apparaîtront ici." />
							) : (
								<ol className="dx-liste">
									{displayAppointments.list.map((rdv) => (
										<li key={rdv.id}>
											<a
												href="/demo-diamant/dashboard/disponibilites"
												className={`dx-ligne-survol grid grid-cols-[4.25rem_minmax(0,1fr)_auto] items-center gap-4 px-4 py-3.5 ${displayAppointments.type === 'derniers' ? 'text-dx-gris' : ''}`}
											>
												<div className="leading-tight">
													<p className="dx-tabulaire text-[0.9375rem] font-semibold text-dx-encre">{formatTime(rdv.start_time)}</p>
													<p className="mt-0.5 text-xs text-dx-gris">{formatDateShort(rdv.start_time)}</p>
												</div>
												<div className="flex min-w-0 items-center gap-3">
													<Avatar nom={rdv.client_name} taille={30} className="hidden sm:inline-grid" />
													<div className="min-w-0 leading-tight">
														<p className="truncate text-sm font-semibold text-dx-encre">{rdv.client_name}</p>
														<p className="mt-0.5 truncate text-[0.8125rem] text-dx-gris">
															{rdv.services?.name || 'Prestation'}
															{rdv.services?.duration_minutes ? `, ${rdv.services.duration_minutes} min` : ''}
														</p>
													</div>
												</div>
												<div className="text-right">
													{rdv.status === 'pending' ? <Pastille ton="attente">À confirmer</Pastille> : <PastilleStatut statut={rdv.status} />}
												</div>
											</a>
										</li>
									))}
								</ol>
							)}
						</motion.section>

						{/* Chiffres clés de la période */}
						<motion.section {...apparition(1)} className="dx-carte overflow-hidden lg:col-span-5">
							<div className="dx-section-tete">
								<h2 className="dx-h2">Chiffres clés</h2>
								<Segments<TimeRange>
									label="Période"
									value={range}
									onChange={setRange}
									taille="sm"
									options={[
										{ value: 'week', label: '7 j', title: '7 derniers jours' },
										{ value: 'month', label: '30 j', title: '30 derniers jours' },
										{ value: 'year', label: '1 an', title: '12 derniers mois' },
										{ value: 'custom', label: 'Dates', title: 'Période personnalisée' },
									]}
								/>
							</div>
							{range === 'custom' && (
								<div className="flex flex-wrap items-center gap-2 border-b border-dx-filet px-4 py-2.5">
									<input type="date" aria-label="Début de la période" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="dx-champ !min-h-8 !w-auto !py-1 text-sm" />
									<span className="text-sm text-dx-gris">au</span>
									<input type="date" aria-label="Fin de la période" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="dx-champ !min-h-8 !w-auto !py-1 text-sm" />
								</div>
							)}
							<div className="dx-liste">
								<a href="/demo-diamant/dashboard/statistiques" className="dx-ligne-survol block px-4 pb-3 pt-4">
									<div className="flex items-baseline justify-between gap-3">
										<p className="text-[0.8125rem] text-dx-gris">Chiffre d'affaires</p>
										<p className="text-xs text-dx-sable first-letter:uppercase">{libelle}</p>
									</div>
									<Chiffre valeur={vus.ca} euros className="mt-1.5 text-[2rem] text-dx-encre" />
									<div className="mt-2">
										{courbe.length > 1 ? <Courbe valeurs={courbe} hauteur={40} /> : <div className="h-10 border-b border-dashed border-dx-filet-fort" />}
									</div>
								</a>
								<div className="grid grid-cols-3 divide-x divide-dx-filet">
									<a href="/demo-diamant/dashboard/disponibilites" className="dx-ligne-survol block px-4 py-3.5">
										<p className="text-[0.8125rem] text-dx-gris">Rendez-vous</p>
										<p><Chiffre valeur={vus.rdv} className="mt-1 text-[1.375rem] text-dx-encre" /></p>
									</a>
									<a href="/demo-diamant/dashboard/statistiques" className="dx-ligne-survol block px-4 py-3.5">
										<p className="text-[0.8125rem] text-dx-gris">Panier moyen</p>
										<p><Chiffre valeur={vus.panier} euros className="mt-1 text-[1.375rem] text-dx-encre" /></p>
									</a>
									<button type="button" onClick={() => setShowNewClientsModal(true)} className="dx-ligne-survol flex flex-col justify-start px-4 py-3.5 text-left" aria-haspopup="dialog">
										<p className="text-[0.8125rem] text-dx-gris">Clients</p>
										<p><Chiffre valeur={vus.newClients} className="mt-1 text-[1.375rem] text-dx-encre" /></p>
									</button>
								</div>
								<button type="button" onClick={() => setShowNewClientsModal(true)} className="dx-ligne-survol flex w-full items-center gap-3 px-4 py-3 text-left">
									<span className="flex -space-x-1.5">
										{periodClients.slice(0, 5).map((c) => (
											<Avatar key={c.id} nom={c.name} taille={24} className="ring-2 ring-dx-carte" />
										))}
									</span>
									<span className="min-w-0 flex-1 truncate text-[0.8125rem] text-dx-gris">
										{periodClients.length === 0 ? 'Aucun client sur la période.' : `${periodClients.length} client${periodClients.length > 1 ? 's' : ''} venu${periodClients.length > 1 ? 's' : ''} sur la période`}
									</span>
									<span className="inline-flex shrink-0 items-center gap-1 text-[0.8125rem] font-medium text-dx-encre-2">
										Voir la liste <ArrowUpRight size={13} />
									</span>
								</button>
							</div>
						</motion.section>
					</div>

					{/* Graphique pleine largeur */}
					<motion.section {...apparition(2)} className="dx-carte overflow-hidden">
						<div className="dx-section-tete">
							<div className="flex min-w-0 items-baseline gap-3">
								<h2 className="dx-h2">Évolution du chiffre d'affaires</h2>
								<p className="hidden truncate text-xs text-dx-sable first-letter:uppercase sm:block">{libelle}</p>
							</div>
							<a href="/demo-diamant/dashboard/statistiques" className="dx-lien shrink-0">Statistiques <ArrowRight size={13} /></a>
						</div>
						{/* Graphique chargé à la demande : jamais pendant le rendu serveur (pret y vaut false). */}
						<div className={`px-2 pb-3 pt-5 sm:px-4 ${loading ? 'opacity-50 transition-opacity' : 'transition-opacity'}`}>
							<Suspense fallback={<Squelette className="h-[280px] w-full" />}>
								<DiamantRevenueChart serie={serie} />
							</Suspense>
						</div>
					</motion.section>
				</div>
			)}

			{/* Modale de détail des nouveaux clients */}
			<DiamantNewClientsModal
				isOpen={showNewClientsModal}
				onClose={() => setShowNewClientsModal(false)}
				clients={periodClients}
				rangeLabel={getRangeLabel(range)}
			/>
		</div>
	);
}
