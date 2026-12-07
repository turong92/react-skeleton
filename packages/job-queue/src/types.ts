export const JOB_STATUSES = ['PENDING', 'RUNNING', 'DONE', 'DEAD'] as const
export type JobStatus = (typeof JOB_STATUSES)[number]

/** 운영 화면에 보이는 작업 한 건 - payload 는 개인정보가 섞일 수 있어 없다 */
export type AdminJob = {
  id: number
  type: string
  status: JobStatus
  attempts: number
  maxAttempts: number
  nextRunAt: string
  lastError: string | null
  createdAt: string
  updatedAt: string
  logContext?: string | null
  lane?: string | null
}

export type AdminJobPage = { items: AdminJob[]; total: number; page: number; size: number }
