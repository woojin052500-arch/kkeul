-- ==========================================================================
-- 팀원 모집 카드의 '경험 조건'과 '진행 단계' (2026-12-03)
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣고 실행하세요. 여러 번 실행해도 안전합니다.
-- 20261104_safety.sql (team_posts) 을 먼저 실행해 두어야 합니다.
--
-- 경험 조건: 'any' = 경험 무관, 'preferred' = 경험자 우대
-- 진행 단계: 'idea' = 아이디어부터 같이, 'building' = 제작 중
--
-- 기본값을 넣지 않는다. 이 스크립트 전에 올라온 글은 두 값이 비어 있고,
-- 카드에서 해당 칩만 빠진다 (글쓴이가 고른 적 없는 조건을 지어내지 않기 위해).
-- 새 글은 작성창에서 기본으로 '경험 무관' / '아이디어부터 같이'가 선택된 채 저장된다.
-- ==========================================================================

alter table public.team_posts
  add column if not exists experience_level text;
alter table public.team_posts
  add column if not exists project_stage text;

alter table public.team_posts drop constraint if exists team_posts_experience_level_check;
alter table public.team_posts
  add constraint team_posts_experience_level_check
  check (experience_level is null or experience_level in ('any', 'preferred'));

alter table public.team_posts drop constraint if exists team_posts_project_stage_check;
alter table public.team_posts
  add constraint team_posts_project_stage_check
  check (project_stage is null or project_stage in ('idea', 'building'));

comment on column public.team_posts.experience_level is 'any = 경험 무관, preferred = 경험자 우대. 이 스크립트 전의 글은 null.';
comment on column public.team_posts.project_stage is 'idea = 아이디어부터 같이, building = 제작 중. 이 스크립트 전의 글은 null.';

-- 앱이 곧바로 새 컬럼을 쓸 수 있도록 PostgREST 스키마 캐시를 새로 읽게 한다.
notify pgrst, 'reload schema';
