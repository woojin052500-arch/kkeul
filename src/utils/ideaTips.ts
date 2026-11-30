import type { Announcement } from '../types';

// 공고 상세의 '이 대회 추천 주제 · 접근 팁'.
// 요강만 보고 막막한 사람에게 방향 두 줄을 준다.
// 제목에서 먼저 걸리는 말을 찾고, 없으면 분야, 그다음 요강 순서로 본다.
// API 없이 규칙만으로 만들기 때문에 제목·요강이 비어 있어도 두 줄이 나온다.

export interface IdeaTips {
  topic: string;
  tip: string;
}

interface Rule {
  test: RegExp;
  topic: string;
  tip: string;
}

// 제목에서 확인하는 순서가 중요하다.
// 결과물 형식(글·영상·디자인)이 소재보다 먼저 걸리도록 두었다.
const THEME_RULES: Rule[] = [
  {
    test: /인공지능|머신러닝|딥러닝|생성형|챗봇|GPT|OpenAI|\bAI\b/,
    topic: '우리 학교 반복 업무를 AI로 줄이는 작은 도구',
    tip: '정확도보다 써 본 사람 수와 줄어든 시간을 먼저 보여 주세요.'
  },
  {
    test: /로봇|임베디드|드론|자율주행|아두이노|피지컬|하드웨어/,
    topic: '센서 하나로 생활 불편을 줄이는 작은 장치',
    tip: '동작 영상과 실패했던 시도를 함께 보여 주면 과정이 분명해져요.'
  },
  {
    test: /소프트웨어|코딩|코드|프로그래밍|알고리즘|해커톤|개발|SW|앱|웹/i,
    topic: '주변의 작은 불편을 푸는 미니 앱 하나',
    tip: '기능은 셋으로 줄이고, 30초 시연 영상과 못 고친 점을 함께 보여 주세요.'
  },
  {
    test: /게임|넥슨|e스포츠|메타버스/,
    topic: '교실에서 바로 쓸 수 있는 5분 미니 게임',
    tip: '규칙은 한 장으로 정리하고, 친구 10명이 해 본 반응을 붙여 주세요.'
  },
  {
    test: /발명|특허|지식재산|창의력|메이커/,
    topic: '매일 겪는 불편 하나를 골라 만든 시제품',
    tip: '완성도보다 왜 만들었는지와 써 본 사람 반응을 먼저 담아 주세요.'
  },
  {
    test: /수학|과학|실험|탐구|연구|논문|통계|데이터|분석/,
    topic: '매일 보는 숫자를 직접 모아 분석한 탐구',
    tip: '가설, 측정 방법, 한계 세 가지만 또렷하게 적어도 깊이가 보여요.'
  },
  {
    test: /독서|논술|글쓰기|글짓기|수기|에세이|문학|시 공모/,
    topic: '내 경험 하나에서 시작하는 짧은 논증 글',
    tip: '주장보다 근거를 앞세우고, 직접 겪은 장면을 한 문단 넣어 보세요.'
  },
  {
    test: /토론|발표|모의재판|모의법정|변론/,
    topic: '우리 학교에서 실제로 논쟁이 되는 주제 하나를 골라 정리한 발표',
    tip: '반대편 주장을 먼저 정리해 두면 토론에서 훨씬 단단해 보여요.'
  },
  {
    test: /영상|숏폼|유튜브|릴스|미디어|광고|모션|영화/,
    topic: '30초 안에 한 가지만 말하는 홍보 영상',
    tip: '첫 3초에 문제를 보여 주고, 마지막에 할 일 하나를 남겨 보세요.'
  },
  {
    test: /디자인|미술|그림|웹툰|일러스트|포스터|캐릭터|시각/,
    topic: '익숙해서 그냥 지나친 안내판 하나를 다시 디자인한 과정',
    tip: '고치기 전과 후를 나란히 놓고, 왜 바꿨는지 한 장으로 보여 주세요.'
  },
  {
    test: /연극|뮤지컬|공연|무용|댄스|국악|음악|합창|오케스트라|밴드|악기/,
    topic: '우리 지역 이야기를 5분 무대나 곡으로 옮긴 작품',
    tip: '완성도보다 이 소재를 고른 이유와 연습하며 바꾼 점을 보여 주세요.'
  },
  {
    test: /기후|환경|탄소|에너지|재활용|미세먼지|생태|그린/,
    topic: '우리 학교 배출량을 직접 재고 4주 동안 줄여 본 기록',
    tip: '줄이기 전후 숫자와 참여 인원을 함께 적으면 실천으로 읽혀요.'
  },
  {
    test: /안전|재난|화재|교통사고|범죄|위험|보호/,
    topic: '등하굣길 위험한 지점을 찍어 만든 개선 제안서',
    tip: '사진과 위치, 그곳에서 있었던 일을 모으면 실행할 수 있는 안이 돼요.'
  },
  {
    test: /창업|사업|비즈니스|스타트업|마케팅|브랜드/,
    topic: '동네에서 실제로 겪은 불편을 푸는 서비스',
    tip: '사용자 3명 인터뷰와 비용 계산을 붙이면 아이디어가 사업으로 보여요.'
  },
  {
    test: /봉사|나눔|캠페인|공동체|사회문제|기부/,
    topic: '한 번으로 끝나지 않는 4주 봉사 활동 기록',
    tip: '무엇을 했는지보다 누구의 어떤 불편이 줄었는지 사례로 남겨 주세요.'
  },
  {
    test: /외국어|영어|어학|번역|일본어|중국어/,
    topic: '학교 안내문을 다른 언어로 다시 써 본 비교 자료',
    tip: '결과물보다 어떤 표현을 왜 바꿨는지 설명을 붙이면 실력이 드러나요.'
  },
  {
    test: /체육|스포츠|운동|건강|축구|농구|줄넘기/,
    topic: '또래의 운동 습관을 바꾼 4주 기록',
    tip: '전후 측정값과 꾸준히 이어 간 방법을 같이 적으면 과정이 보여요.'
  }
];

// 분야 이름으로 고르는 기본값 (제목에서 아무 말도 안 걸렸을 때)
const CATEGORY_RULES: Rule[] = [
  {
    test: /기획|아이디어/,
    topic: '학교에서 실제로 겪은 문제를 푸는 기획안',
    tip: '인터뷰 3명과 예상 비용을 붙이면 아이디어가 계획으로 보여요.'
  },
  {
    test: /인문|사회|교육/,
    topic: '주변의 익숙한 현상을 질문 하나로 파고든 글',
    tip: '질문을 좁게 세우고, 근거 자료와 직접 본 장면을 함께 놓아 주세요.'
  },
  {
    test: /예술|문화/,
    topic: '지역의 오래된 공간이나 사람을 기록한 작품',
    tip: '작품 설명에 왜 이 소재를 골랐는지 한 문단 넣으면 오래 기억돼요.'
  }
];

const DEFAULT_TIPS: IdeaTips = {
  topic: '내가 직접 겪은 문제 하나를 골라 해결 과정까지 정리한 결과물',
  tip: '요강이 요구하는 형식을 먼저 확인하고, 그 형식에 맞춰 과정을 붙여 주세요.'
};

const text = (value: string | null | undefined) => String(value || '').trim();

const fromRules = (source: string, rules: Rule[]): IdeaTips | null => {
  if (!source) return null;
  for (const rule of rules) {
    if (rule.test.test(source)) return { topic: rule.topic, tip: rule.tip };
  }
  return null;
};

export const getIdeaTips = (announcement: Announcement): IdeaTips => {
  const title = text(announcement?.title);
  const details = text(announcement?.details);
  const category = text(announcement?.category).split(',')[0].trim();

  // 1) 제목에 드러난 대회 성격
  const fromTitle = fromRules(title, THEME_RULES);
  if (fromTitle) return fromTitle;

  // 2) 공고 분야
  const fromCategory =
    fromRules(category, CATEGORY_RULES) || fromRules(category, THEME_RULES);
  if (fromCategory) return fromCategory;

  // 3) 요강 본문 (제목과 분야가 비어 있을 때만 여기까지 온다)
  const fromDetails = fromRules(details, THEME_RULES);
  if (fromDetails) return fromDetails;

  return DEFAULT_TIPS;
};
