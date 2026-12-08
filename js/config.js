/* 11হাব: Single source of truth for labels, fields, categories and runtime settings.
   Add a field here and the editor, detail view and search pick it up automatically.
   Keep existing keys stable so older encrypted records remain readable. */
'use strict';
window.HubConfig = {
    name: '11হাব', version: '1.2.0', showBrandAfterLogin: false, dbName: '11hub-private-vault-v1',
    folder: '11hub', file: '11hub-data.json', autoLockMs: 5 * 60 * 1000,
    minMasterLength: 12, maxFileBytes: 8 * 1024 * 1024,
    categories: [{ key: 'sites', label: 'Sites', icon: 'globe', description: 'Website accounts' }, { key: 'affiliate', label: 'Affiliate', icon: 'link', description: 'Affiliate accounts' }],
    fields: [
        { key: 'name', label: 'Site / network name', required: true, placeholder: 'e.g. My website' },
        { key: 'account', label: 'Account label', placeholder: 'Personal / Work / Account 2' },
        { key: 'url', label: 'Website URL', type: 'url', placeholder: 'https://example.com' },
        { key: 'username', label: 'Username', placeholder: 'Your username' },
        { key: 'password', label: 'Password', type: 'password', secret: true },
        { key: 'email', label: 'Email address', type: 'email' },
        { key: 'phone', label: 'Mobile number', type: 'tel' },
        { key: 'affiliateId', label: 'Affiliate ID', categories: ['affiliate'] },
        { key: 'referral', label: 'Referral link', type: 'url', categories: ['affiliate'] },
        { key: 'dashboard', label: 'Dashboard URL', type: 'url', categories: ['affiliate'] },
        { key: 'payment', label: 'Payment method', categories: ['affiliate'] },
        { key: 'notes', label: 'Notes', type: 'textarea', secret: true, placeholder: 'Additional account details' }
    ],
    walletFields: [{ key: 'type', label: 'Wallet / provider', placeholder: 'bKash, Nagad, PayPal…' }, { key: 'number', label: 'Wallet number / address', placeholder: 'Number or public address' }, { key: 'label', label: 'Label (optional)', placeholder: 'Personal / payout' }]
};
