-- 자료실: 파일 여러 개를 자료 하나로 묶기 (2026-12-03)
-- - 가맹점 폴더(예: 구미점)의 홍보물 여러 장을 자료 하나로 올리면, 원장님은 한 번 열어 다 보고
--   한 번에 내려받는다
-- - 첫 파일은 지금처럼 storage_path, 나머지는 extra_files 에 [{path, type, size, name}] 로 둔다
-- - 볼 수 있는 사람 규칙은 그대로: 묶인 파일도 그 자료를 볼 수 있는 사람만 열 수 있다
-- - 기존 자료는 extra_files = [] 라서 그대로 동작한다

begin;

alter table public.edu_files add column if not exists extra_files jsonb not null default '[]'::jsonb;

-- 저장소 읽기 권한: 묶인 파일 경로도 허용
create or replace function public.can_read_edu_file(p_object_name text)
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.is_site_admin() or exists (
    select 1
    from public.edu_files f
    join public.edu_file_viewers w on w.file_id = f.id and w.user_id = auth.uid()
    join public.profiles p on p.id = auth.uid() and p.education_status = 'approved'
    where f.is_active
      and (f.storage_path = p_object_name
           or f.extra_files @> jsonb_build_array(jsonb_build_object('path', p_object_name)))
  );
$$;
revoke all on function public.can_read_edu_file(text) from public, anon;
grant execute on function public.can_read_edu_file(text) to authenticated;

drop function if exists public.list_my_files();
create function public.list_my_files()
returns table (id uuid, title text, description text, category text, storage_path text,
               file_type text, file_size bigint, allow_download boolean, created_at timestamptz,
               extra_files jsonb)
language sql stable security definer set search_path = public, pg_temp as $$
  select f.id, f.title, f.description, f.category, f.storage_path, f.file_type, f.file_size,
         f.allow_download, f.created_at, f.extra_files
  from public.edu_files f
  where f.is_active and f.storage_path is not null
    and (public.is_site_admin() or exists (
      select 1 from public.edu_file_viewers w
      join public.profiles p on p.id = w.user_id and p.education_status = 'approved'
      where w.file_id = f.id and w.user_id = auth.uid()))
  order by f.category nulls last, f.sort_order, f.created_at desc;
$$;
revoke all on function public.list_my_files() from public, anon;
grant execute on function public.list_my_files() to authenticated;

drop function if exists public.admin_list_files();
create function public.admin_list_files()
returns table (id uuid, title text, description text, category text, storage_path text,
               file_type text, file_size bigint, allow_download boolean, is_active boolean,
               sort_order integer, created_at timestamptz, viewer_ids uuid[], extra_files jsonb)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_site_admin() then raise exception '관리자만 볼 수 있습니다'; end if;
  return query
    select f.id, f.title, f.description, f.category, f.storage_path, f.file_type, f.file_size,
           f.allow_download, f.is_active, f.sort_order, f.created_at,
           coalesce((select array_agg(w.user_id order by w.added_at) from public.edu_file_viewers w
                     where w.file_id = f.id), '{}'::uuid[]),
           f.extra_files
    from public.edu_files f
    order by f.category nulls last, f.sort_order, f.created_at desc;
end; $$;
revoke all on function public.admin_list_files() from public, anon;
grant execute on function public.admin_list_files() to authenticated;

-- 묶음에 파일 하나 더 붙이기 (경로는 그 자료 폴더 안이어야 한다)
create or replace function public.admin_add_file_extra(p_id uuid, p_path text, p_type text, p_size bigint, p_name text)
returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_n int;
begin
  if not public.is_site_admin() then raise exception '관리자만 바꿀 수 있습니다'; end if;
  if p_path is null or p_path not like p_id::text || '/%' then raise exception 'bad path'; end if;
  if p_type not in ('pdf', 'image') then raise exception 'bad type'; end if;
  update public.edu_files
     set extra_files = extra_files || jsonb_build_array(jsonb_build_object(
           'path', p_path, 'type', p_type, 'size', coalesce(p_size, 0), 'name', left(coalesce(p_name, ''), 120))),
         updated_at = now()
   where id = p_id
  returning jsonb_array_length(extra_files) into v_n;
  if v_n is null then raise exception '자료를 찾지 못했습니다'; end if;
  return v_n;
end; $$;
revoke all on function public.admin_add_file_extra(uuid, text, text, bigint, text) from public, anon;
grant execute on function public.admin_add_file_extra(uuid, text, text, bigint, text) to authenticated;

commit;
