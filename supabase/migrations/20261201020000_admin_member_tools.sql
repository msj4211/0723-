-- 회원 승인 관리: 이름 고치기, 관리자 지정·해제 (2026-12-01)
-- 지금까지는 SQL 편집기로 하던 일을 관리자 화면에서 버튼으로 하게 한다.
-- - 이름 고치기: profiles.name만 바꾼다 (승인 상태·연락처 등은 그대로)
-- - 관리자 지정·해제: site_admins 표에 넣고 뺀다. 자기 자신은 해제할 수 없다
-- 모두 관리자만 쓸 수 있다.

begin;

create or replace function public.admin_set_member_name(p_user_id uuid, p_name text)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_name text := btrim(coalesce(p_name, ''));
begin
  if not public.is_site_admin() then raise exception '관리자만 바꿀 수 있습니다'; end if;
  if char_length(v_name) < 1 or char_length(v_name) > 40 then raise exception '이름은 1~40자로 적어 주세요'; end if;
  if not exists (select 1 from auth.users where id = p_user_id) then raise exception '해당 회원을 찾지 못했습니다'; end if;
  insert into public.profiles (id, name) values (p_user_id, v_name)
  on conflict (id) do update set name = excluded.name, updated_at = now();
  return v_name;
end; $$;

create or replace function public.admin_list_site_admin_ids()
returns setof uuid
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_site_admin() then raise exception '관리자만 볼 수 있습니다'; end if;
  return query select user_id from public.site_admins;
end; $$;

create or replace function public.admin_set_site_admin(p_user_id uuid, p_on boolean)
returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_site_admin() then raise exception '관리자만 바꿀 수 있습니다'; end if;
  if not exists (select 1 from auth.users where id = p_user_id) then raise exception '해당 회원을 찾지 못했습니다'; end if;
  if coalesce(p_on, false) then
    insert into public.site_admins (user_id) values (p_user_id) on conflict do nothing;
  else
    if p_user_id = auth.uid() then raise exception '내 계정은 관리자에서 뺄 수 없습니다'; end if;
    delete from public.site_admins where user_id = p_user_id;
  end if;
  return coalesce(p_on, false);
end; $$;

revoke all on function public.admin_set_member_name(uuid, text) from public, anon;
revoke all on function public.admin_list_site_admin_ids() from public, anon;
revoke all on function public.admin_set_site_admin(uuid, boolean) from public, anon;
grant execute on function public.admin_set_member_name(uuid, text) to authenticated;
grant execute on function public.admin_list_site_admin_ids() to authenticated;
grant execute on function public.admin_set_site_admin(uuid, boolean) to authenticated;

commit;
