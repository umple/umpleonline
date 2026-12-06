import { expect, type Page } from '@playwright/test'

/** Opens the app on the Event Sequence view with dynamic generation on. */
export function seedEventSequenceSession(page: Page) {
  return page.addInitScript(() => {
    localStorage.setItem(
      'umple-preferences-v1',
      JSON.stringify({ state: { hasSeenWelcome: true, dynamicGeneration: true }, version: 4 }),
    )
    sessionStorage.setItem(
      'umple-session-v1',
      JSON.stringify({
        state: { viewMode: 'eventSequence', generateTargetId: 'EventSequence' },
        version: 2,
      }),
    )
  })
}

/** Pastes rather than types: CodeMirror's auto-indent and bracket closing would
 *  otherwise rewrite the multi-line model as it is keyed in.
 */
export async function pasteEditorCode(page: Page, code: string) {
  const content = page.locator('.cm-content').first()
  await content.click()
  await page.keyboard.press('Control+a')
  await content.evaluate((element, text) => {
    const data = new DataTransfer()
    data.setData('text/plain', text)
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  }, code)
  // Confirm the paste landed verbatim rather than being reindented or bracket-completed.
  const probe = code.split('\n').map((line) => line.trim()).find((line) => line.includes('->'))
  await expect(content).toContainText(probe ?? '')
}

/** CodeMirror only mirrors its state selection into the DOM while the content is
 *  focused, and clicking inside the iframe moves focus there. Refocusing makes the
 *  selection readable without altering it, but the mirroring lands a tick later, so
 *  the read is polled.
 */
export function expectSelectedEditorText(page: Page) {
  return expect.poll(
    async () => {
      await page.locator('.cm-content').first().evaluate((element) => (element as HTMLElement).focus())
      return page.evaluate(() => window.getSelection()?.toString() ?? '')
    },
    { timeout: 5_000 },
  )
}
