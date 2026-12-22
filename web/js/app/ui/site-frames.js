// Cadres « custom » du site, ajoutés à la fin de leur pack.
import { $ } from './dom.js';

/* ------------------------------------------------------------------
 * Custom frames of mtgcardbuilder.com (purple frames and a few extras),
 * at the end of the pack like on the site: web/js/app/custom-frames.js,
 * from scripts/import-site-custom-frames.mjs.
 * ------------------------------------------------------------------ */
var siteFrames = window.CS_CUSTOM_FRAMES || {};
// Frame parts that are not a whole frame: the pack's masks make no sense on them.
var NOT_WHOLE_FRAME = /\b(PT|Crown|Stamp|Symbol|Icon|Reminder|Title|Rules|Miracle)\b/;

function addSiteFrames(list, frames) {
	var masks = null;
	list.some(function (f) { if (f && Array.isArray(f.masks) && f.masks.length) { masks = f.masks; return true; } return false; });
	frames.forEach(function (f) {
		var entry = { name: f.name, src: f.src, csExtra: true };
		if (masks && !NOT_WHOLE_FRAME.test(f.name)) entry.masks = masks;
		list.push(entry);
	});
}
// Pack scripts call loadFramePack() while they run: the running script
// tells which pack this is.
function currentPackId() {
	var script = document.currentScript;
	var m = script && /\/pack([^/?#]+)\.js(?:[?#]|$)/.exec(script.src || '');
	if (m) { try { return decodeURIComponent(m[1]); } catch { return m[1]; } }
	var select = $('#selectFramePack');
	return select ? select.value : '';
}
var engineLoadFramePack = window.loadFramePack;
window.loadFramePack = function (frameOptions) {
	var list = frameOptions || availableFrames;
	if (Array.isArray(list) && !list.some(function (f) { return f && f.csExtra; })) {
		var site = siteFrames[currentPackId()];
		if (site) addSiteFrames(list, site);
	}
	return engineLoadFramePack(list);
};
