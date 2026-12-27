#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd -P)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory outside the source tree}"
PLAYWRIGHT_DIR="${HOME}/.local/share/omgithub-playwright"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
let chromium
let config
try {
  ;({ chromium } = require('playwright'))
  config = JSON.parse((await import('node:fs')).readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
  if (process.platform === 'linux') process.env.DISPLAY ||= ':' + (await import('node:fs')).readFileSync(join(runtime, 'display'), 'utf8').trim()
} catch (error) {
  console.error('Browser runtime is unavailable:', error.message)
  process.exitCode = 75
}

const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
const origin = (() => { try { return new URL(url).origin } catch { return '' } })()
let browser
let exitCode = process.exitCode || 0
const classifyNavigation = error => {
  const temporary = error?.name === 'TimeoutError' || /ERR_(NETWORK|CONNECTION|TUNNEL|PROXY|NAME_NOT_RESOLVED|INTERNET_DISCONNECTED)|browser.*closed|Target closed/i.test(String(error?.message))
  return Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: temporary ? 75 : 1 })
}
try {
  if (!exitCode && (!origin || !/^https?:$/.test(new URL(url).protocol))) throw new Error('CAPTURE_URL must be an absolute HTTP(S) URL.')
  if (!exitCode) {
    mkdirSync(output, { recursive: true })
    try { browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }) }
    catch (error) { throw Object.assign(error, { exitCode: 75 }) }

    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      let page
      try {
        page = await browser.newPage({ viewport: { width, height } })
        page.setDefaultTimeout(20000)
        const defects = []
        page.on('pageerror', error => defects.push(`JavaScript error: ${error.message}`))
        page.on('response', response => {
          if (response.status() >= 400 && new URL(response.url()).origin === origin) defects.push(`HTTP ${response.status()}: ${response.url()}`)
        })
        let response
        try { response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }) }
        catch (error) { throw classifyNavigation(error) }
        if (!response?.ok()) {
          const status = response?.status()
          throw Object.assign(new Error(`Preview returned HTTP ${status ?? 'no response'}: ${url}`), {
            exitCode: !status || [408, 425, 429, 500, 502, 503, 504].includes(status) ? 75 : 1
          })
        }

        // The canvas and launch control only exist after the app's Three.js module loads.
        try {
          await page.locator('#game-root canvas').waitFor({ state: 'visible', timeout: 25000 })
          await page.locator('#play-button').waitFor({ state: 'visible', timeout: 10000 })
          await page.waitForFunction(() => {
            const canvas = document.querySelector('#game-root canvas')
            const rect = canvas?.getBoundingClientRect()
            return !!canvas && !!rect && rect.width > 0 && rect.height > 0 && canvas.width > 0 && canvas.height > 0
          }, { timeout: 10000 })
        } catch (error) {
          throw Object.assign(new Error(`Rendered app did not become ready at ${url}: ${error.message}`), { exitCode: 1 })
        }

        await page.locator('#play-button').click()
        await page.waitForTimeout(900)
        if (defects.length) throw new Error(`App rendering failed: ${defects.join('; ')}`)
        try { await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 }) }
        catch (error) {
          const infrastructure = error.name === 'TimeoutError' || !browser.isConnected()
          throw Object.assign(error, { exitCode: infrastructure ? 75 : 1 })
        }
        console.log(`Captured ${name}: ${width}x${height} from ${url}`)
      } finally {
        await page?.close().catch(error => { console.error('Could not close capture page:', error.message) })
      }
    }
  }
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  if (browser) {
    try { await browser.close() }
    catch (error) { console.error('Could not close capture browser:', error.message); exitCode ||= 75 }
  }
}
process.exitCode = exitCode
NODE
