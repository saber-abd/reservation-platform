import { formatBanDate, type BanNotice } from '@/lib/ban';

interface Props {
	notice: BanNotice;
	basePath: string;
}

export default function DiamantBanNotice({ notice, basePath }: Props) {
	// Habillage éditorial : filet terre cuite à gauche, titre serif, dates sur deux lignes.
	return (
		<div role="alert" className="border-l-2 border-primary bg-white py-4 pl-5 pr-4 text-left animate-in fade-in">
			<p className="font-heading text-xl leading-tight text-stone-900">Votre compte a été suspendu</p>
			<p className="mt-2 text-sm leading-relaxed text-stone-600">
				La direction de l'établissement a bloqué l'accès à votre espace personnel et à la prise de rendez-vous en ligne.
			</p>
			{notice.reason && (
				<div className="mt-4 border-t border-stone-200 pt-3">
					<p className="text-sm text-stone-500">Motif de la suspension</p>
					<p className="mt-1 font-heading text-lg italic text-stone-900">« {notice.reason} »</p>
				</div>
			)}
			{(notice.bannedAt || notice.reason || notice.bannedUntil) && (
				<p className="mt-3 grid gap-0.5 text-sm text-stone-500">
					{notice.bannedAt && <span>Depuis le {formatBanDate(notice.bannedAt)}</span>}
					<span>{notice.bannedUntil ? `Jusqu'au ${formatBanDate(notice.bannedUntil)}` : 'Sans date de fin'}</span>
				</p>
			)}
			<p className="mt-4 text-sm text-stone-500">
				Pour toute réclamation, <a href={`${basePath}/contact`} className="font-semibold text-stone-900 underline">contactez le salon</a>.
			</p>
		</div>
	);
}
