import { Link } from 'react-router'
import { buttonClass } from '../components/Button'
import { Page } from '../components/Page'

export function NotFoundPage({ message = 'There is nothing at this address.' }) {
  return (
    <Page title="Page not found">
      <p className="mb-5 text-muted">{message}</p>
      <Link to="/" className={buttonClass()}>
        Go to the dashboard
      </Link>
    </Page>
  )
}
