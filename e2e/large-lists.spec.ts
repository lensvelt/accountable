import { count, expect, startFresh, test } from './fixtures'

startFresh()

// On Windows, the end of a large reply was sometimes lost between the server and the screens,
// which left the page waiting forever. See the proxy settings in frontend/vite.config.ts.
test('a long list always arrives whole', async ({ page, server }) => {
  // Adding the records takes a while on a busy computer. Each reply below has its own short limit.
  test.setTimeout(60_000)

  const notes = 'Long notes. '.repeat(400)
  for (let number = 1; number <= 150; number++) {
    const data = { name: `Large organization ${number}`, notes }
    expect((await server.post('/api/organizations', { data })).status()).toBe(201)
  }
  await page.goto('/organizations')
  await expect(count(page)).toHaveText('174 organizations')

  const lost = await page.evaluate(async () => {
    const { access_token } = JSON.parse(localStorage.getItem('accountable-sign-in')!)
    const headers = { Authorization: `Bearer ${access_token}` }
    let lost = 0
    for (let attempt = 0; attempt < 60; attempt++) {
      const signal = AbortSignal.timeout(1500)
      await fetch('/api/organizations', { signal, headers, cache: 'no-store' })
        .then((reply) => reply.json())
        .catch(() => lost++)
    }
    return lost
  })
  expect(lost).toBe(0)
})

test('Back returns to the same place in a list too long to draw at once', async ({
  page,
  server,
}) => {
  // Adding the records takes a while on a busy computer, as above.
  test.setTimeout(60_000)

  for (let number = 1; number <= 230; number++) {
    await server.post('/api/contacts', { data: { name: `Extra person ${number}` } })
  }
  await page.goto('/contacts')
  await expect(count(page)).toHaveText('290 contacts')
  await page.evaluate(() => window.scrollTo(0, 6000))
  // Whichever row is now in the middle of the window.
  const inMiddle = () =>
    page.evaluate(
      () => document.elementFromPoint(500, 450)?.closest('tr')?.querySelector('a')?.text,
    )
  await expect.poll(inMiddle).toMatch(/^Extra person/)
  const name = (await inMiddle())!
  const row = page.getByRole('link', { name, exact: true })
  const before = await page.evaluate(() => window.scrollY)
  await row.click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  await page.goBack()
  await expect(row).toBeInViewport()
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
})
