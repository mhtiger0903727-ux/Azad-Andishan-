"""Public deployment smoke check with an isolated, anonymous mobile context."""
from pathlib import Path
from time import monotonic
from urllib.parse import urlsplit


def check_home(browser):
    origin = 'https://azadandishan.com/'
    for url in (origin, 'https://www.azadandishan.com/'):
        ctx = browser.new_context(viewport={'width':360,'height':800}, is_mobile=True,has_touch=True)
        try:
            page = ctx.new_page()
            page.set_default_timeout(9000)
            page.on('pageerror', lambda e: print('HOME error',str(e)[:120]))
            page.on('requestfailed', lambda r: print('HOME failed',urlsplit(r.url).hostname,r.failure))
            start=monotonic()
            res=page.goto(url,wait_until='domcontentloaded',timeout=16000)
            print('HOME initial',url,res.status,urlsplit(page.url).hostname,round(monotonic()-start,2),
                  'source matches',res.body()==Path('index.html').read_bytes())
            page.click('#homeExplore')
            page.wait_for_selector('#menuBtn[aria-expanded=true]')
            page.click('#closeBtn')
            print('HOME menu ready',url,round(monotonic()-start,2))
            if url!=origin:
                continue
            worker=ctx.request.get(origin+'sw.js',timeout=7000)
            print('HOME worker',worker.status,worker.body()==Path('sw.js').read_bytes())
            page.wait_for_function('!!navigator.serviceWorker.controller',timeout=12000)
            print('HOME worker active',page.evaluate('caches.keys()'))
            for offline in (False,True,False):
                ctx.set_offline(offline)
                res=page.reload(wait_until='domcontentloaded',timeout=12000)
                page.click('#homeExplore')
                page.wait_for_selector('#menuBtn[aria-expanded=true]')
                page.click('#closeBtn')
                print('HOME reload menu ready offline=',offline,res.status,res.from_service_worker)
        except Exception as e:
            print('HOME diagnostic',url,str(e)[:210])
        finally:
            ctx.close()
