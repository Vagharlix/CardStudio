// Les fichiers enregistrés (image d'une carte, Export All) arrivent intacts
// au côté natif : en binaire sur PC, en base64 sur Android, dont le webview
// ne sait pas envoyer un corps binaire (docs/history/ANDROID-SAVE-RCA.md).
import { test, expect, saveToGallery, openGallery, galleryCard } from './native.mjs'

const JPEG = Buffer.from([0xff, 0xd8, 0xff])

for (const [system, android, kind] of [['the desktop', false, 'binary'], ['Android', true, 'base64']]) {
  test(`on ${system}, the card image and Export All reach the native side intact`, async ({ launch, native }) => {
    const { page } = await launch({ android, viewport: android ? { width: 412, height: 915 } : undefined })
    await saveToGallery(page, 'Zoé')
    await expect.poll(() => native.files()).toEqual(['Zoé.cardconjurer', 'Zoé.jpg'])

    await openGallery(page)
    await galleryCard(page, 'Zoé').locator('[data-action="image"]').click()
    await expect.poll(() => native.saved.length).toBe(1)
    const image = native.saved[0]
    expect(image.name).toBe('Zoé.jpg')
    expect(image.kind).toBe(kind)
    expect(image.bytes.subarray(0, 3).equals(JPEG)).toBe(true)
    expect(image.bytes.equals(native.folder('app').get('Zoé.jpg').bytes)).toBe(true)

    await page.locator('[data-action="export-all"]').click()
    await expect.poll(() => native.saved.length).toBe(2)
    const exported = native.saved[1]
    expect(exported.name).toBe('saved-cards.cardconjurer')
    expect(exported.kind).toBe(kind)
    const cards = JSON.parse(exported.bytes.toString('utf8'))
    expect(cards.map((c) => c.key)).toEqual(['Zoé'])
    expect(cards[0].data).toEqual(native.readJson('Zoé.cardconjurer').data)
  })
}
