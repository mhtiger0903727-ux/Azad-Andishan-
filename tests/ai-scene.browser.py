import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    page=browser.new_page(viewport={'width':360,'height':800},offline=True)
    page.goto(Path(sys.argv[1]).resolve().as_uri())
    assert page.evaluate('document.documentElement.scrollWidth<=360')
    old=page.locator('#save').get_attribute('href')
    page.click('#shuffle')
    assert old and old!=page.locator('#save').get_attribute('href')
    for i in [0,2,4]:page.locator('select').nth(i).select_option(index=4)
    assert page.locator('#save').is_hidden()
    page.locator('select').first.select_option(index=1)
    with page.expect_download() as e:page.click('#save')
    assert Image.open(e.value.path()).size==(128,128)
    browser.close()
