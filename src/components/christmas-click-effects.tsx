import { useEffect, useRef } from 'react'
import { useTheme } from 'next-themes'
import { useSnowEffect } from '@/hooks/use-snow-effect'

type BurstKind = 'snowflake' | 'star' | 'dot' | 'ring'

interface BurstParticle {
  kind: BurstKind
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  rotation: number
  spin: number
  life: number
  maxLife: number
  alpha: number
}

const DARK_PALETTE = [
  '#ffffff', // snow white
  '#bae6fd', // icy blue
  '#fde68a', // warm gold
  '#f87171', // festive ruby
  '#4ade80', // pine emerald
]

const LIGHT_PALETTE = [
  '#dc2626', // holly crimson
  '#059669', // evergreen
  '#d97706', // rich gold
  '#2563eb', // winter sapphire
  '#60a5fa', // frost blue
]

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min
}

function drawMiniSnowflake(ctx: CanvasRenderingContext2D, radius: number) {
  ctx.lineWidth = Math.max(1.1, radius * 0.2)
  ctx.lineCap = 'round'
  for (let i = 0; i < 6; i += 1) {
    ctx.save()
    ctx.rotate((Math.PI / 3) * i)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -radius)
    ctx.stroke()

    const b = radius * 0.58
    const s = radius * 0.26
    ctx.beginPath()
    ctx.moveTo(-s, -b - s * 0.4)
    ctx.lineTo(0, -b)
    ctx.lineTo(s, -b - s * 0.4)
    ctx.stroke()
    ctx.restore()
  }
}

function drawStar(ctx: CanvasRenderingContext2D, radius: number) {
  const inner = radius * 0.34
  ctx.beginPath()
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? radius : inner
    const angle = (Math.PI / 4) * i
    const px = Math.cos(angle) * r
    const py = Math.sin(angle) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    Boolean(
      target.closest(
        'button, a, [role="button"], [role="menuitem"], [role="tab"], input[type="submit"]',
      ),
    )
  )
}

export default function ChristmasClickEffects() {
  const [enabled] = useSnowEffect()
  const { resolvedTheme } = useTheme()
  const isDarkRef = useRef(true)

  useEffect(() => {
    isDarkRef.current = resolvedTheme !== 'light'
  }, [resolvedTheme])

  useEffect(() => {
    if (!enabled) return

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotionQuery.matches) return

    const isCoarsePointer =
      window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
    const maxParticles = isCoarsePointer ? 120 : 220
    const maxDpr = isCoarsePointer ? 1.5 : 2

    const canvas = document.createElement('canvas')
    canvas.id = 'christmas-click-canvas'
    canvas.setAttribute('aria-hidden', 'true')
    canvas.style.position = 'fixed'
    canvas.style.inset = '0'
    canvas.style.pointerEvents = 'none'
    canvas.style.zIndex = '1050'

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    document.body.appendChild(canvas)

    let width = 0
    let height = 0
    let rafId = 0
    let lastTime = 0
    let lastTouchAt = 0
    let isStopped = false
    const particles: BurstParticle[] = []

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function pickColor(): string {
      const palette = isDarkRef.current ? DARK_PALETTE : LIGHT_PALETTE
      return palette[Math.floor(Math.random() * palette.length)]
    }

    function spawnBurst(x: number, y: number, interactive: boolean) {
      const isDark = isDarkRef.current

      // Crisp expanding frosty/golden ring
      particles.push({
        kind: 'ring',
        x,
        y,
        vx: 0,
        vy: 0,
        size: interactive ? 48 : 34,
        color: interactive
          ? isDark
            ? '#fde68a'
            : '#d97706'
          : isDark
            ? '#bae6fd'
            : '#2563eb',
        rotation: 0,
        spin: 0,
        life: 0.42,
        maxLife: 0.42,
        alpha: interactive ? 0.65 : 0.45,
      })

      const count = isCoarsePointer
        ? interactive
          ? 16
          : 10
        : interactive
          ? 24
          : 15

      for (let i = 0; i < count; i += 1) {
        const angle = randomBetween(-Math.PI, Math.PI)
        const speed = randomBetween(55, interactive ? 215 : 155)
        const roll = Math.random()
        let kind: BurstKind = 'dot'
        let size = randomBetween(2.2, 4.4)
        if (roll < 0.34) {
          kind = 'snowflake'
          size = randomBetween(5.2, 9.2)
        } else if (roll < 0.68) {
          kind = 'star'
          size = randomBetween(4.2, 7.8)
        }

        const maxLife = randomBetween(0.55, interactive ? 1.05 : 0.85)
        particles.push({
          kind,
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - randomBetween(18, 52),
          size,
          color: kind === 'snowflake'
            ? isDark
              ? '#e0f2fe'
              : '#3b82f6'
            : pickColor(),
          rotation: randomBetween(0, Math.PI * 2),
          spin: randomBetween(-3.8, 3.8),
          life: maxLife,
          maxLife,
          alpha: isDark ? 0.92 : 0.84,
        })
      }

      if (particles.length > maxParticles) {
        particles.splice(0, particles.length - maxParticles)
      }

      if (!rafId) {
        lastTime = 0
        rafId = window.requestAnimationFrame(animate)
      }
    }

    function animate(now: number) {
      if (isStopped || !ctx) return
      if (lastTime === 0) lastTime = now
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      ctx.clearRect(0, 0, width, height)

      const drag = Math.pow(0.14, dt)
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i]
        p.life -= dt
        if (p.life <= 0) {
          particles.splice(i, 1)
          continue
        }

        const t = p.life / p.maxLife
        if (p.kind === 'ring') {
          const eased = 1 - Math.pow(t, 2.2)
          const radius = 6 + p.size * eased
          ctx.globalAlpha = t * p.alpha
          ctx.strokeStyle = p.color
          ctx.lineWidth = Math.max(0.8, 2.4 * t)
          ctx.beginPath()
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
          ctx.stroke()
          continue
        }

        p.vx *= drag
        p.vy = p.vy * drag + 160 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.rotation += p.spin * dt

        ctx.globalAlpha = Math.pow(t, 0.9) * p.alpha

        if (p.kind === 'snowflake') {
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rotation)
          ctx.strokeStyle = p.color
          drawMiniSnowflake(ctx, p.size * (0.7 + t * 0.3))
          ctx.restore()
        } else if (p.kind === 'star') {
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rotation)
          ctx.fillStyle = p.color
          drawStar(ctx, p.size * (0.55 + t * 0.55))
          ctx.restore()
        } else {
          ctx.fillStyle = p.color
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size * (0.5 + t * 0.5), 0, Math.PI * 2)
          ctx.fill()
        }
      }

      ctx.globalAlpha = 1

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(animate)
      } else {
        rafId = 0
      }
    }

    function onClick(event: MouseEvent) {
      if (performance.now() - lastTouchAt < 500) return
      // Ignore synthetic keyboard clicks positioned at (0, 0)
      if (event.detail === 0 && event.clientX === 0 && event.clientY === 0) return
      spawnBurst(event.clientX, event.clientY, isInteractiveTarget(event.target))
    }

    function onTouchStart(event: TouchEvent) {
      const touch = event.touches[0]
      if (!touch) return
      lastTouchAt = performance.now()
      spawnBurst(touch.clientX, touch.clientY, isInteractiveTarget(event.target))
    }

    function cleanup() {
      isStopped = true
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('click', onClick)
      window.removeEventListener('touchstart', onTouchStart)
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange)
      canvas.remove()
    }

    function onReducedMotionChange(event: MediaQueryListEvent) {
      if (event.matches) {
        cleanup()
      }
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    window.addEventListener('click', onClick, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    reducedMotionQuery.addEventListener('change', onReducedMotionChange)

    return cleanup
  }, [enabled])

  return null
}

