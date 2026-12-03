import { Alert, Button, Skeleton } from '@skeleton/ui'
import { FlagsSection } from './FlagsSection'
import { MaintenanceSection } from './MaintenanceSection'
import { PlatformsSection } from './PlatformsSection'
import { isToolOff, mergeAppControlAdminLabels, type AppControlAdminLabels } from './adminLabels'
import type { AppControlAdminApi } from './appControlAdminApi'
import { useAppControlState } from './hooks'
import styles from './admin.module.css'

/** 백엔드가 선언한 운영 권한(기본 역할 없음 - 전권만) */
export const APP_CONTROL_PERMISSIONS = { read: 'app-control.read', write: 'app-control.write' } as const

export type AppControlAdminProps = {
  api: AppControlAdminApi
  /** 권한 질문 - `app-control.write` 가 없으면 스위치가 잠기고 저장 · 더하기 단추가 사라진다(서버가 다시 판정한다). 기본 모두 허용 */
  can?: (key: string) => boolean
  labels?: Partial<AppControlAdminLabels>
  locale?: string
  formatTime?: (iso: string) => string
}

/**
 * 재배포 없이 끄고 켜는 것들의 운영 화면 — 기능 스위치(켜고 끄면 바로 저장 · 새 스위치 더하기) · 점검 모드(안내 문구 · 끝 예정) ·
 * 플랫폼별 최소 · 권장 버전. 백엔드 `modules/app-control` 의 운영 경로(`app-control.read` · `app-control.write`).
 */
export function AppControlAdmin({
  api,
  can = () => true,
  labels: given,
  locale,
  formatTime = (iso) => new Date(iso).toLocaleString(locale),
}: AppControlAdminProps) {
  const labels = mergeAppControlAdminLabels(given)
  const state = useAppControlState(api)
  const writable = can(APP_CONTROL_PERMISSIONS.write)

  if (state.isPending) return <Skeleton label={labels.loading} />
  if (state.isError)
    return (
      <Alert
        tone="danger"
        action={
          isToolOff(state.error) ? undefined : (
            <Button variant="secondary" size="sm" onClick={() => void state.refetch()}>
              {labels.retry}
            </Button>
          )
        }
      >
        {isToolOff(state.error) ? labels.notEnabled : labels.loadFailed}
      </Alert>
    )
  return (
    <div className={styles.page}>
      <MaintenanceSection
        // 저장 뒤 서버 값으로 다시 시작한다
        key={state.data.maintenance.updatedAt ?? 'never'}
        api={api}
        maintenance={state.data.maintenance}
        writable={writable}
        labels={labels}
      />
      <FlagsSection
        api={api}
        flags={state.data.flags}
        writable={writable}
        labels={labels}
        formatTime={formatTime}
      />
      <PlatformsSection
        api={api}
        platforms={state.data.platforms}
        writable={writable}
        labels={labels}
      />
    </div>
  )
}
