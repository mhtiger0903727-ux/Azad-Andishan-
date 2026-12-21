"""Public deployment smoke check with an isolated, anonymous mobile context."""
from pathlib import Path
from time import monotonic
from urllib.parse import urlsplit


def check_home(browser):
    origin = 'https://azadandishan.com/'
    # A slow or unavailable application must still leave usable native links.
    plain=browser.new_context(viewport={'width':360,'height':800},is_mobile=True,has_touch=True,java_script_enabled=False)
    try:
        fallback=plain.new_page()
        fallback.set_default_timeout(7000)
        fallback.goto(origin+'index.html?start=8',wait_until='domcontentloaded')
        for button in ['#homeExplore','#menuBtn']:
            fallback.click(button)
            fallback.wait_for_selector('#quickNav a[href="./ai/"]:visible')
            fallback.click('#quickNav a[href="#home"]')
            fallback.wait_for_selector('#quickNav',state='hidden')
        print('HOME native navigation works without JavaScript')
    finally:
        plain.close()
    for url in (origin, 'https://www.azadandishan.com/'):
        ctx = browser.new_context(viewport={'width':360,'height':800}, is_mobile=True,has_touch=True)
        try:
            page = ctx.new_page()
            page.set_default_timeout(9000)
            ctx.route('https://cdn.jsdelivr.net/**',lambda route:route.abort())
            ctx.route('**/app.js*',lambda route:route.abort())
            page.on('response', lambda r: print('HOME browser client',urlsplit(r.url).path,r.status) if '/vendor/supabase-' in r.url else None)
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
            ctx.set_offline(True)
            studio=page.goto(origin+'ai/index.html?open=9',wait_until='domcontentloaded')
            assert studio.from_service_worker and studio.body()==Path('ai/index.html').read_bytes()
            page.fill('#idea','۱۲+۳')
            page.click('#send')
            assert page.inner_text('#quickReply output')=='15'
            print('STUDIO public offline launch and calculation passed')
            page.fill('#idea','یه داستان کوتاه با بارون، گیتار و دلتنگی بنویس')
            page.click('#send')
            page.wait_for_selector('#exchanges p:has-text("روی سیم‌های گیتار")',timeout=6000)
            print('STUDIO public transformer offline generation passed')
            ctx.set_offline(False)
            recovery=page.goto(origin+'light.html',wait_until='domcontentloaded')
            print('HOME light',recovery.status,recovery.body()==Path('light.html').read_bytes())
            page.click('nav a[href$="#home"]',timeout=5000)
            page.wait_for_selector('#homeExplore',timeout=9000)
            print('HOME retry ready')
            page.on('response', lambda r: print('HOME API',urlsplit(r.url).path,r.status) if '/rest/v1/' in r.url else None)
            for route,selector in [('feedTitle','#feed article, #emptyFeed'),('storySection','#storyList > *'),('weeklySection','#weeklyList > *'),('newsSection','#newsList > *'),('musicSection','#musicList h3'),('installSection','#installHelp'),('about','#siteAboutText'),('account','#email')]:
                try:
                    page.click('#menuBtn')
                    page.click('#drawer a[href="#'+route+'"]')
                    page.locator(selector).first.wait_for(state='visible',timeout=12000)
                    print('HOME route',route,'error' if 'انجام نشد' in page.locator(selector).first.inner_text() else 'ready')
                except Exception as e:
                    print('HOME route',route,str(e)[:100])
            ctx.set_offline(True)
            page.click('#menuBtn')
            page.click('#drawer a[href="#newsSection"]')
            page.wait_for_selector('#connectionRetry:visible',timeout=15000)
            print('HOME disconnected retry visible')
            with page.expect_response(lambda r:urlsplit(r.url).path=='/rest/v1/site_news' and r.status==200,timeout=14000):
                ctx.set_offline(False)
            page.wait_for_selector('#connectionRetry',state='hidden')
            page.locator('#newsList').get_by_text('بارگذاری اخبار انجام نشد',exact=False).wait_for(state='hidden')
            print('HOME automatic reconnection ready')
            for path in ('music/','ai/','?admin=1#account'):
                res=page.goto(origin+path,wait_until='domcontentloaded',timeout=14000)
                print('HOME direct',path,res.status)
        except Exception as e:
            print('HOME diagnostic',url,str(e)[:210])
        finally:
            ctx.close()
