"""Browser integration smoke test. Requires Python Playwright + Chromium.
Run: python tests/smoke.py (from the project directory). Uses only fake credentials.
"""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from tempfile import TemporaryDirectory
import json, os
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
password='Demo master passphrase 123!'
with sync_playwright() as p, TemporaryDirectory() as tmp:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True)
    page=context.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.goto(url)
    page.locator('[name=master]').fill(password);page.locator('[name=confirm]').fill(password)
    page.get_by_role('button',name='Create secure vault').click()
    expect(page.get_by_role('heading',name='Sites',exact=True)).to_be_visible()
    expect(page.locator('.sidebar .brand')).to_have_count(0)
    page.get_by_role('button',name='Add account').first.click()
    for k,v in {'name':'Fake site','username':'test-user','password':'Fake Secret 42!','email':'test@example.com','phone':'0123456789','url':'https://example.com'}.items():page.locator(f'[name={k}]').fill(v)
    for i in range(2):
        page.get_by_role('button',name='Add wallet').click();page.locator('[name=type]').nth(i).fill(['bKash','Nagad'][i]);page.locator('[name=number]').nth(i).fill(str(100+i))
    page.get_by_role('button',name='Save account').click()
    expect(page.get_by_role('heading',name='Fake site')).to_be_visible()
    expect(page.get_by_text('Fake Secret 42!',exact=True)).to_have_count(0)
    page.get_by_role('button',name='Show',exact=True).first.click();expect(page.get_by_text('Fake Secret 42!',exact=True)).to_be_visible()
    expect(page.get_by_text('Wallet information · 2')).to_be_visible()
    page.get_by_role('button',name='Edit account').click();page.locator('[name=username]').fill('edited-user');page.get_by_role('button',name='Save account').click();expect(page.get_by_text('edited-user',exact=True)).to_be_visible()
    # Create another account in the same site; only site name/URL should be prefilled.
    page.get_by_role('button',name='Add another account').click()
    expect(page.locator('[name=name]')).to_have_value('Fake site');expect(page.locator('[name=url]')).to_have_value('https://example.com')
    for k in ['username','password','email','phone','account']:expect(page.locator(f'[name={k}]')).to_have_value('')
    expect(page.locator('[name=number]')).to_have_count(0)
    page.locator('[name=account]').fill('Second account');page.locator('[name=username]').fill('second-user');page.locator('[name=password]').fill('second-secret');page.get_by_role('button',name='Save account').click()
    page.get_by_role('button',name='Back to accounts').click();expect(page.locator('.account-row')).to_have_count(2);page.get_by_role('button',name='Back to Sites').click();expect(page.locator('.account-row')).to_have_count(1)
    page.get_by_role('button',name='Affiliate').click();page.get_by_role('button',name='Add account').first.click();page.locator('[name=name]').fill('Fake affiliate');page.locator('[name=affiliateId]').fill('AFF-123');page.get_by_role('button',name='Save account').click();expect(page.get_by_text('AFF-123',exact=True)).to_be_visible()
    page.get_by_role('button',name='Back to accounts').click();page.get_by_role('button',name='Add account',exact=True).click();expect(page.locator('[name=name]')).to_have_value('Fake affiliate');expect(page.locator('[name=affiliateId]')).to_have_value('');page.locator('[name=affiliateId]').fill('AFF-456');page.locator('[name=account]').fill('Second affiliate');page.get_by_role('button',name='Save account').click();page.get_by_role('button',name='Back to accounts').click();expect(page.locator('.account-row')).to_have_count(2)
    page.get_by_role('button',name='Sites').click();page.get_by_role('searchbox').fill('nonexistent');expect(page.get_by_text('No matching accounts')).to_be_visible();page.get_by_role('searchbox').fill('Fake');expect(page.get_by_role('button',name='Fake site',exact=False)).to_be_visible()
    page.get_by_role('button',name='Storage & settings').click()
    with page.expect_download() as download:page.get_by_role('button',name='Download encrypted backup').click()
    backup=Path(tmp)/'11hub-data.json';download.value.save_as(backup);raw=backup.read_text();assert 'Fake Secret' not in raw and 'edited-user' not in raw and 'AFF-123' not in raw;assert json.loads(raw)['cipher']=='AES-256-GCM'
    # Test encrypted folder adapter without relying on a native picker dialog.
    result=page.evaluate('''async()=>{const dir=await navigator.storage.getDirectory();const next=await HubStorage.get('vault');await HubStorage.writeFolder({...dir,queryPermission:async()=> 'granted',getFileHandle:dir.getFileHandle.bind(dir)},next,undefined);return HubStorage.same(next,await HubStorage.readFolder(dir));}''')
    assert result
    page.get_by_role('button',name='Lock',exact=True).click();expect(page.get_by_role('heading',name='Welcome back')).to_be_visible();page.locator('[name=master]').fill('wrong');page.get_by_role('button',name='Unlock vault').click();expect(page.get_by_text('Incorrect master password or damaged backup.')).to_be_visible();page.locator('[name=master]').fill(password);page.get_by_role('button',name='Unlock vault').click();expect(page.get_by_role('heading',name='Sites',exact=True)).to_be_visible()
    page.reload();page.locator('[name=master]').fill(password);page.get_by_role('button',name='Unlock vault').click();expect(page.get_by_role('button',name='Fake site',exact=False)).to_be_visible()
    # New browser context simulates a different origin/device with no browser vault.
    other=browser.new_context();q=other.new_page();q.on('dialog',lambda d:d.accept());q.goto(url);q.locator('#import-file').set_input_files(str(backup));q.locator('[name=master]').fill(password);q.get_by_role('button',name='Unlock & import').click();expect(q.get_by_role('button',name='Fake site',exact=False)).to_be_visible();q.get_by_role('button',name='Fake site',exact=False).click();expect(q.locator('.account-row')).to_have_count(2);q.get_by_role('button',name='Second account',exact=False).click();q.get_by_role('button',name='Delete account').click();expect(q.locator('.account-row')).to_have_count(1);q.get_by_role('button',name='edited-user',exact=False).click();q.get_by_role('button',name='Delete account').click();expect(q.get_by_text('Your accounts go here')).to_be_visible()
    assert not errors,errors
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    # Real offline reload (first wait for the service worker to control the page).
    page.wait_for_function('Boolean(navigator.serviceWorker.controller)', timeout=15000)
    context.set_offline(True)
    page.reload();page.locator('[name=master]').fill(password)
    page.get_by_role('button',name='Unlock vault').click()
    expect(page.get_by_role('button',name='Fake site',exact=False)).to_be_visible()
    context.set_offline(False)
    browser.close()
server.shutdown()
print('PASS: creation, encryption, CRUD, wallets, affiliate, search, folder adapter, export, wrong password, lock, reload, import, mobile width')
