-- ============================================================================
-- Migration 0014 — Lecture publique rétablie pour les visiteurs non connectés
-- À exécuter APRÈS 0013, dans Supabase > SQL Editor. Idempotente.
--
-- Problème : 0013 a retiré aux visiteurs anonymes (rôle anon) le droit
-- d'exécuter les fonctions d'aide my_pro_ids(), my_writable_pro_ids()…
-- Or les règles « équipe » de services, appointments, clients, team_members…
-- s'appliquent à tous les rôles et appellent ces fonctions. PostgreSQL évalue
-- toutes les règles d'une requête : une lecture anonyme de services échoue
-- donc avec « permission denied for function my_writable_pro_ids », même si la
-- règle services_select_public l'autorise. Conséquence : les vitrines des
-- démos affichent leur liste de secours au lieu des prestations de la base.
--
-- Correction : rendre ces fonctions exécutables par anon. Elles ne lisent que
-- les droits de l'utilisateur connecté (auth.uid()) : pour un visiteur
-- anonyme, auth.uid() est nul, elles renvoient un ensemble vide ou false.
-- Aucune donnée n'est exposée ; les règles anonymes redeviennent simplement
-- évaluables (lecture publique des prestations, résultat vide ailleurs).
-- my_pro_context() reste réservée aux comptes connectés (appelée après
-- connexion seulement).
-- ============================================================================

GRANT EXECUTE ON FUNCTION
  public.my_pro_ids(),
  public.my_writable_pro_ids(),
  public.my_admin_pro_ids(),
  public.is_professional(),
  public.is_pro_admin(),
  public.client_visible_to_me(text, boolean)
TO anon;

-- Vérification (en tant que visiteur, dans l'API REST ou le site) :
--   GET /rest/v1/services?select=id&limit=1      → une liste, plus d'erreur 42501
--   GET /rest/v1/appointments?select=id&limit=1  → [] (aucune donnée visible)
