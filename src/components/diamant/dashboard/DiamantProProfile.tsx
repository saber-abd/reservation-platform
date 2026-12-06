import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { getPrimaryProfessional, getDemoTag, type Professional } from '@/lib/queries';
import { getActiveProRole, type ProRole } from '@/lib/permissions';
import { User, Mail, Phone, MapPin, Building2, Save, CreditCard, RefreshCw, Camera, Lock } from 'lucide-react';
import { AvatarDisplay } from '@/components/diamant/ui/DiamantAvatarPicker';
import AvatarPicker from '@/components/diamant/ui/DiamantAvatarChoix';
import { EnChargement, Squelette } from './kit/primitives';
import { avertirLectureSeule, confirmer, informer, signalerErreur } from './kit/notifier';

export default function DiamantProProfile() {
	const [pro, setPro] = useState<Professional | null>(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [successMsg, setSuccessMsg] = useState('');
	const [errorMsg, setErrorMsg] = useState('');
	const [role, setRole] = useState<ProRole>('admin');
	// Photo de l'établissement : valeur de professionals.avatar_url (avatar dessiné, photo importée ou ancienne URL).
	const [avatar, setAvatar] = useState<string | null>(null);
	const [choixAvatar, setChoixAvatar] = useState(false);

	// FormData
	const [businessName, setBusinessName] = useState('');
	const [name, setName] = useState('');
	const [email, setEmail] = useState('');
	const [phone, setPhone] = useState('');
	const [address, setAddress] = useState('');

	useEffect(() => {
		setRole(getActiveProRole());
		const onRoleChange = (e: any) => {
			if (e.detail?.role) setRole(e.detail.role);
		};
		window.addEventListener('pro:role-changed', onRoleChange);

		async function fetchPro() {
			try {
				const tag = getDemoTag();
				let p = null;
				try {
					p = await getPrimaryProfessional(tag);
				} catch (e) {
					console.warn("Could not fetch primary professional:", e);
				}

				// Check local storage for overrides
				const localDataStr = typeof window !== 'undefined' ? localStorage.getItem('diamant_pro_profile') : null;
				let localData = null;
				if (localDataStr) {
					try {
						localData = JSON.parse(localDataStr);
					} catch (e) {}
				}

				// Check cookie as fallback
				let cookieBusinessName = null;
				if (typeof document !== 'undefined') {
					const match = document.cookie.match(/(^|;)\s*diamant_business_name=([^;]+)/);
					if (match) cookieBusinessName = decodeURIComponent(match[2]);
				}

				const resolvedBusinessName = localData?.business_name ?? cookieBusinessName ?? p?.business_name ?? "On'hair";
				const resolvedName = localData?.name ?? p?.name ?? 'Alexandre de Paris';
				const resolvedEmail = localData?.email ?? p?.email ?? 'contact@prestige-diamant.fr';
				const resolvedPhone = localData?.phone ?? p?.phone ?? '01 42 68 55 00';
				const resolvedAddress = localData?.address ?? p?.address ?? '18 Place Vendôme, 75001 Paris';

				setBusinessName(resolvedBusinessName);
				setName(resolvedName);
				setEmail(resolvedEmail);
				setPhone(resolvedPhone);
				setAddress(resolvedAddress);

				if (p) {
					setPro(p);
					setAvatar(p.avatar_url ?? null);
				} else {
					// Fallback pro object for demo mode
					setPro({
						id: 'demo-pro-diamant',
						user_id: 'demo-user-diamant',
						business_name: resolvedBusinessName,
						activity: 'Haute Coiffure & Soins Précieux',
						description: 'Salon de prestige dédié à l\'élégance.',
						phone: resolvedPhone,
						email: resolvedEmail,
						address: resolvedAddress,
						logo_url: null,
						avatar_url: null,
						opening_hours: null,
						tag_bd: tag
					});
				}
			} catch (err) {
				console.error(err);
			} finally {
				setLoading(false);
			}
		}
		fetchPro();
	}, []);

	async function handleSave(e: React.FormEvent) {
		e.preventDefault();

		if (role === 'employee' || role === 'demo') {
			setErrorMsg("Action désactivée : modifications non autorisées dans ce mode.");
			avertirLectureSeule("Action désactivée : modifications non autorisées dans ce mode.");
			return;
		}

		setSaving(true);
		setSuccessMsg('');
		setErrorMsg('');

		try {
			// 1. Save locally to persist across reloads
			localStorage.setItem('diamant_pro_profile', JSON.stringify({
				business_name: businessName,
				name, email, phone, address
			}));

			// 2. Set cookie for immediate SSR sync across all site pages
			document.cookie = `diamant_business_name=${encodeURIComponent(businessName)}; path=/; max-age=31536000; SameSite=Lax`;

			// 3. Immediately update all elements with data-diamant-business-name in current DOM
			document.querySelectorAll('[data-diamant-business-name]').forEach((el) => {
				el.textContent = businessName;
			});

			// 4. Dispatch custom event for any listening components
			window.dispatchEvent(new CustomEvent('diamant:profile-updated', {
				detail: { business_name: businessName }
			}));

			// 5. Try to save to DB (may fail if RLS is enabled without auth in demo mode)
			if (pro && pro.id !== 'demo-pro-diamant') {
				await supabase
					.from('professionals')
					.update({
						business_name: businessName,
						name: name,
						email: email,
						phone: phone,
						address: address
					})
					.eq('id', pro.id);
			}

		} catch (err: any) {
			console.warn("DB update failed (likely RLS), but saved locally.", err);
		} finally {
			setSuccessMsg('Profil et nom de l\'établissement mis à jour avec succès.');
			confirmer('Profil et nom de l\'établissement mis à jour avec succès.');
			
			// MAJ locale state
			if (pro) {
				setPro({
					...pro,
					business_name: businessName,
					name, email, phone, address
				});
			}

			setSaving(false);
			setTimeout(() => setSuccessMsg(''), 3000);
		}
	}

	// Enregistre la photo dans professionals.avatar_url (admin seulement ; démo et employé en lecture seule).
	async function handleAvatar(valeur: string) {
		if (role === 'employee' || role === 'demo') {
			avertirLectureSeule();
			return;
		}
		const precedent = avatar;
		setAvatar(valeur);
		try {
			if (pro && pro.id !== 'demo-pro-diamant') {
				const { error } = await supabase.from('professionals').update({ avatar_url: valeur }).eq('id', pro.id);
				if (error) throw error;
				setPro({ ...pro, avatar_url: valeur });
			}
			// L'en-tête du site écoute cet événement pour rafraîchir l'avatar affiché.
			window.dispatchEvent(new CustomEvent('diamant:avatar-changed', { detail: { avatarUrl: valeur } }));
			confirmer("Photo de l'établissement mise à jour.");
		} catch (err) {
			console.error(err);
			setAvatar(precedent);
			signalerErreur("La photo n'a pas pu être enregistrée.");
		}
	}

	function handleBilling() {
		informer('Fonctionnalité "Gérer la facturation" à venir très prochainement !');
	}

	const lectureSeule = role === 'employee' || role === 'demo';

	if (loading) {
		return (
			<EnChargement label="Chargement du profil..." className="max-w-4xl space-y-6">
				<Squelette className="h-24 w-full" />
				<Squelette className="h-[320px] w-full" />
				<Squelette className="h-24 w-full" />
			</EnChargement>
		);
	}

	const champs: { id: string; label: string; icon: typeof User; value: string; set: (v: string) => void; type?: string; large?: boolean }[] = [
		{ id: 'pro-etab', label: "Nom de l'établissement", icon: Building2, value: businessName, set: setBusinessName },
		{ id: 'pro-nom', label: 'Nom du gérant ou praticien', icon: User, value: name, set: setName },
		{ id: 'pro-adresse', label: 'Adresse postale', icon: MapPin, value: address, set: setAddress, large: true },
		{ id: 'pro-tel', label: 'Téléphone', icon: Phone, value: phone, set: setPhone, type: 'tel' },
		{ id: 'pro-email', label: 'Email de contact', icon: Mail, value: email, set: setEmail, type: 'email' },
	];

	// Une rubrique de réglages : intitulé et explication à gauche, contenu à droite (sur bureau).
	const rubrique = (titre: string, texte: string, contenu: React.ReactNode) => (
		<section className="grid gap-4 border-t border-dx-filet py-7 first:border-t-0 first:pt-0 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10">
			<div>
				<h2 className="dx-h2">{titre}</h2>
				<p className="mt-1 text-[0.8125rem] leading-relaxed text-dx-gris">{texte}</p>
			</div>
			<div className="min-w-0">{contenu}</div>
		</section>
	);

	return (
		<div className="max-w-4xl">
			{/* Lecture seule : employé ou compte de démonstration */}
			{lectureSeule && (
				<div className="dx-bandeau mb-8" data-ton={role === 'demo' ? 'lecture' : 'attente'}>
					<Lock size={15} className="mt-0.5 flex-none" />
					<p>
						<b>{role === 'demo' ? 'Lecture seule.' : 'Modification réservée au gérant.'}</b>{' '}
						{role === 'demo'
							? 'Tout se consulte ; les modifications sont désactivées sur le compte de démonstration.'
							: "Les droits Employé ne permettent pas de modifier les informations de l'établissement."}
					</p>
				</div>
			)}

			{rubrique(
				'Identité',
				'Le nom et la photo de l’établissement.',
				<div className="flex items-center gap-4">
					<AvatarDisplay avatarKey={avatar} nom={businessName || name || 'O'} size={56} className="!bg-dx-encre !text-dx-creme" />
					<div className="min-w-0 flex-1">
						<p className="truncate text-[0.9375rem] font-semibold text-dx-encre">{businessName || 'Mon établissement'}</p>
						<p className="mt-0.5 text-[0.8125rem] text-dx-gris">{pro?.description || 'Professionnel'}</p>
					</div>
					<button
						type="button"
						onClick={() => setChoixAvatar(true)}
						className="dx-btn dx-btn--sm dx-btn--ligne shrink-0"
						aria-label="Changer la photo de l'établissement"
						title={lectureSeule ? 'Photo (lecture seule)' : 'Changer la photo'}
					>
						{lectureSeule ? <Lock size={14} /> : <Camera size={14} />}
						<span className="hidden sm:inline">Changer la photo</span>
					</button>
				</div>
			)}

			{rubrique(
				'Informations publiques',
				'Les coordonnées de l’établissement.',
				<form onSubmit={handleSave}>
					<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
						{champs.map((c) => {
							const Icon = c.icon;
							return (
								<div key={c.id} className={c.large ? 'md:col-span-2' : ''}>
									<label htmlFor={c.id} className="dx-champ-label flex items-center gap-1.5">
										<Icon size={13} className="text-dx-sable" /> {c.label}
									</label>
									<input
										id={c.id}
										type={c.type || 'text'}
										disabled={lectureSeule}
										value={c.value}
										onChange={(e) => c.set(e.target.value)}
										className="dx-champ"
									/>
								</div>
							);
						})}
					</div>

					<div className="mt-5 flex items-center justify-end gap-3">
						{lectureSeule ? (
							<span className="inline-flex items-center gap-2 text-[0.8125rem] text-dx-gris">
								<Lock size={13} />
								{role === 'demo' ? 'Lecture seule (compte de démonstration)' : "Modification réservée à l'administrateur"}
							</span>
						) : (
							<button type="submit" disabled={saving} className="dx-btn">
								{saving ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
								{saving ? 'Enregistrement...' : 'Enregistrer'}
							</button>
						)}
					</div>
				</form>
			)}

			{rubrique(
				'Abonnement',
				'La formule du site et la facturation.',
				<div className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-dx-filet px-4 py-3.5">
					<div>
						<p className="text-[0.9375rem] font-semibold text-dx-encre">Plan Prestige</p>
						<p className="mt-0.5 text-[0.8125rem] text-dx-gris">
							<span className="font-medium text-dx-ok">Actif.</span> Toutes les fonctionnalités sont activées.
						</p>
					</div>
					<button type="button" onClick={handleBilling} className="dx-btn dx-btn--sm dx-btn--ligne">
						<CreditCard size={14} /> Gérer la facturation
					</button>
				</div>
			)}

			<AvatarPicker
				ouvert={choixAvatar}
				onClose={() => setChoixAvatar(false)}
				value={avatar}
				onChange={handleAvatar}
				lectureSeule={lectureSeule}
				onLectureSeule={() =>
					avertirLectureSeule(role === 'demo' ? undefined : "Modification réservée à l'administrateur.")
				}
			/>
		</div>
	);
}
