import { readFileSync } from 'node:fs'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { vi } from 'vitest'
import type { Contact, Deal, Entry, History, Organization } from './api/types'
import { ToastProvider } from './components/Toast'

export type Call = { method: string; address: string; body: unknown }
type Reply = { status?: number; body?: unknown } | Promise<{ status?: number; body?: unknown }>

/** Stands in for the server. Returns the list of requests it has been sent. */
export function fakeServer(answer: (call: Call) => Reply) {
  const calls: Call[] = []
  vi.stubGlobal('fetch', async (address: string, options: RequestInit) => {
    const body = options.body ? JSON.parse(options.body as string) : undefined
    const call = { method: options.method!, address: address.replace('/api', ''), body }
    calls.push(call)
    const reply = await answer(call)
    const status = reply.status ?? 200
    return new Response(status === 204 ? null : JSON.stringify(reply.body), { status })
  })
  return calls
}

/** Sets the page's mode as opening it in a browser does, with the script in `index.html`. */
export function openPage() {
  delete document.documentElement.dataset.mode
  delete document.documentElement.dataset.theme
  const [, script] = readFileSync('index.html', 'utf8').match(/<script>(.*?)<\/script>/s)!
  new Function(script)()
}

/** Sets the device to light or dark, as changing its settings does. */
export function setDevice(mode: 'light' | 'dark') {
  const device = window.matchMedia('(prefers-color-scheme: dark)')
  Object.assign(device, { matches: mode === 'dark' })
  device.dispatchEvent(new Event('change'))
}

/** Shows something at an address, with everything the real app puts around it. */
export function show(element: ReactNode, address = '/') {
  const router = createMemoryRouter([{ path: '*', element }], { initialEntries: [address] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const view = render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>,
  )
  return { ...view, router, client }
}

const HISTORY: History = {
  created_at: '2026-03-14T08:00:00Z',
  created_by_name: 'Nina Hart',
  updated_at: '2026-03-14T08:00:00Z',
  updated_by_name: null,
}

export const organization = (fields: Partial<Organization> = {}): Organization => ({
  ...HISTORY,
  id: 1,
  name: 'Northwind Supply',
  website: null,
  industry: null,
  notes: null,
  contact_count: 0,
  open_deal_count: 0,
  open_value: 0,
  ...fields,
})

export const contact = (fields: Partial<Contact> = {}): Contact => ({
  ...HISTORY,
  id: 1,
  name: 'Dana Reyes',
  email: null,
  phone: null,
  job_title: null,
  organization_id: null,
  organization_name: null,
  status: 'Lead',
  ...fields,
})

export const deal = (fields: Partial<Deal> = {}): Deal => ({
  ...HISTORY,
  id: 1,
  name: 'Warehouse refit',
  organization_id: 1,
  organization_name: 'Northwind Supply',
  main_contact_id: null,
  main_contact_name: null,
  stage: 'New',
  value: 1000,
  probability: 10,
  close_date: null,
  late: false,
  ...fields,
})

export const entry = (fields: Partial<Entry> = {}): Entry => ({
  ...HISTORY,
  id: 1,
  type: 'Call',
  description: 'Talked it through',
  happened_at: '2026-03-14T15:00:00Z',
  follow_up_date: null,
  done: false,
  contact_id: 1,
  contact_name: 'Dana Reyes',
  deal_id: null,
  deal_name: null,
  organization_name: null,
  ...fields,
})
