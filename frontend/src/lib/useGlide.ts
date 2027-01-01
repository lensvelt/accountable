import { useEffect, useRef, useState } from 'react'

const DURATION = 1100

/** True when this computer asks for less movement. */
const keepStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Figures that rise from zero when first shown, then glide from old to new when they change. */
export function useGlide(figures: number[]): number[] {
  const [shown, setShown] = useState(() => (keepStill() ? figures : figures.map(() => 0)))
  const latest = useRef(shown)
  const target = figures.join()

  useEffect(() => {
    const to = target.split(',').map(Number)
    const from = latest.current
    const started = performance.now()
    let frame = 0

    const draw = (time: number) => {
      const progress = keepStill() ? 1 : Math.min(1, Math.max(0, (time - started) / DURATION))
      const eased = 1 - (1 - progress) ** 4
      latest.current =
        progress === 1 ? to : to.map((end, index) => from[index] + (end - from[index]) * eased)
      setShown(latest.current)
      if (progress < 1) frame = requestAnimationFrame(draw)
    }
    if (from.join() !== target) frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [target])

  return shown
}
