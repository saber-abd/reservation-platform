// Profil du client (espace client Diamant, tour 2) : fiche à filets à gauche, formulaire à droite,
// libellés en casse normale. Même chargement, même enregistrement (table clients, clés
// localStorage diamant_client_avatar et diamant_pref_<id>, événement diamant:avatar-changed)
// que l'ancienne version (dashboard/DiamantClientProfile).
import React, { useState, useEffect } from 'react';
import { RefreshCw, Camera, Check } from 'lucide-react';
import { EnChargement, Squelette } from '@/components/diamant/dashboard/kit/primitives';
import { confirmer, signalerErreur } from '@/components/diamant/dashboard/kit/notifier';
import { AvatarDisplay } from '@/components/diamant/ui/DiamantAvatarPicker';
import AvatarPicker from '@/components/diamant/ui/DiamantAvatarChoix';
import { supabase } from '@/lib/supabase';

export default function DiamantClientProfile() {
	const [saving, setSaving] = useState(false);
	const [loading, setLoading] = useState(true);
	const [successMsg, setSuccessMsg] = useState('');
	const [showAvatarSelector, setShowAvatarSelector] = useState(false);
	// Valeur de clients.avatar_url : avatar dessiné, photo importée ou ancienne URL (voir DiamantAvatarPicker).
	const [avatar, setAvatar] = useState<string | null>(null);

	// Données du formulaire réelles (sans données factices)
	const [firstName, setFirstName] = useState('');
	const [lastName, setLastName] = useState('');
	const [email, setEmail] = useState('');
	const [phone, setPhone] = useState('');
	const [preferences, setPreferences] = useState('');

	// Statistiques réelles depuis la base de données
	const [pastCount, setPastCount] = useState<number>(0);
	const [lastVisit, setLastVisitDate] = useState<string | null>(null);
	const [memberSince, setMemberSince] = useState<string>('');

	useEffect(() => {
		async function fetchProfile() {
			try {
				const { data: { session } } = await supabase.auth.getSession();
				if (!session?.user) {
					setLoading(false);
					return;
				}

				const user = session.user;
				setEmail(user.email || '');

				// 1. Charger la fiche client depuis Supabase
				const { data: clientData } = await supabase
					.from('clients')
					.select('*')
					.eq('id', user.id)
					.maybeSingle();

				const rawName = clientData?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || '';
				if (rawName) {
					const nameParts = rawName.trim().split(' ');
					setFirstName(nameParts[0] || '');
					setLastName(nameParts.slice(1).join(' ') || '');
				}

				// Téléphone : uniquement la vraie valeur en BDD (pas de 06 12 34 56 78 par défaut)
				setPhone(clientData?.phone || '');

				// Préférences capillaires
				const savedPref = clientData?.preferences || (typeof window !== 'undefined' ? localStorage.getItem(`diamant_pref_${user.id}`) : '');
				setPreferences(savedPref || '');

				// Avatar
				const avatar = clientData?.avatar_url || user.user_metadata?.avatar_url || user.user_metadata?.picture || null;
				setAvatar(avatar);

				// Membre depuis
				const createdAtStr = clientData?.created_at || user.created_at;
				if (createdAtStr) {
					const d = new Date(createdAtStr);
						setMemberSince(d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));
				}

				// 2. Charger les vraies statistiques de rendez-vous en BD
				const { data: apts, count } = await supabase
					.from('appointments')
					.select('id, start_time, status', { count: 'exact' })
					.eq('client_id', user.id)
					.lt('start_time', new Date().toISOString())
					.order('start_time', { ascending: false });

				const realPastCount = count || (apts?.length ?? 0);
				setPastCount(realPastCount);

				if (apts && apts.length > 0) {
					const d = new Date(apts[0].start_time);
					setLastVisitDate(d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }));
				} else {
					setLastVisitDate(null);
				}
			} catch (e) {
				console.error('Erreur chargement profil client:', e);
			} finally {
				setLoading(false);
			}
		}

		fetchProfile();
	}, []);

	async function handleSave(e: React.FormEvent) {
		e.preventDefault();
		setSaving(true);
		setSuccessMsg('');

		try {
			const { data: { session } } = await supabase.auth.getSession();
			if (!session?.user) return;

			const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
			const avatarUrl = avatar;
			// Champ avatar envoyé seulement s'il y en a un (ne pas effacer une valeur existante).
			const champAvatar = avatarUrl ? { avatar_url: avatarUrl } : {};

			// Mise à jour locale immédiate
			try {
				if (avatarUrl) localStorage.setItem('diamant_client_avatar', avatarUrl);
				localStorage.setItem(`diamant_pref_${session.user.id}`, preferences);
				if (avatarUrl) window.dispatchEvent(new CustomEvent('diamant:avatar-changed', { detail: { avatarUrl } }));
			} catch {}

			// Mise à jour dans Supabase (table clients)
			try {
				await supabase
					.from('clients')
					.update({
						full_name: fullName || 'Client',
						phone: phone.trim() || null,
						...champAvatar,
						preferences: preferences.trim() || null
					})
					.eq('id', session.user.id);
			} catch (dbErr) {
				// Repli sans la colonne preferences si la migration n'a pas encore été passée
				await supabase
					.from('clients')
					.update({
						full_name: fullName || 'Client',
						phone: phone.trim() || null,
						...champAvatar
					})
					.eq('id', session.user.id);
			}

			setSuccessMsg('Vos informations ont été enregistrées avec succès.');
			confirmer('Vos informations ont été enregistrées avec succès.');
		} catch (e) {
			console.error('Erreur sauvegarde profil:', e);
		} finally {
			setSaving(false);
			setTimeout(() => setSuccessMsg(''), 3500);
		}
	}

	// Même enregistrement qu'avant la refonte : cache local, événement pour l'en-tête, colonne clients.avatar_url.
	async function handleAvatarSelect(avatarUrl: string) {
		const precedent = avatar;
		setAvatar(avatarUrl);
		try {
			localStorage.setItem('diamant_client_avatar', avatarUrl);
			window.dispatchEvent(new CustomEvent('diamant:avatar-changed', { detail: { avatarUrl } }));

			const { data: { session } } = await supabase.auth.getSession();
			if (session?.user) {
				const { error } = await supabase
					.from('clients')
					.update({ avatar_url: avatarUrl })
					.eq('id', session.user.id);
				if (error) throw error;
			}
			confirmer('Photo de profil mise à jour.');
		} catch (e) {
			console.error('Erreur mise à jour avatar:', e);
			setAvatar(precedent);
			signalerErreur("La photo de profil n'a pas pu être enregistrée.");
		}
	}

	const displayName = (firstName || lastName) ? `${firstName} ${lastName}`.trim() : 'Mon profil';
	if (loading) {
		return (
			<EnChargement label="Chargement de votre profil..." className="grid grid-cols-1 gap-6 lg:grid-cols-3">
				<Squelette className="h-[360px]" />
				<Squelette className="h-[480px] lg:col-span-2" />
			</EnChargement>
		);
	}

	return (
		<div className="grid grid-cols-1 items-start gap-6 text-dx-encre lg:grid-cols-3">
			{/* Photo de profil et résumé */}
			<section className="dx-carte relative overflow-hidden">
				<div className="flex items-center gap-4 px-5 py-5 sm:px-6 lg:flex-col lg:items-start lg:gap-5">
					<div className="relative h-20 w-20 flex-none lg:h-24 lg:w-24">
						<AvatarDisplay avatarKey={avatar} nom={displayName === 'Mon profil' ? null : displayName} size={96} className="!h-full !w-full" />
						<button
							type="button"
							onClick={() => setShowAvatarSelector(true)}
							className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border border-dx-filet-fort bg-dx-carte text-dx-encre-2 transition-colors hover:text-dx-encre"
							aria-label="Changer de photo de profil"
							title="Changer de photo"
						>
							<Camera size={15} />
						</button>
					</div>
					<div className="min-w-0">
						<h2 className="break-words font-heading text-[1.6rem] font-normal leading-tight tracking-[-0.02em] text-dx-encre">{displayName}</h2>
						<p className="mt-1 text-sm text-dx-gris">{memberSince ? `Membre depuis ${memberSince}` : 'Compte client'}</p>
					</div>
				</div>
				<dl className="divide-y divide-dx-filet border-t border-dx-filet text-sm">
					<div className="flex items-baseline justify-between gap-3 px-5 py-3 sm:px-6">
						<dt className="text-dx-gris">Rendez-vous passés</dt>
						<dd className="dx-tabulaire font-semibold text-dx-encre">{pastCount}</dd>
					</div>
					<div className="flex items-baseline justify-between gap-3 px-5 py-3 sm:px-6">
						<dt className="text-dx-gris">Dernière visite</dt>
						<dd className="font-semibold text-dx-encre">{lastVisit || 'Aucune visite'}</dd>
					</div>
				</dl>

				<AvatarPicker
					ouvert={showAvatarSelector}
					onClose={() => setShowAvatarSelector(false)}
					value={avatar}
					onChange={handleAvatarSelect}
				/>
			</section>

			{/* Informations personnelles */}
			<section className="dx-carte lg:col-span-2" aria-labelledby="dx-infos-perso">
				<div className="border-b border-dx-filet px-5 py-4 sm:px-7">
					<h2 id="dx-infos-perso" className="dx-c-intitule">Informations personnelles</h2>
					<p className="mt-0.5 text-sm text-dx-gris">Le salon s'en sert pour confirmer vos rendez-vous et vous joindre.</p>
				</div>

				<form onSubmit={handleSave}>
					<div className="space-y-5 px-5 py-6 sm:px-7">
						<div className="grid grid-cols-1 gap-5 md:grid-cols-2">
							<div>
								<label htmlFor="cl-prenom" className="dx-champ-label">Prénom</label>
								<input id="cl-prenom" type="text" value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="Votre prénom" className="dx-champ" />
							</div>
							<div>
								<label htmlFor="cl-nom" className="dx-champ-label">Nom</label>
								<input id="cl-nom" type="text" value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Votre nom" className="dx-champ" />
							</div>
						</div>

						<div className="grid grid-cols-1 gap-5 md:grid-cols-2">
							<div>
								<label htmlFor="cl-email" className="dx-champ-label">Adresse e-mail</label>
								<input id="cl-email" type="email" value={email} disabled className="dx-champ" />
								<p className="dx-champ-aide">Identifiant de connexion, non modifiable ici.</p>
							</div>
							<div>
								<label htmlFor="cl-tel" className="dx-champ-label">Téléphone</label>
								<input id="cl-tel" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="06 00 00 00 00" className="dx-champ" />
								<p className="dx-champ-aide">Pour la confirmation de vos rendez-vous.</p>
							</div>
						</div>

						<div>
							<label htmlFor="cl-pref" className="dx-champ-label">Préférences capillaires</label>
							<textarea
								id="cl-pref"
								rows={4}
								value={preferences}
								onChange={e => setPreferences(e.target.value)}
								placeholder="Nature des cheveux, allergies, souhaits pour vos prestations"
								className="dx-champ !resize-none"
							></textarea>
						</div>
					</div>

					<div className="flex flex-wrap items-center justify-end gap-3 border-t border-dx-filet bg-dx-papier px-5 py-3.5 sm:px-7">
						{successMsg && (
							<span className="inline-flex items-center gap-1.5 text-sm font-semibold text-dx-ok" role="status">
								<Check size={15} /> {successMsg}
							</span>
						)}
						<button type="submit" disabled={saving} className="dx-btn">
							{saving && <RefreshCw size={15} className="animate-spin" />}
							<span>{saving ? 'Enregistrement...' : 'Enregistrer'}</span>
						</button>
					</div>
				</form>
			</section>
		</div>
	);
}
