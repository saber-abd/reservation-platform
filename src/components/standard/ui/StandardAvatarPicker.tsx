/**
 * Avatars prédéfinis de la démo Standard (TechDom, dépannage informatique), dessinés dans
 * l'identité du site : papier, encre bleu nuit, un seul accent bleu, traits nets.
 * Fichiers SVG dans public/images/standard/avatars/.
 *
 * Stockage inchangé : la colonne `avatar_url` du professionnel reçoit la clé de l'avatar
 * (« ecran », « clavier »…) ou une adresse d'image (URL, data:).
 * Les clés de l'ancienne série (visages dessinés, « curly-dark »…) restent lisibles : elles
 * s'affichent avec l'avatar correspondant de la nouvelle série.
 */

export type AvatarKey =
	| 'ecran'
	| 'portable'
	| 'smartphone'
	| 'clavier'
	| 'souris'
	| 'puce'
	| 'disque'
	| 'wifi'
	| 'usb'
	| 'tournevis'
	| 'terminal'
	| 'serveur';

interface AvatarDef {
	key: AvatarKey;
	label: string;
}

export const AVATARS: AvatarDef[] = [
	{ key: 'ecran', label: 'Écran' },
	{ key: 'portable', label: 'Ordinateur portable' },
	{ key: 'smartphone', label: 'Smartphone' },
	{ key: 'clavier', label: 'Clavier' },
	{ key: 'souris', label: 'Souris' },
	{ key: 'puce', label: 'Processeur' },
	{ key: 'disque', label: 'Disque dur' },
	{ key: 'wifi', label: 'Wi-Fi' },
	{ key: 'usb', label: 'Clé USB' },
	{ key: 'tournevis', label: 'Tournevis' },
	{ key: 'terminal', label: 'Terminal' },
	{ key: 'serveur', label: 'Serveur' },
];

/** Anciennes clés (série de visages) : avatar de la nouvelle série. */
const ANCIENNES_CLES: Record<string, AvatarKey> = {
	'curly-dark': 'ecran',
	'blonde-straight': 'portable',
	afro: 'smartphone',
	redhead: 'clavier',
	'hijab-pink': 'souris',
	ponytail: 'puce',
	'short-dark': 'disque',
	'beard-glasses': 'terminal',
	'gray-hair': 'serveur',
	'beard-cap': 'tournevis',
	'asian-modern': 'wifi',
	dreadlocks: 'usb',
};

const srcAvatar = (key: AvatarKey) => `/images/standard/avatars/${key}.svg`;

/** Avatar prédéfini correspondant à une valeur enregistrée (nouvelle ou ancienne clé), sinon null. */
export function resolveAvatarKey(value: string | null | undefined): AvatarKey | null {
	if (!value) return null;
	if (AVATARS.some((a) => a.key === value)) return value as AvatarKey;
	return ANCIENNES_CLES[value] ?? null;
}

const estUneImage = (v: string) => v.startsWith('http://') || v.startsWith('https://') || v.startsWith('/') || v.startsWith('data:');

interface AvatarPickerProps {
	value: string | null;
	onChange: (key: AvatarKey) => void;
}

export function AvatarDisplay({
	avatarKey,
	size = 40,
	className = '',
}: {
	avatarKey: string | null;
	size?: number;
	className?: string;
}) {
	// Photo (URL enregistrée, image importée…)
	if (avatarKey && estUneImage(avatarKey)) {
		return (
			<span className={`inline-block shrink-0 overflow-hidden rounded-[6px] border border-[var(--sa-line)] bg-white ${className}`} style={{ width: size, height: size }}>
				<img src={avatarKey} alt="" width={size} height={size} className="h-full w-full object-cover" />
			</span>
		);
	}

	const key = resolveAvatarKey(avatarKey);
	if (!key) {
		// Aucun avatar choisi (ou valeur inconnue) : silhouette neutre sur fond papier.
		return (
			<span
				className={`flex shrink-0 items-center justify-center rounded-[6px] bg-[var(--color-brand-tint)] text-ink-mute ${className}`}
				style={{ width: size, height: size }}
				aria-hidden="true"
			>
				<svg viewBox="0 0 24 24" width="55%" height="55%" fill="none" stroke="currentColor" strokeWidth="1.8">
					<circle cx="12" cy="8" r="4" />
					<path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
				</svg>
			</span>
		);
	}
	return (
		<span className={`inline-block shrink-0 overflow-hidden rounded-[6px] ${className}`} style={{ width: size, height: size }}>
			<img src={srcAvatar(key)} alt="" width={size} height={size} className="block h-full w-full" />
		</span>
	);
}

export default function AvatarPicker({ value, onChange }: AvatarPickerProps) {
	const actif = resolveAvatarKey(value);
	return (
		<div>
			<p className="text-sm text-ink-mute">Choisissez un pictogramme de l'atelier pour vous représenter.</p>
			<div className="mt-4 grid grid-cols-4 gap-2.5 sm:grid-cols-6" role="radiogroup" aria-label="Avatar">
				{AVATARS.map((avatar) => {
					const selected = actif === avatar.key;
					return (
						<button
							key={avatar.key}
							type="button"
							role="radio"
							aria-checked={selected}
							aria-label={avatar.label}
							title={avatar.label}
							onClick={() => onChange(avatar.key)}
							className={`aspect-square w-full max-w-[56px] overflow-hidden rounded-[6px] transition-[opacity,box-shadow] duration-200 focus-visible:outline-none ${
								selected
									? 'opacity-100 shadow-[0_0_0_2px_var(--sa-panel),0_0_0_4px_var(--color-brand)]'
									: 'opacity-80 hover:opacity-100 focus-visible:shadow-[0_0_0_2px_var(--sa-panel),0_0_0_4px_var(--color-brand)]'
							}`}
						>
							<img src={srcAvatar(avatar.key)} alt="" width={56} height={56} loading="lazy" decoding="async" className="block h-full w-full" />
						</button>
					);
				})}
			</div>
		</div>
	);
}
