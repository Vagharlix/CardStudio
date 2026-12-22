// Galerie des filigranes.
import { $, $$, escapeHtml } from './dom.js';

/* ------------------------------------------------------------------
 * Watermark gallery
 * ------------------------------------------------------------------ */
var watermarks = [];
export function initWatermarks() {
	var group = 'General';
	var groups = [];
	$$('#watermark-lore option').forEach(function (o) {
		if (o.disabled) { group = o.textContent; groups.push(group); return; }
		watermarks.push({ name: o.textContent, src: o.value, group: group });
	});
	var cat = $('#watermark-category');
	cat.innerHTML = '<option value="">None</option>' + groups.map(function (g) { return '<option>' + escapeHtml(g) + '</option>'; }).join('') +
		'<option value="__sets">Set symbols (by set code)</option>';
	renderWatermarkGallery();
}
// Le moteur insère le SVG dans la page pour le recadrer, ce qui exécuterait le
// code d'un SVG piégé : ne lui confier que les fichiers de l'appli et les codes
// d'extension (assets.js les prend aussi dans l'appli). Une autre
// adresse est chargée comme une image, où rien ne s'exécute.
var engineSetSymbolWatermark = window.getSetSymbolWatermark;
window.getSetSymbolWatermark = function (source) {
	if (/^(\/img\/|[\w-]+$)/.test(source)) engineSetSymbolWatermark(source);
	else if (source.includes('/')) uploadWatermark(source, 'resetWatermark');
};
window.renderWatermarkGallery = function () {
	var q = ($('#watermark-search').value || '').trim().toLowerCase();
	var cat = $('#watermark-category').value;
	var list = [];
	if (cat !== '__sets') {
		list = watermarks.filter(function (w) {
			if (cat && w.group !== cat) return false;
			return !q || w.name.toLowerCase().indexOf(q) !== -1 || w.group.toLowerCase().indexOf(q) !== -1;
		});
	}
	var codes = (window.CS_DATA && CS_DATA.keyrune) || [];
	if (cat === '__sets' || (q && !cat)) {
		var sets = codes.filter(function (c) { return !q || c.indexOf(q) === 0; });
		if (cat !== '__sets') sets = sets.slice(0, 40);
		list = list.concat(sets.map(function (c) { return { name: c.toUpperCase(), src: '/img/keyrune/' + c + '.svg', group: 'Set symbols' }; }));
	}
	var grid = $('#watermark-gallery');
	grid.innerHTML = '';
	if (!list.length) {
		grid.innerHTML = '<p class="hint">No watermark found.</p>';
		return;
	}
	var frag = document.createDocumentFragment();
	list.forEach(function (w) {
		var b = document.createElement('button');
		b.type = 'button';
		b.className = 'watermark-item';
		b.title = w.group + ' — ' + w.name;
		var img = document.createElement('img');
		img.loading = 'lazy';
		img.alt = '';
		img.src = w.src;
		var span = document.createElement('span');
		span.textContent = w.name;
		b.appendChild(img);
		b.appendChild(span);
		b.onclick = function () {
			$$('.watermark-item.selected').forEach(function (x) { x.classList.remove('selected'); });
			b.classList.add('selected');
			getSetSymbolWatermark(w.src);
		};
		frag.appendChild(b);
	});
	grid.appendChild(frag);
};
