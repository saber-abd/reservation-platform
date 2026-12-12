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
		<div className="sa-overlay flex items-center justify-center p-4" style={{ zIndex: 70 }} role="dialog" aria-modal="true" aria-labelledby="sa-crop-title">
			<div className="sa-panel relative flex w-full max-w-lg flex-col p-6" style={{ boxShadow: 'var(--sa-shadow)' }}>
				<h3 id="sa-crop-title" className="sa-sheet-title">Recadrer la photo</h3>
				<p className="sa-sheet-desc mb-4">Déplacez et zoomez l'image : la partie visible dans le carré sera conservée.</p>

				<div className="relative h-[350px] w-full overflow-hidden rounded-[5px] bg-[var(--sa-side)]">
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
					<label htmlFor="zoom" className="sa-label">Zoom</label>
					<input
						type="range"
						id="zoom"
						value={zoom}
						min={1}
						max={3}
						step={0.1}
						onChange={(e) => setZoom(Number(e.target.value))}
						className="mt-1 w-full accent-[var(--color-brand)]"
					/>
				</div>

				<div className="mt-6 flex justify-end gap-2">
					<button type="button" onClick={onCancel} className="sa-btn sa-btn--secondary">
						Annuler
					</button>
					<button type="button" onClick={handleSave} className="sa-btn sa-btn--primary">
						Recadrer et appliquer
					</button>
				</div>
			</div>
		</div>
	);
}
