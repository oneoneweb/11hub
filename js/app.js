/* Application controller. All account data lives in memory only while unlocked.
   UI changes are persisted as a new authenticated ciphertext before showing success. */
'use strict';
(() => {
    const C = HubConfig, K = HubCrypto, S = HubStorage, U = HubUI, { el, btn, field, icon, toast } = U;
    const root = document.getElementById('app'), importer = document.getElementById('import-file');
    let envelope, key = null, payload = null, folder = null, folderBase, folderStatus = '', busy = false, timer, category = C.categories[0].key, selected = null, selectedGroup = null, query = '', screen = 'list', pendingImport = null;
    const empty = () => ({ schema: 1, accounts: [] });
    const title = (t, sub) => { const h = el('div', 'section-title'); h.append(el('h2', '', t)); if (sub)
        h.append(el('p', 'muted', sub)); return h; };
    function fail(e) { toast(e?.message || 'Something went wrong.'); }
    function action(fn) { return async () => { if (busy)
        return; busy = true; root.setAttribute('aria-busy', 'true'); try {
        await fn();
    }
    catch (e) {
        fail(e);
    }
    finally {
        busy = false;
        root.removeAttribute('aria-busy');
        if (payload)
            touch();
    } }; }
    function touch() { clearTimeout(timer); if (payload)
        timer = setTimeout(() => { if (busy) {
            touch();
            return;
        } lock(); toast('Vault locked after inactivity.'); }, C.autoLockMs); }
    function lock() { if (busy)
        return; clearTimeout(timer); key = null; payload = null; selected = null; selectedGroup = null; query = ''; screen = 'list'; pendingImport = null; document.getElementById('toast').textContent = ''; renderGate(); }
    function checkPayload(p) { if (!p || p.schema !== 1 || !Array.isArray(p.accounts) || p.accounts.length > 10000)
        throw Error('Invalid account data.'); const ids = new Set(); for (const a of p.accounts) {
        if (!a || typeof a.id !== 'string' || ids.has(a.id) || !C.categories.some(c => c.key === a.category) || typeof a.name !== 'string' || !a.name.trim() || !Array.isArray(a.wallets))
            throw Error('Invalid account entry.');
        ids.add(a.id);
        for (const f of C.fields)
            if (a[f.key] !== undefined && typeof a[f.key] !== 'string')
                throw Error('Invalid account field.');
        for (const w of a.wallets) {
            if (!w || typeof w !== 'object')
                throw Error('Invalid wallet.');
            for (const f of C.walletFields)
                if (w[f.key] !== undefined && typeof w[f.key] !== 'string')
                    throw Error('Invalid wallet field.');
        }
    } return p; }
    async function syncFolder(next) { if (!folder)
        return; try {
        await S.writeFolder(folder, next, folderBase);
        folderBase = next;
        folderStatus = 'Folder synced';
        await S.put('folderBase', next).catch(() => { });
    }
    catch (e) {
        folderStatus = 'Folder not synced — ' + e.message;
        toast(folderStatus);
    } }
    async function persist(next) { checkPayload(next); const sealed = await K.seal(next, key, envelope.salt); await S.commit(sealed, envelope); envelope = sealed; payload = next; await syncFolder(sealed); }
    async function copy(v) { try {
        await navigator.clipboard.writeText(v);
        toast('Copied to clipboard. Clear it after use.');
    }
    catch {
        toast('Clipboard unavailable. Select the value and copy manually.');
    } }
    // Master-password setup, unlock and authenticated import screen.
    function renderGate() { root.replaceChildren(); const wrap = el('div', 'gate'), card = el('section', 'gate-card'); wrap.append(U.brand(), card); card.append(el('div', 'gate-icon')); card.lastChild.append(icon('lock')); const importing = !!pendingImport, creating = !envelope && !importing; card.append(title(importing ? 'Open encrypted backup' : creating ? 'Create your vault' : 'Welcome back', importing ? 'Enter the master password for this backup.' : creating ? 'Your private account manager. Your device, your data.' : 'Unlock your private account vault.')); const form = el('form', 'stack'); const p = field({ key: 'master', label: 'Master password', type: 'password', required: true, placeholder: creating ? 'At least ' + C.minMasterLength + ' characters' : 'Enter master password' }); p.input.autocomplete = creating ? 'new-password' : 'current-password'; form.append(p.wrap); let confirmField; if (creating) {
        confirmField = field({ key: 'confirm', label: 'Confirm master password', type: 'password', required: true });
        confirmField.input.autocomplete = 'new-password';
        form.append(confirmField.wrap);
    } const submit = el('button', 'button primary wide', creating ? 'Create secure vault' : importing ? 'Unlock & import' : 'Unlock vault'); submit.type = 'submit'; form.append(submit); form.addEventListener('submit', ev => { ev.preventDefault(); action(async () => { submit.disabled = true; try {
        const password = p.input.value;
        if (creating) {
            if (password.length < C.minMasterLength)
                throw Error('Use at least ' + C.minMasterLength + ' characters.');
            if (password !== confirmField.input.value)
                throw Error('Passwords do not match.');
            const data = empty(), created = await K.create(data, password);
            await S.commit(created.envelope, envelope);
            envelope = created.envelope;
            key = created.key;
            payload = data;
        }
        else {
            const target = pendingImport || envelope;
            let opened;
            try {
                opened = await K.open(target, password);
            }
            catch {
                throw Error('Incorrect master password or damaged backup.');
            }
            checkPayload(opened.payload);
            if (importing) {
                if (envelope && !window.confirm('Replace the current browser vault with this backup? Export the old vault first if needed.'))
                    return;
                await S.commit(target, envelope);
                envelope = target;
                pendingImport = null;
                folder = null;
                folderBase = undefined;
                folderStatus = '';
                await S.put('folder', null).catch(() => { });
                await S.put('folderBase', null).catch(() => { });
            }
            key = opened.key;
            payload = opened.payload;
        }
        screen = 'list';
        selected = null;
        selectedGroup = null;
        query = '';
        render();
        touch();
    }
    finally {
        p.input.value = '';
        if (confirmField)
            confirmField.input.value = '';
        submit.disabled = false;
    } })(); }); card.append(form); if (importing)
        card.append(btn('Cancel import', () => { pendingImport = null; renderGate(); }, 'button subtle'));
    else {
        card.append(btn('Import encrypted backup', () => importer.click(), 'button subtle'));
        if (envelope)
            card.append(btn('Download current encrypted backup', () => S.download(envelope), 'button subtle'));
    } card.append(el('p', 'gate-note', creating ? 'No recovery service exists. Remember your master password and keep an encrypted backup.' : 'Encrypted on this device · no account or cloud required')); wrap.append(el('footer', 'muted', '11হাব  /  PRIVATE BY DESIGN  ·  v' + C.version)); root.append(wrap); }
    // Rebuild the shell; clearing the DOM removes previously displayed account values.
    function render() { if (!payload) {
        renderGate();
        return;
    } root.replaceChildren(); const shell = el('div', 'shell'), sidebar = el('aside', 'sidebar'), main = el('section', 'main'); /* The brand is visible only on the login screen by default. */ if (C.showBrandAfterLogin) sidebar.append(U.brand()); sidebar.append(el('div', 'nav-caption', 'WORKSPACE')); for (const c of C.categories) {
        const b = btn(c.label, () => { category = c.key; screen = 'list'; selected = null; selectedGroup = null; query = ''; render(); }, 'nav-button' + (screen !== 'settings' && category === c.key ? ' active' : ''), c.icon);
        b.append(el('span', 'nav-count', String(payload.accounts.filter(a => a.category === c.key).length)));
        sidebar.append(b);
    } sidebar.append(el('div', 'sidebar-spacer'), btn('Storage & settings', () => { screen = 'settings'; render(); }, 'nav-button' + (screen === 'settings' ? ' active' : ''), 'settings'), btn('Lock vault', lock, 'nav-button', 'lock'), el('div', 'sidebar-footer', 'LOCAL VAULT · v' + C.version)); const header = el('header', 'topbar'); header.append(el('div', 'breadcrumb', screen === 'settings' ? 'Workspace / Settings' : 'Workspace / ' + C.categories.find(c => c.key === category).label), btn('Lock', lock, 'button subtle mobile-lock', 'lock')); main.append(header); const content = el('div', 'content'); main.append(content); if (folderStatus.startsWith('Folder not')) {
        const warning = el('div', 'sync-warning', folderStatus + ' — open Storage & settings.');
        content.append(warning);
    } shell.append(sidebar, main); root.append(shell); if (screen === 'settings')
        settings(content);
    else if (screen === 'edit')
        editor(content);
    else if (screen === 'detail')
        detail(content);
    else if (screen === 'group')
        groupView(content);
    else
        list(content); }
    // Groups are a view of the existing flat, encrypted account records.
    // Same category + normalized site/network name = one group. No vault migration,
    // new IDs for old records, credential merging, or changes to the encryption schema.
    const groupKey = name => name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
    const categoryAccounts = () => payload.accounts.filter(a => a.category === category);
    const groupAccounts = (id = selectedGroup) => categoryAccounts().filter(a => groupKey(a.name) === id);
    const countLabel = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
    const categoryLabel = () => C.categories.find(c => c.key === category).label;
    function openList() { screen = 'list'; selected = null; selectedGroup = null; render(); }
    function openGroup(id) { selectedGroup = id; selected = null; screen = 'group'; render(); }
    function newAccount(id = null) { selected = null; selectedGroup = id; screen = 'edit'; render(); }
    function openAccount(a) { selectedGroup = groupKey(a.name); selected = a.id; screen = 'detail'; render(); }
    // Reuse the original row styling for both site groups and individual accounts.
    function accountRow(name, subtitle, count, onClick) {
        const b = el('button', 'account-row'); b.type = 'button';
        const avatar = el('span', 'avatar', Array.from(name.trim())[0]?.toUpperCase() || '?');
        const text = el('span', 'account-text');
        text.append(el('strong', '', name), el('span', 'muted', subtitle));
        b.append(avatar, text, el('span', 'wallet-count', count), icon('arrow'));
        b.onclick = onClick;
        return b;
    }
    function matches(a, q) {
        return !q || U.fieldsFor(category).filter(f => !f.secret).some(f => (a[f.key] || '').toLowerCase().includes(q)) || a.wallets.some(w => C.walletFields.some(f => (w[f.key] || '').toLowerCase().includes(q)));
    }
    // Category overview: one row per site/network, with all matching accounts inside.
    function list(content) {
        const c = C.categories.find(x => x.key === category), all = categoryAccounts();
        const heading = el('div', 'heading-row');
        heading.append(title(c.label, c.description + ' · Manage and access your saved credentials.'), btn('Add account', () => newAccount(), 'button primary', 'plus'));
        content.append(heading);
        const stats = el('div', 'stats');
        for (const [label, n, ico] of [['Total accounts', all.length, c.icon], ['Wallets linked', all.reduce((s, a) => s + a.wallets.length, 0), 'wallet'], ['Vault protection', 'Encrypted', 'lock']]) {
            const card = el('div', 'stat');
            card.append(icon(ico), el('span', 'muted', label), el('strong', '', String(n)));
            stats.append(card);
        }
        content.append(stats);
        const panel = el('section', 'panel'), toolbar = el('div', 'toolbar'), search = el('div', 'search');
        search.append(icon('search'));
        const input = el('input', 'search-input'); input.type = 'search'; input.placeholder = 'Search accounts…'; input.setAttribute('aria-label', 'Search accounts'); input.value = query;
        search.append(input); toolbar.append(el('h3', '', 'All accounts'), search); panel.append(toolbar);
        const results = el('div', 'account-list'); panel.append(results); content.append(panel);
        function fill() {
            results.replaceChildren();
            const q = query.toLowerCase().trim(), groups = new Map();
            for (const a of all) {
                const id = groupKey(a.name);
                if (!groups.has(id)) groups.set(id, []);
                groups.get(id).push(a);
            }
            const shown = [...groups.entries()].filter(([, accounts]) => accounts.some(a => matches(a, q))).sort((a, b) => a[1][0].name.localeCompare(b[1][0].name));
            if (!shown.length) {
                const emp = el('div', 'empty');
                emp.append(icon(c.icon), el('h3', '', q ? 'No matching accounts' : 'Your accounts go here'), el('p', 'muted', q ? 'Try a different search.' : 'Add your first account to get started.'));
                if (!q) emp.append(btn('Add account', () => newAccount(), 'button primary', 'plus'));
                results.append(emp); return;
            }
            for (const [id, accounts] of shown) {
                const first = accounts[0], wallets = accounts.reduce((sum, a) => sum + a.wallets.length, 0);
                const subtitle = accounts.length === 1 ? [first.account, first.username || first.email || first.url].filter(Boolean).join(' · ') || 'Saved account' : countLabel(accounts.length, 'account');
                results.append(accountRow(first.name, subtitle, countLabel(wallets, 'wallet'), () => openGroup(id)));
            }
        }
        input.addEventListener('input', () => { query = input.value; fill(); }); fill();
    }
    // Shared site/network account list, including an explicit contextual Add account.
    function groupView(content) {
        const accounts = groupAccounts();
        if (!accounts.length) { openList(); return; }
        const first = accounts[0];
        content.append(btn('Back to ' + categoryLabel(), openList, 'button subtle back', 'back'));
        const heading = el('div', 'heading-row');
        heading.append(title(first.name, countLabel(accounts.length, 'account') + ' · ' + countLabel(accounts.reduce((sum, a) => sum + a.wallets.length, 0), 'wallet')), btn('Add account', () => newAccount(groupKey(first.name)), 'button primary', 'plus'));
        content.append(heading);
        const panel = el('section', 'panel'), toolbar = el('div', 'toolbar');
        toolbar.append(el('h3', '', 'All accounts')); panel.append(toolbar);
        const rows = el('div', 'account-list');
        accounts.forEach((a, i) => {
            const label = a.account || a.username || 'Account ' + (i + 1);
            const subtitle = [a.account ? a.username : '', a.email || a.phone || a.affiliateId].filter(Boolean).join(' · ') || 'Saved account';
            rows.append(accountRow(label, subtitle, countLabel(a.wallets.length, 'wallet'), () => openAccount(a)));
        });
        panel.append(rows); content.append(panel);
    }
    function back(content) { content.append(btn('Back to accounts', () => openGroup(selectedGroup), 'button subtle back', 'back')); }
    // Mask secret fields by default; provide explicit reveal and copy controls.
    function detail(content) { const a = payload.accounts.find(a => a.id === selected); if (!a) {
        screen = 'list';
        render();
        return;
    } selectedGroup = groupKey(a.name); back(content); const h = el('div', 'heading-row'); h.append(title(a.name, a.account || 'Account details'), btn('Edit account', () => { screen = 'edit'; render(); }, 'button primary')); content.append(h, btn('Add another account', () => newAccount(groupKey(a.name)), 'button subtle', 'plus')); const panel = el('section', 'panel detail-panel'); panel.append(el('h3', '', 'Account information')); for (const f of U.fieldsFor(category)) {
        if (f.key === 'name')
            continue;
        const val = a[f.key] || '';
        const row = el('div', 'detail-row'), info = el('div', 'detail-info'), value = el('span', 'detail-value', !val ? 'Not added' : f.secret ? '••••••••••••' : val);
        info.append(el('span', 'muted', f.label), value);
        row.append(info);
        if (val) {
            if (f.secret) {
                let show = false;
                const b = btn('Show', () => { show = !show; value.textContent = show ? val : '••••••••••••'; b.lastChild.textContent = show ? 'Hide' : 'Show'; }, 'button small', 'eye');
                row.append(b);
            }
            row.append(btn('Copy', () => copy(val), 'button small', 'copy'));
            if (f.type === 'url' && U.safeUrl(val)) {
                const link = el('a', 'button small', 'Open');
                link.href = U.safeUrl(val);
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                row.append(link);
            }
        }
        panel.append(row);
    } content.append(panel); const wp = el('section', 'panel detail-panel'); wp.append(el('h3', '', 'Wallet information · ' + a.wallets.length)); if (!a.wallets.length)
        wp.append(el('p', 'muted', 'No wallets added.')); for (const w of a.wallets) {
        const r = el('div', 'wallet-detail');
        r.append(icon('wallet'));
        const info = el('div', 'detail-info');
        info.append(el('strong', '', w.type || 'Wallet'), el('span', 'detail-value', w.number || 'Not added'));
        if (w.label)
            info.append(el('span', 'muted', w.label));
        r.append(info);
        if (w.number)
            r.append(btn('Copy', () => copy(w.number), 'button small', 'copy'));
        wp.append(r);
    } content.append(wp, btn('Delete account', action(async () => { if (!confirm('Permanently delete this account from the current vault?'))
        return; await persist({ ...payload, accounts: payload.accounts.filter(x => x.id !== a.id) }); selected = null; screen = groupAccounts().length ? 'group' : 'list'; if (screen === 'list') selectedGroup = null; render(); toast(folderStatus.startsWith('Folder not') ? 'Deleted in browser; folder not synced.' : 'Account deleted.'); }), 'button danger')); }
    // Dynamic account form and repeatable wallet editor.
    function editor(content) { const a = payload.accounts.find(x => x.id === selected);
        // Only copy the site name and editable website URL. Never copy credentials,
        // account labels, affiliate IDs, payout settings or wallets to a new account.
        const source = !a && selectedGroup !== null ? groupAccounts()[0] : null;
        const defaults = source ? {name: source.name, url: source.url || ''} : {};
        content.append(title(a ? 'Edit account' : 'New account', source ? 'Add a separate account to ' + source.name + '. All fields are encrypted when you save.' : 'All fields are encrypted when you save.')); const form = el('form', 'panel editor'), grid = el('div', 'form-grid'), inputs = {}; for (const f of U.fieldsFor(category)) {
        const { wrap, input } = field(f, a?.[f.key] || defaults[f.key] || '');
        if (source && f.key === 'name') input.readOnly = true;
        inputs[f.key] = input;
        if (f.type === 'textarea')
            wrap.classList.add('full');
        if (f.key === 'password') {
            const tools = el('div', 'field-tools');
            tools.append(btn('Show', () => { input.type = input.type === 'password' ? 'text' : 'password'; tools.firstChild.lastChild.textContent = input.type === 'password' ? 'Show' : 'Hide'; }, 'button small', 'eye'), btn('Generate', () => { input.value = K.generate(); }, 'button small'));
            wrap.append(tools);
        }
        grid.append(wrap);
    } form.append(grid, el('h3', '', 'Wallets')); const wallets = el('div', 'stack'); form.append(wallets); function addWallet(w = {}) { const box = el('div', 'wallet-edit'), fields = el('div', 'form-grid'); for (const f of C.walletFields) {
        const { wrap } = field(f, w[f.key] || '');
        fields.append(wrap);
    } box.append(fields, btn('Remove wallet', () => box.remove(), 'button danger small')); wallets.append(box); } for (const w of a?.wallets || [])
        addWallet(w); form.append(btn('Add wallet', () => addWallet(), 'button subtle', 'plus')); const foot = el('div', 'form-actions'), save = el('button', 'button primary', 'Save account'); save.type = 'submit'; foot.append(btn('Cancel', () => { if (confirm('Discard unsaved changes?')) {
        screen = a ? 'detail' : source ? 'group' : 'list';
        render();
    } }, 'button subtle'), save); form.append(foot); form.onsubmit = ev => { ev.preventDefault(); action(async () => { save.disabled = true; try {
        const item = { ...a, id: a?.id || crypto.randomUUID(), category, wallets: [] };
        for (const f of U.fieldsFor(category))
            item[f.key] = f.key === 'password' ? inputs[f.key].value : inputs[f.key].value.trim();
        if (!item.name)
            throw Error('Site name is required.');
        for (const box of wallets.children) {
            const w = {};
            for (const f of C.walletFields)
                w[f.key] = box.querySelector(`[name="${f.key}"]`).value.trim();
            if (Object.values(w).some(Boolean))
                item.wallets.push(w);
        }
        const accounts = a ? payload.accounts.map(x => x.id === a.id ? item : x) : [...payload.accounts, item];
        await persist({ ...payload, accounts });
        selected = item.id;
        selectedGroup = groupKey(item.name);
        screen = 'detail';
        render();
        toast(folderStatus.startsWith('Folder not') ? 'Saved in browser; folder not synced.' : 'Account saved.');
    }
    finally {
        save.disabled = false;
    } })(); }; content.append(form); }
    // Physical folder connection, encrypted backup, restore and lock controls.
    function settings(content) { content.append(title('Storage & settings', 'Control where your encrypted vault is stored.')); const p = el('section', 'panel detail-panel'); p.append(el('h3', '', 'Local storage'), el('p', 'muted', 'Browser vault: encrypted and saved automatically on this device.')); const status = el('div', 'storage-status'); status.append(icon('folder'), el('div', '', folder ? C.folder + ' / ' + C.file + ' · ' + (folderStatus || 'Permission may need reconnection') : 'No physical folder connected')); p.append(status, el('p', 'muted', 'Create a folder named 11hub in your phone’s Files app. Connect it here in a supported browser; future changes are written to that folder as well.')); p.append(btn('Connect / reconnect 11hub folder', action(async () => { const h = await S.chooseFolder(); const existing = await S.readFolder(h); const expected = S.same(existing, folderBase) ? folderBase : undefined; if (existing && !S.same(existing, envelope) && !S.same(existing, expected))
        throw Error('This folder has another vault. Download your current backup, then import the folder file if needed.'); await S.writeFolder(h, envelope, existing); folder = h; folderBase = envelope; folderStatus = 'Folder synced'; try {
        await S.put('folder', h);
        await S.put('folderBase', envelope);
    }
    catch {
        toast('Folder linked for this session only.');
    } render(); }), 'button primary', 'folder')); if (folder)
        p.append(btn('Sync now', action(async () => { await syncFolder(envelope); await S.put('folderBase', folderBase).catch(() => { }); render(); if (folderStatus === 'Folder synced')
            toast(folderStatus); }), 'button subtle'), btn('Disconnect folder', action(async () => { await S.put('folder', null); await S.put('folderBase', null); folder = null; folderBase = undefined; folderStatus = ''; render(); }), 'button subtle')); content.append(p); const b = el('section', 'panel detail-panel'); b.append(el('h3', '', 'Backup & restore'), el('p', 'muted', 'Download the encrypted JSON file and move it to 11hub manually if folder access is unavailable. Import requires its master password.'), btn('Download encrypted backup', () => S.download(envelope), 'button primary'), btn('Import encrypted backup', () => importer.click(), 'button subtle')); content.append(b); const security = el('section', 'panel detail-panel'); security.append(el('h3', '', 'Security'), el('p', 'muted', 'AES-256-GCM · PBKDF2-SHA256 · Auto-lock after ' + C.autoLockMs / 60000 + ' minutes. No telemetry or cloud sync.'), btn('Lock now', lock, 'button subtle', 'lock')); content.append(security); if (window.HubPWA) content.append(HubPWA.settingsPanel()); }
    importer.onchange = () => { const f = importer.files[0]; importer.value = ''; if (!f)
        return; action(async () => { const parsed = await S.parse(f); if (payload && !confirm('Lock the vault to verify this backup? The current vault stays intact until you confirm replacement.'))
        return; key = null; payload = null; selected = null; selectedGroup = null; clearTimeout(timer); pendingImport = parsed; renderGate(); })(); };
    for (const event of ['pointerdown', 'keydown', 'touchstart'])
        document.addEventListener(event, touch, { passive: true });
    // When the page is hidden, lock on return if the inactivity period elapsed.
    let hiddenAt = 0;
    document.addEventListener('visibilitychange', () => { if (document.hidden)
        hiddenAt = Date.now();
    else if (payload && hiddenAt && Date.now() - hiddenAt >= C.autoLockMs && !busy)
        lock(); });
    async function boot() { try {
        if (!window.isSecureContext || !crypto.subtle)
            throw Error('Open 11hub on HTTPS or localhost (Acode local preview). Secure Web Crypto is required.');
        envelope = await S.get('vault');
        if (envelope)
            K.validate(envelope);
        folder = await S.get('folder');
        folderBase = (await S.get('folderBase')) || undefined;
        renderGate();
    }
    catch (e) {
        root.replaceChildren(title('Cannot start 11হাব', e.message));
    } }
    boot();
})();
