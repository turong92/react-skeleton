import { describe, expect, it } from 'vitest'
import {
  availableCards,
  dropCard,
  layoutToSave,
  moveCard,
  orderedCards,
  parseLayout,
  toggleHidden,
} from './layout'

describe('layout', () => {
  it('lists the cards that exist in the default order (traffic, pages, geo, others, funnel, app)', () => {
    expect(availableCards(['app', 'geo', 'x', 'traffic'], true)).toEqual([
      'rankings.traffic',
      'rankings.geo',
      'rankings.x',
      'funnel',
      'app',
    ])
    expect(availableCards(['traffic'], false)).toEqual(['rankings.traffic'])
    expect(availableCards(['traffic'], true, true)).toEqual([
      'rankings.traffic',
      'returning',
      'funnel',
    ])
    // 히트맵은 퍼널 뒤 · 앱 통계 앞
    expect(availableCards(['app', 'traffic'], true, false, false, false, true)).toEqual([
      'rankings.traffic',
      'funnel',
      'heatmap',
      'app',
    ])
  })

  it('puts the sign-up flow right after the revenue bridge', () => {
    expect(availableCards(['traffic'], true, false, true, true)).toEqual([
      'waterfall',
      'flow',
      'rankings.traffic',
      'funnel',
    ])
    expect(availableCards(['traffic'], true, false, false, true)[0]).toBe('flow')
  })

  it('puts the revenue bridge first when the overview has one', () => {
    expect(availableCards(['traffic', 'app'], true, false, true)).toEqual([
      'waterfall',
      'rankings.traffic',
      'funnel',
      'app',
    ])
    // 저장된 순서가 있으면 새 카드는 뒤에 붙는다
    expect(
      orderedCards(availableCards(['traffic'], true, false, true), ['rankings.traffic', 'funnel']),
    ).toEqual(['rankings.traffic', 'funnel', 'waterfall'])
  })

  it('keeps the saved order, drops cards that are gone, puts new cards last', () => {
    expect(orderedCards(['a', 'b', 'c'], ['c', 'gone', 'a', 'c'])).toEqual(['c', 'a', 'b'])
  })

  it('moves by one and stops at the ends; a drop puts the card where the target was', () => {
    expect(moveCard(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c'])
    expect(moveCard(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c'])
    expect(dropCard(['a', 'b', 'c'], 'c', 'a')).toEqual(['c', 'a', 'b'])
    expect(dropCard(['a', 'b', 'c'], 'a', 'c')).toEqual(['b', 'c', 'a'])
  })

  it('toggles hidden keys and saves the fixed cards first', () => {
    expect(toggleHidden(['x'], 'y')).toEqual(['x', 'y'])
    expect(toggleHidden(['x', 'y'], 'x')).toEqual(['y'])
    expect(layoutToSave(['funnel'], ['x'])).toEqual({
      hidden: ['x'],
      order: ['tiles', 'chart', 'funnel'],
    })
  })

  it('saves only the card keys the contract names: tiles, chart, funnel, app, returning, waterfall, flow, heatmap, rankings.<group>', () => {
    const available = availableCards(
      ['traffic', 'pages', 'geo', 'sales', 'app'],
      true,
      true,
      true,
      true,
      true,
    )
    const { order } = layoutToSave(orderedCards(available, []), [])
    expect(
      order.every((key) =>
        /^(tiles|chart|funnel|app|returning|waterfall|flow|heatmap|rankings\.[^.]+)$/.test(key),
      ),
    ).toBe(true)
    expect(order).toEqual([
      'tiles',
      'chart',
      'waterfall',
      'flow',
      'rankings.traffic',
      'rankings.pages',
      'rankings.geo',
      'rankings.sales',
      'returning',
      'funnel',
      'heatmap',
      'app',
    ])
  })

  it('reads a stored layout it cannot trust: anything but string lists becomes the default', () => {
    expect(parseLayout('{"hidden":["a",1],"order":"nope"}')).toEqual({ hidden: ['a'], order: [] })
    expect(parseLayout('not json')).toEqual({ hidden: [], order: [] })
    expect(parseLayout(null)).toEqual({ hidden: [], order: [] })
  })
})
