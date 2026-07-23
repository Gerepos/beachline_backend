import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } })

async function winMatch(cardLocator) {
  await cardLocator.click()
  await page.waitForTimeout(300)
  await page.fill('.result-form input >> nth=0', '21')
  await page.fill('.result-form input >> nth=1', '15')
  await page.click('.result-form button')
  await page.waitForTimeout(400)
  await page.fill('.result-form input >> nth=0', '21')
  await page.fill('.result-form input >> nth=1', '10')
  await page.click('.result-form button')
  await page.waitForTimeout(500)
  await page.click('.panel .close')
  await page.waitForTimeout(300)
}

await page.goto('http://localhost:3000/')
await page.click('text=Neues Turnier')
await page.locator('.card input').first().fill('standings-check')
const rows = page.locator('.team-row')
const count = await rows.count()
for (let i = 0; i < count; i++) {
  const row = rows.nth(i)
  await row.locator('input').nth(0).fill(`P${i + 1}a`)
  await row.locator('input').nth(1).fill(`P${i + 1}b`)
}
await page.click('button[type="submit"]')
await page.waitForTimeout(1500)

// Round 1: 4 matches
for (let i = 0; i < 4; i++) {
  const card = page.locator('.round-column').nth(0).locator('.match-card').nth(i)
  await winMatch(card)
}

// Round 2 (Halbfinale): 2 matches
for (let i = 0; i < 2; i++) {
  const card = page.locator('.round-column').nth(1).locator('.match-card').nth(i)
  await winMatch(card)
}

// Finale: 1 match
const finaleCard = page.locator('.round-column').nth(2).locator('.match-card').nth(0)
await winMatch(finaleCard)

await page.waitForTimeout(500)
await page.click('text=🏆 Endstand')
await page.waitForTimeout(400)
await page.screenshot({ path: 'check-standings.png' })

await browser.close()
