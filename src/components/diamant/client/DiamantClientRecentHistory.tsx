// Dernières visites du client (accueil de l'espace client Diamant, tour 2) : liste à filets,
// date en colonne, prix aligné à droite. Plus de frise à points, de pastille ni de point médian.
// Même requête que l'ancienne version (dashboard/DiamantClientRecentHistory).
import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { EASE, EnChargement, EtatVide, Squelette } from '@/components/diamant/dashboard/kit/primitives';
import { Statut } from './statut';

interface RecentAppt {
	id: string;
	serviceName: string;
	stylistName: string;
	jour: number;
	moisCourt: string;
	jourSemaine: string;
	timeString: string;
	durationString: string;
	price: number;
	status: 'completed' | 'cancelled' | 'pending';
}

export default function DiamantClientRecentHistory() {
	const [pastAppointments, setPastAppointments] = useState<RecentAppt[]>([]);
	const [loading, setLoading] = useState(true);
	const reduit = useReducedMotion();

	useEffect(() => {
		async function fetchRecentHistory() {
			try {
				const { data: { session } } = await supabase.auth.getSession();
				if (!session?.user) {
					setLoading(false);
					return;
				}

				const { data, error } = await supabase
					.from('appointments')
					.select('id, start_time, status, services(name, duration_minutes, price), professionals(business_name)')
					.eq('client_id', session.user.id)
					.lt('start_time', new Date().toISOString())
					.order('start_time', { ascending: false })
					.limit(5);

				if (!error && data) {
					const mapped: RecentAppt[] = data.map((appt: any) => {
						const dateObj = new Date(appt.start_time);
						const jourSemaine = dateObj.toLocaleDateString('fr-FR', { weekday: 'long' });
						return {
							id: appt.id,
							serviceName: appt.services?.name || 'Prestation',
							stylistName: appt.professionals?.business_name || '',
							jour: dateObj.getDate(),
							moisCourt: dateObj.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }),
							jourSemaine: jourSemaine.charAt(0).toUpperCase() + jourSemaine.slice(1),
							timeString: dateObj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
							durationString: appt.services?.duration_minutes ? `${appt.services.duration_minutes} min` : '45 min',
							price: appt.services?.price || 0,
							status: appt.status === 'cancelled' ? 'cancelled' : 'completed'
						};
					});

					setPastAppointments(mapped);
				}
			} catch (e) {
				console.error('Erreur chargement historique récent:', e);
			} finally {
				setLoading(false);
			}
		}

		fetchRecentHistory();
	}, []);

	if (loading) {
		return (
			<EnChargement label="Chargement de votre historique récent..." className="space-y-3">
				<Squelette className="h-5 w-40" />
				<Squelette className="h-48 w-full" />
			</EnChargement>
		);
	}

	return (
		<section aria-labelledby="dx-historique-recent">
			<div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
				<h2 id="dx-historique-recent" className="dx-c-intitule">Dernières visites</h2>
				{pastAppointments.length > 0 && (
					<a href="/demo-diamant/espace-client/historique" className="dx-lien">
						<span>Tout l'historique</span>
						<ArrowRight size={14} />
					</a>
				)}
			</div>

			{pastAppointments.length === 0 ? (
				<div className="dx-carte">
					<EtatVide
						dessin="ciseaux"
						titre="Aucune visite pour le moment."
						texte="Vos prestations passées s'afficheront ici au fil de vos visites."
					/>
				</div>
			) : (
				<ol className="dx-carte dx-c-liste overflow-hidden">
					{pastAppointments.map((appt, i) => (
						<motion.li
							key={appt.id}
							initial={reduit ? false : { opacity: 0 }}
							animate={{ opacity: 1 }}
							transition={{ duration: 0.4, ease: EASE, delay: 0.1 + i * 0.05 }}
							className="dx-c-ligne grid grid-cols-[3.25rem_1fr] items-center gap-x-4 gap-y-3 px-4 py-4 sm:grid-cols-[3.75rem_1fr_auto_auto] sm:gap-x-6 sm:px-6"
						>
							<p className="text-center leading-none">
								<span className="dx-c-jour">{appt.jour}</span>
								<span className="mt-1 block text-xs text-dx-gris">{appt.moisCourt}</span>
							</p>
							<div className="min-w-0">
								<p className={`truncate font-semibold text-dx-encre ${appt.status === 'cancelled' ? 'line-through decoration-dx-sable' : ''}`}>{appt.serviceName}</p>
								<p className="mt-0.5 text-sm text-dx-gris">
									{appt.jourSemaine} à {appt.timeString}, {appt.durationString}
								</p>
								{appt.status === 'cancelled' && <Statut ton="neutre" className="mt-1.5">Annulé</Statut>}
							</div>
							{/* Sur téléphone : prix et bouton sur une même ligne ; au-delà, deux colonnes de la grille. */}
							<div className="col-start-2 flex items-center justify-between gap-3 sm:contents">
								<p className="dx-tabulaire text-sm font-semibold text-dx-encre sm:text-right">
									{appt.price > 0 ? `${appt.price} €` : ''}
								</p>
								<a
									href={`/demo-diamant/reservation?service=${encodeURIComponent(appt.serviceName)}`}
									className="dx-btn dx-btn--sm dx-btn--ligne"
								>
									Reprendre
								</a>
							</div>
						</motion.li>
					))}
				</ol>
			)}
		</section>
	);
}
