import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Table, type TableColumn } from './Table'

type Row = { id: string; name: string; qty: number }
const rows: Row[] = [
  { id: 'a', name: 'Apple', qty: 3 },
  { id: 'b', name: 'Pear', qty: 12 },
]
const columns: TableColumn<Row>[] = [
  { key: 'name', header: 'Name', rowHeader: true, render: (row) => row.name },
  { key: 'qty', header: 'Qty', align: 'end', render: (row) => row.qty },
]

describe('Table', () => {
  it('can hide the caption from the eyes while the table keeps its name', () => {
    const html = renderToStaticMarkup(
      <Table caption="Fruit" captionHidden columns={columns} rows={rows} rowKey={(r) => r.id} />,
    )
    expect(html).toContain('data-caption-hidden="true"')
    expect(html).toMatch(/<caption[^>]*>Fruit<\/caption>/)
    expect(html).toContain('aria-label="Fruit"')
  })

  it('gives each cell its column name so the stacked (phone) layout can label it', () => {
    const html = renderToStaticMarkup(
      <Table caption="Fruit" columns={columns} rows={rows} rowKey={(r) => r.id} />,
    )
    expect(html).toContain('data-label="Qty"')
    // 행 머리글은 카드의 제목이라 칸 이름을 붙이지 않는다
    expect(html).not.toContain('data-label="Name"')
    // display 를 바꿔도 표로 읽히도록 역할을 적는다
    for (const role of ['table', 'row', 'columnheader', 'rowheader', 'cell'])
      expect(html).toContain(`role="${role}"`)
  })

  it('renders a real <table> with a caption, scoped column headers and one row per item', () => {
    const html = renderToStaticMarkup(
      <Table caption="Fruit" columns={columns} rows={rows} rowKey={(row) => row.id} />,
    )
    expect(html).toContain('<caption')
    expect(html).toContain('Fruit')
    expect(html.match(/<th[^>]*scope="col"/g)).toHaveLength(2)
    expect(html.match(/<tbody>[\s\S]*<\/tbody>/)![0].match(/<tr/g)).toHaveLength(2)
    expect(html).toContain('Apple')
    expect(html).toContain('>12<')
  })

  it('a rowHeader column is a <th scope="row">', () => {
    const html = renderToStaticMarkup(
      <Table caption="Fruit" columns={columns} rows={rows} rowKey={(row) => row.id} />,
    )
    expect(html.match(/<th[^>]*scope="row"/g)).toHaveLength(2)
  })

  it('end-aligned columns carry data-align so numbers line up', () => {
    const html = renderToStaticMarkup(
      <Table caption="Fruit" columns={columns} rows={rows} rowKey={(row) => row.id} />,
    )
    expect(html).toContain('data-align="end"')
  })

  it('shows the empty slot across all columns when there are no rows', () => {
    const html = renderToStaticMarkup(
      <Table
        caption="Fruit"
        columns={columns}
        rows={[]}
        rowKey={(row) => row.id}
        empty="Nothing here"
      />,
    )
    expect(html).toContain('Nothing here')
    expect(html).toContain('colSpan="2"')
  })

  it('wraps the table in a focusable, labelled scroll region so keyboard users can scroll it', () => {
    const html = renderToStaticMarkup(
      <Table caption="Fruit" columns={columns} rows={rows} rowKey={(row) => row.id} />,
    )
    expect(html).toMatch(
      /^<div[^>]*role="region"[^>]*tabindex="0"|^<div[^>]*tabindex="0"[^>]*role="region"/,
    )
    expect(html).toMatch(/^<div[^>]*aria-label="Fruit"/)
  })
})
