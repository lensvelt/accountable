import { useState, type ReactNode } from 'react'
import { useDashboard } from '../../../api/dashboard'
import type { Dashboard } from '../../../api/types'
import { Loaded } from '../../../components/Loaded'
import { Page } from '../../../components/Page'
import { Panel } from '../../../components/Panel'
import { formatDate, money, plural } from '../../../lib/format'
import { DealsWonChart } from './DealsWonChart'
import { FollowUps } from './FollowUps'
import { Funnel } from './Funnel'
import { Headlines } from './Headlines'
import type { PickedMonth } from './months'
import { OpenPipeline } from './OpenPipeline'
import { RecentActivity } from './RecentActivity'
import { RevenueChart } from './RevenueChart'

export function DashboardPage() {
  const dashboard = useDashboard()
  const { data } = dashboard
  return (
    <Page
      title="Dashboard"
      summary={
        <p
          className="min-h-[1.3em] font-serif text-[23px] leading-[1.3] text-muted"
          data-testid="summary"
        >
          {data && summary(data)}
        </p>
      }
      action={data && <span className="num text-muted">{formatDate(data.today)}</span>}
    >
      <Loaded query={dashboard}>{(data) => <Figures data={data} />}</Loaded>
    </Page>
  )
}

/** Such as "3 follow-ups are overdue and no deals are late." */
function summary({ overdue_follow_ups, late_deals }: Dashboard): string {
  if (overdue_follow_ups === 0 && late_deals === 0)
    return 'No overdue follow-ups and no late deals.'
  const followUps = countAndVerb(overdue_follow_ups, 'follow-up')
  const text = `${followUps} overdue and ${countAndVerb(late_deals, 'deal')} late.`
  return text[0].toUpperCase() + text.slice(1)
}

const countAndVerb = (count: number, noun: string) =>
  `${count === 0 ? `no ${noun}s` : plural(count, noun)} ${count === 1 ? 'is' : 'are'}`

function Figures({ data }: { data: Dashboard }) {
  const { months, today } = data
  const [picked, setPicked] = useState<PickedMonth>(null)
  const revenue = months.reduce((sum, month) => sum + month.revenue, 0)
  const dealsWon = months.reduce((sum, month) => sum + month.deals, 0)
  const monthChart = { months, picked, onPick: setPicked }

  return (
    <>
      <Headlines data={data} />
      <div className="grid grid-cols-[minmax(0,1fr)_372px] gap-4">
        <div className="grid grid-cols-2 content-start gap-4">
          <Panel
            title="Revenue won by month"
            className="col-span-2"
            action={<Total figure={money(revenue)}>in 12 months</Total>}
          >
            <RevenueChart {...monthChart} />
          </Panel>
          <Panel
            title="Deals won by month"
            action={<Total figure={dealsWon.toLocaleString('en-US')}>in total</Total>}
          >
            <DealsWonChart {...monthChart} />
          </Panel>
          <Panel title="Open pipeline" action={<Note>Solid part is expected</Note>}>
            <OpenPipeline stages={data.open_stages} />
          </Panel>
          <Panel
            title="Sales funnel"
            className="col-span-2"
            action={
              <Note>
                Value reaching each stage: open deals, and those closed in the last 12 months
              </Note>
            }
          >
            <Funnel stages={data.funnel} dealsWon={dealsWon} />
          </Panel>
        </div>
        {/* As tall as the charts and no taller, so its lists scroll instead. */}
        <div className="flex h-0 min-h-full flex-col gap-4">
          <FollowUps entries={data.follow_ups} today={today} />
          <RecentActivity entries={data.recent} today={today} />
        </div>
      </div>
    </>
  )
}

const Total = ({ figure, children }: { figure: string; children: ReactNode }) => (
  <span className="text-sm whitespace-nowrap text-muted">
    <b className="num font-semibold text-midnight">{figure}</b> {children}
  </span>
)

const Note = ({ children }: { children: ReactNode }) => (
  <span className="text-[13px] whitespace-nowrap text-muted">{children}</span>
)
