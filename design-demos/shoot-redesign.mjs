import { chromium } from 'playwright'

const files = ['R1-broadcast-dark', 'R2-sunlit-ocean', 'R3-sport-graphic']
const browser = await chromium.launch()
for (const f of files) {
  // desktop
  let page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(`file://${process.cwd()}/${f}.html`)
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${f}-desktop.png` })
  await page.close()
  // mobile
  page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto(`file://${process.cwd()}/${f}.html`)
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${f}-mobile.png`, fullPage: true })
  await page.close()
}
await browser.close()
