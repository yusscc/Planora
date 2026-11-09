import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('creates and persists a task through the product workflow', async ({ page }) => {
  await page.getByRole('button', { name: /^Tasks/ }).click()
  await page.getByRole('button', { name: 'Add task' }).click()
  const panel = page.locator('.task-modal')
  await panel.getByLabel('Task name').fill('Prepare release notes')
  await panel.getByLabel('Description').fill('Summarize the collaboration milestone for the release.')
  await panel.getByRole('button', { name: 'Save task' }).click()

  await expect(page.getByText('Prepare release notes')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: /^Tasks/ }).click()
  await expect(page.getByText('Prepare release notes')).toBeVisible()
})

test('moves a Kanban card and keeps its new column', async ({ page }) => {
  await page.getByRole('button', { name: 'Kanban' }).click()
  const card = page.locator('.kanban-card').filter({ hasText: 'Research onboarding patterns' })
  const review = page.locator('.kanban-column').filter({ has: page.getByText('Review', { exact: true }) })
  await card.dragTo(review)

  await expect(review.getByText('Research onboarding patterns')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Kanban' }).click()
  await expect(page.locator('.kanban-column').filter({ has: page.getByText('Review', { exact: true }) }).getByText('Research onboarding patterns')).toBeVisible()
})

test('dashboard has no serious accessibility violations', async ({ page }) => {
  await expect(page.getByRole('heading', { name: /Good morning/ })).toBeVisible()
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  const serious = results.violations.filter(item => ['serious', 'critical'].includes(item.impact ?? '')).map(item => ({ id: item.id, targets: item.nodes.map(node => node.target) }))
  expect(serious).toEqual([])
})

test('core navigation works from the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Dashboard' }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Projects' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible()
})

test('global search opens matching task details', async ({ page }) => {
  await page.keyboard.press('Control+k')
  await page.getByRole('textbox', { name: 'Global search' }).fill('billing')
  await page.getByRole('button', { name: /QA billing flow/ }).click()
  await expect(page.getByText('Task details')).toBeVisible()
})

test('report export downloads a CSV file', async ({ page }) => {
  await page.getByRole('button', { name: 'Reports' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export CSV' }).click()
  expect((await download).suggestedFilename()).toBe('planora-task-report.csv')
})
