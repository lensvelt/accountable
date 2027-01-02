import { SearchBox } from '../pages/crm/search/SearchBox'
import { UserMenu } from './UserMenu'

/** Stays above every page, and above what scrolls under it. */
export function TopBar() {
  return (
    <header className="sticky top-0 z-15 flex h-16 items-center justify-between gap-6 bg-page px-8">
      <SearchBox />
      <UserMenu />
    </header>
  )
}
