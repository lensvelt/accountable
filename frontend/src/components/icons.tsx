// The menu's own icons, drawn to match the chosen mockup. Every other icon is Lucide's.

import { createLucideIcon } from 'lucide-react'

const path = (d: string): ['path', { d: string; key: string }] => ['path', { d, key: d }]

export const OrganizationsIcon = createLucideIcon('organizations', [
  path('M4 21V4h10v17M14 9h6v12M2 21h20M8 8h2M8 12h2M8 16h2'),
])

export const ContactsIcon = createLucideIcon('contacts', [
  ['circle', { cx: '9', cy: '8', r: '4', key: 'head' }],
  path('M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M19 21a7 7 0 0 0-3-5.7'),
])

export const DealsIcon = createLucideIcon('deals', [path('M3 8h18v12H3zM8 8V4h8v4M3 13h18')])

export const PipelineIcon = createLucideIcon('pipeline', [
  path('M4 4h4v16H4zM10 4h4v9h-4zM16 4h4v13h-4z'),
])
