// Carte en cours : chargement, sauvegarde automatique, nouvelle carte, dos de carte.
import { $, waitFor } from './dom.js';
import { dialog } from './dialog.js';
import { applyRotation } from './render.js';

/* ------------------------------------------------------------------
 * Une carte peut venir de quelqu'un d'autre : elle ne doit rien exécuter dans
 * l'appli, qui a accès aux commandes natives. Le moteur charge les scripts
 * qu'elle nomme et affiche ses noms en HTML : ne garder que les scripts de
 * cadres livrés avec l'appli, et des noms sans balise.
 * ------------------------------------------------------------------ */
var FRAME_SCRIPT = /^\/js\/frames\/[\w-]+\.js$/;
function isFrameScript(path) { return typeof path === 'string' && FRAME_SCRIPT.test(path); }
function plainName(item) {
	if (item && item.name) item.name = String(item.name).replaceAll('<', '');
}
function disarm(card) {
	if (!isFrameScript(card.onload)) card.onload = null;
	card.manaSymbols = card.manaSymbols.filter(isFrameScript);
	Object.values(card.text).forEach(plainName);
	card.frames.forEach(function (frame) {
		plainName(frame);
		(frame.masks || []).forEach(plainName);
	});
}

/* ------------------------------------------------------------------
 * Pack Vault : le site a remplacé les images de ces éléments, avec une autre
 * place sur la carte. Une carte enregistrée avant garde l'ancienne place :
 * lui donner la nouvelle, décalée comme l'élément avait été déplacé.
 * Éléments : [ancienne place, nouvelle place], en pixels (carte de 2010 × 2814).
 * ------------------------------------------------------------------ */
var VAULT_PLACES = {
	pt: [[1560, 2494, 347, 172], [0, 0, 2010, 2814]],
	crown: [[127, 0, 1763, 60], [-88, -80, 2187, 2975]],
	stamp: [[850, 2541, 310, 132], [835, 2507, 341, 151]],
};
function updateVaultPlace(frame) {
	var part = /^\/img\/frames\/vault\/(pt|crown|stamp)\//.exec(frame.src);
	if (!part || !frame.bounds) return;
	var was = VAULT_PLACES[part[1]][0], now = VAULT_PLACES[part[1]][1], b = frame.bounds;
	if (b.width !== was[2] / 2010 || b.height !== was[3] / 2814) return;
	frame.bounds = { x: b.x + (now[0] - was[0]) / 2010, y: b.y + (now[1] - was[1]) / 2814, width: now[2] / 2010, height: now[3] / 2814 };
	delete frame.ogBounds;
}

/* ------------------------------------------------------------------
 * Loading a card object into the editor (shared by gallery, presets,
 * imports and autosave). Mirrors the engine's loadCard().
 * ------------------------------------------------------------------ */
window.loadCardFromObject = async function (obj) {
	if (!obj) return;
	$('#frame-list').innerHTML = null;
	window.card = JSON.parse(JSON.stringify(obj));
	card.text = card.text || {};
	card.frames = card.frames || [];
	card.manaSymbols = card.manaSymbols || [];
	disarm(card);
	card.frames.forEach(updateVaultPlace);
	$('#info-number').value = card.infoNumber || '';
	$('#info-rarity').value = card.infoRarity || '';
	$('#info-set').value = card.infoSet || '';
	$('#info-language').value = card.infoLanguage || '';
	$('#info-note').value = card.infoNote || '';
	$('#info-year').value = card.infoYear || new Date().getFullYear();
	artistEdited(card.infoArtist || '');
	var textKeys = Object.keys(card.text);
	if (textKeys.length) {
		if (selectedTextIndex >= textKeys.length) window.selectedTextIndex = 0;
		$('#text-editor').value = card.text[textKeys[selectedTextIndex]].text || '';
		$('#text-editor-font-size').value = card.text[textKeys[selectedTextIndex]].fontSize || 0;
		loadTextOptions(card.text);
	} else {
		$('#text-options').innerHTML = '';
		$('#text-editor').value = '';
	}
	$('#art-x').value = scaleX(card.artX) - scaleWidth(card.marginX);
	$('#art-y').value = scaleY(card.artY) - scaleHeight(card.marginY);
	$('#art-zoom').value = card.artZoom * 100;
	$('#art-rotate').value = card.artRotate || 0;
	uploadArt(card.artSource);
	$('#setSymbol-x').value = scaleX(card.setSymbolX) - scaleWidth(card.marginX);
	$('#setSymbol-y').value = scaleY(card.setSymbolY) - scaleHeight(card.marginY);
	$('#setSymbol-zoom').value = card.setSymbolZoom * 100;
	uploadSetSymbol(card.setSymbolSource);
	$('#watermark-x').value = scaleX(card.watermarkX) - scaleWidth(card.marginX);
	$('#watermark-y').value = scaleY(card.watermarkY) - scaleHeight(card.marginY);
	$('#watermark-zoom').value = card.watermarkZoom * 100;
	$('#watermark-opacity').value = card.watermarkOpacity * 100;
	$('#rounded-corners').checked = !card.noCorners;
	uploadWatermark(card.watermarkSource);
	$('#serial-number').value = card.serialNumber || '';
	$('#serial-total').value = card.serialTotal || '';
	$('#serial-x').value = card.serialX || 172;
	$('#serial-y').value = card.serialY || 1383;
	$('#serial-scale').value = card.serialScale || 1;
	serialInfoEdited();
	card.frames.reverse();
	card.frames.forEach(function (item) { addFrame([], item); });
	card.frames.reverse();
	if (card.onload) await loadScript(card.onload);
	card.manaSymbols.forEach(function (item) { loadScript(item); });
	var resized = false;
	canvasList.forEach(function (name) {
		var c = window[name + 'Canvas'];
		if (c.width != card.width * (1 + card.marginX) || c.height != card.height * (1 + card.marginY)) {
			sizeCanvas(name);
			resized = true;
		}
	});
	if (resized) {
		drawTextBuffer();
		drawFrames();
		bottomInfoEdited();
		watermarkEdited();
	}
	applyRotation(card.csRotation || 0);
};

/* ------------------------------------------------------------------
 * Autosave of the card being edited
 * ------------------------------------------------------------------ */
var autosaveTimer = null, lastAutosave = '', autosaveReady = false;
export function scheduleAutosave() {
	if (!autosaveReady) return;
	clearTimeout(autosaveTimer);
	autosaveTimer = setTimeout(doAutosave, 1500);
}
function doAutosave() {
	var json;
	try { json = JSON.stringify(serializeCard()); } catch { return; }
	if (json === lastAutosave) return;
	lastAutosave = json;
	CardStore.setState('autosave', { json: json, key: window.currentCardKey || null, time: Date.now() }).catch(function () {});
}
// Rouvre la carte en cours au dernier arrêt de l'appli.
export async function restoreAutosave() {
	var saved = await CardStore.getState('autosave').catch(function () { return null; });
	if (!saved || !saved.json) return;
	try {
		window.currentCardKey = saved.key || null;
		lastAutosave = saved.json;
		await loadCardFromObject(JSON.parse(saved.json));
	} catch (e) { console.warn('autosave restore failed', e); }
}
export function startAutosave() { autosaveReady = true; }
window.addEventListener('pagehide', function () { if (autosaveReady) doAutosave(); });
document.addEventListener('visibilitychange', function () { if (document.hidden && autosaveReady) doAutosave(); });

window.newCard = async function (action) {
	if (action !== 'cardback' && !(await dialogConfirm('Start a new card', 'The current card will be cleared (save it to your gallery first if you want to keep it).', 'New card'))) return;
	autosaveReady = false;
	clearTimeout(autosaveTimer);
	await CardStore.delState('autosave').catch(function () {});
	try { sessionStorage.setItem('cs-after-load', action || 'new'); } catch { /* ignore */ }
	location.reload();
};
window.createCardBack = async function () {
	var r = await dialog({
		title: 'Create card back',
		text: 'Save the current card (the front) to your gallery before starting its back?',
		ok: 'Save, then create back', extra: 'Create back without saving', cancel: 'Cancel'
	});
	if (r === null) return;
	if (r !== 'extra') {
		var key = await saveToGallery();
		if (!key) return;
	}
	newCard('cardback');
};
export async function applyCardBack() {
	var group = $('#selectFrameGroup');
	group.value = 'Misc-2';
	await loadScript('/js/frames/groupMisc-2.js');
	await waitFor(function () { return pendingScripts === 0; });
	var pack = $('#selectFramePack');
	pack.value = 'Cardback';
	await loadScript('/js/frames/packCardback.js');
	await waitFor(function () { return availableFrames[0] && availableFrames[0].name === 'Cardback' && $('#frame-picker .frame-option'); });
	if (card.version !== 'cardback') $('#loadFrameVersion').click();
	await waitFor(function () { return card.version === 'cardback'; }, 4000).catch(function () {});
	addFrame();
	notify('Card back ready: change the art, frame or text as you like.', 4);
}
