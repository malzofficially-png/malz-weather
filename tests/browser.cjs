const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || '/usr/bin/chromium', args:['--no-sandbox']});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
    page.setDefaultTimeout(5500);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', e => { if(e.type() === 'error') errors.push(e.text()); });
    const url = process.env.DEMO || pathToFileURL(path.resolve('index.html')).href;
    const get = id => page.locator('#'+id);
    const click = id => get(id).click();
    const fill = (id,value) => get(id).fill(value);
    const content = id => get(id).innerText();
    const val = id => get(id).inputValue();
    await page.goto(url);
    for (const width of [1440, 820, 390, 320]) {
      await page.setViewportSize({width,height:900});
      for (const mode of ['light','dark']) {
        await click('theme');
        assert.equal(await page.locator('html').getAttribute('data-theme'),mode);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at '+width);
      }
    }
    await page.setViewportSize({width:1320,height:880});
    await page.waitForFunction(()=>Array.from(document.images).every(i=>i.complete && i.naturalWidth));
    if (process.env.CAPTURE) {
      const fs = require('node:fs');
      fs.mkdirSync('screenshots',{recursive:true});
      await page.screenshot({path:'screenshots/desktop.png',fullPage:true});
      await page.setViewportSize({width:390,height:844});
      await page.screenshot({path:'screenshots/mobile.png',fullPage:true});
      await page.setViewportSize({width:1320,height:880});
    }
    await page.route('https://geocoding-api.open-meteo.com/**',r=>r.fulfill({json:{results:[{name:'Test city',latitude:2,longitude:100,country:'MY'}]}}));
await page.route('https://api.open-meteo.com/**',r=>r.fulfill({json:{current:{temperature_2m:30,weather_code:1,time:'2026-01-01T13:00',relative_humidity_2m:79,wind_speed_10m:8},daily:{time:Array(7).fill('2026-01-01'),temperature_2m_min:Array(7).fill(21),temperature_2m_max:Array(7).fill(33),weather_code:Array(7).fill(61)}}}));
await page.locator('#search button').click();
await get('forecast').waitFor();
assert.equal(await content('temp'),'30°C');
assert.equal(await get('days').locator('.card').count(),7);
await page.route('https://geocoding-api.open-meteo.com/**',r=>r.fulfill({json:{}}));
await page.locator('#search button').click();
await page.getByText(/No city found/).waitFor();
    assert.deepEqual(errors, []);
    console.log('Passed layout, theme, image and interaction checks');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
