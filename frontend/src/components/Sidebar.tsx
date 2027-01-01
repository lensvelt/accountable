import { LayoutDashboard } from 'lucide-react'
import { NavLink } from 'react-router'
import { ContactsIcon, DealsIcon, OrganizationsIcon, PipelineIcon } from './icons'

const SECTIONS = [
  { to: '/', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/organizations', label: 'Organizations', Icon: OrganizationsIcon },
  { to: '/contacts', label: 'Contacts', Icon: ContactsIcon },
  { to: '/deals', label: 'Deals', Icon: DealsIcon },
  { to: '/pipeline', label: 'Pipeline', Icon: PipelineIcon },
]

export function Sidebar() {
  return (
    <aside className="sticky top-0 h-screen w-52 shrink-0 bg-midnight px-3.5 py-7 text-mist">
      <p className="px-3 pb-7 text-[21px] font-bold tracking-tight text-white">Accountable</p>
      <nav aria-label="Sections">
        <ul className="space-y-1">
          {SECTIONS.map(({ to, label, Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-card px-3 py-2.5 transition-colors focus-visible:outline-white ${
                    isActive
                      ? 'bg-sea font-semibold text-midnight'
                      : 'font-medium hover:bg-mist/10'
                  }`
                }
              >
                <Icon size={18} aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
