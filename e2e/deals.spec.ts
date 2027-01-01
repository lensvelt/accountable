import { count, daysFromNow, expect, pick, REFUSED, startFresh, test } from './fixtures'

startFresh()

test('add, search, edit and delete, each still there after a refresh', async ({ page }) => {
  await page.goto('/deals')
  await expect(count(page)).toHaveText('70 deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Name').fill('Zinc plating line')
  await pick(page, 'Organization', 'Redwood Furniture')
  await form.getByLabel('Value').fill('$12,500')
  await form.getByRole('button', { name: 'Save deal' }).click()
  await expect(form).toBeHidden()
  await page.reload()
  await expect(count(page)).toHaveText('71 deals')

  await page.getByLabel('Search deals').fill('zinc')
  const row = page.getByRole('row', { name: /Zinc plating line/ })
  for (const text of ['Redwood Furniture', 'New', '$12,500', '10%']) {
    await expect(row).toContainText(text)
  }

  await page.getByRole('button', { name: 'Edit Zinc plating line' }).click()
  await form.getByLabel('Stage').selectOption('Won')
  await expect(form.getByLabel('Probability')).toHaveValue('100')
  await expect(form.getByLabel('Date won')).toHaveValue(daysFromNow(0))
  await form.getByRole('button', { name: 'Save deal' }).click()
  await expect(form).toBeHidden()
  await page.reload()
  await expect(row).toContainText('Won')
  await expect(row).toContainText('100%')

  await page.getByRole('link', { name: 'Zinc plating line' }).click()
  await expect(page.getByText('Moved from New to Won')).toBeVisible()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByRole('alertdialog')).toContainText(/The \$12,500 won in \w+ \d{4}/)
  await page.getByRole('button', { name: 'Delete deal' }).click()
  await expect(page).toHaveURL('/deals')
  await page.reload()
  await expect(count(page)).toHaveText('70 deals')
})

test('stages sort in pipeline order', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Stage' }).click()
  const stages = page.locator('tbody tr td:nth-child(4)')
  await expect(stages.first()).toHaveText('New')
  const order = [...new Set(await stages.allTextContents())]
  expect(order).toEqual(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'])
  await page.getByRole('button', { name: 'Stage' }).click()
  await expect(stages.first()).toHaveText('Lost')
})

test('late deals are labelled in the table and on their page', async ({ page }) => {
  await page.goto('/deals?q=Claims+reporting')
  await expect(page.getByRole('row', { name: /Claims reporting/ })).toContainText('Late')
  await page.getByRole('link', { name: 'Claims reporting' }).click()
  await expect(page.getByText('Late', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByLabel('Expected close date').fill(daysFromNow(0))
  await page.getByRole('button', { name: 'Save deal' }).click()
  await expect(page.getByText('Late', { exact: true })).toHaveCount(0)
})

test('unsaved changes are not lost by accident', async ({ page }) => {
  await page.goto('/deals?q=Headquarters')
  await page.getByRole('button', { name: 'Edit Headquarters refit' }).click()
  const form = page.getByRole('dialog', { name: 'Edit deal' })
  await form.getByLabel('Name').fill('Something else')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await expect(form.getByLabel('Name')).toHaveValue('Something else')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Discard changes' }).click()
  await expect(form).toBeHidden()
  await expect(page.getByRole('link', { name: 'Headquarters refit' })).toBeVisible()
})

test.describe('mistakes', () => {
  test.use({ expectedError: REFUSED })

  test('are explained beside the field', async ({ page }) => {
    await page.goto('/deals')
    await page.getByRole('button', { name: 'Add deal' }).click()
    const form = page.getByRole('dialog')
    await form.getByLabel('Value').fill('lots')
    await page.keyboard.press('Enter')
    await expect(form.getByText("Enter the deal's name.")).toBeVisible()
    await expect(form.getByText('Enter whole dollars, from 0 to 999,999,999.')).toBeVisible()
    await form.getByLabel('Name').fill('Refit')
    await form.getByLabel('Value').fill('10')
    await page.keyboard.press('Enter')
    await expect(form.getByText('Choose an organization.')).toBeVisible()
  })
})
