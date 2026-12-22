// Gestes sur la carte : déplacer et redimensionner l'illustration, le texte, les symboles.
import { $, $$, num, setNum } from './dom.js';
import { cardRotation } from './render.js';
import { selectedText, drawTextSoon, updateTextOutline } from './text.js';

/* ------------------------------------------------------------------
 * Dragging on the card: art, selected text, set symbol or watermark.
 * One finger / mouse: move. Pinch, Shift + drag or Ctrl + wheel: resize.
 * Ctrl + drag rotates the art.
 * ------------------------------------------------------------------ */
function cardPerScreenPixel() {
	var rect = previewCanvas.getBoundingClientRect();
	var shown = cardRotation() % 180 === 0 ? rect.width : rect.height;
	return cardCanvas.width / shown;
}
function screenDeltaToCard(dx, dy) {
	var lx, ly;
	switch (cardRotation()) {
		case 90: lx = dy; ly = -dx; break;
		case 180: lx = -dx; ly = -dy; break;
		case 270: lx = -dy; ly = dx; break;
		default: lx = dx; ly = dy;
	}
	var k = cardPerScreenPixel();
	lx *= k; ly *= k;
	if (card.landscape) { var t = lx; lx = -ly; ly = t; }
	return [lx, ly];
}
function screenPointToCard(px, py) {
	var rect = previewCanvas.getBoundingClientRect();
	var u = (px - rect.left) / rect.width, v = (py - rect.top) / rect.height, cu, cv;
	switch (cardRotation()) {
		case 90: cu = v; cv = 1 - u; break;
		case 180: cu = 1 - u; cv = 1 - v; break;
		case 270: cu = 1 - v; cv = u; break;
		default: cu = u; cv = v;
	}
	return [cu * cardCanvas.width - card.marginX * card.width, cv * cardCanvas.height - card.marginY * card.height];
}
var dragTargets = {
	art: {
		hint: 'Drag the card to move the art. Pinch, or Shift + drag, to resize. Ctrl + drag rotates.',
		read: function () { return { x: num('art-x', 0), y: num('art-y', 0), zoom: num('art-zoom', 100), rotate: num('art-rotate', 0) }; },
		write: function (a) {
			setNum('art-x', a.x); setNum('art-y', a.y); setNum('art-zoom', Math.max(0.5, a.zoom), 1); setNum('art-rotate', a.rotate, 1);
			artEdited();
		},
		rotates: true
	},
	symbol: {
		hint: 'Drag the card to move the set symbol. Pinch, or Shift + drag, to resize.',
		read: function () { return { x: num('setSymbol-x', 0), y: num('setSymbol-y', 0), zoom: num('setSymbol-zoom', 100) }; },
		write: function (a) { setNum('setSymbol-x', a.x); setNum('setSymbol-y', a.y); setNum('setSymbol-zoom', Math.max(1, a.zoom), 1); setSymbolEdited(); }
	},
	watermark: {
		hint: 'Drag the card to move the watermark. Pinch, or Shift + drag, to resize.',
		read: function () { return { x: num('watermark-x', 0), y: num('watermark-y', 0), zoom: num('watermark-zoom', 100) }; },
		write: function (a) { setNum('watermark-x', a.x); setNum('watermark-y', a.y); setNum('watermark-zoom', Math.max(1, a.zoom), 1); watermarkEdited(); }
	},
	text: {
		hint: 'Tap a text on the card to select it, drag to move it. Pinch, or Shift + drag, to change its size.',
		read: function () {
			var t = selectedText();
			if (!t) return null;
			var base = (t.size || 0.038) * card.height;
			return { x: (t.x || 0) * card.width, y: (t.y || 0) * card.height, base: base, px: base + (Number.parseFloat(t.fontSize) || 0) };
		},
		write: function (a) {
			var t = selectedText();
			if (!t) return;
			t.x = a.x / card.width;
			t.y = a.y / card.height;
			t.fontSize = Math.round(Math.max(4, a.px) - a.base);
			$('#text-editor-font-size').value = t.fontSize;
			fillTextBounds();
			drawTextSoon();
			updateTextOutline();
		}
	}
};
var dragTarget = 'art';
export function currentDragTarget() { return dragTarget; }
window.setDragTarget = function (name) {
	if (!dragTargets[name]) return;
	dragTarget = name;
	$$('.drag-target button').forEach(function (b) { b.classList.toggle('active', b.dataset.target === name); });
	$('#drag-hint').textContent = dragTargets[name].hint;
	updateTextOutline();
};
function resizeTarget(target, start, factor, point) {
	if (target === dragTargets.text) {
		target.write({ x: start.x, y: start.y, base: start.base, px: start.px * factor });
		return;
	}
	var z = Math.max(0.5, start.zoom * factor), f = z / start.zoom;
	var next = Object.assign({}, start, { x: point[0] - (point[0] - start.x) * f, y: point[1] - (point[1] - start.y) * f, zoom: z });
	target.write(next);
}
function textBoxContains(t, pt) {
	var x = (t.x || 0) * card.width, y = (t.y || 0) * card.height;
	var w = (t.width || 1) * card.width, h = (t.height || 1) * card.height;
	return pt[0] >= x && pt[0] <= x + w && pt[1] >= y && pt[1] <= y + h ? w * h : 0;
}
// Text box under a card point, as an index into card.text: the selected one
// if it is there, otherwise the smallest box containing the point.
function textIndexAt(pt) {
	var keys = Object.keys(card.text || {});
	var current = selectedText();
	if (current && textBoxContains(current, pt)) return selectedTextIndex;
	var best = -1, bestArea = Infinity;
	keys.forEach(function (k, i) {
		var area = textBoxContains(card.text[k], pt);
		if (area && area < bestArea) { best = i; bestArea = area; }
	});
	return best;
}
export function initCardGestures() {
	previewCanvas.onmousedown = previewCanvas.onmousemove = previewCanvas.onmouseout = previewCanvas.onmouseup = null;
	var pointers = new Map();
	var gesture = null;
	function begin() {
		var pts = Array.from(pointers.values());
		var target = dragTargets[dragTarget];
		var start = target.read();
		if (!start) { gesture = null; return; }
		gesture = { target: target, start: start, pts: pts.map(function (p) { return { x: p.x, y: p.y }; }) };
		if (pts.length >= 2) {
			gesture.dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
			gesture.mid = [(pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2];
		}
	}
	previewCanvas.addEventListener('pointerdown', function (e) {
		if (e.button !== undefined && e.button > 0) return;
		e.preventDefault();
		try { previewCanvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
		pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
		if (dragTarget === 'text' && pointers.size === 1) {
			var idx = textIndexAt(screenPointToCard(e.clientX, e.clientY));
			var option = idx >= 0 && $('#text-options').children[idx];
			if (option && idx !== selectedTextIndex) option.click();
		}
		begin();
	});
	var frameQueued = false, lastMove = null;
	previewCanvas.addEventListener('pointermove', function (e) {
		if (!pointers.has(e.pointerId) || !gesture) return;
		pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
		lastMove = { shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey };
		if (frameQueued) return;
		frameQueued = true;
		requestAnimationFrame(function () {
			frameQueued = false;
			if (!gesture) return;
			var target = gesture.target, start = gesture.start;
			var pts = Array.from(pointers.values());
			if (pts.length >= 2 && gesture.dist) {
				var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
				var mid = [(pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2];
				var d = screenDeltaToCard(mid[0] - gesture.mid[0], mid[1] - gesture.mid[1]);
				var moved = Object.assign({}, start, { x: start.x + d[0], y: start.y + d[1] });
				resizeTarget(target, moved, dist / gesture.dist, screenPointToCard(mid[0], mid[1]));
			} else if (pts.length === 1) {
				var p = pts[0], s = gesture.pts[0];
				if (lastMove.shift) {
					resizeTarget(target, start, Math.pow(1.002, s.y - p.y), screenPointToCard(s.x, s.y));
				} else if (lastMove.ctrl && target.rotates) {
					target.write(Object.assign({}, start, { rotate: (start.rotate - (s.y - p.y) / 10) % 360 }));
				} else {
					var dd = screenDeltaToCard(p.x - s.x, p.y - s.y);
					target.write(Object.assign({}, start, { x: start.x + dd[0], y: start.y + dd[1] }));
				}
			}
		});
	});
	function end(e) {
		if (!pointers.has(e.pointerId)) return;
		pointers.delete(e.pointerId);
		if (pointers.size) begin(); else gesture = null;
	}
	previewCanvas.addEventListener('pointerup', end);
	previewCanvas.addEventListener('pointercancel', end);
	previewCanvas.addEventListener('wheel', function (e) {
		if (!e.ctrlKey && !e.altKey) return; // trackpad pinch sends ctrl+wheel
		e.preventDefault();
		var target = dragTargets[dragTarget], start = target.read();
		if (start) resizeTarget(target, start, Math.pow(0.998, e.deltaY), screenPointToCard(e.clientX, e.clientY));
	}, { passive: false });
}
