-- ==========================================================================
-- 대회별 "모집 빈자리" 합계 (2026-11-30)
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣고 실행하세요. 여러 번 실행해도 안전합니다.
-- 20261104_safety.sql (team_posts, join_requests, is_suspended) 과
-- 20261120_team_post_slots.sql (team_posts.slots) 을 먼저 실행해 두어야 합니다.
-- 앱은 이 함수가 없어도 그대로 돌아갑니다. 그때는 카드에 남은 자리 대신 모집 글 수만 보여 줍니다.
-- ==========================================================================

-- 구인글 정원(slots). 20261120 슬롯 스크립트가 아직 안 돌아간 DB에서도 이 스크립트가 그대로 돌도록 한 줄만 먼저 맞춘다.
alter table public.team_posts add column if not exists slots integer not null default 1;

-- 대회별로 "지금 팀원을 구하고 있는 글" 수와 그 글들의 남은 자리 합계.
-- 모집 중 = 숨김 처리되지 않았고, 쓴 사람이 정지 상태가 아니고, 수락된 인원이 정원보다 적은 글.
-- 정원이 찬 글은 빈자리 0으로 보고 세지 않는다. 글쓴이 이름·연락처 같은 개인 정보는 돌려주지 않는다.
-- 활동이 없는 대회는 행을 돌려주지 않는다 (앱은 0건으로 본다).
create or replace function public.contest_open_seats(p_ids text[])
returns table (
  announcement_id text,
  open_posts      int,
  open_seats      int
)
language sql stable security definer set search_path = public as $$
  with ids as (
    select distinct i as id from unnest(p_ids[1:300]) as i
  ),
  open_posts as (
    select
      p.announcement_id as id,
      coalesce(p.slots, 1) as slots,
      (select count(*) from public.join_requests r
        where r.post_id = p.id and r.status = 'accepted') as filled
    from public.team_posts p
    where p.announcement_id = any (p_ids[1:300])
      and not p.is_hidden
      and not public.is_suspended(p.user_id)
  ),
  seats as (
    select
      id,
      count(*)::int as open_n,
      sum(greatest(slots - filled, 0))::int as seat_n
    from open_posts
    where slots > filled
    group by id
  )
  select ids.id, coalesce(seats.open_n, 0), coalesce(seats.seat_n, 0)
  from ids
  left join seats on seats.id = ids.id
  where seats.open_n is not null;
$$;
revoke all on function public.contest_open_seats(text[]) from public;
grant execute on function public.contest_open_seats(text[]) to anon, authenticated;
