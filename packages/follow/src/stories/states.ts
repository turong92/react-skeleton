import type { FollowState } from '../followsApi'

export const OFF: FollowState = { following: false, alert: false, since: null }
export const ON: FollowState = { following: true, alert: true, since: '2026-01-01T00:00:00Z' }
