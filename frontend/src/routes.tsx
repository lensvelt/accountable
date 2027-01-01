import { Outlet, ScrollRestoration, type RouteObject } from 'react-router'
import { Sidebar } from './components/Sidebar'
import { ContactPage } from './pages/crm/contacts/ContactPage'
import { ContactsPage } from './pages/crm/contacts/ContactsPage'
import { DashboardPage } from './pages/crm/dashboard/DashboardPage'
import { DealPage } from './pages/crm/deals/DealPage'
import { DealsPage } from './pages/crm/deals/DealsPage'
import { OrganizationPage } from './pages/crm/organizations/OrganizationPage'
import { OrganizationsPage } from './pages/crm/organizations/OrganizationsPage'
import { PipelinePage } from './pages/crm/pipeline/PipelinePage'
import { NotFoundPage } from './pages/NotFoundPage'

function Frame() {
  return (
    <div className="flex min-h-screen min-w-[1240px]">
      <Sidebar />
      <main className="min-w-0 flex-1 px-8 pt-7 pb-8">
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  )
}

export const routes: RouteObject[] = [
  {
    element: <Frame />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'organizations', element: <OrganizationsPage /> },
      { path: 'organizations/:id', element: <OrganizationPage /> },
      { path: 'contacts', element: <ContactsPage /> },
      { path: 'contacts/:id', element: <ContactPage /> },
      { path: 'deals', element: <DealsPage /> },
      { path: 'deals/:id', element: <DealPage /> },
      { path: 'pipeline', element: <PipelinePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
