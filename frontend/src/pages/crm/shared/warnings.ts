import type { ContactImpact, DealImpact, OrganizationImpact } from '../../../api/types'
import { formatLongMonth, money, plural } from '../../../lib/format'

// What each delete warning says. A line appears only if there is something to say.

const list = (...parts: (string | false)[]) => parts.filter(Boolean).join(' and ')

export function organizationWarning({ contacts, deals }: OrganizationImpact): string[] {
  const kept = list(contacts > 0 && plural(contacts, 'contact'), deals > 0 && plural(deals, 'deal'))
  return [kept ? `Its ${kept} will be kept, with no organization.` : 'Nothing is linked to it.']
}

const including = (followUps: number) =>
  followUps > 0 ? `, including ${plural(followUps, 'open follow-up')}` : ''

export function contactWarning({ deals, activities, open_follow_ups }: ContactImpact): string[] {
  const lines = []
  if (deals > 0) lines.push(`Their ${plural(deals, 'deal')} will be kept, with no main contact.`)
  if (activities > 0) {
    lines.push(
      `${plural(activities, 'activity', 'activities')} logged on this contact will be deleted${including(open_follow_ups)}.`,
    )
  }
  return lines.length ? lines : ['Nothing is linked to this contact.']
}

export function dealWarning(impact: DealImpact): string[] {
  const { activities, open_follow_ups, stage_changes, won } = impact
  const lines = []
  if (activities > 0) {
    const history = stage_changes > 0 ? ', along with its stage history' : ''
    lines.push(
      `Its ${plural(activities, 'activity', 'activities')} will be deleted${including(open_follow_ups)}${history}.`,
    )
  } else if (stage_changes > 0) {
    lines.push('Its stage history will be deleted.')
  }
  if (won) {
    lines.push(
      `The ${money(won.value)} won in ${formatLongMonth(won.close_date)} will no longer count on the dashboard.`,
    )
  }
  return lines.length ? lines : ['Nothing is logged on it.']
}
