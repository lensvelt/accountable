import { count, expect, startFresh, test } from './fixtures'

startFresh()

// On Windows, the end of a large reply was sometimes lost between the server and the screens,
// which left the page waiting forever. See the proxy settings in frontend/vite.config.ts.
test('a long list always arrives whole', async ({ page }) => {
  // Adding the records takes a while on a busy computer. Each reply below has its own short limit.
  test.setTimeout(60_000)

  const notes = 'Long notes. '.repeat(400)
  for (let number = 1; number <= 150; number++) {
    const data = { name: `Large organization ${number}`, notes }
    expect((await page.request.post('/api/organizations', { data })).status()).toBe(201)
  }
  await page.goto('/organizations')
  await expect(count(page)).toHaveText('174 organizations')

  const lost = await page.evaluate(async () => {
    let lost = 0
    for (let attempt = 0; attempt < 60; attempt++) {
      const signal = AbortSignal.timeout(1500)
      await fetch('/api/organizations', { signal, cache: 'no-store' })
        .then((reply) => reply.json())
        .catch(() => lost++)
    }
    return lost
  })
  expect(lost).toBe(0)
})
