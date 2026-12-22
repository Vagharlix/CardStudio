// Rendu de la carte : redessin, rotation, infos de collection, export de l'image.
import { $, lsSet } from './dom.js';
import { updateTextOutline } from './text.js';
import { syncSliders } from './sliders.js';
import { scheduleAutosave } from './card.js';

/* ------------------------------------------------------------------
 * Rendering: coalesce redraws to one per animation frame
 * ------------------------------------------------------------------ */
var engineDrawCard = window.drawCard;
var drawPending = false;
var rotation = 0;
export function cardRotation() { return rotation; }
window.drawCardNow = function () {
	drawPending = false;
	engineDrawCard();
	afterDraw();
};
window.drawCard = function () {
	if (drawPending) return;
	drawPending = true;
	var fire = function () { if (drawPending) drawCardNow(); };
	requestAnimationFrame(fire);
	setTimeout(fire, 120); // in case animation frames are throttled
};
// Faster text refresh than the engine's 500 ms debounce.
window.drawTextBuffer = function () {
	clearTimeout(writingText);
	window.writingText = setTimeout(drawText, 90);
};
// Script loads are tracked so we know when a frame pack is ready.
window.pendingScripts = 0;
window.loadScript = function (scriptPath) {
	return new Promise(function (resolve) {
		var script = document.createElement('script');
		script.type = 'text/javascript';
		window.pendingScripts++;
		script.onload = function () { window.pendingScripts--; resolve(true); };
		script.onerror = function () { window.pendingScripts--; notify('A frame file failed to load: ' + scriptPath, 6); resolve(false); };
		script.src = scriptPath;
		document.head.appendChild(script);
	});
};

function afterDraw() {
	if (rotation) paintRotatedPreview();
	syncSliders();
	updateTextOutline();
	scheduleAutosave();
}

/* ------------------------------------------------------------------
 * Rotate frame (view and export rotated by 90° steps)
 * ------------------------------------------------------------------ */
function setPreviewSize() {
	var landscape = rotation % 180 !== 0;
	var w = landscape ? 1407 : 1005, h = landscape ? 1005 : 1407;
	if (previewCanvas.width !== w || previewCanvas.height !== h) {
		previewCanvas.width = w;
		previewCanvas.height = h;
	}
	previewCanvas.style.aspectRatio = w + ' / ' + h;
}
function paintRotatedPreview() {
	var ctx = previewContext;
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
	ctx.translate(previewCanvas.width / 2, previewCanvas.height / 2);
	ctx.rotate(rotation * Math.PI / 180);
	var landscape = rotation % 180 !== 0;
	var dw = landscape ? previewCanvas.height : previewCanvas.width;
	var dh = landscape ? previewCanvas.width : previewCanvas.height;
	ctx.drawImage(cardCanvas, -dw / 2, -dh / 2, dw, dh);
	ctx.restore();
}
export function applyRotation(r) {
	rotation = ((r || 0) % 360 + 360) % 360;
	card.csRotation = rotation;
	setPreviewSize();
	$('#rotateFrame').textContent = rotation ? 'Rotate Frame (' + rotation + '°)' : 'Rotate Frame';
	drawCard();
}
window.rotateFrame = function () { applyRotation(rotation + 90); };
window.exportCanvas = function () {
	if (!rotation) return cardCanvas;
	var c = document.createElement('canvas');
	var landscape = rotation % 180 !== 0;
	c.width = landscape ? cardCanvas.height : cardCanvas.width;
	c.height = landscape ? cardCanvas.width : cardCanvas.height;
	var ctx = c.getContext('2d');
	ctx.translate(c.width / 2, c.height / 2);
	ctx.rotate(rotation * Math.PI / 180);
	ctx.drawImage(cardCanvas, -cardCanvas.width / 2, -cardCanvas.height / 2);
	return c;
};

/* ------------------------------------------------------------------
 * Transparency highlight, branding, downloads
 * ------------------------------------------------------------------ */
window.toggleCardBackgroundColor = function (on) {
	previewCanvas.classList.toggle('show-transparency', !!on);
	lsSet('cs-transparency', on ? '1' : '0');
};
var engineLoadBottomInfo = window.loadBottomInfo;
window.loadBottomInfo = function (textObjects) {
	Object.keys(textObjects || {}).forEach(function (k) {
		var t = textObjects[k];
		if (t && typeof t.text === 'string') t.text = t.text.replace(/CardConjurer\.com/gi, '');
	});
	return engineLoadBottomInfo(textObjects);
};

// Collector info: same as the engine, plus the "NOT FOR SALE" / copyright
// lines (optional) and protection against overlapping redraws.
var bottomGen = 0;
window.bottomInfoEdited = async function () {
	var gen = ++bottomGen;
	bottomInfoContext.clearRect(0, 0, bottomInfoCanvas.width, bottomInfoCanvas.height);
	card.infoNumber = $('#info-number').value;
	card.infoRarity = $('#info-rarity').value;
	card.infoSet = $('#info-set').value;
	card.infoLanguage = $('#info-language').value;
	card.infoArtist = $('#info-artist').value;
	card.infoYear = $('#info-year').value;
	card.infoNote = $('#info-note').value;
	if ($('#enableCollectorInfo').checked) {
		var legal = $('#show-legal-lines').checked;
		var entries = Object.entries(card.bottomInfo || {});
		for (var i = 0; i < entries.length; i++) {
			if (gen !== bottomGen) return;
			var t = entries[i][1];
			if (!t || typeof t.text !== 'string') continue;
			if (/cardconjurer\.com/i.test(t.text)) continue;
			if (!legal && /NOT FOR SALE|Wizards of the Coast/.test(t.text)) continue;
			t.name = entries[i][0];
			await writeText(t, bottomInfoContext);
		}
	}
	if (gen === bottomGen) drawCard();
};

async function flushRender() {
	if (writingText) {
		clearTimeout(writingText);
		window.writingText = null;
		try { await drawText(); } catch { /* keep going */ }
	}
	drawCardNow();
}
window.flushRender = flushRender;
function canvasToBlob(canvas, type, quality) {
	return new Promise(function (resolve) { canvas.toBlob(resolve, type, quality); });
}
window.downloadCard = async function (alt, jpeg) {
	await flushRender();
	var artistMissing = (card.infoArtist || '').replace(/ /g, '') === '' && card.artSource && card.artSource.indexOf('/img/blank.png') === -1 && card.artZoom != 0;
	if (artistMissing) notify('Tip: credit the artist in the Art tab.', 4);
	var name = getCardName() || 'card';
	var blob = await canvasToBlob(exportCanvas(), jpeg ? 'image/jpeg' : 'image/png', jpeg ? 0.92 : undefined);
	await saveBlob(name + (jpeg ? '.jpg' : '.png'), blob);
};
window.renderCurrentCard = async function () {
	await flushRender();
	var full = exportCanvas();
	var image = await canvasToBlob(full, 'image/jpeg', 0.95);
	var t = document.createElement('canvas');
	t.width = 320;
	t.height = Math.round(320 * full.height / full.width);
	var tctx = t.getContext('2d');
	tctx.imageSmoothingQuality = 'high';
	tctx.drawImage(full, 0, 0, t.width, t.height);
	return { image: image, thumb: t.toDataURL('image/jpeg', 0.85) };
};

/* ------------------------------------------------------------------
 * Fonts: make sure card fonts are ready before drawing text
 * ------------------------------------------------------------------ */
export function preloadCardFonts() {
	if (!document.fonts || !document.fonts.load) return Promise.resolve();
	var fams = ['belerenb', 'belerenbsc', 'mplantin', 'mplantini', 'gothammedium', 'gothambold', 'matrix', 'matrixb', 'plantinsemibold'];
	return Promise.all(fams.map(function (f) { return document.fonts.load('40px "' + f + '"').catch(function () {}); }));
}
