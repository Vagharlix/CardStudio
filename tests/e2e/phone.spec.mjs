// Les fenêtres de dialogue restent dans l'écran, sur téléphone comme sur PC.
import { test, expect } from './native.mjs'

for (const viewport of [{ width: 360, height: 740 }, { width: 1400, height: 900 }]) {
  test(`at ${viewport.width} px wide, every dialog button stays inside the screen`, async ({ launch }) => {
    const { page } = await launch({ viewport })
    // « Create card back » : la fenêtre à trois boutons
    await page.locator('[data-action="card-back"]').filter({ visible: true }).first().click()
    await expect(page.locator('#dialog')).toBeVisible()
    const buttons = page.locator('#dialog button').filter({ visible: true })
    await expect(buttons).toHaveCount(3)
    for (const box of await buttons.evaluateAll((list) => list.map((b) => b.getBoundingClientRect().toJSON()))) {
      expect(box.left).toBeGreaterThanOrEqual(0)
      expect(box.top).toBeGreaterThanOrEqual(0)
      expect(box.right).toBeLessThanOrEqual(viewport.width)
      expect(box.bottom).toBeLessThanOrEqual(viewport.height)
    }
  })
}
