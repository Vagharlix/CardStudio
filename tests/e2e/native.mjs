// Remplaçant des commandes natives (src-tauri/src/lib.rs et library.rs) pour
// les tests : les dossiers de la galerie, l'état et les fichiers enregistrés
// vivent côté Node, donc ils survivent à un redémarrage de l'appli (nouveau
// contexte, stockage du webview vide) et les tests peuvent les lire.
import { test as base, expect } from '@playwright/test'

export { expect }

export const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'

export class Native {
  constructor() {
    this.folders = { app: new Map() }
    this.labels = { app: 'Documents/Card Studio' }
    this.current = 'app'
    this.state = new Map()
    // fichiers passés à save_file : { name, kind: 'base64' | 'binary', bytes }
    this.saved = []
    // dossier rendu par le sélecteur de dossier (library_pick), ou null
    this.pick = null
    // nom de fichier dont l'écriture échoue (disque plein, accès refusé), ou null
    this.refuse = null
    this.clock = 1
  }

  folder(token) {
    const files = this.folders[token]
    if (!files) throw new Error(`unknown folder ${token}`)
    return files
  }

  addFolder(token, label, files = {}) {
    this.folders[token] = new Map(Object.entries(files).map(([name, text]) => [name, this.entry(Buffer.from(text))]))
    this.labels[token] = label
  }

  entry(bytes) {
    return { bytes, modified: this.clock++ }
  }

  // noms de fichiers d'un dossier, triés
  files(token = this.current) {
    return [...this.folder(token).keys()].sort()
  }

  readJson(name, token = this.current) {
    return JSON.parse(this.folder(token).get(name).bytes.toString('utf8'))
  }

  handle(cmd, args, headers) {
    switch (cmd) {
      case 'library_info':
        return { token: this.current, label: this.labels[this.current], backup: null }
      case 'library_list':
        return [...this.folder(args.at)].map(([name, f]) => ({ name, size: f.bytes.length, modified: f.modified }))
      case 'library_read': {
        const f = this.folder(args.at).get(args.name)
        if (!f) throw new Error(`${args.name}: not found`)
        return args.base64 ? f.bytes.toString('base64') : f.bytes.toString('utf8')
      }
      case 'library_write': {
        if (args.name === this.refuse) throw new Error(`${args.name}: access denied`)
        const bytes = args.base64 != null ? Buffer.from(args.base64, 'base64') : Buffer.from(args.text, 'utf8')
        this.folder(args.at).set(args.name, this.entry(bytes))
        return null
      }
      case 'library_delete':
        this.folder(args.at).delete(args.name)
        return null
      case 'library_pick':
        return this.pick && { token: this.pick, label: this.labels[this.pick] }
      case 'library_use':
        this.folder(args.token)
        this.current = args.token
        return null
      case 'library_backup_sync':
      case 'open_url':
        return null
      case 'state_get':
        return this.state.has(args.key) ? this.state.get(args.key) : null
      case 'state_set':
        if (args.value == null) this.state.delete(args.key)
        else this.state.set(args.key, args.value)
        return null
      case 'save_file': {
        const name = decodeURIComponent(headers['x-file-name'] || '')
        const kind = args.binary != null ? 'binary' : 'base64'
        this.saved.push({ name, kind, bytes: Buffer.from(args.binary ?? args.data, 'base64') })
        return `Downloads/${name}`
      }
      default:
        throw new Error(`unknown command ${cmd}`)
    }
  }
}

// côté page : window.__TAURI__ appelle le remplaçant ; un corps binaire
// (Uint8Array, comme save_file sur PC) passe en base64 et reste reconnaissable
function installStandIn() {
  const toBase64 = (bytes) => {
    let bin = ''
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
    return btoa(bin)
  }
  window.__TAURI__ = {
    core: {
      invoke: async (cmd, args, options) => {
        const payload = args instanceof Uint8Array ? { binary: toBase64(args) } : args || {}
        const result = await window.__native(cmd, payload, (options && options.headers) || {})
        if (result.error) throw result.error
        return result.value
      },
    },
    app: { getVersion: async () => '0.0.0-test' },
  }
}

async function useNative(context, native) {
  await context.exposeFunction('__native', (cmd, args, headers) => {
    try {
      return { value: native.handle(cmd, args, headers) }
    } catch (e) {
      return { error: String(e.message || e) }
    }
  })
  await context.addInitScript(installStandIn)
}

export const test = base.extend({
  // eslint-disable-next-line no-empty-pattern -- Playwright lit les dépendances d'une fixture dans ce motif
  native: async ({}, use) => {
    await use(new Native())
  },
  // ouvre l'appli dans un nouveau contexte (un « lancement ») ; app: false
  // l'ouvre comme dans un navigateur, sans commandes natives
  launch: async ({ browser, native, baseURL }, use) => {
    const contexts = []
    const errors = []
    await use(async ({ app = true, android = false, viewport = { width: 1400, height: 900 } } = {}) => {
      const context = await browser.newContext({
        baseURL,
        viewport,
        serviceWorkers: 'block',
        ...(android ? { userAgent: ANDROID_UA, isMobile: true, hasTouch: true } : {}),
      })
      contexts.push(context)
      if (app) await useNative(context, native)
      const page = await context.newPage()
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto('/')
      await ready(page)
      return { page, context, enableApp: () => useNative(context, native) }
    })
    for (const context of contexts) await context.close()
    expect(errors, 'page errors').toEqual([])
  },
})

// attend que l'appli ait fini de charger (après un goto ou un reload)
export async function ready(page) {
  await page.locator('html.ready').waitFor({ state: 'attached' })
}

// « Save and Update Gallery », sous le nom donné
export async function saveToGallery(page, name, category = '') {
  await page.locator('[data-action="save-to-gallery"]').filter({ visible: true }).first().click()
  // la fenêtre donne le focus au champ du nom juste après s'être ouverte :
  // l'attendre, sinon la saisie suivante peut finir dans ce champ
  const nameField = page.locator('#dialog [data-field="name"]')
  await expect(nameField).toBeFocused()
  await nameField.fill(name)
  if (category) await page.locator('#dialog [data-field="category"]').fill(category)
  await page.locator('#dialog-ok').click()
  await expect(page.locator('#dialog')).toBeHidden()
}

export async function openGallery(page) {
  await page.locator('[data-view="gallery"]').filter({ visible: true }).first().click()
  await expect(page.locator('#view-gallery')).toBeVisible()
}

export function galleryCard(page, key) {
  return page.locator(`#gallery-grid [data-card="${key}"]`)
}
