import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

const css = readFileSync('src/theme.css', 'utf8')

/** The colors set in one block of the theme, by name. */
function colorsIn(start: string): Record<string, string> {
  const from = css.indexOf(start)
  const block = css.slice(from, css.indexOf('\n}', from))
  const found = block.matchAll(/--color-([\w-]+): (#[0-9a-f]{6});/g)
  return Object.fromEntries([...found].map(([, name, value]) => [name, value]))
}

const light = colorsIn('@theme {')
const dark = colorsIn(":root[data-mode='dark'] {")
const darkFloat = { ...light, ...dark, ...colorsIn(":root[data-mode='dark'] .bg-float {") }
const MODES = { light, dark: { ...light, ...dark } }

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))

/** How light a color looks, from 0 to 1, as WCAG defines it. */
function luminance(color: number[]) {
  const [red, green, blue] = color.map((channel) => {
    const part = channel / 255
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(one: number[], other: number[]) {
  const [darker, lighter] = [luminance(one), luminance(other)].sort((a, b) => a - b)
  return (lighter + 0.05) / (darker + 0.05)
}

const mix = (top: number[], under: number[], opacity: number) =>
  top.map((channel, index) => channel * opacity + under[index] * (1 - opacity))

/** Each background, and the text that appears on it. */
const PAIRINGS: Record<string, string[]> = {
  page: ['ink', 'muted', 'link'],
  panel: ['ink', 'muted', 'link', 'error', 'raspberry-deep'],
  float: ['ink', 'muted'],
  choice: ['ink', 'muted'],
  // Other buttons, and the quiet labels and icons that share their color.
  'gray-pale': ['ink', 'muted'],
  'button-hover': ['ink'],
  solid: ['on-solid'],
  danger: ['white'],
  'danger-hover': ['white'],
  negotiation: ['white'],
  lost: ['white'],
  midnight: ['white', 'mist'],
  // The main button, a person's initials, the active menu item, pipeline headings, and figures inside the charts.
  sea: ['midnight'],
  'sea-hover': ['midnight'],
  marigold: ['midnight'],
  coral: ['midnight'],
  // Labels, and the deals won bar that is pointed at.
  'sea-pale': ['sea-deep'],
  'marigold-pale': ['marigold-deep'],
  'coral-pale': ['coral-deep'],
  'cerulean-pale': ['cerulean-deep'],
  'raspberry-pale': ['raspberry-deep'],
  'sea-deep': ['count-pointed'],
}

describe.each(Object.entries(MODES))('in %s mode', (_, colors) => {
  const color = (name: string) => {
    expect(colors, name).toHaveProperty(name)
    return channels(colors[name])
  }

  test.each(
    Object.entries(PAIRINGS).flatMap(([behind, texts]) => texts.map((text) => [text, behind])),
  )('%s is readable on %s', (text, behind) => {
    expect(contrast(color(text), color(behind))).toBeGreaterThanOrEqual(4.5)
  })

  test("the count is readable on the current month's fainter bar", () => {
    const bar = mix(color('sea'), color('page'), 0.45)
    expect(contrast(color('count-current'), bar)).toBeGreaterThanOrEqual(4.5)
  })

  test('text is readable on a shaded row', () => {
    const row = mix(color('page'), color('panel'), 0.6)
    for (const text of ['ink', 'muted', 'link', 'raspberry-deep']) {
      expect(contrast(color(text), row)).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('the focus ring and input outlines stand out from what is around them', () => {
    for (const behind of ['page', 'panel', 'float', 'choice']) {
      expect(contrast(color('link'), color(behind))).toBeGreaterThanOrEqual(3)
    }
    for (const behind of ['page', 'panel']) {
      expect(contrast(color('outline'), color(behind))).toBeGreaterThanOrEqual(3)
    }
  })
})

// Shadows hardly show in dark mode, so surfaces are told apart by color alone.
test.each([
  ['panel', 'page'],
  ['float', 'panel'],
  ['gray-pale', 'panel'],
  ['choice', 'float'],
  ['button-hover', 'gray-pale'],
  ['sea-pale', 'panel'],
  ['marigold-pale', 'panel'],
  ['coral-pale', 'panel'],
  ['cerulean-pale', 'panel'],
  ['raspberry-pale', 'panel'],
])('in dark mode, %s stands out from %s', (surface, under) => {
  const colors = MODES.dark
  expect(contrast(channels(colors[surface]), channels(colors[under]))).toBeGreaterThan(1.15)
})

test.each(['gray-pale', 'raspberry-pale'])(
  'in dark mode, %s stands out from a card being dragged',
  (surface) => {
    const [shape, card] = [surface, 'float'].map((name) => channels(darkFloat[name]))
    expect(contrast(shape, card)).toBeGreaterThan(1.15)
  },
)

test('in dark mode, the Late label is readable on a card being dragged', () => {
  const [text, label] = ['raspberry-deep', 'raspberry-pale'].map((name) =>
    channels(darkFloat[name]),
  )
  expect(contrast(text, label)).toBeGreaterThanOrEqual(4.5)
})

test('dark mode only changes colors that light mode has', () => {
  expect(Object.keys(light)).toEqual(expect.arrayContaining(Object.keys(dark)))
  expect(Object.keys(dark).length).toBeGreaterThan(0)
})
