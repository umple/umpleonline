import { expect, test } from '@playwright/test'
import { expectSelectedEditorText, pasteEditorCode, seedEventSequenceSession } from './eventSequenceHelpers'

test.skip(
  !process.env.PLAYWRIGHT_LIVE_BACKEND,
  'Set PLAYWRIGHT_LIVE_BACKEND=1 to run against the real backend stack.',
)

// The mocked spec pins the bridge against a captured fixture. This one lets the real
// compiler generate the Event Sequence, so a change to its metadata (`data-transition`
// fields, guard reprinting, `data-parent` chains) shows up here first. The model uses
// underscores in every name, a nested destination, a guard the compiler respaces and
// an action quoting an arrow, which are the cases the resolver has to read correctly.
const MODEL = `class Smart_Garage {
  Integer count = 0;
  door_sm {
    fully_open {
      start_closing [count>1] / { System.out.println("-> fully_open;"); } -> half_way.moving_down;
    }
    half_way {
      moving_down {
        stop -> fully_open;
      }
    }
  }
}
`

test.describe('Live backend — Event Sequence source selection', () => {
  test.setTimeout(120_000)

  test.beforeAll(async ({ request, baseURL }) => {
    const health = await request.get(`${baseURL}/api/health`)
    expect(health.ok()).toBeTruthy()
  })

  test('selects states and transitions from compiler-generated HTML', async ({ page }) => {
    await seedEventSequenceSession(page)
    await page.goto('/')
    await expect(page.getByTestId('app-shell')).toBeVisible()
    await pasteEditorCode(page, MODEL)

    const frame = page.frameLocator('[data-testid="html-diagram-iframe"]')
    // Wait for this model's output, not whatever the editor held before the paste.
    await expect(frame.locator('h2', { hasText: 'Class Smart_Garage state machine door_sm' }))
      .toBeVisible({ timeout: 60_000 })

    await frame.locator('.floating-col td', { hasText: /^fully_open$/ }).click()
    await expectSelectedEditorText(page).toBe(
      [
        '    fully_open {',
        '      start_closing [count>1] / { System.out.println("-> fully_open;"); } -> half_way.moving_down;',
        '    }',
      ].join('\n'),
    )

    await frame.locator('.floating-col td', { hasText: /^- moving_down$/ }).click()
    await expectSelectedEditorText(page).toBe(
      ['      moving_down {', '        stop -> fully_open;', '      }'].join('\n'),
    )

    await frame.locator('.event-sequence-list td[data-transition]').first().click()
    await expectSelectedEditorText(page).toBe(
      '      start_closing [count>1] / { System.out.println("-> fully_open;"); } -> half_way.moving_down;',
    )
  })
})
