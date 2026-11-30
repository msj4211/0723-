-- 자료실 '화면 워터마크 켜고 끄기'를 되돌린다 (2026-11-30)
-- 내려받은 파일에는 원래 워터마크가 없어서 필요 없는 기능이었다.
-- 함수들을 20261129010000_edu_files.sql 때 모습으로 돌리고 추가했던 칸을 지운다.
-- 자료·볼 사람·열람 기록은 그대로 둔다.

begin;

drop function if exists public.list_my_files();
create function public.list_my_files()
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

drop function if exists public.admin_list_files();
create function public.admin_list_files()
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

drop function if exists public.admin_save_file(uuid, text, text, text, text, text, bigint, boolean, boolean, integer, boolean);
drop function if exists public.admin_save_file(uuid, text, text, text, text, text, bigint, boolean, boolean, integer);
create function public.admin_save_file(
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

alter table public.edu_files drop column if exists show_watermark;

revoke all on function public.list_my_files() from public, anon;
grant execute on function public.list_my_files() to authenticated;
revoke all on function public.admin_list_files() from public, anon;
grant execute on function public.admin_list_files() to authenticated;
revoke all on function public.admin_save_file(uuid, text, text, text, text, text, bigint, boolean, boolean, integer) from public, anon;
grant execute on function public.admin_save_file(uuid, text, text, text, text, text, bigint, boolean, boolean, integer) to authenticated;

commit;
