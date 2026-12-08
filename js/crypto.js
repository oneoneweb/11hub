/* Cryptography only. Never store or log the password, derived key, or plaintext.
   Uses standard Web Crypto: PBKDF2-SHA256 (600k iterations) and AES-256-GCM.
   Fresh random nonce per encryption; authenticated format metadata. */
'use strict';
window.HubCrypto = (() => {
    const iterations = 600000, enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true });
    const to64 = bytes => { let s = ''; for (const b of bytes)
        s += String.fromCharCode(b); return btoa(s); };
    const from64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const random = n => crypto.getRandomValues(new Uint8Array(n));
    const aad = e => enc.encode(`11hub|${e.version}|${e.kdf}|${e.iterations}|${e.salt}|${e.cipher}`);
    function validate(e) {
        if (!e || e.format !== '11hub-vault' || e.version !== 1 || e.kdf !== 'PBKDF2-SHA256' || e.iterations !== iterations || e.cipher !== 'AES-256-GCM')
            throw Error('Unsupported or invalid 11hub vault.');
        for (const k of ['salt', 'iv', 'data'])
            if (typeof e[k] !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(e[k]))
                throw Error('Invalid vault encoding.');
        if (from64(e.salt).length !== 16 || from64(e.iv).length !== 12 || from64(e.data).length < 16)
            throw Error('Invalid vault dimensions.');
        return e;
    }
    async function derive(password, salt) {
        const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: from64(salt), iterations, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    }
    async function seal(payload, key, salt) {
        const e = { format: '11hub-vault', version: 1, kdf: 'PBKDF2-SHA256', iterations, salt, cipher: 'AES-256-GCM', iv: to64(random(12)) };
        e.data = to64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: from64(e.iv), additionalData: aad(e) }, key, enc.encode(JSON.stringify(payload)))));
        return e;
    }
    async function open(e, password) {
        validate(e);
        const key = await derive(password, e.salt);
        const bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: from64(e.iv), additionalData: aad(e) }, key, from64(e.data));
        return { key, payload: JSON.parse(dec.decode(bytes)) };
    }
    async function create(payload, password) { const salt = to64(random(16)), key = await derive(password, salt); return { key, envelope: await seal(payload, key, salt) }; }
    function generate(n = 24) { const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*-_+='; let out = ''; const bound = 256 - 256 % alphabet.length; while (out.length < n)
        for (const b of random(n)) {
            if (b < bound && out.length < n)
                out += alphabet[b % alphabet.length];
        } return out; }
    return { validate, seal, open, create, generate };
})();
