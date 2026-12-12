import { useCallback, useState } from 'react';
import type { Area, Point } from 'react-easy-crop';

/**
 * Recadrage d'une photo (react-easy-crop), logique commune aux fenêtres de recadrage des trois
 * démos (`<Démo>ImageCropper`). Chaque démo garde son propre habillage ; seuls l'état du cadrage
 * et la découpe sur canvas sont ici.
 */

// Charge une image à partir de son URL (objet URL ou data URL).
const createImage = (url: string): Promise<HTMLImageElement> =>
	new Promise((resolve, reject) => {
		const image = new Image();
		image.addEventListener('load', () => resolve(image));
		image.addEventListener('error', (error) => reject(error));
		image.src = url;
	});

/** Découpe la zone `pixelCrop` de l'image et la renvoie en JPEG. */
export async function getCroppedImg(
	imageSrc: string,
	pixelCrop: Area,
	flip = { horizontal: false, vertical: false }
): Promise<Blob | null> {
	const image = await createImage(imageSrc);
	const canvas = document.createElement('canvas');
	const ctx = canvas.getContext('2d');

	if (!ctx) return null;

	// Canvas à la taille de l'image d'origine
	canvas.width = image.width;
	canvas.height = image.height;

	ctx.translate(image.width / 2, image.height / 2);
	ctx.scale(flip.horizontal ? -1 : 1, flip.vertical ? -1 : 1);
	ctx.translate(-image.width / 2, -image.height / 2);

	ctx.drawImage(image, 0, 0);

	const croppedCanvas = document.createElement('canvas');
	const croppedCtx = croppedCanvas.getContext('2d');

	if (!croppedCtx) return null;

	// Canvas final à la taille de la zone recadrée
	croppedCanvas.width = pixelCrop.width;
	croppedCanvas.height = pixelCrop.height;

	croppedCtx.drawImage(
		canvas,
		pixelCrop.x,
		pixelCrop.y,
		pixelCrop.width,
		pixelCrop.height,
		0,
		0,
		pixelCrop.width,
		pixelCrop.height
	);

	return new Promise((resolve) => {
		croppedCanvas.toBlob((file) => {
			resolve(file);
		}, 'image/jpeg');
	});
}

/** État du cadrage (position, zoom, zone retenue) et enregistrement de la découpe. */
export function useRecadrage(imageSrc: string, onCropComplete: (croppedBlob: Blob) => void) {
	const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
	const [zoom, setZoom] = useState(1);
	const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

	const handleCropComplete = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
		setCroppedAreaPixels(croppedAreaPixels);
	}, []);

	const handleSave = async () => {
		if (!croppedAreaPixels) return;
		try {
			const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels);
			if (croppedImage) {
				onCropComplete(croppedImage);
			}
		} catch (e) {
			console.error("Erreur lors du recadrage", e);
		}
	};

	return { crop, setCrop, zoom, setZoom, handleCropComplete, handleSave };
}
