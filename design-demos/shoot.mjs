import { chromium } from 'playwright'

const files = ['A-beach-css-art', 'B-toornament-dark', 'C-athletic-editorial']
const browser = await chromium.launch()
for (const f of files) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(`file://${process.cwd()}/${f}.html`)
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${f}.png` })
  await page.close()
}
await browser.close()
