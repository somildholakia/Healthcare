const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const http = require('node:http');

const root = path.resolve(__dirname, '..');
const served = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.mjs', ['app.mjs', 'text/javascript; charset=utf-8']],
  ['/clinic.mjs', ['clinic.mjs', 'text/javascript; charset=utf-8']],
  ['/planner.mjs', ['planner.mjs', 'text/javascript; charset=utf-8']],
  ['/wayfinding.mjs', ['wayfinding.mjs', 'text/javascript; charset=utf-8']],
  ['/wayfinding-data.mjs', ['wayfinding-data.mjs', 'text/javascript; charset=utf-8']],
  ['/wayfinding-3d.mjs', ['wayfinding-3d.mjs', 'text/javascript; charset=utf-8']],
  ['/assets/logo.svg', ['assets/logo.svg', 'image/svg+xml']],
  ['/assets/studio.svg', ['assets/studio.svg', 'image/svg+xml']],
]);
const server = http.createServer((req, res) => {
  const asset = served.get(new URL(req.url, 'http://localhost').pathname);
  if (!asset) return res.writeHead(404).end();
  res.setHeader('Content-Type', asset[1]);
  res.end(fs.readFileSync(path.join(root, asset[0])));
});

async function visitDesk(page) {
  const heading = text => page.getByRole('heading', {name:text,exact:true});
  const btn = text => page.getByRole('button', {name:text,exact:true});
  const fixture = (id) => page.locator(id);
  const loops = [];

  // 1. Native disclosure makes service detail accessible without another destination.
  const primary=fixture('[data-service-detail="primary"]');
  await primary.locator('summary').focus();
  await page.keyboard.press('Enter');
  assert.equal(await primary.getAttribute('open'),'');
  assert.equal(await primary.getByText('30-minute sample').isVisible(),true);
  assert.equal(await primary.getByText('1 sample team member').isVisible(),true);
  loops.push('service disclosure, keyboard and count');

  // 2. Intersect search filters and make an empty set recoverable.
  await page.getByLabel('Team search').fill('   eLeNa ');
  await page.getByLabel('Language',{exact:true}).selectOption('Spanish');
  await page.getByLabel('Visit format',{exact:true}).selectOption('video');
  assert.equal(await fixture('#team-cards article').count(),1);
  assert.equal(await heading('Dr. Elena Ruiz').isVisible(),true);
  await page.getByLabel('Language',{exact:true}).selectOption('Hindi');
  assert.equal(await page.getByText('No sample team members match those filters.',{exact:false}).isVisible(),true);
  await btn('Clear team filters').click();
  assert.equal(await fixture('#team-cards article').count(),6);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'clinician-query');
  loops.push('combined search, empty result and reset focus');

  // 3. Keep material profile details local, with a matching booking entry.
  const elena=fixture('#team-cards article').filter({has:heading('Dr. Elena Ruiz')});
  await elena.locator('summary').click();
  assert.equal(await elena.getByText('Garden Wing',{exact:true}).isVisible(),true);
  await btn('Try booking with Dr. Elena Ruiz').click();
  assert.equal(await fixture('#provider').inputValue(),'elena');
  await page.keyboard.press('Escape');
  loops.push('profile data agrees with booking preselection');

  // 4. Block a third selection and restore focus when removing a comparison.
  await btn('Compare Dr. Sana Mehta').click();
  await btn('Compare Dr. Elena Ruiz').click();
  assert.equal(await fixture('#compare-cards article').count(),2);
  assert.equal(await btn('Compare Dev Shah, PT').isDisabled(),true);
  await btn('Remove Dr. Sana Mehta').click();
  assert.equal(await btn('Compare Dev Shah, PT').isEnabled(),true);
  assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Compare Dr. Sana Mehta');
  await btn('Clear comparison').click();
  assert.equal(await fixture('#compare-panel').isVisible(),false);
  loops.push('comparison cap, remove, clear, and focus');

  // 5. Directory filters map to real venue identifiers and available demo clinicians.
  await page.getByLabel('Location access').selectOption('parking');
  assert.equal(await fixture('#location-cards article').count(),1);
  assert.equal(await heading('Garden Wing').isVisible(),true);
  await btn('See sample appointments').click();
  assert.equal(await fixture('#booking-location').inputValue(),'garden');
  assert.equal(await fixture('#provider').inputValue(),'elena');
  loops.push('location access filter produces compatible venue and provider');

  // 6. Verify absolute alternate week and preservation across review/edit.
  const initial=await fixture('#slot-date').textContent();
  await fixture('#booking-week').selectOption('1');
  const alternate=await fixture('#slot-date').textContent();
  assert.notEqual(initial,alternate);
  assert.match(alternate,/UTC/);
  await btn('Preview request').click();
  assert.match(await fixture('#review-date').textContent(),/UTC/);
  assert.equal(await fixture('#review-location').textContent(),'Garden Wing');
  await btn('Edit choices').click();
  assert.equal(await fixture('#booking-week').inputValue(),'1');
  assert.equal(await fixture('#booking-location').inputValue(),'garden');
  await btn('Preview request').click();
  await btn('Complete demo').click();
  loops.push('sample week/date and venue survive edit');

  // 7. Verify a real non-booking calendar file, containing no provider information.
  let awaiting=page.waitForEvent('download');
  await btn('Download sample calendar event').click();
  const calendar=await awaiting;
  assert.equal(calendar.suggestedFilename(),'meridian-sample-visit.ics');
  const content=fs.readFileSync(await calendar.path(),'utf8');
  assert.match(content,/DTSTART:[0-9]{8}T[0-9]{6}Z/);
  assert.match(content,/not an appointment/);
  assert.doesNotMatch(content,/Elena|Garden Wing|Preventive/);
  await btn('Done').click();
  loops.push('downloaded valid privacy-safe calendar sample');

  // 8. Checklist progress survives a format change, but is not stored or sent.
  const mode=page.getByLabel('Checklist format');
  const item=page.getByLabel('Review your sample branch and time');
  await item.check();
  assert.equal(await fixture('#checklist-status').textContent(),'1 of 3 marked ready');
  await mode.selectOption('video');
  assert.equal(await fixture('#checklist-status').textContent(),'0 of 3 marked ready');
  await mode.selectOption('onsite');
  assert.equal(await item.isChecked(),true);
  awaiting=page.waitForEvent('download');
  await btn('Download checklist').click();
  const checklist=await awaiting;
  assert.equal(checklist.suggestedFilename(),'meridian-demo-checklist.txt');
  assert.match(fs.readFileSync(await checklist.path(),'utf8'),/\[x\] Review your sample branch and time/);
  loops.push('checklist per-mode state and actual download');

  // 9. Demonstrate realistic routing, especially remote settings and shared state.
  const guide=page.getByLabel('Choose a walkthrough');
  await guide.selectOption('virtual');
  assert.equal(await heading('Video walkthrough').isVisible(),true);
  assert.equal(await mode.inputValue(),'video');
  await btn('Try this walkthrough').click();
  assert.equal(await fixture('#booking-location').inputValue(),'video');
  await page.keyboard.press('Escape');
  await guide.selectOption('returning');
  await btn('Try this walkthrough').click();
  assert.equal(await fixture('#booking-location').inputValue(),'garden');
  assert.equal(await fixture('#service').inputValue(),'preventive');
  await page.keyboard.press('Escape');
  loops.push('guided video/return routing and checklist coordination');

  // 10. FAQ indexes synonyms, provides a no-match cue, and supports clearing.
  const faq=page.getByLabel('Search visit questions');
  await faq.fill('  PRIVACY ');
  assert.match(await fixture('#faq-status').textContent(),/matching question/);
  assert.equal(await fixture('#faq summary').first().isVisible(),false);
  await faq.fill('NothingMatches');
  assert.match(await fixture('#faq-status').textContent(),/No matching questions/);
  await faq.fill('');
  assert.equal(await fixture('#faq details:visible').count(),9);
  loops.push('FAQ synonym, no-match, and clear');
  assert.equal(loops.length,10);
  for (const [index,loop] of loops.entries()) console.log('PASS '+(index+1)+': '+loop);
}

async function testThirdPass(page) {
  const button=(name)=>page.getByRole('button',{name,exact:true});
  const board=page.locator('#schedule');
  const start=await page.locator('#board-range').textContent();
  assert.equal(await button('Previous sample week').isDisabled(),true);
  await button('Next sample week').click();
  const second=await page.locator('#board-range').textContent();
  assert.notEqual(start,second);
  await button('Next sample week').click();
  assert.equal(await button('Next sample week').isDisabled(),true);
  await button('Previous sample week').click();
  assert.equal(await page.locator('#board-range').textContent(),second);
  await board.getByLabel('Example setting').selectOption('video');
  const slots=board.locator('.board-slot');
  assert.ok(await slots.count()>0);
  for(const row of await slots.all())assert.match(await row.textContent(),/Video room/);
  await slots.first().click();
  assert.equal(await page.locator('#booking-week').inputValue(),'1');
  assert.equal(await page.locator('#booking-location').inputValue(),'video');
  await button('Preview request').click();
  await button('Complete demo').click();
  await button('View sample visit pass').click();
  await page.waitForFunction(()=>document.activeElement.id==='visit-pass-title');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'visit-pass-title');
  const original=await page.locator('#visit-pass-summary').textContent();
  assert.match(original,/Video room/);
  await button('Change sample visit').click();
  assert.equal(await page.locator('#booking-week').inputValue(),'1');
  await page.locator('#booking-week').selectOption('2');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#visit-pass-summary').textContent(),original);
  await button('Change sample visit').click();
  await page.locator('#booking-week').selectOption('2');
  await button('Preview request').click();
  await button('Complete demo').click();
  await button('View sample visit pass').click();
  assert.notEqual(await page.locator('#visit-pass-summary').textContent(),original);
  assert.match(await page.locator('#visit-pass-status').textContent(),/updated/);
  await button('Clear sample visit').click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'pass-cancel-confirm');
  await button('Keep this example').click();
  assert.equal(await button('Change sample visit').isVisible(),true);
  await button('Clear sample visit').click();
  await button('Yes, clear this example').click();
  assert.equal(await button('Choose a sample visit').isVisible(),true);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'pass-empty-book');
  assert.match(await page.locator('#visit-pass-status').textContent(),/Nothing was sent/);
  console.log('PASS schedule overview: week bounds, compatible location, exact booking handoff');
  console.log('PASS visit pass: confirm, abandon edit, change, cancel confirmation, keyboard focus');
}

async function verifyWayfinding(page) {
  const stage=page.locator('#wayfinding-stage');
  const section=page.locator('#wayfinding');
  await page.getByRole('link',{name:'Explore the sample floor model',exact:true}).click();
  assert.match(page.url(),/#wayfinding$/);
  await section.getByRole('heading',{name:'A look inside.',exact:true}).waitFor();
  assert.match(await section.textContent(),/does not depict a real building or certify accessibility/);
  const canvas=page.locator('#wayfinding-canvas');
  if(process.env.DEMO_WEBGL_TEST){
    await page.waitForFunction(()=>document.querySelector('#wayfinding-stage').dataset.mode==='3d'&&Number(document.querySelector('#wayfinding-canvas').dataset.draws)>0);
    assert.equal(await canvas.isVisible(),true);
    const capture=await canvas.screenshot({type:'png'});
    const yaw=Number(await canvas.getAttribute('data-yaw'));
    await page.getByRole('button',{name:'Rotate right',exact:true}).click();
    await page.waitForFunction(previous=>Number(document.querySelector('#wayfinding-canvas').dataset.yaw)!==previous,yaw);
    assert.notDeepEqual(await canvas.screenshot({type:'png'}),capture);
    const tilt=Number(await canvas.getAttribute('data-tilt'));
    await canvas.focus();await page.keyboard.press('ArrowUp');
    await page.waitForFunction(previous=>Number(document.querySelector('#wayfinding-canvas').dataset.tilt)>previous,tilt);
    await page.getByRole('button',{name:'Reset view',exact:true}).click();
    await page.waitForFunction(()=>Number(document.querySelector('#wayfinding-canvas').dataset.yaw)===-.45);
    const stable=await canvas.getAttribute('data-draws');
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert.equal(await canvas.getAttribute('data-draws'),stable);
  }
  const waiting=page.getByRole('button',{name:'Quiet waiting',exact:true});
  await waiting.click();
  assert.equal(await waiting.getAttribute('aria-pressed'),'true');
  assert.match(await page.locator('#map-route-title').textContent(),/Entry to quiet waiting/);
  assert.match(await page.locator('#map-route-steps').textContent(),/Turn right/);
  if(process.env.DEMO_WEBGL_TEST){
    assert.equal(await page.locator('[data-model-label=quiet]').getAttribute('data-chosen'),'true');
    await page.getByRole('button',{name:'Show overhead diagram',exact:true}).click();
    assert.equal(await stage.getAttribute('data-mode'),'diagram');
    assert.equal(await page.locator('#wayfinding-diagram').isVisible(),true);
    assert.match(await page.locator('#wayfinding-route-line').getAttribute('points'),/508,306$/);
    await page.getByRole('button',{name:'Lift',exact:true}).click();
    assert.match(await page.locator('#map-route-title').textContent(),/Entry to the lift/);
    await page.getByRole('button',{name:'Show 3D model',exact:true}).click();
    assert.equal(await page.locator('#map-route-title').textContent(),'Entry to the lift');
    assert.equal(await canvas.isVisible(),true);
    await page.getByRole('button',{name:'Companion seating',exact:true}).click();
    if(process.env.DEMO_MAP_SCREENSHOT)await page.locator('#wayfinding').screenshot({path:process.env.DEMO_MAP_SCREENSHOT,type:'jpeg',quality:88});
    const canSimulateLoss=await canvas.evaluate(surface=>{
      const ext=surface.getContext('webgl')?.getExtension('WEBGL_lose_context');
      if(!ext)return false;
      ext.loseContext();return true;
    });
    if(canSimulateLoss){
      await page.waitForFunction(()=>document.querySelector('#wayfinding-stage').dataset.mode==='diagram');
      assert.equal(await page.locator('#wayfinding-diagram').isVisible(),true);
      assert.equal(await page.locator('#map-route-title').textContent(),'Entry to companion seating');
    }
  }
  console.log('PASS wayfinding: genuine model pixels, camera buttons and keyboard, lazy event-only frames, legible selected route and overhead continuity');
}

async function main() {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const base = process.env.DEMO_URL || `http://127.0.0.1:${server.address().port}`;
  const launch = { headless: true };
  if (process.env.DEMO_CHROMIUM) launch.executablePath = process.env.DEMO_CHROMIUM;
  if(process.env.DEMO_WEBGL_TEST)launch.args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
  if (process.env.DEMO_PROXY) launch.proxy={server:process.env.DEMO_PROXY};
  const networkOptions={ignoreHTTPSErrors:process.env.DEMO_PROXY_TLS==='workspace-only'&&!!process.env.DEMO_PROXY};
  let browser;
  try {
    browser = await chromium.launch(launch);
    const desktop = await browser.newPage({ ...networkOptions, viewport: { width: 1440, height: 900 } });
    desktop.setDefaultTimeout(7000);
    const errors = [];
    const requests = [];
    desktop.on('pageerror', (err) => errors.push(err.message));
    desktop.on('request',request=>requests.push({url:request.url(),method:request.method()}));
    const home = await desktop.goto(base, { waitUntil:'domcontentloaded',timeout:40_000 });
    assert.equal(home.status(), 200);
    await desktop.locator('#team-cards article').first().waitFor();
    assert.equal(await desktop.locator('#team-cards article').count(), 6);
    assert.equal(await desktop.locator('#top > #wayfinding').count(),1);
    assert.equal(await desktop.locator('#wayfinding-stage').evaluate(stage=>stage.getBoundingClientRect().bottom<window.innerHeight),true);
    if(process.env.DEMO_WEBGL_TEST){
      await desktop.waitForFunction(()=>document.querySelector('#wayfinding-stage').dataset.mode==='3d'&&Number(document.querySelector('#wayfinding-canvas').dataset.draws)>0);
      assert.equal(await desktop.locator('#top canvas').isVisible(),true);
    }
    if (process.env.DEMO_SCREENSHOT) {
      const screenshot = { path: process.env.DEMO_SCREENSHOT };
      if (screenshot.path.endsWith('.jpg')) screenshot.quality = 87;
      await desktop.screenshot(screenshot);
    }

    const initialRequests=requests.length;

    await desktop.getByRole('button', { name: 'Preventive care', exact: true }).click();
    assert.equal(await desktop.locator('#team-cards article').count(), 2);
    assert.equal(await desktop.locator('#filter-status').textContent(), '2 sample team members shown');
    await desktop.getByRole('button', { name: 'Try booking with Dr. Elena Ruiz' }).focus();
    await desktop.keyboard.press('Enter');
    assert.equal(await desktop.getByRole('dialog').isVisible(), true);
    assert.equal(await desktop.evaluate(() => document.activeElement.id), 'booking-title');
    assert.equal(await desktop.locator('#service').inputValue(), 'preventive');
    assert.equal(await desktop.locator('#provider').inputValue(), 'elena');
    await desktop.locator('#service').selectOption('physio');
    assert.equal(await desktop.locator('#provider').inputValue(), 'dev');
    await desktop.locator('#slot').selectOption('thu');
    await desktop.getByRole('button', { name: 'Preview request' }).click();
    assert.equal(await desktop.locator('#booking-review').isVisible(), true);
    assert.equal(await desktop.locator('#review-provider').textContent(), 'Dev Shah, PT');
    await desktop.getByRole('button', { name: 'Edit choices' }).click();
    assert.equal(await desktop.locator('#slot').inputValue(), 'thu');
    await desktop.getByRole('button', { name: 'Preview request' }).click();
    await desktop.getByRole('button', { name: 'Complete demo' }).click();
    assert.match(await desktop.locator('#booking-summary').textContent(), /Physiotherapy with Dev Shah, PT · Example Thursday, 4:15 PM/);
    await desktop.getByRole('button', { name: 'Try another visit' }).click();
    assert.equal(await desktop.locator('#service').inputValue(), 'primary');
    await desktop.keyboard.press('Escape');
    assert.equal(await desktop.locator('#booking').isVisible(), false);
    assert.equal(await desktop.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Try booking with Dr. Elena Ruiz');
    assert.equal(await desktop.evaluate(() => localStorage.length + sessionStorage.length), 0);
    await visitDesk(desktop);
    await testThirdPass(desktop);
    const expanded=desktop.getByRole('heading',{name:'Mira Kulkarni, PT',exact:true});
    await desktop.getByLabel('Language',{exact:true}).selectOption('Marathi');
    assert.equal(await expanded.isVisible(),true);
    assert.equal(await desktop.locator('#team-cards article').count(),1);
    await desktop.getByRole('button',{name:'Clear team filters',exact:true}).click();
    if(process.env.DEMO_DIRECTORY_SCREENSHOT){
      const screenshot={path:process.env.DEMO_DIRECTORY_SCREENSHOT};
      if(screenshot.path.endsWith('.jpg')) screenshot.quality=87;
      await desktop.locator('#team').screenshot(screenshot);
    }
    await desktop.getByLabel('Location access',{exact:true}).selectOption('companion');
    assert.equal(await desktop.getByRole('heading',{name:'Birch Terrace',exact:true}).isVisible(),true);
    assert.equal(await desktop.locator('#location-cards article').count(),1);
    await desktop.getByRole('button',{name:'Preview video orientation',exact:true}).click();
    assert.equal(await desktop.locator('#provider').inputValue(),'nila');
    assert.equal(await desktop.locator('#booking-location').inputValue(),'video');
    await desktop.keyboard.press('Escape');
    const faq=desktop.getByLabel('Search visit questions',{exact:true});
    await faq.fill('Daylight saving');
    assert.equal(await desktop.getByText('What timezone are the sample times in?',{exact:true}).isVisible(),true);
    await faq.fill('');
    assert.equal(await desktop.locator('#schedule .board-day').count(),5);
    assert.match(await desktop.locator('#schedule .board-day').last().textContent(),/Fri/);
    console.log('PASS expanded fictional content: Marathi profile, companion location, video orientation, timezone help, and Friday schedule');
    await desktop.getByLabel('Location access',{exact:true}).selectOption('');
    await verifyWayfinding(desktop);
    if(process.env.DEMO_PLANNER_SCREENSHOT){
      const screenshot={path:process.env.DEMO_PLANNER_SCREENSHOT};
      if(screenshot.path.endsWith('.jpg')) screenshot.quality=87;
      await desktop.locator('#visit').screenshot(screenshot);
    }
    assert.equal(await desktop.evaluate(()=>localStorage.length+sessionStorage.length),0);
    const extraRequests=requests.slice(initialRequests);
    assert.ok(extraRequests.every(r=>r.method==='GET'&&r.url.endsWith('/wayfinding-3d.mjs')));
    assert.ok(extraRequests.length<=1);
    assert.ok(requests.filter(item=>item.url.includes('/wayfinding-3d.mjs')).length<=1);
    assert.ok(requests.every(item=>['GET','HEAD'].includes(item.method)));
    assert.deepEqual(errors, []);

    for (const width of [320, 390]) {
      const phone = await browser.newPage({ ...networkOptions, viewport: { width, height: 780 }, isMobile: true, hasTouch: true });
      phone.setDefaultTimeout(7000);
      await phone.goto(base,{waitUntil:'domcontentloaded',timeout:40_000});
      assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), width);
      const mobileDock=phone.getByRole('navigation',{name:'Quick visit actions'});
      assert.equal(await phone.locator('#top > #wayfinding').count(),1);
      assert.ok(await phone.locator('#wayfinding-stage').evaluate(stage=>stage.getBoundingClientRect().bottom<=document.querySelector('.mobile-dock').getBoundingClientRect().top-6));
      if(process.env.DEMO_WEBGL_TEST){
        await phone.waitForFunction(()=>document.querySelector('#wayfinding-stage').dataset.mode==='3d'&&Number(document.querySelector('#wayfinding-canvas').dataset.draws)>0);
        assert.equal(await phone.locator('#top canvas').isVisible(),true);
      }
      assert.equal(await mobileDock.isVisible(),true);
      for(const target of await mobileDock.locator('a,button').all())assert.ok((await target.boundingBox()).height>=44);
      await mobileDock.getByRole('link',{name:'Sample times'}).tap();
      await phone.getByRole('heading',{name:'Sample schedule.'}).waitFor();
      await phone.locator('.board-slot').first().tap();
      await phone.getByRole('button', { name: 'Preview request' }).tap();
      await phone.getByRole('button', { name: 'Complete demo' }).tap();
      assert.equal(await phone.getByText('Sample request complete').isVisible(), true);
      await phone.getByRole('button',{name:'View sample visit pass'}).tap();
      assert.equal(await mobileDock.isVisible(),true);
      assert.match(await phone.locator('#visit-pass-summary').textContent(),/UTC/);
      await phone.getByLabel('Choose a walkthrough').selectOption('virtual');
      await phone.getByLabel('Language',{exact:true}).selectOption('Portuguese');
      assert.equal(await phone.locator('#team-cards article').count(),1);
      assert.equal(await phone.getByRole('heading',{name:'Nila Martins',exact:true}).isVisible(),true);
      assert.equal(await phone.getByRole('heading',{name:'Video walkthrough'}).isVisible(),true);
      await phone.locator('#wayfinding').scrollIntoViewIfNeeded();
      await phone.getByRole('button',{name:'Companion seating',exact:true}).tap();
      assert.match(await phone.locator('#map-route-title').textContent(),/companion seating/);
      assert.equal(await phone.getByRole('button',{name:'Companion seating',exact:true}).evaluate(el=>el.getBoundingClientRect().height>=44),true);
      if(process.env.DEMO_WEBGL_TEST&&width===390){
        const canvas=phone.locator('#wayfinding-canvas');
        await canvas.waitFor();
        await canvas.scrollIntoViewIfNeeded();
        const rect=await canvas.boundingBox();
        const session=await phone.context().newCDPSession(phone);
        const before=await canvas.getAttribute('data-yaw');
        const x=Math.round(rect.x+rect.width*.34), y=Math.round(rect.y+rect.height*.46);
        await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        for(const dx of [14,29,46])await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y}]});
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await phone.waitForFunction(previous=>document.querySelector('#wayfinding-canvas').dataset.yaw!==previous,before);
        await session.detach();
      }

      assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),width);
      if(width===390&&process.env.DEMO_PHONE_SCREENSHOT){await phone.evaluate(()=>window.scrollTo(0,0));const screenshot={path:process.env.DEMO_PHONE_SCREENSHOT};if(screenshot.path.endsWith('.jpg'))screenshot.quality=87;await phone.screenshot(screenshot)}
      await phone.close();
    }
    const noScript = await browser.newPage({ ...networkOptions, javaScriptEnabled: false });
    await noScript.goto(base,{waitUntil:'domcontentloaded',timeout:40_000});
    assert.equal(await noScript.getByRole('button', { name: 'Try appointment booking' }).isDisabled(), true);
    assert.equal(await noScript.getByRole('heading',{name:'Care services.'}).isVisible(),true);
    assert.equal(await noScript.locator('#top #wayfinding-diagram').isVisible(),true);
    assert.equal(await noScript.getByText('Entry to reception',{exact:true}).isVisible(),true);
    const fallback=await browser.newPage({...networkOptions,viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
    await fallback.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'?null:original.call(this,type,...args)};
    });
    await fallback.goto(base,{waitUntil:'domcontentloaded',timeout:40_000});
    await fallback.locator('#wayfinding').scrollIntoViewIfNeeded();
    await fallback.waitForFunction(()=>document.querySelector('#wayfinding-stage').dataset.mode==='diagram');
    await fallback.getByRole('button',{name:'Lift',exact:true}).tap();
    assert.equal(await fallback.locator('#wayfinding-stage').evaluate(el=>getComputedStyle(el).animationName),'none');
    assert.equal(await fallback.locator('#wayfinding-diagram').isVisible(),true);
    assert.equal(await fallback.locator('#wayfinding-canvas').isVisible(),false);
    assert.equal(await fallback.locator('#map-route-title').textContent(),'Entry to the lift');
    await fallback.close();
    console.log('Verified: screenshot, filtering, keyboard focus, three-step booking, no storage/network writes, 320/390px layouts, and no-script fallback.');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
