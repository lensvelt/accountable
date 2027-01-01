import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, test } from 'vitest'
import type { Deal } from '../../../api/types'
import { today } from '../../../lib/format'
import { contact, deal, fakeServer, organization, show } from '../../../test-utils'
import { DealForm } from './DealForm'

function open(props: { deal?: Deal; start?: Partial<Deal> }) {
  const calls = fakeServer(({ method, address }) => {
    if (method !== 'GET') return { body: deal() }
    return { body: address === '/contacts' ? [contact()] : [organization()] }
  })
  show(<DealForm {...props} onClose={() => {}} />)
  return async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Save deal' }))
    await waitFor(() => expect(calls.some((call) => call.method !== 'GET')).toBe(true))
    return calls.find((call) => call.method !== 'GET')!.body
  }
}

const probability = () => screen.getByLabelText(/Probability/)
const closeDate = () => screen.getByLabelText(/close date|Date won|Date lost/)
const choose = (stage: string) => userEvent.selectOptions(screen.getByLabelText('Stage'), stage)
const retype = async (box: HTMLElement, text: string) => {
  await userEvent.clear(box)
  if (text) await userEvent.type(box, text)
}

test('a new deal needs only a name, an organization and a value', async () => {
  const save = open({ start: { organization_id: 1 } })
  expect(probability()).toHaveValue('10')
  await userEvent.type(screen.getByLabelText(/^Name/), 'Refit')
  await userEvent.type(screen.getByLabelText(/^Value/), '$48,000')
  expect(await save()).toEqual({
    name: 'Refit',
    organization_id: 1,
    main_contact_id: null,
    stage: 'New',
    value: 48_000,
  })
})

test('starts from a column', () => {
  open({ start: { stage: 'Proposal' } })
  expect(screen.getByLabelText('Stage')).toHaveValue('Proposal')
  expect(probability()).toHaveValue('50')
  expect(closeDate()).toHaveValue('')
})

test('starts from the Won column, closing today', () => {
  open({ start: { stage: 'Won' } })
  expect(probability()).toHaveValue('100')
  expect(closeDate()).toHaveValue(today())
})

test('starts from a contact and their organization', async () => {
  open({ start: { main_contact_id: 1, organization_id: 1 } })
  expect(await screen.findByText('Dana Reyes')).toBeVisible()
  expect(screen.getByText('Northwind Supply')).toBeVisible()
})

test('the figures follow the stage, and only the stage is sent', async () => {
  const save = open({ deal: deal({ probability: 35, close_date: '2026-09-01' }) })
  await choose('Won')
  expect(probability()).toHaveValue('100')
  expect(probability()).toBeDisabled()
  expect(closeDate()).toHaveValue(today())
  expect(await save()).toEqual({ stage: 'Won' })
})

test('going back to the first stage brings its own figures back', async () => {
  open({ deal: deal({ probability: 35, close_date: '2026-09-01' }) })
  await choose('Lost')
  expect(probability()).toHaveValue('0')
  await choose('New')
  expect(probability()).toHaveValue('35')
  expect(closeDate()).toHaveValue('2026-09-01')
})

test('reopening clears the date', async () => {
  open({ deal: deal({ stage: 'Won', probability: 100, close_date: '2026-02-01' }) })
  await choose('Negotiation')
  expect(probability()).toHaveValue('75')
  expect(closeDate()).toHaveValue('')
})

test('figures changed by hand are sent, and a later stage replaces the probability', async () => {
  const save = open({ deal: deal() })
  await retype(probability(), '40')
  await choose('Qualified')
  expect(probability()).toHaveValue('25')
  await retype(probability(), '30')
  await userEvent.type(closeDate(), '2026-09-01')
  expect(await save()).toEqual({ stage: 'Qualified', probability: 30, close_date: '2026-09-01' })
})

test('a date chosen by hand is kept when the stage changes', async () => {
  open({ deal: deal() })
  await userEvent.type(closeDate(), '2026-02-01')
  await choose('Won')
  expect(closeDate()).toHaveValue('2026-02-01')
})

test('editing something else sends only that', async () => {
  const save = open({ deal: deal({ probability: 35 }) })
  await retype(screen.getByLabelText(/^Value/), '2500')
  expect(await save()).toEqual({ value: 2500 })
})

test('a value that isn’t a number goes to the server to be explained', async () => {
  const save = open({ deal: deal() })
  await retype(screen.getByLabelText(/^Value/), 'lots')
  expect(await save()).toEqual({ value: 'lots' })
})

test('a change made elsewhere while the form is open is not undone', async () => {
  const calls = fakeServer(({ method }) => ({ body: method === 'GET' ? [] : deal() }))
  function Page() {
    const [record, setRecord] = useState(deal())
    const won = deal({ stage: 'Won', probability: 100, close_date: '2026-03-01' })
    return (
      <>
        <button onClick={() => setRecord(won)}>Won in another tab</button>
        <DealForm deal={record} onClose={() => {}} />
      </>
    )
  }
  show(<Page />)
  screen.getByText('Won in another tab').click()
  await retype(screen.getByLabelText(/^Name/), 'Better name')
  await userEvent.click(screen.getByRole('button', { name: 'Save deal' }))
  await waitFor(() => expect(calls.some((call) => call.method === 'PATCH')).toBe(true))
  expect(calls.find((call) => call.method === 'PATCH')!.body).toEqual({ name: 'Better name' })
})
