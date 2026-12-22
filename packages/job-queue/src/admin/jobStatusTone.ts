import type { JobStatus } from '../types'

export const jobStatusTone = (status: JobStatus) =>
  status === 'DEAD'
    ? 'danger'
    : status === 'DONE'
      ? 'success'
      : status === 'RUNNING'
        ? 'info'
        : 'neutral'
