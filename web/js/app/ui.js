// Interface de Card Studio, par-dessus le moteur de cartes (creator-23.js) :
// démarrage. Chaque module de ui/ expose sur window ce que le HTML et le
// moteur appellent.
import { $, waitFor, lsGet } from './ui/dom.js';
import { preloadCardFonts } from './ui/render.js';
import { initCardGestures } from './ui/drag.js';
import { initSymbolBar } from './ui/text.js';
import { initSliders } from './ui/sliders.js';
import { completeDefaultPack } from './ui/site-frames.js';
import { initWatermarks } from './ui/watermarks.js';
import { restoreAutosave, startAutosave, applyCardBack } from './ui/card.js';
import { initPhoneLayout } from './ui/phone.js';
import './ui/dialog.js';
import './ui/views.js';
import './ui/gallery.js';

/* ------------------------------------------------------------------
 * Init
 * ------------------------------------------------------------------ */
async function init() {
	var after = null;
	try { after = sessionStorage.getItem('cs-after-load'); sessionStorage.removeItem('cs-after-load'); } catch { /* ignore */ }

	toggleCardBackgroundColor($('#highlight-transparencies').checked = lsGet('cs-transparency') !== '0');
	$('#show-legal-lines').checked = lsGet('cs-legal-lines') !== '0';
	initCardGestures();
	initSymbolBar();
	initWatermarks();
	initSliders();
	initPhoneLayout();
	setDragTarget('art');
	var dl = $('#set-code-list');
	((window.CS_DATA && CS_DATA.setCodes) || []).forEach(function (c) { var o = document.createElement('option'); o.value = c; dl.appendChild(o); });
	$('#autoLoadFrameVersion').checked = lsGet('autoLoadFrameVersion') !== 'false';

	await migrateLocalStorageCards().catch(function () {});
	await loadAvailableCards();
	await preloadCardFonts();

	// wait for the default frame pack to be ready
	await waitFor(function () { return $('#frame-picker .frame-option') && card.text && pendingScripts === 0; }, 10000).catch(function () {});
	completeDefaultPack();
	drawTextBuffer();
	bottomInfoEdited();

	if (after === 'cardback') {
		await applyCardBack().catch(function (e) { notify('Could not set up the card back: ' + e.message, 6); });
	} else if (after !== 'new') {
		await restoreAutosave();
	}
	startAutosave();
	var view = (location.hash || '').replace('#', '');
	if (view === 'gallery' || view === 'print') showView(view);
	document.documentElement.classList.add('ready');
}
void init();
