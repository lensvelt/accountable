import { count, expect, firstColumn, NOT_FOUND, REFUSED, startFresh, test } from './fixtures'

startFresh()

test('add, search, edit and delete, each still there after a refresh', async ({ page }) => {
  await page.goto('/organizations')
  await expect(count(page)).toHaveText('24 organizations')

  await page.getByRole('button', { name: 'Add organization' }).click()
  const form = page.getByRole('dialog')
  await expect(form.getByLabel('Name')).toBeFocused()
  await form.getByLabel('Name').fill('Zephyr Tools')
  await form.getByLabel('Website').fill('zephyr.example.com')
  await form.getByLabel('Industry').fill('Manufacturing')
  await form.getByLabel('Notes').fill('Met at the trade show')
  await form.getByRole('button', { name: 'Save organization' }).click()
  await expect(page.getByText('Organization saved', { exact: true })).toBeVisible()
  await page.reload()
  await expect(count(page)).toHaveText('25 organizations')

  await page.getByLabel('Search organizations').fill('ZEPHYR')
  await expect(count(page)).toHaveText('1 of 25 organizations')
  await page.getByRole('button', { name: 'Edit Zephyr Tools' }).click()
  await form.getByLabel('Name').fill('Zephyr Works')
  await page.keyboard.press('Enter')
  await expect(form).toBeHidden()
  await page.reload()
  await page.getByRole('link', { name: 'Zephyr Works' }).click()
  await expect(page.getByRole('link', { name: 'zephyr.example.com' })).toHaveAttribute(
    'href',
    'https://zephyr.example.com',
  )
  await expect(page.getByText('Met at the trade show')).toBeVisible()

  await page.goBack()
  await expect(page.getByLabel('Search organizations')).toHaveValue('ZEPHYR')
  await page.getByRole('button', { name: 'Delete Zephyr Works' }).click()
  const question = page.getByRole('alertdialog', { name: 'Delete Zephyr Works?' })
  await expect(question.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await question.getByRole('button', { name: 'Delete organization' }).click()
  await expect(page.getByText('No organizations match.')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(count(page)).toHaveText('24 organizations')
})

test('sorts by any column, both ways', async ({ page }) => {
  await page.goto('/organizations')
  await expect(firstColumn(page).first()).toHaveText('Ashgrove Manufacturing')
  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(firstColumn(page).first()).toHaveText('Tamar Accounting')
  await page.getByRole('button', { name: 'Open value' }).click()
  await expect(firstColumn(page).first()).toHaveText('Lattice Software')
  await page.reload()
  await expect(firstColumn(page).first()).toHaveText('Lattice Software')
  await page.getByRole('button', { name: 'Open value' }).click()
  await expect(firstColumn(page).first()).not.toHaveText('Lattice Software')
})

test('its page links to its contacts and deals, and adds to them', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('link', { name: 'Halden Freight' }).click()
  await expect(page.getByRole('link', { name: 'Dana Reyes' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Annual support contract' })).toBeVisible()

  await page.getByRole('button', { name: 'Add contact' }).click()
  const form = page.getByRole('dialog')
  await expect(form.getByRole('combobox', { name: 'Organization' })).toHaveText('Halden Freight')
  await form.getByLabel('Name').fill('Noor Aziz')
  await form.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByRole('heading', { name: '4 contacts' })).toBeVisible()

  await page.getByRole('button', { name: 'Add deal' }).click()
  await expect(form.getByRole('combobox', { name: 'Organization' })).toHaveText('Halden Freight')
  await page.keyboard.press('Escape')

  await page.getByRole('link', { name: 'Noor Aziz' }).click()
  await page.getByRole('link', { name: 'Halden Freight' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Halden Freight' })).toBeVisible()
})

test('deleting keeps its contacts and deals, as the warning says', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('link', { name: 'Oakbridge Property' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  const question = page.getByRole('alertdialog')
  await expect(question).toContainText(
    'Its 3 contacts and 2 deals will be kept, with no organization.',
  )
  await question.getByRole('button', { name: 'Delete organization' }).click()
  await expect(page).toHaveURL('/organizations')
  await expect(count(page)).toHaveText('23 organizations')

  await page.goto('/contacts?q=Simone')
  await expect(page.getByRole('link', { name: 'Simone Adler' })).toBeVisible()
  await expect(page.getByText('Oakbridge Property')).toHaveCount(0)
})

test.describe('mistakes', () => {
  test.use({ expectedError: REFUSED })

  test('are explained beside the field', async ({ page }) => {
    await page.goto('/organizations')
    await page.getByRole('button', { name: 'Add organization' }).click()
    const form = page.getByRole('dialog')
    await form.getByLabel('Website').fill('javascript:alert(1)')
    await page.keyboard.press('Enter')
    await expect(form.getByText("Enter the organization's name.")).toBeVisible()
    await expect(form.getByText('Enter a web address, such as www.example.com.')).toBeVisible()
    await expect(form.getByLabel('Website')).toHaveValue('javascript:alert(1)')
  })
})

test.describe('an old link', () => {
  test.use({ expectedError: NOT_FOUND })

  test('says the record is gone', async ({ page }) => {
    await page.goto('/organizations/999999')
    await expect(page.getByText('This organization no longer exists.')).toBeVisible()
    await page.getByRole('link', { name: 'Go to the dashboard' }).click()
    await expect(page).toHaveURL('/')
  })
})
