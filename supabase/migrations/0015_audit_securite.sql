-- 0015 : corrections issues de l'audit de la base du 13/12/2026.
-- À exécuter en une fois dans le SQL Editor de Supabase, après 0014.
-- Rejouable : chaque instruction remplace ou supprime si l'objet existe.
--
-- 1. Un compte quelconque pouvait créer sa propre ligne `professionals`
--    (politique professionals_insert_own) avec le tag d'une démo, puis lire
--    et modifier les fiches de tous les clients de cette démo
--    (clients_select_pro → client_visible_to_me). Il pouvait aussi devenir le
--    professionnel affiché par la vitrine Standard, qui n'en a pas encore.
--    Les professionnels se créent désormais à la main (SQL ou clé service) ;
--    un professionnel ne peut plus changer son tag ni son user_id.
-- 2. Deux politiques d'insertion de rendez-vous coexistaient ; Postgres les
--    combine par OU, donc la plus permissive gagnait : prestation d'un autre
--    établissement, prestation désactivée, client banni (chemin
--    appointments_insert_checked sans not_banned). Une seule politique reste.
-- 3. Un visiteur ou un client ne voit pas les rendez-vous des autres (RLS) :
--    les créneaux déjà pris s'affichaient libres et la réservation échouait
--    ensuite sur la contrainte de chevauchement. busy_slots() renvoie
--    seulement les heures occupées d'une journée, sans aucune donnée client.
-- 4. Fonctions de déclencheur appelables par l'API : droit d'exécution retiré
--    (un déclencheur s'exécute sans ce droit). search_path fixé partout.
-- 5. Politiques en double (anciennes *_own couvertes par les politiques
--    d'équipe de 0013) supprimées ; auth.uid() évalué une fois par requête.
-- 6. Index des clés étrangères manquants.

begin;

-- 1. Professionnels ---------------------------------------------------------
drop policy if exists professionals_insert_own on public.professionals;
drop policy if exists professionals_delete_own on public.professionals;
drop policy if exists professionals_update_own on public.professionals;
create policy professionals_update_own on public.professionals
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.protect_professional_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.id is distinct from old.id
       or new.user_id is distinct from old.user_id
       or new.tag_bd is distinct from old.tag_bd then
      raise exception 'Colonne non modifiable depuis l''application' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists protect_professional_columns on public.professionals;
create trigger protect_professional_columns
  before update on public.professionals
  for each row execute function public.protect_professional_columns();

-- 2. Rendez-vous : une seule politique d'insertion --------------------------
drop policy if exists appointments_insert_public on public.appointments;
drop policy if exists appointments_insert_checked on public.appointments;
create policy appointments_insert_checked on public.appointments
  for insert to anon, authenticated
  with check (
    exists (
      select 1 from public.services s
       where s.id = appointments.service_id
         and s.professional_id = appointments.professional_id
         and s.is_active and not s.is_deleted
    )
    and (
      -- visiteur ou client : demande en attente, dans le futur, pour lui-même
      (
        status = 'pending'
        and start_time > now()
        and (
          client_id is null
          or (client_id = (select auth.uid()) and (select public.not_banned()))
        )
      )
      -- équipe de l'établissement
      or (
        professional_id in (select public.my_writable_pro_ids())
        and (client_id is null or public.is_pro_of_client(client_id))
      )
    )
  );

drop policy if exists appointments_select_own on public.appointments;
create policy appointments_select_own on public.appointments
  for select
  using ((select auth.uid()) = client_id or professional_id in (select public.my_pro_ids()));

drop policy if exists appointments_update_own on public.appointments;
create policy appointments_update_own on public.appointments
  for update
  using ((select auth.uid()) = client_id or professional_id in (select public.my_writable_pro_ids()))
  with check ((select auth.uid()) = client_id or professional_id in (select public.my_writable_pro_ids()));

-- 3. Créneaux occupés, sans donnée personnelle --------------------------------
create or replace function public.busy_slots(
  p_professional uuid, p_tag text, p_from timestamptz, p_to timestamptz
)
returns table (id uuid, start_time timestamptz, end_time timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.start_time, a.end_time
    from public.appointments a
   where a.professional_id = p_professional
     and a.tag_bd = p_tag
     and a.status <> 'cancelled'
     and a.start_time >= p_from
     and a.start_time <= p_to
     and p_to - p_from <= interval '2 days';
$$;
revoke all on function public.busy_slots(uuid, text, timestamptz, timestamptz) from public;
grant execute on function public.busy_slots(uuid, text, timestamptz, timestamptz) to anon, authenticated;

-- 4. Fonctions de déclencheur et search_path ---------------------------------
revoke execute on function public.guard_appointment_update() from public, anon, authenticated;
revoke execute on function public.handle_new_appointment() from public, anon, authenticated;
revoke execute on function public.handle_new_auth_user() from public, anon, authenticated;
revoke execute on function public.inherit_pro_tag() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
revoke execute on function public.protect_client_columns() from public, anon, authenticated;
revoke execute on function public.clamp_person_name() from public, anon, authenticated;
revoke execute on function public.protect_professional_columns() from public, anon, authenticated;
alter function public.clamp_person_name() set search_path = '';
alter function public.protect_client_columns() set search_path = '';

-- 5. Politiques en double ----------------------------------------------------
-- Prestations : l'équipe (dont le propriétaire) passe par services_team_*.
drop policy if exists services_insert_own on public.services;
drop policy if exists services_update_own on public.services;
drop policy if exists services_delete_own on public.services;
drop policy if exists services_select_public on public.services;
create policy services_select_public on public.services
  for select using (not is_deleted);

-- Disponibilités et règles : availabilities_team_write / availability_rules_team_write.
drop policy if exists availabilities_insert_own on public.availabilities;
drop policy if exists availabilities_update_own on public.availabilities;
drop policy if exists availabilities_delete_own on public.availabilities;
drop policy if exists availabilities_team_select on public.availabilities;      -- couvert par availabilities_select_public (true)
drop policy if exists availability_rules_insert_own on public.availability_rules;
drop policy if exists availability_rules_update_own on public.availability_rules;
drop policy if exists availability_rules_delete_own on public.availability_rules;
drop policy if exists availability_rules_team_select on public.availability_rules; -- couvert par availability_rules_select_public (true)

-- Notes : client_notes_team_write / client_notes_team_select.
drop policy if exists client_notes_owner_all on public.client_notes;

-- Messages : la partie « professionnel » est couverte par messages_team_*.
drop policy if exists messages_select_participant on public.messages;
create policy messages_select_participant on public.messages
  for select using ((select auth.uid()) = client_id);
drop policy if exists messages_update_read on public.messages;
create policy messages_update_read on public.messages
  for update to authenticated
  using ((select auth.uid()) = client_id)
  with check ((select auth.uid()) = client_id);
drop policy if exists messages_insert_participant on public.messages;
create policy messages_insert_participant on public.messages
  for insert to authenticated
  with check (
    sender = 'client' and (select auth.uid()) = client_id
  );

-- Clients : clients_select_own et clients_update_own sont inclus dans *_own_or_pro.
drop policy if exists clients_select_own on public.clients;
drop policy if exists clients_update_own on public.clients;
drop policy if exists clients_select_own_or_pro on public.clients;
create policy clients_select_own_or_pro on public.clients
  for select to authenticated
  using (id = (select auth.uid()) or public.is_pro_of_client(id));
drop policy if exists clients_update_own_or_pro on public.clients;
create policy clients_update_own_or_pro on public.clients
  for update to authenticated
  using (id = (select auth.uid()) or public.is_pro_of_client(id))
  with check (id = (select auth.uid()) or public.is_pro_of_client(id));
drop policy if exists clients_insert_own on public.clients;
create policy clients_insert_own on public.clients
  for insert to authenticated
  with check ((select auth.uid()) = id and is_banned = false and ban = 'non');

drop policy if exists team_members_select on public.team_members;
create policy team_members_select on public.team_members
  for select
  using (user_id = (select auth.uid()) or professional_id in (select public.my_admin_pro_ids()));

-- Images des prestations : comme les prestations, l'équipe qui peut écrire
-- (propriétaire, admin, employé) gère le dossier de son établissement.
drop policy if exists service_images_owner_insert on storage.objects;
drop policy if exists service_images_owner_update on storage.objects;
drop policy if exists service_images_owner_delete on storage.objects;
create policy service_images_owner_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'service-images'
    and (storage.foldername(name))[1] in (select id::text from public.my_writable_pro_ids() as id));
create policy service_images_owner_update on storage.objects
  for update to authenticated
  using (bucket_id = 'service-images'
    and (storage.foldername(name))[1] in (select id::text from public.my_writable_pro_ids() as id))
  with check (bucket_id = 'service-images'
    and (storage.foldername(name))[1] in (select id::text from public.my_writable_pro_ids() as id));
create policy service_images_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'service-images'
    and (storage.foldername(name))[1] in (select id::text from public.my_writable_pro_ids() as id));

-- 6. Index -------------------------------------------------------------------
create index if not exists idx_appointments_availability_id on public.appointments (availability_id);
create index if not exists idx_appointments_service_id on public.appointments (service_id);
create index if not exists idx_client_notes_client_id on public.client_notes (client_id);

commit;
