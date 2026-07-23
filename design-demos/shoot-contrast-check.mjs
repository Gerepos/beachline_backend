import { chromium } from 'playwright'

const browser = await chromium.launch()
// emulate OS dark mode, same as the user's browser that showed the bug
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
await page.goto('http://localhost:3000/')
await page.waitForTimeout(1200)
await page.click('text=Neues Turnier')
await page.waitForTimeout(400)
await page.screenshot({ path: 'contrast-fixed-dark-os.png' })
await browser.close()
