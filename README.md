# 11হাব — Personal Account Vault (v1.2.0)

নিজের Sites ও Affiliate অ্যাকাউন্টের তথ্য রাখার জন্য responsive, JavaScript-driven static web application। কোনো backend, npm installation, database server, CDN, analytics বা cloud sync নেই। UI ইংরেজিতে রাখা হয়েছে; নাম 11হাব।

## মোবাইলে Acode থেকে চালানো

1. ZIP extract করে অ্যাপের ফাইলগুলো `11hub-app` নামের একটি আলাদা project folder-এ রাখুন। Acode-এ সেই folder খুলুন।
2. `index.html` খুলে Preview/Run করুন। Acode-এর local server-এর `http://localhost:...` বা `http://127.0.0.1:...` URL ব্যবহার করুন। সম্ভব হলে external Chrome-এ খুলুন। সরাসরি `file://`, অনিরাপদ LAN HTTP, অথবা সীমিত WebView-এ Web Crypto/IndexedDB কাজ নাও করতে পারে। একই preview origin (scheme, hostname, port) ব্যবহার করুন।
3. প্রথমবার কমপক্ষে ১২ অক্ষরের শক্তিশালী master password (দীর্ঘ, unique passphrase ভালো) তৈরি করুন। এই password হারালে ডাটা recover করা যাবে না।
4. Sites বা Affiliate → Add account → তথ্য লিখুন → Add wallet (প্রয়োজনমতো একাধিক) → Save account। একই সাইট বা affiliate network-এর নাম চাপুন → Add account → নতুন অ্যাকাউন্টের তথ্য লিখুন → Save account। অথবা যেকোনো account details থেকে Add another account চাপুন।

## v1.2.0 — Multiple accounts per site/network

- Sites ও Affiliate-এর তালিকায় একই নামের সব account একটি site/network row-এর মধ্যে দেখায়। নামের বড়/ছোট অক্ষর এবং অতিরিক্ত spaces উপেক্ষা করা হয়; Sites ও Affiliate আলাদা group। ভিন্ন নামের দুটি site একই URL হলেও আলাদা থাকবে। একই নামের ভিন্ন site রাখতে হলে আলাদা নাম দিন।
- Site/network খুললে সব account আলাদা row-তে দেখাবে। Add account বা details-এর Add another account দিয়ে একই group-এ নতুন account যোগ করুন। শুধু site name ও website URL prefill হবে; username, password, email, phone, affiliate ID ও wallets নতুন করে দিন। Account label (Personal, Work, Account 2 ইত্যাদি) আলাদা রাখলে চেনা সহজ।
- প্রতিটি account আলাদা করে edit/delete করা যায়। Edit-এ site name বদলালে শুধু সেই account অন্য group-এ যায়। শেষ account delete করলে group-টি আর দেখাবে না। Search যেকোনো matching account-এর group দেখায়।
- পুরোনো schema, encrypted backup, storage key, app icon, PWA ও CSS অপরিবর্তিত। কোনো migration দরকার নেই। Update করার আগে encrypted backup নিন।

## ফোনের 11hub ফোল্ডারে ডাটা রাখা

Project source এবং আসল vault আলাদা রাখুন। Files app-এ Documents-এর মধ্যে `11hub` নামে folder তৈরি করুন।

```text
Documents/
  11hub/
    11hub-data.json    ← encrypted vault, app creates it when connected
  11hub-app/           ← only source code (GitHub repository contents)
    index.html
    css/
    js/
```

অ্যাপ unlock করার পর **Storage & settings → Connect / reconnect 11hub folder** চাপুন। আপনার `11hub` folder বেছে নিয়ে read/write permission দিন। Supported Chrome-এ physical folder access থাকলে app `11hub-data.json` লিখবে এবং পরবর্তী save/edit/delete-এ আবার encrypted file update করবে। Browser-এর IndexedDB-তে একটি encrypted copy-ও থাকবে। Folder synced status নিশ্চিত করুন। Permission চলে গেলে reconnect করুন বা Sync now চাপুন। অন্য vault থাকলে app silently overwrite করবে না।

যদি Android browser বা Acode WebView folder access না দেয়, **Download encrypted backup** দিয়ে JSON file নামিয়ে Files app দিয়ে `Documents/11hub` folder-এ সরান। প্রতিটি পরিবর্তনের পর নতুন backup নিতে হবে। এই অবস্থায় auto-save browser IndexedDB-তেই হয়, physical folder-এ নয়। পুরোনো backup অন্য নামে রাখলে version history পাওয়া যায়।

### GitHub Pages ও Acode-এর মধ্যে একই vault

Browser-এর origin অনুযায়ী IndexedDB আলাদা হয়। GitHub Pages এবং Acode preview-এর auto-save copy একে অন্যের সঙ্গে automatic sync হয় না। একটি থেকে সর্বশেষ encrypted backup export করে অন্যটির **Import encrypted backup** ব্যবহার করুন এবং master password দিয়ে খুলুন। এরপর প্রয়োজন হলে একই folder reconnect করুন। Import বর্তমান browser vault প্রতিস্থাপন করে; আগে backup নিন। একই physical file একাধিক app/tab থেকে একই সময়ে edit করবেন না।

## v1.0.0 / v1.1.0 থেকে আপডেট করার আগে

পুরোনো Acode app-এ Storage & settings → Download encrypted backup দিয়ে সর্বশেষ vault আলাদা folder-এ রাখুন। নতুন ZIP-এর source files দিয়ে পুরোনো project files replace করা যায়। একই browser origin-এ IndexedDB নাম ও encryption format অপরিবর্তিত; তবু backup রাখুন। GitHub Pages আলাদা origin হলে প্রথমবার Create vault না করে Import encrypted backup চাপুন ও পুরোনো master password দিন। Folder আবার connect করুন। কোনো source folder বা GitHub-এ data file রাখবেন না।

## GitHub Pages deployment

1. GitHub-এ repository তৈরি করুন, শুধু project source files upload/push করুন (index.html repository root-এ রাখুন)। `.gitignore` এবং `.nojekyll` রাখুন।
2. Repository → Settings → Pages → Build and deployment → Deploy from a branch → main → /(root) → Save।
3. GitHub যে HTTPS Pages URL দেয়, সেটি Chrome-এ খুলুন। আলাদা origin হলে backup import করুন।
4. **কখনো** `11hub-data.json`, backups বা আসল account details repository-তে upload করবেন না, encrypted হলেও নয়। GitHub Pages শুধু app code host করে। `.gitignore` সহায়ক, কিন্তু manual upload আটকাতে পারে না।

## Android-এ অ্যাপ ইনস্টল (PWA, APK নয়)

1. GitHub Pages-এর HTTPS URL Chrome-এ খুলুন (Acode internal preview নয়)।
2. Chrome menu ⋮ → Install app / Add to Home screen → Install। অথবা unlock করে Storage & settings → Install app ব্যবহার করুন। Browser যদি শুধু shortcut তৈরি করার অপশন দেয়, standalone install ওই পরিবেশে উপলব্ধ নয়।
3. Home screen-এর 11হাব icon থেকে খুলুন। Standalone mode-এ browser address bar সাধারণত থাকে না। Login screen-এ brand থাকবে, login-এর পর থাকবে না।
4. Settings-এ Offline app files ready দেখলে internet বন্ধ করে আবার app খুলে dummy vault দিয়ে যাচাই করুন। Encrypted backup আলাদা রাখুন।
5. Update deploy করার পরে internet সংযোগে app খুলুন; নতুন version ready হলে lock করে সব app windows বন্ধ করে আবার খুলুন। Cache বা browser storage clear করা জরুরি নয় এবং করলে vault হারাতে পারে।

## এক জায়গা থেকে পরিবর্তন করার নিয়ম

| File | দায়িত্ব |
| --- | --- |
| `index.html` | Minimal entry point, security policy, scripts |
| `js/config.js` | App name, categories, field labels/schema, wallet fields, auto-lock time, folder/file name |
| `js/crypto.js` | Encryption, key derivation, password generator |
| `js/storage.js` | IndexedDB adapter, folder access, backup/export, overwrite checks |
| `js/ui.js` | Reusable form fields, icons, buttons, safe rendering |
| `js/app.js` | App controller, auth, list/search, edit/detail, settings |
| `manifest.webmanifest` | Installed app name, icons, standalone mode |
| `sw.js` | Offline app shell allowlist and cache release |
| `js/pwa.js` | Installation button, service worker registration |
| `css/style.css` | Theme tokens at top, layout and responsive design |

নতুন standard account field `config.js`-এর `fields` array-তে যোগ করুন; editor, details ও search সেই config ব্যবহার করে। শুধু affiliate-এর জন্য `categories: ['affiliate']` দিন। পুরোনো field key না বদলানো ভালো। নতুন category যোগ করলে navigation তৈরি হয়; পুরোনো category key সরালে পুরোনো vault validation ব্যর্থ হতে পারে। App name config-এর UI-তে ব্যবহৃত, কিন্তু HTML title/CSP ইত্যাদি static shell-এ আলাদা আছে। Theme বদলাতে CSS-এর `:root` tokens edit করুন। Login-এর পর brand পুনরায় দেখাতে চাইলে `config.js`-এর `showBrandAfterLogin` true করুন। PWA release deploy করার সময় `sw.js`-এর RELEASE-ও বদলান, যাতে পুরোনো cache নিরাপদভাবে আপডেট হয়। নতুন static asset হলে worker allowlist-এ যুক্ত করুন।

## Security and limitations

- Vault file এবং IndexedDB copy উভয়ই AES-256-GCM দিয়ে authenticated encryption করা হয়। PBKDF2-SHA256 600,000 iterations, random 16-byte salt, fresh 12-byte IV per save। Key এবং plaintext unlocked session-এর memory-তে থাকে। Master password disk-এ রাখা হয় না।
- Password/notes masked by default; 5 minute inactivity lock। Clipboard-এ copy করা তথ্য OS/keyboard history-তে থাকতে পারে; ব্যবহার শেষে clear করুন। Browser password-saving/cloud keyboard features আপনার device settings থেকে নিয়ন্ত্রণ করুন।
- No password recovery, no automatic GitHub sync, no remote access. Browser data clear/uninstall হলে browser copy হারাতে পারে; folder copy/backup রাখুন। GitHub Pages-এর প্রথম load ও update-এর জন্য internet দরকার। Service worker সম্পূর্ণ app shell cache করলে installed PWA offline চালানো যাবে; browser cache মুছে গেলে আবার internet প্রয়োজন।
- Web app JavaScript বদলে গেলে unlocked data ঝুঁকিতে পড়তে পারে। নিজের source review করুন, trusted device/browser ব্যবহার করুন। Same-origin scripts, compromised hosting, browser extensions, malware, screen capture বা keyboard logging থেকে এই app পূর্ণ সুরক্ষা দেয় না। GitHub Pages-এ sensitive real credentials রাখার চেয়ে locally reviewed source চালানো নিরাপদ। Dedicated origin ব্যবহার করা ভালো।
- এটি ব্যক্তিগত custom vault, independent security audit হয়নি। গুরুত্বপূর্ণ financial/crypto credentials, seed phrases, private keys, banking PIN এবং primary email passwords-এর জন্য independently audited password manager ব্যবহার করুন।
- File access নির্ভর করে browser/OS permissions-এর ওপর। No claim of guaranteed folder access on all Android devices. Browser-based folder conflict detection is best-effort, not cross-process locking.

## Tests

`node tests/crypto.test.js` (Node.js 20+) — round trip, wrong master password, tamper rejection, nonce uniqueness, metadata validation, password generator।
`python tests/smoke.py` — optional browser test with Python Playwright and Chromium installed; configure CHROMIUM_PATH if needed. Uses dummy data only. In the build environment browser navigation was blocked by administrator policy; browser workflow/native picker not independently verified. JS syntax and cryptographic test passed. Test the flow with dummy credentials on your phone before using real credentials.

`node tests/pwa.test.js` — manifest, icon dimensions, project-path cache, simulated offline response, private data cache exclusion, branding configuration। এটি simulated test; বাস্তব Android install বা service worker browser integration পরীক্ষা নয়।

`node tests/accounts.test.js` — real app controller/UI/crypto with simulated DOM and storage: legacy encrypted data, site/network grouping, contextual add, separate credentials and wallets, affiliate isolation, search, edit/move, cancel, delete and lock/reopen. v1.2.0 test passed; full browser smoke test was attempted but navigation was blocked by administrator policy. Android device verification remains necessary.
