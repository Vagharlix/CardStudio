// Texte sélectionné (position, taille, contour) et barre de symboles.
import { $, escapeHtml, num, setNum } from './dom.js';
import { cardRotation } from './render.js';
import { currentDragTarget } from './drag.js';
import { syncSliders } from './sliders.js';

export function selectedText() {
	var keys = Object.keys((card && card.text) || {});
	if (!keys.length) return null;
	return card.text[keys[Math.min(selectedTextIndex, keys.length - 1)]];
}
// Redraw the text right away (dragging), never more than one pass at a time.
var textDrawBusy = false, textDrawAgain = false;
export function drawTextSoon() {
	if (textDrawBusy) { textDrawAgain = true; return; }
	textDrawBusy = true;
	clearTimeout(writingText);
	void Promise.resolve().then(drawText).catch(function () {}).then(function () {
		textDrawBusy = false;
		if (textDrawAgain) { textDrawAgain = false; drawTextSoon(); }
	});
}

/* ------------------------------------------------------------------
 * Selected text: position / size fields and outline on the card
 * ------------------------------------------------------------------ */
window.fillTextBounds = function () {
	var t = selectedText();
	if (!t) return;
	if (!t.csOrig) t.csOrig = { x: t.x, y: t.y, width: t.width, height: t.height };
	setNum('tb-x', (t.x || 0) * card.width);
	setNum('tb-y', (t.y || 0) * card.height);
	setNum('tb-w', (t.width || 1) * card.width);
	setNum('tb-h', (t.height || 1) * card.height);
	$('#text-editor-font-size').value = Number.parseFloat(t.fontSize) || 0;
	syncSliders();
};
window.textBoundsEdited = function () {
	var t = selectedText();
	if (!t) return;
	t.x = num('tb-x', 0) / card.width;
	t.y = num('tb-y', 0) / card.height;
	t.width = Math.max(1, num('tb-w', card.width)) / card.width;
	t.height = Math.max(1, num('tb-h', card.height)) / card.height;
	drawTextSoon();
	updateTextOutline();
};
window.resetTextBounds = function () {
	var t = selectedText();
	if (!t || !t.csOrig) return;
	t.x = t.csOrig.x; t.y = t.csOrig.y; t.width = t.csOrig.width; t.height = t.csOrig.height;
	t.fontSize = 0;
	fillTextBounds();
	drawTextSoon();
	updateTextOutline();
};
// Remember where each text box was placed by its frame, for "Reset position".
var engineLoadTextOptions = window.loadTextOptions;
window.loadTextOptions = function (textObject, replace) {
	Object.keys(textObject || {}).forEach(function (k) {
		var t = textObject[k];
		if (t && !t.csOrig) t.csOrig = { x: t.x, y: t.y, width: t.width, height: t.height };
	});
	var r = engineLoadTextOptions(textObject, replace);
	setTimeout(fillTextBounds, 0);
	return r;
};
export function updateTextOutline() {
	var el = $('#text-outline');
	if (!el) return;
	var t = (currentDragTarget() === 'text' && cardRotation() === 0 && !card.landscape) ? selectedText() : null;
	if (!t || !previewCanvas.offsetWidth) { el.classList.add('hidden'); return; }
	var cw = cardCanvas.width, ch = cardCanvas.height;
	var x = ((t.x || 0) + card.marginX) * card.width / cw, y = ((t.y || 0) + card.marginY) * card.height / ch;
	var w = (t.width || 1) * card.width / cw, h = (t.height || 1) * card.height / ch;
	el.style.left = (previewCanvas.offsetLeft + x * previewCanvas.offsetWidth) + 'px';
	el.style.top = (previewCanvas.offsetTop + y * previewCanvas.offsetHeight) + 'px';
	el.style.width = (w * previewCanvas.offsetWidth) + 'px';
	el.style.height = (h * previewCanvas.offsetHeight) + 'px';
	el.classList.remove('hidden');
}
window.updateTextOutline = updateTextOutline;

/* ------------------------------------------------------------------
 * Text: quick symbol bar
 * ------------------------------------------------------------------ */
export function initSymbolBar() {
	var bar = $('#symbol-bar');
	var symbols = ['w', 'u', 'b', 'r', 'g', 'purple', 'c', 'x', '1', '2', '3', '4', '5', 't', 'untap', 's', 'e'];
	symbols.forEach(function (s) {
		var b = document.createElement('button');
		b.type = 'button';
		b.title = '{' + s + '}';
		var img = document.createElement('img');
		img.alt = s;
		img.src = '/img/manaSymbols/' + s + '.svg';
		b.appendChild(img);
		b.onclick = function () { insertText('{' + s + '}'); };
		bar.appendChild(b);
	});
	[['{flavor}', 'Flavor'], ['{-}', '—'], ['{i}', 'i'], ['{/i}', '/i'], ['~', '~']].forEach(function (t) {
		var b = document.createElement('button');
		b.type = 'button';
		b.title = t[0];
		b.innerHTML = '<span class="txt">' + escapeHtml(t[1]) + '</span>';
		b.onclick = function () { insertText(t[0]); };
		bar.appendChild(b);
	});
}
function insertText(str) {
	var ta = $('#text-editor');
	var s = ta.selectionStart || 0, e = ta.selectionEnd || 0;
	ta.value = ta.value.slice(0, s) + str + ta.value.slice(e);
	ta.selectionStart = ta.selectionEnd = s + str.length;
	ta.focus();
	textEdited();
}
