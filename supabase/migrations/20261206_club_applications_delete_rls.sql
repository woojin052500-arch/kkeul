-- --------------------------------------------------------------------------
-- 동아리 지원 철회 (2026-12-06)
--   지원자가 '검토 중(pending)' 상태인 본인 지원서만 스스로 삭제할 수 있게 합니다.
--   이미 심사가 끝난 지원서(approved / rejected)는 기장이 결과를 남겨야 하므로
--   지원자가 지울 수 없습니다.
-- --------------------------------------------------------------------------

-- 1) DELETE 정책: 본인 행 + 검토 중 상태만
drop policy if exists "club_applications: delete own" on public.club_applications;
create policy "club_applications: delete own" on public.club_applications
  for delete to authenticated
  using (
    user_id = auth.uid()
    and status = 'pending'
    and not public.is_suspended(auth.uid())
  );

-- 2) 테이블 권한: 지원자 역할에 DELETE 허용 (정책이 행 범위를 다시 제한)
grant delete on public.club_applications to authenticated;
