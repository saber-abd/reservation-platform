// Prochain rendez-vous du client (espace client Diamant, tour 2) : bloc blanc à filets, date en
// grand (Fraunces), statut en texte coloré avec un filet à gauche. Même requête, même modification
// de date et même annulation (updateAppointmentStatus → « cancelled ») que l'ancienne version
// (dashboard/DiamantClientAppointments).
import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { supabase } from '@/lib/supabase';
import { Navigation, ArrowRight } from 'lucide-react';
import { updateAppointmentStatus } from '@/lib/queries';
import { EASE, EnChargement, EtatVide, Fenetre, Squelette } from '@/components/diamant/dashboard/kit/primitives';
import { confirmer, signalerErreur } from '@/components/diamant/dashboard/kit/notifier';
import { StatutRdv } from './statut';

/** `adresseSalon` : adresse de la vitrine (getSiteConfig), affichée si le rendez-vous n'en porte pas. */
export default function DiamantClientAppointments({ adresseSalon = '' }: { adresseSalon?: string }) {
	const [appointments, setAppointments] = useState<any[]>([]);
	const [loading, setLoading] = useState(true);
	const [editingAppt, setEditingAppt] = useState<any | null>(null);
	const [newDate, setNewDate] = useState('');
	const [maintenant, setMaintenant] = useState<number | null>(null);
	// Rendez-vous dont l'annulation attend la confirmation du client.
	const [aAnnuler, setAAnnuler] = useState<any | null>(null);
	const [annulation, setAnnulation] = useState(false);
	const reduit = useReducedMotion();

	useEffect(() => {
		setMaintenant(Date.now());
		fetchAppointments();
	}, []);

	async function fetchAppointments() {
		try {
			const { data: { session } } = await supabase.auth.getSession();
			if (!session) return;

			const { data } = await supabase
				.from('appointments')
				.select('*, services(name, duration_minutes, price), professionals(business_name, address)')
				.eq('client_id', session.user.id)
				.gte('start_time', new Date().toISOString())
				// Un rendez-vous annulé n'est plus « le prochain ».
				.neq('status', 'cancelled')
				.order('start_time', { ascending: true })
				.limit(1);

			setAppointments(data || []);
		} catch (error) {
			console.error(error);
		} finally {
			setLoading(false);
		}
	}

	async function saveDateChange() {
		if (!editingAppt || !newDate) return;
		try {
			const dateObj = new Date(newDate);
			const { error } = await supabase
				.from('appointments')
				.update({ start_time: dateObj.toISOString() })
				.eq('id', editingAppt.id);

			if (!error) {
				setEditingAppt(null);
				fetchAppointments(); // Rafraîchir
			}
		} catch (e) {
			console.error(e);
		}
	}

	// Même requête que les espaces clients Standard et Premium (updateAppointmentStatus → « cancelled »).
	// Comme chez eux, l'annulation reste possible jusqu'au rendez-vous ; la règle des 24 h ne vise que le déplacement.
	async function annulerRdv() {
		if (!aAnnuler) return;
		setAnnulation(true);
		try {
			await updateAppointmentStatus(aAnnuler.id, 'cancelled');
			setAAnnuler(null);
			confirmer('Rendez-vous annulé.', 'Le créneau est libéré ; vous pouvez en réserver un autre quand vous le souhaitez.');
			setLoading(true);
			await fetchAppointments();
		} catch (err) {
			signalerErreur(err instanceof Error ? err.message : "L'annulation a échoué.");
		} finally {
			setAnnulation(false);
		}
	}

	if (loading) {
		return (
			<EnChargement label="Chargement de votre prochain rendez-vous..." className="dx-carte p-6 sm:p-8">
				<Squelette className="h-4 w-40" />
				<Squelette className="mt-6 h-24 w-2/3" />
				<Squelette className="mt-6 h-4 w-1/2" />
			</EnChargement>
		);
	}

	if (appointments.length === 0) {
		return (
			<div className="dx-carte">
				<EtatVide
					dessin="agenda"
					titre="Aucun rendez-vous à venir."
					texte="Choisissez une prestation et un créneau : la durée et le prix s'affichent avant de valider."
					action={
						<a href="/demo-diamant/reservation" className="dx-btn">
							Réserver un créneau <ArrowRight size={15} />
						</a>
					}
				/>
			</div>
		);
	}

	const appt = appointments[0];
	const startDate = new Date(appt.start_time);

	const timeString = startDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
	const jourSemaine = startDate.toLocaleDateString('fr-FR', { weekday: 'long' });
	const mois = startDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
	const adresse = appt.professionals?.address || adresseSalon || 'Au salon';

	// Délai avant le rendez-vous (calculé après le montage)
	let delai = '';
	if (maintenant) {
		const jours = Math.round((new Date(startDate).setHours(0, 0, 0, 0) - new Date(maintenant).setHours(0, 0, 0, 0)) / 86_400_000);
		delai = jours <= 0 ? "Aujourd'hui" : jours === 1 ? 'Demain' : `Dans ${jours} jours`;
	}

	return (
		<motion.section
			initial={reduit ? false : { opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.5, ease: EASE }}
			className="dx-carte overflow-hidden"
			aria-labelledby="dx-prochain-rdv"
		>
			<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b border-dx-filet px-5 py-3.5 sm:px-7">
				<h2 id="dx-prochain-rdv" className="dx-c-intitule">
					Prochain rendez-vous{delai && <span className="font-normal text-dx-gris">, {delai.charAt(0).toLowerCase() + delai.slice(1)}</span>}
				</h2>
				<StatutRdv statut={appt.status} />
			</div>

			<div className="grid gap-7 px-5 py-7 sm:px-7 md:grid-cols-[auto_1fr] md:gap-10">
				{/* Date en grand, comme sur un agenda de poche */}
				<div className="flex items-end gap-4">
					<p className="dx-c-date">{startDate.getDate()}</p>
					<div className="pb-1.5">
						<p className="text-lg font-semibold text-dx-encre first-letter:uppercase">{jourSemaine}</p>
						<p className="text-sm text-dx-gris first-letter:uppercase">{mois}</p>
						<p className="dx-tabulaire mt-2 text-2xl font-semibold tracking-[-0.02em] text-dx-encre">{timeString}</p>
					</div>
				</div>

				<div className="min-w-0 border-t border-dx-filet pt-6 md:border-l md:border-t-0 md:pl-10 md:pt-0">
					<h3 className="font-heading text-[clamp(1.5rem,2.2vw,1.875rem)] font-normal leading-tight tracking-[-0.02em] text-dx-encre">
						{appt.services?.name || 'Prestation'}
					</h3>
					{appt.professionals?.business_name && <p className="mt-1 text-sm text-dx-gris">Avec {appt.professionals.business_name}</p>}
					<dl className="mt-5 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
						<div>
							<dt className="text-dx-gris">Durée estimée</dt>
							<dd className="dx-tabulaire mt-0.5 font-medium text-dx-encre">{appt.services?.duration_minutes || 60} min</dd>
						</div>
						<div className="min-w-0">
							<dt className="text-dx-gris">Adresse</dt>
							<dd className="mt-0.5 font-medium text-dx-encre">{adresse}</dd>
						</div>
					</dl>
				</div>
			</div>

			<div className="flex flex-wrap items-center gap-2 border-t border-dx-filet bg-dx-papier px-5 py-3.5 sm:px-7">
				{editingAppt ? (
					<div className="flex w-full flex-col gap-3 sm:flex-row sm:items-end">
						<div className="flex w-full flex-col sm:w-auto">
							<label htmlFor="dx-nouvelle-date" className="dx-champ-label">Nouvelle date</label>
							<input
								id="dx-nouvelle-date"
								type="datetime-local"
								className="dx-champ"
								value={newDate}
								onChange={(e) => setNewDate(e.target.value)}
							/>
						</div>
						<div className="flex gap-2">
							<button type="button" onClick={saveDateChange} className="dx-btn">
								Enregistrer
							</button>
							<button type="button" onClick={() => setEditingAppt(null)} className="dx-btn dx-btn--fantome">
								Annuler
							</button>
						</div>
					</div>
				) : (
					<>
						<button
							type="button"
							onClick={() => {
								const localStr = new Date(startDate.getTime() - (startDate.getTimezoneOffset() * 60000)).toISOString().slice(0,16);
								setNewDate(localStr);
								setEditingAppt(appt);
							}}
							className="dx-btn dx-btn--ligne"
						>
							Modifier la date
						</button>
						{appt.professionals?.address && (
							<a
								href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(appt.professionals.address)}`}
								target="_blank"
								rel="noopener noreferrer"
								className="dx-btn dx-btn--fantome"
							>
								<Navigation size={15} />
								Itinéraire
							</a>
						)}
						{(appt.status === 'pending' || appt.status === 'confirmed') && (
							<button
								type="button"
								onClick={() => setAAnnuler(appt)}
								className="dx-btn dx-btn--fantome ml-auto !text-dx-alerte"
							>
								Annuler le rendez-vous
							</button>
						)}
					</>
				)}
			</div>

			<Fenetre
				ouvert={!!aAnnuler}
				onClose={() => !annulation && setAAnnuler(null)}
				titre="Annuler ce rendez-vous ?"
				sousTitre={
					aAnnuler
						? `${aAnnuler.services?.name || 'Prestation'}, ${new Date(aAnnuler.start_time).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.`
						: undefined
				}
				pied={
					<>
						<button type="button" onClick={() => setAAnnuler(null)} disabled={annulation} className="dx-btn dx-btn--ligne">
							Garder le rendez-vous
						</button>
						<button type="button" onClick={annulerRdv} disabled={annulation} className="dx-btn dx-btn--danger">
							{annulation ? 'Annulation…' : 'Annuler le rendez-vous'}
						</button>
					</>
				}
			>
				<p className="text-sm text-dx-encre-2">Le créneau sera libéré pour d'autres clients. Cette action ne peut pas être défaite.</p>
			</Fenetre>
		</motion.section>
	);
}
