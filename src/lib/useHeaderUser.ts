/**
 * Utilisateur connecté affiché dans l'en-tête (bouton « Connexion » ou avatar + menu), logique
 * commune aux composants `PremiumHeaderAuthButton` et `DiamantHeaderAuthButton`, qui gardent
 * chacun leur habillage.
 *
 * `demo` sert de préfixe aux clés et événements de la démo, inchangés :
 * `<demo>_client_avatar` (localStorage) et `<demo>:avatar-changed` (événement window).
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { signOut } from '@/lib/auth';
import { getAccountType, getDemoTag, hasDemoTag } from '@/lib/queries';

export interface HeaderUser {
	id: string;
	email: string;
	displayName: string;
	avatarKey: string | null;
	accountType: 'professional' | 'client' | null;
}

export function useHeaderUser(demo: 'premium' | 'diamant', basePath = '') {
	const [user, setUser] = useState<HeaderUser | null>(null);
	const [loading, setLoading] = useState(true);

	const avatarKeyStorage = `${demo}_client_avatar`;
	const avatarEvent = `${demo}:avatar-changed`;

	const effectiveBasePath = basePath || (typeof window !== 'undefined' ? (window.location.pathname.match(/^\/(demo-[^/]+)/)?.[0] || '') : '');

	useEffect(() => {
		let cancelled = false;

		async function loadUser() {
			try {
				const {
					data: { session },
				} = await supabase.auth.getSession();

				if (!session || cancelled) {
					setLoading(false);
					return;
				}

				const currentTag = getDemoTag(effectiveBasePath);
				let accountType = await getAccountType(session.user.id, currentTag);

				// Repli pour les utilisateurs authentifiés sans fiche dans cette démo
				if (!accountType) {
					const { data: c } = await supabase.from('clients').select('id, full_name, avatar_url, tag_bd').eq('id', session.user.id).maybeSingle();
					if (c && hasDemoTag(c.tag_bd, currentTag)) {
						accountType = 'client';
					} else if (session.user.user_metadata?.account_role === 'professional') {
						accountType = 'professional';
					} else {
						accountType = 'client';
					}
				}

				// Avatar et nom affiché : fiche professionnel ou client, sinon métadonnées du compte
				const meta = session.user.user_metadata;
				let displayName = (meta?.full_name || meta?.name || session.user.email) ?? '';
				let avatarKey: string | null = meta?.avatar_url || meta?.picture || null;

				if (accountType === 'professional') {
					const { data } = await supabase
						.from('professionals')
						.select('business_name, avatar_url')
						.eq('user_id', session.user.id)
						.maybeSingle();
					if (data) {
						displayName = data.business_name ?? displayName;
						avatarKey = data.avatar_url ?? avatarKey;
					}
				} else if (accountType === 'client') {
					const { data } = await supabase
						.from('clients')
						.select('full_name, avatar_url')
						.eq('id', session.user.id)
						.maybeSingle();
					if (data) {
						displayName = data.full_name ?? displayName;
						avatarKey = data.avatar_url ?? avatarKey;
					}
				}

				if (!avatarKey && typeof window !== 'undefined') {
					const cached = localStorage.getItem(avatarKeyStorage);
					if (cached) avatarKey = cached;
				}

				if (!cancelled) {
					setUser({
						id: session.user.id,
						email: session.user.email ?? '',
						displayName,
						avatarKey,
						accountType,
					});
				}
			} catch {
				// Échec silencieux : l'utilisateur est simplement considéré comme non connecté
			} finally {
				if (!cancelled) setLoading(false);
			}
		}

		loadUser();

		// Connexion ou déconnexion dans un autre onglet
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange(() => {
			loadUser();
		});

		// Changement d'avatar depuis l'espace client
		function handleAvatarUpdate(e: any) {
			const newAvatar = e.detail?.avatarUrl;
			if (newAvatar) {
				setUser((prev) => (prev ? { ...prev, avatarKey: newAvatar } : null));
			}
		}
		window.addEventListener(avatarEvent, handleAvatarUpdate);

		return () => {
			cancelled = true;
			subscription.unsubscribe();
			window.removeEventListener(avatarEvent, handleAvatarUpdate);
		};
	}, []);

	async function handleSignOut() {
		try {
			localStorage.removeItem(avatarKeyStorage);
			await signOut();
		} catch (e) {
			console.error(e);
		}
		window.location.href = effectiveBasePath ? `${effectiveBasePath}/` : '/';
	}

	return { user, loading, effectiveBasePath, handleSignOut };
}
