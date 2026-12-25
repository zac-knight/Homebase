import { openCards } from './open'
import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'
import { PALETTES } from '../src/lib/themes'

// The weather comes from a real service; every test sees the same fixed reading instead.
const WEATHER = { current: { temperature_2m: 24.4, apparent_temperature: 26, weather_code: 1, is_day: 1 }, daily: { temperature_2m_max: [27.2], temperature_2m_min: [18.1] } }

test.beforeEach(async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', (route) => route.fulfill({ json: WEATHER }))
  await page.goto('/newtab.html')
  await openCards(page)
  await expect(page.getByRole('heading', { name: 'Folders' })).toBeVisible()
})

const folderName = (page: Page) => page.getByRole('region', { name: 'Folders' }).locator('[data-folder-name]')

/** One folder shows at a time; step right until the wanted one is up. */
async function openFolder(page: Page, name: string) {
  for (let i = 0; i < 20; i++) {
    if ((await folderName(page).textContent())?.trim() === name) return
    await page.getByRole('button', { name: 'Next folder' }).click()
  }
  throw new Error(`No folder called ${name}`)
}

/** Every folder name, in the order the arrows visit them. */
async function allFolders(page: Page) {
  const names: string[] = []
  for (;;) {
    const name = (await folderName(page).textContent())!.trim()
    if (names.includes(name)) return names
    names.push(name)
    await page.getByRole('button', { name: 'Next folder' }).click()
  }
}

test('one folder shows at a time and the arrows move between them', async ({ page }) => {
  await expect(folderName(page)).toHaveText('Bookmarks bar')
  await expect(page.getByRole('link', { name: 'Hacker News' })).toBeVisible()
  await page.getByRole('button', { name: 'Next folder' }).click()
  await expect(folderName(page)).not.toHaveText('Bookmarks bar')
  await expect(page.getByRole('link', { name: 'Hacker News' })).toHaveCount(0)
  await page.keyboard.press('ArrowLeft')
  await expect(folderName(page)).toHaveText('Bookmarks bar')
  // Going left from the first folder wraps round to the last.
  await page.getByRole('button', { name: 'Previous folder' }).click()
  await expect(folderName(page)).not.toHaveText('Bookmarks bar')
  await openFolder(page, 'Databases')
  await expect(page.getByRole('link', { name: 'Use The Index, Luke' }).first()).toHaveAttribute('href', 'https://use-the-index-luke.com/')
})

test('the home page fits the window without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 })
  await openFolder(page, 'Dev')
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight - document.scrollingElement!.clientHeight)).toBe(0)
})

test('links open in a new tab unless that is switched off', async ({ page }) => {
  await openFolder(page, 'Databases')
  const link = page.getByRole('link', { name: 'Use The Index, Luke' }).first()
  await expect(link).toHaveAttribute('target', '_blank')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await unfold(page, 'Home page')
  await page.getByRole('switch', { name: 'Open links in a new tab' }).click()
  // The folder is still open when we come back.
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Use The Index, Luke' }).first()).not.toHaveAttribute('target', '_blank')
})

test('same-named folders are shown once', async ({ page }) => {
  expect((await allFolders(page)).filter((n) => n === 'Bookmarks bar')).toHaveLength(1)
})

test('a bookmark can be added by hand into the open folder', async ({ page }) => {
  await openFolder(page, 'Cooking')
  await page.getByRole('button', { name: 'Add bookmark' }).click()
  const form = page.getByRole('form', { name: 'Add bookmark' })
  await form.getByRole('textbox', { name: 'Address' }).fill('javascript:alert(1)')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(form.getByRole('alert')).toBeVisible()
  await form.getByRole('textbox', { name: 'Address' }).fill('example.org/soup')
  await form.getByRole('textbox', { name: 'Name' }).fill('Soup night')
  await page.keyboard.press('Enter')
  const link = page.getByRole('link', { name: 'Soup night', exact: true })
  await expect(link).toHaveAttribute('href', 'https://example.org/soup')
  await page.reload()
  await openCards(page)
  await openFolder(page, 'Cooking')
  await expect(link).toBeVisible()
})

test('the wardrobe tries looks on and can put back what you had', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const wardrobe = page.getByRole('region', { name: 'Wardrobe' })
  const html = page.locator('html')
  await expect(wardrobe.locator('[data-look]')).toHaveText('Winter Snow')
  await wardrobe.getByRole('button', { name: 'Next colour' }).click()
  await expect(html).toHaveAttribute('data-palette', 'black')
  await wardrobe.getByRole('button', { name: 'Quiet Pines' }).click()
  await expect(html).toHaveAttribute('data-palette', 'pines')
  await wardrobe.getByRole('button', { name: 'Put back what I had' }).click()
  await expect(html).toHaveAttribute('data-palette', 'winter')
  await wardrobe.getByRole('button', { name: 'Next: light or dark' }).click()
  await wardrobe.getByRole('button', { name: 'Next: backdrop' }).click()
  await wardrobe.getByRole('button', { name: 'Done, show me' }).click()
  await expect(page.getByRole('heading', { name: 'Folders' })).toBeVisible()
})

test('there is no Right now panel', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Right now' })).toHaveCount(0)
})

test('the Organise tab is gone', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Organise', exact: true })).toHaveCount(0)
})

test('there is no Tasks page any more', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Tasks', exact: true })).toHaveCount(0)
})

/** Settings cards are folded until asked for. */
const unfold = (page: Page, title: string) => page.locator('summary', { hasText: title }).click()

/** The wardrobe shows one choice at a time; flip on until the wanted one is showing. */
async function wear(page: Page, step: 'Colour' | 'Light or dark', name: string) {
  const wardrobe = page.getByRole('region', { name: 'Wardrobe' })
  await wardrobe.getByRole('button', { name: new RegExp(`\\. ${step}$`) }).click()
  const look = wardrobe.locator('[data-look]')
  // Every colour has its own dot, which is quicker than flipping through them all.
  if (step === 'Colour') await wardrobe.getByRole('button', { name, exact: true }).click()
  for (let i = 0; i < 50 && (await look.textContent()) !== name; i++) {
    const now = (await look.textContent())!
    await wardrobe.getByRole('button', { name: `Next ${step.toLowerCase()}` }).click()
    await expect(look).not.toHaveText(now)
  }
  await expect(look).toHaveText(name)
}

const insight = (page: Page, step: string) => page.getByRole('navigation', { name: 'Insight steps' }).getByRole('button', { name: new RegExp(`\\. ${step}$`) }).click()

const palette = (page: Page) => page.getByRole('combobox', { name: 'Search bookmarks or the web' })
const results = (page: Page) => page.getByRole('listbox', { name: 'Results' }).getByRole('option')

test('search palette works from the keyboard alone', async ({ page }) => {
  await page.keyboard.press('/')
  const input = palette(page)
  await expect(input).toBeFocused()
  await input.fill('postgres index')
  const options = results(page)
  await expect(options.first()).toContainText('PostgreSQL documentation: Indexes')
  await expect(options.first()).toHaveAttribute('aria-selected', 'true')
  await input.fill('git')
  await page.keyboard.press('ArrowDown')
  await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('textbox', { name: /Search \d+ bookmarks/ })).toBeFocused()
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('opening a search result navigates and is logged', async ({ page }) => {
  await page.route('https://regex101.com/**', (route) => route.fulfill({ body: '<title>stub</title>', contentType: 'text/html' }))
  await page.keyboard.press('/')
  await palette(page).fill('regex101')
  await page.keyboard.press('Enter')
  await page.waitForURL('https://regex101.com/')
  await page.goto('/newtab.html')
  await openCards(page)
  const events = await page.evaluate(() => JSON.parse(localStorage.getItem('homebase:events') ?? '[]'))
  expect(events.some((e: { type: string; url?: string; source?: string }) => e.type === 'open' && e.url === 'https://regex101.com/' && e.source === 'search')).toBe(true)
  expect(events.some((e: { type: string; query?: string }) => e.type === 'search' && e.query === 'regex101')).toBe(true)
})

test('the search bar can search the web as well as bookmarks', async ({ page }) => {
  await page.getByRole('textbox', { name: /Search \d+ bookmarks or the web/ }).click()
  await palette(page).fill('best pizza near me')
  await expect(results(page)).toHaveText(['Search the web for best pizza near me'])
  await palette(page).fill('github.com/foo')
  await expect(results(page).first()).toContainText('Go to https://github.com/foo')
})

test('the search bar is focused on load and typing in it opens search with that text', async ({ page }) => {
  await page.reload()
  await expect(page.getByRole('textbox', { name: /Search \d+ bookmarks or the web/ })).toBeFocused()
  await page.keyboard.type('pizza')
  await expect(palette(page)).toHaveValue('pizza')
})

test('pinning adds a favourite that survives a reload', async ({ page }) => {
  await openFolder(page, 'Tools')
  await page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Excalidraw', exact: true }) }).first().hover()
  await page.getByRole('button', { name: 'Pin Excalidraw' }).click()
  const favourites = page.getByRole('region', { name: 'Favourites' })
  await expect(favourites.getByRole('link', { name: 'Excalidraw' })).toBeVisible()
  await page.reload()
  await openCards(page)
  await expect(favourites.getByRole('link', { name: 'Excalidraw' })).toBeVisible()
  await favourites.getByRole('button', { name: 'Unpin Excalidraw' }).click()
  await expect(favourites.getByRole('link', { name: 'Excalidraw' })).toHaveCount(0)
})

test('a folder can be created, renamed and deleted, and deleting can be undone', async ({ page }) => {
  await page.getByRole('button', { name: 'New folder', exact: true }).click()
  await page.getByRole('textbox', { name: 'Name for the new folder' }).fill('Gaming')
  await page.keyboard.press('Enter')
  await expect(folderName(page)).toHaveText('Gaming')
  // Clicking the name itself edits it.
  await page.getByRole('button', { name: /^Folder name: Gaming/ }).click()
  await page.getByRole('textbox', { name: 'Folder name' }).fill('Games')
  await page.keyboard.press('Enter')
  await expect(folderName(page)).toHaveText('Games')
  await page.getByRole('button', { name: 'Delete Games' }).click()
  await expect(folderName(page)).not.toHaveText('Games')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(folderName(page)).toHaveText('Games')
  // A folder with links asks first.
  await openFolder(page, 'Cooking')
  await page.getByRole('button', { name: 'Delete Cooking' }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(folderName(page)).toHaveText('Cooking')
})

test('the weather at the chosen place shows beside the date', async ({ page }) => {
  const chip = page.getByLabel(/North Lakes: 24 degrees, Partly cloudy, high 27, low 18/)
  await expect(chip).toBeVisible()
  await expect(chip).toContainText('North Lakes')
  // Off means off: no chip.
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await unfold(page, 'Home page')
  await page.getByRole('switch', { name: /^Weather/ }).click()
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(page.getByLabel(/North Lakes: 24 degrees/)).toHaveCount(0)
})

test('recent tabs are listed and can be reopened', async ({ page }) => {
  const recent = page.getByRole('region', { name: 'Pick up where you left off' })
  await expect(recent.getByRole('link')).toHaveCount(4) // the four entries in demoRecent()
  await expect(recent.getByRole('link').first()).toContainText('Closed')
})

test('folder links can be sorted by most used, with the busiest tagged', async ({ page }) => {
  await openFolder(page, 'Dev')
  const panel = page.getByRole('region', { name: 'Dev', exact: true })
  const titles = () => panel.locator('li a [data-title]').allTextContents()
  const saved = await titles()
  await panel.getByRole('combobox', { name: 'Sort links' }).selectOption('used')
  expect(await titles()).not.toEqual(saved)
  // The top three carry how many opens they have, and the most opened link comes first.
  await expect(panel.getByText(/^\d+ opens?$/)).toHaveCount(3)
  await expect(panel.locator('li').first()).toContainText(/\d+ opens/)
  await panel.getByRole('combobox', { name: 'Sort links' }).selectOption('az')
  const az = await titles()
  expect(az).toEqual([...az].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' })))
})

test('open all asks before opening a big folder', async ({ page }) => {
  await page.evaluate(() => {
    ;(window as unknown as { opened: string[] }).opened = []
    window.open = ((url: string) => void (window as unknown as { opened: string[] }).opened.push(url)) as unknown as typeof window.open
  })
  await openFolder(page, 'Dev')
  await page.getByRole('button', { name: /^Open all 10 links in Dev as a tab group/ }).click()
  await expect(page.getByRole('alertdialog')).toContainText('Open 10 tabs')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Open', exact: true }).click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { opened: string[] }).opened.length)).toBe(10)
  // A small folder opens straight away.
  await openFolder(page, 'Cooking')
  await page.getByRole('button', { name: /^Open all 4 links in Cooking/ }).click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { opened: string[] }).opened.length)).toBe(14)
})

test('theme can be forced dark and insights show what you use most and least', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await wear(page, 'Light or dark', 'Dark')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: 'Insights', exact: true }).click()
  await insight(page, 'Over time')
  await expect(page.getByRole('img', { name: /opened per day/ })).toBeVisible()
  await expect(page.locator('.recharts-bar-rectangle').first()).toBeVisible()
  await insight(page, 'At a glance')
  await expect(page.getByText('Never opened', { exact: true })).toBeVisible()
  // Most used ranks by the chosen range; least used lists what was never opened.
  await insight(page, 'Most used')
  const most = page.getByRole('region', { name: 'Most used' })
  await expect(most.getByRole('link').first()).toContainText('opens')
  await most.getByRole('radio', { name: '7 days' }).click()
  await expect(most.getByRole('radio', { name: '7 days' })).toBeChecked()
  expect(await most.getByRole('link').count()).toBeGreaterThan(0)
  await insight(page, 'Gathering dust')
  const least = page.getByRole('region', { name: 'Least used' })
  await expect(least).toContainText('never opened')
  await expect(least.getByRole('link').first()).toContainText('saved')
})

test('follows the system colour scheme by default', async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: 'dark' })
  const page = await context.newPage()
  await page.goto('/newtab.html')
  await openCards(page)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await context.close()
})

for (const scheme of ['light', 'dark'] as const) {
  test(`no accessibility violations on any view (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.reload()
    await openCards(page)
    for (const view of ['Home', 'Insights', 'Settings']) {
      await page.getByRole('button', { name: view, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map((v) => `${view}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.html.slice(0, 120)}`)).toEqual([])
    }
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await page.keyboard.press('/')
    await page.getByRole('combobox', { name: 'Search bookmarks or the web' }).fill('sql')
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map((v) => `palette: ${v.id} ${v.nodes[0]?.html.slice(0, 120)}`)).toEqual([])
  })
}

test('stays fast with 5000 bookmarks', async ({ page }) => {
  await page.goto('/newtab.html?n=5000')
  await openCards(page)
  await expect(page.getByRole('textbox', { name: 'Search 5,000 bookmarks' })).toBeVisible()
  // Virtualised folders keep the DOM small no matter how many bookmarks there are.
  expect(await page.locator('li a[href]').count()).toBeLessThan(2500)
  await page.keyboard.press('/')
  const input = page.getByRole('combobox', { name: 'Search bookmarks or the web' })
  const start = Date.now()
  await input.fill('4321')
  await expect(page.getByRole('listbox', { name: 'Results' }).getByRole('option').first()).toContainText('4321')
  expect(Date.now() - start).toBeLessThan(1000)
})

test('a bookmark can be removed and the removal undone', async ({ page }) => {
  await openFolder(page, 'Tools')
  const link = page.getByRole('link', { name: 'Excalidraw', exact: true })
  await page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Excalidraw', exact: true }) }).first().hover()
  await page.getByRole('button', { name: 'Pin Excalidraw' }).click()
  await expect(link).toHaveCount(2) // in its folder and in favourites
  await page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Excalidraw', exact: true }) }).first().hover()
  await page.getByRole('button', { name: 'Remove Excalidraw' }).click()
  await expect(link).toHaveCount(0)
  await expect(page.getByRole('textbox', { name: 'Search 57 bookmarks' })).toBeVisible()
  await page.reload()
  await openCards(page)
  await expect(page.getByRole('heading', { name: 'Folders' })).toBeVisible()
  await expect(link).toHaveCount(0)
  await openFolder(page, 'Tools')

  await page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'regex101', exact: true }) }).first().hover()

  await page.getByRole('button', { name: 'Remove regex101' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Removed “regex101”' })).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('link', { name: 'regex101', exact: true })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Search 57 bookmarks' })).toBeVisible()
})

test('appearance settings change the page and survive a reload', async ({ page }) => {
  const html = page.locator('html')
  const accent = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim())
  await page.getByRole('button', { name: 'Settings', exact: true }).click()

  await unfold(page, 'Customise')
  await unfold(page, 'Home page')

  // Theme changes are animated, so the new colours land a frame or two after the click.
  await wear(page, 'Colour', 'Sea View')
  await expect.poll(accent).toBe(PALETTES.find((x) => x.id === 'seaview')!.light.accent)
  await page.getByRole('radio', { name: 'Accent #c02a4b' }).click()
  await expect.poll(accent).toBe('#c02a4b')

  for (const [name, attribute, value] of [
    ['Aurora', 'data-bg', 'aurora'],
    ['Glass', 'data-cards', 'glass'],
    ['Extra round', 'data-radius', 'soft'],
    ['Mono', 'data-font', 'mono'],
    ['Lively', 'data-motion', 'lively'],
  ]) {
    await page.getByRole('radio', { name, exact: true }).click()
    await expect(html).toHaveAttribute(attribute, value)
  }
  await page.getByRole('radio', { name: 'Compact' }).click()
  await page.getByLabel('Your name in the greeting').fill('Sam')
  await page.getByRole('switch', { name: 'Show a clock' }).click()
  await page.getByRole('switch', { name: 'Show favourites row' }).click()

  await page.reload()
  await openCards(page)
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await openCards(page)
  await expect(html).toHaveAttribute('data-bg', 'aurora')
  await expect(html).toHaveAttribute('data-cards', 'glass')
  expect(await accent()).toBe('#c02a4b')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(', Sam')
  await expect(page.getByText(/^\d{1,2}:\d{2}/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Favourites' })).toHaveCount(0)
  // Compact rows are shorter, and glass cards are translucent with a blur behind them.
  // offsetHeight is the laid-out height, unaffected by the entrance animation's scaling.
  await openFolder(page, 'Bookmarks bar')
  expect(await page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Hacker News', exact: true }) }).evaluate((el) => (el as HTMLElement).offsetHeight)).toBe(72)
  await openFolder(page, 'Databases')
  const card = page.getByRole('region', { name: 'Databases' })
  expect(await card.evaluate((el) => getComputedStyle(el).backdropFilter)).toContain('blur')
  expect(await page.getByRole('heading', { level: 1 }).evaluate((el) => getComputedStyle(el).fontFamily)).toContain('monospace')
})

test('a background picture can be chosen and is kept on the device', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByLabel('Background picture').setInputFiles('public/icons/128.png')
  await expect(page.locator('html')).toHaveAttribute('data-bg', 'image')
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg-image'))).toContain('data:image/jpeg')
  await page.reload()
  await openCards(page)
  await expect(page.locator('html')).toHaveAttribute('data-bg', 'image')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await unfold(page, 'Customise')
  await page.getByRole('button', { name: 'Remove picture' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-bg', 'glow')
  expect(await page.evaluate(() => localStorage.getItem('homebase:background-image'))).toBeNull()
})

// Every colour theme, in both modes and on the most demanding backgrounds, must keep readable contrast.
for (const palette of PALETTES.map((p) => p.id)) {
  test(`theme ${palette} passes the accessibility audit`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const theme of ['light', 'dark']) {
      for (const background of ['gradient', 'aurora', 'stars']) {
        await page.evaluate((settings) => localStorage.setItem('homebase:settings', JSON.stringify(settings)), { theme, palette, background })
        await page.reload()
        await openCards(page)
        await expect(page.getByRole('heading', { name: 'Folders' })).toBeVisible()
        const { violations } = await new AxeBuilder({ page }).analyze()
        expect(violations.map((v) => `${theme}/${background}: ${v.id} ${v.nodes[0]?.html.slice(0, 140)}`)).toEqual([])
      }
    }
  })
}

test('bookmarks and recent pages stay hidden until asked for', async ({ page }) => {
  await page.reload()
  const recent = page.getByRole('region', { name: 'Pick up where you left off' })
  await expect(page.locator('[data-folder-name]')).toHaveCount(0)
  await expect(recent).toHaveCount(0)
  const top = async () => (await page.getByRole('heading', { level: 1 }).boundingBox())!.y
  const closedTop = await top()
  await page.getByRole('button', { name: 'Show recent pages' }).click()
  await expect.poll(top).toBeLessThan(closedTop - 20)
  await expect(recent.getByRole('link')).toHaveCount(4)
  await expect(page.locator('[data-folder-name]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Hide recent pages' }).click()
  await expect(recent).toHaveCount(0)
})

/** The share of pixels that differ noticeably between two screenshots of the same size. */
const changed = (page: Page, one: Buffer, two: Buffer) =>
  page.evaluate(async (shots) => {
    const [a, b] = await Promise.all(
      shots.map(async (data) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
        const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, image.width, image.height).data
      }),
    )
    let count = 0
    for (let i = 0; i < a!.length; i += 4) if (Math.abs(a![i]! - b![i]!) + Math.abs(a![i + 1]! - b![i + 1]!) + Math.abs(a![i + 2]! - b![i + 2]!) > 40) count++
    return count / (a!.length / 4)
  }, [one.toString('base64'), two.toString('base64')])

test('the bar stays in front while one view changes to another', async ({ page }) => {
  // Short enough that Settings reaches underneath the bar.
  await page.setViewportSize({ width: 1000, height: 646 })
  await expect(page.locator('.intro')).toHaveCount(0)
  await page.waitForTimeout(1000)
  await page.locator('header').getByRole('button', { name: 'Settings' }).click()
  await page.waitForFunction(() => document.getAnimations().some((a) => (a.effect as KeyframeEffect).pseudoElement?.includes('view-transition-new(page)')))
  // Freeze the change where the incoming view is nearly solid, and let the bar's highlight arrive.
  const vt = (action: 'hold' | 'finish') =>
    page.evaluate((action) => {
      for (const a of document.getAnimations()) {
        if (!(a.effect as KeyframeEffect).pseudoElement?.startsWith('::view-transition')) continue
        if (action === 'finish') a.finish()
        else {
          a.pause()
          a.currentTime = 450
        }
      }
    }, action)
  await vt('hold')
  await page.waitForTimeout(700)
  const box = (await page.locator('header').first().boundingBox())!
  const inside = { x: box.x + 12, y: box.y + 12, width: box.width - 24, height: box.height - 24 }
  const during = await page.screenshot({ clip: inside })
  await vt('finish')
  await page.waitForTimeout(700)
  expect(await changed(page, during, await page.screenshot({ clip: inside }))).toBeLessThan(0.02)
})
