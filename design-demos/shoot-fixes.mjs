import { chromium } from 'playwright'

const browser = await chromium.launch()

// form at narrow card width (desktop) to check remove button no longer overflows
let page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto('http://localhost:3000/')
await page.click('text=Neues Turnier')
await page.waitForTimeout(400)
await page.screenshot({ path: 'fix-form-dark.png', fullPage: true })
await page.close()

// mobile landing — viewport only (not fullPage) to verify sticky topbar sits at top
page = await browser.newPage({ viewport: { width: 390, height: 844 } })
await page.goto('http://localhost:3000/')
await page.waitForTimeout(500)
await page.screenshot({ path: 'fix-mobile-top.png' })
// mobile form
await page.click('text=Neues Turnier')
await page.waitForTimeout(400)
await page.screenshot({ path: 'fix-mobile-form.png', fullPage: true })
await page.close()

await browser.close()
