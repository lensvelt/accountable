import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { currentMode, switchMode } from '../lib/mode'
import { IconButton } from './Button'

/** Switches between light and dark mode. Shows the mode it switches to. */
export function ModeToggle() {
  const [mode, setMode] = useState(currentMode)
  const [label, Icon] =
    mode === 'dark' ? ['Switch to light mode', Sun] : ['Switch to dark mode', Moon]
  return (
    <IconButton label={label} onClick={() => setMode(switchMode())}>
      <Icon size={18} aria-hidden />
    </IconButton>
  )
}
