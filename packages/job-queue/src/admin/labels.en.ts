import type { JobQueueLabels } from './labels'

export const defaultJobQueueLabels: JobQueueLabels = {
  loading: 'Loading',
  loadFailed: 'Could not load. Please try again.',
  retry: 'Try again',
  errors: {
    notRetryable:
      'This job is not stopped any more, so it cannot be retried. The latest state was loaded.',
    notFound: 'This job no longer exists.',
    forbidden: 'You do not have permission to do this.',
    notEnabled: 'This tool is turned off on the server.',
    generic: 'Something went wrong. Please try again.',
  },
  status: { PENDING: 'Waiting', RUNNING: 'Running', DONE: 'Done', DEAD: 'Stopped' },
  list: {
    caption: 'Jobs',
    empty: 'No jobs here.',
    filterStatus: 'Status',
    allStatuses: 'All statuses',
    filterType: 'Job type',
    apply: 'Apply',
    columns: {
      id: 'No.',
      type: 'Type',
      status: 'Status',
      attempts: 'Attempts',
      nextRun: 'Next run',
      open: 'Open',
    },
    open: 'Open',
    openTitle: (id) => `Open job ${id}`,
    pagination: {
      label: 'Pagination',
      previous: 'Previous page',
      next: 'Next page',
      page: (n) => `Page ${n}`,
    },
  },
  detail: {
    facts: 'Details',
    type: 'Type',
    status: 'Status',
    attempts: 'Attempts',
    nextRun: 'Next run',
    created: 'Created',
    updated: 'Last changed',
    lane: 'Lane',
    logContext: 'Log context',
    lastError: 'Last error',
    noError: 'No error recorded.',
    retry: 'Retry this job',
  },
}
