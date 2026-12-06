import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { JoinRequest, Profile, TeamPost } from '../types';
import { Bookmark, Check, FileText, Flag, Plus, Share2, ShieldOff, Users } from 'lucide-react';
import { db, type AuthorStat, type PostQuestion } from '../supabaseClient';
import { shareLink, teamPostUrl } from '../utils/share';
import { SlotMeter } from './SlotMeter';
import { PostQuestions } from './PostQuestions';
import { RecruitChipPicker, RecruitTags } from './RecruitChips';
import {
  EXPERIENCE_OPTIONS,
  STAGE_OPTIONS,
  recruitmentConditionLine,
  type ExperienceLevel,
  type ProjectStage
} from '../utils/recruitment';
import { PinnedOpenChatCard } from './PinnedOpenChatCard';

type Role = '기획' | '디자인' | '개발';

interface TeamBoardProps {
  announcementId: string;
  announcementTitle?: string;
  profile?: Profile;
  // 공유 링크로 들어왔을 때 이 구인글로 이동해 강조한다
  focusPostId?: string | null;
  // 카드의 '첫 팀장 되기'로 들어왔을 때: 이 대회가 채워진 구인글 작성창을 바로 연다
  autoCompose?: boolean;
  // 상세의 '이 주제로 팀원 모집하기'를 누를 때마다 올라가는 값 (누른 횟수)
  composeSignal?: number;
  // 위 신호로 열 때 소개란에 넣어 둘 초안
  composeDraft?: string;
  // 구인글을 올린 직후 (친구 초대 카드를 띄우는 데 쓴다)
  onPostCreated?: (post: TeamPost) => void;
}

const roleColor = (role: string) => {
  if (role === '개발') return { bg: '#E5F6FF', txt: '#0070F3' };
  if (role === '기획') return { bg: '#FFF3E0', txt: '#E65100' };
  return { bg: '#E8F5E9', txt: '#2E7D32' };
};

const statusLabel: Record<string, string> = {
  pending: '대기 중',
  accepted: '수락됨',
  rejected: '거절됨'
};

const smallBtn: React.CSSProperties = {
  border: '1px solid #E5E7EB',
  background: '#FFFFFF',
  color: 'var(--text-secondary)',
  fontSize: '11px',
  fontWeight: 600,
  padding: '4px 8px',
  borderRadius: '6px',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '3px'
};

const errorText = (err: unknown) => (err instanceof Error ? err.message : '알 수 없는 오류가 발생했어요.');

// 인프런 스터디·팀프로젝트 벤치마킹: 빈 화면에서 막히지 않게 기본 양식을 채워 준다.
// 역할·인원·연락처는 위에 따로 입력칸이 있어서 양식에서는 뺐다.
const TEMPLATE_HEAD = '한 줄 목표:';
const TEAM_POST_TEMPLATE = [
  '한 줄 목표:',
  '프로젝트 소개: 무엇을, 누구를 위해 만드는지',
  '같이 할 일: 이번 주에 맡을 일',
  '진행 방식: 온라인/오프라인, 주 몇 회',
  '예상 기간:',
  '지원 방법: 합류 요청 누르면 제 연락처로 연락드려요'
].join('\n');

export const TeamBoard: React.FC<TeamBoardProps> = ({ announcementId, announcementTitle, profile, focusPostId, autoCompose, composeSignal, composeDraft, onPostCreated }) => {
  const [posts, setPosts] = useState<TeamPost[]>([]);
  const [myRequests, setMyRequests] = useState<JoinRequest[]>([]);
  const [incoming, setIncoming] = useState<Record<string, JoinRequest[]>>({});
  const [contacts, setContacts] = useState<Record<string, string | null>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [stats, setStats] = useState<Record<string, AuthorStat>>({});
  const [questions, setQuestions] = useState<PostQuestion[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [myRole, setMyRole] = useState<Role>('개발');
  const [wantedRole, setWantedRole] = useState<Role>('기획');
  const [slots, setSlots] = useState(1);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('any');
  const [projectStage, setProjectStage] = useState<ProjectStage>('idea');
  const [comment, setComment] = useState('');
  const [contact, setContact] = useState('');
  // 양식을 채운 뒤 본문 아래에 남기는 한 줄 안내 (모달 버튼을 가리지 않도록 토스트 대신)
  const [templateNote, setTemplateNote] = useState<string | null>(null);
  const commentRef = useRef<HTMLTextAreaElement | null>(null);

  // 기본 양식 채우기: 쓰던 글이 있으면 지우지 않고 아래에 붙인다.
  const fillTemplate = () => {
    const current = comment.replace(/\s+$/, '');
    if (!current) {
      setComment(TEAM_POST_TEMPLATE);
      setTemplateNote('기본 양식을 채웠어요. 항목만 채워 주세요.');
      return;
    }
    if (current.includes(TEMPLATE_HEAD)) {
      setTemplateNote('이미 기본 양식이 들어 있어요.');
      return;
    }
    setComment(`${current}\n\n${TEAM_POST_TEMPLATE}`);
    setTemplateNote('기본 양식을 쓰던 글 아래에 붙였어요.');
  };

  // 본문 길이에 맞춰 입력란을 늘린다 (긴 양식이 잘려 보이지 않게, 최대 220px)
  useEffect(() => {
    const el = commentRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [comment, showModal]);

  const load = useCallback(async () => {
    try {
      const list = await db.getTeamPosts(announcementId);
      setLoadError(null);
      setPosts(list);
      setLoaded(true);
      if (!profile) return;

      // 글쓴이 활동 배지와 한 줄 질문 (못 받아도 게시판은 그대로 보여 준다)
      db.getAuthorStats(list.map(p => p.user_id)).then(setStats);
      db.getPostQuestions(list.map(p => p.id)).then(setQuestions).catch(() => {});

      const mine = await db.getMyJoinRequests(profile.id);
      setMyRequests(mine);

      const inbox: Record<string, JoinRequest[]> = {};
      for (const post of list.filter(p => p.user_id === profile.id)) {
        inbox[post.id] = await db.getJoinRequests(post.id);
      }
      setIncoming(inbox);

      // 수락된 관계의 상대 연락처만 불러온다 (DB가 그 외에는 돌려주지 않음)
      const counterpartIds = new Set<string>();
      Object.values(inbox).flat().filter(r => r.status === 'accepted').forEach(r => counterpartIds.add(r.user_id));
      mine.filter(r => r.status === 'accepted').forEach(r => {
        const post = list.find(p => p.id === r.post_id);
        if (post) counterpartIds.add(post.user_id);
      });
      const found: Record<string, string | null> = {};
      for (const id of counterpartIds) {
        found[id] = await db.getContact(id);
      }
      setContacts(found);
    } catch (err) {
      console.error('팀 빌딩 데이터 조회 실패:', err);
      setLoadError('구인글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
      setLoaded(true);
    }
  }, [announcementId, profile]);

  useEffect(() => {
    load();
  }, [load]);

  // 대회 카드의 '첫 팀장 되기'로 들어오면 이 대회의 구인글 작성창을 한 번 바로 연다
  const autoComposeDone = useRef(false);
  useEffect(() => {
    if (!autoCompose || autoComposeDone.current || !profile) return;
    autoComposeDone.current = true;
    setContact(profile.contact || '');
    setTemplateNote(null);
    setShowModal(true);
  }, [autoCompose, profile]);

  // 상세의 '이 주제로 팀원 모집하기'는 누를 때마다 작성창을 연다 (같은 신호는 한 번만)
  const lastComposeSignal = useRef(0);
  useEffect(() => {
    if (!composeSignal || !profile) return;
    if (lastComposeSignal.current === composeSignal) return;
    lastComposeSignal.current = composeSignal;
    setContact(profile.contact || '');
    if (composeDraft) setComment(prev => (prev.trim() ? prev : `이 대회에서 ‘${composeDraft}’ 쪽으로 같이 할 팀원을 찾고 있어요.`));
    setTemplateNote(null);
    setShowModal(true);
  }, [composeSignal, composeDraft, profile]);

  // 저장한 구인글 (실패해도 게시판은 그대로 보여 준다)
  useEffect(() => {
    if (!profile) return;
    let alive = true;
    db.getSavedTeamPostIds()
      .then(ids => alive && setSavedIds(ids))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [profile]);

  // 공유 링크로 들어온 구인글로 이동
  const focusMissing = loaded && !!focusPostId && !posts.some(p => p.id === focusPostId);
  useEffect(() => {
    if (!loaded || !focusPostId || !posts.some(p => p.id === focusPostId)) return;
    const t1 = window.setTimeout(() => {
      document.getElementById(`team-post-${focusPostId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightId(focusPostId);
    }, 500);
    const t2 = window.setTimeout(() => setHighlightId(null), 3500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [loaded, focusPostId, posts]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleToggleSave = async (post: TeamPost) => {
    if (!profile) return;
    const saved = savedIds.includes(post.id);
    setSavedIds(prev => (saved ? prev.filter(id => id !== post.id) : [...prev, post.id]));
    try {
      await db.setTeamPostSaved(post.id, !saved);
      setToast(saved ? '저장을 취소했어요' : '보관함에 저장했어요');
    } catch (err) {
      setSavedIds(prev => (saved ? [...prev, post.id] : prev.filter(id => id !== post.id)));
      alert(errorText(err));
    }
  };

  const handleShare = async (post: TeamPost) => {
    const contest = announcementTitle ? `[${announcementTitle}] ` : '';
    const condition = recruitmentConditionLine(post);
    const text = `${contest}${post.role_wanted} 팀원 구해요 (${post.user_name} · ${post.my_role})\n${condition ? `${condition}\n` : ''}${post.comment}`;
    const result = await shareLink({ title: `${contest}팀원 모집`, text, url: teamPostUrl(announcementId, post.id) });
    if (result === 'copied') setToast('링크를 복사했어요');
    else if (result === 'failed') alert(`이 링크를 복사해 공유해 주세요\n${teamPostUrl(announcementId, post.id)}`);
  };

  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (err) {
      alert(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      alert('로그인 후 구인글을 올릴 수 있어요.');
      return;
    }
    if (!comment.trim()) {
      alert('한 줄 소개를 입력해 주세요.');
      return;
    }
    if (!contact.trim()) {
      alert('연락처를 입력해 주세요. 합류를 수락한 팀원에게만 보여요.');
      return;
    }
    run(async () => {
      await db.saveMyContact(contact.trim());
      const created = await db.createTeamPost({
        announcement_id: announcementId,
        user_id: profile.id,
        user_name: profile.name,
        role_wanted: wantedRole,
        my_role: myRole,
        comment: comment.trim(),
        slots,
        experience_level: experienceLevel,
        project_stage: projectStage
      });
      setPosts(prev => [created, ...prev]);
      setIncoming(prev => ({ ...prev, [created.id]: [] }));
      setComment('');
      setExperienceLevel('any');
      setProjectStage('idea');
      setShowModal(false);
      onPostCreated?.(created);
    });
  };

  const handleJoin = (post: TeamPost) => {
    if (!profile) return;
    run(async () => {
      const req = await db.sendJoinRequest({
        post_id: post.id,
        user_id: profile.id,
        user_name: profile.name,
        user_role: '기획/개발/디자인',
        message: `${profile.name}님이 팀 합류를 신청했습니다.`
      });
      setMyRequests(prev => [...prev, req]);
    });
  };

  const handleRespond = (req: JoinRequest, status: 'accepted' | 'rejected') => {
    run(async () => {
      await db.updateJoinRequestStatus(req.id, status);
      setIncoming(prev => ({
        ...prev,
        [req.post_id]: (prev[req.post_id] || []).map(r => (r.id === req.id ? { ...r, status } : r))
      }));
      // 수락하면 채워진 자리가 하나 늘고, 수락했던 사람을 거절로 바꾸면 하나 준다
      setPosts(prev => prev.map(p => {
        if (p.id !== req.post_id) return p;
        const was = req.status === 'accepted';
        const delta = status === 'accepted' && !was ? 1 : status !== 'accepted' && was ? -1 : 0;
        return { ...p, filled: Math.max(0, (p.filled ?? 0) + delta) };
      }));
      if (status === 'accepted') {
        const c = await db.getContact(req.user_id);
        setContacts(prev => ({ ...prev, [req.user_id]: c }));
      }
    });
  };

  const reloadQuestions = () => {
    db.getPostQuestions(posts.map(p => p.id)).then(setQuestions).catch(() => {});
  };

  const handleReport = (targetType: 'team_post' | 'join_request' | 'post_question', targetId: string, postId?: string) => {
    if (!profile) {
      alert('로그인 후 신고할 수 있어요.');
      return;
    }
    const reason = window.prompt('신고 사유를 적어 주세요. (선택)\n신고하면 이 내용은 바로 숨겨지고 운영자가 확인해요.', '');
    if (reason === null) return;
    run(async () => {
      await db.reportContent(targetType, targetId, reason.trim());
      if (targetType === 'team_post') {
        setPosts(prev => prev.filter(p => p.id !== targetId));
      } else if (targetType === 'post_question') {
        setQuestions(prev => prev.filter(q => q.id !== targetId));
      } else if (postId) {
        setIncoming(prev => ({ ...prev, [postId]: (prev[postId] || []).filter(r => r.id !== targetId) }));
      }
      alert('신고가 접수됐어요. 해당 내용은 숨김 처리됐어요.');
    });
  };

  const handleBlock = (userId: string, userName: string) => {
    if (!profile || userId === profile.id) return;
    if (!window.confirm(`${userName}님을 차단할까요?\n차단하면 이 사람의 구인글과 합류 요청이 더 이상 보이지 않아요. 상대에게는 알리지 않아요.`)) return;
    run(async () => {
      await db.blockUser(userId);
      setPosts(prev => prev.filter(p => p.user_id !== userId));
      setIncoming(prev => {
        const next: Record<string, JoinRequest[]> = {};
        for (const [k, v] of Object.entries(prev)) next[k] = v.filter(r => r.user_id !== userId);
        return next;
      });
    });
  };

  return (
    <div id="team-board" style={{ scrollMarginTop: '72px', backgroundColor: '#FFFFFF', borderRadius: '14px', padding: '20px', border: '1px solid #E5E7EB', boxShadow: '0 4px 14px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Users size={16} color="var(--color-indigo)" /> 대회 팀 빌딩
        </h3>
        <button
          onClick={() => {
            setContact(profile?.contact || '');
            setTemplateNote(null);
            setShowModal(true);
          }}
          style={{ border: 'none', background: 'var(--color-indigo-light)', color: 'var(--color-indigo)', fontSize: '12px', fontWeight: 700, padding: '5px 10px', borderRadius: '8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '2px' }}
        >
          <Plus size={12} /> 구인글 등록
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {/* 구인글이 없거나 불러오지 못해도 늘 맨 위에 남는 공식 오픈채팅방 카드 */}
        <PinnedOpenChatCard />
        {loadError && <div style={{ fontSize: '13px', color: 'var(--color-red)' }}>{loadError}</div>}
        {focusMissing && (
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', background: '#F8FAFC', borderRadius: '10px', padding: '10px 12px' }}>
            공유받은 구인글을 찾을 수 없어요. 삭제되었거나 볼 수 없는 글이에요.
          </div>
        )}
        {!loadError && posts.length === 0 && (
          <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-tertiary)', fontSize: '13px', border: '1.5px dashed #F1F5F9', borderRadius: '12px' }}>
            아직 이 대회에 등록된 팀 구인글이 없습니다.<br />
            첫 구인글을 올리고 함께할 팀원을 찾아보세요!
          </div>
        )}

        {posts.map(post => {
          const isMine = post.user_id === profile?.id;
          const myReq = myRequests.find(r => r.post_id === post.id);
          const requests = incoming[post.id] || [];
          const mineColor = roleColor(post.my_role);
          const wantColor = roleColor(post.role_wanted);

          return (
            <div key={post.id} id={`team-post-${post.id}`} style={{ scrollMarginTop: '80px', border: highlightId === post.id ? '1.5px solid var(--color-indigo)' : '1px solid #E5E7EB', boxShadow: highlightId === post.id ? '0 0 0 4px var(--color-indigo-light)' : 'none', transition: 'box-shadow 0.3s, border-color 0.3s', borderRadius: '14px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#FFFFFF', textAlign: 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', minWidth: 0 }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>{post.user_name}</span>
                  {isMine && <span style={{ fontSize: '9px', fontWeight: 700, backgroundColor: '#F1F5F9', color: 'var(--text-secondary)', padding: '2px 5px', borderRadius: '4px' }}>내 구인글</span>}
                  {isMine && questions.some(q => q.post_id === post.id && !q.answer) && <span style={{ fontSize: '9px', fontWeight: 700, backgroundColor: 'var(--color-red)', color: '#FFFFFF', padding: '2px 5px', borderRadius: '4px' }}>새 질문 {questions.filter(q => q.post_id === post.id && !q.answer).length}</span>}
                </div>
                <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                  <span style={{ fontSize: '10px', fontWeight: 700, backgroundColor: mineColor.bg, color: mineColor.txt, padding: '2px 6px', borderRadius: '4px' }}>직무: {post.my_role}</span>
                  <span style={{ fontSize: '10px', fontWeight: 700, backgroundColor: wantColor.bg, color: wantColor.txt, padding: '2px 6px', borderRadius: '4px', border: '1px solid currentColor' }}>구함: {post.role_wanted}</span>
                </div>
              </div>

              {/* 경험 조건 · 진행 단계. 예전 글에는 값이 없어 칩이 빠진다. */}
              <RecruitTags post={post} style={{ marginTop: '-2px' }} />

              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.45, whiteSpace: 'pre-line' }}>{post.comment}</p>

              {/* 모집 인원과 남은 자리 */}
              <SlotMeter slots={post.slots} filled={post.filled} />

              {/* 글쓴이 활동: 구간으로만 보여 준다 */}
              {!isMine && (stats[post.user_id]?.active || stats[post.user_id]?.reply) && (
                <div className="author-activity" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  {stats[post.user_id]?.active && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <span aria-hidden="true" style={{ width: '7px', height: '7px', borderRadius: '50%', background: stats[post.user_id]?.active === 'today' ? '#10B981' : '#C9C3B6' }} />
                      {stats[post.user_id]?.active === 'today' ? '오늘 활동' : '이번 주 활동'}
                    </span>
                  )}
                  {stats[post.user_id]?.reply && <span>· {stats[post.user_id]?.reply === 'day' ? '보통 하루 안에 답해요' : '보통 3일 안에 답해요'}</span>}
                </div>
              )}

              {/* 저장 · 공유 */}
              <div style={{ display: 'flex', gap: '6px' }}>
                {!isMine && profile && (
                  <button
                    type="button"
                    onClick={() => handleToggleSave(post)}
                    aria-pressed={savedIds.includes(post.id)}
                    style={{ ...smallBtn, ...(savedIds.includes(post.id) ? { color: 'var(--color-indigo)', borderColor: 'var(--color-indigo)', background: 'var(--color-indigo-light)' } : {}) }}
                  >
                    <Bookmark size={11} fill={savedIds.includes(post.id) ? 'currentColor' : 'none'} /> {savedIds.includes(post.id) ? '저장됨' : '저장'}
                  </button>
                )}
                <button type="button" onClick={() => handleShare(post)} style={smallBtn}>
                  <Share2 size={11} /> {isMine ? '내 구인글 공유' : '공유'}
                </button>
              </div>

              {isMine && post.is_hidden && (
                <div style={{ fontSize: '12px', color: 'var(--color-red)', background: 'var(--color-red-light)', borderRadius: '8px', padding: '8px 10px' }}>
                  신고가 접수되어 다른 사람에게는 숨겨진 글이에요.
                </div>
              )}

              {/* 내 구인글: 받은 합류 요청 */}
              {isMine && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid #F1F5F9', paddingTop: '10px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>받은 합류 요청 {requests.length}건</div>
                  {requests.map(req => (
                    <div key={req.id} style={{ display: 'flex', flexDirection: 'column', gap: '6px', background: '#F8FAFC', borderRadius: '10px', padding: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>{req.user_name}</span>
                        <span style={{ fontSize: '11px', color: req.status === 'accepted' ? '#059669' : 'var(--text-tertiary)' }}>{statusLabel[req.status || 'pending']}</span>
                      </div>
                      {req.message && <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{req.message}</div>}
                      {req.status === 'accepted' && (
                        <div style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
                          연락처: <strong>{contacts[req.user_id] || '상대가 연락처를 등록하지 않았어요'}</strong>
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {(req.status || 'pending') === 'pending' && (
                          <>
                            <button disabled={busy} onClick={() => handleRespond(req, 'accepted')} style={{ ...smallBtn, background: 'var(--color-indigo)', color: '#FFFFFF', border: 'none' }}>수락</button>
                            <button disabled={busy} onClick={() => handleRespond(req, 'rejected')} style={smallBtn}>거절</button>
                          </>
                        )}
                        <button disabled={busy} onClick={() => handleReport('join_request', req.id, post.id)} style={smallBtn}><Flag size={11} /> 신고</button>
                        <button disabled={busy} onClick={() => handleBlock(req.user_id, req.user_name)} style={smallBtn}><ShieldOff size={11} /> 차단</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 내 구인글: 받은 한 줄 질문에 답하기 */}
              {isMine && profile && (
                <PostQuestions postId={post.id} isMine askerName={profile.name} questions={questions} onChanged={reloadQuestions} onReport={(qid) => handleReport('post_question', qid)} onBlock={(uid, name) => handleBlock(uid, name)} />
              )}

              {/* 남의 구인글: 합류 요청 + 신고/차단 */}
              {!isMine && (
                <>
                  {profile && (
                    <PostQuestions postId={post.id} isMine={false} askerName={profile.name} questions={questions} onChanged={reloadQuestions} onReport={(qid) => handleReport('post_question', qid)} onBlock={(uid, name) => handleBlock(uid, name)} />
                  )}
                  <button
                    onClick={() => handleJoin(post)}
                    disabled={!!myReq || busy || !profile || (post.filled ?? 0) >= (post.slots ?? 1)}
                    style={{ border: 'none', borderRadius: '8px', height: '36px', fontSize: '12px', fontWeight: 700, cursor: myReq ? 'default' : 'pointer', backgroundColor: myReq ? '#ECFDF5' : 'var(--color-indigo)', color: myReq ? '#10B981' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}
                  >
                    {myReq ? <Check size={12} /> : null}
                    {myReq ? `합류 요청 ${statusLabel[myReq.status || 'pending']}` : (post.filled ?? 0) >= (post.slots ?? 1) ? '모집 마감' : '팀 합류 요청 보내기'}
                  </button>
                  {myReq?.status === 'accepted' && (
                    <div style={{ fontSize: '12px', color: 'var(--text-primary)', background: '#ECFDF5', borderRadius: '8px', padding: '8px 10px' }}>
                      연락처: <strong>{contacts[post.user_id] || '상대가 연락처를 등록하지 않았어요'}</strong>
                    </div>
                  )}
                  {profile && (
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      <button disabled={busy} onClick={() => handleReport('team_post', post.id)} style={smallBtn}><Flag size={11} /> 신고</button>
                      <button disabled={busy} onClick={() => handleBlock(post.user_id, post.user_name)} style={smallBtn}><ShieldOff size={11} /> 차단</button>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {toast && (
        <div role="status" style={{ position: 'fixed', left: '50%', bottom: '96px', transform: 'translateX(-50%)', background: 'rgba(25,31,40,0.92)', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, padding: '10px 16px', borderRadius: '14px', zIndex: 3000, whiteSpace: 'nowrap' }}>
          {toast}
        </div>
      )}

      {showModal && (
        <div className="calendar-success-overlay" onClick={() => setShowModal(false)} style={{ zIndex: 130, backdropFilter: 'blur(5px)', overflowY: 'auto', padding: '16px 0' }}>
          <div className="calendar-success-modal animate-scale-in" onClick={(e) => e.stopPropagation()} style={{ width: '400px', maxWidth: 'calc(100vw - 32px)', margin: 'auto', padding: '24px', borderRadius: '16px', boxShadow: '0 20px 50px rgba(0,0,0,0.15)', textAlign: 'left' }}>
            <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '0 0 16px 0' }}>팀원 구인글 올리기</h3>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '14px', width: '100%' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                내 직무 역할
                <select value={myRole} onChange={(e) => setMyRole(e.target.value as Role)} style={{ padding: '10px', fontSize: '14px', border: '1px solid #E5E7EB', borderRadius: '8px', background: '#FFFFFF' }}>
                  <option value="개발">개발</option>
                  <option value="기획">기획</option>
                  <option value="디자인">디자인</option>
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                찾는 팀원 역할
                <select value={wantedRole} onChange={(e) => setWantedRole(e.target.value as Role)} style={{ padding: '10px', fontSize: '14px', border: '1px solid #E5E7EB', borderRadius: '8px', background: '#FFFFFF' }}>
                  <option value="기획">기획</option>
                  <option value="디자인">디자인</option>
                  <option value="개발">개발</option>
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                몇 명을 구하나요?
                <select value={slots} onChange={(e) => setSlots(Number(e.target.value))} style={{ padding: '10px', fontSize: '14px', border: '1px solid #E5E7EB', borderRadius: '8px', background: '#FFFFFF' }}>
                  {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n}명</option>)}
                </select>
                <span style={{ fontSize: '11px', fontWeight: 400, color: 'var(--text-tertiary)' }}>수락한 인원이 차면 자동으로 모집이 마감돼요.</span>
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <span>한 줄 소개 및 포부</span>
                  <button
                    type="button"
                    onClick={fillTemplate}
                    style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', color: 'var(--text-secondary)', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}
                  >
                    <FileText size={11} /> 기본 양식 채우기
                  </button>
                </span>
                <textarea
                  ref={commentRef}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  placeholder="예: 기획안이 준비된 팀이에요. 피그마 쓰는 디자이너 한 분 모십니다."
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px', fontSize: '13px', border: '1px solid #E5E7EB', borderRadius: '8px', resize: 'none', fontWeight: 400, lineHeight: 1.5, overflowY: 'auto', maxHeight: '220px' }}
                />
                {templateNote && (
                  <span role="status" style={{ fontSize: '11px', fontWeight: 400, color: 'var(--text-tertiary)' }}>{templateNote}</span>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <RecruitChipPicker label="경험 조건" options={EXPERIENCE_OPTIONS} value={experienceLevel} onChange={setExperienceLevel} />
                <RecruitChipPicker label="진행 단계" options={STAGE_OPTIONS} value={projectStage} onChange={setProjectStage} />
                <span style={{ fontSize: '11px', fontWeight: 400, color: 'var(--text-tertiary)', marginTop: '-6px' }}>구인글 카드에 그대로 표시돼요.</span>
              </div>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                내 연락처
                <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="예: 카카오톡 ID 또는 전화번호" style={{ padding: '10px', fontSize: '14px', border: '1px solid #E5E7EB', borderRadius: '8px', fontWeight: 400 }} />
                <span style={{ fontSize: '11px', fontWeight: 400, color: 'var(--text-tertiary)' }}>합류 요청을 수락한 사람에게만 보여요.</span>
              </label>
              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-gray" style={{ flex: 1, height: '44px', borderRadius: '10px', fontSize: '14px', fontWeight: 700 }}>취소</button>
                <button type="submit" disabled={busy} className="btn btn-primary" style={{ flex: 2, height: '44px', borderRadius: '10px', fontSize: '14px', fontWeight: 700 }}>등록하기</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
