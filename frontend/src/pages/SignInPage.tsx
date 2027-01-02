import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '../components/Button'
import { Field } from '../components/Field'
import { signIn } from '../lib/signIn'

const ENDED = 'You have been signed out. Sign in again to carry on.'

/** All there is to see until someone signs in. `ended` says that their sign-in stopped by itself. */
export function SignInPage({ ended = false }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [problem, setProblem] = useState<string | null>(ended ? ENDED : null)
  const [isSigningIn, setSigningIn] = useState(false)
  const emailBox = useRef<HTMLInputElement>(null)
  const passwordBox = useRef<HTMLInputElement>(null)

  useEffect(() => emailBox.current?.focus(), [])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSigningIn) return
    const missing = {
      ...(!email.trim() && { email: 'Enter your email.' }),
      ...(!password && { password: 'Enter your password.' }),
    }
    setErrors(missing)
    setProblem(null)
    if (missing.email) return emailBox.current?.focus()
    if (missing.password) return passwordBox.current?.focus()

    setSigningIn(true)
    setProblem(await signIn(email, password))
    setSigningIn(false)
  }

  return (
    <main className="grid min-h-screen place-items-center px-8 py-8">
      <title>Sign in - Accountable</title>
      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        className="w-96 space-y-4 rounded-panel bg-panel px-8 pt-7 pb-8 shadow-panel"
      >
        <h1 className="pb-1 text-[28px] leading-[1.2] font-semibold tracking-[-0.02em]">
          Accountable
        </h1>
        {problem && (
          <p role="alert" className="font-medium text-error">
            {problem}
          </p>
        )}
        <Field label="Email" error={errors.email}>
          {(attributes) => (
            <input
              {...attributes}
              ref={emailBox}
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          )}
        </Field>
        <Field label="Password" error={errors.password}>
          {(attributes) => (
            <input
              {...attributes}
              ref={passwordBox}
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </Field>
        <Button type="submit" disabled={isSigningIn} className="w-full">
          Sign in
        </Button>
      </form>
    </main>
  )
}
