import BanNoticePremium from '@/components/premium/auth/PremiumBanNotice';
import CompleteProfileForm from '@/components/premium/auth/PremiumCompleteProfileForm';
import { ShieldAlert } from 'lucide-react';
import { useConnexion } from '@/lib/useConnexion';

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
	} = useConnexion('premium', propBasePath);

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
			{ban && <BanNoticePremium notice={ban} basePath={getEffectiveBasePath()} />}
			{error && (
				<div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs md:text-sm text-rose-800 animate-in fade-in">
					<div className="font-bold flex items-center gap-2 mb-1 text-rose-900">
						<ShieldAlert size={16} className="text-primary shrink-0" />
						<span>{error.includes('suspendu') || error.includes('refusée') ? 'Accès suspendu' : 'Erreur'}</span>
					</div>
					<p className="leading-relaxed">{error}</p>
				</div>
			)}
			{unconfirmedEmail && (
				<div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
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
				className="rounded-[2px] bg-primary px-4 py-3.5 text-[0.9375rem] font-bold text-white transition-colors hover:bg-[#b92017] active:bg-[#9c1a12] disabled:opacity-50"
			>
				{submitting ? 'Connexion…' : 'Se connecter'}
			</button>

			<a
				href="/demo-premium/apercu/dashboard"
				className="rounded-[2px] border border-[#17181a] bg-transparent px-4 py-3.5 text-center text-[0.9375rem] font-bold text-[#17181a] transition-colors hover:bg-[#17181a] hover:text-white"
			>
				Voir un aperçu du tableau de bord
			</a>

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
				className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100"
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
