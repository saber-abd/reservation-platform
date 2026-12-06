import React, { useState, useEffect } from 'react';
import { getActiveProRole, type ProRole } from '@/lib/permissions';
import { Lock, ArrowRight } from 'lucide-react';

interface Props {
	children: React.ReactNode;
	pageName?: string;
}

export default function DiamantAdminOnlyGuard({ children, pageName = "demandée" }: Props) {
	const [role, setRole] = useState<ProRole>('admin');
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setRole(getActiveProRole());
		setMounted(true);

		const onRoleChange = (e: any) => {
			if (e.detail?.role) setRole(e.detail.role);
		};
		window.addEventListener('pro:role-changed', onRoleChange);
		return () => window.removeEventListener('pro:role-changed', onRoleChange);
	}, []);

	if (!mounted) return null;

	if (role === 'employee') {
		return (
			<div className="mx-auto my-6 max-w-xl md:my-16">
				<div className="dx-carte overflow-hidden">
					<div className="flex items-start gap-3 px-6 pb-2 pt-6">
						<Lock size={16} className="mt-0.5 flex-none text-dx-gris" />
						<div>
							<h2 className="dx-h2">Réservé à l'administrateur</h2>
							<p className="mt-2 text-sm leading-relaxed text-dx-encre-2">
								La page <strong className="font-semibold text-dx-encre">{pageName}</strong> est réservée au gérant de l'établissement. En tant qu'employé, vous avez accès au planning, à la clientèle, aux messages et à la recherche.
							</p>
						</div>
					</div>
					<div className="flex flex-col gap-2 px-6 pb-6 pt-4 pl-[3.25rem] sm:flex-row">
						<a href="/demo-diamant/dashboard/disponibilites" className="dx-btn">
							<span>Ouvrir le planning</span>
							<ArrowRight size={15} />
						</a>
						<a href="/demo-diamant/dashboard/clients" className="dx-btn dx-btn--ligne">
							<span>Ouvrir la clientèle</span>
						</a>
					</div>
				</div>
			</div>
		);
	}

	return <>{children}</>;
}
