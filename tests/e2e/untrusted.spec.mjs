// Une carte reçue de quelqu'un d'autre reste une donnée : rien de ce qu'elle
// contient ne s'exécute dans l'appli, qui a accès aux commandes natives.
import { test, expect, saveToGallery, openGallery, galleryCard } from './native.mjs'

const REMOTE = 'https://scripts.example/run.js'
const MARKUP = '<img src="/missing" onerror="window.ran = true">'
const SYMBOLS = '/js/frames/manaSymbolsOld.js'

// importe une copie de la carte enregistrée, modifiée par change()
async function importCard(page, native, key, change) {
  await saveToGallery(page, 'Zoé')
  await expect.poll(() => native.files('app')).toContain('Zoé.cardconjurer')
  const card = native.readJson('Zoé.cardconjurer')
  change(card.data)
  await openGallery(page)
  await page.locator('[data-action="import-files"]').setInputFiles([
    { name: 'card.cardconjurer', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...card, key })) },
  ])
  await expect(galleryCard(page, key)).toHaveCount(1)
}

// ouvre la carte et attend la fin de ses scripts
async function openCard(page, key) {
  await galleryCard(page, key).locator('[data-action="edit"]').click()
  await expect(page.locator(`script[src="${SYMBOLS}"]`)).not.toHaveCount(0)
  await expect.poll(() => page.evaluate(() => pendingScripts)).toBe(0)
}

const injected = (page) => page.locator('[onerror]')

test('a card file cannot load a script from elsewhere', async ({ launch, native }) => {
  const { page, context } = await launch()
  const asked = []
  await context.route('https://scripts.example/**', (route) => {
    asked.push(route.request().url())
    return route.fulfill({ contentType: 'text/javascript', body: 'window.ran = true' })
  })
  await importCard(page, native, 'Ember', (data) => {
    data.onload = REMOTE
    data.manaSymbols = [REMOTE, '/js/frames/../../js/qrious.min.js', SYMBOLS]
  })
  await openCard(page, 'Ember')

  expect(asked).toEqual([])
  expect(await page.evaluate(() => [card.onload, card.manaSymbols])).toEqual([null, [SYMBOLS]])
})

test('the names inside a card file are shown as text', async ({ launch, native }) => {
  const { page } = await launch()
  await importCard(page, native, 'Ember', (data) => {
    data.manaSymbols = [SYMBOLS]
    // un tableau devient aussi du texte quand le moteur l'affiche
    data.text = { title: { ...data.text.title, name: [MARKUP] } }
    data.frames = [{ name: MARKUP, src: '/img/black.png', masks: [{ name: MARKUP, src: '/img/black.png' }] }]
  })
  await openCard(page, 'Ember')
  await expect(page.locator('#frame-list .frame-element')).toHaveCount(1)
  await page.evaluate(() => document.querySelector('#frame-list .frame-element').click())

  await expect(page.locator('#frame-editor-masks option')).toHaveCount(2)
  await expect(injected(page)).toHaveCount(0)
})

test('a notification shows the name of a card as text', async ({ launch, native }) => {
  const { page } = await launch()
  await importCard(page, native, 'Ember', (data) => {
    data.manaSymbols = [SYMBOLS]
  })
  await openCard(page, 'Ember')
  await saveToGallery(page, MARKUP)
  await page.evaluate((source) => uploadSetSymbol(source), `data:,gatherer.wizards.com http http">${MARKUP}`)

  await expect(page.locator('.notification h4').filter({ hasText: MARKUP })).toHaveCount(2)
  await expect(page.locator('.notification h4').filter({ hasText: 'Gatherer' })).toHaveCount(1)
  await expect(injected(page)).toHaveCount(0)
})

test('a saved Saga still opens with the script of its frame', async ({ launch, native }) => {
  const first = await launch()
  await first.page.evaluate(async () => {
    await loadScript('/js/frames/packSagaRegular.js')
    await document.querySelector('#loadFrameVersion').onclick()
  })
  await expect(first.page.locator('#creator-menu-saga')).toHaveCount(1)
  await saveToGallery(first.page, 'Tide')
  await expect.poll(() => native.files('app')).toContain('Tide.cardconjurer')
  expect(native.readJson('Tide.cardconjurer').data.onload).toBe('/js/frames/versionSaga.js')

  // sans la carte en cours, que l'appli rouvrirait d'elle-même (et que la
  // première fenêtre, encore ouverte, enregistrerait à nouveau)
  await first.context.close()
  native.state.delete('autosave')
  const { page } = await launch()
  await expect(page.locator('#creator-menu-saga')).toHaveCount(0)
  await openGallery(page)
  await galleryCard(page, 'Tide').locator('[data-action="edit"]').click()
  await expect(page.locator('#creator-menu-saga')).toHaveCount(1)
  await expect.poll(() => page.evaluate(() => card.version)).toBe('sagaRegular')
})

// remplit le champ « set code » du filigrane, et note les SVG insérés dans la page
async function askWatermark(page, value) {
  await page.evaluate(() => {
    window.insertedSvg = []
    new MutationObserver((changes) => {
      for (const node of changes.flatMap((change) => [...change.addedNodes])) if (node.localName === 'svg') window.insertedSvg.push(node.outerHTML)
    }).observe(document.body, { childList: true })
  })
  await page.locator('[data-tab="watermark"]').filter({ visible: true }).first().click()
  await page.locator('#watermark-set-code').fill(value)
  await page.locator('#watermark-set-code').press('Enter')
}

test('a watermark from another site is only an image', async ({ launch }) => {
  const { page, context } = await launch()
  await context.route('https://images.example/**', (route) => route.fulfill({
    contentType: 'image/svg+xml',
    headers: { 'access-control-allow-origin': '*' },
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40"/><image href="data:," onerror="window.ran = true"/></svg>',
  }))
  await askWatermark(page, 'https://images.example/logo.svg')

  await expect.poll(() => page.evaluate(() => watermark.complete && watermark.width)).toBe(40)
  expect(await page.evaluate(() => [window.insertedSvg, window.ran])).toEqual([[], undefined])
})

test('a set code gives the symbol shipped with the app, without the network', async ({ launch }) => {
  const { page, context } = await launch()
  const asked = []
  await context.route(/jsdelivr/, (route) => {
    asked.push(route.request().url())
    return route.abort()
  })
  await askWatermark(page, 'WAR')

  // le symbole recadré par le moteur
  await expect.poll(() => page.evaluate(() => watermark.src)).toContain('data:image/svg+xml')
  expect(asked).toEqual([])

  // un champ vidé ou un code mal tapé garde le filigrane en place
  for (const value of ['', 'war.']) {
    await page.locator('#watermark-set-code').fill(value)
    await page.locator('#watermark-set-code').press('Enter')
    expect(await page.evaluate(() => watermark.src)).toContain('data:image/svg+xml')
  }
})
