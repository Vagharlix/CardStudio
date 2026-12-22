// Accès au DOM, stockage local et champs numériques, partagés par l'interface.

export const $ = function (sel, root) { return (root || document).querySelector(sel); };
export const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
export function waitFor(test, timeout) {
	var start = Date.now();
	timeout = timeout || 8000;
	return new Promise(function (resolve, reject) {
		(function check() {
			var ok;
			try { ok = test(); } catch { ok = false; }
			if (ok) return resolve(ok);
			if (Date.now() - start > timeout) return reject(new Error('timeout'));
			setTimeout(check, 40);
		})();
	});
}
export function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
export function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } }
export function escapeHtml(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
export function num(id, fallback) { var v = Number.parseFloat($('#' + id).value); return Number.isFinite(v) ? v : fallback; }
export function setNum(id, v, digits) { var m = Math.pow(10, digits || 0); $('#' + id).value = Math.round(v * m) / m; }
