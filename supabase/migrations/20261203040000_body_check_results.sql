-- 속편한 체크 결과도 저장하고, 고객이 담당 원장님께 보낼 수 있게 한다 (2026-12-03)
-- - tool_results 에 'body-check' 도구를 더한다
-- - 아직 계정이 연결되지 않은 인증점에 보관하는 결과(customer_checks_pending)에도 도구 이름을 남긴다
-- - 고객이 보내는 함수 submit_customer_check_tool 을 새로 둔다 (기존 submit_customer_check 는 자가 컨디션 체크용으로 그대로)
-- - 인증점을 연결할 때 보관 결과를 옮기는 함수 두 개가 도구 이름을 그대로 옮기도록 고친다
-- - 기존 데이터는 건드리지 않는다

begin;

alter table public.tool_results drop constraint if exists tool_results_tool_check;
alter table public.tool_results add constraint tool_results_tool_check
  check (tool in ('ear-check', 'ear-reading', 'body-check'));

alter table public.customer_checks_pending add column if not exists tool text not null default 'ear-check';
do $$ begin
  alter table public.customer_checks_pending add constraint customer_checks_pending_tool_chk
    check (tool in ('ear-check', 'body-check'));
exception when duplicate_object then null; end $$;

-- 고객이 결과 보내기 (도구 지정): 인증번호(인증점) 또는 원장님 코드
create or replace function public.submit_customer_check_tool(p_code text, p_tool text, p_client_name text, p_care_date text, p_data jsonb)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid; v_shop uuid; v_recent int;
  v_name text := left(coalesce(btrim(p_client_name), ''), 40);
  v_date text := left(coalesce(p_care_date, ''), 20);
begin
  if p_tool is null or p_tool not in ('ear-check', 'body-check') then raise exception 'bad tool'; end if;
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
    values (v_user, p_tool, v_name, v_date, p_data, 'customer');
  else
    select count(*) into v_recent from public.customer_checks_pending p
     where p.shop_id = v_shop and p.created_at > now() - interval '1 hour';
    if v_recent >= 30 then raise exception 'too many'; end if;
    insert into public.customer_checks_pending (shop_id, client_name, care_date, data, tool)
    values (v_shop, v_name, v_date, p_data, p_tool);
  end if;
  return 'ok';
end; $$;
revoke all on function public.submit_customer_check_tool(text, text, text, text, jsonb) from public;
grant execute on function public.submit_customer_check_tool(text, text, text, text, jsonb) to anon, authenticated;

-- 원장님이 직접 내 인증점 연결 (보관 결과를 도구 이름 그대로 옮긴다)
create or replace function public.claim_my_certified_shop(p_cert_no text)
returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_shop uuid; v_moved int := 0;
begin
  if auth.uid() is null or not public.check_receiver_ok(auth.uid()) then raise exception '승인된 회원만 연결할 수 있어요'; end if;
  select s.id into v_shop from public.my_claimable_certified_shops() c
    join public.certified_shops s on s.cert_no = c.cert_no
   where c.cert_no = p_cert_no;
  if v_shop is null then raise exception '연결할 수 없는 인증점이에요'; end if;
  update public.certified_shops set owner_user_id = auth.uid(), updated_at = now()
   where id = v_shop and owner_user_id is null;
  if not found then raise exception '이미 다른 계정과 연결된 인증점이에요'; end if;
  with moved as (
    delete from public.customer_checks_pending where shop_id = v_shop returning tool, client_name, care_date, data, created_at
  )
  insert into public.tool_results (owner_id, tool, client_name, care_date, data, source, created_at, updated_at)
  select auth.uid(), tool, client_name, care_date, data, 'customer', created_at, created_at from moved;
  get diagnostics v_moved = row_count;
  return v_moved;
end; $$;
revoke all on function public.claim_my_certified_shop(text) from public, anon;
grant execute on function public.claim_my_certified_shop(text) to authenticated;

-- 관리자: 인증점에 결과 받을 회원 연결 (보관 결과를 도구 이름 그대로 옮긴다)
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
    delete from public.customer_checks_pending where shop_id = v_shop returning tool, client_name, care_date, data, created_at
  )
  insert into public.tool_results (owner_id, tool, client_name, care_date, data, source, created_at, updated_at)
  select v_user, tool, client_name, care_date, data, 'customer', created_at, created_at from moved;
  get diagnostics v_moved = row_count;
  return 'linked:' || v_moved;
end; $$;
revoke all on function public.admin_link_certified_shop_owner(text, text) from public, anon;
grant execute on function public.admin_link_certified_shop_owner(text, text) to authenticated;

commit;
