import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
page.on('console', (msg) => console.log('BROWSER:', msg.text()))

await page.goto('http://localhost:3000/')
await page.click('text=Neues Turnier')
await page.locator('.card input').first().fill('bug-repro')

const rows = page.locator('.team-row')
const count = await rows.count()
for (let i = 0; i < count; i++) {
  const row = rows.nth(i)
  await row.locator('input').nth(0).fill(`P${i + 1}a`)
  await row.locator('input').nth(1).fill(`P${i + 1}b`)
}
await page.click('button[type="submit"]')
await page.waitForTimeout(1500)

console.log('--- bracket loaded ---')
await page.screenshot({ path: 'repro-1-initial.png' })

// win the first round-1 match: click it, submit two sets 21-10
const round1Cards = page.locator('.round-column').first().locator('.match-card')
console.log('round1 match count:', await round1Cards.count())

await round1Cards.nth(0).click()
await page.waitForTimeout(300)
await page.fill('.result-form input >> nth=0', '21')
await page.fill('.result-form input >> nth=1', '10')
await page.click('.result-form button')
await page.waitForTimeout(600)
await page.fill('.result-form input >> nth=0', '21')
await page.fill('.result-form input >> nth=1', '10')
await page.click('.result-form button')
await page.waitForTimeout(800)
await page.screenshot({ path: 'repro-2-after-win-modal.png' })
await page.click('.panel .close')
await page.waitForTimeout(500)

console.log('--- after closing modal, no reload ---')
await page.screenshot({ path: 'repro-3-after-close-noreload.png', fullPage: true })

console.log('--- now reload page to check DB truth ---')
await page.reload()
await page.waitForTimeout(1000)
await page.screenshot({ path: 'repro-4-after-reload.png', fullPage: true })

await browser.close()
