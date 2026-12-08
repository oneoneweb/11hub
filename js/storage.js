/* Storage adapter: encrypted browser copy (IndexedDB) plus optional user-selected
   physical 11hub folder. No server, no localStorage plaintext, no upload.
   A compare-and-swap prevents silent overwrites from another browser tab. */
'use strict';
window.HubStorage = (() => {
    const C = HubConfig, crypt = HubCrypto;
    let dbPromise;
    const same = (a, b) => a === b || (!!a && !!b && ['format', 'version', 'kdf', 'iterations', 'salt', 'cipher', 'iv', 'data'].every(k => a[k] === b[k]));
    function db() { if (!dbPromise)
        dbPromise = new Promise((resolve, reject) => { const r = indexedDB.open(C.dbName, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); r.onblocked = () => reject(Error('Close other 11hub tabs.')); }); return dbPromise; }
    async function get(k) { const d = await db(); return new Promise((resolve, reject) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); }); }
    async function put(k, v) { const d = await db(); return new Promise((resolve, reject) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = resolve; t.onerror = () => reject(t.error); t.onabort = () => reject(t.error || Error('Storage aborted.')); }); }
    async function commit(next, expected) { crypt.validate(next); if (JSON.stringify(next).length > C.maxFileBytes)
        throw Error('Vault exceeds maximum size.'); const d = await db(); return new Promise((resolve, reject) => { const t = d.transaction('kv', 'readwrite'), s = t.objectStore('kv'), r = s.get('vault'); let conflict = false; r.onsuccess = () => { if (!same(r.result, expected)) {
        conflict = true;
        t.abort();
        return;
    } s.put(next, 'vault'); }; t.oncomplete = resolve; t.onabort = () => reject(Error(conflict ? 'Vault changed in another tab. Lock and reload before editing.' : 'Could not save browser vault.')); t.onerror = () => reject(t.error); }); }
    async function parse(file) { if (file.size > C.maxFileBytes)
        throw Error('File is too large.'); return crypt.validate(JSON.parse(await file.text())); }
    async function readFolder(handle) { try {
        const f = await handle.getFileHandle(C.file);
        return await parse(await f.getFile());
    }
    catch (e) {
        if (e.name === 'NotFoundError')
            return undefined;
        throw e;
    } }
    async function writeFolder(handle, next, expected) { if (await handle.queryPermission({ mode: 'readwrite' }) !== 'granted')
        throw Error('Folder permission needs reconnecting.'); const current = await readFolder(handle); if (same(current, next))
        return; if (!same(current, expected))
        throw Error('Folder contains a different vault. Import or back it up before reconnecting.'); const f = await handle.getFileHandle(C.file, { create: true }); const w = await f.createWritable(); try {
        await w.write(JSON.stringify(next, null, 2));
        await w.close();
    }
    catch (e) {
        try {
            await w.abort();
        }
        catch { }
        throw e;
    } }
    async function chooseFolder() { if (!window.showDirectoryPicker)
        throw Error('Folder access unavailable. Use Download backup / Import instead.'); const h = await window.showDirectoryPicker({ mode: 'readwrite', id: '11hub-vault' }); if (h.name.toLowerCase() !== C.folder.toLowerCase())
        throw Error('Select the folder named ' + C.folder + '.'); return h; }
    function download(e) { const url = URL.createObjectURL(new Blob([JSON.stringify(e, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = C.file; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
    return { get, put, commit, parse, readFolder, writeFolder, chooseFolder, download, same };
})();
