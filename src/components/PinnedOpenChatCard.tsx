import React from 'react';
import { MessageCircle, Pin } from 'lucide-react';

// 팀원 모집 목록 맨 위에 늘 붙어 있는 공식 오픈채팅방 카드.
// 이 대회에 구인글이 없거나 모두 마감이어도 방문자가 빈손으로 나가지 않고
// 바로 사람이 있는 방으로 갈 수 있게 한다. (새 탭으로 연다)
// IdeaTipsCard의 '대회 준비생 오픈채팅방'과 같은 방이다.
export const OFFICIAL_OPEN_CHAT_URL = 'https://open.kakao.com/o/gfmyH2Yi';

const badgeBase: React.CSSProperties = {
  fontSize: '10px',
  fontWeight: 700,
  lineHeight: 1,
  padding: '4px 7px',
  borderRadius: '5px',
  letterSpacing: '-0.01em'
};

export const PinnedOpenChatCard: React.FC = () => (
  <a
    href={OFFICIAL_OPEN_CHAT_URL}
    target="_blank"
    rel="noopener noreferrer"
    className="spring-active"
    aria-label="10대·학생 공모전 팀원매칭 정보공유방 오픈채팅방 새 창으로 열기"
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      padding: '14px',
      borderRadius: '14px',
      border: '1px solid #DCE6FF',
      backgroundColor: '#F8FAFF',
      textDecoration: 'none',
      color: 'inherit',
      textAlign: 'left',
      cursor: 'pointer'
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
      <span style={{ ...badgeBase, backgroundColor: 'var(--color-ink)', color: '#FFFFFF' }}>공식</span>
      <span style={{ ...badgeBase, backgroundColor: '#FFFFFF', color: 'var(--color-indigo)', border: '1px solid #C9DAFF' }}>상시</span>
      <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10px', fontWeight: 700, color: 'var(--text-tertiary)' }}>
        <Pin size={11} /> 상단 고정
      </span>
    </div>

    <p style={{ margin: 0, fontSize: '14px', fontWeight: 700, lineHeight: 1.4, letterSpacing: '-0.01em', color: 'var(--text-primary)' }}>
      공모전 팀원 아직 못 찾았거나,<br />같이 나갈 사람을 구한다면
    </p>

    <p style={{ margin: 0, fontSize: '12px', lineHeight: 1.55, color: 'var(--text-secondary)' }}>
      10대·학생 공모전 · 팀원매칭 정보공유방에 관심 있는 대회와 할 수 있는 역할을 한 줄로 남겨 보세요.
    </p>

    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          height: '34px',
          padding: '0 12px',
          borderRadius: '9px',
          backgroundColor: 'var(--color-indigo)',
          color: '#FFFFFF',
          fontSize: '12px',
          fontWeight: 700
        }}
      >
        <MessageCircle size={13} /> 오픈채팅방 입장하기
      </span>
    </div>
  </a>
);
