-- 방문 동선 · 유입 경로 (2026-12-20)
-- 1) site_visits에 유입 경로(source)와 회원 여부(is_member)를 함께 남긴다
--    - source: 인스타·네이버 블로그·카카오톡 등. 그 방문(탭)의 첫 페이지에만 들어간다
--    - is_member: 로그인한 상태였는지. 이 기능 이전 기록은 null(알 수 없음)
-- 2) 관리자: 방문자별 동선(admin_visitor_journeys), 유입 경로별 방문자 수(admin_site_sources)
--    - 방문자는 지금처럼 무작위 번호로만 구분한다. 이름·연락처는 남기지 않는다

begin;

alter table public.site_visits add column if not exists source text;
alter table public.site_visits add column if not exists is_member boolean;

drop function if exists public.log_site_visit(text, text);

create or replace function public.log_site_visit(p_visitor text, p_path text, p_source text default null)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_vis text := left(coalesce(p_visitor, ''), 64);
  v_path text := left(trim(coalesce(p_path, '')), 200);
  v_src text := lower(left(trim(coalesce(p_source, '')), 60));
begin
  if v_vis !~ '^[A-Za-z0-9-]{8,64}$' then return; end if;
  if auth.uid() is not null and public.is_site_admin() then return; end if;
  if v_src !~ '^[a-z0-9.-]{1,60}$' then v_src := null; end if;
  if v_src is null and exists (select 1 from public.site_visits
             where visitor = v_vis and path = v_path and created_at > now() - interval '10 minutes') then
    return;
  end if;
  insert into public.site_visits (visitor, path, source, is_member)
  values (v_vis, v_path, v_src, auth.uid() is not null);
  if random() < 0.01 then
    delete from public.site_visits where created_at < now() - interval '400 days';
  end if;
end; $$;

-- 관리자: 방문자별 동선 (최근 방문 순, 방문자 100명까지, 한 사람당 60개 페이지까지)
create or replace function public.admin_visitor_journeys(p_days integer, p_guests_only boolean default true)
returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 7), 1), 90);
  v_today date := (now() at time zone 'Asia/Seoul')::date;
  v_from timestamptz := ((v_today - (v_days - 1))::timestamp at time zone 'Asia/Seoul');
  v_out jsonb;
begin
  if not public.is_site_admin() then raise exception '관리자만 볼 수 있습니다'; end if;
  with base as (
    select visitor, path, source, is_member, created_at
    from public.site_visits where created_at >= v_from
  ), people as (
    select visitor,
           max(created_at) as last_at,
           min(created_at) as first_at,
           bool_or(is_member) as member_any,
           (array_agg(source order by created_at) filter (where source is not null))[1] as first_source
    from base group by visitor
  ), picked as (
    select * from people
    where not p_guests_only or coalesce(member_any, false) = false
    order by last_at desc limit 100
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'visitor', left(p.visitor, 6),
           'member', p.member_any,
           'source', p.first_source,
           'first_at', p.first_at,
           'last_at', p.last_at,
           'steps', (select coalesce(jsonb_agg(jsonb_build_object('path', s.path, 'at', s.created_at, 'source', s.source) order by s.created_at), '[]'::jsonb)
                     from (select path, created_at, source from base b where b.visitor = p.visitor order by created_at limit 60) s)
         ) order by p.last_at desc), '[]'::jsonb)
  into v_out from picked p;
  return v_out;
end; $$;

-- 관리자: 유입 경로별 방문자 수 (기간 안에서 경로가 남은 방문자 기준)
create or replace function public.admin_site_sources(p_days integer)
returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_days integer := least(greatest(coalesce(p_days, 7), 1), 366);
  v_today date := (now() at time zone 'Asia/Seoul')::date;
  v_from timestamptz := ((v_today - (v_days - 1))::timestamp at time zone 'Asia/Seoul');
  v_out jsonb;
begin
  if not public.is_site_admin() then raise exception '관리자만 볼 수 있습니다'; end if;
  select coalesce(jsonb_agg(t order by t.visitors desc), '[]'::jsonb) into v_out from (
    select source, count(distinct visitor) as visitors, count(*) as entries
    from public.site_visits
    where created_at >= v_from and source is not null
    group by source
  ) t;
  return v_out;
end; $$;

revoke all on function public.log_site_visit(text, text, text) from public;
grant execute on function public.log_site_visit(text, text, text) to anon, authenticated;
revoke all on function public.admin_visitor_journeys(integer, boolean) from public, anon;
grant execute on function public.admin_visitor_journeys(integer, boolean) to authenticated;
revoke all on function public.admin_site_sources(integer) from public, anon;
grant execute on function public.admin_site_sources(integer) to authenticated;

commit;
