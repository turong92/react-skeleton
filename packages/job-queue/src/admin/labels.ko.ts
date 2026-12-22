import type { JobQueueLabels } from './labels'

export const koJobQueueLabels: JobQueueLabels = {
  loading: '불러오는 중',
  loadFailed: '불러오지 못했어요. 다시 시도해 주세요.',
  retry: '다시 시도',
  errors: {
    notRetryable:
      '이 작업은 이미 멈춘 상태가 아니라서 다시 돌릴 수 없어요. 최신 상태로 다시 읽었어요.',
    notFound: '없는 작업이에요.',
    forbidden: '이 일을 할 권한이 없어요.',
    notEnabled: '서버에서 이 도구가 꺼져 있어요.',
    generic: '문제가 생겼어요. 다시 시도해 주세요.',
  },
  status: { PENDING: '대기 중', RUNNING: '도는 중', DONE: '끝남', DEAD: '멈춤' },
  list: {
    caption: '작업 목록',
    empty: '해당하는 작업이 없어요.',
    filterStatus: '상태',
    allStatuses: '상태 전체',
    filterType: '작업 종류',
    apply: '적용',
    columns: {
      id: '번호',
      type: '종류',
      status: '상태',
      attempts: '시도',
      nextRun: '다음 실행',
      open: '열기',
    },
    open: '열기',
    openTitle: (id) => `작업 ${id} 열기`,
    pagination: {
      label: '쪽 이동',
      previous: '이전 쪽',
      next: '다음 쪽',
      page: (n) => `${n}쪽`,
    },
  },
  detail: {
    facts: '상세 정보',
    type: '종류',
    status: '상태',
    attempts: '시도',
    nextRun: '다음 실행',
    created: '만든 때',
    updated: '마지막 변경',
    lane: '레인',
    logContext: '로그 문맥',
    lastError: '마지막 오류',
    noError: '남은 오류가 없어요.',
    retry: '이 작업 다시 돌리기',
  },
}
