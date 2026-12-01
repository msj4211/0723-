-- 알림 문자 (솔라피) (2026-12-01)
-- - 원장님 휴대폰으로: 새 회원 가입, 팀 신청, 세미나 신청, 전용몰 주문
-- - 회원에게: 승인되면 "승인됐어요" 문자
--
-- 비밀값은 코드에 넣지 않고 Supabase 비밀 보관함(Vault)에서 읽는다. 원장님이 대시보드에서 직접 넣는다:
--   solapi_api_key      솔라피 API Key
--   solapi_api_secret   솔라피 API Secret
--   solapi_sender       솔라피에 등록한 보내는 번호 (예: 01012345678)
--   admin_notify_phone  알림 받을 원장님 휴대폰 (여러 개면 쉼표로)
-- 하나라도 비어 있으면 문자를 보내지 않고 조용히 넘어간다 (가입·신청·주문은 그대로 된다).
-- 문자 보내기가 실패해도 가입·신청·주문·승인은 절대 막히지 않는다.

begin;

create extension if not exists pg_net with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- 보낸 기록 (관리자 확인용, 번호는 가운데를 가림)
create table if not exists public.sms_log (
  id bigserial primary key,
  event text not null,
  to_masked text,
  body text,
  status text not null,           -- queued / skipped / error
  detail text,
  request_id bigint,
  created_at timestamptz not null default now()
);
alter table public.sms_log enable row level security;
revoke all on public.sms_log from anon, authenticated;

create or replace function public.sms_secret(p_name text)
returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select nullif(trim(decrypted_secret), '') from vault.decrypted_secrets where name = p_name limit 1;
$$;
revoke all on function public.sms_secret(text) from public, anon, authenticated;

create or replace function public.sms_mask(p_phone text)
returns text language sql immutable as $$
  select case when length(p_phone) >= 8
              then left(p_phone, 3) || '****' || right(p_phone, 4)
              else '****' end;
$$;

-- 문자 한 통 보내기 (솔라피 send-many, 길이에 따라 단문/장문 자동)
create or replace function public.send_sms(p_event text, p_to text, p_text text)
returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  v_key text; v_secret text; v_from text;
  v_to text := regexp_replace(coalesce(p_to, ''), '[^0-9]', '', 'g');
  v_date text; v_salt text; v_sig text; v_req bigint;
begin
  v_key := public.sms_secret('solapi_api_key');
  v_secret := public.sms_secret('solapi_api_secret');
  v_from := regexp_replace(coalesce(public.sms_secret('solapi_sender'), ''), '[^0-9]', '', 'g');
  if v_key is null or v_secret is null or v_from = '' then
    insert into public.sms_log (event, to_masked, body, status, detail)
    values (p_event, public.sms_mask(v_to), p_text, 'skipped', '솔라피 비밀값이 아직 없음');
    return;
  end if;
  if v_to !~ '^0[0-9]{8,10}$' then
    insert into public.sms_log (event, to_masked, body, status, detail)
    values (p_event, public.sms_mask(v_to), p_text, 'skipped', '받는 번호가 올바르지 않음');
    return;
  end if;

  v_date := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  v_salt := md5(random()::text || clock_timestamp()::text);
  v_sig := encode(hmac(convert_to(v_date || v_salt, 'UTF8'), convert_to(v_secret, 'UTF8'), 'sha256'), 'hex');

  select net.http_post(
    url := 'https://api.solapi.com/messages/v4/send-many',
    body := jsonb_build_object('messages', jsonb_build_array(
              jsonb_build_object('to', v_to, 'from', v_from, 'text', p_text))),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'HMAC-SHA256 apiKey=' || v_key || ', date=' || v_date || ', salt=' || v_salt || ', signature=' || v_sig)
  ) into v_req;

  insert into public.sms_log (event, to_masked, body, status, request_id)
  values (p_event, public.sms_mask(v_to), p_text, 'queued', v_req);
exception when others then
  begin
    insert into public.sms_log (event, to_masked, body, status, detail)
    values (p_event, public.sms_mask(v_to), p_text, 'error', left(sqlerrm, 300));
  exception when others then null;
  end;
end; $$;
revoke all on function public.send_sms(text, text, text) from public, anon, authenticated;

-- 원장님(들)께 보내기
create or replace function public.notify_admin_sms(p_event text, p_text text)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_list text; v_one text;
begin
  v_list := public.sms_secret('admin_notify_phone');
  if v_list is null then
    insert into public.sms_log (event, body, status, detail) values (p_event, p_text, 'skipped', '알림 받을 번호가 아직 없음');
    return;
  end if;
  foreach v_one in array string_to_array(v_list, ',') loop
    perform public.send_sms(p_event, v_one, p_text);
  end loop;
exception when others then null;
end; $$;
revoke all on function public.notify_admin_sms(text, text) from public, anon, authenticated;

-- ---------- 트리거 ----------
create or replace function public.sms_on_new_user()
returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.notify_admin_sms('signup',
    '[730] 새 회원 가입: ' || left(coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)), 20) || ' 승인 대기 중');
  return new;
exception when others then return new;
end; $$;
drop trigger if exists sms_on_new_user on auth.users;
create trigger sms_on_new_user after insert on auth.users
  for each row execute function public.sms_on_new_user();

create or replace function public.sms_on_team_application()
returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.notify_admin_sms('team_application',
    '[730] 팀 신청: ' || left(new.name, 20) || ' (' || left(coalesce(new.region, ''), 20) || ')');
  return new;
exception when others then return new;
end; $$;
drop trigger if exists sms_on_team_application on public.team_applications;
create trigger sms_on_team_application after insert on public.team_applications
  for each row execute function public.sms_on_team_application();

create or replace function public.sms_on_seminar_application()
returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.notify_admin_sms('seminar_application', '[730] 세미나 신청: ' || left(new.name, 20));
  return new;
exception when others then return new;
end; $$;
drop trigger if exists sms_on_seminar_application on public.seminar_applications;
create trigger sms_on_seminar_application after insert on public.seminar_applications
  for each row execute function public.sms_on_seminar_application();

create or replace function public.sms_on_order()
returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.notify_admin_sms('order',
    '[730] 전용몰 주문: ' || left(new.recipient_name, 20) || ' ' || to_char(new.total, 'FM999,999,999') || '원 (' || new.order_no || ')');
  return new;
exception when others then return new;
end; $$;
drop trigger if exists sms_on_order on public.orders;
create trigger sms_on_order after insert on public.orders
  for each row execute function public.sms_on_order();

-- 회원이 승인되면 그 회원에게
create or replace function public.sms_on_member_approved()
returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_phone text; v_name text;
begin
  if new.education_status = 'approved'
     and (tg_op = 'INSERT' or old.education_status is distinct from 'approved') then
    select coalesce(nullif(new.phone, ''), nullif(u.raw_user_meta_data ->> 'phone', '')),
           coalesce(nullif(new.name, ''), nullif(u.raw_user_meta_data ->> 'name', ''))
      into v_phone, v_name
      from auth.users u where u.id = new.id;
    perform public.send_sms('approved', v_phone,
      '[730스킨이어테라피] ' || coalesce(left(v_name, 20) || '님 ', '') ||
      '회원 승인이 완료됐어요' || chr(10) || '지금 로그인하면 회원 전용 메뉴를 볼 수 있어요' || chr(10) || '730skineartherapy.com');
  end if;
  return new;
exception when others then return new;
end; $$;
drop trigger if exists sms_on_member_approved on public.profiles;
create trigger sms_on_member_approved after insert or update of education_status on public.profiles
  for each row execute function public.sms_on_member_approved();

-- 관리자: 최근 문자 기록
create or replace function public.admin_list_sms_log()
returns table (id bigint, event text, to_masked text, body text, status text, detail text,
               created_at timestamptz, http_status integer, http_body text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_site_admin() then raise exception '관리자만 볼 수 있습니다'; end if;
  return query
    select l.id, l.event, l.to_masked, l.body, l.status, l.detail, l.created_at,
           r.status_code, left(r.content::text, 300)
    from public.sms_log l
    left join net._http_response r on r.id = l.request_id
    order by l.id desc limit 100;
end; $$;
revoke all on function public.admin_list_sms_log() from public, anon;
grant execute on function public.admin_list_sms_log() to authenticated;

commit;
