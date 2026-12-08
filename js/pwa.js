/* PWA adapter: offline registration and install UI. No credentials are accessed here.
   Browser controls installation; Acode previews may not expose those controls. */
'use strict';
window.HubPWA = (() => {
    let promptEvent = null;
    let ready = false;
    let error = '';
    const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    function refresh() {
        const status = document.getElementById('pwa-status');
        const install = document.getElementById('pwa-install');
        if (status) status.textContent = standalone() ? 'Running as an installed app.' :
            ready ? 'Offline app files ready. Install from Chrome or use the button below.' :
            error || 'Offline files are preparing, or unavailable in this preview.';
        if (install) install.hidden = standalone();
    }
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault(); promptEvent = event; refresh();
    });
    window.addEventListener('appinstalled', () => { promptEvent = null; refresh(); });
    async function install() {
        if (standalone()) return;
        if (!promptEvent) {
            HubUI.toast('Open the HTTPS page in Chrome → menu ⋮ → Install app / Add to Home screen.');
            return;
        }
        const event = promptEvent; promptEvent = null;
        try { await event.prompt(); await event.userChoice; } catch { HubUI.toast('Use the browser menu to install.'); }
        refresh();
    }
    function settingsPanel() {
        const {el,btn} = HubUI;
        const panel = el('section','panel detail-panel');
        const status = el('p','muted'); status.id = 'pwa-status';
        const button = btn('Install app', install, 'button primary'); button.id = 'pwa-install';
        button.hidden = standalone();
        status.textContent = standalone() ? 'Running as an installed app.' : ready ? 'Offline app files ready.' : error || 'Offline files are preparing, or unavailable in this preview.';
        panel.append(el('h3','','Install on your phone'),status,button,
          el('p','muted','Open this GitHub Pages HTTPS address in Chrome for installation. After initial caching, the vault can open offline. Back up before changing browsers or clearing site data.'));
        return panel;
    }
    if ('serviceWorker' in navigator && isSecureContext) {
        navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'})
          .then(reg => { if (reg.waiting) HubUI.toast('Update ready. Lock and close all app windows, then reopen.');
              reg.addEventListener('updatefound', () => { const worker = reg.installing; if (worker) worker.addEventListener('statechange', () => { if (worker.state === 'installed' && navigator.serviceWorker.controller) HubUI.toast('Update ready. Lock and close all app windows, then reopen.'); }); });
              return navigator.serviceWorker.ready;
          }).then(() => { ready = true; refresh(); }).catch(() => { error = 'Offline cache unavailable in this browser. Use Chrome HTTPS or localhost.'; refresh(); });
    } else { error = 'Offline installation is not supported by this preview.'; }
    return {settingsPanel};
})();
