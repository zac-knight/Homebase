import type { Page } from '@playwright/test'

/** The home cards start closed; open them the way a person would. */
export async function openCards(page: Page) {
  if (/#(settings|insights)/.test(page.url())) return
  await page.getByRole('button', { name: 'Show bookmarks' }).click()
  const recent = page.getByRole('button', { name: 'Show recent pages' })
  if (await recent.count()) await recent.click()
}
