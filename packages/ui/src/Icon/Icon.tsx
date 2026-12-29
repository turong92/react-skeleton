import type { ReactNode } from 'react'

const dot = (cx: number, cy: number) => (
  <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.25" fill="currentColor" stroke="none" />
)

/* 16×16 선 그림. 색은 글자색(currentColor)을 따른다 */
const SHAPES = {
  dashboard: (
    <>
      <rect x="2" y="2" width="5" height="5" rx="1" />
      <rect x="9" y="2" width="5" height="5" rx="1" />
      <rect x="2" y="9" width="5" height="5" rx="1" />
      <rect x="9" y="9" width="5" height="5" rx="1" />
    </>
  ),
  users: (
    <>
      <circle cx="6" cy="5.5" r="2.5" />
      <path d="M1.75 13.5c.4-2.2 2.1-3.5 4.25-3.5s3.85 1.3 4.25 3.5M11 3.5a2 2 0 0 1 0 4M12.2 10.2c1.2.4 2.05 1.45 2.3 3.3" />
    </>
  ),
  shield: <path d="M8 2L3 4v4c0 3 2.1 5.1 5 6 2.9-.9 5-3 5-6V4L8 2z" />,
  key: (
    <>
      <circle cx="5.5" cy="8" r="2.75" />
      <path d="M8.25 8H14m-2 0v2m-2-2v1.5" />
    </>
  ),
  inbox: (
    <path d="M2.5 9.5h3l1 1.5h3l1-1.5h3M3.5 3h9l1 6.5V13a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V9.5L3.5 3z" />
  ),
  card: (
    <>
      <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
      <path d="M2 6.5h12" />
    </>
  ),
  bell: (
    <path d="M4.5 6.5a3.5 3.5 0 0 1 7 0c0 2.8 1 3.8 1.5 4.5H3c.5-.7 1.5-1.7 1.5-4.5zM6.7 13a1.5 1.5 0 0 0 2.6 0" />
  ),
  queue: <path d="M3 4h10M3 8h10M3 12h6" />,
  sliders: (
    <>
      <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
      {dot(6, 4.5)}
      {dot(10.5, 8)}
      {dot(5, 11.5)}
    </>
  ),
  menu: <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />,
  more: (
    <>
      {dot(3.5, 8)}
      {dot(8, 8)}
      {dot(12.5, 8)}
    </>
  ),
  search: (
    <>
      <circle cx="7" cy="7" r="4.25" />
      <path d="M10.2 10.2L13.5 13.5" />
    </>
  ),
  copy: (
    <>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.2" />
      <path d="M10.5 5.5V3.7A1.2 1.2 0 0 0 9.3 2.5H3.7A1.2 1.2 0 0 0 2.5 3.7v5.6a1.2 1.2 0 0 0 1.2 1.2h1.8" />
    </>
  ),
  check: <path d="M3.5 8.5l3 3 6-7" />,
  'chevron-down': <path d="M4.5 6.5L8 10l3.5-3.5" />,
  'chevron-left': <path d="M9.5 4.5L6 8l3.5 3.5" />,
  'chevron-right': <path d="M6.5 4.5L10 8l-3.5 3.5" />,
  'external-link': (
    <path d="M7 3.5H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V9M9.5 2.5h4v4M13.5 2.5L8 8" />
  ),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof SHAPES

// eslint-disable-next-line react-refresh/only-export-components -- 이름 목록은 그림 표와 한 곳에 있어야 어긋나지 않는다
export const ICON_NAMES = Object.keys(SHAPES) as IconName[]

export type IconProps = {
  name: IconName
  /** 한 변(px, 기본 16) */
  size?: number
  /** 그림만으로 뜻을 전할 때의 이름. 없으면 장식(`aria-hidden`) */
  label?: string
}

/** 어드민 틀 · 목록에서 쓰는 선 아이콘. 색은 주변 글자색을 따른다 */
export function Icon({ name, size = 16, label }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      data-icon={name}
      style={{ flex: 'none' }}
    >
      {SHAPES[name]}
    </svg>
  )
}
