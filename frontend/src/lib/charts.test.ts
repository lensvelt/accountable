import { describe, expect, test } from 'vitest'
import { axisTicks, funnelShape, percentage, smoothPath } from './charts'
import { shortMoney } from './format'

const BOX = { width: 500, top: 30, height: 200 }
const heights = (values: number[]) => funnelShape(values, BOX).map(({ height }) => height)

test.each([
  [178_000, [0, 50_000, 100_000, 150_000, 200_000]],
  [200_000, [0, 50_000, 100_000, 150_000, 200_000]],
  [0, [0, 200, 400, 600, 800, 1000]],
  [1_100_000, [0, 500_000, 1_000_000, 1_500_000]],
])('the axis for %i has round steps', (largest, ticks) => expect(axisTicks(largest)).toEqual(ticks))

test.each([1, 999, 1001, 2400, 7200, 48_750, 999_999_999])(
  'the axis always reaches %i',
  (largest) => {
    const ticks = axisTicks(largest)
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(largest)
    expect(ticks.length).toBeLessThanOrEqual(6)
    // Each label is different, so none of them misleads.
    expect(new Set(ticks.map(shortMoney)).size).toBe(ticks.length)
  },
)

test('shares', () => {
  expect(percentage(90, 215)).toBe(42)
  expect(percentage(0, 10)).toBe(0)
  expect(percentage(0, 0)).toBeNull()
})

describe('the funnel', () => {
  test('heights are in proportion to the worked example', () => {
    const values = [215_000, 197_000, 177_000, 135_000, 90_000]
    expect(heights(values)).toEqual(values.map((value) => expect.closeTo((value / 215_000) * 200)))
  })

  test('each stage begins at the height where the last one ended', () => {
    const stages = funnelShape([100, 80, 30], { width: 300, top: 0, height: 100 })
    expect(stages.map(({ x }) => x)).toEqual([0, 100, 200])
    // The first stage reaches its right edge 10 below the top, and the second starts there.
    expect(stages[0].path).toContain(' 100 10V90')
    expect(stages[1].path).toMatch(/^M100 10H/)
  })

  test('with nothing at all it is a thin line', () => {
    expect(heights([0, 0, 0, 0, 0])).toEqual([2, 2, 2, 2, 2])
  })

  test('with a single deal that has just started', () => {
    expect(heights([5000, 0, 0, 0, 0])).toEqual([200, 2, 2, 2, 2])
  })

  test('with a single deal that was won', () => {
    expect(heights([5000, 5000, 5000, 5000, 5000])).toEqual([200, 200, 200, 200, 200])
  })

  test('never draws an impossible shape', () => {
    for (const { path } of funnelShape([1, 0, 0, 0, 0], BOX)) {
      expect(path).not.toMatch(/NaN|Infinity|undefined/)
    }
  })
})

describe('the smooth line', () => {
  const numbers = (path: string) => path.match(/-?[\d.]+/g)!.map(Number)

  test('passes through every point and never beyond them', () => {
    const points: [number, number][] = [
      [0, 10],
      [9, 40],
      [18, 20],
      [27, 20],
      [36, 5],
    ]
    const [startX, startY, ...rest] = numbers(smoothPath(points))
    expect([startX, startY]).toEqual(points[0])
    points.slice(1).forEach((point, i) => {
      const [, firstPull, , secondPull, x, y] = rest.slice(i * 6, i * 6 + 6)
      expect([x, y]).toEqual(point)
      const ends = [points[i][1], point[1]]
      for (const pull of [firstPull, secondPull]) {
        expect(pull).toBeGreaterThanOrEqual(Math.min(...ends))
        expect(pull).toBeLessThanOrEqual(Math.max(...ends))
      }
    })
  })

  test('stays level when nothing changes', () => {
    expect(
      smoothPath([
        [0, 5],
        [3, 5],
        [6, 5],
      ]),
    ).toBe('M0 5C1 5 2 5 3 5C4 5 5 5 6 5')
  })
})
