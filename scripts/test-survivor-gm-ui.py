from playwright.sync_api import sync_playwright
from pathlib import Path
from shutil import which
scripts=Path(__file__).resolve().parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=which('chromium'),args=['--disable-dev-shm-usage'])
 for width in (360,1280):
  page=b.new_page(viewport={'width':width,'height':760})
  page.set_default_timeout(2600)
  page.route('http://localhost/**',lambda r:r.fulfill(content_type='text/html',body='<meta charset="utf-8">'+(scripts/'survivor-cloud.html').read_text(encoding='utf-8')))
  page.goto('http://localhost/')
  page.on("pageerror",lambda e:print(e))
  page.on("dialog",lambda d:d.accept())
  page.add_script_tag(content="function mountGM"+(scripts/'survivor-cloud.mjs').read_text(encoding='utf-8').split("export function mountGM")[1]+"""
  const fake={gm:async (op,data)=>{
    if(op==='catalog')return [['gear','123','道具']];
    if(op==='search')return [{name:'測試',id:'abcdef',job:'wanderer',base:128,jobLevel:34}];
    if(op==='history')return [{sent_at:new Date(),subject:'<i>測試</i>',summary:'MVP 轉蛋 ×30'}];
    if(op==='send'){window.sent=data;return 'ok'}
  }};
  window.access=mountGM(fake,document.querySelector('#cloud-gm'));
  document.querySelector('#cloud-account').hidden=false;
  document.querySelector('#save-cloud').showModal();
  """)
  assert not page.is_visible('#cloud-gm')
  page.evaluate('access(true)')
  page.click('#cloud-gm')
  page.fill('#gm-query','測試')
  page.click('#gm-search button')
  page.click('#gm-results button')
  page.wait_for_selector('#gm-history article')
  assert not page.locator('#gm-history i').count()
  page.fill('#gm-filter','MVP')
  page.select_option('#gm-item','0')
  page.fill('#gm-qty','30')
  page.fill('#gm-base','200')
  page.click('#gm-send')
  sent=page.evaluate('window.sent')
  assert sent['target']==200 and sent['quantity']==30 and sent['code']=='mvpCapsules'
  assert page.eval_on_selector('#gm-panel','e=>e.scrollWidth<=e.clientWidth')
  page.evaluate('access(false)')
  assert not page.is_visible('#gm-panel') and not page.is_visible('#cloud-gm')
  print(width,'OK')
  page.close()
 b.close()
