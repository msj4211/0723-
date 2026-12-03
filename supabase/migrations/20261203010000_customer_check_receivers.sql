-- 고객이 자가 컨디션 체크를 하면서 '담당 원장님'을 고르면, 결과가 그 원장님의
-- '저장한 결과'로 바로 들어간다 (2026-12-03)
--
-- - 원장님(승인 회원)이 '고객 체크 받기'를 켜야 담당자 목록에 이름이 나온다
-- - 공개 목록에는 원장님이 정한 표시 이름·샵 이름과 무작위 코드만 나간다 (회원 id·이메일 없음)
-- - 고객이 보낸 결과는 tool_results 에 source='customer' 로, 담당 원장님 소유로 저장된다
--   → 그 원장님 본인만 볼 수 있다 (기존 tool_results 규칙 그대로)
-- - 장난 전송을 막기 위해 원장님 한 명당 1시간에 30건까지만 받는다
-- - 기존 데이터는 건드리지 않는다

begin;

alter table public.tool_results add column if not exists source text not null default 'self';
do $$ begin
  alter table public.tool_results add constraint tool_results_source_chk check (source in ('self', 'customer'));
exception when duplicate_object then null; end $$;

create table if not exists public.check_receivers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 30),
  shop_name text not null default '' check (char_length(shop_name) <= 40),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.check_receivers enable row level security;
revoke all on public.check_receivers from anon, authenticated;

-- 받는 사람이 지금도 승인 회원(또는 관리자)인지
create or replace function public.check_receiver_ok(p_user uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.profiles p where p.id = p_user and p.education_status = 'approved')
      or exists (select 1 from public.site_admins a where a.user_id = p_user);
$$;
revoke all on function public.check_receiver_ok(uuid) from public, anon, authenticated;

-- 담당자 목록 (로그인 없이)
create or replace function public.list_check_receivers()
returns table (code text, display_name text, shop_name text)
language sql stable security definer set search_path = public, pg_temp as $$
  select r.code, r.display_name, r.shop_name
  from public.check_receivers r
  where r.is_active and public.check_receiver_ok(r.user_id)
  order by r.shop_name, r.display_name;
$$;
revoke all on function public.list_check_receivers() from public;
grant execute on function public.list_check_receivers() to anon, authenticated;

-- 내 설정 보기
create or replace function public.my_check_receiver()
returns table (code text, display_name text, shop_name text, is_active boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  select r.code, r.display_name, r.shop_name, r.is_active from public.check_receivers r where r.user_id = auth.uid();
$$;
revoke all on function public.my_check_receiver() from public, anon;
grant execute on function public.my_check_receiver() to authenticated;

-- 내 설정 저장 (승인 회원만)
create or replace function public.save_my_check_receiver(p_display_name text, p_shop_name text, p_is_active boolean)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_code text;
begin
  if auth.uid() is null or not public.check_receiver_ok(auth.uid()) then raise exception 'not allowed'; end if;
  if coalesce(btrim(p_display_name), '') = '' then raise exception 'name required'; end if;
  insert into public.check_receivers (user_id, display_name, shop_name, is_active)
  values (auth.uid(), btrim(p_display_name), coalesce(btrim(p_shop_name), ''), coalesce(p_is_active, true))
  on conflict (user_id) do update set
    display_name = excluded.display_name, shop_name = excluded.shop_name,
    is_active = excluded.is_active, updated_at = now()
  returning code into v_code;
  return v_code;
end; $$;
revoke all on function public.save_my_check_receiver(text, text, boolean) from public, anon;
grant execute on function public.save_my_check_receiver(text, text, boolean) to authenticated;

-- 고객이 체크 결과를 담당 원장님께 보내기 (로그인 없이)
create or replace function public.submit_customer_check(p_code text, p_client_name text, p_care_date text, p_data jsonb)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid; v_recent int;
begin
  select r.user_id into v_user from public.check_receivers r
   where r.code = p_code and r.is_active;
  if v_user is null or not public.check_receiver_ok(v_user) then raise exception 'receiver not found'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) >= 300000 then
    raise exception 'bad data';
  end if;
  select count(*) into v_recent from public.tool_results t
   where t.owner_id = v_user and t.source = 'customer' and t.created_at > now() - interval '1 hour';
  if v_recent >= 30 then raise exception 'too many'; end if;
  insert into public.tool_results (owner_id, tool, client_name, care_date, data, source)
  values (v_user, 'ear-check', left(coalesce(btrim(p_client_name), ''), 40), left(coalesce(p_care_date, ''), 20), p_data, 'customer');
  return 'ok';
end; $$;
revoke all on function public.submit_customer_check(text, text, text, jsonb) from public;
grant execute on function public.submit_customer_check(text, text, text, jsonb) to anon, authenticated;

commit;
