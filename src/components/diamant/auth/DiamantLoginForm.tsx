import { signIn } from '@/lib/auth';
import BanNoticeDiamant from '@/components/diamant/auth/DiamantBanNotice';
import CompleteProfileForm from '@/components/diamant/auth/DiamantCompleteProfileForm';
import { useConnexion } from '@/lib/useConnexion';

// Compte de démonstration en lecture seule (rôle « demo » en base : aucune écriture possible).
// Ces identifiants sont volontairement publics : ils servent au bouton « Accéder à la démo ».
const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'Demo26!';

interface LoginFormProps {
	basePath?: string;
}

// Bannissement, session déjà ouverte, orientation après connexion : src/lib/useConnexion.ts (commun à Premium et Diamant).
export default function LoginForm({ basePath: propBasePath }: LoginFormProps = {}) {
	const {
		error,
		ban,
		unconfirmedEmail,
		resendStatus,
		submitting,
		pendingUser,
		showCompletion,
		register,
		handleSubmit,
		errors,
		getEffectiveBasePath,
		onSubmit,
		handleResendConfirmation,
		setError,
		setBan,
		setSubmitting,
		routeUser,
	} = useConnexion('diamant', propBasePath);

	async function handleDemoLogin() {
		setSubmitting(true);
		setError(null);
		setBan(null);
		try {
			const { user } = await signIn(DEMO_EMAIL, DEMO_PASSWORD);
			if (!user) throw new Error('Connexion impossible.');
			await routeUser(user);
		} catch (err) {
			setError("Le compte de démonstration est momentanément indisponible. Réessayez plus tard.");
		} finally {
			setSubmitting(false);
		}
	}

	if (showCompletion && pendingUser) {
		return (
			<CompleteProfileForm 
				user={pendingUser} 
				targetDemo={getEffectiveBasePath()} 
				onCompleted={() => {
					window.location.href = `${getEffectiveBasePath()}/espace-client`;
				}}
			/>
		);
	}

	return (
		<form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
			<div>
				<label className="text-sm text-stone-500" htmlFor="email">
					Email <span className="text-primary">*</span>
				</label>
				<input
					id="email"
					type="email"
					className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
					{...register('email')}
				/>
				{errors.email && <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>}
			</div>
			<div>
				<label className="text-sm text-stone-500" htmlFor="password">
					Mot de passe <span className="text-primary">*</span>
				</label>
				<input
					id="password"
					type="password"
					className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
					{...register('password')}
				/>
				{errors.password && <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>}
				<a href={`${getEffectiveBasePath()}/mot-de-passe-oublie`} className="mt-1 inline-block text-xs font-medium text-primary hover:underline">
					Mot de passe oublié ?
				</a>
			</div>
			{ban && <BanNoticeDiamant notice={ban} basePath={getEffectiveBasePath()} />}
			{error && (
				<div className="border-l-2 border-rose-700 bg-white py-3 pl-4 pr-3 text-sm text-rose-900 animate-in fade-in">
					<div className="font-semibold mb-1 text-rose-950">
						<span>{error.includes('suspendu') || error.includes('refusée') ? 'Accès suspendu' : 'Erreur'}</span>
					</div>
					<p className="leading-relaxed">{error}</p>
				</div>
			)}
			{unconfirmedEmail && (
				<div className="border-l-2 border-primary bg-white py-3 pl-4 pr-3 text-sm text-stone-700">
					<p className="mb-2">Le message de confirmation a pu être filtré comme spam.</p>
					<button
						type="button"
						onClick={handleResendConfirmation}
						className="font-bold underline text-amber-900 hover:text-amber-700"
					>
						Renvoyer l'email de confirmation
					</button>
					{resendStatus && <p className="mt-1 font-medium">{resendStatus}</p>}
				</div>
			)}
			<button
				type="submit"
				disabled={submitting}
				className="min-h-[52px] rounded-full bg-primary px-5 py-3 text-[0.9875rem] font-semibold text-primary-foreground transition-colors hover:bg-[#8c3d1d] disabled:opacity-50"
			>
				{submitting ? 'Connexion...' : 'Se connecter'}
			</button>

			<button
				type="button"
				onClick={handleDemoLogin}
				disabled={submitting}
				className="min-h-[52px] rounded-full border border-stone-800 bg-transparent px-5 py-3 text-[0.9875rem] font-semibold text-stone-900 transition-colors hover:bg-stone-900 hover:text-white disabled:opacity-50"
			>
				Accéder à la démo (lecture seule)
			</button>

			<div className="relative my-4 flex items-center py-2">
				<div className="flex-grow border-t border-stone-200"></div>
				<span className="shrink-0 px-4 text-xs text-stone-400">Ou continuer avec</span>
				<div className="flex-grow border-t border-stone-200"></div>
			</div>

			<button
				type="button"
				onClick={async () => {
					const { signInWithGoogle } = await import('@/lib/auth');
					const basePath = getEffectiveBasePath();
					await signInWithGoogle(`${window.location.origin}${basePath}/connexion`);
				}}
				className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50"
			>
				<svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
					<path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
					<path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
					<path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
					<path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
					<path d="M1 1h22v22H1z" fill="none" />
				</svg>
				Google
			</button>
		</form>
	);
}
