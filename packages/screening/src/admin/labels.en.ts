import type { ScreeningLabels } from './labels'

export const defaultScreeningLabels: ScreeningLabels = {
  loading: 'Loading',
  loadFailed: 'Could not load. Please try again.',
  retry: 'Try again',
  loadMore: 'Load more',
  loadMoreFailed: 'Could not load more. Please try again.',
  errors: {
    invalidTerm:
      'That term cannot be added. Check its length after normalizing and that the kind is a letter followed by letters, digits, ".", "_" or "-".',
    alreadyGone: 'That term is already gone. The list was refreshed.',
    forbidden: 'You do not have permission to do this.',
    notEnabled: 'This tool is turned off on the server.',
    generic: 'Something went wrong. Please try again.',
  },
  terms: {
    caption: 'Blocked terms',
    empty: 'No terms yet.',
    filter: 'Filter by kind',
    allKinds: 'All kinds',
    columns: { kind: 'Kind', term: 'Term', normalized: 'Normalized', actions: 'Actions' },
    addKind: 'Kind',
    addTerm: 'Term',
    emptyInput: 'Enter both a kind and a term.',
    add: 'Add',
    remove: 'Remove',
    removeTitle: (kind, term) => `Remove: ${kind} ${term}`,
  },
  stats: {
    caption: 'Hits per day',
    empty: 'Nothing was caught in this period.',
    period: 'Period',
    periodOption: (days) => `Last ${days} days`,
    columns: { day: 'Day', kind: 'Kind', term: 'Term', count: 'Hits' },
  },
  rejections: {
    caption: 'Rejected submissions',
    empty: 'Nothing was rejected yet.',
    columns: { time: 'When', ref: 'Reference', terms: 'Terms caught' },
    noRef: '-',
  },
}
