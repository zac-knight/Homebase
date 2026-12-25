import { openCards } from './open'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { type Page, expect, test } from '@playwright/test'

// Refreshes the README pictures from the demo library, so nothing private can end up in them.
// It does nothing unless HOMEBASE_SHOTS names a folder:
//   cd extension && npm run build && HOMEBASE_SHOTS=../docs/assets/screenshots npm run e2e -- screenshots --workers=1
// The chat pictures are real answers, so Ollama must be running with qwen3:8b and nomic-embed-text.
// The animated demo needs img2webp (`brew install webp`).
const out = process.env.HOMEBASE_SHOTS
const library: { title: string }[] = JSON.parse(readFileSync(join(import.meta.dirname, '../../sample-data/bookmarks.json'), 'utf8'))
const idOf = (title: string) => `d${library.findIndex((b) => b.title === title)}`
const FAVOURITES = ['Excalidraw', 'Hacker News', 'TypeScript Handbook', 'PostgreSQL documentation: Indexes', 'The Illustrated Transformer']

/** The README's main look: Smooth Elegance, dark, with a blue accent and flowing ribbons. */
const PRIMARY = { theme: 'dark', palette: 'smooth', accent: '#1d5fbf', background: 'live', font: 'modern', cardStyle: 'glass', radius: 'rounded' }

/** Seeds what the page keeps in localStorage in demo mode, before it loads. */
async function seed(page: Page, settings: Record<string, unknown> = PRIMARY) {
  await page.clock.setFixedTime(new Date('2026-12-15T19:00:00'))
  await page.addInitScript(
    ({ favourites, settings }) => {
      localStorage.setItem('homebase:favourites', JSON.stringify(favourites))
      // The weather chip would make a request and name a place, so it stays off.
      localStorage.setItem('homebase:settings', JSON.stringify({ ...settings, weather: false }))
      // What a return visit remembers, so the opening animation is this theme's, not the default's.
      localStorage.setItem('homebase:appearance', JSON.stringify(settings))
    },
    { favourites: FAVOURITES.map(idOf), settings },
  )
}

/** Loads a page and waits for the theme's opening animation to clear. */
async function open(page: Page, hash = '') {
  await page.goto(`/newtab.html${hash}`)
  await page.waitForTimeout(3200)
}

async function ask(page: Page, question: string) {
  await page.getByLabel('Ask about your bookmarks').fill(question)
  await page.keyboard.press('Enter')
  const stop = page.getByRole('button', { name: 'Stop', exact: true })
  await stop.waitFor({ timeout: 5000 }).catch(() => {})
  await stop.waitFor({ state: 'hidden', timeout: 150_000 })
  await expect(page.getByRole('alert')).toHaveCount(0)
}

// The demo is captured frame by frame: Playwright's own video is recorded at 1x and a low bitrate,
// which turns small text and the fine lines of the background to mush.
const DEMO = { width: 1280, height: 800 }
const SCALE = 1.5 // 1920 x 1200 pixels
const FPS = 12

/** Captures the page until stopped, then gives back one picture for each tick of a steady clock. */
async function record(page: Page) {
  const session = await page.context().newCDPSession(page)
  const shots: { at: number; png: string }[] = []
  let going = true
  const loop = (async () => {
    while (going) {
      const at = Date.now()
      const { data } = await session.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, clip: { x: 0, y: 0, ...DEMO, scale: SCALE } })
      shots.push({ at, png: data })
    }
  })()
  return async () => {
    going = false
    await loop
    const frames: string[] = []
    for (let i = 0, t = shots[0]!.at; t <= shots.at(-1)!.at; t += 1000 / FPS) {
      while (i + 1 < shots.length && shots[i + 1]!.at <= t) i++
      frames.push(shots[i]!.png)
    }
    return frames
  }
}

test.describe('README pictures', () => {
  test.skip(!out, 'set HOMEBASE_SHOTS to a folder to refresh the README pictures')
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })

  test('home', async ({ page }) => {
    await seed(page)
    await open(page)
    await openCards(page)
    await page.mouse.move(0, 0)
    await page.waitForTimeout(1200)
    await page.screenshot({ path: `${out}/home.png` })
  })

  test('chat', async ({ page }) => {
    test.setTimeout(400_000)
    await page.setViewportSize({ width: 1100, height: 900 })
    await seed(page)
    await open(page, '#chat')
    await page.getByRole('button', { name: 'Let chat see recent pages' }).click()
    await ask(page, 'What are my top 3 bookmarks?')
    await ask(page, 'Where was I?')
    await page.getByText('Show your working').last().click()
    await page.mouse.move(0, 0)
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${out}/chat.png`, fullPage: true })

    await page.getByRole('button', { name: 'New chat' }).click()
    await ask(page, 'Move Interrail passes into Travel and rename Hacker News to HN')
    await expect(page.getByRole('list', { name: 'Suggested changes' })).toBeVisible()
    await page.mouse.move(0, 0)
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${out}/chat-tidy.png`, fullPage: true })
    console.log((await page.getByRole('log').allInnerTexts()).join('\n'))
  })

  for (const [name, hash] of [['insights', '#insights'], ['settings', '#settings']] as const) {
    test(name, async ({ page }) => {
      await seed(page)
      if (name === 'settings') await page.setViewportSize({ width: 1440, height: 1100 })
      await open(page, hash)
      if (name === 'insights') await page.getByRole('button', { name: /Most used/ }).first().click()
      await page.mouse.move(0, 0)
      await page.waitForTimeout(900)
      await page.screenshot({ path: `${out}/${name}.png` })
    })
  }

  const others: [string, 'light' | 'dark'][] = [['winter', 'light'], ['cherry', 'light'], ['deepdark', 'dark'], ['night', 'dark'], ['dusk', 'dark'], ['beach', 'light']]
  for (const [palette, theme] of others) {
    test(`theme ${palette}`, async ({ page }) => {
      await page.setViewportSize({ width: 1200, height: 750 })
      await seed(page, { theme, palette, accent: null, background: palette === 'beach' ? 'beach' : 'live', font: 'modern' })
      await open(page)
      await page.mouse.move(0, 0)
      await page.screenshot({ path: `${out}/theme-${palette}.png` })
    })
  }

  test('animated demo', async ({ browser }) => {
    test.setTimeout(400_000)
    const dir = join(out!, '.frames')
    mkdirSync(dir, { recursive: true })
    const context = await browser.newContext({ viewport: DEMO, deviceScaleFactor: SCALE, colorScheme: 'dark' })
    const page = await context.newPage()
    await seed(page)
    await page.goto('/newtab.html')
    const stop = await record(page)
    await page.waitForTimeout(2800)
    await openCards(page)
    await page.waitForTimeout(1200)
    await page.getByRole('button', { name: 'Chat', exact: true }).click()
    await page.getByLabel('Ask about your bookmarks').pressSequentially('What are my top 3 bookmarks?', { delay: 60 })
    await ask(page, 'What are my top 3 bookmarks?')
    await page.waitForTimeout(2000)
    const files = (await stop()).map((png, i) => {
      const file = join(dir, `${String(i).padStart(4, '0')}.png`)
      writeFileSync(file, Buffer.from(png, 'base64'))
      return file
    })
    await context.close()
    // Every frame is stored whole (-kmax 1): building on the frame before left faint outlines of the
    // previous page behind.
    execFileSync('img2webp', ['-loop', '0', '-kmin', '0', '-kmax', '1', '-sharp_yuv', '-lossy', '-q', '80', '-m', '4', '-d', String(Math.round(1000 / FPS)), ...files, '-o', `${out}/demo.webp`])
    rmSync(dir, { recursive: true, force: true })
  })
})
