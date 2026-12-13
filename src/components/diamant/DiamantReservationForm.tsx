import { MAX_NAME_LENGTH } from '@/lib/limits';
import { formatSlot, todayISO, useReservation } from '@/lib/useReservation';

// Chargement, créneaux, contrôle du bannissement et envoi : src/lib/useReservation.ts (commun à Premium et Diamant).
export default function ReservationForm() {
	const {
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
	} = useReservation();

	if (loading) {
		return <p className="text-sm text-stone-500">Chargement des disponibilités...</p>;
	}

	if (!professional) {
		return (
			<p className="text-sm text-stone-500">
				La réservation en ligne n'est pas encore disponible. Merci de nous contacter directement.
			</p>
		);
	}

	if (success) {
		return (
			<div className="rounded-xl border border-green-200 bg-green-50 p-6 text-green-800">
				<p className="font-semibold">Demande de réservation envoyée !</p>
				<p className="mt-1 text-sm">Elle est en attente de validation par le professionnel. Vous recevrez un email de confirmation.</p>
			</div>
		);
	}

	return (
		<form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-8">
			{/* Étape 1 : service */}
			<div>
				<p className="flex items-baseline gap-3 border-b border-border pb-3 font-heading text-xl leading-tight text-stone-900"><span className="italic text-primary">01</span>Choisissez une prestation</p>
				<div className="mt-3">
					<select
						value={selectedServiceId}
						onChange={(e) => setSelectedServiceId(e.target.value)}
						className="w-full rounded-xl border border-border bg-stone-50 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-colors text-stone-900"
					>
						<option value="" disabled>Sélectionnez une prestation...</option>
						{services.map((service) => (
							<option key={service.id} value={service.id}>
								{service.name} ({service.duration_minutes} min — {service.price} €)
							</option>
						))}
					</select>
					{services.length === 0 && (
						<p className="mt-2 text-sm text-stone-500">Aucune prestation disponible pour le moment.</p>
					)}
				</div>
			</div>

			{/* Étape 2 : date + créneau */}
			<div>
				<p className="flex items-baseline gap-3 border-b border-border pb-3 font-heading text-xl leading-tight text-stone-900"><span className="italic text-primary">02</span>Choisissez un jour puis un créneau</p>
				<div className="mt-3 flex flex-wrap items-end gap-3">
					<div>
						<label className="text-sm text-stone-700" htmlFor="date">
							Date <span className="text-primary">*</span>
						</label>
						<input
							id="date"
							type="date"
							min={todayISO()}
							value={selectedDate}
							onChange={(e) => {
								setSelectedDate(e.target.value);
								setSlots(null);
								setSelectedSlot(null);
							}}
							className="mt-1 w-full rounded-lg border border-border bg-stone-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
						/>
					</div>
					<button
						type="button"
						onClick={handleShowAvailabilities}
						disabled={slotsLoading}
						className="rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-secondary disabled:opacity-50"
					>
						{slotsLoading ? 'Chargement...' : 'Voir les disponibilités'}
					</button>
				</div>

				{slots !== null && (
					<div className="mt-4 grid gap-2 sm:grid-cols-3">
						{slots.map((slot) => (
							<button
								type="button"
								key={slot.start.toISOString()}
								disabled={slot.isBooked}
								onClick={() => setSelectedSlot(slot)}
								className={`rounded-xl border p-3 text-center text-sm capitalize transition-colors ${
									slot.isBooked
										? 'cursor-not-allowed border-border bg-stone-100 text-stone-400 line-through'
										: selectedSlot?.start.getTime() === slot.start.getTime()
											? 'border-primary bg-primary text-primary-foreground'
											: 'border-border bg-stone-50 hover:bg-stone-100 hover:border-primary/50'
								}`}
							>
								{formatSlot(slot)}
							</button>
						))}
						{slots.length === 0 && (
							<p className="col-span-full text-sm text-stone-500">
								Aucun créneau disponible ce jour-là. Essayez une autre date.
							</p>
						)}
					</div>
				)}
			</div>

			{/* Étape 3 : coordonnées */}
			<div>
				<p className="flex items-baseline gap-3 border-b border-border pb-3 font-heading text-xl leading-tight text-stone-900"><span className="italic text-primary">03</span>Vos coordonnées</p>
				<div className="mt-3 flex flex-col gap-4">
					<div>
						<label className="text-sm text-stone-700" htmlFor="clientName">
							Nom complet <span className="text-primary">*</span>
						</label>
						<input
							id="clientName"
							className="mt-1 w-full rounded-lg border border-border bg-stone-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
							{...register('clientName')}
							maxLength={MAX_NAME_LENGTH}
						/>
						{errors.clientName && <p className="mt-1 text-xs text-red-600">{errors.clientName.message}</p>}
					</div>
					<div>
						<label className="text-sm text-stone-700" htmlFor="clientEmail">
							Email <span className="text-primary">*</span>
						</label>
						<input
							id="clientEmail"
							type="email"
							className="mt-1 w-full rounded-lg border border-border bg-stone-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
							{...register('clientEmail')}
						/>
						{errors.clientEmail && <p className="mt-1 text-xs text-red-600">{errors.clientEmail.message}</p>}
					</div>
					<div>
						<label className="text-sm text-stone-700" htmlFor="clientPhone">
							Téléphone (optionnel)
						</label>
						<input
							id="clientPhone"
							className="mt-1 w-full rounded-lg border border-border bg-stone-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
							{...register('clientPhone')}
						/>
					</div>
				</div>
			</div>

			{error && <p className="text-sm text-red-600">{error}</p>}

			<button
				type="submit"
				disabled={!selectedService || !selectedSlot || submitting}
				className="min-h-[52px] rounded-full bg-primary px-6 py-3 text-[0.9875rem] font-semibold text-primary-foreground transition-colors hover:bg-[#8c3d1d] disabled:cursor-not-allowed disabled:opacity-50"
			>
				{submitting ? 'Confirmation en cours...' : 'Confirmer la réservation'}
			</button>
		</form>
	);
}

