// Browser acceptance. All moves go through the visible controls and mouse.
// Run with EVIDENCE_DIR set for tab recordings (Chromium with tab capture).
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const out = process.env.EVIDENCE_DIR
if (out) mkdirSync(out, { recursive: true })
const channel = process.env.CHANNEL || (existsSync('/Applications/Microsoft Edge.app') ? 'msedge' : undefined)
const demo = new URL('../dist/index.html', import.meta.url)
let browser

async function recordTab(page) {
  await page.evaluate(async () => {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      preferCurrentTab: true,
      video: { frameRate: 24 },
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    })
    if (
      stream.getVideoTracks()[0].getSettings().displaySurface !== 'browser' ||
      !stream.getAudioTracks().length
    )
      throw Error('Need tab video and audio')
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp8,opus',
      videoBitsPerSecond: 5000000,
    })
    const chunks = []
    recorder.ondataavailable = (e) => chunks.push(e.data)
    window.stopRecording = () =>
      new Promise((resolve) => {
        recorder.onstop = () => {
          stream.getTracks().forEach((track) => track.stop())
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result.split(',')[1])
          reader.readAsDataURL(new Blob(chunks))
        }
        recorder.stop()
      })
    recorder.start(1000)
  })
}

async function play(page, choice) {
  const el = (css) => page.locator(css)
  const text = async (css) => (await el(css).innerText()).replace(/\s+/g, ' ')
  const click = (css) => el(css).click()
  const slot = (i) => '.slot[data-tick="' + i + '"]'
  const beat = async (regexp) => el('#feedback').filter({ hasText: regexp }).waitFor()
  const wait = (ms) => page.waitForTimeout(ms)
  const settle = async (ms) => {
    if (out) await wait(ms)
  }
  const layout = () =>
    el('#parts .part').evaluateAll((nodes) =>
      nodes.map((n) => n.querySelector('strong').textContent + '@' + n.querySelector('time').textContent),
    )
  const check = async (label) => {
    const info = [
      label,
      await text('#chapter'),
      await text('#feedback'),
      await text('#resources'),
      (await layout()).join(' '),
    ]
    console.log(info.join(' | '))
    log.push(info)
  }
  const log = []
  const move = async (a, b) => {
    const bounds = async (i) => {
      const box = await el(slot(i)).boundingBox()
      return [box.x + box.width / 2, box.y + box.height / 2]
    }
    const id = await el(slot(a)).getAttribute('data-part')
    assert.ok(id)
    await page.mouse.move(...(await bounds(a)))
    await page.mouse.down()
    await page.mouse.move(...(await bounds(b)), { steps: out ? 14 : 5 })
    assert.equal(await el('.slot.target').getAttribute('data-tick'), String(b))
    await settle(140)
    await page.mouse.up()
    assert.equal(await el(slot(b)).getAttribute('data-part'), id)
    await settle(280)
  }
  const forecast = async () => el('.row.attack time').allTextContents()
  const shield = async (n) => assert.equal(await text('#resources b'), String(n))
  const finish = async () => {
    await beat(/防守成功|全部守住/)
    await settle(740)
    await click('#main')
  }
  const fresh = await layout()
  assert.deepEqual(await forecast(), ['09:00'])
  assert.equal(await el(slot(10)).getAttribute('data-part'), 'gear')
  if (out) await recordTab(page)
  await settle(780)
  await check('布置')
  await click('#rate')
  await click('#main')
  if (choice === 'echo') {
    await beat(/种荚遇水/)
    await click('#main')
    const paused = await text('#feedback')
    await wait(850)
    assert.equal(await text('#feedback'), paused)
    assert.match(await text('#main'), /继续/)
    await click('#step')
    await click('#prev')
    assert.equal(await text('#feedback'), paused)
    await check('暂停和前后单步')
    await click('#main')
  }
  await beat(/表芯失守/)
  await shield(0)
  assert.match(await text('#feedback'), /09:00/)
  assert.match(await text('#resources'), /果实/)
  await check('失守')
  await settle(800)
  await click('#prev')
  await beat(/08:00/)
  await settle(540)
  await click('#step')
  await beat(/09:00/)
  await settle(550)
  await click('#main')
  assert.deepEqual(await layout(), fresh)
  await move(10, 9)
  assert.deepEqual(await forecast(), ['09:00'])
  await check('仅调整收能')
  await click('#crown')
  await beat(/挡住冲击/)
  assert.match(await text('#feedback'), /09:00.*消耗果实/)
  await check('同拍挡住')
  await finish()
  await settle(870)
  await click('[data-reward="' + choice + '"]')
  assert.deepEqual(await forecast(), ['08:00'])
  await settle(440)
  await move(9, 7)
  await move(11, 8)
  await check('改装')
  await click('#main')
  await beat(/挡住冲击/)
  assert.match(await text('#feedback'), /08:00.*消耗 2 层/)
  await check('挡住重甲')
  await finish()
  assert.deepEqual(await forecast(), ['06:00', '10:00'])
  await settle(480)
  await move(6, 5)
  await move(7, 6)
  await move(8, choice === 'echo' ? 7 : 10)
  await check('末圈布置')
  await click('#main')
  await beat(/挡住冲击/)
  assert.match(await text('#feedback'), /06:00.*消耗果实/)
  await shield(0)
  await check('第一次冲击')
  await beat(/07:00/)
  await shield(choice === 'echo' ? 1 : 0)
  if (choice === 'echo') assert.match(await text('#feedback'), /回响复制/)
  await check('回响或储光')
  await beat(/10:00/)
  assert.match(await text('#feedback'), /挡住冲击/)
  if (choice === 'glass') assert.match(await text('#feedback'), /释放余光/)
  await check('第二次冲击')
  await finish()
  await settle(940)
  await click('#again')
  assert.deepEqual(await layout(), fresh)
  assert.equal(await text('#chapter'), '沙海初醒')
  await check('重新开局')
  await settle(650)
  if (out) {
    const data = await page.evaluate(() => window.stopRecording())
    writeFileSync(join(out, choice + '.webm'), Buffer.from(data, 'base64'))
    writeFileSync(join(out, choice + '.json'), JSON.stringify(log, null, 2))
  }
}

try {
  browser = await chromium.launch({
    channel,
    headless: true,
    ...(out
      ? {
          ignoreDefaultArgs: ['--mute-audio'],
          args: ['--auto-accept-this-tab-capture', '--auto-select-tab-capture-source-by-title=Clockmaker'],
        }
      : {}),
  })
  console.log(channel || 'chromium', browser.version(), demo.href)
  for (const choice of ['echo', 'glass']) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    page.setDefaultTimeout(11000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.goto(demo.href)
    await page.waitForSelector('.slot')
    await play(page, choice)
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser?.close()
}
