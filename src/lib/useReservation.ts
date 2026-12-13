/**
 * Réservation en ligne : chargement du professionnel et des prestations, créneaux du jour choisi,
 * contrôle du bannissement et envoi de la demande. Logique commune aux formulaires
 * `PremiumReservationForm` et `DiamantReservationForm`, qui gardent chacun leur habillage.
 * (Standard a son propre formulaire : créneaux fixes, sans base de données.)
 */
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
	createAppointment,
	getAppointmentsForDate,
	getAvailabilityRules,
	getClientById,
	getPrimaryProfessional,
	getServices,
	type Professional,
	type Service,
} from '@/lib/queries';
import { generateSlotsForDate, type GeneratedSlot } from '@/lib/slots';
import { getSession } from '@/lib/auth';
import { getBannedClientRecord, checkIsClientBannedInDb } from '@/lib/permissions';
import { MAX_NAME_LENGTH } from '@/lib/limits';

export const clientSchema = z.object({
	clientName: z.string().min(2, 'Nom trop court').max(MAX_NAME_LENGTH, `Nom trop long (${MAX_NAME_LENGTH} caractères maximum)`),
	clientEmail: z.string().email('Email invalide'),
	clientPhone: z.string().optional(),
});

export type ClientFormValues = z.infer<typeof clientSchema>;

export function formatSlot(slot: GeneratedSlot) {
	return slot.start.toLocaleString('fr-FR', {
		weekday: 'short',
		hour: '2-digit',
		minute: '2-digit',
	});
}

export function todayISO() {
	return new Date().toISOString().slice(0, 10);
}

export function useReservation() {
	const [professional, setProfessional] = useState<Professional | null>(null);
	const [services, setServices] = useState<Service[]>([]);
	const [selectedServiceId, setSelectedServiceId] = useState<string>('');
	const [selectedDate, setSelectedDate] = useState<string>(todayISO());
	const [slots, setSlots] = useState<GeneratedSlot[] | null>(null);
	const [slotsLoading, setSlotsLoading] = useState(false);
	const [selectedSlot, setSelectedSlot] = useState<GeneratedSlot | null>(null);
	const [loading, setLoading] = useState(true);
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState(false);

	const {
		register,
		handleSubmit,
		formState: { errors },
		reset,
	} = useForm<ClientFormValues>({ resolver: zodResolver(clientSchema) });

	useEffect(() => {
		async function load() {
			try {
				const pro = await getPrimaryProfessional();
				setProfessional(pro);
				if (pro) {
					const servicesData = await getServices(pro.id);
					setServices(servicesData);
					const preselectedId = new URLSearchParams(window.location.search).get('service');
					if (preselectedId && servicesData.some((s) => s.id === preselectedId)) {
						setSelectedServiceId(preselectedId);
					}
				}
			} catch (err) {
				setError(err instanceof Error ? err.message : 'Erreur de chargement.');
			} finally {
				setLoading(false);
			}
		}
		load();
	}, []);

	// Préremplit les coordonnées si le visiteur est déjà connecté en tant que client.
	useEffect(() => {
		async function prefillFromSession() {
			const session = await getSession();
			if (!session?.user) return;
			const client = await getClientById(session.user.id);
			reset({
				clientName: client?.full_name ?? '',
				clientEmail: session.user.email ?? '',
				clientPhone: client?.phone ?? '',
			});
		}
		prefillFromSession();
	}, [reset]);

	const selectedService = useMemo(
		() => services.find((s) => s.id === selectedServiceId) ?? null,
		[services, selectedServiceId],
	);

	async function handleShowAvailabilities() {
		if (!professional) return;
		setSlotsLoading(true);
		setSlots(null);
		setSelectedSlot(null);
		try {
			const [rules, appointments] = await Promise.all([
				getAvailabilityRules(professional.id),
				getAppointmentsForDate(professional.id, selectedDate),
			]);
			setSlots(generateSlotsForDate(rules, selectedDate, appointments));
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Erreur lors du chargement des disponibilités.');
		} finally {
			setSlotsLoading(false);
		}
	}

	async function onSubmit(values: ClientFormValues) {
		if (!professional || !selectedService || !selectedSlot) return;
		setSubmitting(true);
		setError(null);
		try {
			const session = await getSession();
			const clientId = session?.user.id || '';
			let ban = getBannedClientRecord(clientId, values.clientEmail, values.clientName);
			if (!ban) {
				const dbBan = await checkIsClientBannedInDb(clientId || null, values.clientEmail);
				if (dbBan) {
					ban = {
						clientId: clientId || 'unknown',
						clientName: values.clientName,
						clientEmail: values.clientEmail,
						reason: dbBan.reason || 'Compte suspendu par l’établissement',
						bannedAt: new Date().toISOString()
					};
				}
			}
			if (ban) {
				setError(`Votre compte est actuellement suspendu par l'établissement. Motif : « ${ban.reason} ». Vous ne pouvez pas effectuer de nouvelle réservation.`);
				setSubmitting(false);
				return;
			}

			await createAppointment({
				professional_id: professional.id,
				service_id: selectedService.id,
				client_id: session?.user.id,
				client_name: values.clientName,
				client_email: values.clientEmail,
				client_phone: values.clientPhone,
				start_time: selectedSlot.start.toISOString(),
				end_time: selectedSlot.end.toISOString(),
			});

			// Envoi email de demande de réservation (en attente de validation par le professionnel).
			// Le serveur construit le mail et ajoute lui-même l'email du professionnel.
			fetch('/api/send-email', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					type: 'reservation_request',
					professionalId: professional.id,
					clientName: values.clientName,
					clientEmail: values.clientEmail,
					serviceName: selectedService.name,
					dateLabel: formatSlot(selectedSlot),
				})
			}).catch(err => console.error("Erreur d'envoi d'email de confirmation:", err));

			setSuccess(true);
			reset();
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Une erreur est survenue, ce créneau n'est peut-être plus disponible.",
			);
			// Recharge les créneaux au cas où celui choisi vient d'être pris entre-temps.
			await handleShowAvailabilities();
		} finally {
			setSubmitting(false);
		}
	}

	return {
		professional,
		services,
		selectedServiceId,
		setSelectedServiceId,
		selectedDate,
		setSelectedDate,
		slots,
		setSlots,
		slotsLoading,
		selectedSlot,
		setSelectedSlot,
		loading,
		submitting,
		error,
		success,
		register,
		handleSubmit,
		errors,
		selectedService,
		handleShowAvailabilities,
		onSubmit,
	};
}
