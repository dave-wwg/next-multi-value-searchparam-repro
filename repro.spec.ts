import { expect, test } from '@playwright/test'

/**
 * Next.js 16.2.4 App Router bug:
 *
 *   `router.replace(url, { scroll: false })` changing a repeated search-param
 *   from multiple values (?k=A&k=B) down to a single value (?k=B) does NOT
 *   commit the new RSC payload to the client tree. The server renders the
 *   correct props (confirmed via process stdout) and `useSearchParams` on
 *   the client correctly reflects the new URL — but the React tree keeps
 *   the stale server-rendered JSX and stale client component props.
 *
 *   Empty→single and single→multi transitions DO commit correctly.
 *   Only multi→single is broken.
 */

test('single toggle (0→1 and 1→2) commits correctly', async ({ page }) => {
  await page.goto('http://localhost:3100/')

  await expect(page.getByTestId('server-count')).toContainText('0')
  await expect(page.getByTestId('client-count')).toContainText('0')

  await page.getByTestId('toggle-A').click()
  await page.waitForURL(/f\.status=A$/)
  await expect(page.getByTestId('server-count')).toContainText('1')
  await expect(page.getByTestId('client-count')).toContainText('1')

  await page.getByTestId('toggle-B').click()
  await page.waitForURL(/f\.status=A&f\.status=B/)
  await expect(page.getByTestId('server-count')).toContainText('2')
  await expect(page.getByTestId('client-count')).toContainText('2')
})

test('multi→single unset does NOT commit fresh RSC (bug)', async ({ page }) => {
  const clientLogs: string[] = []
  page.on('console', (msg) => {
    const text = msg.text()
    if (text.startsWith('[client]')) clientLogs.push(text)
  })

  await page.goto('http://localhost:3100/')
  await page.getByTestId('toggle-A').click()
  await page.waitForURL(/f\.status=A$/)
  await page.getByTestId('toggle-B').click()
  await page.waitForURL(/f\.status=A&f\.status=B/)

  await expect(page.getByTestId('server-count')).toContainText('2')
  await expect(page.getByTestId('client-count')).toContainText('2')

  // Unset A → URL should become ?f.status=B
  await page.getByTestId('toggle-A').click()
  await page.waitForURL(/^(?!.*f\.status=A).*f\.status=B.*$/)
  await page.waitForTimeout(500)

  const serverCountText = await page.getByTestId('server-count').textContent()
  const clientCountText = await page.getByTestId('client-count').textContent()
  const clientValuesText = await page.getByTestId('client-values').textContent()
  const urlValuesText = await page.getByTestId('client-url-values').textContent()

  console.log('\n================ AFTER MULTI→SINGLE UNSET ================')
  console.log('URL:                        ', page.url())
  console.log('server-count (DOM):         ', serverCountText)
  console.log('client-count (DOM):         ', clientCountText)
  console.log('client-values (DOM prop):   ', clientValuesText)
  console.log('client-url-values (hook):   ', urlValuesText)
  console.log('last [client] console log:  ', clientLogs[clientLogs.length - 1])
  console.log('==========================================================\n')

  // useSearchParams IS fresh — it sees ["B"]
  expect(urlValuesText).toContain('["B"]')

  // But the server-rendered DOM and the client-component props are STALE.
  // The server process DID log `count = 1` (see dev server log) but the
  // new RSC payload was never applied to the React tree.
  expect(serverCountText).toContain('2') // BUG: should be 1
  expect(clientCountText).toContain('2') // BUG: should be 1
  expect(clientValuesText).toContain('["A","B"]') // BUG: should be ["B"]
})
