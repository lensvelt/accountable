import { Check } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { useMe } from '../api/me'
import { chooseTheme, THEMES, useTheme, type Theme } from '../lib/mode'
import { signOut } from '../lib/signIn'

const LABELS: Record<Theme, string> = { light: 'Light', dark: 'Dark', system: 'System' }

const ITEM =
  'flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 -outline-offset-3 data-highlighted:bg-choice'

/** Who is signed in, the theme, and signing out. */
export function UserMenu() {
  const { data: me } = useMe()
  const theme = useTheme()
  // Still there if the name can't be loaded, so that signing out always works.
  const label = me ? `Menu for ${me.name}` : 'Menu'

  return (
    // Not modal, so the page behind can still scroll and doesn't shift sideways.
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        title={label}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-sea text-sm font-semibold text-midnight transition-colors hover:bg-sea-hover"
      >
        <span aria-hidden>{me?.initials}</span>
        <span className="sr-only">{label}</span>
      </DropdownMenu.Trigger>
      {/* Stays inside the top bar, so screen readers can tell where on the page it is. */}
      <DropdownMenu.Content
        align="end"
        sideOffset={6}
        className="z-40 w-64 animate-appear rounded-card bg-float p-1.5 shadow-float"
      >
        {me && (
          <div className="px-2 pt-1.5 pb-3">
            <p className="font-semibold wrap-anywhere">{me.name}</p>
            <p className="text-sm wrap-anywhere text-muted">{me.email}</p>
          </div>
        )}
        <DropdownMenu.Label className="px-2 pb-1 text-xs font-semibold text-muted">
          Theme
        </DropdownMenu.Label>
        <DropdownMenu.RadioGroup
          aria-label="Theme"
          value={theme}
          onValueChange={(value) => chooseTheme(value as Theme)}
        >
          {THEMES.map((each) => (
            <DropdownMenu.RadioItem
              key={each}
              value={each}
              // Keeps the menu open, so the themes can be compared.
              onSelect={(event) => event.preventDefault()}
              className={ITEM}
            >
              {LABELS[each]}
              <DropdownMenu.ItemIndicator>
                <Check size={16} aria-hidden />
              </DropdownMenu.ItemIndicator>
            </DropdownMenu.RadioItem>
          ))}
        </DropdownMenu.RadioGroup>
        <DropdownMenu.Item onSelect={() => void signOut()} className={`mt-2 ${ITEM}`}>
          Sign out
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  )
}
