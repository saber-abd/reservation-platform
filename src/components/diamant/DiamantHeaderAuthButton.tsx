/**
 * HeaderAuthButton — composant React hydraté en client:visible : seule l'instance
 * réellement affichée (header desktop ou menu mobile) s'hydrate et ouvre une session Supabase.
 * Affiche soit :
 * - L'avatar + prénom de l'utilisateur connecté (avec menu déconnexion)
 * - Un bouton "Connexion" si non connecté
 */
import { useState } from 'react';
import { useHeaderUser } from '@/lib/useHeaderUser';
import { AvatarDisplay } from '@/components/diamant/ui/DiamantAvatarPicker';

// Session, compte et avatar de l'utilisateur, déconnexion : src/lib/useHeaderUser.ts (commun à Premium et Diamant).
// `dansMenu` : instance du menu mobile ; le menu du compte s'ouvre alors dans le flux (sous le bouton)
// au lieu de flotter par-dessus le lien « Retour au portfolio » et d'être coupé par le menu.
export default function HeaderAuthButton({ basePath = '', dansMenu = false }: { basePath?: string; dansMenu?: boolean }) {
	const [menuOpen, setMenuOpen] = useState(false);
	const { user, loading, effectiveBasePath, handleSignOut } = useHeaderUser('diamant', basePath);

	if (loading) {
		// Skeleton to avoid layout shift
		return <div className="h-10 w-28 animate-pulse rounded-full bg-[#1f1813]/5" />;
	}

	if (!user) {
		return (
			<a
				href={`${effectiveBasePath}/connexion`}
				className="flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-[0.9375rem] font-medium text-[#4a3f37] transition-colors hover:bg-[#1f1813]/5 hover:text-[#1f1813]"
			>
				{/* LogIn icon inline SVG */}
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="16"
					height="16"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
					<polyline points="10 17 15 12 10 7" />
					<line x1="15" y1="12" x2="3" y2="12" />
				</svg>
				Connexion
			</a>
		);
	}

	// Logged in — show avatar + name + dropdown
	const dashboardHref = user.accountType === 'professional' ? `${effectiveBasePath}/dashboard` : `${effectiveBasePath}/espace-client`;
	const firstWord = user.displayName.split(' ')[0] ?? user.displayName;

	return (
		<div className="relative">
			<button
				type="button"
				onClick={() => setMenuOpen((v) => !v)}
				className="flex items-center gap-2 rounded-full px-2 py-1.5 text-sm font-medium text-[#1f1813] transition-colors hover:bg-[#1f1813]/5"
			>
				<AvatarDisplay avatarKey={user.avatarKey} nom={user.displayName} size={32} />
				<span className="hidden sm:block">{firstWord}</span>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
					className="text-stone-400"
				>
					<polyline points="6 9 12 15 18 9" />
				</svg>
			</button>

			{menuOpen && (
				<div
					className={
						dansMenu
							? 'mt-2 w-full max-w-xs overflow-hidden rounded-2xl border border-border bg-card'
							: 'absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-border bg-card shadow-lg'
					}
				>
					<div className="border-b border-border px-4 py-3">
						<p className="text-xs text-stone-500">Connecté en tant que</p>
						<p className="truncate text-sm font-semibold text-stone-900">{user.displayName}</p>
					</div>
					<a
						href={dashboardHref}
						className="block px-4 py-2.5 text-sm text-stone-700 hover:bg-secondary hover:text-primary"
					>
						Mon espace
					</a>
					<button
						type="button"
						onClick={handleSignOut}
						className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
					>
						Se déconnecter
					</button>
				</div>
			)}
		</div>
	);
}
