import { words, type Pair } from './dialogue'
import { canvas, blobOf } from './media'
type Brush = CanvasRenderingContext2D
type Art = {
  standing: HTMLImageElement
  holding: HTMLImageElement
  poses: HTMLImageElement
  porch: HTMLImageElement
  puja: HTMLImageElement
  hands: HTMLImageElement
  lotus: HTMLImageElement
}
export type Stage = Art & { photo: HTMLCanvasElement; style: number; character: number; reduce: boolean }
async function image(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}
export async function artwork(): Promise<Art> {
  const [poses, porch, puja, hands, standing, holding, lotus] = await Promise.all(
    ['poses', 'porch', 'puja', 'hands', 'standing', 'holding']
      .map((name) => image('/art/' + name + '.webp'))
      .concat(image('/lotus.svg')),
  )
  await Promise.all([
    document.fonts.load('700 36px "Noto Sans Telugu Variable"', 'అమ్మ'),
    document.fonts.load('700 50px "Fraunces Variable"', 'AmmaDishti'),
    document.fonts.load('800 48px "Noto Serif Telugu Variable"', 'దిష్టి'),
  ])
  return { poses, porch, puja, hands, standing, holding, lotus }
}
const tau = Math.PI * 2
const { sin, cos } = Math
function rect(c: Brush, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
function portrait(c: Brush, a: Stage, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  c.scale(r / 164, r / 164)
  c.shadowColor = '#4f1b0977'
  c.shadowOffsetY = 9
  c.shadowBlur = 18
  rect(c, -187, -187, 374, 374, 35, '#91390b')
  c.shadowColor = 'transparent'
  const border = c.createLinearGradient(-180, -180, 180, 180)
  ;['#d87613', '#fff9a6', '#eba326', '#ae4f0a', '#ffda56', '#ffae19'].forEach((s, i) =>
    border.addColorStop(i / 5, s),
  )
  c.fillStyle = border
  c.beginPath()
  c.roundRect(-183, -183, 366, 366, 32)
  c.fill()
  for (let i = 0; i < 4; i++) {
    for (let j = -144; j <= 144; j += 16) {
      c.fillStyle = '#fff3a9'
      c.beginPath()
      c.arc(j, -176, 3.6, 0, tau)
      c.fill()
    }
    c.drawImage(a.puja, 537, 326, 430, 304, -224, -201, 110, 78)
    c.rotate(Math.PI / 2)
  }
  rect(c, -168, -168, 336, 336, 20, '#6d2c0b')
  c.beginPath()
  c.roundRect(-164, -164, 328, 328, 17)
  c.clip()
  c.drawImage(a.photo, -164, -164, 328, 328)
  c.restore()
}
function character(c: Brush, a: Stage, id: number, x: number, y: number, w: number) {
  c.drawImage(a.poses, (id % 3) * 512, Math.floor(id / 3) * 512, 512, 502, x, y, w, w * 0.981)
}
function petals(c: Brush, time: number, count: number) {
  c.save()
  for (let j = 0; j < count; j++) {
    const x = (j * 327.34 + time * 26 + 26 * sin(time * 1.6 + j)) % 1010,
      y = ((j * 123.6 + time * (80 + (j % 5) * 16)) % 640) - 30
    c.save()
    c.translate(x, y)
    c.rotate(j + time * 2.4)
    c.fillStyle = ['#ff8500', '#f1b215', '#dc481c', '#ffce2f'][j % 4]
    c.beginPath()
    c.ellipse(0, 0, 4 + 2 * sin(time + j), 10, 0, 0, tau)
    c.fill()
    c.restore()
  }
  c.restore()
}

function gesture(c: Brush, a: Stage, i: number, u: number, seconds: number) {
  const kind = i === 12 || a.style === 3 ? 2 : a.style === 0 ? (i === 5 || i === 7 ? 1 : 0) : a.style - 1
  const angle = tau * u + Math.PI
  // The hand traces the frame, with the elbow tucked behind the sari.
  const arc = i === 4 || i === 5
  const dx = arc ? (i === 4 ? -1 : 1) * Math.sin(u * Math.PI) * 154 : cos(angle) * 171
  const dy = arc ? cos(u * Math.PI) * 151 : sin(angle) * 167
  const x = 684 + dx,
    y = 302 + dy
  const pivotX = 366 + Math.max(0, dx) * 0.31,
    pivotY = 417
  const length = Math.hypot(x - pivotX, y - pivotY)
  c.save()
  c.translate(pivotX, pivotY)
  c.rotate(Math.atan2(y - pivotY, x - pivotX))
  const scale = Math.min(0.5, Math.max(0.34, length / 535))
  const sy = kind < 2 ? 0 : 500,
    sx = (kind % 2) * 760
  // Extend the forearm independently so the hand and objects keep their proportions.
  c.drawImage(a.hands, sx + 39, sy, 175, 395, 0, -274 * scale, length - 330 * scale + 1, 395 * scale)
  c.drawImage(a.hands, sx + 214, sy, 521, 395, length - 330 * scale, -274 * scale, 521 * scale, 395 * scale)
  c.restore()
  c.save()
  c.fillStyle = '#ffdc58'
  for (let j = 0; j < 10; j++) {
    const q = j * 0.63 + seconds
    c.beginPath()
    c.arc(x + 89 * cos(q), y + 72 * sin(q), 2.8 + sin(seconds * 4 + j), 0, tau)
    c.fill()
  }
  c.restore()
}

export function draw(c: Brush, a: Stage, key: string, i: number, progress: number, elapsed: number) {
  const t = a.reduce ? 0 : elapsed
  const u = a.reduce ? 0.35 : Math.min(1, progress)
  c.drawImage(a.porch, 0, 0, 1000, 601)
  portrait(c, a, 705, 293, 162)
  const reaching = (i >= 4 && i <= 8) || i === 12
  if (reaching) gesture(c, a, i, u, t)
  const blow = i >= 9 && i <= 11
  const speaking = u < 0.85 && sin(t * 12) > 0.2
  let pose = i === 0 ? 0 : i < 3 ? 3 : i === 14 ? 5 : blow ? 4 : speaking ? 2 : 1
  if (i === 3 || i === 13) pose = a.character === 2 ? 0 : a.character === 1 ? 2 : 1
  const entry = i === 0 && !a.reduce && t < 1.34
  const lean = blow ? sin(u * Math.PI) * 32 : 9 * sin(t * 2)
  const width = 534 + lean * 0.18
  if (entry) {
    const walk = Math.min(1, t * 1.65)
    const height = 504 + walk * 36 + 7 * sin(t * 11)
    c.drawImage(a.standing, 65 - 320 * (1 - walk) ** 2, 585 - height, height / 1.5, height)
  } else if (reaching) {
    c.drawImage(
      a.holding,
      speaking ? 576 : 0,
      0,
      576,
      568,
      -24 + lean * 0.3 + 42 * sin(u * Math.PI),
      71 + 3 * cos(t * 3),
      550,
      541,
    )
  } else {
    character(c, a, pose, -15 + lean, 606 - width * 0.981 + 4 * cos(t * 3), width)
  }
  if (blow && !a.reduce) {
    c.save()
    c.globalAlpha = sin(Math.PI * u)
    c.strokeStyle = '#fff9d2'
    c.lineWidth = 6
    c.lineCap = 'round'
    for (let j = 0; j < 3; j++) {
      const x = 320 + u * 290,
        y = 275 + j * 21
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(x + 60, y - 14, x + 102, y + 18, x + 155, y - 10)
      c.stroke()
    }
    c.restore()
  }
  if (i > 2 && !reaching) c.drawImage(a.puja, 5, 652, 810, 355, 433, 472, 300, 131)
  c.drawImage(a.puja, 1090, 253, 240, 390, 840, 381, 130, 212)
  if (i >= 6 && i < 12) {
    rect(c, 459, 32, 82, 82, 41, '#fff3cb')
    rect(c, 464, 37, 72, 72, 36, '#b63811')
    c.font = '700 45px "Fraunces Variable"'
    c.textAlign = 'center'
    c.fillStyle = 'white'
    c.fillText(String((i % 3) + 1), 500, 89)
  }
  petals(c, t + i * 3, i >= 12 ? 44 : 9)
  c.fillStyle = '#fffae9'
  c.fillRect(0, 600, 1000, 150)
  c.fillStyle = '#edaa3b'
  c.fillRect(0, 600, 1000, 5)
  c.textAlign = 'center'
  c.font = '700 38px "Noto Sans Telugu Variable"'
  c.fillStyle = '#084e45'
  c.fillText(words[key][0], 500, 670, 950)
  c.font = '500 24px "DM Sans Variable"'
  c.fillStyle = '#784226'
  c.fillText(words[key][1], 500, 717, 950)
}

export function certificate(a: Stage, blessing: Pair) {
  const sheet = canvas(1080, 1350),
    c = sheet.getContext('2d')!
  rect(c, 0, 0, 1080, 1350, 0, '#fff5d9')
  for (const margin of [24, 34, 53]) {
    c.strokeStyle = margin === 34 ? '#c87018' : '#e1a33c'
    c.lineWidth = margin === 34 ? 6 : 2
    c.strokeRect(margin, margin, 1080 - margin * 2, 1350 - margin * 2)
  }
  c.drawImage(a.puja, 0, 0, 1536, 249, 0, -16, 1080, 175)
  c.drawImage(a.lotus, 492, 150, 96, 90)
  c.textAlign = 'center'
  c.font = '700 57px "Fraunces Variable"'
  c.fillStyle = '#09534b'
  c.fillText('AmmaDishti', 540, 300)
  c.font = '800 61px "Noto Serif Telugu Variable"'
  c.fillStyle = '#bc3a14'
  c.fillText('దిష్టి పోయింది!', 540, 407)
  portrait(c, a, 540, 708, 206)
  character(c, a, 5, 34, 655, 353)
  c.drawImage(a.puja, 815, 658, 720, 338, 674, 839, 370, 174)
  c.drawImage(a.puja, 815, 658, 720, 338, 31, 904, 370, 174)
  c.font = '700 45px "Noto Sans Telugu Variable"'
  c.fillStyle = '#064e42'
  c.fillText(blessing[0], 540, 1110, 920)
  c.font = '500 31px "DM Sans Variable"'
  c.fillText(blessing[1], 540, 1161, 915)
  c.fillStyle = '#8b4816'
  c.font = '600 26px "DM Sans Variable"'
  c.fillText(
    new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) +
      '     •     ammadishti.cv',
    540,
    1251,
  )
  return blobOf(sheet)
}
