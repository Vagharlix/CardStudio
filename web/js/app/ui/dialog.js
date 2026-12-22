// Fenêtres de dialogue.
import { $, $$ } from './dom.js';
import { getCategories } from './gallery.js';

/* ------------------------------------------------------------------
 * Dialogs (prompt/confirm replacements that work in every webview)
 * ------------------------------------------------------------------ */
var dialogQueue = Promise.resolve();
export function dialog(opts) {
	var run = function () {
		return new Promise(function (resolve) {
			var box = $('#dialog');
			$('#dialog-title').textContent = opts.title || '';
			$('#dialog-text').textContent = opts.text || '';
			$('#dialog-text').classList.toggle('hidden', !opts.text);
			var fields = $('#dialog-fields');
			fields.innerHTML = '';
			(opts.fields || []).forEach(function (f) {
				var label = document.createElement('label');
				label.className = 'labeled';
				var span = document.createElement('span');
				span.textContent = f.label;
				label.appendChild(span);
				var input = document.createElement('input');
				input.className = 'input';
				input.type = f.type || 'text';
				input.value = f.value || '';
				input.dataset.field = f.id;
				if (f.placeholder) input.placeholder = f.placeholder;
				if (f.list && f.list.length) {
					var dl = document.createElement('datalist');
					dl.id = 'dl-' + f.id;
					f.list.forEach(function (v) { var o = document.createElement('option'); o.value = v; dl.appendChild(o); });
					label.appendChild(dl);
					input.setAttribute('list', dl.id);
				}
				label.appendChild(input);
				fields.appendChild(label);
			});
			var ok = $('#dialog-ok'), cancel = $('#dialog-cancel');
			ok.textContent = opts.ok || 'OK';
			cancel.textContent = opts.cancel || 'Cancel';
			cancel.classList.toggle('hidden', opts.cancel === false);
			var extra = $('#dialog-extra');
			if (extra) extra.remove();
			if (opts.extra) {
				extra = document.createElement('button');
				extra.type = 'button';
				extra.id = 'dialog-extra';
				extra.className = 'input';
				extra.textContent = opts.extra;
				cancel.after(extra);
			}
			function close(result) {
				box.classList.add('hidden');
				ok.onclick = cancel.onclick = null;
				if (extra) extra.onclick = null;
				document.removeEventListener('keydown', onKey, true);
				resolve(result);
			}
			function values() {
				var v = {};
				$$('input', fields).forEach(function (i) { v[i.dataset.field] = i.value; });
				return v;
			}
			function onKey(e) {
				if (e.key === 'Escape') { e.preventDefault(); close(null); }
				if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); close(values()); }
			}
			ok.onclick = function () { close(values()); };
			cancel.onclick = function () { close(null); };
			if (extra) extra.onclick = function () { close('extra'); };
			document.addEventListener('keydown', onKey, true);
			box.classList.remove('hidden');
			var first = $('input', fields);
			setTimeout(function () { (first || ok).focus(); if (first) first.select(); }, 30);
		});
	};
	var p = dialogQueue.then(run);
	dialogQueue = p.catch(function () {});
	return p;
}
window.dialog = dialog;
window.dialogConfirm = function (title, text, okLabel) {
	return dialog({ title: title, text: text, ok: okLabel || 'OK' }).then(function (r) { return r !== null; });
};
window.askCardName = async function (defaultName) {
	var cats = await getCategories();
	var current = window.currentCardKey ? await CardStore.get(window.currentCardKey) : null;
	var r = await dialog({
		title: 'Save to gallery',
		fields: [
			{ id: 'name', label: 'Card name', value: (current && current.key) || defaultName || 'My card' },
			{ id: 'category', label: 'Category (optional)', value: (current && current.category) || '', list: cats, placeholder: 'ex: My set, Commander deck...' }
		],
		ok: 'Save'
	});
	if (!r || !r.name || !r.name.trim()) return null;
	return { name: r.name.trim(), category: (r.category || '').trim() };
};
// The engine uses confirm() for big uploads; keep it but never block the app.
window.confirm = (function (nativeConfirm) {
	return function (msg) { try { return nativeConfirm.call(window, msg); } catch { return true; } };
})(window.confirm);
