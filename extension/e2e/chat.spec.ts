import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const lines = (...messages: object[]) => messages.map((message) => JSON.stringify({ message })).join('\n')

test('chat uses a tool and shows real links', async ({ page }) => {
  let calls = 0
  await page.route('http://localhost:11434/api/chat', (route) =>
    route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: calls++ === 0 ? lines({ role: 'assistant', content: '', tool_calls: [{ function: { name: 'most_used', arguments: { limit: 3 } } }] }) : lines({ role: 'assistant', content: 'Here are ' }, { role: 'assistant', content: 'your top three.' }),
    }),
  )
  await page.goto('/newtab.html#chat')
  await page.getByRole('button', { name: 'What do I use most?' }).click()
  const log = page.getByRole('log')
  await expect(log).toContainText('Here are your top three.')
  await expect(log.getByRole('link')).toHaveCount(3)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('chat explains how to allow Homebase when Ollama refuses it', async ({ page }) => {
  await page.route('http://localhost:11434/api/chat', (route) => route.fulfill({ status: 403, headers: { 'Access-Control-Allow-Origin': '*' } }))
  await page.goto('/newtab.html#chat')
  await page.getByLabel('Ask about your bookmarks').fill('hello')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toContainText('OLLAMA_ORIGINS')
  await expect(page.getByLabel('Ask about your bookmarks')).toHaveValue('hello')
})

test('chat changes nothing until a suggestion is approved, and can undo it', async ({ page }) => {
  let calls = 0
  await page.route('http://localhost:11434/api/chat', (route) =>
    route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: calls++ === 0 ? lines({ role: 'assistant', content: '', tool_calls: [{ function: { name: 'propose_rename', arguments: { id: 'd0', title: 'JS guide' } } }] }) : lines({ role: 'assistant', content: 'Waiting for you.' }),
    }),
  )
  await page.goto('/newtab.html#chat')
  await page.getByLabel('Ask about your bookmarks').fill('rename my JavaScript bookmark')
  await page.keyboard.press('Enter')
  const titles = () => page.evaluate(() => localStorage.getItem('homebase:demoBookmarkTitles') ?? '')
  await expect(page.getByRole('list', { name: 'Suggested changes' })).toContainText('JS guide')
  expect(await titles()).toBe('')
  await page.getByText('Show your working (1 step)').click()
  await expect(page.getByRole('log')).toContainText('propose_rename')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: /^Approve/ }).click()
  await expect(page.getByRole('status')).toHaveText('Done.')
  expect(await titles()).toContain('JS guide')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('status')).toHaveText('Undone.')
  expect(await titles()).not.toContain('JS guide')
  await page.getByRole('button', { name: 'New chat' }).click()
  await expect(page.getByRole('log')).toBeEmpty()
  await expect(page.getByRole('button', { name: 'Where was I yesterday?' })).toBeVisible()
})

test('chat only sees recent pages after being allowed', async ({ page }) => {
  await page.goto('/newtab.html#chat')
  await page.getByRole('button', { name: 'Let chat see recent pages' }).click()
  await expect(page.getByRole('button', { name: 'Stop sharing them' })).toBeVisible()
  await page.getByRole('button', { name: 'Stop sharing them' }).click()
  await expect(page.getByRole('button', { name: 'Let chat see recent pages' })).toBeVisible()
})
