import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })

await page.goto('http://localhost:3000/')
await page.click('text=Neues Turnier')
await page.locator('.card input').first().fill('bug-repro-2')
await page.locator('.card input').nth(1).fill('A,B,C,D')

const rows = page.locator('.team-row')
const count = await rows.count()
for (let i = 0; i < count; i++) {
  const row = rows.nth(i)
  await row.locator('input').nth(0).fill(`P${i + 1}a`)
  await row.locator('input').nth(1).fill(`P${i + 1}b`)
}
await page.click('button[type="submit"]')
await page.waitForTimeout(1500)
await page.screenshot({ path: 'repro2-1-format-and-court-label.png' })

// win both round-1 matches that feed the FIRST round-2 match
const round1Cards = page.locator('.round-column').first().locator('.match-card')

for (let i = 0; i < 2; i++) {
  await round1Cards.nth(i).click()
  await page.waitForTimeout(300)
  await page.fill('.result-form input >> nth=0', '21')
  await page.fill('.result-form input >> nth=1', '10')
  await page.click('.result-form button')
  await page.waitForTimeout(500)
  await page.fill('.result-form input >> nth=0', '21')
  await page.fill('.result-form input >> nth=1', '10')
  await page.click('.result-form button')
  await page.waitForTimeout(600)
  await page.click('.panel .close')
  await page.waitForTimeout(400)
}

console.log('--- after both round1 wins, live update check (no reload) ---')
await page.screenshot({ path: 'repro2-2-live-after-wins.png', fullPage: true })

await browser.close()
