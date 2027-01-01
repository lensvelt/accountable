// The arithmetic behind the dashboard's charts.

export const clamp = (number: number, low: number, high: number) =>
  Math.max(low, Math.min(high, number))

/** Round figures for a money axis, from $0 to just past the largest value, in 5 steps at most. */
export function axisTicks(largest: number): number[] {
  const roughStep = Math.max(largest, 1000) / 5
  const size = 10 ** Math.floor(Math.log10(roughStep))
  const step = size * [1, 2, 5, 10].find((multiple) => size * multiple >= roughStep)!
  const steps = Math.ceil(Math.max(largest, 1000) / step)
  return Array.from({ length: steps + 1 }, (_, index) => index * step)
}

/** A share as a whole percentage, or null when there is nothing to take a share of. */
export const percentage = (part: number, whole: number) =>
  whole === 0 ? null : Math.round((part / whole) * 100)

export type FunnelStage = {
  /** The left edge and the height there, for placing words. */
  x: number
  height: number
  /** The stage's outline, as an SVG path. */
  path: string
}

const CORNER = 14
/** How far across a stage the outline stays level, and how gently it then narrows. */
const LEVEL = 0.36
const EASE = 0.32

/**
 * One continuous outline, narrowing from left to right, cut into a piece for each stage.
 * The first value is drawn at full height and the others in proportion to it.
 */
export function funnelShape(
  values: number[],
  box: { width: number; top: number; height: number },
): FunnelStage[] {
  const width = box.width / values.length
  const middle = box.top + box.height / 2
  const first = Math.max(1, values[0])
  // A stage that nothing reached still shows as a thin line.
  const halves = values.map((value) => Math.max(1, ((value / first) * box.height) / 2))

  return values.map((_, index) => {
    const x = index * width
    const end = x + width
    const bend = x + width * LEVEL
    const ease = width * EASE
    const half = halves[index]
    const next = halves[index + 1] ?? half
    const left = index === 0 ? Math.min(CORNER, half) : 0
    const right = index === values.length - 1 ? Math.min(CORNER, next) : 0
    const path = [
      `M${x + left} ${middle - half}H${bend}`,
      `C${bend + ease} ${middle - half} ${end - ease} ${middle - next} ${end - right} ${middle - next}`,
      right && `Q${end} ${middle - next} ${end} ${middle - next + right}`,
      `V${middle + next - right}`,
      right && `Q${end} ${middle + next} ${end - right} ${middle + next}`,
      `C${end - ease} ${middle + next} ${bend + ease} ${middle + half} ${bend} ${middle + half}`,
      `H${x + left}`,
      left && `Q${x} ${middle + half} ${x} ${middle + half - left}`,
      `V${middle - half + left}`,
      left && `Q${x} ${middle - half} ${x + left} ${middle - half}`,
      'Z',
    ]
    return { x, height: half * 2, path: path.filter(Boolean).join('') }
  })
}

/** A smooth curve through every point, which never goes beyond the points on either side. */
export function smoothPath(points: [x: number, y: number][]): string {
  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]))
  // Level at each peak and dip, and otherwise between the slopes on either side.
  const lean = points.map((_, i) => {
    const before = slopes[i - 1] ?? slopes[i]
    const after = slopes[i] ?? slopes[i - 1]
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  })
  return points.reduce((path, [x, y], i) => {
    if (i === 0) return `M${x} ${y}`
    const [fromX, fromY] = points[i - 1]
    const third = (x - fromX) / 3
    return `${path}C${fromX + third} ${fromY + lean[i - 1] * third} ${x - third} ${y - lean[i] * third} ${x} ${y}`
  }, '')
}
