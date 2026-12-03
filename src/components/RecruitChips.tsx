import React from 'react';
import type { TeamPost } from '../types';
import {
  experienceLabel,
  stageLabel,
  type ChipOption,
  type ExperienceLevel,
  type ProjectStage
} from '../utils/recruitment';

// 카드에 붙는 작은 조건 칩. '경험 무관'처럼 기준선이 되는 값은 회색, 나머지는 옅은 색으로 구분한다.
const chipTone: Record<ExperienceLevel | ProjectStage, { bg: string; color: string }> = {
  any: { bg: 'var(--surface-soft)', color: 'var(--text-secondary)' },
  preferred: { bg: '#FFF7ED', color: '#B45309' },
  idea: { bg: 'var(--color-indigo-light)', color: 'var(--color-indigo)' },
  building: { bg: '#ECFDF5', color: '#047857' }
};

const chipStyle = (tone: { bg: string; color: string }, size: 'sm' | 'xs'): React.CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  backgroundColor: tone.bg,
  color: tone.color,
  fontSize: size === 'xs' ? '10px' : '10.5px',
  fontWeight: 700,
  lineHeight: 1.2,
  letterSpacing: '-0.01em',
  padding: size === 'xs' ? '3px 6px' : '3px 7px',
  borderRadius: '6px',
  whiteSpace: 'nowrap'
});

interface RecruitTagsProps {
  post: Pick<TeamPost, 'experience_level' | 'project_stage'>;
  size?: 'sm' | 'xs';
  style?: React.CSSProperties;
}

// 값이 없는 예전 글에는 아무것도 그리지 않는다 (없는 조건을 지어내지 않는다).
export const RecruitTags: React.FC<RecruitTagsProps> = ({ post, size = 'sm', style }) => {
  const tags: { key: string; label: string; tone: { bg: string; color: string } }[] = [];
  const exp = experienceLabel(post.experience_level);
  if (exp) tags.push({ key: 'experience', label: exp, tone: chipTone[post.experience_level as ExperienceLevel] });
  const stage = stageLabel(post.project_stage);
  if (stage) tags.push({ key: 'stage', label: stage, tone: chipTone[post.project_stage as ProjectStage] });

  if (tags.length === 0) return null;

  return (
    <div
      aria-label="모집 조건"
      style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', ...style }}
    >
      {tags.map(tag => (
        <span key={tag.key} style={chipStyle(tag.tone, size)}>
          {tag.label}
        </span>
      ))}
    </div>
  );
};

interface RecruitChipPickerProps<T extends string> {
  label: string;
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

// 작성창의 두 칩 중 하나를 고르는 버튼 묶음. 기본값이 미리 선택되어 있어 그대로 등록해도 된다.
export function RecruitChipPicker<T extends string>({ label, options, value, onChange }: RecruitChipPickerProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>{label}</span>
      <div style={{ display: 'flex', gap: '6px' }}>
        {options.map(option => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              style={{
                flex: 1,
                height: '34px',
                padding: '0 8px',
                borderRadius: '8px',
                border: selected ? '1px solid var(--color-indigo)' : '1px solid #E5E7EB',
                backgroundColor: selected ? 'var(--color-indigo-light)' : '#FFFFFF',
                color: selected ? 'var(--color-indigo)' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: selected ? 700 : 600,
                letterSpacing: '-0.01em',
                cursor: 'pointer',
                transition: 'border-color 0.15s, background-color 0.15s'
              }}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
