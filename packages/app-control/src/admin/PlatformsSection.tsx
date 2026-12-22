import { Alert, Button, Field, Input, SectionCard } from '@skeleton/ui'
import { useState, type FormEvent } from 'react'
import { appControlAdminErrorMessage, type AppControlAdminLabels } from './adminLabels'
import type { AdminPlatform, AppControlAdminApi, PlatformInput } from './appControlAdminApi'
import { useAppControlAction } from './hooks'
import styles from './admin.module.css'

type Api = Pick<AppControlAdminApi, 'basePath' | 'setPlatform'>

type FormProps = {
  api: Api
  /** 없으면 새 플랫폼(이름 칸이 생긴다) */
  platform?: AdminPlatform
  writable: boolean
  labels: AppControlAdminLabels
}

const orNull = (value: string) => value.trim() || null

function PlatformForm({ api, platform, writable, labels }: FormProps) {
  const t = labels.platforms
  const save = useAppControlAction(api, (v: { name: string; input: PlatformInput }) =>
    api.setPlatform(v.name, v.input),
  )
  const [name, setName] = useState(platform?.platform ?? '')
  const [min, setMin] = useState(platform?.minVersion ?? '')
  const [recommended, setRecommended] = useState(platform?.recommendedVersion ?? '')
  const [storeUrl, setStoreUrl] = useState(platform?.storeUrl ?? '')
  const target = platform?.platform ?? name.trim()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!target) return
    save.mutate(
      {
        name: target,
        input: {
          minVersion: orNull(min),
          recommendedVersion: orNull(recommended),
          storeUrl: orNull(storeUrl),
        },
      },
      {
        onSuccess: () => {
          if (!platform) {
            setName('')
            setMin('')
            setRecommended('')
            setStoreUrl('')
          }
        },
      },
    )
  }

  return (
    <form className={styles.form} aria-label={platform?.platform ?? t.add} onSubmit={submit}>
      {save.isError && (
        <Alert tone="danger">{appControlAdminErrorMessage(save.error, labels)}</Alert>
      )}
      {save.isSuccess && platform && <Alert tone="success">{labels.saved}</Alert>}
      <div className={styles.fields}>
        {platform ? (
          <strong className={styles.name}>{platform.platform}</strong>
        ) : (
          <Field label={t.nameLabel}>
            {(control) => (
              <Input
                {...control}
                value={name}
                autoCapitalize="none"
                spellCheck={false}
                onChange={(e) => setName(e.target.value)}
              />
            )}
          </Field>
        )}
        <Field label={t.minVersionLabel}>
          {(control) => (
            <Input
              {...control}
              value={min}
              disabled={!writable}
              onChange={(e) => setMin(e.target.value)}
            />
          )}
        </Field>
        <Field label={t.recommendedVersionLabel}>
          {(control) => (
            <Input
              {...control}
              value={recommended}
              disabled={!writable}
              onChange={(e) => setRecommended(e.target.value)}
            />
          )}
        </Field>
        <Field label={t.storeUrlLabel}>
          {(control) => (
            <Input
              {...control}
              type="url"
              value={storeUrl}
              disabled={!writable}
              onChange={(e) => setStoreUrl(e.target.value)}
            />
          )}
        </Field>
      </div>
      {writable && (
        <div>
          <Button
            type="submit"
            variant={platform ? 'primary' : 'secondary'}
            disabled={!target}
            loading={save.isPending}
            loadingLabel={labels.loading}
            aria-label={platform ? t.saveTitle(platform.platform) : undefined}
          >
            {platform ? labels.save : t.addAction}
          </Button>
        </div>
      )}
    </form>
  )
}

type Props = {
  api: Api
  platforms: AdminPlatform[]
  writable: boolean
  labels: AppControlAdminLabels
}

/** 플랫폼별 최소 · 권장 버전 · 스토어 주소. PUT 은 통째로 바꾸므로 비운 칸은 그 규칙을 없앤다 */
export function PlatformsSection({ api, platforms, writable, labels }: Props) {
  return (
    <SectionCard id="app-control-platforms" title={labels.platforms.title}>
      <div className={styles.form}>
        {platforms.length === 0 && <p className={styles.note}>{labels.platforms.empty}</p>}
        {platforms.map((platform) => (
          <PlatformForm
            // 저장 뒤 서버 값으로 다시 시작하도록 갱신 시각까지 키에 넣는다
            key={`${platform.platform}@${platform.updatedAt}`}
            api={api}
            platform={platform}
            writable={writable}
            labels={labels}
          />
        ))}
        {writable && <PlatformForm api={api} writable labels={labels} />}
      </div>
    </SectionCard>
  )
}
