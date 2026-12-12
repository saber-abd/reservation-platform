import React from 'react';
import Cropper from 'react-easy-crop';
import { useRecadrage } from '@/lib/recadrage';

interface ImageCropperProps {
	imageSrc: string;
	onCropComplete: (croppedBlob: Blob) => void;
	onCancel: () => void;
}

export default function ImageCropper({ imageSrc, onCropComplete, onCancel }: ImageCropperProps) {
	const { crop, setCrop, zoom, setZoom, handleCropComplete, handleSave } = useRecadrage(imageSrc, onCropComplete);

	return (
		<div className="fixed inset-0 z-[90] flex items-center justify-center bg-pe-carbone/80 p-4" role="dialog" aria-modal="true" aria-labelledby="pe-recadrage-titre">
			<div className="relative flex w-full max-w-lg flex-col rounded-[2px] border-t-4 border-pe-rouge bg-pe-carte p-6">
				<h3 id="pe-recadrage-titre" className="pe-h2 mb-2">Recadrer la photo</h3>
				<p className="mb-4 text-sm text-pe-acier">Déplacez et zoomez l'image : elle sera affichée au format carré dans le catalogue.</p>

				<div className="relative h-[350px] w-full overflow-hidden rounded-[2px] bg-pe-carbone">
					<Cropper
						image={imageSrc}
						crop={crop}
						zoom={zoom}
						aspect={1}
						onCropChange={setCrop}
						onCropComplete={handleCropComplete}
						onZoomChange={setZoom}
					/>
				</div>

				<div className="mt-6">
					<label htmlFor="zoom" className="pe-label">Zoom</label>
					<input
						type="range"
						id="zoom"
						value={zoom}
						min={1}
						max={3}
						step={0.1}
						onChange={(e) => setZoom(Number(e.target.value))}
						className="mt-1 w-full accent-pe-rouge"
					/>
				</div>

				<div className="mt-6 flex justify-end gap-3">
					<button type="button" onClick={onCancel} className="pe-btn pe-btn--ligne">
						Annuler
					</button>
					<button type="button" onClick={handleSave} className="pe-btn">
						Recadrer et appliquer
					</button>
				</div>
			</div>
		</div>
	);
}
