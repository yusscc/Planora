import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('planora.auth', JSON.stringify({ userId: 'usr_yusif', email: 'yusif@planora.az' })) })
  await page.reload()
})

test('creates and persists a task through the product workflow', async ({ page }) => {
  await page.getByRole('button', { name: /^Tasks/ }).click()
  await page.getByRole('button', { name: 'Add task' }).click()
  const panel = page.getByRole('dialog')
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
  await expect(page.getByRole('heading', { name: /Good (morning|afternoon|evening), Yusif/ })).toBeVisible()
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
  await page.getByRole('button', { name: /QA billing flow.*Task$/ }).click()
  await expect(page.getByText('Task details')).toBeVisible()
})

test('report export downloads a CSV file', async ({ page }) => {
  await page.getByRole('button', { name: 'Reports' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export CSV' }).click()
  expect((await download).suggestedFilename()).toBe('planora-task-report.csv')
})

test('dark theme has no serious accessibility violations and survives reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await page.getByRole('button', { name: 'Tasks' }).first().click()
  await page.reload()
  await expect(page).toHaveURL(/#tasks$/)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  for (const target of ['Dashboard', 'Kanban']) {
    await page.getByRole('button', { name: target, exact: true }).click()
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    const serious = results.violations.filter(item => ['serious', 'critical'].includes(item.impact ?? '')).map(item => ({ id: item.id, targets: item.nodes.map(node => node.target) }))
    expect(serious, target).toEqual([])
  }
})

test('public pages and account page have no serious accessibility violations in both themes', async ({ page }) => {
  for (const theme of ['light', 'dark']) {
    await page.evaluate(value => localStorage.setItem('planora.theme', value), theme)
    for (const hash of ['account', 'home']) {
      await page.goto(`/#${hash}`)
      await page.reload()
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      const serious = results.violations.filter(item => ['serious', 'critical'].includes(item.impact ?? '')).map(item => ({ id: item.id, targets: item.nodes.map(node => node.target) }))
      expect(serious, `${theme} ${hash}`).toEqual([])
    }
    await page.evaluate(() => localStorage.removeItem('planora.auth'))
    for (const hash of ['login', 'signup']) {
      await page.goto(`/#${hash}`)
      await page.reload()
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      const serious = results.violations.filter(item => ['serious', 'critical'].includes(item.impact ?? '')).map(item => ({ id: item.id, targets: item.nodes.map(node => node.target) }))
      expect(serious, `${theme} ${hash}`).toEqual([])
    }
    await page.evaluate(() => localStorage.setItem('planora.auth', JSON.stringify({ userId: 'usr_yusif', email: 'yusif@planora.az' })))
  }
})

test('signs up, logs out and logs back in', async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('planora.auth'))
  await page.goto('/#signup')
  await page.reload()
  await page.getByLabel('Full name').fill('Test Person')
  await page.getByLabel('Email').fill('person@example.test')
  await page.getByLabel('Password', { exact: true }).fill('long-enough-1')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/#dashboard$/)
  await page.getByRole('button', { name: 'Account: Test Person' }).click()
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/#home$/)
  await page.goto('/#login')
  await page.getByLabel('Email').fill('person@example.test')
  await page.getByLabel('Password', { exact: true }).fill('long-enough-1')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('button', { name: 'Account: Test Person' })).toBeVisible()
})

test('every page fits a phone screen and the task dialog stays accessible there', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  for (const hash of ['dashboard', 'projects', 'tasks', 'kanban', 'calendar', 'team', 'reports', 'account', 'home']) {
    await page.goto(`/#${hash}`)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, hash).toBe(0)
  }
  await page.goto('/#tasks')
  await page.getByText('Build account settings').click()
  await page.getByRole('dialog', { name: 'Task details' }).getByRole('combobox', { name: 'Status', exact: true }).click()
  await expect(page.getByRole('listbox', { name: 'Status' })).toBeFocused()
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  const serious = results.violations.filter(item => ['serious', 'critical'].includes(item.impact ?? '')).map(item => ({ id: item.id, targets: item.nodes.map(node => node.target) }))
  expect(serious).toEqual([])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Task details' })).toBeVisible()
})
