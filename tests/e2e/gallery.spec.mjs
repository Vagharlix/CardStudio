// La galerie de l'appli : des fichiers écrits par le côté natif, qui survivent
// au redémarrage, se modifient en place et se déplacent d'un appareil à l'autre.
import { test, expect, ready, saveToGallery, openGallery, galleryCard } from './native.mjs'

const cardFiles = (native, token) => native.files(token).filter((name) => name.endsWith('.cardconjurer'))

test('a saved card is still in the gallery after a restart with the webview storage cleared', async ({ launch, native }) => {
  const first = await launch()
  await saveToGallery(first.page, 'Zoé', 'Dreams')
  await expect.poll(() => native.files()).toEqual(['Zoé.cardconjurer', 'Zoé.jpg'])
  await first.context.close()

  // nouveau contexte : IndexedDB, localStorage et sessionStorage vides
  const { page } = await launch()
  await openGallery(page)
  await expect(galleryCard(page, 'Zoé')).toHaveCount(1)
  await expect(galleryCard(page, 'Zoé').locator('[data-action="image"]')).toBeEnabled()
})

test('editing a saved card and saving it under the same name overwrites its files', async ({ launch, native }) => {
  const { page } = await launch()
  await saveToGallery(page, 'Zoé')
  await expect.poll(() => native.files()).toEqual(['Zoé.cardconjurer', 'Zoé.jpg'])
  const imageWrite = native.folder('app').get('Zoé.jpg').modified

  await openGallery(page)
  await galleryCard(page, 'Zoé').locator('[data-action="edit"]').click()
  await expect(page.locator('#view-editor')).toBeVisible()
  await page.locator('[data-tab="text"]').click()
  // deuxième texte de la carte : le titre
  await page.locator('#text-options > *').nth(1).click()
  await page.locator('#text-editor').fill('Ember Wyrm')

  // le nom proposé est celui de la carte ouverte : on enregistre par-dessus
  await page.locator('[data-action="save-to-gallery"]').filter({ visible: true }).first().click()
  await expect(page.locator('#dialog [data-field="name"]')).toHaveValue('Zoé')
  await page.locator('#dialog-ok').click()

  await expect.poll(() => native.readJson('Zoé.cardconjurer').data.text.title.text).toBe('Ember Wyrm')
  expect(native.files()).toEqual(['Zoé.cardconjurer', 'Zoé.jpg'])
  // l'image est réécrite juste après le fichier de la carte
  await expect.poll(() => native.folder('app').get('Zoé.jpg').modified).toBeGreaterThan(imageWrite)
  await openGallery(page)
  await expect(page.locator('#gallery-grid [data-card]')).toHaveCount(1)
})

test('cards saved by an earlier version in IndexedDB move into files once', async ({ launch, native }) => {
  // une version d'avant les fichiers : la carte n'existe que dans IndexedDB
  const { page, enableApp } = await launch({ app: false })
  await saveToGallery(page, 'Zoé')
  await openGallery(page)
  await expect(galleryCard(page, 'Zoé')).toHaveCount(1)

  await enableApp()
  await page.reload()
  await ready(page)
  await expect.poll(() => cardFiles(native)).toEqual(['Zoé.cardconjurer'])

  // supprimée dans l'appli, elle ne revient pas depuis IndexedDB
  await openGallery(page)
  await galleryCard(page, 'Zoé').locator('[data-action="delete"]').click()
  await page.locator('#dialog-ok').click()
  await expect.poll(() => native.files()).toEqual([])
  await page.reload()
  await ready(page)
  await openGallery(page)
  await expect(page.locator('#gallery-grid [data-card]')).toHaveCount(0)
  expect(native.files()).toEqual([])
})

test('deleting a card removes its card file and its image', async ({ launch, native }) => {
  const { page } = await launch()
  await saveToGallery(page, 'Zoé')
  await saveToGallery(page, 'Ember')
  await expect.poll(() => native.files()).toEqual(['Ember.cardconjurer', 'Ember.jpg', 'Zoé.cardconjurer', 'Zoé.jpg'])

  await openGallery(page)
  await galleryCard(page, 'Zoé').locator('[data-action="delete"]').click()
  await page.locator('#dialog-ok').click()

  await expect.poll(() => native.files()).toEqual(['Ember.cardconjurer', 'Ember.jpg'])
  await expect(galleryCard(page, 'Zoé')).toHaveCount(0)
  await expect(galleryCard(page, 'Ember')).toHaveCount(1)
})

test('Change folder copies the cards there and shows the cards already in it', async ({ launch, native }) => {
  const { page } = await launch()
  await saveToGallery(page, 'Zoé')
  await expect.poll(() => native.files()).toEqual(['Zoé.cardconjurer', 'Zoé.jpg'])

  // un dossier copié depuis un autre appareil, avec sa propre carte
  const other = { ...native.readJson('Zoé.cardconjurer'), key: 'Ember' }
  native.addFolder('usb', 'USB/Cards', { 'Ember.cardconjurer': JSON.stringify(other) })
  native.pick = 'usb'

  await openGallery(page)
  await page.locator('[data-action="change-folder"]').click()

  await expect(galleryCard(page, 'Ember')).toHaveCount(1)
  await expect(galleryCard(page, 'Zoé')).toHaveCount(1)
  expect(native.current).toBe('usb')
  expect(native.files('usb')).toEqual(['Ember.cardconjurer', 'Zoé.cardconjurer', 'Zoé.jpg'])
  // le dossier d'origine garde ses fichiers
  expect(native.files('app')).toEqual(['Zoé.cardconjurer', 'Zoé.jpg'])
})

test('Import File accepts several card files at once', async ({ launch, native }) => {
  const { page } = await launch()
  await saveToGallery(page, 'Zoé')
  await expect.poll(() => cardFiles(native)).toEqual(['Zoé.cardconjurer'])
  const saved = native.readJson('Zoé.cardconjurer')
  const file = (key) => ({ name: `${key}.cardconjurer`, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...saved, key })) })

  await openGallery(page)
  await page.locator('[data-action="import-files"]').setInputFiles([file('Ember'), file('Tide')])

  await expect(galleryCard(page, 'Ember')).toHaveCount(1)
  await expect(galleryCard(page, 'Tide')).toHaveCount(1)
  expect(cardFiles(native)).toEqual(['Ember.cardconjurer', 'Tide.cardconjurer', 'Zoé.cardconjurer'])
})

test('Import File keeps the cards it saved when one of them cannot be written', async ({ launch, native }) => {
  const { page } = await launch()
  await saveToGallery(page, 'Zoé')
  await expect.poll(() => cardFiles(native)).toEqual(['Zoé.cardconjurer'])
  const saved = native.readJson('Zoé.cardconjurer')
  const file = (key) => ({ name: `${key}.cardconjurer`, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...saved, key })) })
  native.refuse = 'Tide.cardconjurer'

  await openGallery(page)
  const input = page.locator('[data-action="import-files"]')
  await input.setInputFiles([file('Ember'), file('Tide'), file('Ash')])

  await expect(galleryCard(page, 'Ember')).toHaveCount(1)
  await expect(galleryCard(page, 'Ash')).toHaveCount(1)
  await expect(galleryCard(page, 'Tide')).toHaveCount(0)
  expect(cardFiles(native)).toEqual(['Ash.cardconjurer', 'Ember.cardconjurer', 'Zoé.cardconjurer'])
  // le champ est vidé : choisir à nouveau les mêmes fichiers relance l'import
  await expect(input).toHaveValue('')
})

test('a Vault card of an earlier version takes the place of the new images', async ({ launch, native }) => {
  const { page } = await launch()
  await saveToGallery(page, 'Zoé')
  await expect.poll(() => cardFiles(native)).toEqual(['Zoé.cardconjurer'])
  const saved = native.readJson('Zoé.cardconjurer')
  // la case force/endurance d'avant la 1.3.0 : une petite image, ici déplacée de 1 %
  const box = { x: 1560 / 2010 + 0.01, y: 2494 / 2814, width: 347 / 2010, height: 172 / 2814 }
  const crown = { x: 0, y: 0, width: 0.5, height: 0.5 }
  saved.data.frames = [
    { name: 'White Power/Toughness', src: '/img/frames/vault/pt/w.png', masks: [], bounds: box },
    { name: 'White Legendary Crown', src: '/img/frames/vault/crown/w.png', masks: [], bounds: crown },
  ]
  await openGallery(page)
  await page.locator('[data-action="import-files"]').setInputFiles([
    { name: 'Ember.cardconjurer', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...saved, key: 'Ember' })) },
  ])
  await galleryCard(page, 'Ember').locator('[data-action="edit"]').click()

  await expect.poll(() => page.evaluate(() => card.frames.length)).toBe(2)
  const [pt, resized] = await page.evaluate(() => card.frames.map((frame) => frame.bounds))
  // l'image du site couvre toute la carte ; le déplacement est gardé
  expect(pt.x).toBeCloseTo(0.01)
  expect([pt.y, pt.width, pt.height]).toEqual([0, 1, 1])
  // une taille changée à la main reste telle quelle
  expect(resized).toEqual(crown)
})
