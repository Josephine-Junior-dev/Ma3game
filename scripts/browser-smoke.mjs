import { chromium } from 'playwright';

const browser = await chromium.launch({
  headless: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const pageErrors = [];
page.on('pageerror', error => pageErrors.push(error.message));

try {
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () => window.__MA3_NGANYA__?.status === 'loaded' || window.__MA3_NGANYA__?.status === 'failed',
    null,
    { timeout: 60000 }
  );

  const model = await page.evaluate(() => window.__MA3_NGANYA__);
  if (model.status !== 'loaded') throw new Error('Real Nganya failed to load: ' + model.message);
  if (model.tyres !== 4) throw new Error('Expected four real tyre meshes; found ' + model.tyres);
  if (model.frontSteeringPivots !== 2) throw new Error('Expected two steerable front wheel pivots; found ' + model.frontSteeringPivots);
  const [width, height, length] = model.dimensions;
  if (Math.abs(width - 2.05) > 0.08 || Math.abs(height - 2.35) > 0.08 || Math.abs(length - 4.55) > 0.08) {
    throw new Error('Vehicle dimensions outside fitted minibus envelope: ' + model.dimensions.join(', '));
  }

  await page.locator('#startBtn').click();
  await page.waitForFunction(() => window.__MA3_DRIVE_STATE?.active === true);
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(1200);
  const accelerated = await page.evaluate(() => window.__MA3_DRIVE_STATE);
  await page.keyboard.up('ArrowUp');
  if (!(accelerated.speed > 20)) throw new Error('Throttle did not increase vehicle speed.');

  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(350);
  const steering = await page.evaluate(() => window.__MA3_DRIVE_STATE);
  await page.keyboard.up('ArrowLeft');
  if (steering.steer !== -1) throw new Error('Steering input did not reach vehicle dynamics.');

  await page.locator('#cameraBtn').click();
  const cameraText = await page.locator('#cameraBtn').innerText();
  if (!cameraText.includes('COCKPIT')) throw new Error('Camera mode did not change to cockpit.');

  await page.locator('#pauseBtn').click();
  const paused = await page.evaluate(() => window.__MA3_DRIVE_STATE.active === false);
  if (!paused) throw new Error('Pause control did not stop the driving state.');
  await page.locator('#resumeBtn').click();
  const resumed = await page.evaluate(() => window.__MA3_DRIVE_STATE.active === true);
  if (!resumed) throw new Error('Resume control did not restart driving.');

  if (pageErrors.length) throw new Error('Browser runtime errors: ' + pageErrors.join(' | '));
  console.log(JSON.stringify({
    result: 'PASS',
    model,
    accelerationSpeed: accelerated.speed,
    steeringInput: steering.steer,
    camera: cameraText,
    pauseResume: 'PASS'
  }, null, 2));
} finally {
  await browser.close();
}
