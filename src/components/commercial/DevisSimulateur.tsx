import { type ReactNode, useEffect, useMemo, useState } from 'react';
import devisJson from '@/data/devis.json';
import {
	type DevisData,
	type FormuleId,
	type Service,
	aDesFrais,
	calculerDevis,
	estMaintenance,
	estSurDevis,
	formatEuros,
	formatFourchette,
	formatTaux,
	formulesProposant,
	fraisMensuels,
	libellesFrais,
	mainOeuvre,
	mentionTva,
	tarifDe,
} from '@/lib/devis';

const data = devisJson as DevisData;
const { tva } = data.meta;
/** Montant avec centimes si besoin (TVA) : « 264 € », « 12,40 € ». */
const eurosCentimes = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2 });

// Classes littérales par formule (Tailwind ne génère que ce qu'il lit dans les sources).
const ACCENTS: Record<FormuleId, { carte: string; texte: string; case: string; bouton: string }> = {
	standard: {
		carte: 'border-sky-600 bg-sky-50 ring-2 ring-sky-600',
		texte: 'text-sky-800',
		case: 'accent-sky-700',
		bouton: 'btn-dark',
	},
	premium: {
		carte: 'border-rose-600 bg-rose-50 ring-2 ring-rose-600',
		texte: 'text-rose-700',
		case: 'accent-rose-600',
		bouton: 'btn-rose',
	},
	diamant: {
		carte: 'border-violet-600 bg-violet-50 ring-2 ring-violet-600',
		texte: 'text-violet-700',
		case: 'accent-violet-600',
		bouton: 'btn-violet',
	},
};

interface Props {
	formuleInitiale: FormuleId;
	optionsInitiales?: string[];
}

export default function DevisSimulateur({ formuleInitiale, optionsInitiales = [] }: Props) {
	const [formule, setFormule] = useState<FormuleId>(formuleInitiale);
	const [options, setOptions] = useState<Set<string>>(() => new Set(optionsInitiales));

	const accent = ACCENTS[formule];
	const formuleCourante = data.formules.find((f) => f.id === formule)!;
	const totaux = useMemo(() => calculerDevis(data, formule, options), [formule, options]);

	// Options cochées et réellement proposées en option dans la formule courante.
	const optionsActives = useMemo(
		() => data.services.filter((s) => tarifDe(s, formule)?.statut === 'option' && options.has(s.id)).map((s) => s.id),
		[formule, options],
	);

	// Garde l'URL partageable à jour (?formule=…&options=…) sans recharger la page.
	useEffect(() => {
		const url = new URL(window.location.href);
		url.searchParams.set('formule', formule);
		if (optionsActives.length) url.searchParams.set('options', optionsActives.join(','));
		else url.searchParams.delete('options');
		window.history.replaceState(null, '', url);
	}, [formule, optionsActives]);

	const groupes = useMemo(
		() =>
			data.categories
				.map((c) => ({ categorie: c, services: data.services.filter((s) => s.categorie === c.id && tarifDe(s, formule)) }))
				.filter((g) => g.services.length > 0),
		[formule],
	);
	const indisponibles = useMemo(
		() => data.services.filter((s) => !tarifDe(s, formule) && formulesProposant(data, s, formule).length > 0),
		[formule],
	);

	const basculer = (id: string, coche: boolean) =>
		setOptions((prev) => {
			const next = new Set(prev);
			if (coche) next.add(id);
			else next.delete(id);
			return next;
		});

	const lienContact = `/contact?formule=${formule}${optionsActives.length ? `&options=${optionsActives.join(',')}` : ''}`;
	const surDevis = totaux.surDevis;
	const maintenance = data.services.find(estMaintenance);
	const tarifMaintenance = maintenance ? tarifDe(maintenance, formule) : undefined;
	// Frais de fonctionnement ligne par ligne (services tiers), hors maintenance.
	const detailFrais = totaux.lignes
		.filter((l) => !estMaintenance(l.service) && aDesFrais(l.tarif))
		.map((l) => ({ id: l.service.id, nom: l.service.nom, mois: fraisMensuels(l.tarif) }));
	const montantPrestation = totaux.prestation ? formatEuros(totaux.prestation.ht) : 'Sur devis';

	return (
		<div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
			<div className="min-w-0 space-y-8">
				{/* Choix de la formule */}
				<fieldset className="print:hidden">
					<legend className="text-lg font-bold text-stone-900">1. Choisissez une formule</legend>
					<div className="mt-4 grid gap-3 sm:grid-cols-3">
						{data.formules.map((f) => {
							const actif = f.id === formule;
							return (
								<label
									key={f.id}
									className={`relative flex cursor-pointer flex-col rounded-2xl border bg-white p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-stone-900 ${
										actif ? ACCENTS[f.id].carte : 'border-stone-200 hover:border-stone-400'
									}`}
								>
									<input
										type="radio"
										name="formule"
										value={f.id}
										checked={actif}
										onChange={() => setFormule(f.id)}
										className="sr-only"
									/>
									<span className="font-bold text-stone-900">{f.nom}</span>
									<span className="mt-1 text-sm leading-snug text-stone-600">{f.accroche}</span>
									<span className="mt-3 text-sm font-semibold text-stone-900">
										{estSurDevis(f) ? 'Sur devis' : `${formatEuros(f.prix ?? 0)} HT`}
									</span>
								</label>
							);
						})}
					</div>
					<p className="mt-3 text-sm text-stone-600">{formuleCourante.description}</p>
					{surDevis && formuleCourante.noteSurDevis && (
						<p className="mt-2 text-sm text-stone-600">
							{formuleCourante.noteSurDevis} Les montants des options sont indicatifs et ne vous engagent pas.
						</p>
					)}
				</fieldset>

				{/* Titre visible uniquement à l'impression */}
				<p className="hidden text-lg font-bold text-stone-900 print:block">Formule {formuleCourante.nom}</p>

				{/* Services */}
				<div className="space-y-6">
					<h2 className="text-lg font-bold text-stone-900 print:hidden">2. Ajustez les prestations</h2>
					{groupes.map(({ categorie, services }) => (
						<fieldset key={categorie.id} className="devis-groupe rounded-3xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
							<legend className="sr-only">{categorie.nom}</legend>
							<p className="border-b border-stone-200 pb-3 font-bold text-stone-900" aria-hidden="true">
								{categorie.nom}
							</p>
							<ul className="divide-y divide-stone-100">
								{services.map((s) => (
									<LigneService
										key={s.id}
										service={s}
										formule={formule}
										surDevis={surDevis}
										coche={options.has(s.id)}
										onToggle={basculer}
										classeCase={accent.case}
									/>
								))}
							</ul>
						</fieldset>
					))}
				</div>

				{indisponibles.length > 0 && (
					<details className="group rounded-2xl border border-stone-200 bg-stone-50 print:hidden">
						<summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-stone-700">
							Disponible dans une autre formule ({indisponibles.length})
							<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true">
								<path d="m6 9 6 6 6-6" />
							</svg>
						</summary>
						<ul className="space-y-2 px-4 pb-4 text-sm">
							{indisponibles.map((s) => (
								<li key={s.id} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5">
									<span className="text-stone-800">{s.nom}</span>
									<span className="text-stone-500">
										{formulesProposant(data, s, formule)
											.map((f) => f.nom)
											.join(', ')}
									</span>
								</li>
							))}
						</ul>
					</details>
				)}
			</div>

			{/* Récapitulatif : collant sur desktop (défile à l'intérieur s'il dépasse), dans le flux sur mobile (avec barre fixe en bas).
			    Ordre voulu : notre prestation (forfait + options), TVA, puis à part les frais de fonctionnement et la
			    maintenance, et seulement ensuite le coût total de la première année. */}
			<aside
				id="recapitulatif"
				className="scroll-mt-24 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:rounded-3xl print:order-first print:max-h-none print:overflow-visible"
				aria-labelledby="recap-titre"
				data-lenis-prevent
			>
				<div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6 print:shadow-none">
					<h2 id="recap-titre" className="text-lg font-bold text-stone-900">
						Récapitulatif
					</h2>
					<div aria-live="polite" aria-atomic="true">
						<dl className="mt-3 space-y-1.5 text-sm">
							<Ligne terme="Formule">
								<span className={`font-semibold ${accent.texte}`}>{formuleCourante.nom}</span>
							</Ligne>
							<Ligne terme="Délai indicatif">{formuleCourante.delai}</Ligne>
						</dl>

						{/* (a) Notre prestation */}
						<section className="mt-5 border-t border-stone-200 pt-4" aria-labelledby="recap-prestation">
							<h3 id="recap-prestation" className="font-bold text-stone-900">
								Notre prestation
							</h3>
							<dl className="mt-2 space-y-1.5 text-sm">
								<Ligne terme={`Formule ${formuleCourante.nom}`}>
									{totaux.forfait !== null ? formatEuros(totaux.forfait) : 'Sur devis'}
								</Ligne>
								{totaux.lignesOptions.map((o) => (
									<Ligne key={o.id} terme={o.nom}>
										{surDevis ? <>environ {formatEuros(o.montant)}</> : `+ ${formatEuros(o.montant)}`}
									</Ligne>
								))}
							</dl>
							<div className="mt-3 flex items-baseline justify-between gap-3 border-t border-dashed border-stone-200 pt-3">
								<p className="font-bold text-stone-900">{totaux.prestation ? 'Total HT' : 'Total'}</p>
								<p className="text-2xl font-extrabold text-stone-900">{montantPrestation}</p>
							</div>
							{/* (b) TVA selon le réglage meta.tva */}
							{totaux.prestation && tva.applicable ? (
								<dl className="mt-1.5 space-y-1.5 text-sm">
									<Ligne terme={`TVA ${formatTaux(tva)}`}>{eurosCentimes.format(totaux.prestation.tva)}</Ligne>
									<Ligne terme="Total TTC">
										<span className="font-bold">{eurosCentimes.format(totaux.prestation.ttc)}</span>
									</Ligne>
								</dl>
							) : (
								<p className="mt-1 text-xs text-stone-500">{mentionTva(tva)}.</p>
							)}
							{surDevis && (
								<p className="mt-2 text-xs leading-relaxed text-stone-500">
									{formuleCourante.noteSurDevis}
									{totaux.lignesOptions.length > 0 && ` Options cochées : environ ${formatEuros(totaux.options)} HT, à titre indicatif.`}
								</p>
							)}
						</section>

						{/* (c) À part : frais de fonctionnement et maintenance facultative */}
						<section className="mt-5 rounded-2xl bg-stone-100/80 p-4" aria-labelledby="recap-frais">
							<h3 id="recap-frais" className="text-sm font-semibold text-stone-900">
								Frais de fonctionnement
							</h3>
							<p className="mt-1 text-xs leading-relaxed text-stone-600">
								Hébergement, nom de domaine, base de données, e-mails : payés à leur prix réel, sur vos propres comptes. Ce n’est pas notre prestation.
							</p>
							<dl className="mt-2 space-y-1 text-sm">
								<Ligne terme="Par mois">{formatFourchette(totaux.fraisMensuels)}</Ligne>
								<Ligne terme="Sur 12 mois">{formatFourchette(totaux.fraisAnnuels)}</Ligne>
							</dl>
							{detailFrais.length > 0 && (
								<details className="group mt-2 text-xs">
									<summary className="cursor-pointer font-semibold text-stone-700">Détail par service</summary>
									<ul className="mt-2 space-y-1">
										{detailFrais.map((d) => (
											<li key={d.id} className="flex justify-between gap-3">
												<span className="text-stone-600">{d.nom}</span>
												<span className="shrink-0 text-right text-stone-800">{formatFourchette(d.mois)} / mois</span>
											</li>
										))}
									</ul>
								</details>
							)}

							<h3 className="mt-4 border-t border-stone-200 pt-3 text-sm font-semibold text-stone-900">Maintenance (facultative)</h3>
							{totaux.maintenanceMensuelle && totaux.maintenanceAnnuelle ? (
								<dl className="mt-2 space-y-1 text-sm">
									<Ligne terme="Par mois">
										{formatFourchette(totaux.maintenanceMensuelle)}
										{tva.applicable ? ' HT' : ''}
									</Ligne>
									<Ligne terme={tva.applicable ? 'Sur 12 mois TTC' : 'Sur 12 mois'}>{formatFourchette(totaux.maintenanceAnnuelle)}</Ligne>
								</dl>
							) : (
								<p className="mt-1 text-xs text-stone-600">
									Non retenue
									{tarifMaintenance?.mensuel ? ` (${formatFourchette(tarifMaintenance.mensuel)} / mois si vous la cochez)` : ''}.
								</p>
							)}
						</section>

						{/* (d) Coût total la première année */}
						<section className="mt-5 border-t border-stone-200 pt-4" aria-labelledby="recap-annee">
							<h3 id="recap-annee" className="text-sm text-stone-600">
								Coût total la première année
							</h3>
							<p className="mt-1 text-xl font-extrabold text-stone-900">
								{totaux.premiereAnnee ? formatFourchette(totaux.premiereAnnee) : 'Sur devis'}
							</p>
							<p className="mt-1 text-xs leading-relaxed text-stone-500">
								{totaux.prestation ? (
									<>
										Notre prestation ({eurosCentimes.format(totaux.prestation.ttc)}
										{tva.applicable ? ' TTC' : ''}) + 12 mois de frais de fonctionnement ({formatFourchette(totaux.fraisAnnuels)})
										{totaux.maintenanceAnnuelle ? <> + 12 mois de maintenance ({formatFourchette(totaux.maintenanceAnnuelle)})</> : null}.
									</>
								) : (
									<>Notre prestation, établie sur devis, + 12 mois de frais de fonctionnement ({formatFourchette(totaux.fraisAnnuels)}).</>
								)}
							</p>
						</section>
					</div>
					<div className="mt-5 flex flex-col gap-2 print:hidden">
						<a href={lienContact} className={`btn ${accent.bouton} justify-center`}>
							{surDevis ? 'Demander un devis' : 'Demander ce devis'}
						</a>
						<button type="button" onClick={() => window.print()} className="btn btn-outline justify-center">
							Imprimer
						</button>
					</div>
				</div>
			</aside>

			{/* Barre fixe mobile : notre prestation visible pendant le défilement (même montant que l'accueil sans option) */}
			<div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 px-4 py-3 shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.25)] backdrop-blur lg:hidden print:hidden">
				<div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
					<div className="min-w-0">
						<p className="truncate text-xs text-stone-500">
							Formule {formuleCourante.nom}, notre prestation
						</p>
						<p className="truncate text-base font-extrabold text-stone-900">
							{montantPrestation}
							{totaux.prestation ? <span className="text-xs font-semibold text-stone-500"> HT</span> : null}
						</p>
					</div>
					<a href="#recapitulatif" className="btn btn-outline btn-sm shrink-0">
						Détail
					</a>
				</div>
			</div>
		</div>
	);
}

function Ligne({ terme, children }: { terme: string; children: ReactNode }) {
	return (
		<div className="flex items-baseline justify-between gap-3">
			<dt className="text-stone-600">{terme}</dt>
			<dd className="text-right font-semibold text-stone-900">{children}</dd>
		</div>
	);
}

interface LigneServiceProps {
	service: Service;
	formule: FormuleId;
	/** Formule sur devis : les prix des options sont indicatifs. */
	surDevis: boolean;
	coche: boolean;
	onToggle: (id: string, coche: boolean) => void;
	classeCase: string;
}

function LigneService({ service, formule, surDevis, coche, onToggle, classeCase }: LigneServiceProps) {
	const tarif = tarifDe(service, formule)!;
	const inclus = tarif.statut === 'inclus';
	const retenu = inclus || coche;
	const idCase = `svc-${service.id}`;
	const idDetail = `svc-${service.id}-detail`;
	const frais = aDesFrais(tarif) ? libellesFrais(tarif) : [];
	const mo = mainOeuvre(tarif);
	// La maintenance est un abonnement à notre suivi : son prix mensuel remplace le prix unique.
	const abonnement = estMaintenance(service);

	return (
		<li className={`flex gap-3 py-4 break-inside-avoid ${retenu ? '' : 'print:hidden'}`}>
			<input
				id={idCase}
				type="checkbox"
				checked={retenu}
				disabled={inclus}
				onChange={(e) => onToggle(service.id, e.target.checked)}
				aria-describedby={idDetail}
				className={`mt-1 h-5 w-5 shrink-0 cursor-pointer rounded disabled:cursor-not-allowed ${classeCase}`}
			/>
			<div className="min-w-0 flex-1">
				<div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
					<label htmlFor={idCase} className={`font-semibold text-stone-900 ${inclus ? '' : 'cursor-pointer'}`}>
						{service.nom}
					</label>
					{/* Prestation comprise : mention en italique à la place du prix, sans pastille. */}
					<p className="shrink-0 text-sm text-stone-700 sm:text-right">
						{inclus ? (
							<span className="italic text-stone-500">compris dans la formule</span>
						) : abonnement && frais.length > 0 ? (
							<span className="font-semibold text-stone-900">+ {frais.join(' + ')}</span>
						) : mo > 0 ? (
							<>
								<span className="font-semibold text-stone-900">{surDevis ? 'environ' : '+'} {formatEuros(mo)}</span>
								{surDevis && <span className="block text-xs text-stone-500">indicatif</span>}
							</>
						) : null}
					</p>
				</div>
				<div id={idDetail}>
					<p className="mt-1 text-sm leading-relaxed text-stone-600">{service.description}</p>
					{frais.length > 0 && !abonnement && (
						<p className="mt-1 text-sm text-stone-700">
							<span className="text-stone-500">Frais de fonctionnement : </span>
							{frais.join(' + ')}
						</p>
					)}
					{tarif.fraisUniques ? (
						<p className="mt-1 text-sm text-stone-700">
							<span className="text-stone-500">Dont frais uniques : </span>
							{formatEuros(tarif.fraisUniques)}
						</p>
					) : null}
					{tarif.note && <p className="mt-1 text-xs text-stone-500">{tarif.note}</p>}
				</div>
				{service.outils.length > 0 && (
					<p className="mt-1.5 text-xs text-stone-500">
						<span className="font-semibold text-stone-600">Outils&nbsp;:</span> {service.outils.join(', ')}
					</p>
				)}
			</div>
		</li>
	);
}
