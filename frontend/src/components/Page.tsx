import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ModeToggle } from './ModeToggle'

type PageProps = {
  title: string
  /** A line under the title. */
  summary?: ReactNode
  /** The list this page belongs to, with a way back to it. */
  parent?: { to: string; label: string }
  /** The page's main buttons, shown on the right beside the one for light and dark mode. */
  action?: ReactNode
  className?: string
  children?: ReactNode
}

export function Page({ title, summary, parent, action, className, children }: PageProps) {
  return (
    <div className={className}>
      <title>{`${title} - Accountable`}</title>
      <header className="mb-5.5">
        {parent && (
          <Link
            to={parent.to}
            className="-ml-1 mb-1 inline-flex items-center gap-0.5 rounded text-sm font-medium text-link hover:underline"
          >
            <ChevronLeft size={16} aria-hidden />
            {parent.label}
          </Link>
        )}
        <div className="flex items-start justify-between gap-6">
          <h1 className="min-w-0 text-[28px] leading-[1.2] font-semibold tracking-[-0.02em] wrap-anywhere">
            {title}
          </h1>
          {/* As tall as the title's first line. The buttons are taller, and rise above it. */}
          <div className="flex h-[33.6px] shrink-0 items-end">
            <div className="flex items-center gap-2">
              {action}
              <ModeToggle />
            </div>
          </div>
        </div>
        {summary}
      </header>
      {children}
    </div>
  )
}
