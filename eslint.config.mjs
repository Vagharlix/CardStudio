// ESLint : le code de l'appli (web/js/app), les scripts et le bot des issues.
// Le moteur importé et les packs de cadres ne sont pas analysés.
import js from '@eslint/js'
import globals from 'globals'

const declare = (names, access) => Object.fromEntries(names.map((name) => [name, access]))

// globales du moteur importé (creator-23.js, main-1.js) : fonctions, états, et
// canvas créés par sizeCanvas() sous window[nom + 'Canvas']
const ENGINE_READ = [
  'addFrame', 'artEdited', 'artistEdited', 'availableFrames', 'bottomInfoCanvas', 'bottomInfoContext',
  'canvasList', 'cardCanvas', 'drawFrames', 'drawText', 'getCardName', 'getSetSymbolWatermark', 'notify',
  'previewCanvas', 'previewContext', 'scaleHeight', 'scaleWidth', 'scaleX', 'scaleY', 'serialInfoEdited',
  'setSymbol', 'setSymbolEdited', 'sizeCanvas', 'textEdited', 'uploadArt', 'uploadSetSymbol', 'uploadWatermark',
  'watermarkEdited', 'writeText',
]
// états du moteur que l'appli réécrit, toujours par window.<nom>
const ENGINE_STATE = ['card', 'selectedTextIndex', 'writingText']
// fonctions et données que nos fichiers exposent sur window (ou remplacent dans le moteur)
const APP = [
  'CS_DATA', 'CardStore', 'askCardName', 'blobToBase64', 'bottomInfoEdited', 'dialogConfirm', 'drawCard',
  'drawCardNow', 'drawTextBuffer', 'exportCanvas', 'fillTextBounds', 'loadAvailableCards', 'loadCard',
  'loadCardFromObject', 'loadFramePack', 'loadScript', 'loadTextOptions', 'migrateLocalStorageCards', 'newCard',
  'pendingScripts', 'refreshPresetList', 'renderCurrentCard', 'renderGallery', 'renderPrintList', 'renderWatermarkGallery',
  'saveBlob', 'saveCard', 'saveToGallery', 'serializeCard', 'setDragTarget', 'showView', 'toggleCardBackgroundColor',
]

export default [
  { ignores: ['web/js/*.js', 'web/js/frames/**', 'web/js/app/generated.js', 'web/js/app/custom-frames.js', 'src-tauri/**', 'node_modules/**'] },
  js.configs.recommended,
  {
    files: ['web/js/app/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: { ...globals.browser, ...declare(ENGINE_READ, 'readonly'), ...declare(ENGINE_STATE, 'readonly'), ...declare(APP, 'readonly') },
    },
  },
  {
    // l'interface est en modules ES ; les autres fichiers sont des scripts classiques
    files: ['web/js/app/ui.js', 'web/js/app/ui/**/*.js'],
    languageOptions: { sourceType: 'module' },
  },
  {
    files: ['scripts/**/*.mjs', '.github/scripts/**/*.mjs', 'eslint.config.mjs', 'playwright.config.mjs'],
    languageOptions: { sourceType: 'module', globals: { ...globals.node } },
  },
  {
    // les fonctions passées à page.evaluate() s'exécutent dans la page
    files: ['tests/**/*.mjs'],
    languageOptions: {
      sourceType: 'module',
      globals: { ...globals.node, ...globals.browser, ...declare(['availableFrames', 'card', 'loadScript', 'pendingScripts', 'previewCanvas', 'previewContext', 'uploadSetSymbol', 'watermark'], 'readonly') },
    },
  },
]
