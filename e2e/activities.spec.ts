import { daysFromNow, expect, startFresh, test } from './fixtures'

startFresh()

test('logging a call takes three steps', async ({ page }) => {
  await page.goto('/contacts?q=Mina')
  await page.getByRole('link', { name: 'Mina Park' }).click()

  await page.getByText('Call', { exact: true }).first().click()
  await page.getByLabel('What happened').fill('Asked for a price by Friday')
  await page.getByRole('button', { name: 'Save call' }).click()

  const latest = page.getByRole('listitem').filter({ hasText: 'Asked for a price by Friday' })
  await expect(latest).toContainText('Call')
  await expect(page.getByLabel('What happened')).toHaveValue('')
  await page.reload()
  await expect(latest).toBeVisible()
})

test("a deal's call shows on its main contact's page, naming the deal", async ({ page }) => {
  await page.goto('/deals?q=Headquarters')
  await page.getByRole('link', { name: 'Headquarters refit' }).click()
  await page.getByText('Email', { exact: true }).first().click()
  await page.getByLabel('What happened').fill('Sent the lift drawings')
  await page.getByRole('button', { name: 'Save email' }).click()
  await expect(page.getByText('Sent the lift drawings')).toBeVisible()

  await page.getByRole('link', { name: 'Victor Ames' }).click()
  const logged = page.getByRole('listitem').filter({ hasText: 'Sent the lift drawings' })
  await expect(logged.getByRole('link', { name: 'Headquarters refit' })).toBeVisible()
})

test('a date can be typed a key at a time, while the clock moves on', async ({ page }) => {
  const time = new Date()
  time.setHours(12, 0, 0, 0)
  await page.clock.setFixedTime(time)
  await page.goto('/contacts?q=Mina')
  await page.getByRole('link', { name: 'Mina Park' }).click()
  const box = page.getByLabel('When it happened')
  await expect(box).toBeVisible()
  // The order of the day, month and year depends on the computer, so the same keys are also
  // typed into a plain copy of the box. Every part starts with the 0 that used to cause trouble.
  await box.evaluate((element: HTMLInputElement) => {
    const plain = document.createElement('input')
    Object.assign(plain, { id: 'plain', type: 'datetime-local', max: element.max })
    plain.value = element.value
    document.body.append(plain)
  })
  const plain = page.locator('#plain')
  for (const each of [box, plain]) {
    await each.focus()
    for (const key of '05050505') {
      await page.keyboard.press(key, { delay: 30 })
      time.setMinutes(time.getMinutes() + 1)
      await page.clock.setFixedTime(time)
    }
  }
  expect(await plain.inputValue()).toContain('05-05')
  expect(await box.inputValue()).toBe(await plain.inputValue())
})

test('edit, follow up, mark done and delete from the timeline', async ({ page }) => {
  await page.goto('/contacts?q=Theo')
  await page.getByRole('link', { name: 'Theo Laurent' }).click()
  await page.getByLabel('What happened').fill('Wants a tour')
  await page.getByLabel('Follow up on').fill(daysFromNow(-1))
  await page.getByRole('button', { name: 'Save note' }).click()
  const logged = page.getByRole('listitem').filter({ hasText: 'Wants a tour' })
  await expect(logged).toContainText('1 day overdue')

  await logged.getByRole('button', { name: 'Edit note' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Follow up on').fill(daysFromNow(1))
  await form.getByRole('button', { name: 'Save activity' }).click()
  await expect(logged).toContainText('Tomorrow')

  await logged.getByRole('checkbox').click()
  await expect(logged.getByRole('checkbox')).toBeChecked()
  await page.reload()
  await expect(logged.getByRole('checkbox')).toBeChecked()

  await logged.getByRole('button', { name: 'Delete note' }).click()
  const question = page.getByRole('alertdialog', { name: 'Delete this note?' })
  await expect(question).toContainText('Its follow-up will be deleted too.')
  await question.getByRole('button', { name: 'Delete note' }).click()
  await expect(logged).toHaveCount(0)
})

test('a follow-up shows on the dashboard until it is done', async ({ page }) => {
  await page.goto('/contacts?q=Theo')
  await page.getByRole('link', { name: 'Theo Laurent' }).click()
  await page.getByLabel('What happened').fill('Send the brochure')
  await page.getByLabel('Follow up on').fill(daysFromNow(-30))
  await page.getByRole('button', { name: 'Save note' }).click()
  await expect(page.getByText('30 days overdue')).toBeVisible()

  await page.getByRole('link', { name: 'Dashboard', exact: true }).click()
  const followUp = page.getByRole('listitem').filter({ hasText: '30 days overdue' })
  await expect(followUp).toContainText('Send the brochure')
  await followUp.getByRole('button', { name: 'Mark done: Send the brochure' }).click()
  await expect(followUp).toHaveCount(0)

  await page.getByRole('link', { name: 'Theo Laurent' }).first().click()
  const logged = page.getByRole('listitem').filter({ hasText: 'Send the brochure' })
  await expect(logged.getByRole('checkbox')).toBeChecked()
})

test.describe('on a computer set to another time zone', () => {
  test.use({ timezoneId: 'America/Los_Angeles' })

  test('a call is typed and shown in South African time', async ({ page, server }) => {
    await page.goto('/contacts?q=Theo')
    await page.getByRole('link', { name: 'Theo Laurent' }).click()
    await expect(page.getByLabel('When it happened')).toHaveAttribute(
      'max',
      `${daysFromNow(0)}T23:59`,
    )
    await page.getByText('Call', { exact: true }).first().click()
    await page.getByLabel('What happened').fill('Rang from the airport')
    await page.getByLabel('When it happened').fill('2026-03-15T00:30')
    await page.getByRole('button', { name: 'Save call' }).click()

    const logged = page.getByRole('listitem').filter({ hasText: 'Rang from the airport' })
    await expect(logged).toContainText('Mar 15, 2026, 12:30 AM')
    const contacts = await (await server.get('/api/contacts')).json()
    const { id } = contacts.find(({ name }: { name: string }) => name === 'Theo Laurent')
    const timeline = await (await server.get(`/api/contacts/${id}/timeline`)).json()
    const saved = timeline.find(
      ({ description }: { description: string }) => description === 'Rang from the airport',
    )
    expect(new Date(saved.happened_at).toISOString()).toBe('2026-03-14T22:30:00.000Z')
  })
})
