import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getBannedClientRecord, checkIsClientBannedInDb, type BannedClientRecord } from '@/lib/permissions';
import { LogOut, ArrowRight } from 'lucide-react';

interface DiamantClientBanGuardProps {
	basePath: string;
	children?: React.ReactNode;
}

export default function DiamantClientBanGuard({ basePath, children }: DiamantClientBanGuardProps) {
	const [bannedRecord, setBannedRecord] = useState<BannedClientRecord | null>(() => {
		if (typeof window !== 'undefined') {
			const email = localStorage.getItem('diamant_client_email');
			if (email) {
				return getBannedClientRecord(null, email);
			}
		}
		return null;
	});
	const [loading, setLoading] = useState(false);

	async function checkBanStatus() {
		try {
			const cachedEmail = typeof window !== 'undefined' ? localStorage.getItem('diamant_client_email') : null;
			if (cachedEmail) {
				const fastBan = getBannedClientRecord(null, cachedEmail);
				if (fastBan) {
					setBannedRecord(fastBan);
					if (typeof document !== 'undefined') document.documentElement.classList.add('diamant-client-banned');
					return;
				}
			}
			const { data: { session } } = await supabase.auth.getSession();
			const user = session?.user;
			let ban = getBannedClientRecord(
				user?.id,
				user?.email,
				user?.user_metadata?.full_name || user?.user_metadata?.name
			);

			if (!ban && (user?.id || user?.email || cachedEmail)) {
				const dbBan = await checkIsClientBannedInDb(user?.id, user?.email || cachedEmail);
				if (dbBan) {
					ban = {
						clientId: user?.id || 'unknown',
						clientName: user?.user_metadata?.full_name || user?.user_metadata?.name || 'Client',
						clientEmail: user?.email || cachedEmail,
						reason: dbBan.reason || 'Compte suspendu par l’établissement',
						bannedAt: new Date().toISOString()
					};
				}
			}

			setBannedRecord(ban);
			if (typeof document !== 'undefined') {
				if (ban) {
					document.documentElement.classList.add('diamant-client-banned');
				} else {
					document.documentElement.classList.remove('diamant-client-banned');
				}
			}
		} catch (e) {
			console.error('Erreur vérification ban:', e);
		}
	}

	useEffect(() => {
		checkBanStatus();

		const onBannedUpdate = () => checkBanStatus();
		window.addEventListener('diamant:client-banned', onBannedUpdate);
		window.addEventListener('diamant:client-unbanned', onBannedUpdate);
		window.addEventListener('storage', onBannedUpdate);

		return () => {
			window.removeEventListener('diamant:client-banned', onBannedUpdate);
			window.removeEventListener('diamant:client-unbanned', onBannedUpdate);
			window.removeEventListener('storage', onBannedUpdate);
		};
	}, []);

	async function handleLogout() {
		try {
			await supabase.auth.signOut();
			localStorage.removeItem('diamant_client_avatar');
			localStorage.removeItem('diamant_client_email');
			if (typeof document !== 'undefined') document.documentElement.classList.remove('diamant-client-banned');
		} catch (e) {}
		window.location.href = `${basePath}/connexion`;
	}

	if (loading) {
		return <div className="p-8 text-center text-sm text-dx-gris">Vérification des accès...</div>;
	}

	// Écran de compte suspendu (tour 2) : bloc blanc à filets, motif signalé par un filet rouge à
	// gauche, conséquences en lignes séparées par des filets (plus de rond coloré ni de puces).
	if (bannedRecord) {
		return (
			<div data-ban-guard="true" className="mx-auto max-w-2xl py-6">
				<div className="dx-carte overflow-hidden">
					<div className="border-b border-dx-filet px-6 py-6 sm:px-8">
						<p className="text-sm font-semibold text-dx-alerte">Accès suspendu</p>
						<h2 className="mt-1 font-heading text-[clamp(1.6rem,3vw,2.1rem)] font-normal leading-tight tracking-[-0.025em] text-dx-encre">
							Votre compte a été suspendu
						</h2>
						<p className="mt-3 text-[0.9375rem] leading-relaxed text-dx-encre-2">
							Le salon a bloqué l'accès à votre espace personnel et la prise de rendez-vous en ligne.
						</p>
					</div>

					<div className="space-y-6 px-6 py-6 sm:px-8">
						{/* Motif du bannissement */}
						<div className="border-l-2 border-dx-alerte pl-4">
							<p className="text-sm text-dx-gris">Motif de la suspension</p>
							<p className="mt-1 font-heading text-xl italic text-dx-encre">« {bannedRecord.reason} »</p>
							{bannedRecord.bannedAt && (
								<p className="mt-2 text-xs text-dx-gris">
									Appliquée le {new Date(bannedRecord.bannedAt).toLocaleDateString('fr-FR', {
										day: 'numeric',
										month: 'long',
										year: 'numeric',
										hour: '2-digit',
										minute: '2-digit'
									})}
								</p>
							)}
						</div>

						{/* Conséquences de la mesure */}
						<div>
							<p className="text-sm font-semibold text-dx-encre">Ce que cela change</p>
							<ul className="mt-2 divide-y divide-dx-filet border-y border-dx-filet text-sm text-dx-encre-2">
								<li className="py-2.5">Les pages de votre espace (rendez-vous, historique, fidélité, messagerie, profil) sont verrouillées.</li>
								<li className="py-2.5">Aucune réservation ne peut être confirmée avec ce compte.</li>
								<li className="py-2.5">Pour toute réclamation, contactez directement le salon.</li>
							</ul>
						</div>

						{/* Actions */}
						<div className="flex flex-col gap-2.5 sm:flex-row">
							<a href={`${basePath}/contact`} className="dx-btn dx-btn--ligne">
								<span>Contacter le salon</span>
								<ArrowRight size={14} />
							</a>
							<button type="button" onClick={handleLogout} className="dx-btn dx-btn--danger">
								<LogOut size={14} />
								<span>Se déconnecter</span>
							</button>
						</div>
					</div>
				</div>
			</div>
		);
	}

	return <>{children}</>;
}
