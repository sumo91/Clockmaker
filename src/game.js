import { createWatch } from './watch.js'
import { parts, rounds, opening, swap, hour, initial, eventsFor, timeline, stages } from './rules.js'
import * as audio from './sound.js'

const $ = (id) => document.getElementById(id)
const icon = (name) => `<svg aria-hidden="true"><use href="#${name}"/></svg>`
const art = (n) =>
  `<span class="art" aria-hidden="true" style="--col:${(n % 3) * 50}%;--row:${Math.floor(n / 3) * 50}%"></span>`
const position = (tick, r) => {
  const a = (tick * Math.PI) / 6
  return `left:${50 + Math.sin(a) * r}%;top:${50 - Math.cos(a) * r}%`
}
const socketRadius = 33.2
const watch = createWatch($('dial'))
const modal = $('modal')
let index, layout, idle, frames, tick, phase, selected
let timer,
  drag,
  rate = 1
const round = () => rounds[index]
const current = () => frames[tick] || idle
const atEnd = () => tick === frames.length - 1
const editing = () => phase === 'edit'

function reset() {
  index = 0
  layout = opening()
  edit()
}
function edit() {
  clearTimeout(timer)
  selected = null
  phase = 'edit'
  tick = -1
  idle = initial(round())
  frames = timeline(layout, round())
  buildLayout()
  show()
}

function buildLayout() {
  $('round').innerHTML =
    `<span>第${'一二三'[index]}圈</span>` +
    rounds.map((_, i) => `<i class="${i === index ? 'lit' : i < index ? 'done' : ''}"></i>`).join('')
  $('chapter').textContent = round().title
  $('mission').textContent = round().rule
  $('sockets').innerHTML =
    layout
      .map((id, i) => {
        const part = parts[id]
        const name = `${hour(i)} 时 · ${part?.name || '空槽'}`
        return `<button data-tick="${i}" ${id ? `data-part="${id}"` : ''} class="slot ${id ? 'filled' : 'empty'}"
      style="${position(i, socketRadius)};--hue:${part?.color || '#8ee9d3'}" aria-label="${name}" title="${name}">${part ? art(part.icon) : ''}</button>`
      })
      .join('') +
    round()
      .worms.map((path) => `<i class="attackPin" style="${position(path.at(-1), 47.95)}"></i>`)
      .join('')
  $('parts').innerHTML = layout
    .map((id, i) => {
      if (!id) return ''
      const part = parts[id]
      return `<button class="part" data-part="${id}" data-tick="${i}" style="--hue:${part.color}" title="${part.detail || part.desc}">
      ${art(part.icon)}<span class="info"><strong>${part.name}</strong><small>${part.desc}</small></span><time>${hour(i)}:00</time></button>`
    })
    .join('')
  $('forecast').innerHTML = eventsFor(round())
    .map((e) => {
      const enemy = index === 2 ? ['前锋', '后卫'][e.worm] : '沙虫'
      const impact = ['侵入表芯', '重甲冲击 ×2', enemy + '冲击'][index]
      const text = e.attack ? impact : enemy + '逼近'
      return `<div data-event="${e.tick}" class="row ${e.attack ? 'attack' : ''}"><time>${hour(e.tick)}:00</time><i></i><b>${text}</b></div>`
    })
    .join('')
  $('enemies').innerHTML = round()
    .worms.map((_, i) => `<div class="worm ${i ? 'second' : ''}">${art(6)}</div>`)
    .join('')
}

function showSelection() {
  document.querySelectorAll('[data-tick]').forEach((node) => {
    node.classList.toggle('selected', Number(node.dataset.tick) === selected)
  })
  let tip = icon('drag') + ' 拖动零件，调整触发顺序'
  if (phase === 'pause' && !atEnd()) tip = '<button id="rewind">' + icon('restart') + ' 返回布置</button>'
  else if (current().failed) tip = icon('back') + ' 可逐拍回看失守原因'
  else if (!editing()) tip = current().light ? '沙漏已储光' : icon('clock') + ' 指针顺时针逐格触发'
  else if (selected !== null) tip = '点击目标刻度以换位'
  else if (index && layout.includes('echo')) tip = '回响棱镜只复制上一拍的收能'
  else if (index) tip = '种出果实时，沙漏自动储光'
  $('tip').innerHTML = tip
  if ($('rewind')) $('rewind').onclick = edit
}

function feedback(s) {
  if (editing()) {
    const attacks = round().worms.map((path) => hour(path.at(-1)) + ':00')
    return `<span class="label">准备中</span>·<span>冲击时刻 ${attacks.join(' 和 ')}</span>`
  }
  const message = []
  const stamp = `<span class="label">${hour(s.tick)}:00</span>`
  if (s.effect) message.push(`<span class="${s.ok ? 'good' : 'bad'}">${s.effect}</span>`)
  if (s.failed) message.push(`<span class="bad">表芯失守 · 护环 ${s.beforeAttack} / ${round().cost}</span>`)
  else if (s.defended) message.push(`<span class="good">挡住冲击 · 消耗 ${s.defended} 层</span>`)
  else if (s.events.length) message.push('沙虫向内逼近')
  if (atEnd() && !s.failed) message.push(index === 2 ? '三圈全部守住' : '本圈防守成功')
  if (!message.length) message.push(phase === 'run' ? '指针前进' : '本拍无事件')
  return stamp + ' · ' + message.join(' · ')
}

function mainButton() {
  if (editing()) return ['play', '上 弦']
  if (phase === 'run') return ['pause', '暂停']
  if (!atEnd()) return ['play', '继续']
  if (current().failed) return ['restart', '重新布置']
  return [
    ['next', '选择改装'],
    ['next', '进入末圈'],
    ['check', '查看结局'],
  ][index]
}

function show() {
  const s = current()
  watch(s)
  $('game').classList.toggle('editing', editing())
  document.querySelectorAll('[data-tick]').forEach((node) => {
    const active = Number(node.dataset.tick) === tick
    node.classList.toggle('active', active)
    node.classList.toggle('miss', active && (s.failed || (s.part && !s.ok)))
    node.classList.remove('linked')
  })
  document.querySelectorAll('[data-event]').forEach((node) => {
    node.classList.toggle('past', Number(node.dataset.event) < tick)
    node.classList.toggle('now', Number(node.dataset.event) === tick)
  })
  s.worms.forEach((step, i) => {
    const worm = $('enemies').children[i]
    worm.hidden = step < 0
    const distance = [19.4, 14.4, 9, 4][Math.max(0, step)]
    worm.style.left = 50 + distance * (i ? 1 : -1) * 0.84 + '%'
    worm.style.top = 50 + distance * 0.54 + '%'
  })
  $('impact').className = s.failed ? 'hit' : s.defended ? 'block' : ''
  $('resources').innerHTML = `<span>${icon('shield')} 护环 <b>${s.shields}</b></span>
    <span>${s.stage === 0 || s.stage === 4 ? art(7) : art([0, 0, 1, 8][s.stage])} ${stages[s.stage]}</span>`
  $('feedback').innerHTML = feedback(s)
  const [symbol, label] = mainButton()
  $('main').innerHTML = icon(symbol) + label
  $('prev').disabled = tick <= 0
  $('step').disabled = atEnd()
  showSelection()
}

function schedule() {
  clearTimeout(timer)
  timer = setTimeout(() => advance(1, true), 1050 / rate)
}
function advance(delta, run = false) {
  clearTimeout(timer)
  selected = null
  tick += delta
  phase = run && !atEnd() ? 'run' : 'pause'
  show()
  audio.beat(current())
  if (phase === 'run') schedule()
}

function mainAction() {
  if (drag || modal.open) return
  if (phase === 'run') {
    clearTimeout(timer)
    phase = 'pause'
    audio.click()
    show()
  } else if (atEnd()) {
    audio.click()
    if (current().failed) edit()
    else if (index === 0) offer()
    else if (index === 1) {
      index++
      edit()
    } else victory()
  } else {
    if (editing()) audio.wind()
    advance(1, true)
  }
}

function popup(kicker, title, content) {
  if (phase === 'run') {
    clearTimeout(timer)
    phase = 'pause'
    show()
  }
  modal.innerHTML = `<button class="close" aria-label="关闭">${icon('close')}</button><h3><span>${kicker}</span></h3>
    <h2 id="modal-title">${title}</h2>${content}`
  modal.querySelector('.close').onclick = () => modal.close()
  modal.showModal()
}
function offer() {
  const choices = ['echo', 'glass']
    .map((id) => {
      const p = parts[id]
      return `<button class="choice" data-reward="${id}" style="--hue:${p.color}">${art(p.icon)}<span><strong>${p.name}</strong>${p.detail}</span></button>`
    })
    .join('')
  popup(
    '第一圈 · 防守成功',
    '选择一枚新零件',
    '<p>下一圈，重甲沙虫将在 08:00 冲击表芯。<br>同时拥有两层护环才能挡住它。</p>' + choices,
  )
  modal.querySelectorAll('[data-reward]').forEach((node) => {
    node.onclick = () => {
      modal.close()
      audio.click()
      const slot = layout.lastIndexOf(null)
      layout[slot] = node.dataset.reward
      index++
      edit()
      selected = slot
      showSelection()
    }
  })
}
function victory() {
  const build = layout.includes('echo') ? '回响棱镜' : '储光沙漏'
  popup(
    '三圈 · 全部守住',
    '表芯安然无恙',
    `<p>你用${build}和收能齿轮挡住了两次冲击。<br>沙虫退入沙海，怀表又开始了新的轮转。</p><button class="gold" id="again">再来一局</button>`,
  )
  $('again').onclick = () => {
    modal.close()
    reset()
  }
}

function place(source, dest) {
  layout = swap(layout, source, dest)
  audio.click()
  edit()
  $('sockets').children[dest].animate([{ scale: 1.12 }, { scale: 0.94, offset: 0.56 }, { scale: 1 }], {
    duration: 210,
  })
}
function choose(i) {
  if (selected === null || i === selected) {
    selected = layout[i] && i !== selected ? i : null
    audio.click()
    showSelection()
  } else {
    place(selected, i)
  }
}
function dropTarget(e) {
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-tick]')
  if (el) return Number(el.dataset.tick)
  const rect = $('watch').getBoundingClientRect()
  const x = (e.clientX - rect.left) / rect.width - 0.5,
    y = (e.clientY - rect.top) / rect.height - 0.5
  const i = Math.round((Math.atan2(x, -y) * 6) / Math.PI + 12) % 12
  const a = (i * Math.PI) / 6
  return Math.hypot(x - (socketRadius / 100) * Math.sin(a), y + (socketRadius / 100) * Math.cos(a)) < 0.082
    ? i
    : null
}
function move(e) {
  if (!drag) return
  if (!drag.moving && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return
  if (!drag.moving) {
    drag.moving = true
    $('ghost').innerHTML = art(parts[layout[drag.i]].icon)
    $('sockets').children[drag.i].classList.add('dragging')
  }
  const i = dropTarget(e)
  if (drag.target !== i) {
    if (drag.target != null) $('sockets').children[drag.target].classList.remove('target')
    drag.target = i
    if (i !== null) $('sockets').children[i].classList.add('target')
  }
  const rect = i === null ? null : $('sockets').children[i].getBoundingClientRect()
  $('ghost').style.left = (rect ? rect.left + rect.width / 2 : e.clientX) + 'px'
  $('ghost').style.top = (rect ? rect.top + rect.height / 2 : e.clientY) + 'px'
}
function cancelDrag() {
  drag = null
  $('ghost').replaceChildren()
  document.querySelectorAll('.dragging,.target').forEach((n) => n.classList.remove('dragging', 'target'))
}
document.addEventListener('pointerdown', (e) => {
  audio.unlock()
  if (!editing() || e.button !== 0 || modal.open) return
  const el = e.target.closest('[data-tick]')
  if (el) {
    const i = Number(el.dataset.tick)
    if (layout[i]) {
      drag = { i, x: e.clientX, y: e.clientY, moving: false }
      el.setPointerCapture(e.pointerId)
    } else if (selected !== null) choose(i)
  }
})
document.addEventListener('pointermove', move)
document.addEventListener('pointerup', (e) => {
  if (!drag) return
  const { i, moving } = drag
  const dest = dropTarget(e)
  cancelDrag()
  if (!moving) choose(i)
  else if (dest !== null && dest !== i) place(i, dest)
})
document.addEventListener('pointercancel', cancelDrag)
window.addEventListener('blur', cancelDrag)
for (const event of ['pointerover', 'pointerout']) {
  document.addEventListener(event, (e) => {
    if (drag || !editing()) return
    const id = e.target.closest('[data-part]')?.dataset.part
    if (id)
      document
        .querySelectorAll('[data-part="' + id + '"]')
        .forEach((el) => el.classList.toggle('linked', event === 'pointerover'))
  })
}
document.addEventListener('keydown', (e) => {
  if (modal.open) return
  audio.unlock()
  if (e.key === 'Escape') {
    cancelDrag()
    selected = null
    showSelection()
  }
  if (e.code === 'Space' && !e.repeat) {
    e.preventDefault()
    mainAction()
  }
})
$('main').onclick = mainAction
$('crown').onclick = mainAction
$('prev').onclick = () => advance(-1)
$('step').onclick = () => advance(1)
$('rate').onclick = () => {
  rate = rate === 1 ? 2 : rate === 2 ? 3 : 1
  $('rate').textContent = rate + '×'
  audio.click()
  if (phase === 'run') schedule()
}
$('audio').onclick = () => {
  const enabled = audio.toggleAudio()
  $('audio').innerHTML = icon(enabled ? 'sound' : 'mute')
  $('audio').title = enabled ? '关闭音效' : '开启音效'
  $('audio').setAttribute('aria-label', $('audio').title)
  audio.click()
}
$('help').onclick = () => {
  popup(
    '钟表匠',
    '玩法手册',
    `<div class="instructions">
    <p><b>布置</b>　把零件拖到表盘刻度上，也可以先点零件再点目标。落在已有零件的格子会互换位置。</p>
    <p><b>上弦</b>　从 12 时顺时针走一圈。每拍先触发零件，再结算沙虫行动。红色宝石标记冲击时刻。</p>
    <p><b>守护</b>　让沙地遇水发芽，催熟果实再收能。沙虫逼近时向内走一环，抵达表芯时消耗护环。每圈资源重新积累。</p>
    <p><b>复盘</b>　上弦键两侧可逐拍查看，倍速只改变播放速度。失守后选择「重新布置」保留本圈零件再试。</p>
    </div><button class="gold" id="understood">回到怀表</button>`,
  )
  $('understood').onclick = () => modal.close()
}
$('reset').onclick = () => {
  popup(
    '钟表匠',
    '重新开局？',
    '<p>当前布局和改装将清空，从第一圈开始。</p><button id="confirm" class="gold">重新开局</button>',
  )
  $('confirm').onclick = () => {
    modal.close()
    reset()
  }
}
reset()
