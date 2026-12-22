// L'éditeur, comme dans un navigateur : le moteur importé, nos remplacements
// de ses fonctions et un pack de cadres fonctionnent ensemble.
import { test, expect, ready } from './native.mjs'

test('a frame pack loads, its frame goes on the card and the card renders', async ({ launch }) => {
  const { page } = await launch({ app: false })
  const frames = () => page.evaluate(() => card.frames.length)
  const before = await frames()

  await page.locator('#selectFramePack').selectOption({ index: 1 })
  await expect.poll(() => page.evaluate(() => pendingScripts)).toBe(0)
  await page.locator('#frame-picker > *').first().click()
  await page.locator('#addToFull').click()
  // un cadre peut ajouter son complément (ex. couronne de légende et son cache)
  await expect.poll(frames).toBeGreaterThan(before)

  // la carte affichée n'est pas vide : des pixels opaques au centre
  const opaquePixels = () => page.evaluate(() => {
    const { width, height } = previewCanvas
    const pixels = previewContext.getImageData(width / 4, height / 4, width / 2, height / 2).data
    let opaque = 0
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 0) opaque++
    return opaque
  })
  await expect(async () => {
    expect(await opaquePixels()).toBeGreaterThan(0)
  }).toPass()
})

test('the default pack keeps the site frames when the interface files load slowly', async ({ launch }) => {
  const { page } = await launch({ app: false })
  // le moteur ouvre alors le pack avant que ui/site-frames.js ne soit en place
  await page.route(/\/js\/app\/ui/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500))
    await route.continue()
  })
  await page.reload()
  await ready(page)

  const siteFrames = await page.evaluate(() => availableFrames.filter((frame) => frame.csExtra).length)
  expect(siteFrames).toBeGreaterThan(0)
  await expect(page.locator('#frame-picker .frame-option')).toHaveCount(await page.evaluate(() => availableFrames.length))
})
