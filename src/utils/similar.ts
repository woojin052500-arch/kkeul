import type { Announcement } from '../types';
import { daysLeft, isClosed } from './dday';

// 공고의 분야 목록. 분야는 'IT/개발, 창업'처럼 최대 2개를 쉼표로 이어 저장한다.
export const fieldsOf = (ann: Announcement): string[] =>
  (ann.category || '').split(',').map(s => s.trim()).filter(Boolean);

// 목록에 끼어드는 광고 카드·체험용 고정 카드는 추천 대상이 아니다.
const isRealContest = (ann: Announcement): boolean =>
  !!ann.id && ann.category !== 'AD' && !ann.id.startsWith('ann-premium-locked');

export interface SimilarContest {
  announcement: Announcement;
  // 지금 보고 있는 공고와 겹치는 분야 수 (0이면 다른 분야)
  sharedFields: number;
}

// 상세 하단 '비슷한 분야 다른 공모전'.
// 같은 분야가 겹치는 공고를 먼저(겹치는 분야가 많을수록, 마감이 가까울수록), 모자라면 마감이 가까운 다른 분야 공고로 채운다.
// 마감된 공고와 자기 자신은 뺀다.
export const pickSimilarContests = (
  current: Announcement,
  all: Announcement[],
  limit = 3
): SimilarContest[] => {
  const mine = fieldsOf(current);
  const seen = new Set<string>([current.id]);
  const scored: (SimilarContest & { left: number })[] = [];

  for (const announcement of all) {
    if (seen.has(announcement.id) || !isRealContest(announcement) || isClosed(announcement.deadline)) continue;
    seen.add(announcement.id);
    const left = daysLeft(announcement.deadline);
    scored.push({
      announcement,
      sharedFields: fieldsOf(announcement).filter(f => mine.includes(f)).length,
      left: left === null ? Number.MAX_SAFE_INTEGER : left
    });
  }

  const sameField = scored
    .filter(s => s.sharedFields > 0)
    .sort((a, b) => b.sharedFields - a.sharedFields || a.left - b.left);
  const otherField = scored
    .filter(s => s.sharedFields === 0)
    .sort((a, b) => a.left - b.left);

  return [...sameField, ...otherField]
    .slice(0, limit)
    .map(({ announcement, sharedFields }) => ({ announcement, sharedFields }));
};
