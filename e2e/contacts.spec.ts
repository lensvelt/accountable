import { count, expect, firstColumn, pick, startFresh, test } from './fixtures'

startFresh()

test('add, search, edit and delete, each still there after a refresh', async ({ page }) => {
  await page.goto('/contacts')
  await expect(count(page)).toHaveText('60 contacts')
  await page.getByRole('button', { name: 'Add contact' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Name').fill('Zara Quinn')
  await pick(page, 'Organization', 'Solway Energy')
  await form.getByLabel('Job title').fill('Buyer')
  await form.getByLabel('Email').fill('zara@solway.example.com')
  await form.getByRole('button', { name: 'Save contact' }).click()
  await expect(form).toBeHidden()
  await page.reload()
  await expect(count(page)).toHaveText('61 contacts')

  await page.getByLabel('Search contacts').fill('zara@')
  const row = page.getByRole('row', { name: /Zara Quinn/ })
  await expect(row).toContainText('Solway Energy')
  await expect(row).toContainText('Lead')
  await page.getByRole('button', { name: 'Edit Zara Quinn' }).click()
  await form.getByLabel('Status').selectOption('Customer')
  await form.getByRole('button', { name: 'Save contact' }).click()
  await expect(form).toBeHidden()
  await page.reload()
  await expect(row).toContainText('Customer')

  await page.getByRole('button', { name: 'Delete Zara Quinn' }).click()
  await page.getByRole('button', { name: 'Delete contact' }).click()
  await expect(page.getByText('No contacts match.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('No contacts match.')).toBeVisible()
})

test('the status filter works with the search, and Back returns to both', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByText('Lead', { exact: true }).first().click()
  await expect(count(page)).toHaveText(/^\d+ of 60 contacts$/)
  const statuses = page.locator('tbody tr td:nth-child(6)')
  expect(new Set(await statuses.allTextContents())).toEqual(new Set(['Lead']))

  await page.getByLabel('Search contacts').fill('halden')
  await expect(page.getByText('No contacts match.')).toBeVisible()
  await page.getByLabel('Search contacts').fill('beacon')
  await expect(firstColumn(page)).toHaveText(['Laura Finch'])
  await page.getByRole('link', { name: 'Laura Finch' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Laura Finch' })).toBeVisible()
  await page.goBack()
  await expect(firstColumn(page)).toHaveText(['Laura Finch'])
  await expect(page.getByLabel('Search contacts')).toHaveValue('beacon')
  await expect(page.getByRole('radio', { name: 'Lead' })).toBeChecked()

  await page.getByRole('link', { name: 'Contacts' }).click()
  await expect(count(page)).toHaveText('60 contacts')
  await expect(page.getByLabel('Search contacts')).toHaveValue('')

  await page.goBack()
  await expect(firstColumn(page)).toHaveText(['Laura Finch'])
  await expect(page.getByLabel('Search contacts')).toHaveValue('beacon')
})

test('sorts, with blanks last both ways', async ({ page }) => {
  await page.goto('/contacts')
  const phones = page.locator('tbody tr td:nth-child(5)')
  for (let click = 0; click < 2; click++) {
    await page.getByRole('button', { name: 'Phone' }).click()
    await expect(phones.first()).not.toHaveText('')
    await expect(phones.last()).toHaveText('')
  }
})

test('a deal added from their page starts with them and their organization', async ({ page }) => {
  await page.goto('/contacts?q=Mina')
  await page.getByRole('link', { name: 'Mina Park' }).click()
  await page.getByRole('button', { name: 'Add deal' }).click()
  const form = page.getByRole('dialog')
  await expect(form.getByRole('combobox', { name: 'Organization' })).toHaveText('Lattice Software')
  await expect(form.getByRole('combobox', { name: 'Main contact' })).toHaveText('Mina Park')
  await form.getByLabel('Name').fill('Desk sensors')
  await form.getByLabel('Value').fill('5000')
  await page.keyboard.press('Enter')
  await page.getByRole('link', { name: 'Desk sensors' }).click()
  await expect(page.getByRole('link', { name: 'Mina Park' })).toBeVisible()
  await page.getByRole('link', { name: 'Lattice Software' }).click()
  await expect(page.getByRole('link', { name: 'Desk sensors' })).toBeVisible()
})

test('deleting keeps their deals', async ({ page }) => {
  await page.goto('/contacts?q=Tom+Haldane')
  await page.getByRole('link', { name: 'Tom Haldane' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByRole('alertdialog')).toContainText(
    'Their 2 deals will be kept, with no main contact.',
  )
  await page.getByRole('button', { name: 'Delete contact' }).click()
  await expect(page).toHaveURL('/contacts')
  await page.goto('/deals?q=Production+line')
  const row = page.getByRole('row', { name: /Production line sensors/ })
  await expect(row).toBeVisible()
  await expect(row).not.toContainText('Tom Haldane')
})
