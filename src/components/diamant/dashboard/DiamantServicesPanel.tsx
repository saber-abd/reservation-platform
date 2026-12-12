import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, useReducedMotion } from 'motion/react';
import { Clock, ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuthedProfessional } from '@/lib/useAuthedProfessional';
import { isRoleReadOnly } from '@/lib/permissions';
import { createService, deleteService, getAllServices, updateService, uploadServiceImage, type Service } from '@/lib/queries';
import { getServiceImageFallback } from '@/lib/serviceImages';
import ImageCropper from '@/components/diamant/ui/DiamantImageCropper';
import { EASE, EnChargement, EtatVide, MenuActions, Panneau, Squelette, cx } from './kit/primitives';
import { avertirLectureSeule, confirmer, signalerErreur } from './kit/notifier';
import { CATEGORIE_PAR_DEFAUT, estCategorieConnue, libelleCategorie, optionsCategorie } from './categories';

const schema = z.object({
	name: z.string().min(2, 'Nom trop court'),
	// Texte libre en base : les catégories du salon (./categories) ou une ancienne valeur conservée.
	category: z.string().trim().min(1, 'Choisissez une catégorie'),
	description: z.string().optional(),
	durationMinutes: z.coerce.number().int().positive('Doit être positif'),
	price: z.coerce.number().nonnegative('Doit être positif ou nul'),
});

type FormValues = z.infer<typeof schema>;

export default function ServicesPanel() {
	const { loading, professional, error } = useAuthedProfessional();
	const [services, setServices] = useState<Service[]>([]);
	const [formError, setFormError] = useState<string | null>(null);
	const [imageFile, setImageFile] = useState<File | null>(null);
	const [croppingImageSrc, setCroppingImageSrc] = useState<string | null>(null);
	const [uploading, setUploading] = useState(false);
	const [editingId, setEditingId] = useState<string | null>(null);
	// Le formulaire vit dans un panneau latéral : « Nouvelle prestation » l'ouvre vide, « Modifier » prérempli.
	const [panneauOuvert, setPanneauOuvert] = useState(false);
	// Titre gardé pendant la fermeture du panneau (editingId repasse à null avant la fin de l'animation).
	const [modeEdition, setModeEdition] = useState(false);
	// Catégorie enregistrée de la prestation modifiée : gardée dans le menu même si elle n'est plus dans la liste.
	const [categorieInitiale, setCategorieInitiale] = useState<string | null>(null);
	const reduit = useReducedMotion();

	const {
		register,
		control,
		handleSubmit,
		reset,
		setFocus,
		formState: { errors },
	} = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { name: '', category: CATEGORIE_PAR_DEFAUT, description: '' } });

	useEffect(() => {
		if (!professional) return;
		getAllServices(professional.id).then(setServices);
	}, [professional]);

	function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
		const file = e.target.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			setCroppingImageSrc(reader.result as string);
		};
		reader.readAsDataURL(file);
		e.target.value = '';
	}

	// Ouvre le panneau du formulaire et place le curseur sur le nom.
	function montrerFormulaire(edition: boolean) {
		setModeEdition(edition);
		setPanneauOuvert(true);
		window.setTimeout(() => setFocus('name'), reduit ? 80 : 320);
	}

	function fermerFormulaire() {
		setPanneauOuvert(false);
		setFormError(null);
		setEditingId(null);
		setImageFile(null);
	}

	function handleEdit(service: Service) {
		setEditingId(service.id);
		setCategorieInitiale(service.category?.trim() || null);
		setImageFile(null);
		setFormError(null);
		reset({
			name: service.name,
			category: libelleCategorie(service.category, service.name),
			description: service.description ?? '',
			durationMinutes: service.duration_minutes,
			price: service.price,
		});
		montrerFormulaire(true);
	}

	function handleCancelEdit() {
		setEditingId(null);
		setCategorieInitiale(null);
		setImageFile(null);
		reset({ name: '', category: CATEGORIE_PAR_DEFAUT, description: '', durationMinutes: undefined, price: undefined });
	}

	function nouvellePrestation() {
		handleCancelEdit();
		setFormError(null);
		montrerFormulaire(false);
	}

	async function onSubmit(values: FormValues) {
		if (isRoleReadOnly()) {
			setFormError("Action désactivée en mode Démo : Ce rôle est réservé à la présentation commerciale en lecture seule.");
			avertirLectureSeule("Action désactivée en mode Démo : Ce rôle est réservé à la présentation commerciale en lecture seule.");
			return;
		}
		if (!professional) return;
		setFormError(null);
		try {
			let imageUrl: string | null | undefined = undefined;
			if (imageFile) {
				setUploading(true);
				imageUrl = await uploadServiceImage(professional.id, imageFile);
			}

			if (editingId) {
				const updated = await updateService(editingId, {
					name: values.name,
					category: values.category,
					description: values.description ?? null,
					duration_minutes: values.durationMinutes,
					price: values.price,
					...(imageUrl !== undefined ? { image_url: imageUrl } : {}),
				});
				setServices((prev) => prev.map((s) => (s.id === editingId ? updated : s)));
				setEditingId(null);
				confirmer(`« ${values.name} » mise à jour.`);
			} else {
				const created = await createService({
					professional_id: professional.id,
					name: values.name,
					category: values.category,
					description: values.description ?? null,
					duration_minutes: values.durationMinutes,
					price: values.price,
					image_url: imageUrl ?? null,
				});
				setServices((prev) => [...prev, created]);
				confirmer(`« ${values.name} » ajoutée à la carte.`);
			}
			reset();
			setImageFile(null);
			setPanneauOuvert(false);
		} catch (err: any) {
			console.error(err);
			setFormError(err?.message || "Erreur lors de l'enregistrement.");
		} finally {
			setUploading(false);
		}
	}

	async function handleToggleActive(service: Service) {
		if (isRoleReadOnly()) {
			avertirLectureSeule("Action désactivée en mode Démo : Ce rôle est réservé à la présentation commerciale en lecture seule.");
			return;
		}
		try {
			const updated = await updateService(service.id, { is_active: !service.is_active });
			setServices((prev) => prev.map((s) => (s.id === service.id ? updated : s)));
			confirmer(updated.is_active ? `« ${service.name} » est de nouveau visible.` : `« ${service.name} » est masquée du site.`);
		} catch (err) {
			signalerErreur('La prestation n’a pas pu être mise à jour.');
		}
	}

	async function handleDelete(id: string) {
		if (isRoleReadOnly()) {
			avertirLectureSeule("Action désactivée en mode Démo : Ce rôle est réservé à la présentation commerciale en lecture seule.");
			return;
		}
		try {
			const nom = services.find((s) => s.id === id)?.name;
			await deleteService(id);
			setServices((prev) => prev.filter((s) => s.id !== id));
			confirmer(nom ? `« ${nom} » supprimée.` : 'Prestation supprimée.');
		} catch (err) {
			signalerErreur('La prestation n’a pas pu être supprimée.');
		}
	}

	if (loading) {
		return (
			<EnChargement>
				<div className="dx-carte divide-y divide-dx-filet overflow-hidden">
					{[0, 1, 2, 3].map((i) => (
						<div key={i} className="flex items-center gap-4 px-4 py-3">
							<Squelette className="h-10 w-10" />
							<div className="flex-1 space-y-2">
								<Squelette className="h-4 w-1/3" />
								<Squelette className="h-3 w-1/2" />
							</div>
							<Squelette className="h-6 w-16" />
						</div>
					))}
				</div>
			</EnChargement>
		);
	}
	if (error) return <p className="dx-bandeau" data-ton="alerte">{error}</p>;

	const actives = services.filter((s) => s.is_active).length;

	return (
		<div>
			{/* Carte des prestations, sur toute la largeur */}
			<section>
				<div className="mb-3 flex flex-wrap items-center justify-between gap-3">
					<p className="dx-meta">
						<span className="dx-tabulaire font-semibold text-dx-encre">{services.length}</span> prestation{services.length > 1 ? 's' : ''}, dont {actives} visible{actives > 1 ? 's' : ''} sur le site
					</p>
					<button type="button" onClick={nouvellePrestation} className="dx-btn">
						<Plus size={15} />
						Nouvelle prestation
					</button>
				</div>

				<div className="dx-carte overflow-hidden">
					{services.length === 0 ? (
						<EtatVide
							dessin="ciseaux"
							titre="Aucune prestation pour le moment."
							texte="Ajoutez votre première prestation : elle apparaîtra sur la carte du site et dans la réservation."
							action={<button type="button" onClick={nouvellePrestation} className="dx-btn dx-btn--sm"><Plus size={14} /> Ajouter</button>}
						/>
					) : (
						<>
						{/* En-têtes de colonnes (bureau) */}
						<div className="hidden grid-cols-[minmax(0,1fr)_6rem_6rem_8.5rem_2.5rem] items-center gap-x-4 border-b border-dx-filet bg-dx-papier px-4 py-2 text-xs font-medium text-dx-gris sm:grid" aria-hidden="true">
							<span>Prestation</span>
							<span className="text-right">Durée</span>
							<span className="text-right">Prix</span>
							<span>Sur le site</span>
							<span />
						</div>
						<ul className="divide-y divide-dx-filet">
							{services.map((service, i) => (
								<motion.li
									key={service.id}
									initial={reduit ? false : { opacity: 0 }}
									animate={{ opacity: 1 }}
									transition={{ duration: 0.25, ease: EASE, delay: Math.min(i * 0.03, 0.2) }}
									className={cx(
										'grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-2 px-4 py-3 transition-colors duration-150 hover:bg-dx-papier sm:grid-cols-[minmax(0,1fr)_6rem_6rem_8.5rem_2.5rem]',
										editingId === service.id && '!bg-[#efece8]'
									)}
								>
									<div className={cx('flex min-w-0 items-center gap-3', !service.is_active && 'opacity-60')}>
										<img
											src={service.image_url || getServiceImageFallback(service.name)}
											alt=""
											width={40}
											height={40}
											loading="lazy"
											decoding="async"
											className="h-10 w-10 flex-none rounded-md object-cover"
										/>
										<div className="min-w-0">
											<p className="truncate text-sm font-semibold text-dx-encre">{service.name}</p>
											<p className="mt-0.5 text-xs text-dx-gris">
												{libelleCategorie(service.category, service.name)}
												<span className="dx-tabulaire sm:hidden">, {service.duration_minutes} min</span>
											</p>
										</div>
									</div>
									<p className="dx-tabulaire hidden items-center justify-end gap-1 text-sm text-dx-encre-2 sm:flex">
										<Clock size={13} className="text-dx-sable" /> {service.duration_minutes} min
									</p>
									<p className="dx-tabulaire text-right text-sm font-semibold text-dx-encre">
										{service.price} €
									</p>
									<div className="col-span-2 col-start-1 flex items-center gap-2 pl-[52px] sm:col-span-1 sm:col-start-auto sm:pl-0">
										<button
											type="button"
											role="switch"
											aria-checked={service.is_active}
											onClick={() => handleToggleActive(service)}
											className="group inline-flex items-center gap-2 rounded-full py-1 pr-1 text-xs font-semibold"
											title={service.is_active ? 'Masquer du site' : 'Afficher sur le site'}
										>
											<span aria-hidden="true" className={cx('relative inline-block h-[18px] w-8 flex-none rounded-full transition-colors duration-150', service.is_active ? 'bg-dx-encre' : 'bg-dx-filet-fort')}>
												<span className={cx('absolute left-0 top-[2px] block h-[14px] w-[14px] rounded-full bg-white transition-transform duration-150', service.is_active ? 'translate-x-[16px]' : 'translate-x-[2px]')} />
											</span>
											<span className={cx('w-16 text-left font-medium', service.is_active ? 'text-dx-encre' : 'text-dx-gris')}>
												{service.is_active ? 'Visible' : 'Masquée'}
											</span>
										</button>
									</div>
									<div className="col-start-3 row-start-1 justify-self-end sm:col-start-auto sm:row-start-auto">
										<MenuActions label={`Actions pour ${service.name}`}>
											<button type="button" role="menuitem" onClick={() => handleEdit(service)}>
												<Pencil size={15} /> Modifier
											</button>
											<button type="button" role="menuitem" data-danger="true" onClick={() => handleDelete(service.id)}>
												<Trash2 size={15} /> Supprimer
											</button>
										</MenuActions>
									</div>
								</motion.li>
							))}
						</ul>
						</>
					)}
				</div>
			</section>

			{/* Formulaire : ajout ou modification, dans un panneau latéral */}
			<Panneau
				ouvert={panneauOuvert}
				onClose={fermerFormulaire}
				largeur={520}
				entete={<p className="mb-1 text-xs text-dx-gris">Prestations</p>}
				titre={modeEdition ? 'Modifier la prestation' : 'Ajouter une prestation'}
				pied={
					<div className="flex flex-wrap items-center gap-3">
						<button type="submit" form="dx-form-prestation" disabled={uploading} className="dx-btn">
							{uploading ? 'Envoi de la photo...' : modeEdition ? 'Enregistrer les modifications' : 'Ajouter'}
						</button>
						<button type="button" onClick={fermerFormulaire} className="dx-btn dx-btn--fantome">
							{modeEdition ? 'Annuler la modification' : 'Annuler'}
						</button>
					</div>
				}
			>
			<form id="dx-form-prestation" onSubmit={handleSubmit(onSubmit)} noValidate>
				<div className="grid gap-4 sm:grid-cols-2">
					<div className="sm:col-span-2">
						<label className="dx-champ-label" htmlFor="name">Nom</label>
						<input id="name" className="dx-champ" placeholder="Ex : Coupe et brushing" {...register('name')} />
						{errors.name && <p className="dx-champ-erreur">{errors.name.message}</p>}
					</div>
					<div className="sm:col-span-2">
						<label className="dx-champ-label" htmlFor="category">Catégorie</label>
						{/* Menu contrôlé : la valeur et ses options changent dans le même rendu, une ancienne
						    catégorie ne peut donc pas s'afficher vide. */}
						<Controller
							name="category"
							control={control}
							render={({ field }) => (
								<select
									id="category"
									className="dx-champ"
									name={field.name}
									ref={field.ref}
									value={field.value ?? CATEGORIE_PAR_DEFAUT}
									onChange={field.onChange}
									onBlur={field.onBlur}
								>
									{optionsCategorie(categorieInitiale, field.value).map((c) => (
										<option key={c} value={c}>
											{estCategorieConnue(c) ? c : `${c} (ancienne catégorie)`}
										</option>
									))}
								</select>
							)}
						/>
						{errors.category && <p className="dx-champ-erreur">{errors.category.message}</p>}
					</div>
					<div>
						<label className="dx-champ-label" htmlFor="durationMinutes">Durée (minutes)</label>
						<input id="durationMinutes" type="number" inputMode="numeric" className="dx-champ dx-tabulaire" {...register('durationMinutes')} />
						{errors.durationMinutes && <p className="dx-champ-erreur">{errors.durationMinutes.message}</p>}
					</div>
					<div>
						<label className="dx-champ-label" htmlFor="price">Prix (€)</label>
						<input id="price" type="number" step="0.01" inputMode="decimal" className="dx-champ dx-tabulaire" {...register('price')} />
						{errors.price && <p className="dx-champ-erreur">{errors.price.message}</p>}
					</div>
					<div className="sm:col-span-2">
						<label className="dx-champ-label" htmlFor="description">Description</label>
						<textarea id="description" rows={3} className="dx-champ" placeholder="Ce qui est compris, pour qui, combien de temps." {...register('description')} />
					</div>
					<div className="sm:col-span-2">
						<span className="dx-champ-label">Photo (optionnelle)</span>
						{imageFile ? (
							<div className="flex items-center gap-4 rounded-lg border border-dx-filet bg-dx-papier p-3">
								<img src={URL.createObjectURL(imageFile)} alt="Aperçu de la photo" className="h-16 w-16 rounded-lg object-cover" />
								<button type="button" onClick={() => setImageFile(null)} className="dx-btn dx-btn--sm dx-btn--fantome !text-dx-alerte">
									Retirer la photo
								</button>
							</div>
						) : (
							<label
								htmlFor="image"
								className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-dx-filet-fort bg-dx-papier px-4 py-3.5 text-sm text-dx-gris transition-colors hover:border-dx-encre hover:text-dx-encre focus-within:border-dx-terre"
							>
								<ImagePlus size={18} className="text-dx-gris" />
								<span>Choisir une photo, recadrée au carré avant l'envoi</span>
								<input id="image" type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
							</label>
						)}
					</div>
				</div>

				{formError && <p className="dx-bandeau mt-4 !text-sm" data-ton="alerte">{formError}</p>}
			</form>
			</Panneau>

			{croppingImageSrc && (
				<ImageCropper
					imageSrc={croppingImageSrc}
					onCancel={() => setCroppingImageSrc(null)}
					onCropComplete={(blob) => {
						const croppedFile = new File([blob], 'cropped.jpg', { type: 'image/jpeg' });
						setImageFile(croppedFile);
						setCroppingImageSrc(null);
					}}
				/>
			)}
		</div>
	);
}
