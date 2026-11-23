// Captures presentation screenshots from a running dev server.
// Usage: node scripts/screenshots.mjs [baseUrl] [outDir]
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const base = process.argv[2] ?? 'http://localhost:5173'
const out = process.argv[3] ?? 'screenshots'
mkdirSync(out, { recursive: true })

// Uses the locally installed Chrome so no Playwright browser download is needed.
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 })

async function open(lang, theme = 'light') {
  await page.goto(base)
  await page.evaluate(([language, mode]) => { localStorage.clear(); localStorage.setItem('planora.language', language); localStorage.setItem('planora.theme', mode) }, [lang, theme])
  await page.reload()
  await page.locator('.page-heading h1').waitFor()
}
const nav = index => page.locator('nav button').nth(index).click()
const shot = async name => { await page.waitForTimeout(250); await page.screenshot({ path: `${out}/${name}.png` }) }

await open('en')
const pages = ['dashboard', 'projects', 'tasks', 'kanban', 'calendar', 'team', 'reports']
for (const [index, name] of pages.entries()) { await nav(index); await shot(`en-${name}`) }

await nav(2)
await page.locator('.task-table.row').filter({ hasText: 'QA billing flow' }).click()
await shot('en-task-modal')
await page.keyboard.press('Escape')

await nav(1)
await page.getByRole('button', { name: 'New project' }).click()
await page.getByLabel('Project name').fill('Customer portal')
await shot('en-new-project')
await page.keyboard.press('Escape')

await page.keyboard.press('Control+k')
await page.getByRole('textbox', { name: 'Global search' }).fill('design')
await shot('en-search')
await page.keyboard.press('Escape')

await nav(0)
await page.getByRole('button', { name: 'Notifications' }).click()
await shot('en-notifications')
await page.keyboard.press('Escape')

await page.getByLabel('Access').selectOption('viewer')
await nav(2)
await page.locator('.task-table.row').first().click()
await shot('en-viewer')

for (const lang of ['az', 'ru']) {
  await open(lang)
  for (const [index, name] of pages.entries()) { await nav(index); await shot(`${lang}-${name}`) }
}

// Azerbaijani detail shots for the presentation (selectors avoid English labels)
await open('az')
await nav(2)
await page.locator('.task-table.row').filter({ hasText: 'Ödəniş axınının QA testi' }).click()
await shot('az-task-modal')
await page.keyboard.press('Escape')
await nav(1)
await page.locator('.page-heading .btn.primary').click()
await page.locator('.dialog input').first().fill('Müştəri portalı')
await shot('az-new-project')
await page.keyboard.press('Escape')
await page.keyboard.press('Control+k')
await page.locator('.global-search input').fill('dizayn')
await shot('az-search')
await page.locator('.global-search input').fill('')
await page.keyboard.press('Escape')
await nav(0)
await page.locator('.bell').click()
await shot('az-notifications')
await page.keyboard.press('Escape')
await page.locator('.topbar-actions select').nth(1).selectOption('viewer')
await nav(2)
await page.locator('.task-table.row').first().click()
await shot('az-viewer')

await open('az', 'dark')
for (const [index, name] of pages.entries()) { await nav(index); await shot(`az-dark-${name}`) }

await page.setViewportSize({ width: 390, height: 844 })
await open('az')
await shot('az-mobile')
await page.locator('.menu-button').click()
await shot('az-mobile-menu')

await browser.close()
console.log(`Saved screenshots to ${out}`)
