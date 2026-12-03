-- 원장님이 마이페이지에서 직접 '내 인증점'을 연결한다 (2026-12-03)
-- - 승인 회원이고, 내 회원 이름이 인증점의 이어리더 이름과 같고(띄어쓰기 무시),
--   아직 아무 계정도 연결되지 않은 인증점만 연결할 수 있다
-- - 연결하면 보관 중이던 고객 체크 결과가 내 '저장한 결과'로 옮겨진다
-- - 관리자는 인증점 관리에서 언제든 바꾸거나 풀 수 있다 (admin_link_certified_shop_owner)

begin;

-- 내 이름과 같은, 아직 연결 안 된 인증점
create or replace function public.my_claimable_certified_shops()
returns table (cert_no text, shop_name text, branch text, reader_name text)
language sql stable security definer set search_path = public, pg_temp as $$
  select s.cert_no, s.shop_name, s.branch, s.reader_name
  from public.certified_shops s
  join public.profiles p on p.id = auth.uid()
  where s.owner_user_id is null and s.status = 'active'
    and public.check_receiver_ok(auth.uid())
    and coalesce(p.name, '') <> ''
    and replace(lower(s.reader_name), ' ', '') = replace(lower(p.name), ' ', '')
  order by s.certified_at;
$$;
revoke all on function public.my_claimable_certified_shops() from public, anon;
grant execute on function public.my_claimable_certified_shops() to authenticated;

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
    delete from public.customer_checks_pending where shop_id = v_shop returning client_name, care_date, data, created_at
  )
  insert into public.tool_results (owner_id, tool, client_name, care_date, data, source, created_at, updated_at)
  select auth.uid(), 'ear-check', client_name, care_date, data, 'customer', created_at, created_at from moved;
  get diagnostics v_moved = row_count;
  return v_moved;
end; $$;
revoke all on function public.claim_my_certified_shop(text) from public, anon;
grant execute on function public.claim_my_certified_shop(text) to authenticated;

commit;
