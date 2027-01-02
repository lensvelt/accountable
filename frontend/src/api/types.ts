export type Stage = 'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost'
export type Status = 'Lead' | 'Qualified' | 'Customer'
export type ActivityType = 'Note' | 'Call' | 'Email'

/** Who added something and who last changed it. The last is blank until someone does. */
export type History = {
  created_at: string
  created_by_name: string
  updated_at: string
  updated_by_name: string | null
}

export type Organization = History & {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contact_count: number
  open_deal_count: number
  open_value: number
}

export type Contact = History & {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  organization_id: number | null
  organization_name: string | null
  status: Status
}

export type Deal = History & {
  id: number
  name: string
  organization_id: number | null
  organization_name: string | null
  main_contact_id: number | null
  main_contact_name: string | null
  stage: Stage
  value: number
  probability: number
  close_date: string | null
  late: boolean
}

export type OrganizationPage = Organization & { contacts: Contact[]; deals: Deal[] }
export type ContactPage = Contact & { deals: Deal[] }

/** An activity or a change of stage, as shown in timelines and on the dashboard. */
export type Entry = History & {
  id: number
  type: ActivityType | 'stage_change'
  description: string
  happened_at: string
  follow_up_date: string | null
  done: boolean
  contact_id: number | null
  contact_name: string | null
  deal_id: number | null
  deal_name: string | null
  organization_name: string | null
}

export type Totals = { count: number; value: number; expected_cents: number }

export type Card = Pick<
  Deal,
  'id' | 'name' | 'organization_name' | 'stage' | 'value' | 'probability' | 'close_date' | 'late'
>
export type PipelineColumn = Totals & { stage: Stage; deals: Card[] }
export type Pipeline = { columns: PipelineColumn[]; open: Totals }

export type Month = { month: string; revenue: number; deals: number }
export type Dashboard = {
  today: string
  months: Month[]
  open_stages: (Totals & { stage: Stage })[]
  open: Totals
  funnel: { stage: Stage; value: number }[]
  late_deals: number
  overdue_follow_ups: number
  follow_ups: Entry[]
  recent: Entry[]
}

export type OrganizationImpact = { contacts: number; deals: number }
export type ContactImpact = { deals: number; activities: number; open_follow_ups: number }
export type DealImpact = {
  activities: number
  open_follow_ups: number
  stage_changes: number
  won: { value: number; close_date: string } | null
}
