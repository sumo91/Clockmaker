export const parts = {
  cloud: { name: '云匣', icon: 0, color: '#65c9ff', desc: '降雨，润湿沙地' },
  seed: { name: '种荚', icon: 1, color: '#a6dc70', desc: '遇水发芽' },
  sun: { name: '日轮', icon: 2, color: '#ffc353', desc: '催熟嫩芽，结出果实' },
  gear: { name: '收能齿轮', icon: 3, color: '#55e5d2', desc: '消耗果实，护环 +1' },
  echo: {
    name: '回响棱镜',
    icon: 4,
    color: '#d698ff',
    desc: '紧跟收能，护环 +1',
    detail: '紧接在收能齿轮的下一格。若上一拍成功收能，便免费再展开一层护环。',
  },
  glass: {
    name: '储光沙漏',
    icon: 5,
    color: '#77cdff',
    desc: '释放余光，护环 +1',
    detail: '日轮结果时自动储存一份余光。沙漏可在之后的任意一格释放余光，展开一层护环。',
  },
}

export const rounds = [
  { title: '沙海初醒', worms: [[3, 6, 9]], cost: 1, rule: '在沙虫抵达前点亮护环' },
  { title: '重甲来袭', worms: [[2, 5, 8]], cost: 2, rule: '重甲沙虫需要两层护环抵挡' },
  {
    title: '双影围城',
    worms: [
      [2, 4, 6],
      [5, 8, 10],
    ],
    cost: 1,
    rule: '首次冲击耗尽护环，随后需再生',
  },
]

export const opening = () => ['cloud', null, null, 'seed', null, null, 'sun', null, null, null, 'gear', null]
export const hour = (tick) => String(tick || 12).padStart(2, '0')

export function swap(slots, a, b) {
  const layout = slots.slice()
  ;[layout[a], layout[b]] = [slots[b], slots[a]]
  return layout
}

export function eventsFor(round) {
  return round.worms
    .flatMap((steps, worm) =>
      steps.map((tick, step) => ({ tick, worm, step, attack: step === steps.length - 1 })),
    )
    .sort((a, b) => a.tick - b.tick)
}

export function initial(round) {
  return {
    tick: -1,
    part: null,
    stage: 0,
    shields: 0,
    light: false,
    effect: '',
    ok: false,
    worms: round.worms.map(() => 0),
    events: [],
    failed: false,
    defended: 0,
  }
}

export const stages = ['沙地', '湿沙', '嫩芽', '果实', '已收能']

function activate(s, prev, hasGlass) {
  switch (s.part) {
    case 'cloud':
      s.stage = 1
      return '雨水润湿了沙地'
    case 'seed':
      if (s.stage !== 1) return
      s.stage = 2
      return '种荚遇水发芽'
    case 'sun':
      if (s.stage !== 2) return
      s.stage = 3
      s.light = hasGlass
      return hasGlass ? '果实成熟，沙漏储满余光' : '日轮催熟了果实'
    case 'gear':
      if (s.stage !== 3) return
      s.stage = 4
      s.shields++
      return '消耗果实，护环 +1'
    case 'echo':
      if (prev.part !== 'gear' || !prev.ok) return
      s.shields++
      return '回响复制收能，护环 +1'
    case 'glass':
      if (!s.light) return
      s.light = false
      s.shields++
      return '释放余光，护环 +1'
  }
}

const missed = {
  seed: '沙地还未湿润',
  sun: '没有可催熟的嫩芽',
  gear: '没有成熟的果实',
  echo: '上一拍未成功收能',
  glass: '沙漏尚未储光',
}

// Each frame owns its state. Seeking through a replay never runs effects twice.
export function timeline(layout, round) {
  const events = eventsFor(round)
  const frames = []
  let prev = initial(round)
  for (const [tick, part] of layout.entries()) {
    const s = { ...prev, tick, part, worms: [...prev.worms], events: [], defended: 0 }
    const effect = activate(s, prev, layout.includes('glass'))
    s.ok = Boolean(effect)
    s.effect = effect || missed[part] || ''
    s.beforeAttack = s.shields
    for (const event of events.filter((e) => e.tick === tick)) {
      const { worm, step, attack } = event
      s.worms[worm] = step + 1
      if (attack) {
        if (s.shields < round.cost) {
          s.failed = true
        } else {
          s.defended = s.shields
          s.shields = 0
          s.worms[worm] = -1
        }
      }
      s.events.push(event)
    }
    frames.push(s)
    if (s.failed) break
    prev = s
  }
  return frames
}
