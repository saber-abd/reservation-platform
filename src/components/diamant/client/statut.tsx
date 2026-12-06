// Statut d'un rendez-vous dans l'espace client Diamant (tour 2) : un mot en couleur précédé
// d'un filet fin à gauche (classe .dx-c-statut de diamant.css). Plus de pilule ni de point.
import React from 'react';

export type TonStatut = 'ok' | 'attente' | 'alerte' | 'neutre' | 'encre';

export const STATUTS: Record<string, { label: string; ton: TonStatut }> = {
	pending: { label: 'En attente de confirmation', ton: 'attente' },
	confirmed: { label: 'Confirmé', ton: 'ok' },
	cancelled: { label: 'Annulé', ton: 'neutre' },
	completed: { label: 'Effectué', ton: 'encre' },
};

export function Statut({ ton = 'neutre', children, className = '' }: { ton?: TonStatut; children: React.ReactNode; className?: string }) {
	return (
		<span data-ton={ton} className={`dx-c-statut ${className}`}>
			{children}
		</span>
	);
}

export function StatutRdv({ statut, className = '' }: { statut: string; className?: string }) {
	const meta = STATUTS[statut] ?? { label: statut, ton: 'neutre' as TonStatut };
	return (
		<Statut ton={meta.ton} className={className}>
			{meta.label}
		</Statut>
	);
}
