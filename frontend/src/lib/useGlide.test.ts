import { act, renderHook } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { useGlide } from './useGlide'

let lessMotion = false

beforeEach(() => {
  lessMotion = false
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({ matches: lessMotion }))
})

const pass = (milliseconds: number) => act(() => vi.advanceTimersByTime(milliseconds))
const glide = (figures: number[]) =>
  renderHook(({ figures }) => useGlide(figures), { initialProps: { figures } })

test('figures rise from zero and settle on the exact values within about a second', () => {
  const { result } = glide([100, 40.5])
  expect(result.current).toEqual([0, 0])
  pass(200)
  const [early] = result.current
  expect(early).toBeGreaterThan(0)
  expect(early).toBeLessThan(100)
  pass(200)
  expect(result.current[0]).toBeGreaterThan(early)
  expect(result.current[0]).toBeLessThan(100)
  pass(1000)
  expect(result.current).toEqual([100, 40.5])
})

test('a change glides on from whatever is showing, up or down', () => {
  const { result, rerender } = glide([100])
  pass(1500)
  rerender({ figures: [50] })
  expect(result.current).toEqual([100])
  pass(200)
  const [partWay] = result.current
  expect(partWay).toBeGreaterThan(50)
  expect(partWay).toBeLessThan(100)

  rerender({ figures: [200] })
  expect(result.current).toEqual([partWay])
  pass(50)
  expect(result.current[0]).toBeGreaterThan(partWay)
  pass(1500)
  expect(result.current).toEqual([200])
})

test('nothing moves for people who ask for reduced motion', () => {
  lessMotion = true
  const { result, rerender } = glide([100])
  expect(result.current).toEqual([100])
  rerender({ figures: [50] })
  pass(20)
  expect(result.current).toEqual([50])
})
