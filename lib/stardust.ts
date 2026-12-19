// One transparent drawing surface for the whole platform. Only measure the SVG on
// layout or when a flip changes it. Keep animation and pointer events out of React.
const hues = ['#ffbd47', '#64f3ff', '#ff94a9']
const tau = Math.PI * 2
const random = Math.random

function sprite(color: string, flare: boolean) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 64
  const ink = tile.getContext('2d')!
  const light = ink.createRadialGradient(32, 32, 0, 32, 32, 32)
  light.addColorStop(0, '#fffffa')
  light.addColorStop(0.12, '#fffbe9')
  light.addColorStop(0.2, color)
  light.addColorStop(0.35, color + '72')
  light.addColorStop(1, color + '00')
  ink.fillStyle = light
  ink.fillRect(0, 0, 64, 64)
  if (flare) {
    ink.fillStyle = '#fffde8'
    ink.translate(32, 32)
    ink.beginPath()
    ink.moveTo(0, -30)
    for (let k = 0; k < 4; k++) {
      ink.quadraticCurveTo(2, -2, 30, 0)
      ink.rotate(Math.PI / 2)
    }
    ink.fill()
  }
  return tile
}

function grain(x: number, y: number) {
  return { x, y, tx: x, ty: y, vx: 0, vy: 0, phase: random() * tau }
}
type Grain = ReturnType<typeof grain>
type Spark = Grain & { life: number; color: number }

export function mountStardust(root: HTMLDivElement) {
  const platform = root.parentElement!
  const canvas = root.querySelector('canvas')!
  const ctx = canvas.getContext('2d')
  if (!ctx || !window.ResizeObserver || !window.IntersectionObserver) return
  const brush = ctx
  const dots = hues.map((c) => sprite(c, false))
  const stars = hues.map((c) => sprite(c, true))
  const groups = Array.from(root.querySelectorAll<SVGPathElement>('.sky-shape'), () => ({
    path: '',
    grains: [] as Grain[],
  }))
  const sparkles: Spark[] = []
  let dust: Grain[] = []
  let width = 0,
    height = 0,
    frame = 0,
    prev = 0,
    visible = false
  let pointer: { x: number; y: number; held: boolean } | null = null
  let grabbed = -1
  let quality = 1,
    slow = 0

  function retarget(resizing = false) {
    const rect = canvas.getBoundingClientRect()
    root.querySelectorAll<SVGPathElement>('.sky-shape').forEach((path, row) => {
      const group = groups[row]
      const current = path.getAttribute('d')!
      if (!resizing && current === group.path) return
      const box = path.ownerSVGElement!.getBoundingClientRect()
      const scale = box.width / 100
      const count = Math.round(Math.min(255, box.width * 1.9))
      const length = path.getTotalLength()
      const cx = box.left - rect.left + box.width / 2,
        cy = box.top - rect.top + box.height / 2
      for (let i = 0; i < count; i++) {
        const target = path.getPointAtLength((length * i) / count)
        const x = cx + (target.x - 50) * scale,
          y = cy + (target.y - 50) * scale
        const p = (group.grains[i] ??= grain(x, y))
        p.tx = x
        p.ty = y
        if (!resizing || !group.path) {
          const angle = p.phase,
            speed = (1 + random() * 6) * scale
          p.vx = Math.cos(angle) * speed
          p.vy = Math.sin(angle) * speed
          if (!group.path) {
            p.x += p.vx * 7
            p.y += p.vy * 7
          }
        } else {
          p.x = x
          p.y = y
        }
      }
      group.grains.length = count
      group.path = current
    })
  }

  function resize() {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return
    width = canvas.clientWidth
    height = canvas.clientHeight
    const ratio = Math.min(devicePixelRatio, 1.65, Math.sqrt(2600000 / (width * height)))
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    brush.setTransform(ratio, 0, 0, ratio, 0, 0)
    dust = Array.from({ length: Math.min(380, Math.round(width * 0.27)) }, () =>
      grain(random() * width, random() * height),
    )
    retarget(true)
  }
  function point(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  function spray(x: number, y: number, n: number) {
    for (let i = 0; i < n && sparkles.length < 110; i++) {
      const p = grain(x, y)
      const speed = random() * (n > 8 ? 5 : 1.8)
      p.vx = Math.cos(p.phase) * speed
      p.vy = Math.sin(p.phase) * speed
      sparkles.push({ ...p, life: 1, color: i % 3 })
    }
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary || !visible) return
    const { x, y } = point(e)
    const held = Boolean(e.buttons & 1)
    const last = pointer
    if (last) {
      const n = Math.min(7, Math.ceil(Math.hypot(last.x - x, last.y - y) / 5))
      for (let i = 0; i < n; i++) spray(x + ((last.x - x) * i) / n, y + ((last.y - y) * i) / n, held ? 2 : 1)
    }
    pointer = { x, y, held }
  }
  function down(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return
    const { x, y } = point(e)
    grabbed =
      e.target instanceof Element
        ? Number(e.target.closest<HTMLElement>('.sky-sign')?.dataset.group ?? -1)
        : -1
    pointer = { x, y, held: true }
    spray(x, y, 32)
  }
  function reset() {
    pointer = null
    grabbed = -1
  }
  function paint(img: HTMLCanvasElement, x: number, y: number, size: number, a: number) {
    brush.globalAlpha = a
    brush.drawImage(img, x - size * 0.5, y - size * 0.5, size, size)
  }
  function tick(now: number) {
    const delta = now - prev
    if (delta > 24 && prev && ++slow > 18) quality = 0.65
    const dt = Math.min(2, delta * 0.06)
    prev = now
    const t = now * 0.001
    brush.clearRect(0, 0, width, height)
    const drag = pointer?.held
    const pull = drag ? 0.036 : 0.015
    const friction = Math.pow(0.86, dt)
    for (let i = 0; i < dust.length * quality; i++) {
      const p = dust[i]
      const wave = Math.sin(t * 1.5 + p.phase)
      p.ty -= dt * (0.14 + 0.12 * Math.cos(p.phase))
      if (p.ty < -8) p.ty = p.y = height + 8
      const x = p.tx + Math.sin(0.7 * t + p.phase) * 16
      p.x += (x - p.x) * 0.025 * dt
      p.y += (p.ty - p.y) * 0.025 * dt
      if (pointer) {
        const dx = pointer.x - p.x,
          dy = pointer.y - p.y
        if (dx * dx + dy * dy < 22000) {
          p.x += (dx - dy * 0.55) * pull * dt
          p.y += (dy + dx * 0.55) * pull * dt
        }
      }
      const flare = i % 13 === 0
      const behindText = Math.abs(p.x - width / 2) < Math.min(width * 0.3, 340) && p.y > 105
      paint(
        flare ? stars[i % 3] : dots[i % 3],
        p.x,
        p.y,
        flare ? 13 + wave * 5 : 3 + p.phase,
        (0.53 + 0.4 * wave) * (behindText ? 0.25 : 1),
      )
    }
    for (let j = 0; j < groups.length; j++) {
      const particles = groups[j].grains
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        const wave = Math.sin(t * 2 + p.phase)
        let x = p.tx + wave * 1.2,
          y = p.ty + Math.cos(t * 1.8 + p.phase) * 1.2
        if (pointer?.held && grabbed === j) {
          // Swirl the whole sign into the user's hand, even during a fast drag.
          const angle = p.phase + t * (1.6 + (i % 5) * 0.36)
          const radius = (0.18 + Math.sqrt(i / particles.length) * 0.82) * Math.min(60, width * 0.115)
          x = pointer.x + Math.cos(angle) * radius
          y = pointer.y + Math.sin(angle) * radius * 0.78
        } else if (pointer) {
          const dx = pointer.x - p.x,
            dy = pointer.y - p.y
          const weight = Math.max(0, 1 - (dx * dx + dy * dy) / 12544)
          if (drag && weight > 0) {
            x += (pointer.x - x + wave * 34) * weight
            y += (pointer.y - y + Math.cos(t * 2 + p.phase) * 34) * weight
          } else {
            x -= dx * weight * 0.16
            y -= dy * weight * 0.16
          }
        }
        p.vx = (p.vx + (x - p.x) * 0.028 * dt) * friction
        p.vy = (p.vy + (y - p.y) * 0.028 * dt) * friction
        p.x += p.vx * dt
        p.y += p.vy * dt
        const flare = i % 21 === 0
        if (quality < 1 && i % 3 === 1 && !flare) continue
        paint(
          flare ? stars[j] : dots[j],
          p.x,
          p.y,
          (flare ? 14 + wave * 5 : 4.5 + p.phase * 0.75) * (width < 901 || j === 2 ? 0.74 : 1),
          0.76 + wave * 0.24,
        )
      }
    }
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const p = sparkles[i]
      p.life -= dt * 0.024
      if (p.life <= 0) {
        sparkles.splice(i, 1)
        continue
      }
      p.x += dt * p.vx
      p.y += dt * p.vy
      p.vy += dt * 0.04
      paint(p.phase > 4 ? stars[p.color] : dots[p.color], p.x, p.y, (8 + 2 * p.phase) * p.life, p.life)
    }
    frame = requestAnimationFrame(tick)
  }
  function play() {
    cancelAnimationFrame(frame)
    prev = 0
    if (visible && !document.hidden) frame = requestAnimationFrame(tick)
    else reset()
  }
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    play()
  })
  const observer = new ResizeObserver(resize)
  resize()
  observer.observe(canvas)
  view.observe(canvas)
  document.addEventListener('visibilitychange', play)
  platform.addEventListener('pointermove', move, { passive: true })
  platform.addEventListener('pointerdown', down, { passive: true })
  platform.addEventListener('pointerleave', reset)
  platform.addEventListener('pointercancel', reset)
  window.addEventListener('pointerup', reset)
  return {
    retarget,
    destroy() {
      view.disconnect()
      observer.disconnect()
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', play)
      platform.removeEventListener('pointermove', move)
      platform.removeEventListener('pointerdown', down)
      platform.removeEventListener('pointerleave', reset)
      platform.removeEventListener('pointercancel', reset)
      window.removeEventListener('pointerup', reset)
      brush.clearRect(0, 0, width, height)
    },
  }
}
