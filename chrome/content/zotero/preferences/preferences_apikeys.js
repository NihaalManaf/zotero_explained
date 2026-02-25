/*
	API Keys preference pane for Zotero Screenshot Explainer (Anthropic Claude).
*/

'use strict';

Zotero_Preferences.APIKeys = {

	init() {
		let apiKeyField = document.getElementById('pref-anthropic-api-key');
		let storedKey = '';
		try {
			storedKey = Zotero.Prefs.get('anthropic.apiKey') || '';
		}
		catch (e) {}
		if (storedKey) {
			apiKeyField.placeholder = '\u2022\u2022\u2022\u2022\u2022\u2022 (key saved -- paste to replace)';
		}

		let model = 'claude-sonnet-4-6';
		try {
			model = Zotero.Prefs.get('anthropic.model') || model;
		}
		catch (e) {}
		let modelList = document.getElementById('pref-anthropic-model');
		if (modelList) modelList.value = model;

	},

	uninit() {},

	saveKey() {
		let field = document.getElementById('pref-anthropic-api-key');
		let value = field.value.trim();
		if (!value) {
			this._showStatus('Enter an API key to save.', false);
			return;
		}
		if (!value.startsWith('sk-ant-')) {
			this._showStatus('Key format looks unusual -- Anthropic keys usually start with sk-ant-.', false);
		}

		let saveBtn = document.getElementById('pref-anthropic-api-key-save');
		let originalLabel = saveBtn?.getAttribute('label') || saveBtn?.textContent || 'Save';
		if (saveBtn) {
			saveBtn.disabled = true;
			saveBtn.setAttribute('label', 'Checking…');
			if (saveBtn.label !== undefined) saveBtn.label = 'Checking…';
		}
		this._showStatus('Checking key with Anthropic…', true);

		let modelForCheck = document.getElementById('pref-anthropic-model')?.value || 'claude-sonnet-4-6';
		this._validateAnthropicKey(value, modelForCheck).then((result) => {
			if (saveBtn) {
				saveBtn.disabled = false;
				saveBtn.setAttribute('label', originalLabel);
				if (saveBtn.label !== undefined) saveBtn.label = originalLabel;
			}
			if (!result.ok) {
				this._showStatus(result.errorMessage || 'Invalid API key.', false);
				return;
			}
			Zotero.Prefs.set('anthropic.apiKey', value);
			field.value = '';
			field.placeholder = '\u2022\u2022\u2022\u2022\u2022\u2022 (key saved -- paste to replace)';
			this._showStatus('API key saved and verified.', true);
		}).catch((err) => {
			if (saveBtn) {
				saveBtn.disabled = false;
				saveBtn.setAttribute('label', originalLabel);
				if (saveBtn.label !== undefined) saveBtn.label = originalLabel;
			}
			this._showStatus('Could not verify key: ' + (err.message || 'network error'), false);
		});
	},

	/**
	 * Validate Anthropic API key with a minimal messages request (low cost).
	 * Uses the given model (or user's saved model) for the check.
	 * @param {string} key - Anthropic API key
	 * @param {string} [model] - Model to use for validation (defaults to saved pref or 3.5 Sonnet)
	 * @returns {Promise<{ok: boolean, errorMessage?: string}>}
	 */
	_validateAnthropicKey(key, model) {
		if (!model) {
			try {
				model = Zotero.Prefs.get('anthropic.model');
			}
			catch (e) {}
		}
		model = model || 'claude-sonnet-4-6';
		let body = JSON.stringify({
			model,
			max_tokens: 1,
			messages: [{ role: 'user', content: 'Hi' }],
		});
		return fetch('https://api.anthropic.com/v1/messages', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'x-api-key': key,
				'anthropic-version': '2023-06-01',
			},
			body,
		}).then((response) => {
			if (response.ok) {
				return { ok: true };
			}
			return response.text().then((text) => {
				let msg = 'Invalid key (HTTP ' + response.status + ')';
				try {
					let parsed = JSON.parse(text);
					let raw = parsed?.error?.message || '';
					if (raw && typeof raw === 'string') {
						// Avoid showing raw model IDs or opaque API text
						if (/^model:\s*\S+$/i.test(raw.trim()) || /^invalid\s+model/i.test(raw)) {
							msg = 'That model is not available with your key. Try "Claude 3.5 Sonnet" or "Claude Sonnet 4" in the dropdown.';
						}
						else if (raw.length < 120) {
							msg = raw;
						}
						else {
							msg = 'API key check failed. Confirm your key is valid at console.anthropic.com.';
						}
					}
				}
				catch (e) {}
				return { ok: false, errorMessage: msg };
			});
		}).catch((err) => Promise.reject(err));
	},

	verifyKey() {
		let key = '';
		try {
			key = Zotero.Prefs.get('anthropic.apiKey') || '';
		}
		catch (e) {}
		if (!key) {
			this._showStatus('No API key saved. Enter and save a key first.', false);
			return;
		}

		let verifyBtn = document.getElementById('pref-anthropic-verify-btn');
		if (verifyBtn) {
			verifyBtn.disabled = true;
			verifyBtn.setAttribute('label', 'Checking…');
			if (verifyBtn.label !== undefined) verifyBtn.label = 'Checking…';
		}
		this._showStatus('Checking key…', true);

		this._validateAnthropicKey(key).then((result) => {
			if (verifyBtn) {
				verifyBtn.disabled = false;
				verifyBtn.setAttribute('label', 'Verify key');
				if (verifyBtn.label !== undefined) verifyBtn.label = 'Verify key';
			}
			if (result.ok) {
				this._showStatus('API key is valid.', true);
			}
			else {
				this._showStatus(result.errorMessage || 'Invalid API key.', false);
			}
		}).catch((err) => {
			if (verifyBtn) {
				verifyBtn.disabled = false;
				verifyBtn.setAttribute('label', 'Verify key');
				if (verifyBtn.label !== undefined) verifyBtn.label = 'Verify key';
			}
			this._showStatus('Could not verify: ' + (err.message || 'network error'), false);
		});
	},

	saveModel() {
		let modelList = document.getElementById('pref-anthropic-model');
		if (modelList) Zotero.Prefs.set('anthropic.model', modelList.value);
		this._showStatus('Model saved.', true);
	},

	_showStatus(msg, success) {
		let el = document.getElementById('pref-api-keys-status');
		if (!el) return;
		el.textContent = msg;
		el.style.display = 'block';
		el.style.background = success
			? 'rgba(82, 196, 26, 0.12)'
			: 'rgba(255, 77, 79, 0.12)';
		el.style.color = success ? '#389e0d' : '#cf1322';
		el.style.border = success
			? '1px solid rgba(82, 196, 26, 0.3)'
			: '1px solid rgba(255, 77, 79, 0.3)';

		clearTimeout(this._statusTimer);
		this._statusTimer = setTimeout(() => {
			el.style.display = 'none';
		}, 4000);
	},
};
