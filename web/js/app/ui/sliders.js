// Curseurs à côté des champs de position et de taille.
import { $ } from './dom.js';

/* ------------------------------------------------------------------
 * Sliders next to every position / size field
 * ------------------------------------------------------------------ */
var W = function () { return card.width || 2010; }, H = function () { return card.height || 2814; };
var sliderDefs = {
	'art-x': function () { return [-W(), W(), 1]; },
	'art-y': function () { return [-H(), H(), 1]; },
	'art-zoom': function () { return [1, 500, 0.1]; },
	'art-rotate': function () { return [0, 360, 0.5]; },
	'setSymbol-x': function () { return [0, W(), 1]; },
	'setSymbol-y': function () { return [0, H(), 1]; },
	'setSymbol-zoom': function () { return [1, 400, 0.1]; },
	'watermark-x': function () { return [-W() / 2, W(), 1]; },
	'watermark-y': function () { return [-H() / 2, H(), 1]; },
	'watermark-zoom': function () { return [1, 400, 0.1]; },
	'watermark-opacity': function () { return [0, 100, 1]; },
	'serial-x': function () { return [0, W(), 1]; },
	'serial-y': function () { return [0, H(), 1]; },
	'serial-scale': function () { return [0.1, 3, 0.01]; },
	'tb-x': function () { return [-W() / 4, W(), 1]; },
	'tb-y': function () { return [-H() / 4, H(), 1]; },
	'tb-w': function () { return [10, W(), 1]; },
	'tb-h': function () { return [10, H(), 1]; },
	'text-editor-font-size': function () { return [-80, 80, 1]; },
	'frame-editor-x': function () { return [-W(), W(), 1]; },
	'frame-editor-y': function () { return [-H(), H(), 1]; },
	'frame-editor-width': function () { return [1, 2 * W(), 1]; },
	'frame-editor-height': function () { return [1, 2 * H(), 1]; },
	'frame-editor-opacity': function () { return [0, 100, 1]; },
	'textbox-editor-x': function () { return [-W() / 4, W(), 1]; },
	'textbox-editor-y': function () { return [-H() / 4, H(), 1]; },
	'textbox-editor-width': function () { return [10, W(), 1]; },
	'textbox-editor-height': function () { return [10, H(), 1]; }
};
var sliders = [];
function syncSlider(p) {
	var d = p.def(), v = Number.parseFloat(p.input.value), min = d[0], max = d[1];
	if (d[2] >= 1) { min = Math.floor(min); max = Math.ceil(max); } // whole-number steps from a whole-number start
	if (Number.isFinite(v)) {
		if (v < min) min = Math.floor(v - Math.abs(v) * 0.25 - 1);
		if (v > max) max = Math.ceil(v * 1.25 + 1);
	}
	if (!p.active) {
		if (+p.range.min !== min) p.range.min = min;
		if (+p.range.max !== max) p.range.max = max;
		p.range.step = d[2];
		if (Number.isFinite(v) && +p.range.value !== v) p.range.value = v;
	}
}
export function syncSliders() {
	for (var i = 0; i < sliders.length; i++) {
		if (sliders[i].input.offsetParent !== null) syncSlider(sliders[i]);
	}
}
window.syncSliders = syncSliders;
function attachSlider(id) {
	var input = document.getElementById(id);
	if (!input || input.dataset.slider) return;
	input.dataset.slider = '1';
	input.setAttribute('inputmode', 'decimal');
	var range = document.createElement('input');
	range.type = 'range';
	range.className = 'slider';
	range.setAttribute('aria-label', (input.closest('label, div') || input).textContent.trim() || id);
	input.insertAdjacentElement('afterend', range);
	input.parentElement.classList.add('has-slider');
	var p = { input: input, range: range, def: sliderDefs[id], active: false };
	range.addEventListener('pointerdown', function () { p.active = true; });
	['pointerup', 'pointercancel', 'change', 'blur'].forEach(function (ev) {
		range.addEventListener(ev, function () { p.active = false; syncSlider(p); });
	});
	range.addEventListener('input', function () {
		input.value = range.value;
		// fields use oninput (inline) or onchange (set by the engine)
		input.dispatchEvent(new Event(input.oninput ? 'input' : 'change', { bubbles: true }));
	});
	input.addEventListener('input', function () { syncSlider(p); });
	input.addEventListener('change', function () { syncSlider(p); });
	sliders.push(p);
	syncSlider(p);
}
export function initSliders() {
	Object.keys(sliderDefs).forEach(attachSlider);
	// editors filled by the engine without events
	$('#frame-list').addEventListener('click', function () { setTimeout(syncSliders, 0); });
	$('#text-options').addEventListener('click', function () { setTimeout(fillTextBounds, 0); });
}
