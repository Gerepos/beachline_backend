import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } })

await page.goto('http://localhost:3000/')
await page.click('text=Neues Turnier')
await page.locator('.card input').first().fill('feature-check')
await page.selectOption('select', 'groups_ko')

const rows = page.locator('.team-row')
const count = await rows.count()
for (let i = 0; i < count; i++) {
  const row = rows.nth(i)
  // only fill player1 (single-name team), leave player2 empty
  await row.locator('input').nth(0).fill(`Solo${i + 1}`)
}
await page.click('button[type="submit"]')
await page.waitForTimeout(1500)
await page.screenshot({ path: 'feature-check-1-solo-names.png', fullPage: true })

// click first group match to confirm it's clickable now
const firstGroupMatch = page.locator('.group-matches .match-card').first()
console.log('group match cards found:', await page.locator('.group-matches .match-card').count())
await firstGroupMatch.click()
await page.waitForTimeout(400)
await page.screenshot({ path: 'feature-check-2-group-match-clicked.png' })

await browser.close()
