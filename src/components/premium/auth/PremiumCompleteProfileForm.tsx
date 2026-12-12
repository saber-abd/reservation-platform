import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { enrollClientInDemo, getDemoTag } from '@/lib/queries';
import { ArrowRight, Phone, User, Mail } from 'lucide-react';
import { MAX_NAME_LENGTH } from '@/lib/limits';
import { AVATARS, AvatarDisplay } from '@/components/premium/ui/PremiumAvatarPicker';

/** Avatar local de la démo attribué d'après le nom (toujours le même pour un même nom). */
function avatarParDefaut(nom: string): string {
	let h = 0;
	for (const c of nom) h = (h * 31 + c.charCodeAt(0)) >>> 0;
	return AVATARS[h % AVATARS.length].key;
}

interface CompleteProfileFormProps {
	user: any;
	targetDemo: string;
	onCompleted?: () => void;
}

export default function CompleteProfileForm({ user, targetDemo, onCompleted }: CompleteProfileFormProps) {
	const meta = user?.user_metadata || {};
	const demoTag = getDemoTag(targetDemo);

	const initialFullName = meta.full_name || meta.name || '';
	const initialEmail = user?.email || '';
	// Photo du compte Google si elle existe, sinon un avatar de la série Premium (public/images/premium/avatars/).
	const initialAvatar = meta.avatar_url || meta.picture || avatarParDefaut(initialFullName || 'Client');

	const [fullName, setFullName] = useState(initialFullName);
	const [phone, setPhone] = useState('');
	const [preferences, setPreferences] = useState('');
	const [avatarUrl] = useState(initialAvatar);
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError(null);

		if (!fullName.trim()) {
			setError('Veuillez renseigner votre prénom et nom.');
			return;
		}

		if (!phone.trim()) {
			setError('Veuillez renseigner votre numéro de téléphone pour vos rappels de rendez-vous.');
			return;
		}

		setSubmitting(true);
		try {
			// Enrôler le client dans la base de données
			const client = await enrollClientInDemo(user.id, demoTag, {
				full_name: fullName.trim(),
				email: initialEmail,
				phone: phone.trim(),
				avatar_url: avatarUrl
			});

			// Enregistrer les préférences en BDD ou cache local
			if (preferences.trim()) {
				try {
					localStorage.setItem(`premium_pref_${user.id}`, preferences.trim());
					await supabase
						.from('clients')
						.update({ preferences: preferences.trim() })
						.eq('id', user.id);
				} catch (prefErr) {}
			}

			// Mettre à jour les métadonnées de session locale
			if (typeof window !== 'undefined') {
				if (initialEmail) localStorage.setItem('premium_client_email', initialEmail);
				if (avatarUrl) localStorage.setItem('premium_client_avatar', avatarUrl);
			}

			if (onCompleted) {
				onCompleted();
			} else {
				window.location.replace(`${targetDemo}/espace-client`);
			}
		} catch (err: any) {
			console.error('Erreur finalisation profil:', err);
			setError(err?.message || "Une erreur est survenue lors de l'enregistrement de votre profil.");
			setSubmitting(false);
		}
	}

	return (
		<div className="w-full max-w-md mx-auto animate-in fade-in zoom-in-95 duration-300">
			<div className="text-center mb-6">
				<div className="mx-auto mb-4 w-fit">
					<AvatarDisplay avatarKey={avatarUrl} size={80} />
				</div>
				<h2 className="text-2xl font-black text-stone-900 tracking-tight">Finaliser votre compte</h2>
				<p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
					Quelques informations complémentaires pour préparer au mieux vos futures réservations et vos rappels de rendez-vous.
				</p>
			</div>

			<form onSubmit={handleSubmit} className="space-y-4">
				{error && (
					<div className="rounded-[2px] bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 font-medium">
						{error}
					</div>
				)}

				<div>
					<label className="text-sm font-semibold text-stone-700 block mb-1">
						Prénom & Nom <span className="text-primary">*</span>
					</label>
					<div className="relative">
						<User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
						<input 
							type="text" 
							required
							value={fullName}
							maxLength={MAX_NAME_LENGTH}
							onChange={e => setFullName(e.target.value)}
							placeholder="Ex : Sarah Bernard"
							className="w-full pl-9 pr-3.5 py-2.5 rounded-[2px] border border-stone-200 bg-stone-50 text-sm text-stone-900 focus:bg-white focus:border-primary focus:outline-none transition-all"
						/>
					</div>
				</div>

				<div>
					<label className="text-sm font-semibold text-stone-700 block mb-1">
						Adresse Email
					</label>
					<div className="relative">
						<Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
						<input 
							type="email" 
							disabled
							value={initialEmail}
							className="w-full pl-9 pr-3.5 py-2.5 rounded-[2px] border border-stone-200 bg-stone-100 text-sm text-stone-500 cursor-not-allowed"
						/>
					</div>
				</div>

				<div>
					<label className="text-sm font-semibold text-stone-700 block mb-1">
						Numéro de Téléphone <span className="text-primary">*</span>
					</label>
					<div className="relative">
						<Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
						<input 
							type="tel" 
							required
							value={phone}
							onChange={e => setPhone(e.target.value)}
							placeholder="Ex : 06 12 34 56 78"
							className="w-full pl-9 pr-3.5 py-2.5 rounded-[2px] border border-stone-200 bg-stone-50 text-sm text-stone-900 focus:bg-white focus:border-primary focus:outline-none transition-all"
						/>
					</div>
					<p className="text-[11px] text-stone-400 mt-1">Utilisé pour la confirmation et les rappels de vos rendez-vous.</p>
				</div>

				<div>
					<label className="text-sm font-semibold text-stone-700 block mb-1">
						Votre véhicule (Optionnel)
					</label>
					<div className="relative">
						<textarea 
							rows={2}
							value={preferences}
							onChange={e => setPreferences(e.target.value)}
							placeholder="Marque, modèle, année, remarques particulières..."
							className="w-full px-3.5 py-2 rounded-[2px] border border-stone-200 bg-stone-50 text-xs text-stone-900 focus:bg-white focus:border-primary focus:outline-none transition-all resize-none"
						/>
					</div>
				</div>

				<button
					type="submit"
					disabled={submitting}
					className="w-full mt-2 py-3 px-5 rounded-[2px] bg-primary text-white font-bold text-sm hover:bg-primary/90 active:scale-[0.99] transition-all shadow-xs cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
				>
					{submitting ? (
						<span>Enregistrement en cours...</span>
					) : (
						<>
							<span>Continuer vers mon espace</span>
							<ArrowRight size={15} />
						</>
					)}
				</button>
			</form>
		</div>
	);
}
