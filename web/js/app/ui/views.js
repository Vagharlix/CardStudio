// Thème et vues (éditeur, galerie, impression).
import { $, $$, lsSet } from './dom.js';

/* ------------------------------------------------------------------
 * Theme and views
 * ------------------------------------------------------------------ */
window.toggleTheme = function () {
	var next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
	document.documentElement.dataset.theme = next;
	lsSet('cs-theme', next);
};
window.showView = function (name) {
	['editor', 'gallery', 'print'].forEach(function (v) {
		$('#view-' + v).classList.toggle('hidden', v !== name);
	});
	$$('.topnav a').forEach(function (a) { a.classList.toggle('active', a.dataset.view === name); });
	document.body.dataset.view = name;
	if (name === 'gallery') renderGallery();
	if (name === 'print') renderPrintList();
	window.scrollTo(0, 0);
	if (history.replaceState) history.replaceState(null, '', '#' + name);
};
