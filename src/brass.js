import * as T from 'three'

const tau = Math.PI * 2
export const angle = (i) => (i * tau) / 12

// Turned surfaces catch the warm key light and the long blue reflection
// from the workbench. A little grain keeps the polished edges distinct.
export function metal(patina = 1) {
  return new T.ShaderMaterial({
    uniforms: { patina: { value: patina } },
    vertexShader: `
      varying vec3 n;
      varying vec3 p;
      void main(){
        n = normalize(normalMatrix * normal);
        vec4 v = modelViewMatrix * vec4(position,1.);
        p = v.xyz;
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `
      varying vec3 n;
      varying vec3 p;
      uniform float patina;
      void main(){
        vec3 N = normalize(n);
        vec3 r = reflect(vec3(0,0,-1),N);
        vec2 a = normalize(p.xy+0.001);
        float l = dot(N, normalize(vec3(-.52,.7,.46)));
        float b = dot(a, vec2(-.7,.714));
        float f = abs(dot(r,normalize(vec3(-.54,.78,.55))));
        float w = sin(8.*r.x + 5.*r.y + a.y*3. + a.x*4.);
        float brush = fract(sin(dot(floor(p.xy*1.8),vec2(12.9898,78.233))) * 43758.5453);
        float t = .18 + .42*l + .17*b + .22*pow(abs(b),6.) + .085*w + brush*.08;
        t += .5*pow(f,8.) + .32*pow(max(0.,dot(a,vec2(.72,-.694))),16.);
        t += .046*cos(1.42*length(p.xy))*(.1+abs(N.z));
        t *= patina;
        vec3 c = mix(vec3(.042,.012,.004),vec3(.62,.264,.051),clamp(t,.0,1.));
        c += vec3(.55,.60,.37)*smoothstep(.59,1.23,t);
        c += vec3(.065,.11,.106)*pow(max(0.,dot(r,normalize(vec3(.8,.34,.24)))),8.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })
}

export function mesh(parent, geo, mat, z, x = 0, y = 0) {
  const obj = new T.Mesh(geo, mat)
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}

export function turn(parent, profile, material, z = 0, segments = 192) {
  const geo = new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    segments,
  )
  geo.rotateX(Math.PI / 2)
  return mesh(parent, geo, material, z)
}

export function texture(draw, size = 2048) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')
  c.translate(size / 2, size / 2)
  c.scale(size / 1000, size / 1000)
  draw(c)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function circle(c, r, stroke, width = 1) {
  c.beginPath()
  c.arc(0, 0, r, 0, tau)
  c.strokeStyle = stroke
  c.lineWidth = width
  c.stroke()
}

function face(c) {
  const dark = c.createRadialGradient(-130, -340, 50, 0, 0, 500)
  dark.addColorStop(0, '#224446')
  dark.addColorStop(0.38, '#102324')
  dark.addColorStop(0.74, '#061215')
  dark.addColorStop(0.78, '#0b2022')
  dark.addColorStop(0.91, '#122b2b')
  dark.addColorStop(0.95, '#030b0d')
  c.fillStyle = dark
  c.fillRect(-500, -500, 1000, 1000)
  let seed = 535
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < 85000; i++) {
    c.fillStyle = rand() > 0.48 ? '#ffddb619' : '#000a1180'
    c.fillRect(rand() * 1000 - 500, rand() * 1000 - 500, 1.4, 0.85)
  }
  for (let i = 0; i < 720; i++) {
    c.rotate(tau / 720)
    c.fillStyle = i % 2 ? '#04080829' : '#bdeccf0d'
    c.fillRect(-0.8, -452, 1.5, 74)
  }
  for (const r of [286, 310, 330, 345, 370, 379, 387, 390, 450, 455])
    circle(c, r, '#d8ad646b', r === 390 ? 2 : 1)
  for (let i = 0; i < 120; i++) {
    c.save()
    c.rotate((i * tau) / 120)
    c.fillStyle = i % 5 ? '#d4b06d' : '#ffde91'
    c.fillRect(i % 5 ? -1 : -1.75, -451, i % 5 ? 2 : 3.5, i % 5 ? 8 : 13)
    if (i % 10 === 5) {
      c.translate(0, -416)
      c.fillStyle = '#d4a259'
      c.beginPath()
      c.moveTo(0, -11)
      c.lineTo(4, 0)
      c.lineTo(0, 11)
      c.lineTo(-4, 0)
      c.fill()
      for (const j of [-1, 1]) {
        c.beginPath()
        c.moveTo(j * 4, -1)
        c.bezierCurveTo(j * 18, -10, j * 36, 6, j * 56, 0)
        c.bezierCurveTo(j * 23, 3, j * 16, -12, j * 4, -1)
        c.fill()
      }
    }
    c.restore()
  }
  c.textAlign = 'center'
  c.font = 'bold 40px Georgia, "Times New Roman",serif'
  for (let i = 0; i < 12; i++) {
    const radius = i >= 10 ? 423 : 418
    const x = radius * Math.sin(angle(i)),
      y = -radius * Math.cos(angle(i))
    const gold = c.createLinearGradient(x, y - 18, x, y + 16)
    gold.addColorStop(0, '#fff3bb')
    gold.addColorStop(0.6, '#f2c57e')
    gold.addColorStop(1, '#c38441')
    c.fillStyle = '#000'
    c.fillText(i || 12, x + 1, y + 17)
    c.fillStyle = gold
    c.fillText(i || 12, x, y + 14)
    c.save()
    c.rotate(angle(i + 0.5))
    for (let dir of [-1, 1]) {
      c.save()
      c.scale(dir, 1)
      c.strokeStyle = '#ad7a39'
      c.lineWidth = 1.5
      c.beginPath()
      c.moveTo(0, -385)
      c.bezierCurveTo(2, -362, 25, -372, 32, -389)
      c.moveTo(2, -380)
      c.bezierCurveTo(16, -361, 30, -387, 17, -381)
      c.stroke()
      c.restore()
    }
    c.restore()
  }
}

// A shared bevelled wheel with six open spokes and actual meshing teeth.
function wheel(teeth) {
  const shape = new T.Shape()
  for (let i = 0; i < teeth; i++) {
    for (const [offset, r] of [
      [0, 0.85],
      [0.16, 1],
      [0.5, 1],
      [0.66, 0.85],
    ]) {
      const a = ((i + offset) * tau) / teeth
      shape[i + offset === 0 ? 'moveTo' : 'lineTo'](r * Math.cos(a), r * Math.sin(a))
    }
  }
  shape.closePath()
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6
    const hole = new T.Path()
    hole.absarc(0, 0, 0.7, a + 0.1, a + 0.95)
    hole.absarc(0, 0, 0.28, a + 0.83, a + 0.22, true)
    hole.closePath()
    shape.holes.push(hole)
  }
  const center = new T.Path()
  center.absarc(0, 0, 0.12, 0, tau)
  shape.holes.push(center)
  return new T.ExtrudeGeometry(shape, {
    depth: 0.092,
    bevelThickness: 0.035,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 5,
  })
}

export function casework(parent) {
  const gold = metal(1.14),
    bronze = metal(0.67),
    copper = metal(0.39)
  const gear = wheel(20),
    small = wheel(14)
  // Profile ordered from the outside back, over the lip to the inside.
  turn(
    parent,
    [
      [489, -18],
      [497, -8],
      [499, -1],
      [497, 6],
      [491, 11],
      [490, 17],
      [485, 21],
      [476, 24],
      [470, 22],
      [468, 19],
      [466, 22],
      [462, 23],
      [457, 20],
      [453, 13],
      [452, 4],
    ],
    gold,
  )
  turn(
    parent,
    [
      [492, 9],
      [491, 15],
      [489, 15],
      [488, 9],
    ],
    bronze,
  )
  turn(
    parent,
    [
      [481, 22],
      [480, 25],
      [478, 25],
      [477, 22],
    ],
    gold,
  )
  turn(
    parent,
    [
      [466, 19],
      [466, 23],
      [464, 23],
      [463, 19],
    ],
    bronze,
  )
  turn(
    parent,
    [
      [456, 8],
      [453, 12],
      [451, 11],
      [450, 4],
    ],
    gold,
  )
  mesh(parent, new T.CircleGeometry(499, 224), new T.MeshBasicMaterial({ map: texture(face) }), 0)
  const wheels = []
  for (let i = 0; i < 12; i++) {
    const a = angle(i + 0.5)
    const r = i % 3 === 1 ? 311 : 300
    const w = mesh(parent, gear, i % 3 === 1 ? bronze : copper, 3, r * Math.sin(a), r * Math.cos(a))
    w.scale.setScalar(i % 3 === 1 ? 59 : 57)
    wheels.push(w)
    const b = angle(i)
    const k = mesh(parent, small, bronze, 2, 286 * Math.sin(b), 286 * Math.cos(b))
    k.scale.setScalar(31)
    wheels.push(k)
    const screw = mesh(
      parent,
      new T.CylinderGeometry(6.5, 7.5, 4, 20),
      bronze,
      25,
      479 * Math.sin(a),
      479 * Math.cos(a),
    )
    screw.rotation.x = Math.PI / 2
    const notch = mesh(
      parent,
      new T.BoxGeometry(11, 2.3, 1),
      new T.MeshBasicMaterial({ color: 0x382110 }),
      27,
      479 * Math.sin(a),
      479 * Math.cos(a),
    )
    notch.rotation.z = 2 * a
  }
  const shade = texture((c) => {
    const fill = c.createRadialGradient(0, 0, 255, 0, 0, 389)
    fill.addColorStop(0, '#080b0bed')
    fill.addColorStop(0.32, '#070b0c66')
    fill.addColorStop(0.66, '#02080766')
    fill.addColorStop(0.93, '#020d0dba')
    fill.addColorStop(1, '#09161a00')
    c.fillStyle = fill
    c.fillRect(-500, -500, 1000, 1000)
    c.globalCompositeOperation = 'destination-out'
    c.beginPath()
    c.arc(0, 0, 256, 0, tau)
    c.fillStyle = '#000'
    c.fill()
  }, 1024)
  mesh(
    parent,
    new T.PlaneGeometry(1000, 1000),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
    12,
  )
  turn(
    parent,
    [
      [267, 3],
      [267, 10],
      [263, 17],
      [258, 20],
      [254, 17],
      [253, 14],
      [250, 17],
      [246, 18],
      [242, 15],
      [239, 9],
    ],
    gold,
  )
  turn(
    parent,
    [
      [258, 18],
      [257, 21],
      [255, 21],
      [254, 17],
    ],
    bronze,
  )
  return (motion) => {
    for (let i = 0; i < wheels.length; i++) wheels[i].rotation.z = motion * (i % 2 ? -20 / 14 : 1) + i
  }
}
