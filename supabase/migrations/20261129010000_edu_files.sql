-- 730스킨이어테라피 자료실 (2026-11-29)
-- 교육자료(PDF·이미지)를 올리고, 원장님이 파일마다 고른 승인 회원만 보게 한다.
-- - 파일마다 '내려받기 허용'을 고른다. 허용하지 않은 파일은 사이트 화면에서만 본다
-- - 파일은 비공개 저장소(edu-files)에 '<자료 id>/<파일 이름>'으로 둔다
-- - 볼 수 있는 사람 = 관리자, 또는 '승인 상태 + 그 자료에 골라 둔 회원'
-- - 누가 어떤 자료를 열어 봤는지 남긴다 (관리자만 봄)
-- - 표는 사이트에서 직접 읽거나 쓸 수 없다. 아래 함수로만 다룬다
-- - 기존 데이터는 건드리지 않는다

begin;

insert into storage.buckets (id, name, public, allowed_mime_types)
values ('edu-files', 'edu-files', false,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false,
  allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.edu_files (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text,                       -- 예: 팀 교육, 피부관리 교육
  storage_path text,                   -- 업로드 전에는 비어 있음
  file_type text check (file_type in ('pdf', 'image')),
  file_size bigint,
  allow_download boolean not null default false,
  is_active boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.edu_files enable row level security;
revoke all on public.edu_files from anon, authenticated;

create table if not exists public.edu_file_viewers (
  file_id uuid not null references public.edu_files(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (file_id, user_id)
);
create index if not exists edu_file_viewers_user_idx on public.edu_file_viewers (user_id);
alter table public.edu_file_viewers enable row level security;
revoke all on public.edu_file_viewers from anon, authenticated;

create table if not exists public.edu_file_opens (
  file_id uuid not null references public.edu_files(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  open_count integer not null default 1,
  downloaded_at timestamptz,
  primary key (file_id, user_id)
);
alter table public.edu_file_opens enable row level security;
revoke all on public.edu_file_opens from anon, authenticated;

-- 이 사람이 이 자료를 볼 수 있는지
create or replace function public.can_read_edu_file(p_object_name text)
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.is_site_admin() or exists (
    select 1
    from public.edu_files f
    join public.edu_file_viewers w on w.file_id = f.id and w.user_id = auth.uid()
    join public.profiles p on p.id = auth.uid() and p.education_status = 'approved'
    where f.is_active and f.storage_path = p_object_name
  );
$$;
revoke all on function public.can_read_edu_file(text) from public, anon;
grant execute on function public.can_read_edu_file(text) to authenticated;

drop policy if exists "Selected members read edu files" on storage.objects;
create policy "Selected members read edu files" on storage.objects
  for select to authenticated
  using (bucket_id = 'edu-files' and public.can_read_edu_file(name));

drop policy if exists "Admins upload edu files" on storage.objects;
create policy "Admins upload edu files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'edu-files' and public.is_site_admin());

drop policy if exists "Admins update edu files" on storage.objects;
create policy "Admins update edu files" on storage.objects
  for update to authenticated
  using (bucket_id = 'edu-files' and public.is_site_admin());

drop policy if exists "Admins delete edu files" on storage.objects;
create policy "Admins delete edu files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'edu-files' and public.is_site_admin());

-- ---------- 회원 ----------
create or replace function public.list_my_files()
returns table (id uuid, title text, description text, category text, storage_path text,
               file_type text, file_size bigint, allow_download boolean, created_at timestamptz)
language sql stable security definer set search_path = public, pg_temp as $$
  select f.id, f.title, f.description, f.category, f.storage_path, f.file_type, f.file_size,
         f.allow_download, f.created_at
  from public.edu_files f
  where f.is_active and f.storage_path is not null
    and (public.is_site_admin() or exists (
      select 1 from public.edu_file_viewers w
      join public.profiles p on p.id = w.user_id and p.education_status = 'approved'
      where w.file_id = f.id and w.user_id = auth.uid()))
  order by f.category nulls last, f.sort_order, f.created_at desc;
$$;

-- 열어 봤거나 내려받았다고 남긴다 (볼 수 있는 회원만, 관리자 제외)
create or replace function public.log_file_open(p_file_id uuid, p_download boolean)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or public.is_site_admin() then return; end if;
  if not exists (
    select 1 from public.edu_files f
    join public.edu_file_viewers w on w.file_id = f.id and w.user_id = v_uid
    join public.profiles p on p.id = v_uid and p.education_status = 'approved'
    where f.id = p_file_id and f.is_active
  ) then return; end if;
  insert into public.edu_file_opens (file_id, user_id, downloaded_at)
  values (p_file_id, v_uid, case when coalesce(p_download, false) then now() end)
  on conflict (file_id, user_id) do update set
    last_at = now(),
    open_count = public.edu_file_opens.open_count + 1,
    downloaded_at = case when coalesce(p_download, false) then now() else public.edu_file_opens.downloaded_at end;
end; $$;

-- ---------- 관리자 ----------
create or replace function public.admin_list_files()
returns table (id uuid, title text, description text, category text, storage_path text,
               file_type text, file_size bigint, allow_download boolean, is_active boolean,
               sort_order integer, created_at timestamptz, viewer_ids uuid[])
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_site_admin() then raise exception '관리자만 볼 수 있습니다'; end if;
  return query
    select f.id, f.title, f.description, f.category, f.storage_path, f.file_type, f.file_size,
           f.allow_download, f.is_active, f.sort_order, f.created_at,
           coalesce((select array_agg(w.user_id order by w.added_at) from public.edu_file_viewers w
                     where w.file_id = f.id), '{}'::uuid[])
    from public.edu_files f
    order by f.category nulls last, f.sort_order, f.created_at desc;
end; $$;

create or replace function public.admin_save_file(
  p_id uuid, p_title text, p_description text, p_category text,
  p_storage_path text, p_file_type text, p_file_size bigint,
  p_allow_download boolean, p_is_active boolean, p_sort_order integer)
returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid := p_id;
  v_path text := nullif(trim(coalesce(p_storage_path, '')), '');
begin
  if not public.is_site_admin() then raise exception '관리자만 바꿀 수 있습니다'; end if;
  if coalesce(trim(p_title), '') = '' then raise exception '자료 제목을 적어 주세요'; end if;
  if v_path is not null and v_id is not null and v_path not like v_id::text || '/%' then
    raise exception '자료 파일 위치가 올바르지 않습니다';
  end if;
  if v_path is not null and coalesce(p_file_type, '') not in ('pdf', 'image') then
    raise exception 'PDF나 이미지 파일만 올릴 수 있습니다';
  end if;

  -- 새 자료는 파일을 올리기 전이라 항상 비공개로 만든다
  if v_id is null then
    insert into public.edu_files (title, description, category, allow_download, is_active, sort_order)
    values (trim(p_title), nullif(trim(coalesce(p_description, '')), ''),
            nullif(trim(coalesce(p_category, '')), ''), coalesce(p_allow_download, false),
            false, coalesce(p_sort_order, 0))
    returning id into v_id;
  else
    update public.edu_files set
      title = trim(p_title),
      description = nullif(trim(coalesce(p_description, '')), ''),
      category = nullif(trim(coalesce(p_category, '')), ''),
      storage_path = coalesce(v_path, storage_path),
      file_type = case when v_path is not null then p_file_type else file_type end,
      file_size = case when v_path is not null then p_file_size else file_size end,
      allow_download = coalesce(p_allow_download, false),
      is_active = coalesce(p_is_active, false) and coalesce(v_path, storage_path) is not null,
      sort_order = coalesce(p_sort_order, 0),
      updated_at = now()
    where id = v_id;
    if not found then raise exception '해당 자료를 찾지 못했습니다'; end if;
  end if;
  return v_id;
end; $$;

create or replace function public.admin_set_file_viewers(p_file_id uuid, p_user_ids uuid[])
returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_n integer;
begin
  if not public.is_site_admin() then raise exception '관리자만 바꿀 수 있습니다'; end if;
  if not exists (select 1 from public.edu_files where id = p_file_id) then
    raise exception '해당 자료를 찾지 못했습니다';
  end if;
  delete from public.edu_file_viewers
  where file_id = p_file_id and not (user_id = any(coalesce(p_user_ids, '{}'::uuid[])));
  insert into public.edu_file_viewers (file_id, user_id)
  select p_file_id, u from unnest(coalesce(p_user_ids, '{}'::uuid[])) u
  join public.profiles p on p.id = u
  on conflict do nothing;
  select count(*) into v_n from public.edu_file_viewers where file_id = p_file_id;
  return v_n;
end; $$;

create or replace function public.admin_delete_file(p_id uuid)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_path text;
begin
  if not public.is_site_admin() then raise exception '관리자만 바꿀 수 있습니다'; end if;
  delete from public.edu_files where id = p_id returning storage_path into v_path;
  if not found then raise exception '해당 자료를 찾지 못했습니다'; end if;
  return v_path;
end; $$;

create or replace function public.admin_list_file_opens()
returns table (file_id uuid, user_id uuid, first_at timestamptz, last_at timestamptz,
               open_count integer, downloaded_at timestamptz)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_site_admin() then raise exception '관리자만 볼 수 있습니다'; end if;
  return query select o.file_id, o.user_id, o.first_at, o.last_at, o.open_count, o.downloaded_at
               from public.edu_file_opens o;
end; $$;

revoke all on function public.list_my_files() from public, anon;
revoke all on function public.log_file_open(uuid, boolean) from public, anon;
revoke all on function public.admin_list_files() from public, anon;
revoke all on function public.admin_save_file(uuid, text, text, text, text, text, bigint, boolean, boolean, integer) from public, anon;
revoke all on function public.admin_set_file_viewers(uuid, uuid[]) from public, anon;
revoke all on function public.admin_delete_file(uuid) from public, anon;
revoke all on function public.admin_list_file_opens() from public, anon;
grant execute on function public.list_my_files() to authenticated;
grant execute on function public.log_file_open(uuid, boolean) to authenticated;
grant execute on function public.admin_list_files() to authenticated;
grant execute on function public.admin_save_file(uuid, text, text, text, text, text, bigint, boolean, boolean, integer) to authenticated;
grant execute on function public.admin_set_file_viewers(uuid, uuid[]) to authenticated;
grant execute on function public.admin_delete_file(uuid) to authenticated;
grant execute on function public.admin_list_file_opens() to authenticated;

commit;
