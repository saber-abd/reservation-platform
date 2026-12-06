import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatEuros } from '@/lib/money';
import { useReducedMotion } from 'motion/react';
import { EtatVide } from './kit/primitives';

import type { PointSerie } from './kit/periode';

interface Props {
	/** Un point par jour (ou par mois) de la période, zéros compris : voir kit/periode.ts. */
	serie?: PointSerie[];
}

// Couleurs de l'espace pro Diamant (voir diamant.css, bloc « Tableau de bord (tour 2) »)
const TERRE = '#a84b25';
const GRIS = '#8a817a';
const FILET = '#efece8';

const CustomTooltip = ({ active, payload, label }: any) => {
	if (active && payload && payload.length) {
		return (
			<div className="min-w-[150px] rounded-lg border border-dx-filet bg-white px-3 py-2.5 shadow-[0_8px_24px_-12px_rgb(28_23_20/0.25)]">
				<p className="text-xs text-dx-gris">{label}</p>
				<p className="dx-chiffre mt-1 text-lg text-dx-encre">{formatEuros(payload[0].value)}</p>
				<p className="mt-0.5 text-xs text-dx-gris">{payload[1]?.value ?? 0} rendez-vous</p>
			</div>
		);
	}
	return null;
};

export default function DiamantRevenueChart({ serie = [] }: Props) {
	const reduit = useReducedMotion();
	const data = serie;
	const vide = data.every((p) => p.rdv === 0);

	if (data.length === 0 || vide) {
		return (
			<div className="flex h-[280px] w-full items-center justify-center rounded-lg border border-dashed border-dx-filet-fort">
				<EtatVide dessin="releve" titre="Aucune donnée sur la période" texte="Les recettes apparaîtront ici dès qu'un rendez-vous sera enregistré." />
			</div>
		);
	}

	return (
		<div className="h-[280px] w-full">
			<ResponsiveContainer width="100%" height="100%">
				<AreaChart
					data={data}
					margin={{ top: 10, right: 22, left: -12, bottom: 0 }}
				>
					<defs>
						<linearGradient id="dxCaDegrade" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stopColor={TERRE} stopOpacity={0.12} />
							<stop offset="100%" stopColor={TERRE} stopOpacity={0} />
						</linearGradient>
					</defs>
					<CartesianGrid stroke={FILET} vertical={false} />
					<XAxis
						dataKey="name"
						tick={{ fill: GRIS, fontSize: 11 }}
						axisLine={false}
						tickLine={false}
						dy={10}
						minTickGap={18}
						interval="preserveStartEnd"
					/>
					<YAxis
						tick={{ fill: GRIS, fontSize: 11 }}
						axisLine={false}
						tickLine={false}
						width={64}
						tickFormatter={(value) => formatEuros(value)}
					/>
					<Tooltip content={<CustomTooltip />} cursor={{ stroke: GRIS, strokeOpacity: 0.4, strokeWidth: 1 }} />
					<Area
						type="monotone"
						dataKey="ca"
						stroke={TERRE}
						strokeWidth={1.75}
						fillOpacity={1}
						fill="url(#dxCaDegrade)"
						dot={false}
						activeDot={{ r: 4, fill: TERRE, stroke: '#ffffff', strokeWidth: 2 }}
						animationDuration={500}
						isAnimationActive={!reduit}
					/>
					{/* Donnée invisible juste pour le tooltip */}
					<Area type="monotone" dataKey="rdv" stroke="none" fill="none" />
				</AreaChart>
			</ResponsiveContainer>
		</div>
	);
}
