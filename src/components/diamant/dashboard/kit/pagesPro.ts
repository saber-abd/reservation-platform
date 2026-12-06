// Pages de l'espace pro Diamant : une seule liste pour la barre latérale et la palette de commandes.
// Les rôles autorisés sont ceux d'avant (l'employé ne voit que le quotidien ; le compte démo voit
// tout en lecture seule). `touche` : raccourci « G puis lettre » (voir DiamantCommandPalette).
import { BarChart3, Calendar, Home, MessageSquare, Scissors, Search, Settings, ShieldCheck, Users, type LucideIcon } from 'lucide-react';
import type { ProRole } from '@/lib/permissions';

export interface PagePro {
	chemin: string;
	label: string;
	icon: LucideIcon;
	roles: ProRole[];
	groupe: 'quotidien' | 'gestion';
	touche: string;
	/** Mots-clés supplémentaires pour la palette. */
	mots: string;
}

export const PAGES_PRO: PagePro[] = [
	{ chemin: '/dashboard', label: "Vue d'ensemble", icon: Home, roles: ['admin', 'demo'], groupe: 'quotidien', touche: 'A', mots: 'tableau de bord accueil chiffre affaires' },
	{ chemin: '/dashboard/disponibilites', label: 'Planning', icon: Calendar, roles: ['admin', 'employee', 'demo'], groupe: 'quotidien', touche: 'P', mots: 'agenda rendez-vous rdv semaine jour' },
	{ chemin: '/dashboard/clients', label: 'Clientèle', icon: Users, roles: ['admin', 'employee', 'demo'], groupe: 'quotidien', touche: 'C', mots: 'clients fiches' },
	{ chemin: '/dashboard/messages', label: 'Messages', icon: MessageSquare, roles: ['admin', 'employee', 'demo'], groupe: 'quotidien', touche: 'M', mots: 'messagerie conversations' },
	{ chemin: '/dashboard/recherche', label: 'Recherche', icon: Search, roles: ['admin', 'employee', 'demo'], groupe: 'quotidien', touche: 'R', mots: 'trouver rendez-vous' },
	{ chemin: '/dashboard/services', label: 'Prestations', icon: Scissors, roles: ['admin', 'demo'], groupe: 'gestion', touche: 'S', mots: 'tarifs prix services gestion des prestations' },
	{ chemin: '/dashboard/statistiques', label: 'Statistiques', icon: BarChart3, roles: ['admin', 'demo'], groupe: 'gestion', touche: 'T', mots: 'performances bilan' },
	{ chemin: '/dashboard/droits', label: 'Équipe et droits', icon: ShieldCheck, roles: ['admin', 'demo'], groupe: 'gestion', touche: 'D', mots: 'gestion des droits équipe rôles bannissement' },
	{ chemin: '/dashboard/profil', label: 'Profil du salon', icon: Settings, roles: ['admin', 'demo'], groupe: 'gestion', touche: 'F', mots: 'profil maison établissement adresse abonnement' },
];

export function pagesVisibles(role: ProRole) {
	return PAGES_PRO.filter((p) => p.roles.includes(role));
}
