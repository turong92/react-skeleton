import type { ScreeningLabels } from './labels'

export const koScreeningLabels: ScreeningLabels = {
  loading: '불러오는 중',
  loadFailed: '불러오지 못했어요. 다시 시도해 주세요.',
  retry: '다시 시도',
  loadMore: '더 보기',
  loadMoreFailed: '더 불러오지 못했어요. 다시 시도해 주세요.',
  errors: {
    invalidTerm:
      '이 낱말은 더할 수 없어요. 다듬은 뒤의 길이와, 종류 이름(글자로 시작, 글자·숫자·. _ - 만)을 확인해 주세요.',
    alreadyGone: '이미 없는 낱말이에요. 목록을 새로 읽었어요.',
    forbidden: '이 일을 할 권한이 없어요.',
    notEnabled: '서버에서 이 도구가 꺼져 있어요.',
    generic: '문제가 생겼어요. 다시 시도해 주세요.',
  },
  terms: {
    caption: '금칙어 사전',
    empty: '아직 낱말이 없어요.',
    filter: '종류로 거르기',
    allKinds: '종류 전체',
    columns: { kind: '종류', term: '낱말', normalized: '다듬은 꼴', actions: '처리' },
    addKind: '종류',
    addTerm: '낱말',
    emptyInput: '종류와 낱말을 모두 적어 주세요.',
    add: '더하기',
    remove: '빼기',
    removeTitle: (kind, term) => `빼기: ${kind} ${term}`,
  },
  stats: {
    caption: '날마다 걸린 수',
    empty: '이 기간에 걸린 것이 없어요.',
    period: '기간',
    periodOption: (days) => `최근 ${days}일`,
    columns: { day: '날', kind: '종류', term: '낱말', count: '걸린 수' },
  },
  rejections: {
    caption: '거절 기록',
    empty: '아직 거절한 글이 없어요.',
    columns: { time: '때', ref: '참조', terms: '걸린 낱말' },
    noRef: '-',
  },
}
