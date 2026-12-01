-- 교육 영상 이어보기 (2026-12-01)
-- 회원이 영상마다 어디까지 봤는지(가장 멀리 본 위치)를 자기 것만 읽게 한다.
-- 시청 기록은 이미 edu_video_watch에 쌓이고 있어서 표는 새로 만들지 않는다.

begin;

create or replace function public.my_video_progress()
returns table (video_id uuid, watched_seconds integer, duration_seconds integer)
language sql stable security definer set search_path = public, pg_temp as $$
  select w.video_id, w.watched_seconds, w.duration_seconds
  from public.edu_video_watch w
  where w.user_id = auth.uid();
$$;
revoke all on function public.my_video_progress() from public, anon;
grant execute on function public.my_video_progress() to authenticated;

commit;
