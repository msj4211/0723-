-- 회원 공지 팝업 (2026-12-02)
-- 원장님이 관리자 화면에서 공지를 쓰고 켜면, 로그인한 승인 회원에게 팝업으로 뜬다.
-- - 손님(로그인 안 한 방문자)에게는 뜨지 않는다
-- - 표는 사이트에서 직접 읽거나 쓸 수 없다. 아래 함수로만 다룬다
-- - 기존 데이터는 건드리지 않는다

begin;

create table if not exists public.member_notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  link_url text,                       -- 선택: 눌렀을 때 열 주소
  link_label text,                     -- 선택: 버튼 문구
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.member_notices enable row level security;
revoke all on public.member_notices from anon, authenticated;

-- 승인 회원(또는 관리자)에게 지금 켜진 공지
create or replace function public.list_active_notices()
returns table (id uuid, title text, body text, link_url text, link_label text, updated_at timestamptz)
language sql stable security definer set search_path = public, pg_temp as $$
  select n.id, n.title, n.body, n.link_url, n.link_label, n.updated_at
  from public.member_notices n
  where n.is_active
    and (public.is_site_admin() or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.education_status = 'approved'))
  order by n.updated_at desc;
$$;
revoke all on function public.list_active_notices() from public, anon;
grant execute on function public.list_active_notices() to authenticated;

create or replace function public.admin_list_notices()
returns setof public.member_notices
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_site_admin() then raise exception 'not allowed'; end if;
  return query select * from public.member_notices order by created_at desc;
end;
$$;
revoke all on function public.admin_list_notices() from public, anon;
grant execute on function public.admin_list_notices() to authenticated;

create or replace function public.admin_save_notice(
  p_id uuid, p_title text, p_body text, p_link_url text, p_link_label text, p_is_active boolean)
returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  if not public.is_site_admin() then raise exception 'not allowed'; end if;
  if coalesce(btrim(p_title), '') = '' then raise exception 'title required'; end if;
  if p_link_url is not null and btrim(p_link_url) <> '' and p_link_url !~* '^https?://' then
    raise exception 'link must start with http:// or https://';
  end if;
  if p_id is null then
    insert into public.member_notices (title, body, link_url, link_label, is_active)
    values (btrim(p_title), coalesce(p_body, ''), nullif(btrim(p_link_url), ''),
            nullif(btrim(p_link_label), ''), coalesce(p_is_active, false))
    returning id into v_id;
  else
    update public.member_notices set
      title = btrim(p_title), body = coalesce(p_body, ''),
      link_url = nullif(btrim(p_link_url), ''), link_label = nullif(btrim(p_link_label), ''),
      is_active = coalesce(p_is_active, false), updated_at = now()
    where id = p_id returning id into v_id;
    if v_id is null then raise exception 'notice not found'; end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.admin_save_notice(uuid, text, text, text, text, boolean) from public, anon;
grant execute on function public.admin_save_notice(uuid, text, text, text, text, boolean) to authenticated;

create or replace function public.admin_delete_notice(p_id uuid)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_site_admin() then raise exception 'not allowed'; end if;
  delete from public.member_notices where id = p_id;
end;
$$;
revoke all on function public.admin_delete_notice(uuid) from public, anon;
grant execute on function public.admin_delete_notice(uuid) to authenticated;

commit;
