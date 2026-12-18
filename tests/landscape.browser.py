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
    with page.expect_download() as e:page.click('#save')
    assert Image.open(e.value.path()).size==(600,400)
    browser.close()
