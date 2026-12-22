import type { AdminAppControlState, AppControlAdminApi } from '../appControlAdminApi'

const at = '2026-12-03T09:00:00Z'

/** 스토리용 가짜 운영 API — 메모리에서 바꾸고 바로 다시 읽으면 바뀐 값이 보인다 */
export function createFakeAppControlAdmin() {
  let current: AdminAppControlState = {
    flags: [
      {
        key: 'new-home',
        enabled: false,
        clientVisible: true,
        description: '새 홈 화면',
        updatedBy: 'ops',
        updatedAt: at,
      },
      {
        key: 'kill-uploads',
        enabled: false,
        clientVisible: false,
        description: null,
        updatedBy: 'ops',
        updatedAt: at,
      },
    ],
    maintenance: { enabled: false, message: null, endsAt: null, updatedBy: null, updatedAt: null },
    platforms: [
      {
        platform: 'web',
        minVersion: '1.2',
        recommendedVersion: '1.4',
        storeUrl: null,
        updatedBy: 'ops',
        updatedAt: at,
      },
    ],
  }
  const api: AppControlAdminApi = {
    basePath: '/admin/app-control',
    state: async () => current,
    setFlag: async (key, input) => {
      const next = { key, ...input, updatedBy: 'you', updatedAt: at }
      current = {
        ...current,
        flags: [...current.flags.filter((f) => f.key !== key), next].sort((a, b) =>
          a.key.localeCompare(b.key),
        ),
      }
      return next
    },
    setMaintenance: async (input) => {
      const next = { ...input, updatedBy: 'you', updatedAt: at }
      current = { ...current, maintenance: next }
      return next
    },
    setPlatform: async (platform, input) => {
      const next = { platform, ...input, updatedBy: 'you', updatedAt: at }
      current = {
        ...current,
        platforms: [...current.platforms.filter((p) => p.platform !== platform), next],
      }
      return next
    },
  }
  return { api }
}
