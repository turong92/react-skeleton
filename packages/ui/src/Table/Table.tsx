import type { ReactNode } from 'react'
import styles from './Table.module.css'

export type TableColumn<Row> = {
  key: string
  header: ReactNode
  render: (row: Row) => ReactNode
  /** 숫자 열은 `end` */
  align?: 'start' | 'center' | 'end'
  /** true 면 이 열의 셀이 그 행의 머리글(`<th scope="row">`) */
  rowHeader?: boolean
}

export type TableProps<Row> = {
  /** 표 이름 — `<caption>` 이자 스크롤 영역의 이름 */
  caption: string
  /** 캡션을 눈에만 감춘다(이름은 남는다) — 화면 제목이 이미 표를 말할 때 */
  captionHidden?: boolean
  columns: TableColumn<Row>[]
  rows: readonly Row[]
  rowKey: (row: Row) => string
  /** 행이 없을 때 모든 열에 걸쳐 보이는 내용(예: `<EmptyState />`) */
  empty?: ReactNode
}

/**
 * 단순 표 — 정렬 · 선택 · 가상 스크롤은 없다. 폰 폭에서는 줄마다 카드처럼 쌓이고 칸마다 열 이름(글자인 머리글)이 작게 붙는다.
 * 넘치는 내용은 가로로 스크롤되고, 키보드로도 스크롤할 수 있다. `display` 를 바꿔도 표로 읽히도록 역할을 적어 둔다
 */
export function Table<Row>({
  caption,
  captionHidden,
  columns,
  rows,
  rowKey,
  empty,
}: TableProps<Row>) {
  return (
    <div role="region" tabIndex={0} aria-label={caption} className={styles.scroll}>
      <table role="table" className={styles.table} data-caption-hidden={captionHidden || undefined}>
        <caption className={styles.caption}>{caption}</caption>
        <thead>
          <tr role="row">
            {columns.map((column) => (
              <th key={column.key} role="columnheader" scope="col" data-align={column.align}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && empty !== undefined ? (
            <tr role="row">
              <td role="cell" colSpan={columns.length} className={styles.empty}>
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr role="row" key={rowKey(row)}>
                {columns.map((column) =>
                  column.rowHeader ? (
                    <th key={column.key} role="rowheader" scope="row" data-align={column.align}>
                      {column.render(row)}
                    </th>
                  ) : (
                    <td
                      key={column.key}
                      role="cell"
                      data-align={column.align}
                      data-label={typeof column.header === 'string' ? column.header : undefined}
                    >
                      {column.render(row)}
                    </td>
                  ),
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
