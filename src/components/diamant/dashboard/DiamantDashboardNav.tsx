import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Avatar } from './kit/primitives';
import { pagesVisibles } from './kit/pagesPro';
import { supabase } from '@/lib/supabase';
import { LogOut, Lock } from 'lucide-react';
import { getActiveProRole, getRealProRole, setActiveProRole, getProSession, clearProSession, loadProContext, type ProRole } from '@/lib/permissions';

interface DiamantDashboardNavProps {
	basePath: string;
}

export default function DiamantDashboardNav({ basePath }: DiamantDashboardNavProps) {
	// Lus après le montage : le rendu serveur n'a ni l'URL du client ni le localStorage
	const [currentPath, setCurrentPath] = React.useState('');
	const [unreadCount, setUnreadCount] = React.useState(0);
	const [role, setRole] = React.useState<ProRole>('admin');
	const [realRole, setRealRole] = React.useState<ProRole | null>(null);
	const [proUser, setProUser] = React.useState<ReturnType<typeof getProSession>>(null);
	const reduit = useReducedMotion();

	// Espace pro réservé aux comptes connectés : sans session, renvoi vers la connexion (qui propose
	// l'accès au compte de démonstration) ; compte client connecté, renvoi vers son espace client.
	React.useEffect(() => {
		let cancelled = false;
		(async () => {
			const session = await supabase.auth.getSession().then((r) => r.data.session).catch(() => null);
			if (cancelled) return;
			if (!session) {
				window.location.href = `${basePath}/connexion`;
				return;
			}
			if (!getRealProRole()) {
				const ctx = await loadProContext();
				if (!cancelled && !ctx) window.location.href = `${basePath}/espace-client`;
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [basePath]);

	React.useEffect(() => {
		setCurrentPath(window.location.pathname);
		setProUser(getProSession());
		setRole(getActiveProRole());
		setRealRole(getRealProRole());

		async function checkUnread() {
			try {
				let total = 0;
				if (typeof window !== 'undefined') {
					const saved = localStorage.getItem('diamant_conversations_meta');
					if (saved) {
						const parsed = JSON.parse(saved);
						for (const k in parsed) {
							if (parsed[k]?.unread_by_pro) total += parsed[k].unread_by_pro;
						}
					}
				}
				setUnreadCount(total);
			} catch (e) {}
		}

		checkUnread();

		const onMsgUpdate = () => checkUnread();
		const onRoleChange = (e: any) => {
			if (e.detail?.role) setRole(e.detail.role);
			setProUser(getProSession());
			setRealRole(getRealProRole());
			// La session (nom, email) est enregistrée juste après l'événement : relecture au tour suivant.
			window.setTimeout(() => setProUser(getProSession()), 0);
		};

		window.addEventListener('diamant:new-message', onMsgUpdate);
		window.addEventListener('diamant:messages-read', onMsgUpdate);
		window.addEventListener('storage', onMsgUpdate);
		window.addEventListener('pro:role-changed', onRoleChange);

		return () => {
			window.removeEventListener('diamant:new-message', onMsgUpdate);
			window.removeEventListener('diamant:messages-read', onMsgUpdate);
			window.removeEventListener('storage', onMsgUpdate);
			window.removeEventListener('pro:role-changed', onRoleChange);
		};
	}, []);

	function handleSwitchRole(newRole: ProRole) {
		setActiveProRole(newRole);
		setRole(newRole);

		// Si l'utilisateur est sur une page interdite à l'employé, on le redirige vers le planning
		if (newRole === 'employee') {
			const forbidden = ['/dashboard/services', '/dashboard/statistiques', '/dashboard/droits', '/dashboard'].map(p => `${basePath}${p}`);
			const isForbidden = forbidden.some(p => currentPath === p || currentPath === `${p}/`);
			if (isForbidden) {
				window.location.href = `${basePath}/dashboard/disponibilites`;
			}
		}
	}

	// Liens visibles selon le rôle actif (liste commune avec la palette : kit/pagesPro.ts).
	// L'employé n'accède qu'au planning, à la clientèle, aux messages et à la recherche ;
	// le mode démo accède à tout en lecture seule.
	const visibleLinks = pagesVisibles(role).map((p) => ({ ...p, href: `${basePath}${p.chemin}`, badge: p.chemin === '/dashboard/messages' ? unreadCount : 0 }));

	async function handleLogout() {
		try {
			await supabase.auth.signOut();
			localStorage.removeItem('diamant_client_avatar');
			clearProSession();
		} catch (e) {
			console.error('Erreur déconnexion:', e);
		}
		window.location.href = `${basePath}/connexion`;
	}

	const libelleRole = role === 'admin' ? 'Gérant' : role === 'demo' ? 'Démo' : 'Employé';

	function lien(link: (typeof visibleLinks)[number]) {
		const isActive = currentPath === link.href || currentPath === `${link.href}/`;
		const Icon = link.icon;
		return (
			<li key={link.href}>
				<a
					href={link.href}
					aria-current={isActive ? 'page' : undefined}
					title={`${link.label} (G puis ${link.touche})`}
					className="dx-nav-lien"
				>
					<Icon size={16} />
					<span className="dx-label flex-1 truncate">{link.label}</span>
					{link.badge > 0 ? (
						<span className="dx-nav-badge" aria-label={`${link.badge} non lu${link.badge > 1 ? 's' : ''}`}>
							{link.badge}
						</span>
					) : null}
				</a>
			</li>
		);
	}

	const quotidien = visibleLinks.filter((l) => l.groupe === 'quotidien');
	const gestion = visibleLinks.filter((l) => l.groupe === 'gestion');

	return (
		<nav className="flex flex-1 flex-col" aria-label="Espace pro">
			{/* Compte et aperçu du rôle (le rôle réel vient de my_pro_context) */}
			<div className="dx-si-deplie mb-4 px-1.5 pt-1">
				<div className="flex items-center gap-2.5">
					<Avatar nom={proUser?.name || 'Équipe'} taille={28} ton="encre" />
					<div className="min-w-0 flex-1 leading-tight">
						<p className="truncate text-[0.8125rem] font-semibold text-dx-encre">{proUser?.name || 'Espace pro'}</p>
						<p className="truncate text-xs text-dx-gris">{libelleRole}</p>
					</div>
				</div>
				{realRole === 'admin' && (
					<div className="mt-3">
						<p id="dx-nav-role" className="mb-1.5 text-xs text-dx-gris">Voir l'espace en tant que</p>
						<div role="radiogroup" aria-labelledby="dx-nav-role" className="dx-segments grid w-full grid-cols-3">
							{([
								{ r: 'admin', label: 'Admin', title: 'Accès Administrateur complet' },
								{ r: 'employee', label: 'Employé', title: 'Accès Employé opérationnel' },
								{ r: 'demo', label: 'Démo', title: 'Mode Démo découverte (Lecture seule pour prospects)' },
							] as const).map((o) => {
								const actif = role === o.r;
								return (
									<button
										key={o.r}
										type="button"
										role="radio"
										aria-checked={actif}
										title={o.title}
										onClick={() => handleSwitchRole(o.r)}
										className="dx-segment !px-1 !text-xs text-center"
									>
										{actif && (
											<motion.span
												layoutId="dx-nav-role-fond"
												className="dx-segment-fond"
												transition={reduit ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40 }}
											/>
										)}
										{o.label}
									</button>
								);
							})}
						</div>
					</div>
				)}
			</div>

			{/* Barre repliée : seul l'avatar reste */}
			<div className="dx-si-replie mb-4 flex justify-center" title={`${proUser?.name || 'Espace pro'}, ${libelleRole}`}>
				<Avatar nom={proUser?.name || 'Équipe'} taille={28} ton="encre" />
			</div>

			{role === 'demo' && (
				<p className="dx-si-deplie mb-4 flex gap-2 border-l-2 border-dx-encre px-2.5 py-0.5 text-xs leading-snug text-dx-gris">
					<Lock size={13} className="mt-0.5 flex-none text-dx-encre" />
					<span>
						<b className="font-semibold text-dx-encre">Lecture seule.</b> Tout se consulte ; les modifications sont désactivées.
					</span>
				</p>
			)}

			<ul className="flex flex-col gap-px">{quotidien.map(lien)}</ul>

			{gestion.length > 0 && (
				<>
					<p className="dx-rubrique dx-label mb-1 mt-5">Gestion</p>
					<div className="dx-si-replie mx-2 my-3 border-t border-dx-filet" aria-hidden="true" />
					<ul className="flex flex-col gap-px">{gestion.map(lien)}</ul>
				</>
			)}

			<div className="mt-auto pt-6">
				<button
					type="button"
					onClick={handleLogout}
					title="Déconnexion"
					className="dx-nav-lien w-full cursor-pointer text-left hover:!text-dx-alerte"
				>
					<LogOut size={16} />
					<span className="dx-label">Déconnexion</span>
				</button>
			</div>
		</nav>
	);
}
