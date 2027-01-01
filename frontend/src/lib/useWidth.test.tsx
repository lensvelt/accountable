import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { useWidth } from './useWidth'

function Measured() {
  const [ref, width] = useWidth<HTMLDivElement>()
  return <div ref={ref}>{width} wide</div>
}

afterEach(() => {
  vi.restoreAllMocks()
})

test('the width is measured at once, and again whenever the element changes size', () => {
  const watching = new Map<Element, () => void>()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private readonly changed: () => void
      constructor(changed: () => void) {
        this.changed = changed
      }
      observe(element: Element) {
        watching.set(element, this.changed)
      }
      disconnect() {
        watching.clear()
      }
    },
  )
  const width = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640)
  const { unmount } = render(<Measured />)
  const element = screen.getByText('640 wide')

  width.mockReturnValue(500)
  act(() => watching.get(element)!())
  expect(element).toHaveTextContent('500 wide')

  unmount()
  expect(watching.size).toBe(0)
})
