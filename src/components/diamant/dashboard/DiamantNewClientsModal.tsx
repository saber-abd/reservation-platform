import React from 'react';
import { ArrowRight, Calendar, Phone, Mail } from 'lucide-react';
import { Avatar, EtatVide, Fenetre } from './kit/primitives';

export interface PeriodClientDetail {
	id: string;
	name: string;
	email: string;
	phone?: string;
	date: string;
	serviceName: string;
	price: number;
}

interface Props {
	isOpen: boolean;
	onClose: () => void;
	clients: PeriodClientDetail[];
	rangeLabel: string;
}

export default function DiamantNewClientsModal({ isOpen, onClose, clients, rangeLabel }: Props) {
	return (
		<Fenetre
			ouvert={isOpen}
			onClose={onClose}
			largeur={640}
			titre="Clients de la période"
			sousTitre={`${rangeLabel.charAt(0).toUpperCase()}${rangeLabel.slice(1)} : ${clients.length} client${clients.length > 1 ? 's ont' : ' a'} réservé une prestation.`}
			pied={
				<>
					<span className="mr-auto self-center text-xs text-dx-gris">« Fiche » ouvre l'historique complet du client.</span>
					<button type="button" onClick={onClose} className="dx-btn dx-btn--sm dx-btn--ligne">
						Fermer
					</button>
				</>
			}
		>
			{clients.length === 0 ? (
				<EtatVide dessin="clients" titre="Aucun client enregistré sur cette période." />
			) : (
				<ul className="divide-y divide-dx-filet border-y border-dx-filet">
					{clients.map((client, idx) => (
						<li key={client.id || idx} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
							<div className="flex min-w-0 items-center gap-3">
								<Avatar nom={client.name || 'C'} taille={30} />
								<div className="min-w-0">
									<p className="truncate text-sm font-semibold text-dx-encre">{client.name}</p>
									<div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dx-gris">
										{client.email && (
											<span className="flex items-center gap-1 truncate">
												<Mail size={12} className="shrink-0" />
												{client.email}
											</span>
										)}
										{client.phone && (
											<span className="flex items-center gap-1">
												<Phone size={12} className="shrink-0" />
												{client.phone}
											</span>
										)}
									</div>
								</div>
							</div>

							<div className="flex shrink-0 items-center justify-between gap-4 pl-[42px] sm:justify-end sm:pl-0">
								<div className="text-left sm:text-right">
									<p className="text-sm font-medium text-dx-encre">{client.serviceName}</p>
									<p className="mt-0.5 flex items-center gap-1 text-xs text-dx-gris sm:justify-end">
										<Calendar size={11} />
										{new Date(client.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
										<span className="dx-tabulaire ml-1 font-semibold text-dx-encre">{client.price} €</span>
									</p>
								</div>

								<a
									href={`/demo-diamant/dashboard/clients?clientId=${encodeURIComponent(client.id)}`}
									className="dx-btn dx-btn--sm dx-btn--ligne"
									title="Voir la fiche client"
								>
									<span>Fiche</span>
									<ArrowRight size={13} />
								</a>
							</div>
						</li>
					))}
				</ul>
			)}
		</Fenetre>
	);
}
