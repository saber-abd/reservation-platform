// Navigation de l'espace client Diamant (tour 2) : liste sobre dans la barre latérale, barre
// d'onglets blanche à filet en bas de l'écran sur téléphone (classes .dx-c-*). Même logique que
// l'ancienne version (dashboard/DiamantClientNav) : vérification du bannissement, déconnexion,
// mêmes clés localStorage et mêmes événements window.
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/lib/supabase';
import { Calendar, History, Star, MessageSquare, User, LogOut, Lock } from 'lucide-react';
import { getBannedClientRecord, type BannedClientRecord } from '@/lib/permissions';

interface DiamantClientNavProps {
	basePath: string;
}

export default function DiamantClientNav({ basePath }: DiamantClientNavProps) {
	// URL et localStorage lus après le montage : les lire pendant le rendu donnait un HTML
	// serveur différent de celui du navigateur (avertissement d'hydratation React).
	const [currentPath, setCurrentPath] = useState('');
	const [bannedRecord, setBannedRecord] = useState<BannedClientRecord | null>(null);
	const [cible, setCible] = useState<HTMLElement | null>(null);

	useEffect(() => {
		setCurrentPath(window.location.pathname);
		setCible(document.body);
		const email = localStorage.getItem('diamant_client_email');
		if (email) setBannedRecord(getBannedClientRecord(null, email));
	}, []);

	useEffect(() => {
		async function checkBan() {
			try {
				const email = localStorage.getItem('diamant_client_email');
				if (email) {
					const fastBan = getBannedClientRecord(null, email);
					if (fastBan) {
						setBannedRecord(fastBan);
						return;
					}
				}
				const { data: { session } } = await supabase.auth.getSession();
				const user = session?.user;
				const ban = getBannedClientRecord(
					user?.id,
					user?.email,
					user?.user_metadata?.full_name || user?.user_metadata?.name
				);
				setBannedRecord(ban);
			} catch (e) {}
		}

		checkBan();

		const onBannedUpdate = () => checkBan();
		window.addEventListener('diamant:client-banned', onBannedUpdate);
		window.addEventListener('diamant:client-unbanned', onBannedUpdate);
		window.addEventListener('storage', onBannedUpdate);

		return () => {
			window.removeEventListener('diamant:client-banned', onBannedUpdate);
			window.removeEventListener('diamant:client-unbanned', onBannedUpdate);
			window.removeEventListener('storage', onBannedUpdate);
		};
	}, []);

	// court : libellé de la barre d'onglets du téléphone.
	const links = [
		{ href: `${basePath}/espace-client`, label: 'Mes rendez-vous', court: 'Rendez-vous', icon: Calendar },
		{ href: `${basePath}/espace-client/historique`, label: 'Historique', court: 'Historique', icon: History },
		{ href: `${basePath}/espace-client/fidelite`, label: 'Fidélité', court: 'Fidélité', icon: Star },
		{ href: `${basePath}/espace-client/messages`, label: 'Messagerie', court: 'Messages', icon: MessageSquare },
		{ href: `${basePath}/espace-client/profil`, label: 'Mon profil', court: 'Profil', icon: User },
	];

	async function handleLogout() {
		try {
			await supabase.auth.signOut();
			localStorage.removeItem('diamant_client_avatar');
			localStorage.removeItem('diamant_client_email');
			if (typeof document !== 'undefined') document.documentElement.classList.remove('diamant-client-banned');
		} catch (e) {
			console.error('Erreur déconnexion:', e);
		}
		window.location.href = `${basePath}/connexion`;
	}

	return (
		<nav className="flex flex-1 flex-col gap-5" aria-label="Espace client">
			{bannedRecord && (
				<div className="dx-si-deplie dx-bandeau text-xs" data-ton="alerte">
					<p>
						<b className="block">Compte suspendu</b>
						Accès verrouillé.
						<span className="mt-1 block line-clamp-3">Motif : « {bannedRecord.reason} »</span>
					</p>
				</div>
			)}

			<div className="flex flex-col gap-px">
				{links.map((link) => {
					const isActive = currentPath === link.href || currentPath === `${link.href}/`;
					const Icon = link.icon;

					if (bannedRecord) {
						return (
							<div
								key={link.href}
								aria-disabled="true"
								title={`Accès verrouillé. Motif : ${bannedRecord.reason}`}
								className="dx-nav-lien cursor-not-allowed select-none opacity-50"
							>
								<Icon size={16} />
								<span className="dx-label flex-1 truncate line-through">{link.label}</span>
								<Lock size={13} className="dx-label !text-dx-alerte" />
							</div>
						);
					}

					return (
						<a key={link.href} href={link.href} aria-current={isActive ? 'page' : undefined} title={link.label} className="dx-nav-lien">
							<Icon size={16} />
							<span className="dx-label flex-1 truncate">{link.label}</span>
						</a>
					);
				})}
			</div>

			<div className="mt-auto border-t border-dx-filet pt-3">
				<button
					type="button"
					onClick={handleLogout}
					title="Déconnexion"
					className={bannedRecord ? 'dx-btn dx-btn--danger w-full' : 'dx-nav-lien w-full cursor-pointer text-left hover:!text-dx-alerte'}
				>
					<LogOut size={16} />
					<span className="dx-label">Déconnexion</span>
				</button>
			</div>

			{/* Barre d'onglets du bas, sur téléphone (hors du tiroir, qui est transformé) */}
			{cible && !bannedRecord &&
				createPortal(
					<nav className="dx-c-onglets md:hidden" aria-label="Espace client (raccourcis)">
						{links.map((link) => {
							const isActive = currentPath === link.href || currentPath === `${link.href}/`;
							const Icon = link.icon;
							return (
								<a key={link.href} href={link.href} aria-current={isActive ? 'page' : undefined}>
									<Icon size={19} strokeWidth={isActive ? 2.1 : 1.7} />
									<span>{link.court}</span>
								</a>
							);
						})}
					</nav>,
					cible
				)}
		</nav>
	);
}
