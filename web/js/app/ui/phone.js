// Mise en page sur téléphone.
import { $, lsGet, lsSet } from './dom.js';
import { updateTextOutline } from './text.js';
import { syncSliders } from './sliders.js';

/* ------------------------------------------------------------------
 * Phone layout: the card stays at the top while the settings scroll
 * under it (CSS), with three preview sizes and a horizontal tab strip.
 * ------------------------------------------------------------------ */
var PREVIEW_SIZES = ['30vh', '20vh', '46vh'];
var previewSize = Math.max(0, PREVIEW_SIZES.indexOf(lsGet('cs-preview-size')));
function isPhoneLayout() { return window.matchMedia('(max-width: 999px)').matches; }
function updateStickyOffsets() {
	var root = document.documentElement.style;
	root.setProperty('--topbar-h', $('.topbar').offsetHeight + 'px');
	root.setProperty('--card-col-h', $('#card-column').offsetHeight + 'px');
	updateTextOutline();
}
function applyPreviewSize() {
	document.documentElement.style.setProperty('--preview-h', PREVIEW_SIZES[previewSize]);
	requestAnimationFrame(updateStickyOffsets);
}
window.cyclePreviewSize = function () {
	previewSize = (previewSize + 1) % PREVIEW_SIZES.length;
	lsSet('cs-preview-size', PREVIEW_SIZES[previewSize]);
	applyPreviewSize();
};
var engineToggleCreatorTabs = window.toggleCreatorTabs;
window.toggleCreatorTabs = function (event, target) {
	engineToggleCreatorTabs(event, target);
	var auto = { text: 'text', art: 'art', setSymbol: 'symbol', watermark: 'watermark' }[target];
	if (auto) setDragTarget(auto);
	if (target === 'text') fillTextBounds();
	syncSliders();
	if (!isPhoneLayout()) return;
	var tab = event && event.target && event.target.closest('h3');
	var strip = $('#creator-menu-tabs');
	if (tab && strip) strip.scrollTo({ left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
	// bring the top of the tab content right under the sticky card + tabs
	var stickyBottom = strip.getBoundingClientRect().bottom;
	var top = $('#creator-menu-sections').getBoundingClientRect().top;
	if (Math.abs(top - stickyBottom) > 8) window.scrollTo({ top: window.scrollY + top - stickyBottom - 6, behavior: 'smooth' });
};
export function initPhoneLayout() {
	applyPreviewSize();
	if ('ResizeObserver' in window) {
		var ro = new ResizeObserver(function () { updateStickyOffsets(); });
		ro.observe($('#card-column'));
		ro.observe($('.topbar'));
	}
	window.addEventListener('resize', updateStickyOffsets);
	document.body.dataset.view = 'editor';
}
