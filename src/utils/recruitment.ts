// 구인글의 '경험 조건'과 '진행 단계' — 두 가지 고정 선택지.
// 값은 DB(team_posts.experience_level / project_stage)에 그대로 저장한다.
export type ExperienceLevel = 'any' | 'preferred';
export type ProjectStage = 'idea' | 'building';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

export const EXPERIENCE_OPTIONS: ChipOption<ExperienceLevel>[] = [
  { value: 'any', label: '경험 무관' },
  { value: 'preferred', label: '경험자 우대' }
];

export const STAGE_OPTIONS: ChipOption<ProjectStage>[] = [
  { value: 'idea', label: '아이디어부터 같이' },
  { value: 'building', label: '제작 중' }
];

export const isExperienceLevel = (value: unknown): value is ExperienceLevel =>
  value === 'any' || value === 'preferred';

export const isProjectStage = (value: unknown): value is ProjectStage =>
  value === 'idea' || value === 'building';

// 예전 글(값이 없는 글)은 라벨도 없다. 카드에서는 그 칩만 빠진다.
export const experienceLabel = (value?: string | null): string | null =>
  EXPERIENCE_OPTIONS.find(o => o.value === value)?.label ?? null;

export const stageLabel = (value?: string | null): string | null =>
  STAGE_OPTIONS.find(o => o.value === value)?.label ?? null;

// 공유 문구에 붙일 한 줄 (예: '경험 무관 · 아이디어부터 같이')
export const recruitmentConditionLine = (post: {
  experience_level?: string | null;
  project_stage?: string | null;
}): string | null => {
  const labels = [experienceLabel(post.experience_level), stageLabel(post.project_stage)].filter(
    (label): label is string => !!label
  );
  return labels.length > 0 ? labels.join(' · ') : null;
};
