import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } })

async function createTournament(code) {
  await page.goto('http://localhost:3000/')
  await page.click('text=Neues Turnier')
  await page.locator('.card input').first().fill(code)
  const rows = page.locator('.team-row')
  const count = await rows.count()
  for (let i = 0; i < count; i++) {
    const row = rows.nth(i)
    await row.locator('input').nth(0).fill(`P${i + 1}a`)
    await row.locator('input').nth(1).fill(`P${i + 1}b`)
  }
  await page.click('button[type="submit"]')
  await page.waitForTimeout(1500)
}

// --- Check 1: win-by-2 rule rejects 21:20 ---
await createTournament('rule-check')
const round1Cards = page.locator('.round-column').first().locator('.match-card')
await round1Cards.nth(0).click()
await page.waitForTimeout(300)
await page.fill('.result-form input >> nth=0', '21')
await page.fill('.result-form input >> nth=1', '20')
await page.click('.result-form button')
await page.waitForTimeout(400)
const errorText = await page.locator('.panel .error').textContent()
console.log('21:20 rejected with:', errorText)
await page.click('.panel .close')

// --- Check 2: points on tiles + round naming ---
await createTournament('points-check')
const round1Label = await page.locator('.round-column').nth(0).locator('h4').textContent()
console.log('round1 label (8 teams -> 4 matches, expect Viertelfinale):', round1Label)

const round1CardsB = page.locator('.round-column').first().locator('.match-card')
await round1CardsB.nth(0).click()
await page.waitForTimeout(300)
await page.fill('.result-form input >> nth=0', '21')
await page.fill('.result-form input >> nth=1', '19')
await page.click('.result-form button')
await page.waitForTimeout(500)
await page.fill('.result-form input >> nth=0', '21')
await page.fill('.result-form input >> nth=1', '15')
await page.click('.result-form button')
await page.waitForTimeout(600)
await page.click('.panel .close')
await page.waitForTimeout(400)

await page.screenshot({ path: 'check-points-rounds.png', fullPage: true })
await browser.close()
