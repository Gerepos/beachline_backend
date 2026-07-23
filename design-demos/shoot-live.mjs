import { chromium } from 'playwright'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto('http://localhost:3000/')
await page.waitForTimeout(1200)
await page.screenshot({ path: 'live-landing.png' })

await page.click('text=Neues Turnier')
await page.waitForTimeout(400)
await page.screenshot({ path: 'live-create-form.png' })

await browser.close()
