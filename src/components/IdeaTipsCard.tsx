import React from 'react';
import { Lightbulb } from 'lucide-react';
import type { Announcement } from '../types';
import { getIdeaTips } from '../utils/ideaTips';

// 대회 준비생이 모여 있는 오픈채팅방 (새 탭으로 연다)
export const IDEA_OPEN_CHAT_URL = 'https://open.kakao.com/o/gfmyH2Yi';

interface IdeaTipsCardProps {
  announcement: Announcement;
  isGuest?: boolean;
  onRequireLogin?: (reason: string) => void;
  // '이 주제로 팀원 모집하기'를 누르면 구인글 작성창으로 이어진다 (주제는 초안으로 넘긴다)
  onStartRecruit?: (topic: string) => void;
}

const labelStyle: React.CSSProperties = {
  flexShrink: 0,
  width: '48px',
  paddingTop: '2px',
  fontSize: '11px',
  fontWeight: 700,
  color: 'var(--text-tertiary)',
  letterSpacing: '-0.01em'
};

const lineStyle: React.CSSProperties = {
  margin: 0,
  flex: 1,
  minWidth: 0,
  fontSize: '13px',
  lineHeight: 1.5,
  color: 'var(--text-primary)',
  fontWeight: 600,
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere'
};

// 좁은 화면에서도 두 버튼이 나란히 서도록 글자를 줄바꿈해 두고 높이만 맞춘다
const buttonBase: React.CSSProperties = {
  flex: '1 1 0',
  minWidth: 0,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '11px 6px',
  borderRadius: '10px',
  fontSize: '12.5px',
  fontWeight: 700,
  lineHeight: 1.3,
  letterSpacing: '-0.02em',
  textAlign: 'center',
  whiteSpace: 'normal',
  wordBreak: 'keep-all',
  cursor: 'pointer',
  textDecoration: 'none',
  fontFamily: 'inherit',
  transition: 'transform 0.15s ease, background-color 0.2s ease'
};

export const IdeaTipsCard: React.FC<IdeaTipsCardProps> = ({
  announcement,
  isGuest,
  onRequireLogin,
  onStartRecruit
}) => {
  const tips = getIdeaTips(announcement);

  const startRecruit = () => {
    if (isGuest) {
      onRequireLogin?.('팀원을 모집하려면 먼저 가입해 주세요.');
      return;
    }
    onStartRecruit?.(tips.topic);
  };

  return (
    <div
      style={{
        backgroundColor: '#F8FAFC',
        borderRadius: '14px',
        border: '1px solid #EEF2F7',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        textAlign: 'left'
      }}
    >
      <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
        <Lightbulb size={16} color="var(--color-indigo)" /> 이 대회 추천 주제 · 접근 팁
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
          <span style={labelStyle}>추천 주제</span>
          <p style={lineStyle}>{tips.topic}</p>
        </div>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
          <span style={labelStyle}>접근 팁</span>
          <p style={{ ...lineStyle, fontWeight: 500, color: 'var(--text-secondary)' }}>{tips.tip}</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
        <button type="button" onClick={startRecruit} style={{ ...buttonBase, border: 'none', backgroundColor: 'var(--color-indigo)', color: '#FFFFFF' }}>
          이 주제로 팀원 모집하기
        </button>
        <a
          href={IDEA_OPEN_CHAT_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="대회 정보를 나누는 오픈채팅방 새 창으로 열기"
          style={{ ...buttonBase, border: '1px solid #E5E7EB', backgroundColor: '#FFFFFF', color: 'var(--text-primary)' }}
        >
          오픈채팅방 들어가기
        </a>
      </div>
    </div>
  );
};
