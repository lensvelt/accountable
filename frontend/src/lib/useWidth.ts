import { useLayoutEffect, useRef, useState } from 'react'

/** The width of an element, kept up to date as the window changes. */
export function useWidth<Kind extends HTMLElement>() {
  const ref = useRef<Kind>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const element = ref.current!
    const measure = () => setWidth(element.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}
