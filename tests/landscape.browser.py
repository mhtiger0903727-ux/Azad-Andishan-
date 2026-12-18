import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    page=browser.new_page(viewport={'width':360,'height':800},offline=True)
    page.goto(Path(sys.argv[1]).resolve().as_uri())
    page.wait_for_selector('#save',state='visible')
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    old=page.locator('#save').get_attribute('href')
    for selector in ['#new','#trees','#sun','#sky']:
        if selector=='#sky':page.select_option(selector,index=2)
        else:page.click(selector)
        new=page.locator('#save').get_attribute('href')
        assert new and new!=old
        old=new
    page.fill('#prompt','شب بدون درخت و بدون ماه')
    page.click('#apply')
    assert page.locator('#sky').evaluate('(e)=>e.selectedIndex')==2
    assert not page.is_checked('#trees') and not page.is_checked('#sun')
    last=page.get_attribute('#save','href')
    page.fill('#prompt','شب با خورشید')
    page.click('#apply')
    assert page.get_attribute('#save','href')==last
    assert 'سازگار' in page.inner_text('#feedback')
    page.locator('#examples button').first.click()
    assert page.is_checked('#sun') and page.is_checked('#trees')
    page.fill('#prompt','روز بارانی با جنگل')
    page.click('#apply')
    assert page.is_checked('#forest') and page.is_checked('#clouds')
    assert page.input_value('#weather')=='rain' and page.is_disabled('#clouds')
    page.uncheck('#trees')
    assert not page.is_checked('#forest')
    page.check('#forest')
    assert page.is_checked('#trees')
    page.select_option('#weather','snow')
    page.select_option('#weather','dry')
    assert page.is_enabled('#clouds')
    with page.expect_download() as e:page.click('#save')
    assert Image.open(e.value.path()).size==(600,400)
    page.fill('#duration','0')
    page.click('#record')
    assert 'مثبت' in page.inner_text('#note')
    page.fill('#duration','2')
    page.click('#record')
    assert page.is_disabled('#sky')
    page.wait_for_selector('#film',state='visible',timeout=15000)
    with page.expect_download() as video:page.click('#film')
    assert video.value.path().stat().st_size>1000
    assert page.is_enabled('#sky')
    page.fill('#duration','60')
    page.click('#record')
    page.wait_for_timeout(800)
    page.click('#stop')
    page.wait_for_selector('#film',state='visible',timeout=15000)
    assert page.is_enabled('#record')
    browser.close()
