/* Presentation layer. Dynamic account values are created using textContent/value,
   never injected into HTML. All visual field definitions come from config.js. */
'use strict';
window.HubUI = (() => {
    const C = HubConfig;
    const paths = { globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a16 16 0 0 1 0 18M12 3a16 16 0 0 0 0 18"/>', link: '<path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2m3 5a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2"/>', lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>', plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>', settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>', arrow: '<path d="m9 18 6-6-6-6"/>', wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M21 10h-6a3 3 0 0 0 0 6h6m-6-3h.01"/>', back: '<path d="m14 6-6 6 6 6"/>', check: '<path d="m5 12 4 4L19 6"/>', folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>' };
    function icon(name) { const span = document.createElement('span'); span.className = 'icon'; span.setAttribute('aria-hidden', 'true'); span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.globe}</svg>`; return span; }
    function el(tag, cls, txt) { const n = document.createElement(tag); if (cls)
        n.className = cls; if (txt !== undefined)
        n.textContent = txt; return n; }
    function btn(label, fn, cls = 'button', ico) { const b = el('button', cls); b.type = 'button'; if (ico)
        b.append(icon(ico)); b.append(document.createTextNode(label)); b.addEventListener('click', fn); return b; }
    function field(f, value = '') { const wrap = el('label', 'field'); wrap.append(el('span', 'field-label', f.label + (f.required ? ' *' : ''))); const input = el(f.type === 'textarea' ? 'textarea' : 'input', 'input'); if (f.type !== 'textarea')
        input.type = f.type || 'text'; input.name = f.key; input.value = value || ''; input.placeholder = f.placeholder || ''; input.required = !!f.required; input.autocomplete = 'off'; input.spellcheck = false; input.maxLength = f.type === 'textarea' ? 20000 : 4096; wrap.append(input); return { wrap, input }; }
    const fieldsFor = cat => C.fields.filter(f => !f.categories || f.categories.includes(cat));
    function brand() { const b = el('div', 'brand'); b.append(el('div', 'brand-mark', '11'), el('div', 'brand-name', C.name)); return b; }
    function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('visible'); clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.classList.remove('visible'); t.textContent = ''; }, 4200); }
    function safeUrl(v) { try {
        const u = new URL(v);
        return ['https:', 'http:'].includes(u.protocol) ? u.href : null;
    }
    catch {
        return null;
    } }
    return { el, btn, field, fieldsFor, brand, icon, toast, safeUrl };
})();
