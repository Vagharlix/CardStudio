// Platform glue: saving files from the desktop/mobile app or from a browser.
(function () {
	'use strict';
	var tauri = window.__TAURI__ && window.__TAURI__.core;
	window.isApp = !!tauri;

	// Android has no binary IPC channel: Tauri would turn the bytes into a JSON
	// array of numbers (huge, slow). Send them as base64 text there instead.
	var isAndroid = /Android/i.test(navigator.userAgent);

	// Le moteur affiche ses notifications en HTML, or elles citent des noms de
	// cartes et de fichiers venus d'ailleurs : les afficher comme du texte.
	var engineNotify = window.notify;
	window.notify = function (message, seconds) {
		engineNotify('', seconds);
		document.querySelector('.notification-container').lastElementChild.querySelector('h4').textContent = message;
	};
	// Seul message du moteur écrit en HTML (un lien) : le remplacer par du texte.
	setSymbol.onerror = function () {
		if (this.src.includes('gatherer.wizards.com')) {
			notify('Loading the set symbol from Gatherer failed. Check that it exists: ' + this.src, 10);
		}
		if (!this.src.includes('/img/blank.png')) this.src = '/img/blank.png';
	};

	function blobFromHref(href) {
		return fetch(href).then(function (r) { return r.blob(); });
	}
	function blobToBase64(blob) {
		return new Promise(function (resolve, reject) {
			var reader = new FileReader();
			reader.onload = function () {
				var url = String(reader.result);
				resolve(url.slice(url.indexOf(',') + 1));
			};
			reader.onerror = function () { reject(reader.error); };
			reader.readAsDataURL(blob);
		});
	}
	window.blobToBase64 = blobToBase64;

	// Save a Blob as a file. In the app: native "Save as" dialog on desktop,
	// Downloads folder on Android. In a browser: regular download.
	window.saveBlob = async function (name, blob) {
		if (tauri) {
			try {
				var body = isAndroid ? { data: await blobToBase64(blob) } : new Uint8Array(await blob.arrayBuffer());
				var savedTo = await tauri.invoke('save_file', body, { headers: { 'x-file-name': encodeURIComponent(name) } });
				if (savedTo) notify('Saved to ' + savedTo, 5);
				return savedTo;
			} catch (e) {
				notify('Could not save the file: ' + e, 8);
				return null;
			}
		}
		var url = URL.createObjectURL(blob);
		var a = document.createElement('a');
		a.href = url;
		a.download = name;
		a.rel = 'noopener';
		document.body.appendChild(a);
		nativeClick.call(a);
		a.remove();
		setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
		return name;
	};

	// The engine downloads through <a download> elements: route them through saveBlob.
	var nativeClick = HTMLAnchorElement.prototype.click;
	HTMLAnchorElement.prototype.click = function () {
		if (this.hasAttribute('download') && this.href && (tauri || this.href.indexOf('data:') === 0)) {
			var name = this.getAttribute('download') || 'download';
			blobFromHref(this.href)
				.then(function (blob) { return saveBlob(name, blob); })
				.catch(function (e) { notify('Could not save the file: ' + e, 8); });
			return;
		}
		return nativeClick.call(this);
	};

	// Installed version in the footer (to check that an update went through).
	var tauriApp = window.__TAURI__ && window.__TAURI__.app;
	if (tauriApp && tauriApp.getVersion) {
		tauriApp.getVersion().then(function (version) {
			var footer = document.querySelector('.footer p');
			if (footer && version) footer.appendChild(document.createTextNode(' Version ' + version + '.'));
		}).catch(function () {});
	}

	// Links meant for a browser tab open in the system browser inside the app.
	document.addEventListener('click', function (e) {
		var a = e.target.closest && e.target.closest('a[target=_blank]');
		if (a && tauri && /^https?:/i.test(a.href)) {
			e.preventDefault();
			tauri.invoke('open_url', { url: a.href }).catch(function () {});
		}
	});
})();
