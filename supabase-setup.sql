-- Configuration Supabase de l'app (notes, chants, sets, équipes).
-- À coller dans Supabase : SQL Editor > New query > Run. Le script peut être relancé sans risque.

-- ===== Documents : une ligne par note, chant, set, chant d'un set, enregistrement, note perso =====
-- data._ts = { champ: horodatage de sa dernière modification } : sert à fusionner champ par champ.
create table if not exists public.docs (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  team_id uuid,
  kind text not null,
  data jsonb not null default '{}'::jsonb,
  updated bigint not null,
  deleted boolean not null default false
);
alter table public.docs drop constraint if exists docs_kind_check;
alter table public.docs add constraint docs_kind_check check (kind in ('note', 'song', 'set', 'item', 'rec', 'pnote'));
create index if not exists docs_user_id_idx on public.docs (user_id);
create index if not exists docs_team_id_idx on public.docs (team_id);
create index if not exists docs_updated_idx on public.docs (updated);

-- ===== Équipes =====
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.team_members (
  team_id uuid not null references public.teams on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  name text not null default '',
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
create index if not exists team_members_user_idx on public.team_members (user_id);
alter table public.docs drop constraint if exists docs_team_fk;
alter table public.docs add constraint docs_team_fk foreign key (team_id) references public.teams on delete cascade;

-- Fonctions internes (schéma privé, non exposé par l'API) utilisées par les règles d'accès
create schema if not exists private;
grant usage on schema private to authenticated;
create or replace function private.my_team_ids() returns setof uuid
language sql stable security definer set search_path = public
as $$ select team_id from public.team_members where user_id = auth.uid() $$;
create or replace function private.my_admin_team_ids() returns setof uuid
language sql stable security definer set search_path = public
as $$ select team_id from public.team_members where user_id = auth.uid() and role = 'admin' $$;
revoke execute on function private.my_team_ids(), private.my_admin_team_ids() from public, anon;
grant execute on function private.my_team_ids(), private.my_admin_team_ids() to authenticated;
create index if not exists teams_created_by_idx on public.teams (created_by);

-- ===== Règles d'accès =====
alter table public.docs enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
drop policy if exists "teams visibles" on public.teams;
create policy "teams visibles" on public.teams for select to authenticated using (id in (select private.my_team_ids()));
drop policy if exists "teams admin" on public.teams;
create policy "teams admin" on public.teams for update to authenticated
  using (id in (select private.my_admin_team_ids())) with check (id in (select private.my_admin_team_ids()));
drop policy if exists "membres visibles" on public.team_members;
create policy "membres visibles" on public.team_members for select to authenticated using (team_id in (select private.my_team_ids()));
drop policy if exists "quitter ou retirer" on public.team_members;
create policy "quitter ou retirer" on public.team_members for delete to authenticated
  using (user_id = (select auth.uid()) or team_id in (select private.my_admin_team_ids()));
-- Lecture : mes documents + ceux de mes équipes. Écriture : mes documents perso ; dans une équipe,
-- les responsables modifient tout, les musiciens gèrent seulement leurs propres enregistrements.
drop policy if exists "docs perso" on public.docs;
drop policy if exists "docs lecture" on public.docs;
drop policy if exists "docs ajout" on public.docs;
drop policy if exists "docs modif" on public.docs;
create policy "docs lecture" on public.docs for select to authenticated
  using (user_id = (select auth.uid()) or team_id in (select private.my_team_ids()));
create policy "docs ajout" on public.docs for insert to authenticated with check (
  (team_id is null and user_id = (select auth.uid()))
  or team_id in (select private.my_admin_team_ids())
  or (kind = 'rec' and user_id = (select auth.uid()) and team_id in (select private.my_team_ids())));
create policy "docs modif" on public.docs for update to authenticated using (
  (team_id is null and user_id = (select auth.uid()))
  or team_id in (select private.my_admin_team_ids())
  or (kind = 'rec' and user_id = (select auth.uid()) and team_id in (select private.my_team_ids())))
with check (
  (team_id is null and user_id = (select auth.uid()))
  or team_id in (select private.my_admin_team_ids())
  or (kind = 'rec' and user_id = (select auth.uid()) and team_id in (select private.my_team_ids())));

-- ===== Fusion champ par champ (atomique) : la modification la plus récente de chaque champ gagne =====
create or replace function public.merge_doc(p_id text, p_kind text, p_team uuid, p_data jsonb, p_deleted boolean default false)
returns public.docs language plpgsql security invoker set search_path = public
as $$
declare
  d public.docs; m jsonb; k text;
  tin jsonb := coalesce(p_data -> '_ts', '{}'::jsonb); tcur jsonb;
  now_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000);
begin
  select * into d from public.docs where id = p_id for update;
  if not found then
    insert into public.docs (id, team_id, kind, data, updated, deleted)
    values (p_id, p_team, p_kind, p_data, now_ms, coalesce(p_deleted, false)) returning * into d;
    return d;
  end if;
  m := d.data; tcur := coalesce(d.data -> '_ts', '{}'::jsonb);
  for k in select jsonb_object_keys(p_data) loop
    if k <> '_ts' and coalesce((tin ->> k)::numeric, 0) >= coalesce((tcur ->> k)::numeric, 0) then
      m := jsonb_set(m, array[k], p_data -> k, true);
      tcur := jsonb_set(tcur, array[k], coalesce(tin -> k, '0'::jsonb), true);
    end if;
  end loop;
  m := jsonb_set(m, '{_ts}', tcur, true);
  update public.docs set data = m, updated = greatest(now_ms, d.updated + 1),
    deleted = d.deleted or coalesce(p_deleted, false), team_id = coalesce(p_team, d.team_id)
  where id = p_id returning * into d;
  return d;
end $$;

-- ===== Gestion des équipes =====
create or replace function public.new_code() returns text language sql volatile set search_path = public
as $$ select upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)) $$;
create or replace function public.create_team(p_name text, p_member_name text) returns public.teams
language plpgsql security definer set search_path = public
as $$
declare t public.teams; c text;
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  loop c := public.new_code(); exit when not exists (select 1 from public.teams where code = c); end loop;
  insert into public.teams (name, code, created_by) values (coalesce(nullif(trim(p_name), ''), 'Mon équipe'), c, auth.uid()) returning * into t;
  insert into public.team_members (team_id, user_id, role, name) values (t.id, auth.uid(), 'admin', coalesce(trim(p_member_name), ''));
  return t;
end $$;
create or replace function public.join_team(p_code text, p_member_name text) returns public.teams
language plpgsql security definer set search_path = public
as $$
declare t public.teams;
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  select * into t from public.teams where code = upper(trim(p_code));
  if not found then raise exception 'code_invalide'; end if;
  insert into public.team_members (team_id, user_id, role, name) values (t.id, auth.uid(), 'member', coalesce(trim(p_member_name), ''))
  on conflict (team_id, user_id) do update set name = case when excluded.name <> '' then excluded.name else public.team_members.name end;
  return t;
end $$;
create or replace function public.set_member_role(p_team uuid, p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.team_members where team_id = p_team and user_id = auth.uid() and role = 'admin') then raise exception 'reserve_responsable'; end if;
  if p_role not in ('admin', 'member') then raise exception 'role_invalide'; end if;
  if p_role = 'member' and (select count(*) from public.team_members where team_id = p_team and role = 'admin' and user_id <> p_user) = 0 then raise exception 'dernier_responsable'; end if;
  update public.team_members set role = p_role where team_id = p_team and user_id = p_user;
end $$;
create or replace function public.set_my_name(p_team uuid, p_name text) returns void
language sql security definer set search_path = public
as $$ update public.team_members set name = trim(p_name) where team_id = p_team and user_id = auth.uid() $$;
create or replace function public.renew_team_code(p_team uuid) returns text
language plpgsql security definer set search_path = public
as $$
declare c text;
begin
  if not exists (select 1 from public.team_members where team_id = p_team and user_id = auth.uid() and role = 'admin') then raise exception 'reserve_responsable'; end if;
  loop c := public.new_code(); exit when not exists (select 1 from public.teams where code = c); end loop;
  update public.teams set code = c where id = p_team;
  return c;
end $$;
revoke execute on function public.create_team(text, text), public.join_team(text, text), public.set_member_role(uuid, uuid, text),
  public.set_my_name(uuid, text), public.renew_team_code(uuid), public.merge_doc(text, text, uuid, jsonb, boolean),
  public.new_code() from public, anon;
grant execute on function public.create_team(text, text), public.join_team(text, text), public.set_member_role(uuid, uuid, text),
  public.set_my_name(uuid, text), public.renew_team_code(uuid), public.merge_doc(text, text, uuid, jsonb, boolean) to authenticated;

-- ===== Audio : chacun écrit dans son dossier ; lecture de ses fichiers et de ceux de ses équipes =====
insert into storage.buckets (id, name, public) values ('audio', 'audio', false) on conflict (id) do nothing;
drop policy if exists "audio perso" on storage.objects;
drop policy if exists "audio lecture" on storage.objects;
drop policy if exists "audio ajout" on storage.objects;
drop policy if exists "audio maj" on storage.objects;
drop policy if exists "audio suppr" on storage.objects;
create policy "audio lecture" on storage.objects for select to authenticated using (
  bucket_id = 'audio' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or exists (select 1 from public.docs d where d.id = storage.filename(name) and d.kind = 'rec' and d.team_id in (select private.my_team_ids()))));
create policy "audio ajout" on storage.objects for insert to authenticated
  with check (bucket_id = 'audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "audio maj" on storage.objects for update to authenticated
  using (bucket_id = 'audio' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "audio suppr" on storage.objects for delete to authenticated
  using (bucket_id = 'audio' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ===== Temps réel =====
do $$ begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then create publication supabase_realtime; end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'docs') then alter publication supabase_realtime add table public.docs; end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'teams') then alter publication supabase_realtime add table public.teams; end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'team_members') then alter publication supabase_realtime add table public.team_members; end if;
end $$;

-- ===== Envoi conditionnel (« compare-and-set ») utilisé par l'app =====
-- L'écriture n'est acceptée que si le document n'a pas changé sur le serveur depuis la version sur
-- laquelle l'appareil s'est basé (p_expect). Sinon rien n'est écrit et la version actuelle est
-- renvoyée : l'appareil fusionne (texte caractère par caractère, autres champs par horodatage)
-- puis renvoie. Ainsi, deux personnes qui écrivent en même temps ne s'écrasent jamais.
create or replace function public.cas_doc(p_id text, p_kind text, p_team uuid, p_data jsonb, p_expect bigint, p_deleted boolean default false)
returns jsonb language plpgsql security invoker set search_path = public
as $$
declare
  d public.docs;
  now_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000);
begin
  select * into d from public.docs where id = p_id for update;
  if not found then
    insert into public.docs (id, team_id, kind, data, updated, deleted)
    values (p_id, p_team, p_kind, p_data, now_ms, coalesce(p_deleted, false)) returning * into d;
    return jsonb_build_object('ok', true, 'row', to_jsonb(d));
  end if;
  if d.updated <> coalesce(p_expect, 0) and not coalesce(p_deleted, false) then
    return jsonb_build_object('ok', false, 'row', to_jsonb(d));
  end if;
  update public.docs set data = case when coalesce(p_deleted, false) then d.data else p_data end,
    updated = greatest(now_ms, d.updated + 1),
    deleted = d.deleted or coalesce(p_deleted, false), team_id = coalesce(p_team, d.team_id)
  where id = p_id returning * into d;
  return jsonb_build_object('ok', true, 'row', to_jsonb(d));
end $$;
revoke execute on function public.cas_doc(text, text, uuid, jsonb, bigint, boolean) from public, anon;
grant execute on function public.cas_doc(text, text, uuid, jsonb, bigint, boolean) to authenticated;

-- ===== Confirmation automatique des nouveaux comptes =====
-- Les membres d'une équipe peuvent se connecter tout de suite, sans e-mail de confirmation.
-- (Pour revenir en arrière : drop trigger auto_confirm_new_user on auth.users;)
create or replace function private.auto_confirm_new_user() returns trigger
language plpgsql security definer set search_path = auth, public
as $$
begin
  if new.email_confirmed_at is null then new.email_confirmed_at := now(); end if;
  return new;
end $$;
revoke execute on function private.auto_confirm_new_user() from public, anon, authenticated;
drop trigger if exists auto_confirm_new_user on auth.users;
create trigger auto_confirm_new_user before insert on auth.users
  for each row execute function private.auto_confirm_new_user();

-- Espace utilisé (affiché dans les réglages de l'app) : tailles seulement, en lecture
create or replace function public.usage_stats()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'db', pg_catalog.pg_database_size(current_database()),
    'audio', (select coalesce(sum((o.metadata->>'size')::bigint), 0) from storage.objects o where o.bucket_id = 'audio'),
    'files', (select count(*) from storage.objects o where o.bucket_id = 'audio'),
    'mine', (select coalesce(sum((o.metadata->>'size')::bigint), 0) from storage.objects o where o.bucket_id = 'audio' and split_part(o.name, '/', 1) = (select auth.uid())::text)
  );
$$;
revoke all on function public.usage_stats() from public, anon;
grant execute on function public.usage_stats() to authenticated;

-- Partage d'un set en lecture seule (lien secret, sans compte)
create or replace function public.shared_set(p_token text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  with s as (
    select d.id, d.data from public.docs d
    where d.kind = 'set' and not d.deleted and length(coalesce(p_token, '')) >= 20 and d.data->>'shareToken' = p_token
    limit 1
  ),
  its as (
    select i.data from public.docs i, s
    where i.kind = 'item' and not i.deleted and i.data->>'setId' = s.id
  ),
  sg as (
    select d.id, d.data from public.docs d
    where d.kind = 'song' and not d.deleted and d.id in (select its.data->>'songId' from its)
  )
  select case when exists (select 1 from s) then json_build_object(
    'set', (select json_build_object('name', s.data->>'name', 'date', s.data->>'date', 'time', s.data->>'time', 'place', s.data->>'place', 'notes', s.data->>'notes') from s),
    'items', (select coalesce(json_agg(json_build_object(
        'songId', its.data->>'songId', 'title', its.data->>'title', 'key', its.data->>'key', 'pos', its.data->'pos',
        'note', its.data->>'note', 'lead', its.data->>'lead', 'struct', its.data->'struct', 'degs', its.data->'degs',
        'chordpro', its.data->>'chordpro', 'video', its.data->>'video')
        order by (its.data->>'pos')::numeric), '[]'::json) from its),
    'songs', (select coalesce(json_object_agg(sg.id, json_build_object(
        'title', sg.data->>'title', 'artist', sg.data->>'artist', 'key', sg.data->>'key', 'bpm', sg.data->>'bpm', 'sig', sg.data->>'sig',
        'struct', sg.data->'struct', 'chordpro', sg.data->>'chordpro', 'videos', sg.data->'videos', 'links', sg.data->>'links')), '{}'::json) from sg)
  ) else null end;
$$;
revoke all on function public.shared_set(text) from public;
grant execute on function public.shared_set(text) to anon, authenticated;

-- Index partiels : lien de lecture (jeton) et chants d'un set
create index if not exists docs_share_token_idx on public.docs ((data->>'shareToken')) where kind = 'set' and data ? 'shareToken';
create index if not exists docs_item_set_idx on public.docs ((data->>'setId')) where kind = 'item';

-- =====================================================================
-- Administrateur de l'application (voir la migration « app_admin ») :
-- table private.app_admins, private.is_app_admin(), my_team_ids / my_admin_team_ids
-- étendues à toutes les équipes pour l'administrateur, renew_team_code et set_member_role
-- ouverts à l'administrateur, public.am_i_admin(), public.admin_overview(),
-- public.admin_delete_user(uuid). Les documents personnels des autres comptes restent privés.
-- Ajouter un administrateur :  insert into private.app_admins (user_id) values ('<uuid>');
-- =====================================================================

-- ===================================================================================
-- Corbeille (20 jours) : on note quand et par qui un document est supprimé ; il reste
-- restaurable 20 jours (trash_list / restore_doc), puis la fonction audio-url (op « purge »)
-- l'efface pour de bon avec ses fichiers audio.
-- ===================================================================================
alter table public.docs add column if not exists deleted_at bigint, add column if not exists deleted_by uuid;
create index if not exists docs_trash_idx on public.docs (deleted_at) where deleted;
-- (cas_doc remplit deleted_at / deleted_by à la suppression ; voir la migration
--  « corbeille_20_jours » du projet pour les fonctions can_restore, trash_list, restore_doc,
--  purge_trash et purge_trash_service.)

-- Pastilles de rôle des membres (Chant, Piano, Basse…) : colonne tags + public.set_member_tags
-- (le membre lui-même ou un responsable de l'équipe ; 12 max, 24 caractères chacune).
alter table public.team_members add column if not exists tags text[] not null default '{}';

-- Supprimer son propre compte : public.delete_my_account() (voir migration « supprimer_mon_compte ») ;
-- les fichiers audio perso sont notés dans private.files_to_purge et effacés par la purge quotidienne.

-- =====================================================================
-- v115 : répétitions partagées (réponses des membres) et signalement des erreurs
-- =====================================================================
-- Une répétition partagée est un document « pnote » (type reh) rattaché à l'équipe : lisible par
-- les membres, modifiable par les responsables. Chaque membre répond avec un document « rsvp »
-- à son nom (comme ses enregistrements : il peut l'écrire même s'il n'est pas responsable).
alter table public.docs drop constraint if exists docs_kind_check;
alter table public.docs add constraint docs_kind_check check (kind in ('note', 'song', 'set', 'item', 'rec', 'pnote', 'rsvp'));
alter policy "docs ajout" on public.docs with check (
  ((team_id is null) and (user_id = (select auth.uid())))
  or (team_id in (select private.my_admin_team_ids()))
  or ((kind in ('rec', 'rsvp')) and (user_id = (select auth.uid())) and (team_id in (select private.my_team_ids())))
);
alter policy "docs modif" on public.docs using (
  ((team_id is null) and (user_id = (select auth.uid())))
  or (team_id in (select private.my_admin_team_ids()))
  or ((kind in ('rec', 'rsvp')) and (user_id = (select auth.uid())) and (team_id in (select private.my_team_ids())))
) with check (
  ((team_id is null) and (user_id = (select auth.uid())))
  or (team_id in (select private.my_admin_team_ids()))
  or ((kind in ('rec', 'rsvp')) and (user_id = (select auth.uid())) and (team_id in (select private.my_team_ids())))
);
-- Erreurs de l'app : tout le monde peut en envoyer, seul l'administrateur de l'app les lit.
create table if not exists public.app_errors (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid default auth.uid(),
  version text,
  msg text not null check (char_length(msg) <= 1000),
  stack text check (char_length(stack) <= 4000),
  url text check (char_length(url) <= 500),
  ua text check (char_length(ua) <= 400)
);
alter table public.app_errors enable row level security;
create policy "erreurs envoi" on public.app_errors for insert to anon, authenticated with check (user_id is null or user_id = (select auth.uid()));
create policy "erreurs lecture admin" on public.app_errors for select to authenticated using ((select public.am_i_admin()));
create index if not exists app_errors_at_idx on public.app_errors (at desc);

-- =====================================================================
-- v121 : abonnement d'agenda (un lien secret par compte, lu par la fonction « agenda »)
-- =====================================================================
create table if not exists public.cal_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  token text not null unique,
  created_at timestamptz not null default now()
);
alter table public.cal_tokens enable row level security;
-- (voir la migration « calendar_subscription » : fonctions my_cal_token(p_reset) pour l'app,
--  et cal_feed_rows(p_token), réservée au serveur, qui liste les répétitions du compte ;
--  v138 : cal_feed_sets(p_token), réservée au serveur, qui liste ses sets avec les chants)

-- Membres autorisés à diriger le mode scène (choisis par un responsable)
alter table public.team_members add column if not exists can_lead boolean not null default false;
create or replace function public.set_member_lead(p_team uuid, p_user uuid, p_on boolean)
returns void language plpgsql security definer set search_path to ''
as $$
begin
  if not (p_team in (select private.my_admin_team_ids())) then raise exception 'reserve_responsable'; end if;
  update public.team_members set can_lead = coalesce(p_on, false) where team_id = p_team and user_id = p_user;
  if not found then raise exception 'membre_introuvable'; end if;
end $$;
revoke all on function public.set_member_lead(uuid, uuid, boolean) from public, anon;
grant execute on function public.set_member_lead(uuid, uuid, boolean) to authenticated;

-- Rappels (notifications push) : abonnements par appareil, journal anti-doublon, rendez-vous à rappeler.
-- Clés VAPID et clé d'appel programmé rangées dans le Vault (push_vapid_public, push_vapid_private,
-- push_cron_key) : jamais dans ce fichier. Fonction d'envoi : supabase/functions/push (verify_jwt = false).
create extension if not exists pg_net;
create extension if not exists pg_cron;
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh text not null, auth text not null, tz text not null default 'Europe/Paris',
  want_reh boolean not null default true, want_set boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
create policy "mes abonnements (lire)" on public.push_subs for select to authenticated using (user_id = (select auth.uid()));
create policy "mes abonnements (ajouter)" on public.push_subs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "mes abonnements (modifier)" on public.push_subs for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "mes abonnements (retirer)" on public.push_subs for delete to authenticated using (user_id = (select auth.uid()));
create table if not exists public.push_log (user_id uuid not null, doc_id text not null, slot text not null, sent_at timestamptz not null default now(), primary key (user_id, doc_id, slot));
alter table public.push_log enable row level security;
-- push_due_rows() et push_keys() : voir la migration « push_reminders » / « push_keys_fn » (service_role seulement).
-- Envoi toutes les 15 minutes :
-- select cron.schedule('push-rappels', '*/15 * * * *', $$ select net.http_post(url := '<URL du projet>/functions/v1/push',
--   headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_key')),
--   body := '{}'::jsonb, timeout_milliseconds := 30000); $$);

-- v203 : contrôle léger de la synchro (lecture seule, limité à ce que la personne a le droit de voir : security invoker).
-- docs_digest : pour chaque type, nombre de documents et empreinte de leurs dates ; identique sur l'appareil → rien à télécharger.
-- docs_manifest : « identifiant : date » des types qui diffèrent, pour ne demander que les documents manquants ou anciens.
create or replace function public.docs_digest() returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object(
    'k', coalesce(jsonb_object_agg(x.kind, jsonb_build_array(x.n, x.s)) filter (where x.n > 0), '{}'::jsonb),
    'u', coalesce(max(x.u), 0))
  from (
    select d.kind,
           count(*) filter (where not d.deleted) as n,
           coalesce(sum(d.updated % 1000000007) filter (where not d.deleted), 0) as s,
           max(d.updated) as u
    from public.docs d
    group by d.kind
  ) x
$$;
create or replace function public.docs_manifest(p_kinds text[]) returns jsonb language sql stable set search_path to '' as $$
  select coalesce(jsonb_object_agg(x.kind, x.l), '{}'::jsonb)
  from (
    select d.kind, jsonb_object_agg(d.id, d.updated) as l
    from public.docs d
    where not d.deleted and d.kind = any (p_kinds)
    group by d.kind
  ) x
$$;
revoke all on function public.docs_digest() from public, anon;
revoke all on function public.docs_manifest(text[]) from public, anon;
grant execute on function public.docs_digest() to authenticated, service_role;
grant execute on function public.docs_manifest(text[]) to authenticated, service_role;
-- Rappels et abonnement d'agenda : ne lisent que le type demandé
create index if not exists docs_kind_idx on public.docs using btree (kind) where (not deleted);

-- Corbeille : effacement après 20 jours réparé (migration « corbeille_effacement_repare »).
-- Chaque DELETE doit avoir un WHERE : le serveur refuse les autres quand l'appel vient de l'API.
create or replace function private.purge_trash() returns jsonb language plpgsql security definer set search_path to '' as $function$
declare r jsonb; f jsonb;
begin
  with gone as (
    delete from public.docs where deleted and deleted_at is not null
      and deleted_at < floor(extract(epoch from now()) * 1000) - 20::bigint * 86400000
    returning id, kind, user_id, data
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'owner', coalesce(data->>'owner', user_id::text),
    'html', case when kind = 'note' then data->>'html' end,
    'prog', case when kind = 'set' and jsonb_typeof(data->'prog') = 'object' then data->'prog' end,
    'docs', case when kind = 'set' and jsonb_typeof(data->'docs') = 'array' then data->'docs' end)), '[]'::jsonb) into r from gone;
  with gone2 as (delete from private.files_to_purge where id is not null returning kind, id, owner, html)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'owner', owner::text, 'html', html)), '[]'::jsonb) into f from gone2;
  return r || f;
end $function$;

-- =====================================================================
-- v205 : documents joints aux notes (migration « documents_des_notes_corbeille »)
-- =====================================================================
-- data.docs d'une note : [{ f: fichier, n: nom, t: type, s: taille, v: version, o: auteur }]. private.note_files(data)
-- en donne les fichiers. Ils sont annoncés à la fonction « audio-url » comme des enregistrements
-- (<auteur de la note>/<fichier>) par private.purge_trash() (note supprimée depuis plus de 20 jours) et,
-- via private.files_to_purge, par public.delete_my_account(). Le reste de ces deux fonctions est inchangé.
create or replace function private.note_files(d jsonb) returns setof text language sql immutable set search_path to '' as $function$
  select x->>'f' from jsonb_array_elements(case when jsonb_typeof(d->'docs') = 'array' then d->'docs' else '[]'::jsonb end) x
  where x->>'f' ~ '^[A-Za-z0-9]{6,40}$'
$function$;
revoke all on function private.note_files(jsonb) from public, anon, authenticated;
create or replace function private.purge_trash() returns jsonb language plpgsql security definer set search_path to '' as $function$
declare r jsonb; f jsonb; n jsonb;
begin
  with gone as (
    delete from public.docs where deleted and deleted_at is not null
      and deleted_at < floor(extract(epoch from now()) * 1000) - 20::bigint * 86400000
    returning id, kind, user_id, data
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'owner', coalesce(data->>'owner', user_id::text),
    'html', case when kind = 'note' then data->>'html' end,
    'prog', case when kind = 'set' and jsonb_typeof(data->'prog') = 'object' then data->'prog' end,
    'docs', case when kind = 'set' and jsonb_typeof(data->'docs') = 'array' then data->'docs' end)), '[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('id', nf, 'kind', 'rec', 'owner', g.user_id::text)) from gone g cross join lateral private.note_files(g.data) nf where g.kind = 'note'), '[]'::jsonb)
  into r, n from gone;
  with gone2 as (delete from private.files_to_purge where id is not null returning kind, id, owner, html)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'owner', owner::text, 'html', html)), '[]'::jsonb) into f from gone2;
  return r || n || f;
end $function$;
-- Dans public.delete_my_account(), juste avant « delete from auth.users » :
--   insert into private.files_to_purge (kind, id, owner) select distinct 'rec', nf, me from public.docs d
--     cross join lateral private.note_files(d.data) nf where d.user_id = me and d.team_id is null and d.kind = 'note'
--     on conflict do nothing;
