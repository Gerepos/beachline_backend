import { chromium } from 'playwright'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.goto('http://localhost:3000/')
await page.click('text=Neues Turnier')

await page.locator('.card input').first().fill('style-check')

const rows = page.locator('.team-row')
const count = await rows.count()
for (let i = 0; i < count; i++) {
  const row = rows.nth(i)
  await row.locator('input').nth(0).fill(`P${i + 1}a`)
  await row.locator('input').nth(1).fill(`P${i + 1}b`)
}

await page.click('button[type="submit"]')
await page.waitForTimeout(1500)
await page.screenshot({ path: 'live-bracket.png', fullPage: true })
await browser.close()
