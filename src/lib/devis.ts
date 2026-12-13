// Calcul du simulateur de devis (/devis). Module pur : aucune dépendance au DOM ni à React.
// Source des données : src/data/devis.json.

export type FormuleId = 'standard' | 'premium' | 'diamant';
export type Statut = 'inclus' | 'option';

export interface Fourchette {
	min: number;
	max: number;
}

export interface TarifParUnite {
	prix: number;
	unite: string;
	volumeMin: number;
	volumeMax: number;
}

/** Conditions d'un service dans une formule donnée. */
export interface Tarif {
	statut: Statut;
	/** Prix de réalisation HT d'une option (paiement unique). Absent pour un service inclus :
	 *  il est compris dans le prix de la formule. */
	prix?: number;
	fraisUniques?: number;
	mensuel?: Fourchette;
	annuel?: Fourchette;
	parUnite?: TarifParUnite;
	note?: string;
}

export interface Service {
	id: string;
	nom: string;
	categorie: string;
	description: string;
	outils: string[];
	fiabilite?: string;
	/** Formule absente = service non disponible dans cette formule. */
	formules: Partial<Record<FormuleId, Tarif>>;
}

export interface Formule {
	id: FormuleId;
	nom: string;
	accroche: string;
	description: string;
	/** Prix de réalisation HT de la formule, sans option. Absent = formule « sur devis » : le prix
	 *  est établi avec le client selon les options retenues (Diamant). */
	prix?: number;
	/** Explication affichée à la place du prix d'une formule sur devis. */
	noteSurDevis?: string;
	/** Délai indicatif de mise en ligne, une fois les contenus fournis : « 2 semaines ». */
	delai: string;
}

export interface Categorie {
	id: string;
	nom: string;
}

/** Réglage de la TVA sur nos prestations (forfaits, options, maintenance). Les frais de
 *  fonctionnement sont payés aux fournisseurs à leur prix réel : ils ne sont pas concernés. */
export interface ReglageTva {
	/** false : franchise en base de TVA (micro-entreprise), prix HT sans TVA, avec la mention. */
	applicable: boolean;
	/** Taux en pourcentage, utilisé seulement si `applicable`. */
	taux: number;
	/** Mention légale affichée quand la TVA ne s'applique pas. */
	mention: string;
	note?: string;
}

export interface DevisMeta {
	dateTarifs: string;
	devise: string;
	tva: ReglageTva;
	notePrix?: string;
	noteFrais?: string;
}

export interface DevisData {
	meta: DevisMeta;
	formules: Formule[];
	categories: Categorie[];
	services: Service[];
}

export interface LigneDevis {
	service: Service;
	tarif: Tarif;
	mainOeuvre: number;
	fraisMensuels: Fourchette;
}

/** Ligne de « Notre prestation » : le forfait de la formule ou une option cochée. */
export interface LignePrestation {
	id: string;
	nom: string;
	/** Montant HT. */
	montant: number;
}

/** Montants avec la TVA selon le réglage `meta.tva`. */
export interface MontantTva {
	ht: number;
	/** 0 si la TVA ne s'applique pas. */
	tva: number;
	/** Égal à `ht` si la TVA ne s'applique pas. */
	ttc: number;
}

export interface TotauxDevis {
	lignes: LigneDevis[];
	/** Nombre d'options (statut « option », hors maintenance) cochées et disponibles dans la formule. */
	nbOptions: number;
	/** La formule n'a pas de prix affiché (Diamant) : notre prestation est établie sur devis. */
	surDevis: boolean;
	/** Forfait HT de la formule, sans option ; null si la formule est sur devis. */
	forfait: number | null;
	/** Options cochées (hors maintenance), avec leur montant HT. Pour une formule sur devis,
	 *  ces montants sont indicatifs. */
	lignesOptions: LignePrestation[];
	/** Total HT des options cochées. */
	options: number;
	/** Notre prestation : forfait + options, avec la TVA selon le réglage ; null si sur devis. */
	prestation: MontantTva | null;
	/** Frais de fonctionnement mensuels (services tiers payés à leur prix réel), hors maintenance. */
	fraisMensuels: Fourchette;
	/** Frais de fonctionnement sur 12 mois. */
	fraisAnnuels: Fourchette;
	/** Maintenance facultative, si elle est cochée : par mois, HT. */
	maintenanceMensuelle: Fourchette | null;
	/** Maintenance sur 12 mois, TVA comprise si elle s'applique ; null si non cochée. */
	maintenanceAnnuelle: Fourchette | null;
	/** Coût total la première année : notre prestation (TVA comprise si elle s'applique)
	 *  + 12 mois de frais de fonctionnement + 12 mois de maintenance si elle est cochée.
	 *  null si la formule est sur devis. */
	premiereAnnee: Fourchette | null;
}

export const FORMULE_PAR_DEFAUT: FormuleId = 'premium';

/** Catégorie de la maintenance : un abonnement à notre suivi, présenté à part des frais de
 *  fonctionnement (services tiers) et de notre prestation de réalisation. */
export const CATEGORIE_MAINTENANCE = 'maintenance';

export const estMaintenance = (service: Service) => service.categorie === CATEGORIE_MAINTENANCE;

/** La formule est sur devis : pas de prix affiché. */
export const estSurDevis = (formule: Formule) => typeof formule.prix !== 'number';

/** Montant HT, TVA et TTC selon le réglage. */
export function avecTva(ht: number, tva: ReglageTva): MontantTva {
	if (!tva.applicable) return { ht, tva: 0, ttc: ht };
	const montant = Math.round(ht * tva.taux) / 100;
	return { ht, tva: montant, ttc: ht + montant };
}

/** Taux de TVA en texte : « 20 % ». */
export function formatTaux(tva: ReglageTva): string {
	return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(tva.taux)} %`;
}

/** Mention à placer à côté d'un prix HT : la mention légale de franchise, ou le taux appliqué. */
export function mentionTva(tva: ReglageTva): string {
	return tva.applicable ? `Prix hors taxes, TVA à ${formatTaux(tva)} en sus` : tva.mention;
}

export function estFormuleId(value: unknown, data: DevisData): value is FormuleId {
	return typeof value === 'string' && data.formules.some((f) => f.id === value);
}

/** Tarif du service dans la formule, ou undefined s'il n'y est pas disponible. */
export function tarifDe(service: Service, formule: FormuleId): Tarif | undefined {
	return service.formules[formule];
}

/** Prix de réalisation HT propre à une ligne : prix de l'option et frais uniques éventuels.
 *  Vaut 0 pour un service inclus, déjà compté dans le prix de la formule. */
export function mainOeuvre(tarif: Tarif): number {
	return (tarif.prix ?? 0) + (tarif.fraisUniques ?? 0);
}

/** Frais de fonctionnement mensuels estimés (abonnements, coûts à l'usage). */
export function fraisMensuels(tarif: Tarif): Fourchette {
	let min = 0;
	let max = 0;
	if (tarif.mensuel) {
		min += tarif.mensuel.min;
		max += tarif.mensuel.max;
	}
	if (tarif.annuel) {
		min += tarif.annuel.min / 12;
		max += tarif.annuel.max / 12;
	}
	if (tarif.parUnite) {
		min += tarif.parUnite.prix * tarif.parUnite.volumeMin;
		max += tarif.parUnite.prix * tarif.parUnite.volumeMax;
	}
	return { min, max };
}

export function aDesFrais(tarif: Tarif): boolean {
	return Boolean(tarif.mensuel || tarif.annuel || tarif.parUnite);
}

/** Services inclus + options cochées, disponibles dans la formule. */
function lignesRetenues(data: DevisData, formule: FormuleId, options: Iterable<string>): LigneDevis[] {
	const coches = new Set(options);
	const lignes: LigneDevis[] = [];
	for (const service of data.services) {
		const tarif = tarifDe(service, formule);
		if (!tarif) continue;
		if (tarif.statut === 'option' && !coches.has(service.id)) continue;
		lignes.push({ service, tarif, mainOeuvre: mainOeuvre(tarif), fraisMensuels: fraisMensuels(tarif) });
	}
	return lignes;
}

export function calculerDevis(data: DevisData, formule: FormuleId, options: Iterable<string>): TotauxDevis {
	const lignes = lignesRetenues(data, formule, options);
	const f = data.formules.find((x) => x.id === formule);
	const forfait = f && typeof f.prix === 'number' ? f.prix : null;
	const surDevis = forfait === null;
	const { tva } = data.meta;

	const frais: Fourchette = { min: 0, max: 0 };
	let maintenance: Fourchette | null = null;
	const lignesOptions: LignePrestation[] = [];
	for (const l of lignes) {
		if (estMaintenance(l.service)) {
			// Notre suivi mensuel : à part des frais de fonctionnement.
			maintenance = maintenance ?? { min: 0, max: 0 };
			maintenance.min += l.fraisMensuels.min;
			maintenance.max += l.fraisMensuels.max;
			continue;
		}
		frais.min += l.fraisMensuels.min;
		frais.max += l.fraisMensuels.max;
		if (l.tarif.statut === 'option') lignesOptions.push({ id: l.service.id, nom: l.service.nom, montant: l.mainOeuvre });
	}
	const totalOptions = lignesOptions.reduce((t, l) => t + l.montant, 0);
	const prestation = forfait === null ? null : avecTva(forfait + totalOptions, tva);
	const fraisAnnuels = { min: 12 * frais.min, max: 12 * frais.max };
	const maintenanceAnnuelle = maintenance
		? { min: avecTva(12 * maintenance.min, tva).ttc, max: avecTva(12 * maintenance.max, tva).ttc }
		: null;

	return {
		lignes,
		nbOptions: lignesOptions.length,
		surDevis,
		forfait,
		lignesOptions,
		options: totalOptions,
		prestation,
		fraisMensuels: frais,
		fraisAnnuels,
		maintenanceMensuelle: maintenance,
		maintenanceAnnuelle,
		premiereAnnee: prestation
			? {
					min: prestation.ttc + fraisAnnuels.min + (maintenanceAnnuelle?.min ?? 0),
					max: prestation.ttc + fraisAnnuels.max + (maintenanceAnnuelle?.max ?? 0),
				}
			: null,
	};
}

/** Formules (autres que `formule`) qui proposent ce service. */
export function formulesProposant(data: DevisData, service: Service, sauf?: FormuleId): Formule[] {
	return data.formules.filter((f) => f.id !== sauf && service.formules[f.id]);
}

// --- Formatage (fr-FR) ---

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eurosPrecis = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 });
const nombre = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/** Montant arrondi à l'euro : « 1 350 € ». */
export function formatEuros(value: number): string {
	return euros.format(Math.round(value));
}

/** Prix unitaire (peut avoir des centimes) : « 0,07 € ». */
function formatPrixUnitaire(value: number): string {
	return eurosPrecis.format(value);
}

function formatNombre(value: number): string {
	return nombre.format(value);
}

/** « 30 € » si min = max (après arrondi), sinon « 0 à 5 € ». */
export function formatFourchette(f: Fourchette): string {
	const min = Math.round(f.min);
	const max = Math.round(f.max);
	if (min === max) return euros.format(min);
	return `${nombre.format(min)} à ${euros.format(max)}`;
}

/** Libellés des frais récurrents d'un tarif : « 0 à 5 € / mois », « 10 à 20 € / an »… */
export function libellesFrais(tarif: Tarif): string[] {
	const out: string[] = [];
	if (tarif.mensuel) out.push(`${formatFourchette(tarif.mensuel)} / mois`);
	if (tarif.annuel) out.push(`${formatFourchette(tarif.annuel)} / an`);
	if (tarif.parUnite) {
		const u = tarif.parUnite;
		const vol = u.volumeMin === u.volumeMax ? formatNombre(u.volumeMin) : `${formatNombre(u.volumeMin)} à ${formatNombre(u.volumeMax)}`;
		out.push(`${formatPrixUnitaire(u.prix)} / ${u.unite} (${vol} ${u.unite} / mois, soit ${formatFourchette(fraisMensuels({ statut: tarif.statut, parUnite: u }))} / mois)`);
	}
	return out;
}

/** Date ISO (AAAA-MM-JJ) → « 6 octobre 2026 ». */
export function formatDate(iso: string): string {
	const d = new Date(`${iso}T12:00:00Z`);
	if (Number.isNaN(d.getTime())) return iso;
	return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
}
