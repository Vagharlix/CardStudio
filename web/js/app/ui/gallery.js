// Galerie, presets et liste d'impression.
import { $, escapeHtml } from './dom.js';

/* ------------------------------------------------------------------
 * Gallery, presets and print list
 * ------------------------------------------------------------------ */
export async function getCategories() {
	var list = await CardStore.all();
	var set = {};
	list.forEach(function (e) { if (e.category) set[e.category] = 1; });
	return Object.keys(set).sort(function (a, b) { return a.localeCompare(b); });
}
function fillCategorySelect(select, cats, label) {
	var v = select.value;
	select.innerHTML = '<option value="">' + label + '</option>' + cats.map(function (c) { return '<option>' + escapeHtml(c) + '</option>'; }).join('');
	if (cats.indexOf(v) !== -1) select.value = v;
}
window.saveToGallery = async function () {
	var answer = await askCardName(getCardName());
	if (!answer) return null;
	var data = serializeCard();
	var renders = await renderCurrentCard();
	await CardStore.put({ key: answer.name, data: data, category: answer.category, updated: Date.now(), image: renders.image, thumb: renders.thumb });
	window.currentCardKey = answer.name;
	await loadAvailableCards();
	notify('Gallery updated: "' + answer.name + '".', 3);
	return answer.name;
};
var galleryUrls = [];
async function showLibraryLocation() {
	var location = await CardStore.location().catch(function () { return null; });
	$('#library-bar').classList.toggle('hidden', !location);
	if (!location) return;
	var where = $('#library-where');
	where.innerHTML = '';
	var b = document.createElement('b');
	b.textContent = location.label;
	where.append(location.backup ? 'Saved in the ' : 'Saved as files in ', b);
	if (location.backup) {
		var copy = document.createElement('b');
		copy.textContent = location.backup;
		where.append(', with an automatic copy in ', copy);
	}
	$('#library-hint').textContent = location.backup
		? 'To get your cards on another device or after reinstalling the app, copy the ' + location.backup + ' folder and choose it with Change folder.'
		: 'To get your cards on another device, copy this folder there and choose it with Change folder (or use Import File).';
	var problems = [];
	if (location.lost) problems.push('The folder you chose before cannot be opened any more (moved, deleted, or access removed). Cards are saved in the app storage until you choose a folder again.');
	if (location.backupError) problems.push('The copy in ' + location.backup + ' could not be updated (' + location.backupError + '). Choose a folder with Change folder to keep a copy of your cards outside the app.');
	var warning = $('#library-warning');
	warning.classList.toggle('hidden', !problems.length);
	warning.textContent = problems.join(' ');
	$('#gallery-empty').textContent = location.backup
		? 'No saved cards yet. If you had cards before reinstalling the app, choose the folder ' + location.backup + ' with Change folder to get them back.'
		: 'No saved cards yet. Create one in the editor, then click "Save and Update Gallery".';
}
document.addEventListener('library-changed', function () {
	if (!$('#view-gallery').classList.contains('hidden')) void showLibraryLocation();
});
window.changeLibraryFolder = async function () {
	var result;
	try {
		result = await CardStore.changeFolder();
	} catch (e) {
		notify('Could not use this folder: ' + e, 10);
		return;
	}
	if (!result) return;
	notify('Cards are now saved in ' + result.location.label + '.' + (result.copied ? ' ' + result.copied + ' card' + (result.copied === 1 ? '' : 's') + ' copied there.' : '') + ' ' + result.total + ' card' + (result.total === 1 ? '' : 's') + ' in the gallery.', 8);
	await loadAvailableCards();
};
window.renderGallery = async function () {
	void showLibraryLocation();
	var list = await CardStore.all();
	fillCategorySelect($('#gallery-category'), await getCategories(), 'All categories');
	var q = ($('#gallery-search').value || '').trim().toLowerCase();
	var cat = $('#gallery-category').value;
	list = list.filter(function (e) {
		return (!cat || e.category === cat) && (!q || e.key.toLowerCase().indexOf(q) !== -1 || (e.category || '').toLowerCase().indexOf(q) !== -1);
	});
	var grid = $('#gallery-grid');
	grid.innerHTML = '';
	$('#gallery-empty').classList.toggle('hidden', list.length > 0);
	list.forEach(function (e) {
		var div = document.createElement('div');
		div.className = 'gallery-card';
		div.dataset.card = e.key;
		var img = document.createElement('img');
		img.alt = e.key;
		img.src = e.thumb || '/img/blank.png';
		img.onclick = function () { void openFromGallery(e.key); };
		var h = document.createElement('h4');
		h.textContent = e.key;
		var meta = document.createElement('div');
		meta.className = 'meta';
		meta.textContent = (e.category ? e.category + ' · ' : '') + (e.updated ? new Date(e.updated).toLocaleDateString() : '') + (e.thumb ? '' : ' · open & save to render');
		var row = document.createElement('div');
		row.className = 'row';
		row.innerHTML = '<button class="input btn-red" data-action="edit">Edit</button><button class="input btn-red" data-action="image">Image</button><button class="input btn-red" data-action="delete">Delete</button>';
		var btns = row.querySelectorAll('button');
		btns[0].onclick = function () { void openFromGallery(e.key); };
		btns[1].disabled = !(e.image || e.hasImage);
		btns[1].onclick = async function () { saveBlob(e.key + '.jpg', e.image || await CardStore.getImage(e.key)); };
		btns[2].onclick = async function () {
			if (!(await dialogConfirm('Delete card', 'Delete "' + e.key + '" from your gallery?', 'Delete'))) return;
			await CardStore.remove(e.key);
			if (window.currentCardKey === e.key) window.currentCardKey = null;
			loadAvailableCards();
		};
		div.appendChild(img);
		div.appendChild(h);
		div.appendChild(meta);
		div.appendChild(row);
		grid.appendChild(div);
	});
};
async function openFromGallery(key) {
	showView('editor');
	await loadCard(key);
}
window.refreshPresetList = async function () {
	var cats = await getCategories();
	var catSel = $('#preset-category');
	fillCategorySelect(catSel, cats, 'All categories');
	var list = await CardStore.all();
	var cat = catSel.value;
	var sel = $('#preset-card');
	sel.innerHTML = '<option value="" disabled selected>Choose a card...</option>';
	list.filter(function (e) { return !cat || e.category === cat; }).forEach(function (e) {
		var o = document.createElement('option');
		o.value = e.key;
		o.textContent = e.key + (e.category ? ' (' + e.category + ')' : '');
		sel.appendChild(o);
	});
};
window.loadPreset = async function (key) {
	var entry = await CardStore.get(key);
	if (!entry) return;
	window.currentCardKey = null; // saving creates a new card, the preset stays untouched
	await loadCardFromObject(entry.data);
	notify('Preset loaded: "' + key + '". Save it under a new name to keep the original.', 4);
};
// la galerie affichée suit la liste des cartes (import, suppression, changement de dossier)
document.addEventListener('cards-changed', function () {
	refreshPresetList();
	if (!$('#view-gallery').classList.contains('hidden')) renderGallery();
});

window.renderPrintList = async function () {
	var list = (await CardStore.all()).filter(function (e) { return e.image || e.hasImage; });
	galleryUrls.forEach(URL.revokeObjectURL);
	galleryUrls = [];
	var box = $('#print-list');
	box.innerHTML = list.length ? '' : '<p class="hint">Save cards to your gallery first (the Print tool uses the images saved with them).</p>';
	list.forEach(function (e) {
		var div = document.createElement('div');
		div.className = 'print-item';
		var img = document.createElement('img');
		img.src = e.thumb || '';
		var label = document.createElement('label');
		label.innerHTML = '<span></span><input class="input" type="number" min="0" max="99" value="0">';
		label.querySelector('span').textContent = e.key;
		label.querySelector('input').dataset.key = e.key;
		div.appendChild(img);
		div.appendChild(label);
		box.appendChild(div);
	});
};
