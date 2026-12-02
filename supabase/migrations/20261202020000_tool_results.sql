-- 자가 컨디션 체크 · 이어 리딩 가이드 결과 저장 (2026-12-02)
-- - 승인 회원(원장님)이 결과를 저장하고 '저장한 결과'에서 다시 본다
-- - 저장한 사람 본인만 보고 지울 수 있다. 다른 원장님이나 관리자도 남의 기록은 볼 수 없다
--   (고객 다이어리 diary_clients 와 같은 방식)
-- - 기존 데이터는 건드리지 않는다

begin;

create table if not exists public.tool_results (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tool text not null check (tool in ('ear-check', 'ear-reading')),
  client_name text not null default '' check (char_length(client_name) <= 40),
  care_date text not null default '' check (char_length(care_date) <= 20),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 300000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tool_results_owner_idx on public.tool_results (owner_id, tool, created_at desc);

alter table public.tool_results enable row level security;
revoke all on public.tool_results from anon;
grant select, insert, update, delete on public.tool_results to authenticated;

drop policy if exists tool_results_owner_all on public.tool_results;
create policy tool_results_owner_all on public.tool_results
  for all to authenticated
  using (owner_id = auth.uid() and (public.is_approved_student() or public.is_site_admin()))
  with check (owner_id = auth.uid() and (public.is_approved_student() or public.is_site_admin()));

drop trigger if exists tool_results_touch on public.tool_results;
create trigger tool_results_touch before update on public.tool_results
  for each row execute function public.diary_touch_updated_at();

commit;
