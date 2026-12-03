-- 담당 원장님 목록을 '공식 인증점'으로 채운다 (2026-12-03)
--
-- - 공개 중인 인증점은 모두 담당자 목록에 나온다 ("김수경 원장 · BLISS 로랜하이츠점")
-- - 결과를 받을 회원 계정은 관리자가 인증점 관리에서 회원 이메일로 한 번 연결한다
--   (owner_user_id). 연결 전에 들어온 결과는 보관해 뒀다가, 연결하는 순간 그 원장님의
--   '저장한 결과'로 옮긴다
-- - 인증점과 상관없이 '고객 체크 받기'를 켠 원장님(check_receivers)도 그대로 목록에 나온다
--   (같은 계정이 인증점에 연결돼 있으면 인증점 쪽으로 한 번만 나온다)
-- - 기존 데이터는 건드리지 않는다

begin;

alter table public.certified_shops add column if not exists owner_user_id uuid references auth.users(id) on delete set null;

create table if not exists public.customer_checks_pending (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.certified_shops(id) on delete cascade,
  client_name text not null default '',
  care_date text not null default '',
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.customer_checks_pending enable row level security;
revoke all on public.customer_checks_pending from anon, authenticated;

-- 담당자 목록 (로그인 없이)
drop function if exists public.list_check_receivers();
create function public.list_check_receivers()
returns table (code text, display_name text, shop_name text)
language sql stable security definer set search_path = public, pg_temp as $$
  select * from (
    select s.cert_no as code, s.reader_name || ' 원장' as display_name,
           btrim(s.shop_name || ' ' || coalesce(s.branch, '')) as shop_name
    from public.certified_shops s
    where s.status = 'active' and s.is_public
    union all
    select r.code, r.display_name, r.shop_name
    from public.check_receivers r
    where r.is_active and public.check_receiver_ok(r.user_id)
      and not exists (select 1 from public.certified_shops s2
                      where s2.owner_user_id = r.user_id and s2.status = 'active' and s2.is_public)
  ) x
  order by x.display_name, x.shop_name;
$$;
revoke all on function public.list_check_receivers() from public;
grant execute on function public.list_check_receivers() to anon, authenticated;

-- 고객이 결과 보내기: 인증번호(인증점) 또는 원장님 코드
create or replace function public.submit_customer_check(p_code text, p_client_name text, p_care_date text, p_data jsonb)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid; v_shop uuid; v_recent int;
  v_name text := left(coalesce(btrim(p_client_name), ''), 40);
  v_date text := left(coalesce(p_care_date, ''), 20);
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) >= 300000 then
    raise exception 'bad data';
  end if;

  select s.id, s.owner_user_id into v_shop, v_user from public.certified_shops s
   where s.cert_no = p_code and s.status = 'active' and s.is_public;
  if v_shop is null then
    select r.user_id into v_user from public.check_receivers r where r.code = p_code and r.is_active;
    if v_user is null then raise exception 'receiver not found'; end if;
  end if;
  if v_user is not null and not public.check_receiver_ok(v_user) then v_user := null; end if;
  if v_user is null and v_shop is null then raise exception 'receiver not found'; end if;

  if v_user is not null then
    select count(*) into v_recent from public.tool_results t
     where t.owner_id = v_user and t.source = 'customer' and t.created_at > now() - interval '1 hour';
    if v_recent >= 30 then raise exception 'too many'; end if;
    insert into public.tool_results (owner_id, tool, client_name, care_date, data, source)
    values (v_user, 'ear-check', v_name, v_date, p_data, 'customer');
  else
    -- 아직 계정이 연결되지 않은 인증점: 보관해 둔다
    select count(*) into v_recent from public.customer_checks_pending p
     where p.shop_id = v_shop and p.created_at > now() - interval '1 hour';
    if v_recent >= 30 then raise exception 'too many'; end if;
    insert into public.customer_checks_pending (shop_id, client_name, care_date, data)
    values (v_shop, v_name, v_date, p_data);
  end if;
  return 'ok';
end; $$;
revoke all on function public.submit_customer_check(text, text, text, jsonb) from public;
grant execute on function public.submit_customer_check(text, text, text, jsonb) to anon, authenticated;

-- 관리자: 인증점별 연결된 회원 이메일 · 보관 중인 결과 수
create or replace function public.admin_certified_shop_owners()
returns table (cert_no text, owner_email text, pending_count bigint)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_site_admin() then raise exception '관리자만 볼 수 있습니다'; end if;
  return query
    select s.cert_no, u.email::text,
           (select count(*) from public.customer_checks_pending p where p.shop_id = s.id)
    from public.certified_shops s left join auth.users u on u.id = s.owner_user_id;
end; $$;
revoke all on function public.admin_certified_shop_owners() from public, anon;
grant execute on function public.admin_certified_shop_owners() to authenticated;

-- 관리자: 인증점에 결과 받을 회원 연결 (이메일, 빈 값이면 연결 해제)
create or replace function public.admin_link_certified_shop_owner(p_cert_no text, p_email text)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_shop uuid; v_user uuid; v_moved int := 0;
begin
  if not public.is_site_admin() then raise exception '관리자만 바꿀 수 있습니다'; end if;
  select id into v_shop from public.certified_shops where cert_no = p_cert_no;
  if v_shop is null then raise exception '해당 인증점을 찾지 못했습니다'; end if;
  if coalesce(btrim(p_email), '') = '' then
    update public.certified_shops set owner_user_id = null, updated_at = now() where id = v_shop;
    return 'unlinked';
  end if;
  select id into v_user from auth.users where lower(email) = lower(btrim(p_email)) limit 1;
  if v_user is null then raise exception '그 이메일로 가입한 회원이 없습니다'; end if;
  if not public.check_receiver_ok(v_user) then raise exception '승인된 회원만 연결할 수 있습니다'; end if;
  update public.certified_shops set owner_user_id = v_user, updated_at = now() where id = v_shop;
  with moved as (
    delete from public.customer_checks_pending where shop_id = v_shop returning client_name, care_date, data, created_at
  )
  insert into public.tool_results (owner_id, tool, client_name, care_date, data, source, created_at, updated_at)
  select v_user, 'ear-check', client_name, care_date, data, 'customer', created_at, created_at from moved;
  get diagnostics v_moved = row_count;
  return 'linked:' || v_moved;
end; $$;
revoke all on function public.admin_link_certified_shop_owner(text, text) from public, anon;
grant execute on function public.admin_link_certified_shop_owner(text, text) to authenticated;

-- 원장님: 내 계정에 연결된 인증점 (전용 링크용)
create or replace function public.my_certified_shops()
returns table (cert_no text, shop_name text, branch text, reader_name text, is_listed boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  select s.cert_no, s.shop_name, s.branch, s.reader_name, (s.status = 'active' and s.is_public)
  from public.certified_shops s where s.owner_user_id = auth.uid() order by s.certified_at;
$$;
revoke all on function public.my_certified_shops() from public, anon;
grant execute on function public.my_certified_shops() to authenticated;

commit;
