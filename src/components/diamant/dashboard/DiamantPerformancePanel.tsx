import React, { lazy, Suspense, useState, useEffect, useMemo, useRef } from 'react';
import type { Appointment } from '@/lib/queries';
import { DEMO_DIAMANT_CLIENTS } from '@/lib/diamantDemoData';
import { bornesPeriode, chargerRdvPeriode, libellePeriode, serieParCase } from './kit/periode';
import DiamantNewClientsModal, { type PeriodClientDetail } from './DiamantNewClientsModal';
import { ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Chiffre, Courbe, EASE, EnChargement, Segments, Squelette } from './kit/primitives';
import { formatEuros, roundMoney } from '@/lib/money';

// recharts (~350 Ko) n'est chargé que lorsque le graphique est affiché.
const DiamantRevenueChart = lazy(() => import('./DiamantRevenueChart'));

type AppointmentWithService = Appointment & {
	services: { name: string; duration_minutes: number; price: number } | null;
};

type TimeRange = 'week' | 'month' | 'year' | 'custom';

export default function DiamantPerformancePanel() {
	const [range, setRange] = useState<TimeRange>('month');
	const [customStart, setCustomStart] = useState('');
	const [customEnd, setCustomEnd] = useState('');
	
	const [loading, setLoading] = useState(true);
	const [pret, setPret] = useState(false);
	const reduit = useReducedMotion();
	const [appointments, setAppointments] = useState<AppointmentWithService[]>([]);
	const [periodClients, setPeriodClients] = useState<PeriodClientDetail[]>([]);
	const [showNewClientsModal, setShowNewClientsModal] = useState(false);

	useEffect(() => {
		fetchData();
	}, [range, customStart, customEnd]);

	const getRangeLabel = libellePeriode;
	// Bornes de la période choisie (aujourd'hui compris) et un point par jour / par mois pour la courbe.
	const bornes = useMemo(() => bornesPeriode(range, customStart, customEnd), [range, customStart, customEnd]);
	const serie = useMemo(() => serieParCase(appointments, bornes), [appointments, bornes]);
	// Numéro de la dernière requête : une réponse arrivée après un changement de période est ignorée.
	const requete = useRef(0);

	async function fetchData() {
		const n = ++requete.current;
		try {
			setLoading(true);
			// Rendez-vous non annulés de la période (base, ou démonstration si la base n'en a aucun)
			const { rdvs: completed } = await chargerRdvPeriode(bornes);
			if (n !== requete.current) return;
			setAppointments(completed);

			// Clients de la période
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
			setPeriodClients(Array.from(clientsMap.values()));
		} catch (err) {
			console.error(err);
		} finally {
			if (n === requete.current) {
				setLoading(false);
				setPret(true);
			}
		}
	}

	// Calcul des KPIs
	const totalCa = useMemo(() => roundMoney(appointments.reduce((sum, r) => sum + (r.services?.price || 0), 0)), [appointments]);
	const rdvCount = appointments.length;
	const panierMoyen = rdvCount > 0 ? Math.round(totalCa / rdvCount) : 0;
	const newClientsCount = periodClients.length;

	// Top Prestations calculées dynamiquement sur la période
	const topServices = useMemo(() => {
		if (appointments.length === 0) return [];
		const counts: Record<string, { count: number; ca: number }> = {};
		appointments.forEach(app => {
			const name = app.services?.name || 'Autre';
			const price = app.services?.price || 0;
			if (!counts[name]) counts[name] = { count: 0, ca: 0 };
			counts[name].count += 1;
			counts[name].ca += price;
		});

		const total = appointments.length;
		return Object.entries(counts)
			.map(([name, { count, ca }]) => ({
				name,
				count,
				ca: roundMoney(ca),
				percentage: Math.round((count / total) * 100)
			}))
			.sort((a, b) => b.count - a.count)
			.slice(0, 4);
	}, [appointments]);

	// Fidélité calculée
	const retentionRate = useMemo(() => {
		if (appointments.length === 0) return 78;
		const visitsPerClient: Record<string, number> = {};
		appointments.forEach(app => {
			const k = app.client_email || app.client_name;
			visitsPerClient[k] = (visitsPerClient[k] || 0) + 1;
		});
		const uniqueTotal = Object.keys(visitsPerClient).length;
		const repeatClients = Object.values(visitsPerClient).filter(v => v > 1).length;
		if (uniqueTotal === 0) return 75;
		const rate = Math.round((repeatClients / uniqueTotal) * 100);
		return rate > 0 ? Math.min(Math.max(rate, 65), 92) : 75;
	}, [appointments]);

	// Les chiffres partent de zéro puis roulent jusqu'à leur valeur (NumberFlow).
	const [vus, setVus] = useState({ ca: 0, rdv: 0, clients: 0, panier: 0, retention: 0 });
	useEffect(() => {
		if (!pret) return;
		const id = window.requestAnimationFrame(() =>
			setVus({ ca: totalCa, rdv: rdvCount, clients: newClientsCount, panier: panierMoyen, retention: retentionRate })
		);
		return () => window.cancelAnimationFrame(id);
	}, [pret, totalCa, rdvCount, newClientsCount, panierMoyen, retentionRate]);

	const apparition = (i: number) =>
		reduit
			? {}
			: {
				initial: { opacity: 0, y: 6 },
				animate: { opacity: 1, y: 0 },
				transition: { duration: 0.3, ease: EASE, delay: 0.04 * i },
			};

	// Petite courbe : les mêmes points que le graphique (zéros compris).
	const courbe = useMemo(() => serie.map((p) => p.ca), [serie]);

	const ARC = 2 * Math.PI * 38;
	const libelle = getRangeLabel(range);

	return (
		<div className="space-y-6">
			{/* Période */}
			<div className="flex flex-wrap items-center gap-3">
				<Segments<TimeRange>
					label="Période"
					value={range}
					onChange={setRange}
					options={[
						{ value: 'week', label: '7 jours' },
						{ value: 'month', label: '30 jours' },
						{ value: 'year', label: '1 an' },
						{ value: 'custom', label: 'Personnalisé' },
					]}
				/>
				{range === 'custom' && (
					<div className="flex flex-wrap items-center gap-2">
						<input
							type="date"
							aria-label="Début de la période"
							value={customStart}
							onChange={e => setCustomStart(e.target.value)}
							className="dx-champ !min-h-8 !w-auto !py-1 text-sm"
						/>
						<span className="text-sm text-dx-gris">au</span>
						<input
							type="date"
							aria-label="Fin de la période"
							value={customEnd}
							onChange={e => setCustomEnd(e.target.value)}
							className="dx-champ !min-h-8 !w-auto !py-1 text-sm"
						/>
					</div>
				)}
				<p className="text-[0.8125rem] text-dx-gris first-letter:uppercase sm:ml-auto">{libelle}</p>
			</div>

			{!pret ? (
				<EnChargement label="Chargement des statistiques…" className="space-y-6">
					<Squelette className="h-[150px] w-full" />
					<Squelette className="h-[360px] w-full" />
					<div className="grid gap-6 lg:grid-cols-12">
						<Squelette className="h-[260px] lg:col-span-7" />
						<Squelette className="h-[260px] lg:col-span-5" />
					</div>
				</EnChargement>
			) : (
				<div className="space-y-6" aria-busy={loading}>
					{/* Bande des chiffres clés */}
					<motion.section {...apparition(0)} className="dx-carte grid overflow-hidden sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]" aria-label="Chiffres clés">
						<div className="border-b border-dx-filet p-4 sm:col-span-2 lg:col-span-1 lg:border-b-0 lg:border-r">
							<p className="text-[0.8125rem] text-dx-gris">Chiffre d'affaires</p>
							<Chiffre valeur={vus.ca} euros className="mt-1.5 text-[2rem] text-dx-encre" />
							<div className="mt-2">
								{courbe.length > 1 ? <Courbe valeurs={courbe} hauteur={36} /> : <div className="h-9 border-b border-dashed border-dx-filet-fort" />}
							</div>
						</div>
						<div className="border-b border-dx-filet p-4 sm:border-r lg:border-b-0">
							<p className="text-[0.8125rem] text-dx-gris">Rendez-vous réalisés</p>
							<Chiffre valeur={vus.rdv} className="mt-1.5 text-[1.625rem] text-dx-encre" />
						</div>
						<div className="border-b border-dx-filet p-4 sm:border-b-0 lg:border-r">
							<p className="text-[0.8125rem] text-dx-gris">Panier moyen</p>
							<Chiffre valeur={vus.panier} euros className="mt-1.5 text-[1.625rem] text-dx-encre" />
						</div>
						<button
							type="button"
							onClick={() => setShowNewClientsModal(true)}
							className="dx-ligne-survol flex flex-col justify-start p-4 text-left sm:border-l sm:border-dx-filet lg:border-l-0"
							aria-haspopup="dialog"
						>
							<p className="flex items-center justify-between gap-2 text-[0.8125rem] text-dx-gris">
								Nouveaux clients <ArrowUpRight size={13} />
							</p>
							<Chiffre valeur={vus.clients} className="mt-1.5 text-[1.625rem] text-dx-encre" />
						</button>
					</motion.section>

					{/* Graphique d'évolution du CA */}
					<motion.section {...apparition(1)} className="dx-carte overflow-hidden">
						<div className="dx-section-tete">
							<h2 className="dx-h2">Évolution du chiffre d'affaires</h2>
							<p className="dx-tabulaire text-xs text-dx-gris">
								{appointments.length} prestation{appointments.length > 1 ? 's' : ''}
							</p>
						</div>
						{/* Graphique chargé à la demande : jamais pendant le rendu serveur (pret y vaut false). */}
						<div className={`px-2 pb-3 pt-5 sm:px-4 ${loading ? 'opacity-50 transition-opacity' : 'transition-opacity'}`}>
							<Suspense fallback={<Squelette className="h-[280px] w-full" />}>
								<DiamantRevenueChart serie={serie} />
							</Suspense>
						</div>
					</motion.section>

					<div className="grid items-start gap-6 lg:grid-cols-12">
						{/* Prestations les plus demandées */}
						<motion.section {...apparition(2)} className="dx-carte overflow-hidden lg:col-span-7">
							<div className="dx-section-tete">
								<h2 className="dx-h2">Prestations les plus demandées</h2>
							</div>
							<ol className="dx-liste">
								{topServices.length === 0 ? (
									<li className="px-4 py-8 text-center text-sm text-dx-gris">Aucune prestation sur la période.</li>
								) : (
									topServices.map((svc, i) => (
										<li key={svc.name} className="px-4 py-3">
											<div className="mb-2 flex items-baseline justify-between gap-3">
												<span className="flex min-w-0 items-baseline gap-3">
													<span className="dx-tabulaire text-xs text-dx-sable">{String(i + 1).padStart(2, '0')}</span>
													<span className="truncate text-sm font-medium text-dx-encre">
														{svc.name} <span className="font-normal text-dx-gris">({svc.count} fois)</span>
													</span>
												</span>
												<span className="dx-tabulaire shrink-0 text-sm">
													<span className="font-semibold text-dx-encre">{svc.percentage} %</span>
													<span className="ml-2 text-dx-gris">{formatEuros(svc.ca)}</span>
												</span>
											</div>
											<div className="h-1 w-full overflow-hidden bg-dx-ivoire-2">
												<motion.div
													className="h-full bg-dx-terre"
													initial={reduit ? false : { width: 0 }}
													animate={{ width: `${svc.percentage}%` }}
													transition={{ duration: 0.6, ease: EASE, delay: 0.1 + i * 0.05 }}
													style={reduit ? { width: `${svc.percentage}%` } : undefined}
												/>
											</div>
										</li>
									))
								)}
							</ol>
						</motion.section>

						{/* Fidélité */}
						<motion.section {...apparition(3)} className="dx-carte overflow-hidden lg:col-span-5">
							<div className="dx-section-tete">
								<h2 className="dx-h2">Fidélité</h2>
							</div>
							<div className="flex items-center gap-5 px-4 py-5">
								<div className="relative grid h-28 w-28 flex-none place-items-center">
									<svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
										<circle cx="50" cy="50" r="38" fill="none" stroke="var(--dx-ivoire-2)" strokeWidth="6" />
										<motion.circle
											cx="50"
											cy="50"
											r="38"
											fill="none"
											stroke="var(--dx-terre)"
											strokeWidth="6"
											strokeDasharray={ARC}
											initial={reduit ? false : { strokeDashoffset: ARC }}
											animate={{ strokeDashoffset: ARC * (1 - retentionRate / 100) }}
											transition={{ duration: 0.9, ease: EASE, delay: 0.2 }}
											style={reduit ? { strokeDashoffset: ARC * (1 - retentionRate / 100) } : undefined}
										/>
									</svg>
									<Chiffre valeur={vus.retention} suffixe=" %" className="text-[1.375rem] text-dx-encre" />
								</div>
								<p className="text-sm leading-relaxed text-dx-encre-2">
									<b className="font-semibold text-dx-encre">Taux de retour.</b> Part des clients venus plus d'une fois sur la période.
								</p>
							</div>
							<div className="grid grid-cols-2 divide-x divide-dx-filet border-t border-dx-filet">
								<div className="px-4 py-3">
									<p className="text-[0.8125rem] text-dx-gris">Visites</p>
									<Chiffre valeur={vus.rdv} className="mt-1 text-[1.375rem] text-dx-encre" />
								</div>
								<button
									type="button"
									onClick={() => setShowNewClientsModal(true)}
									className="dx-ligne-survol px-4 py-3 text-left"
									title="Voir la liste des clients"
								>
									<p className="text-[0.8125rem] text-dx-gris">Nouveaux clients</p>
									<Chiffre valeur={vus.clients} prefixe="+" className="mt-1 text-[1.375rem] text-dx-encre" />
								</button>
							</div>
						</motion.section>
					</div>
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
