import React from 'react';
import type { Announcement } from '../types';
import { getDDay } from '../utils/dday';
import { fieldsOf } from '../utils/similar';

interface SimilarContestsProps {
  // 추천 후보 (이미 골라 둔 목록). 비어 있으면 아무것도 그리지 않는다.
  items: { announcement: Announcement; sharedFields: number }[];
  onOpen: (announcement: Announcement) => void;
}

const badgeBase: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '3px 8px',
  borderRadius: '6px',
  fontSize: '11px',
  fontWeight: 700,
  lineHeight: 1.2,
  whiteSpace: 'nowrap'
};

// 공고 상세 맨 아래: 지금 보고 있는 공고와 분야가 겹치는 다른 공고 3건.
// 카드를 누르면 그 공고의 상세로 바로 옮겨 간다.
export const SimilarContests: React.FC<SimilarContestsProps> = ({ items, onOpen }) => {
  if (items.length === 0) return null;

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'left' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <h2 style={{ fontSize: '16px', fontWeight: 700, borderLeft: '4px solid var(--color-indigo)', paddingLeft: '8px', margin: 0 }}>
          비슷한 분야 다른 공모전
        </h2>
        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
          지금 접수 중인 공고 중 분야가 겹치는 것부터 골랐어요.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {items.map(({ announcement, sharedFields }) => {
          const fields = fieldsOf(announcement);
          // 겹치는 분야는 파랗게, 다른 분야만 있는 공고는 회색으로 표시한다.
          const badges = sharedFields > 0
            ? fields.slice(0, 2)
            : [fields[0] || '공모전'];

          return (
            <button
              key={announcement.id}
              type="button"
              onClick={() => onOpen(announcement)}
              className="spring-active"
              aria-label={`${announcement.title} 상세 보기`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                width: '100%',
                padding: '14px 14px 14px 16px',
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--line)',
                borderRadius: '12px',
                cursor: 'pointer',
                textAlign: 'left',
                font: 'inherit',
                color: 'inherit'
              }}
            >
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {badges.map((field, i) => (
                    <span
                      key={`${field}-${i}`}
                      style={{
                        ...badgeBase,
                        color: sharedFields > 0 ? 'var(--color-indigo)' : 'var(--text-tertiary)',
                        backgroundColor: sharedFields > 0 ? 'var(--color-indigo-light)' : 'var(--line-soft)'
                      }}
                    >
                      {field}
                    </span>
                  ))}
                  {sharedFields === 0 && (
                    <span style={{ ...badgeBase, color: 'var(--text-tertiary)', backgroundColor: 'var(--surface-soft)' }}>
                      다른 분야
                    </span>
                  )}
                </div>

                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    lineHeight: 1.4,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    wordBreak: 'keep-all'
                  }}
                >
                  {announcement.title}
                </div>

                <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {announcement.host}
                  {announcement.location ? ` · ${announcement.location}` : ''}
                </div>
              </div>

              <span
                style={{
                  ...badgeBase,
                  flexShrink: 0,
                  color: 'var(--color-indigo)',
                  backgroundColor: 'var(--color-indigo-light)',
                  fontSize: '12px',
                  padding: '4px 8px'
                }}
              >
                {getDDay(announcement.deadline)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
