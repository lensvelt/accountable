import { fileURLToPath } from 'node:url'
import { expect, test } from './fixtures'

const SECTIONS = [
  ['Dashboard', '/'],
  ['Organizations', '/organizations'],
  ['Contacts', '/contacts'],
  ['Deals', '/deals'],
  ['Pipeline', '/pipeline'],
] as const

test('opens on the dashboard, in the brand fonts and colors', async ({ page }) => {
  await page.goto('/')
  const title = page.getByRole('heading', { level: 1, name: 'Dashboard' })
  await expect(title).toBeVisible()
  await expect(title).toHaveCSS('font-family', /^"Instrument Sans Variable"/)
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(240, 244, 245)')
  const active = page.getByRole('link', { name: 'Dashboard' })
  await expect(active).toHaveCSS('background-color', 'rgb(6, 214, 160)')

  const loaded = await page.evaluate(async () => {
    const names = ['Instrument Sans Variable', 'Instrument Serif', 'JetBrains Mono Variable']
    const faces = await Promise.all(names.map((name) => document.fonts.load(`16px "${name}"`)))
    return faces.map((found) => found.length > 0 && found.every((face) => face.status === 'loaded'))
  })
  expect(loaded).toEqual([true, true, true])
})

test('every section opens from the sidebar and survives a refresh', async ({ page }) => {
  await page.goto('/')
  for (const [name, path] of SECTIONS) {
    const link = page.getByRole('navigation').getByRole('link', { name })
    await link.click()
    for (const refresh of [false, true]) {
      if (refresh) await page.reload()
      await expect(page).toHaveURL(path)
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
      await expect(link).toHaveAttribute('aria-current', 'page')
      await expect(page).toHaveTitle(`${name} - Accountable`)
    }
  }
})

test('back and forward move between sections', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Contacts' }).click()
  await page.getByRole('link', { name: 'Pipeline' }).click()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Contacts' })).toBeVisible()
  await page.goForward()
  await expect(page.getByRole('heading', { level: 1, name: 'Pipeline' })).toBeVisible()
})

test('an unknown address shows a way back', async ({ page }) => {
  await page.goto('/nothing-here')
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  await page.getByRole('link', { name: 'Go to the dashboard' }).click()
  await expect(page).toHaveURL('/')
})

test('the screens can reach the server', async ({ server }) => {
  const reply = await server.get('/api/nothing-here')
  expect(reply.status()).toBe(404)
  expect(await reply.json()).toEqual({ message: 'Not Found' })
})

test('the screens hand out only their own code, and only to themselves', async ({ page }) => {
  const project = fileURLToPath(new URL('..', import.meta.url)).replaceAll('\\', '/')
  const ask = (path: string) =>
    page.request.get(path, { headers: { origin: 'http://localhost:3000' } })
  for (const file of ['pyproject.toml', 'backend/seed.py', 'stand-in/people.json']) {
    expect((await ask(`/@fs/${project}${file}`)).status()).toBe(403)
  }
  const own = await ask('/src/main.tsx')
  expect(own.status()).toBe(200)
  expect(own.headers()).not.toHaveProperty('access-control-allow-origin')
})
