import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { Outlet, ScrollRestoration, type RouteObject } from 'react-router'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { useSignIn } from './lib/signIn'
import { ContactPage } from './pages/crm/contacts/ContactPage'
import { ContactsPage } from './pages/crm/contacts/ContactsPage'
import { DashboardPage } from './pages/crm/dashboard/DashboardPage'
import { DealPage } from './pages/crm/deals/DealPage'
import { DealsPage } from './pages/crm/deals/DealsPage'
import { OrganizationPage } from './pages/crm/organizations/OrganizationPage'
import { OrganizationsPage } from './pages/crm/organizations/OrganizationsPage'
import { PipelinePage } from './pages/crm/pipeline/PipelinePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { SignInPage } from './pages/SignInPage'

/** Signed out, every address shows the sign-in screen. The address stays, ready for afterwards. */
function SignedInOnly() {
  const signIn = useSignIn()
  if (signIn.state === 'checking') return null
  if (signIn.state === 'out') return <SignInPage ended={signIn.ended} />
  // The key starts afresh for each person, so nobody sees what was loaded for someone else.
  return <Frame key={signIn.email} />
}

function Frame() {
  // Kept here so that signing out throws away every record that was loaded.
  const [queryClient] = useState(
    // A failed request is worth reporting at once.
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  )
  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen min-w-[1240px]">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <TopBar />
          <main className="px-8 pt-3 pb-8">
            <Outlet />
          </main>
        </div>
        <ScrollRestoration />
      </div>
    </QueryClientProvider>
  )
}

export const routes: RouteObject[] = [
  {
    element: <SignedInOnly />,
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
