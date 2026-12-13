/**
 * Connexion à l'espace client ou pro : contrôle du bannissement (local, base, Supabase Auth),
 * session déjà ouverte, orientation vers le tableau de bord ou l'espace client, fiche client à
 * compléter, renvoi de l'email de confirmation. Logique commune à `PremiumLoginForm` et
 * `DiamantLoginForm`, qui gardent chacun leur habillage. (Standard a son propre formulaire :
 * pas de comptes clients.)
 *
 * `demo` sert de préfixe aux clés de la démo, inchangées : `<demo>_client_email` et
 * `<demo>_client_emails` (localStorage), et aux clés retirées par `clearRejectedSession`.
 */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { resendConfirmationEmail, signIn, getSession, getUser } from '@/lib/auth';
import { getAccountType, createProfessional, enrollClientInDemo, getDemoTag } from '@/lib/queries';
import { supabase } from '@/lib/supabase';
import { getBannedClientRecord, checkIsClientBannedInDb, loadProContext } from '@/lib/permissions';
import { clearRejectedSession, consumeBanErrorFromUrl, fetchBanNotice, isBannedAuthError, takeStoredBanNotice, type BanNotice } from '@/lib/ban';
import { resolveBasePath } from '@/lib/basePath';

const schema = z.object({
	email: z.string().email('Email invalide'),
	password: z.string().min(6, '6 caractères minimum'),
});

type FormValues = z.infer<typeof schema>;

const EMPTY_BAN: BanNotice = { reason: null, bannedAt: null, bannedUntil: null };

function toNotice(ban: { reason: string; bannedAt: string }): BanNotice {
	return { reason: ban.reason, bannedAt: ban.bannedAt, bannedUntil: null };
}

export function useConnexion(demo: 'premium' | 'diamant', propBasePath?: string) {
	const [error, setError] = useState<string | null>(null);
	const [ban, setBan] = useState<BanNotice | null>(null);
	const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
	const [resendStatus, setResendStatus] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [pendingUser, setPendingUser] = useState<any | null>(null);
	const [showCompletion, setShowCompletion] = useState(false);
	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<FormValues>({ resolver: zodResolver(schema) });

	const getEffectiveBasePath = () => resolveBasePath(propBasePath);

	useEffect(() => {
		// Refus de connexion d'un compte banni : retour de l'écran OAuth (Supabase met l'erreur dans l'URL)
		// ou redirection depuis la page de retour OAuth.
		const storedBan = takeStoredBanNotice();
		const bannedInUrl = consumeBanErrorFromUrl();
		if (storedBan || bannedInUrl) {
			setBan(storedBan ?? EMPTY_BAN);
			clearRejectedSession(demo);
			return;
		}

		async function checkExisting() {
			try {
				const session = await getSession();
				if (session) {
					let user;
					try {
						user = await getUser();
					} catch (e) {
						// Session restée en cache alors que le compte a été banni depuis.
						if (isBannedAuthError(e)) {
							await clearRejectedSession(demo);
							setBan((await fetchBanNotice(session.user.email, session.user.id)) ?? EMPTY_BAN);
						}
						return;
					}
					if (user) {
						// Ban check (Local + BDD Supabase)
						let ban = getBannedClientRecord(
							user.id,
							user.email,
							user.user_metadata?.full_name || user.user_metadata?.name
						);
						if (!ban) {
							const dbBan = await checkIsClientBannedInDb(user.id, user.email);
							if (dbBan) {
								ban = {
									clientId: user.id,
									clientName: user.user_metadata?.full_name || user.user_metadata?.name || 'Client',
									clientEmail: user.email,
									reason: dbBan.reason || 'Compte suspendu par l’établissement',
									bannedAt: new Date().toISOString()
								};
							}
						}
						if (ban) {
							await clearRejectedSession(demo);
							setBan((await fetchBanNotice(user.email, user.id)) ?? toNotice(ban));
							return;
						}
						await routeUser(user);
					}
				}
			} catch (e) {
				// Ignore
			}
		}
		checkExisting();
	}, []);

	async function routeUser(user: any) {
		const basePath = getEffectiveBasePath();
		const currentTag = getDemoTag(basePath);

		// Save user email to cache & map for consistent ban and pro lookup
		if (typeof window !== 'undefined' && user.email) {
			localStorage.setItem(`${demo}_client_email`, user.email);
			try {
				const map = JSON.parse(localStorage.getItem(`${demo}_client_emails`) || '{}');
				map[user.id] = user.email;
				localStorage.setItem(`${demo}_client_emails`, JSON.stringify(map));
			} catch (e) {}
		}

		// Compte professionnel (propriétaire ou collaborateur) : le rôle vient de la base.
		const proContext = await loadProContext();
		if (proContext) {
			window.location.href = proContext.role === 'employee'
				? `${basePath}/dashboard/disponibilites`
				: `${basePath}/dashboard`;
			return;
		}

		const accountType = await getAccountType(user.id, currentTag);
		if (accountType === 'professional') {
			window.location.href = `${basePath}/dashboard`;
			return;
		}

		// Client ban check (Local + BDD Supabase)
		let ban = getBannedClientRecord(
			user.id,
			user.email,
			user.user_metadata?.full_name || user.user_metadata?.name
		);
		if (!ban) {
			const dbBan = await checkIsClientBannedInDb(user.id, user.email);
			if (dbBan) {
				ban = {
					clientId: user.id,
					clientName: user.user_metadata?.full_name || user.user_metadata?.name || 'Client',
					clientEmail: user.email,
					reason: dbBan.reason || 'Compte suspendu par l’établissement',
					bannedAt: new Date().toISOString()
				};
			}
		}
		if (ban) {
			await clearRejectedSession(demo);
			setBan((await fetchBanNotice(user.email, user.id)) ?? toNotice(ban));
			return;
		}

		const meta = user.user_metadata;
		if (meta?.account_role === 'professional') {
			await createProfessional({
				user_id: user.id,
				business_name: meta.business_name || 'Mon activité',
				email: user.email!,
			}, currentTag);
			window.location.href = `${basePath}/dashboard`;
			return;
		}

		// Vérifier si le client a déjà complété ses coordonnées (téléphone présent en BD)
		const { data: existingClient } = await supabase
			.from('clients')
			.select('id, phone, full_name')
			.eq('id', user.id)
			.maybeSingle();

		const isAlreadyComplete = !!(existingClient?.phone && existingClient.phone.trim() !== '');

		if (!isAlreadyComplete) {
			setPendingUser(user);
			setShowCompletion(true);
			return;
		}

		await enrollClientInDemo(user.id, currentTag, {
			full_name: existingClient.full_name || meta?.full_name || meta?.name || 'Client',
			email: user.email || null,
			phone: existingClient.phone
		});

		window.location.href = `${basePath}/espace-client`;
	}

	async function onSubmit(values: FormValues) {
		setSubmitting(true);
		setError(null);
		setBan(null);
		setUnconfirmedEmail(null);

		// Pre-check if client email is already banned (Local + BDD Supabase)
		let preBan = getBannedClientRecord(null, values.email);
		if (!preBan) {
			const dbBan = await checkIsClientBannedInDb(null, values.email);
			if (dbBan) {
				preBan = {
					clientId: 'unknown',
					clientName: 'Client',
					clientEmail: values.email,
					reason: dbBan.reason || 'Compte suspendu par l’établissement',
					bannedAt: new Date().toISOString()
				};
			}
		}
		if (preBan) {
			setBan((await fetchBanNotice(values.email)) ?? toNotice(preBan));
			setSubmitting(false);
			return;
		}

		try {
			const { user } = await signIn(values.email, values.password);
			if (!user) throw new Error('Connexion impossible.');
			await routeUser(user);
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Erreur de connexion.';
			if (isBannedAuthError(err)) {
				// Compte verrouillé côté Supabase Auth (banned_until) : aucune session n'est ouverte.
				await clearRejectedSession(demo);
				setBan((await fetchBanNotice(values.email)) ?? EMPTY_BAN);
			} else if (message.toLowerCase().includes('confirm')) {
				setError("Votre adresse email n'a pas encore été confirmée. Vérifiez votre boîte mail (et vos spams).");
				setUnconfirmedEmail(values.email);
			} else {
				setError(message);
			}
		} finally {
			setSubmitting(false);
		}
	}

	async function handleResendConfirmation() {
		if (!unconfirmedEmail) return;
		setResendStatus(null);
		try {
			const basePath = getEffectiveBasePath();
			await resendConfirmationEmail(unconfirmedEmail, `${window.location.origin}${basePath}/connexion`);
			setResendStatus("Email de confirmation renvoyé. Pensez à vérifier vos spams !");
		} catch (err) {
			setResendStatus(err instanceof Error ? err.message : "Erreur lors de l'envoi.");
		}
	}


	return {
		error,
		setError,
		ban,
		setBan,
		unconfirmedEmail,
		resendStatus,
		submitting,
		setSubmitting,
		pendingUser,
		showCompletion,
		register,
		handleSubmit,
		errors,
		getEffectiveBasePath,
		routeUser,
		onSubmit,
		handleResendConfirmation,
	};
}
