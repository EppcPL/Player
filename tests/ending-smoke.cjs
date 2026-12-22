const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  try {
    const context = await browser.newContext({viewport:{width:1280,height:720}});
    const file = fs.readFileSync('ending-sample.webm');
    const base = process.env.PLAYER_TEST_URL || 'http://127.0.0.1:8765/index.html';
    const errors = [];
    // Serve seekable media in the test even if the development server lacks HTTP range support.
    await context.route('**/ending-sample.webm', async route => {
      const match = route.request().headers().range?.match(/^bytes=(\d+)-(\d*)$/);
      if (!match) return route.fulfill({contentType:'video/webm',body:file,headers:{'accept-ranges':'bytes'}});
      const start = Number(match[1]), end = match[2] ? Math.min(Number(match[2]),file.length-1) : file.length-1;
      await route.fulfill({status:206,contentType:'video/webm',body:file.subarray(start,end+1),headers:{'accept-ranges':'bytes','content-range':`bytes ${start}-${end}/${file.length}`}});
    });
    await context.route('https://fonts.googleapis.com/**',r=>r.abort());
    let database = {ownerUid:'test',title:'Test',episodes:[
      {id:'first',params:'v=ending-sample.webm&e=Pierwszy&ed=0%3A00-0%3A30'},
      {id:'second',params:'v=sample.webm&e=Drugi'}
    ]};
    await context.route('**/firebase-client.mjs',route=>route.fulfill({contentType:'text/javascript',body:`export async function fetchSeries(){return ${JSON.stringify(database)}}`}));
    const page = await context.newPage(); page.on('pageerror',e=>errors.push(e.message));
    const series = base+'?series=test';
    async function play(url) {
      await page.goto(url); await page.waitForSelector('#big');
      await page.waitForFunction(()=>Number.isFinite(document.querySelector('#v').duration));
      await page.click('#big'); await page.waitForFunction(()=>!document.querySelector('#v').paused);
    }
    await play(series);
    await page.waitForSelector('#endingPrompt');
    await page.locator('#v').hover({position:{x:50,y:50}});
    const ctrl = await page.locator('#ctrl').boundingBox();
    assert.ok(ctrl.height <= 55, 'compact desktop controls');
    assert.match(await page.locator('#endingTitle').textContent(),/Drugi/);
    assert.ok(await page.locator('#endingWatch').isVisible());
    if(process.env.PLAYER_SCREENSHOT) await page.screenshot({path:'/tmp/player-compact-desktop.png'});
    await page.waitForURL(/episode=second&autoplay=1/,{timeout:8500});
    assert.match(await page.locator('#title').textContent(),/Drugi/);
    // Pause halts countdown; the viewer can opt out for this episode and keep watching.
    await play(series);
    await page.waitForSelector('#endingPrompt');
    await page.evaluate(()=>document.querySelector('#v').pause());
    const countdown = await page.locator('#endingCount').textContent();
    await page.waitForTimeout(1400);
    assert.equal(await page.locator('#endingCount').textContent(),countdown);
    await page.click('#endingWatch'); await page.waitForSelector('#endingPrompt',{state:'hidden'});
    await page.evaluate(()=>document.querySelector('#v').play());
    await page.waitForTimeout(5700);
    assert.equal(page.url(),series);
    assert.ok(await page.locator('#endingPrompt').isHidden());
    // On a mobile viewport, a post-credit scene must remain available.
    await page.setViewportSize({width:390,height:220});
    database.episodes[0].params='v=ending-sample.webm&e=Pierwszy&ed=0%3A00-0%3A12';
    await play(series); await page.waitForSelector('#endingPrompt');
    assert.equal(await page.locator('#endingGo').textContent(),'Pomiń teraz');
    const prompt = await page.locator('#endingPrompt').boundingBox();
    assert.ok(prompt.x>=0 && prompt.y>=0 && prompt.x+prompt.width<=390 && prompt.y+prompt.height<=220, 'prompt fits mobile player');
    if(process.env.PLAYER_SCREENSHOT) await page.screenshot({path:'/tmp/player-compact-mobile.png'});
    await page.waitForFunction(()=>document.querySelector('#v').currentTime>=12,{},{timeout:8500});
    assert.equal(page.url(),series);
    assert.ok(await page.locator('#endingPrompt').isHidden());
    // Automatic ending can be globally disabled; manual skipping remains available.
    await page.evaluate(()=>localStorage.setItem('pl_autoending','0'));
    await play(series); await page.waitForTimeout(700);
    assert.ok(await page.locator('#endingPrompt').isHidden());
    assert.ok(await page.locator('#skip').evaluate(el=>el.classList.contains('on')));
    assert.deepEqual(errors,[]);
    console.log('PASS: compact layout desktop/mobile, auto-next on ending, pause, opt-out, post-credit scene, disabled auto-ending');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1)});
